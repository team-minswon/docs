# 초대 메일 발송의 아웃박스 전달 보장

> 초대 생성과 메일 발송 의도를 같은 트랜잭션에 남기고, poller 가 그 행을 집어 발송한다. 재배포·SES 일시 오류·큐 포화에서 초대 메일이 사라지지 않는다.

- 이슈: [APP-587](https://linear.app/minswon/issue/APP-587)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음. public REST 도 server↔ai 내부 경계도 바뀌지 않는다
- 근거 계약·ADR: [ADR-0001](../../../../adr/0001-tsid-external-id.md) 내부 전용 식별자 · [ADR-0006](../../../../adr/0006-db-row-as-queue.md) DB row 를 큐로 · [ADR-0007](../../../../adr/0007-dispatch-after-commit.md) · [ADR-0018](../../../../adr/0018-after-commit-best-effort.md) 커밋 뒤 best-effort
- 읽은 문서: docs `origin/main @ 19a85ad` · heymoa-server `feat/app-587/invitation-email-outbox`(base `pro-47/SQS-도입 @ 2f23115c`) · [아웃박스](../../docs/아웃박스.md) · [지금과 뒤](../../docs/전후.md)

## 문제

초대 생성은 `CreateWorkspaceInvitationService` 가 `WorkspaceInvitationCreatedEvent` 를 발행하고, `InvitationEmailListener` 가 `@TransactionalEventListener(AFTER_COMMIT)` 로 받아 `invitationEmailExecutor` 에 넘긴 뒤 `SendInvitationEmailHandler` 가 SES 로 보낸다. 발송 의도는 **어디에도 저장되지 않는다.** 커밋된 초대 행과 JVM 힙의 executor 큐 사이에 아무 연결이 없다.

새는 자리 셋을 코드에서 확인했다. 운영 실측은 없다 — 아래는 코드가 그렇게 동작한다는 사실이고 실제로 몇 통이 사라졌는지는 **미측정**이다.

| 언제 | 현재 동작 | 어디서 확인하나 |
|---|---|---|
| 재배포 | 종료 훅의 대기 시간 안에 큐를 못 비우면 남은 작업을 버린다 | `InvitationEmailExecutorConfig` 의 pool·큐·거부 정책 |
| SES 일시 오류 | WARN 한 줄을 남기고 끝난다. 재시도가 없다 | `InvitationEmailListener` 의 catch 블록 |
| 큐 포화 | 기본 거부 정책이 작업을 거부하고 WARN 을 남긴다 | 같은 Config 의 큐 용량 |

코드에는 `// ponytail: 재시도 없음 — 가입자는 인앱 알림이 남고, 재초대가 복구 경로` 라고 적혀 있다. 그 전제가 **비가입자에게는 성립하지 않는다.** 인앱 알림을 받을 자리가 없어 메일이 유일한 전달 수단이고, 사용자는 초대가 갔는지 알 수 없어 재초대를 요청할 계기도 없다.

이 상태는 ADR-0018 이 스스로 적어 둔 되돌리기 조건에 걸린다 — 「payload 자체가 유일한 상태원이 되거나 감사 가능한 전달 보장이 필요할 때」. 토픽 소비자는 재연결해서 REST 를 다시 읽어 수렴하지만, **메일 수신자에게는 수렴할 REST 가 없다.**

큐가 없어서 새는 것이 아니다. 초대 메일은 [큐 조건 여섯](../../docs/아웃박스.md) 중 둘이 거짓이다 — SES 왕복이 길지 않고, 두 통이 가면 안 되므로 재발행이 안전하지도 않다. 세 구멍은 **전부 커밋된 행 하나로 막힌다.**

## 설계

### 공용 아웃박스 표

`com.heymoa.outbox` 에 도메인 무관한 표 하나와 poller 하나를 둔다. 도메인마다 잡 표를 만들지 않는 이유는 [아웃박스](../../docs/아웃박스.md)에 있다. 이 이슈에서 `workspace_invitations` 스키마는 바뀌지 않는다.

마이그레이션은 `src/main/resources/db/migration` 의 다음 번호로 만든다. 번호는 `origin/dev` 최댓값이 아니라 **base 브랜치 기준**이며, 브랜치를 최신 base 위로 옮길 때 다시 확인한다.

### 열과 예시

정확한 DDL·제약 이름·임계는 마이그레이션 파일이 정본이다. 여기는 **각 열이 무엇을 드는가**를 정한다.

| 열 | 타입 | 예시 값 | 무엇 |
|---|---|---|---|
| `id` | `BIGINT IDENTITY` | `1042` | 행 번호. 그대로 FIFO 의 `MessageDeduplicationId` 가 된다 |
| `event_type` | `VARCHAR` | `MEMBER_INVITED` | 어느 디스패처가 집을지. 도메인 enum 의 `name` |
| `group_key` | `VARCHAR` nullable | `0K5WQ8M2H4T7Z` | **순서 단위.** FIFO 의 `MessageGroupId`. 열은 nullable 이지만 **쓰는 쪽은 채운다** — 비워 두면 FIFO 로 옮길 때 그 값을 어디서 가져올지 다시 정해야 한다 |
| `aggregate_id` | `VARCHAR` | `0K5WQ9B3J6R0X` | **처리 대상.** 받는 쪽이 이 값으로 행을 다시 읽는다 |
| `payload` | `JSONB` | `{"invitationId": "0K5WQ9B3J6R0X"}` | 식별자만. 크기는 `ck_outbox_events_payload_size` 가 막는다 |
| `status` | `VARCHAR` | `PENDING` | `OutboxEventStatus` 셋 |
| `retry_count` | `INTEGER` | `0` | **발행** 재시도 횟수. 실행 재시도는 큐가 센다 |
| `last_error` | `VARCHAR` nullable | `SesV2Exception` | 예외 **이름**만. 메시지를 넣으면 외부 응답 원문이 섞인다 |
| `next_attempt_at` | `TIMESTAMPTZ` | `2026-09-14T04:31:12Z` | 이 시각 전에는 안 집힌다. 백오프가 여기 걸린다 |
| `created_at` · `updated_at` | `TIMESTAMPTZ` | `2026-09-14T04:30:02Z` | |
| `published_at` | `TIMESTAMPTZ` nullable | `null` | `status = PUBLISHED` 와 CHECK 로 묶여 있다 |

**`group_key` 와 `aggregate_id` 가 왜 두 열인지는 행 두 개를 나란히 놓으면 보인다.** 아래 값은 형식을 보이려는 예시이고 실제 데이터가 아니다.

| | 초대 메일 (이 이슈) | 화자 분리 (APP-591) |
|---|---|---|
| `event_type` | `MEMBER_INVITED` | `DIARIZATION_READY` |
| `group_key` | `0K5WQ7A1D3F5G` (워크스페이스) | `0K5WQ8M2H4T7Z` (회의) — 한 회의의 조립은 직렬이어야 한다 |
| `aggregate_id` | `0K5WQ9B3J6R0X` (초대) | `0K5WQ9C4N8S1Y` (잡) |
| `payload` | `{"invitationId": "0K5WQ9B3J6R0X"}` | `{"diarizationJobId": "0K5WQ9C4N8S1Y"}` |

순서 단위가 회의인데 처리 대상은 잡이다. **한 열로는 둘 다 못 담는다** — 스키마를 쓰기 전에는 한 열로 될 줄 알았고, 이 표를 그려 보고서야 갈렸다.

초대 메일이 나갈 `heymoa-outbound` 는 Standard 라 `MessageGroupId` 를 안 쓴다. 그래도 채운다 — **열을 nullable 로 두는 것과 값을 안 넣는 것은 다른 결정**이고, 비워 두면 나중에 FIFO 로 옮길 때 「이 이벤트의 직렬화 단위가 무엇인가」를 그때 처음 묻게 된다.

표가 지키는 사실 넷.

- **`id` 는 자동 증가 정수다.** 외부 계약에 나가지 않으므로 ADR-0001 의 「내부 전용 식별자까지 바꾸지는 않는다」에 해당한다. 삽입 순서가 정렬의 tiebreaker 를 공짜로 준다.
- **payload 는 JSONB 이고 CHECK 로 크기를 막는다.** 값은 `ck_outbox_events_payload_size` 가 소유한다. **식별자만** 싣고 입력은 받는 쪽이 행에서 다시 읽는다(claim-check). 평문 토큰·이메일 주소·자격증명은 payload 에 넣지 않는다 — **이 행은 지우지 않으므로 영구히 남고** 로그에도 실린다.
- **`aggregate_id` 는 여러 표를 가리키므로 FK 를 못 건다.** 대상 표는 `event_type` 이 정한다. 공용 표가 치르는 값이다.
- **상태는 `OutboxEventStatus` 셋과 `retry_count` · `next_attempt_at` 이다.** `FAILED` 가 이 표의 DLQ 다. 상한을 넘긴 행은 사람이 되돌리기 전까지 다시 집히지 않는다. 상한과 백오프 값은 `OutboxEvent` 의 companion(`MAX_RETRY`, 백오프 기준·상한)이 소유한다. 백오프가 없으면 상한이 일시 장애를 못 견디고 몇 초 만에 소진된다.

### poller 와 디스패처

```mermaid
flowchart LR
    SVC["CreateWorkspaceInvitationService"] -->|"같은 트랜잭션"| ROW[("outbox_events<br/>PENDING")]
    SCHED["OutboxPublishScheduler"] --> H["PublishOutboxHandler<br/>publishNext"]
    H -->|"claimPending<br/>FOR UPDATE SKIP LOCKED"| ROW
    H --> D["InvitationEmailDispatcher"]
    D -->|"aggregate_id 로 다시 읽는다"| INV[("workspace_invitations")]
    D --> SES["SendInvitationEmailHandler → SES"]
    H -->|"성공"| PUB["PUBLISHED"]
    H -->|"실패"| RETRY["retry_count+1<br/>next_attempt_at 뒤로"]
    RETRY -->|"상한 초과"| FAILED["FAILED"]
```

`OutboxDispatcher` 는 `eventType`(문자열)과 `dispatch` 를 갖는다. 도메인이 자기 enum 의 `name` 을 주므로 공용 표가 도메인 목록을 알지 않는다. 초대는 `WorkspaceOutboxEvent.MEMBER_INVITED` 다. `PublishOutboxHandler` 는 기동에서 `eventType` 중복을 확인하고 겹치면 컨텍스트를 띄우지 않는다.

`publishNext()` 는 **한 트랜잭션에 한 건**을 처리한다. 한 건이 실패해도 옆 건의 성공을 되돌리지 않기 위해서다. 한 tick 의 최대 건수와 주기는 `application.yml` 의 `outbox.publish` 가 소유한다.

**재시도할 값이 있는지는 디스패처가 판정한다.** `OutboxDispatcher.isRetryable` 이 기본 `true` 이고, 그 예외를 아는 도메인만 덮어쓴다 — 공용 poller 는 남의 예외가 영구 실패인지 알 수 없다. 초대 메일은 **AWS 4xx 를 영구로 본다**(미인증 identity · suppression · 잘못된 주소). 같은 입력으로 다시 보내도 같은 답이고, 태우는 동안 뒤에 밀린 멀쩡한 메일이 같은 poller 를 기다린다. 스로틀만 4xx 안에서 예외다.

`MessageProducer` 는 브로커 포트만 둔다. **이 이슈에서는 구현이 없다** — SQS 든 SNS 든 갈아 끼울 자리이고 [APP-596](../APP-596/spec.md) 이 채운다.

스케줄러는 전용 `ThreadPoolTaskScheduler` 에서 돈다(`OutboxSchedulerConfig`). 공용 스케줄러 풀을 쓰면 조립이 스레드를 무는 동안 발행이 밀린다 — 그 분리 자체는 APP-588 이 소유한다.

### 조용히 깨지는 자리 셋

**`claimPending` 에 `@Transactional(propagation = MANDATORY)` 를 건다.** 트랜잭션 밖에서 부르면 `FOR UPDATE SKIP LOCKED` 의 잠금이 즉시 풀려 두 인스턴스가 같은 행을 보낸다. 이때 **예외도 로그도 나지 않는다.** MANDATORY 가 그 호출을 기동 시점이 아니라 호출 시점에 터뜨린다.

**`PublishOutboxHandler` 는 예외 객체를 로그에 넣지 않는다.** 모든 도메인의 실패가 지나는 자리라 그 예외가 무엇을 안고 오는지 알 수 없다. 예외 **클래스 이름**만 로그와 `last_error` 에 남긴다. 지우는 `InvitationEmailListener` 에 「SES 거부 메시지에는 수신자 이메일이 들어갈 수 있습니다」라는 근거로 둔 SES 분기 로깅이 있었고, 그 처리를 `InvitationEmailDispatcher` 로 옮겨 구조화 필드만 남기고 다시 던진다. 안 옮기면 공용 poller 가 예외를 통째로 받아 로그에 수신자 이메일이 샌다.

**`@Scheduled` 에 `initialDelay` 를 준다.** 없으면 컨텍스트가 뜨자마자 한 번 돌고, 검사가 표를 비우는 `TRUNCATE` 와 부딪혀 데드락이 난다.

### 초대 쪽 배선

`CreateWorkspaceInvitationService` 가 이벤트 발행 대신 같은 트랜잭션에서 `MEMBER_INVITED` 행을 남긴다. `InvitationEmailDispatcher` 는 `aggregate_id` 로 초대를 읽고, `PENDING` 이 아니면 건너뛴다 — 발행이 밀린 사이 취소·수락·만료됐을 수 있다. `InvitationEmailListener` · `InvitationEmailExecutorConfig` · `WorkspaceInvitationCreatedEvent` 를 지운다.

**토큰이 이 설계에서 가장 무거운 자리다.** `acceptUrl` 에는 평문 토큰이 실리는데 DB 에는 digest 만 남는다. 발송을 나중에 하는 쪽은 링크를 재구성할 방법이 없고, 평문을 payload 에 넣는 것은 위 규칙이 막는다. 그래서 **디스패처가 발송 직전에 토큰을 다시 발급하고 digest 를 덮어쓴다.** `WorkspaceInvitation.tokenDigest` 를 `reissueToken` 으로 열어야 하고, 이는 「토큰은 초대 수명 동안 안 바뀐다」는 불변식을 약하게 만든다. `reissueToken` 은 `PENDING` 에서만 허용해 그 약화를 생성 후 수락 전 구간으로 가둔다. 생성 시 발급하는 토큰은 `token_digest` 의 NOT NULL 을 채우려는 것뿐이고 그대로 버려진다.

**재시도하면 새 토큰이 나가고 앞 링크는 죽는다.** 마지막 메일만 유효하다. 사용자가 확인했고, 뒤의 「실패와 되돌리기」에 그 근거를 적었다.

> **뒤에 바뀐 것 둘.** [APP-590](../APP-590/spec.md) 이 발송을 큐로 옮기면서 SES 예외가 아웃박스를 안 지나게 됐다. 그래서 여기 적힌 **AWS 4xx 한 번에 격리**와 그것을 실어 나르던 **`retryable` 필드**는 지금 코드에 없다. 영구 실패는 재배달 상한을 넘겨 DLQ 가 든다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 초대 전용 발송 잡 표 | 한 번 보내면 끝이라 추적할 상태가 없다. 도메인마다 같은 표와 같은 poller 가 늘어난다 |
| `workspace_invitations` 에 발송 상태 열 추가 | 표를 안 늘리지만 다음 도메인이 같은 문제를 만나면 또 연다. 공용 표는 도메인 표를 **하나도** 안 고친다 |
| 평문 토큰을 payload 에 싣기 | 행을 지우지 않으므로 영구히 남고 로그·DLQ 에도 실린다. 재발급이 그 노출을 없앤다 |
| 커밋 직후 poller 를 깨우는 경로 추가 | 깨우는 수단이 executor 하나이거나 요청 스레드의 외부 왕복이라 지금 지우려는 구조가 되돌아온다. 주기를 짧게 잡아 대신한다 |
| executor 에 재시도·큐 영속화만 붙이기 | 재배포에서 힙이 사라지는 문제는 그대로다. 힙에 있는 한 셋 중 하나도 못 막는다 |
| 이 이슈에서 바로 SQS 로 보내기 | 큐 없이 스키마를 먼저 검증하는 값을 잃는다. 실제로 그렇게 `group_key` 가 빠진 것을 찾았다. 큐 전환은 APP-590 |
| `id` 를 TSID 로 | ADR-0001 이 내부 전용 식별자는 바꾸지 않는다고 정했다. 정렬 tiebreaker 도 잃는다 |
| 브로커 타입 enum + `supports()` + resolver | 구현이 **0개**인 지금은 고를 것이 없다. 도메인 이벤트 팬아웃에 SNS 가 올 수 있고([큐 규격](../../docs/큐-규격.md)) 포트가 그 자리다 — 고르는 방법은 **둘째 구현이 실제로 생길 때** APP-596 이 정한다 |
| 중앙 `when (eventType)` 으로 목적지 정하기 | 공유 `OutboxEventType` enum 을 되살린다 — 공용 표가 모든 도메인의 이벤트 목록을 알게 된다. 매핑은 각 디스패처가 자기 것만 안다 |

## 범위 밖

| 뺀 것 | 어디로 |
|---|---|
| SQS 발행 — `MessageProducer` 구현 | 큐·DLQ 는 이미 섰고([infra](../APP-589/infra.md)) APP-596 이 배선을, APP-590 이 초대 메일을 그 위로 옮긴다 |
| 스케줄러 스레드 풀 분리 일반화 | APP-588 |
| 화자 분리 조립·제출 | APP-591 |
| 다른 도메인을 아웃박스로 옮기기 | 이 이슈는 표·poller·**소비자 한 종류**까지다 |
| `workspace_invitations` 스키마 변경 | JPA 매핑만 연다. 열 추가·삭제 없음 |
| `FAILED` 행의 자동 복구 | 사람이 되돌린다. 자동 복구는 왜 실패했는지 모르는 채 다시 보내는 것이다 |
| **발행된 행 정리** | 안 만든다. 표는 자라기만 한다 — 아래 「실패와 되돌리기」에 그 대가를 적었다. 이슈는 아직 없다 |
| 아웃박스 적체·실패 건수 **알람** | 격리는 `ERROR` 로 남아 Loki 에서 보인다. 알람을 걸 것인지는 배압 관측과 함께 큐가 선 뒤에 정한다 |

## 실패와 되돌리기

**재시도가 유실을 중복으로 바꾼다.** 「SES 성공 → PUBLISHED 표시 전 사망 → 다음 tick 에 재발송」 창이 열린다. 지금은 재시도가 없어 중복도 없었다. 메일에서는 대개 옳은 거래지만 공짜가 아니고, 사용자가 이 거래를 받기로 확인했다.

**재발급 토큰이 앞 링크를 죽인다.** 재시도로 새 메일이 나가면 첫 메일의 링크는 무효다. 사용자에게는 오류 없이 「유효하지 않은 초대」로 보인다. **마지막으로 도착한 메일만 유효한 것**이 맞다고 확인했다. 되돌리려면 평문 토큰을 payload 에 싣거나 생성 시 발급한 토큰을 다른 곳에 보관해야 하고, 둘 다 노출 면을 넓힌다.

「마지막 메일만 유효」가 성립하려면 **실패한 시도가 digest 를 안 건드려야 한다.** SES 가 접수하고 응답만 늦어 예외가 나면 그 메일은 이미 도착해 있는데, 다음 시도가 또 재발급했다가 발송에 실패하면 **도착한 링크까지 죽는다** — 상한을 다 쓰면 받은 메일이 전부 무효다. 아웃박스는 실패해도 롤백하지 않으므로(`retry_count` 가 같이 날아간다) 바꾼 digest 가 그대로 커밋되는 것이 원인이다. 디스패처가 실패 경로에서 **앞 digest 로 되돌린다.**

**발송 지연 상한이 즉시에서 poller 주기로 바뀐다.** 커밋 직후 깨우는 경로를 두지 않기로 한 대가다. 값은 `application.yml` 의 `outbox.publish.interval` 이 소유한다.

**표가 자라기만 한다.** 정리 잡을 안 만들었으므로 `PUBLISHED` 행이 계속 쌓인다. 지금 발행량(초대 메일 하나)에서는 문제가 되기까지 멀고, 조회는 `idx_outbox_events_pending` 이 부분 인덱스라 `PUBLISHED` 를 안 담아 표 크기와 무관하게 빠르다. 느려지는 것이 아니라 디스크가 차는 쪽이고, 그게 보이기 시작하면 그때 정리 잡을 연다.

**감지.** `PENDING` 이 쌓이거나 `FAILED` 가 생기면 표를 조회해 바로 보인다. 지금은 WARN 로그 한 줄뿐이라 조회할 대상 자체가 없다. `last_error` 는 예외 이름만 담으므로 원인 추적에는 같은 시각의 디스패처 로그가 필요하다.

**되돌리기.** 마이그레이션은 표 하나 추가이고 기존 표를 건드리지 않는다. 코드를 되돌리면 아웃박스 행은 남고 아무도 집지 않는다 — 그 구간의 초대 메일은 안 나가므로 되돌릴 때 남은 `PENDING` 을 먼저 확인한다. `tokenDigest` 의 `var` 전환은 스키마 변경이 아니라 되돌려도 데이터가 깨지지 않는다.

**못 되돌리는 지점.** SES 가 메일을 받은 뒤다. 잘못 나간 초대는 취소해도 이미 보낸 링크를 회수하지 못한다 — 이것은 이 이슈가 새로 만드는 위험이 아니라 지금과 같다.

## 열린 질문

- [x] 발송 직전 토큰 재발급으로 앞 링크가 죽는 거래를 받는가 — 받는다. 사용자 확인.
- [x] 아웃박스를 도메인별로 둘 것인가 공용으로 둘 것인가 — 공용. 근거는 [아웃박스](../../docs/아웃박스.md).
- [ ] `FAILED` 행이 실제로 생겼을 때 누가 어떻게 되돌리는가. 격리 자체는 `ERROR` 로 보이지만 되돌리는 절차가 없다. APP-596 이 DLQ 절차를 정할 때 같은 자리에서 정한다.
- [ ] poller 주기를 실제로 얼마로 둘 것인가. 지금 값은 검증 없이 고른 초깃값이고, 초대 메일의 체감 지연을 잰 적이 없다 — **미측정**.

## 성공 기준

- [ ] 발송 직전에 프로세스를 내려도, 다시 뜬 인스턴스가 그 메일을 보낸다
- [ ] SES 가 던지면 `retry_count` 가 오르고 `next_attempt_at` 뒤에 다시 시도한다
- [ ] 인스턴스 둘이 동시에 집어도 같은 행을 두 번 보내지 않는다 — `SKIP LOCKED` 를 빼면 이 검사가 **깨져야 한다**
- [ ] 트랜잭션 밖에서 `claimPending` 을 부르면 예외가 난다
- [ ] 발송 시점에 재발급한 토큰의 digest 가 DB 값과 맞고, 생성 시 digest 와는 다르다
- [ ] **발송에 실패한 시도는 digest 를 안 건드린다** — 앞서 도착한 메일의 링크가 살아 있다
- [ ] 발송 전에 취소된 초대는 링크를 보내지 않고 행은 `PUBLISHED` 로 닫힌다
- [ ] `retry_count` 가 상한을 넘긴 행은 `FAILED` 가 되고 이후 tick 에 집히지 않는다
- [ ] ~~AWS 가 4xx 로 거절하면 **재시도 없이 한 번에** `FAILED`~~ — [APP-590](../APP-590/spec.md) 이 없앴다. SES 는 이제 아웃박스를 안 지나고 재배달 3회 뒤 DLQ 로 간다
- [ ] ~~`retryable` 을 필드로 실어 왜 격리됐는지 가린다~~ — 덮는 구현이 하나도 없어 확장점째 지웠다
- [ ] `FAILED` 전이가 `ERROR` 로 남는다
- [ ] `invitationEmailExecutor` 와 `WorkspaceInvitationCreatedEvent` 를 참조하는 코드가 `grep` 으로 0
- [ ] `./gradlew spotlessCheck build` 통과

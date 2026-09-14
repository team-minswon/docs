# APP-587 — 초대 메일 발송을 아웃박스로 옮긴다 (heymoa-server)

저장소 `heymoa-server` · 브랜치 `spike/pro-47-outbox`(스파이크, base `e345775a`) · [prd](../../prd.md) · [아웃박스](../../docs/아웃박스.md)

**이것만 보고 구현한다.** 파일·클래스 이름은 코드가 정본이라 여기 적은 것은 자리를 가리키는 뜻이다. **테스트를 먼저 쓴다** — 빨간 것을 보고 나서 구현한다.

> 🟢 **스파이크에 구현이 올라가 있다.** 아래는 그 결과를 지시로 되쓴 것이다.

---

## 0. 한 줄

`outbox_events` 표와 poller 하나를 세우고, 초대 생성 트랜잭션이 행을 같이 남긴다. poller 가 집어 토큰을 발급하고 SES 로 보낸다. **SQS 를 안 쓴다.**

## 1. 지금 새는 자리 셋

```
CreateWorkspaceInvitationService
  → publishEvent(WorkspaceInvitationCreatedEvent)   ← 평문 토큰을 싣고 나간다
      → InvitationEmailListener @AFTER_COMMIT
          → invitationEmailExecutor (core 1 · max 2 · queue 100 · 기본 거부)
              → SendInvitationEmailHandler
```

| 언제 | 지금 |
|---|---|
| 재배포 | 종료 시 10초 안에 못 비우면 **버린다** |
| SES 일시 오류 | WARN 한 줄. **재시도 0** |
| queue 100 포화 | 거부 → WARN |

코드에 `// ponytail: 재시도 없음 — 가입자는 인앱 알림이 남고, 재초대가 복구 경로` 라고 적혀 있다.

**큐가 없어서가 아니라 행이 없어서 샌다.** 초대 메일은 [큐 조건 여섯](../../docs/아웃박스.md) 중 둘이 거짓이다 — SES 왕복이 수백 ms 라 길지 않고, 두 통 가면 안 되니 재발행이 안전하지도 않다.

## 2. 표 — `V47__outbox_events.sql`

스키마와 각 열의 이유는 [아웃박스](../../docs/아웃박스.md#스키마)에 있다. 여기서 지킬 것 셋.

- `id` 는 **`BIGINT IDENTITY`** 다. 외부로 안 나가므로 TSID 를 안 쓰고, 삽입 순서가 정렬 tiebreaker 를 공짜로 준다
- `payload` 는 **JSONB** 이고 `CHECK (length(payload::text) <= 2048)` 로 막는다. **식별자만** 싣는다 — 입력은 받는 쪽이 행에서 읽는다
- 상태는 `status` **셋**(`PENDING` · `PUBLISHED` · `FAILED`) + `retry_count` + `next_attempt_at`. **`FAILED` 가 이 표의 DLQ 다** — 상한(10회)을 넘긴 행을 격리하고, 백오프가 없으면 그 상한이 일시 장애를 못 견딘다
- `aggregate_id` 는 여러 표를 가리키므로 **FK 를 못 건다**
- V 번호는 `origin/dev` 최댓값이 아니라 **base 브랜치(`pro-34`) 기준**이다. pro-34 가 V46 이라 V47 이고, 브랜치를 따기 전에 다시 확인한다

## 3. 코드 — `com.heymoa.outbox`

| 자리 | 하는 일 |
|---|---|
| `domain/OutboxEvent` | `id`(BIGINT) 가 그대로 FIFO `MessageDeduplicationId` 다 — [왜](../../docs/아웃박스.md) |
| `application/OutboxEventRepository` | `claimPending(createdBefore, limit)` · `deletePublishedBefore` |
| `workspace/domain/WorkspaceOutboxEvent` | 도메인이 자기 이벤트 목록을 든다 |
| `application/OutboxDispatcher` | 이벤트 종류마다 하나. `eventType` 은 **문자열**이고 도메인이 자기 enum 의 `name` 을 준다. 던지면 poller 가 `attempts` 를 올린다 |
| `application/MessageProducer` | 브로커 포트. **이 이슈에서는 구현이 없다** — APP-589 이 낸다 |
| `application/PublishOutboxHandler` | `publishNext()` — **한 트랜잭션에 한 건.** 디스패처의 `eventType` 이 겹치면 기동에서 터뜨린다 |
| `infra/OutboxPublishScheduler` + 전용 풀 | 10초 발행 · 하루 한 번 정리 |

### 조용히 깨지는 자리 둘 — 반드시 막는다

**`claimPending` 에 `@Transactional(propagation = MANDATORY)`.** 트랜잭션 밖에서 부르면 `SKIP LOCKED` 잠금이 즉시 풀려 두 인스턴스가 같은 행을 보낸다. **오류가 안 난다.**

**`PublishOutboxHandler` 는 예외를 통째로 안 남긴다.** 모든 도메인의 실패가 지나는 자리라 그 예외가 무엇을 안고 오는지 모른다. 예외 **이름**만 로그와 `last_error` 에 남긴다.

### `@Scheduled` 는 `initialDelay` 를 준다

없으면 컨텍스트가 뜨자마자 한 번 돈다. 검사가 표를 비우는 `TRUNCATE` 와 부딪혀 데드락이 난다.

## 4. 초대 쪽 배선

- `CreateWorkspaceInvitationService` 가 이벤트 발행 대신 **같은 트랜잭션에서** `MEMBER_INVITED` 행을 넣는다
- `InvitationEmailDispatcher` 가 `aggregate_id` 로 초대를 읽어 보낸다. **입력을 전부 다시 읽는다**(claim-check)
- `PENDING` 이 아니면 건너뛴다 — 발행이 밀린 사이 취소·수락·만료됐을 수 있다
- `InvitationEmailListener` · `InvitationEmailExecutorConfig` · `WorkspaceInvitationCreatedEvent` 를 **지운다**

### 토큰이 걸린다

`acceptUrl` 에 **평문 토큰**이 실리는데 DB 에는 SHA-256 digest 만 남는다. 발송을 나중에 하는 쪽이 링크를 재구성할 방법이 없다.

→ **워커가 발송 직전에 발급하고 digest 를 다시 쓴다.** 그러려면 `WorkspaceInvitation.tokenDigest` 가 `val` · `updatable = false` 였던 것을 열어야 한다. **「토큰은 안 바뀐다」는 불변식을 약하게 만드는 것이고 이 이슈에서 가장 무거운 변경이다.** 생성 시 발급하는 토큰은 `NOT NULL` 을 채우려는 것뿐이라 그대로 버려진다.

**재시도하면 새 토큰이 나가고 앞 링크는 죽는다.** 마지막 메일만 유효한 것이 맞다고 봤다.

### SES 예외 로깅을 옮긴다

지우는 `InvitationEmailListener` 에 SES 분기 로깅이 있다 — 「SES 거부 메시지에는 수신자 이메일이 들어갈 수 있습니다」. **그 처리를 디스패처로 옮기고 다시 던진다.** 안 옮기면 공용 poller 가 예외를 통째로 받아 로그에 이메일이 샌다.

## 5. 안 하는 것

- **SQS.** poller 가 핸들러를 직접 부른다. 큐로 옮기는 것은 APP-590
- job 표. 한 번 보내면 끝이라 상태를 들 것이 없다
- `workspace_invitations` **스키마** 변경 (JPA 매핑만 연다)
- 발행 실패에 상한. 멈추면 복구 뒤 사람이 깨워야 한다

## 6. 완료 기준

- [ ] 발송 직전에 프로세스를 내려도 다시 뜬 뒤 그 메일이 나간다
- [ ] SES 가 던지면 `attempts` 가 오르고 다음 tick 에 다시 시도한다
- [ ] 인스턴스 둘이 동시에 집어도 같은 행을 두 번 안 보낸다 — **`SKIP LOCKED` 를 빼면 이 검사가 깨져야 한다**
- [ ] 트랜잭션 밖에서 `claimPending` 을 부르면 터진다
- [ ] 발송 시점 재발급 토큰의 digest 가 DB 와 맞고, 생성 시 digest 와 다르다
- [ ] 발송 전에 취소된 초대는 링크를 안 보낸다
- [ ] `invitationEmailExecutor` 를 쓰는 코드가 0
- [ ] `./gradlew spotlessCheck build` 초록

## 7. 감수하는 것

지금은 재시도가 없어 **중복도 없다.** 재시도를 넣으면 「SES 성공 → 표시 전 사망 → 재발송」 창이 생긴다. **유실을 중복으로 바꾸는 거래**이고 메일에서는 대개 옳지만 공짜는 아니다.

발송 지연 상한이 **즉시 → 10초**가 된다. 커밋 직후 깨우는 경로를 두지 않기로 한 대가다.

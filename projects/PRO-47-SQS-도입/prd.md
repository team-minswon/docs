# PRO-47 SQS 도입

> **무엇을 바꾸는가**: server 가 ai 에게 무거운 일을 맡기는 **같은 일 다섯 갈래가 배선도 다섯 가지**라 재배포·전송 실패가 각각 다른 모양으로 새고, 에이전트 채팅은 답의 정본이 **TTL 600초짜리 Valkey 스트림**이다 → 다섯이 큐 한 쌍으로 합쳐지고, 답은 DB 에 남는다

- 닿는 곳: `heymoa-server` · `heymoa-ai`. **web 은 할 일이 없다**
- 계약 변경: **공개 REST 는 안 바뀐다.** 바뀌는 것은 server↔ai 내부 경계뿐 — 요청 본문의 `callbackUrl` 과 `/internal/v1/callbacks/…` 가 없어진다. 계약 미러(`contracts/specs/openapi3-ai.yml`) 갱신은 [구현 후](../../contracts/README.md)
- 관계: **[PRO-34](../PRO-34-회의-결과-확정과-프로젝트-연결/prd.md) 뒤에 선다.** 이 프로젝트가 바꿀 계기 코드가 PRO-34 브랜치에만 있다(아래 「기준」)
- 판정 근거: 「일을 넘기는 자리」 — 기능 21 전수 판정 · 유실 지도 · 큐 규격 · 비용. 로컬 `heymoa/개선방안/index.html`, 발행본 <https://claude.ai/code/artifact/aa4df11e-2822-4d73-be7f-7d952f4fb026>

## 기준

| | 확인한 것 | 2026-09-14 |
|---|---|---|
| server `origin/main` | `analysis_jobs` 테이블 · `AnalysisWatchdogScheduler` 가 **아직 살아 있다** | `5a707584` |
| server `origin/pro-34/회의-결과-확정과-프로젝트-연결` | main 보다 **6 커밋 앞**. APP-563 이 **분석 워치독만** 지우고 `RequestMeetingAnalysisOnMeetingSettled` 로 계기를 바꿨다. `analysis_jobs` 표와 도메인은 살아 있다 | `e345775a` |
| ai `origin/dev` | `infrastructure/workers/` 에 워커 루프가 이미 둘(`live_dispatch` · `proposal_changes`) | `f4ab8e89` |
| web `origin/dev` = `origin/main` | — | `95d01d0` |

**pro-34 가 main 으로 가기 전에는 시작할 수 없다.** 이 프로젝트가 걷어낼 배선(AFTER_COMMIT 리스너 둘 · `analysisDispatchExecutor` · `callbackUrl`)이 pro-34 에서 방금 다시 쓰였고, main 위에서 고치면 같은 자리를 두 번 고친다.

## 왜 지금

같은 문장으로 적히는 일이 다섯이다 — **「server 가 ai 에게 무거운 일을 맡기고, 결과를 나중에 받아 저장한다.」** 회의 분석·개념 요약·확정 뒤 재점검·에이전트 채팅 턴·도구 승인 재개. 그런데 배선은 다섯 가지다.

| 기능 | 나가는 길 | 돌아오는 길 | 지금 무엇이 새나 |
|---|---|---|---|
| 회의 분석 · 요약 | 행 → POST + 본문에 `callbackUrl` | HTTP 콜백 | 전송 실패 시 WARN 한 줄. 30분 「분석 중」 뒤 실패 |
| 프로젝트 개념 요약 | 같은 모양 | HTTP 콜백 | **계기가 없다** — 부르는 곳이 테스트뿐 |
| 확정 뒤 재점검 · 관계 연결 | 없음 | 없음 | APP-569 가 지금 만드는 중 |
| 에이전트 채팅 턴 | POST (동기 202) | Valkey 스트림 → 1초 워치독 정산 | **스트림이 답의 정본.** TTL 600초 |
| 도구 승인 재개 | POST (동기) | 위와 같음 | 사람 대기가 서버 요청 안에 들어온다 |

배선이 다섯이니 **고칠 곳도 다섯 군데다.** 회의 분석에 아웃박스를 붙여도 개념 요약과 채팅은 그대로 남는다.

그리고 잃으면 안 되는 일이 **JVM 힙**에 쌓여 있다. `invitationEmailExecutor`(core 1 · max 2 · queue 100)와 `analysisDispatchExecutor`(core=max 2 · queue 100) 둘 다 기본 거부 정책이고, 재배포가 큐를 안 기다린다. 초대 메일 쪽 코드에는 `// ponytail: 재시도 없음 — 재초대가 복구 경로` 가 적혀 있다.

**회의 종료 → 요약 스물세 단계에서 신호가 사라질 수 있는 자리가 열일곱**이고, 그중 여덟은 자동으로 아무도 안 줍는다(종점이 「사람이 재요청」). 전수는 판정 근거 문서 02 장.

## 시나리오

회의가 끝나고 요약이 도는 중에 server 배포가 나간다. 지금은 분석 요청이 executor 큐와 함께 사라져 사용자가 「분석 중」을 30분 보다가 실패를 만나고 직접 재요청한다. 뒤에는 요청이 큐에 있으므로 새 인스턴스가 이어 받는다.

에이전트가 답하는 중에 사용자가 탭을 닫는다. 지금은 정산하는 손이 1초 워치독 하나뿐이고 그 워치독이 스레드 둘을 화자 분리 조립과 나눠 쓴다 — 조립이 스레드를 몇 분 물면 정산이 밀리고, 밀린 채 600초가 지나면 **답이 없어진다.** 뒤에는 ai 가 완성본을 큐로 보내므로 답이 DB 에 남는다.

## 흐름

```
server ──enqueue──> heymoa-ai-task.fifo ──> ai 워커
                                              │ 실행
server <──consume── heymoa-ai-result.fifo <──┘ 완성본 또는 s3ref

server ──enqueue──> heymoa-outbound ──> server 워커 (메일 발송)
```

본문에는 **식별자만** 싣는다(claim-check). 입력·자격 증명·전사 원문은 전부 행에 있고 받는 쪽이 스스로 읽는다 — 메시지에 실린 비밀은 DLQ 와 로그에 남는다. 예외는 `ai-result` 의 완성본 하나이고, 256KB 를 넘으면 S3 에 올리고 `s3ref` 만 싣는다.

## 하는 것 — 여덟, 쉬운 것부터

| # | 이슈 | 저장소 | 끝나면 | 왜 이 난이도인가 |
|---|---|---|---|---|
| **1** | **초대 메일 발송을 아웃박스로 옮긴다** — `outbox_messages` · poller · 정리 잡 · 초대 커밋 시 행 INSERT · poller 가 SES 발송 · 토큰 발급을 발송 직전으로 · `invitationEmailExecutor` 삭제. **SQS 안 쓴다** | server | 초대 메일 유실 **0** | server 단독 · 상태 기계 없음 · 외부는 SES 하나 |
| **2** | **스케줄러 스레드 풀 분리** — keepalive 전용 풀 · 아웃박스 poller 전용 풀 · 공용 풀 `poolSize` 상향 | server | 조립이 남의 회의 녹음 끊는 것이 멎는다 | 설정 변경뿐. **큐와 무관한 지금 버그** |
| **3** | **SQS 큐·DLQ 생성과 발행·수신 배선** — 큐 4 + DLQ 4 · 태스크 롤 IAM · `spring-cloud-aws-starter-sqs` · 리스너 규약 · DLQ 알람 · 통합 테스트 방식 결정(**보류 해제**) | server · 인프라 | 큐가 선다 | 새 인프라지만 코드가 얇다 |
| **4** | **초대 메일 발송을 SQS 로 옮긴다** — poller 목적지를 `heymoa-outbound` 로, `@SqsListener` 가 소비 | server | 배선이 증명된다 | 1·3 이 끝나면 **거의 배선만** |
| **5** | **화자 분리 조립·제출을 큐로 옮긴다** — `heymoa-media.fifo` · 리스너가 lease 걸고 전용 executor 에서 실행 · `DiarizationScheduler` 는 백스톱으로 남김 | server | 1분 폴링 → 즉시 | **FIFO 첫 자리** · 상태 기계와 얽힌다 |
| **6** | **에이전트 채팅 턴 결과를 큐로 받는다** — `heymoa-ai-result.fifo` · ai 가 완성본 발행 · server 가 정산 · 워치독 1초→1분 · 256KB 초과분 S3 | server · **ai** | **답이 DB 에 남는다** — 지금 제일 위험한 것이 사라진다 | ai 는 보내기만. 배포 순서가 얽히기 시작 |
| **7** | **회의 분석 요청을 큐로 옮긴다** — `heymoa-ai-task.fifo` · **ai 가 컨슈머가 된다** · `callbackUrl` · 인터널 콜백 · `analysisDispatchExecutor` 제거 · 분석 실행 백스톱 신설 | server · **ai** | **배선 5→1 의 본체** | **아키텍처 전환.** 제일 크다 |
| **8** | **개념 요약·승인 재개·재점검을 같은 큐에 얹는다** — 개념 요약 · 도구 승인 재개 · 확정 뒤 재점검·관계 연결 | server · ai | 패턴 2 다섯 완성 | 7 의 배선에 `kind` 만 더한다 |

**1 · 2 · 3 은 서로 안 막는다** — 1 은 코드, 2 는 설정, 3 은 인프라다. 셋을 같이 시작할 수 있고 **4 부터 일렬**이다.

### 1 을 SQS 없이 하는 이유

초대 메일은 6조건 중 둘이 거짓이다 — **처리가 길지 않고**(SES 왕복 수백 ms), **재발행이 안전하지 않다**(두 통 가면 안 된다). 그리고 지금 새는 셋(재배포가 발송 대기분을 버린다 · 재시도 0 · executor 큐 포화)이 **전부 아웃박스 행 하나로 막힌다.** SQS 가 여기에 순수하게 더하는 값이 거의 없다.

1 을 먼저 두는 이유는 초대 메일을 고치려는 것이 아니라 **아웃박스 스키마를 큐 없이 검증**하려는 것이다. 실제로 스파이크가 그렇게 `group_key` 구멍을 찾았다. 4 에서 목적지만 큐로 바꾸면 핸들러는 그대로다.

**거래 하나는 명시한다** — 지금은 재시도가 없어 **중복도 없다.** 재시도를 넣으면 「SES 성공 → 표시 전 사망 → 재발송」 창이 생긴다. **유실을 중복으로 바꾸는 거래**이고, 메일에서는 대개 옳지만 공짜는 아니다.

### 1 에만 있는 어려움 — 평문 토큰

`InvitationEmailListener` 가 `acceptUrl = "$webBaseUrl/invite?token=${event.token}"` 를 만든다. DB 에는 SHA-256 digest 만 남기므로 **claim-check 를 그대로 못 쓴다** — 아웃박스 행에 넣으면 평문이 DB 에 남고 큐에 실으면 DLQ 와 로그에 남는다. **워커가 발송 직전에 발급하고 digest 를 쓴다.** 재시도하면 새 토큰이 나가고 앞 링크는 죽는데, 마지막 메일만 유효한 것이 옳다.

## 아웃박스 — 공용 표 하나

`outbox_messages` 한 표에 모든 도메인의 발행이 들어간다. **논쟁으로 정하지 않고 짜 보고 정했다** — worktree `spike/pro-47-outbox`(베이스 `e345775a`), 프로덕션 175줄 · 검사 104줄, 5/5 통과.

### 왜 공용인가

| | **공용 표** | 도메인 행에 표시 열 |
|---|---|---|
| 일회 비용 | 표 1 · 슬라이스 1 · 정리 잡 1 | 0 |
| **도메인 하나 늘 때** | **행 INSERT 한 줄** | 열 마이그레이션 + 조회·표시 구현 + 추상 하나 |
| poller | 쿼리 하나 | 쿼리 N개 |
| 정리 | 필요 | 불필요 |
| **도메인 표 스키마 변경** | **0개** | 넷 다 |

일회 비용이 비싸고 **반복 비용이 싸다.** 지금 도메인이 넷이고 알림·삭제 정리가 뒤에 온다.

이 저장소에 **반대 방향 선례가 있다** — `V45__publish_from_ledger.sql` 이 노트 토픽 발행을 「별도 outbox 표 → 원장 run 행」으로 옮기고 `DROP TABLE context_outbox_events` 했다. 그 근거는 「발행 단위가 run 이다」, 즉 **발행 대상이 하나일 때의 판단**이다. 노트 토픽은 종착지가 Pub/Sub 이라 이 표를 지나지 않으므로 둘이 공존한다.

### 스키마 — 짜 보고 고친 것 셋

```sql
CREATE TABLE outbox_messages
(
  id           VARCHAR(13)  NOT NULL,
  event_type   VARCHAR(48)  NOT NULL,
  group_key    VARCHAR(13),              -- FIFO MessageGroupId. Standard 면 NULL
  aggregate_id VARCHAR(13)  NOT NULL,    -- 처리 대상
  attempts     INTEGER      NOT NULL DEFAULT 0,
  last_error   TEXT,
  created_at   TIMESTAMPTZ  NOT NULL,
  updated_at   TIMESTAMPTZ  NOT NULL,
  published_at TIMESTAMPTZ,
  CONSTRAINT pk_outbox_messages PRIMARY KEY (id),
  CONSTRAINT ck_outbox_messages_attempts CHECK (attempts >= 0)
);

CREATE INDEX idx_outbox_messages_unpublished
  ON outbox_messages (created_at, id) WHERE published_at IS NULL;
```

① **그룹과 대상은 다른 값이다.** 처음엔 `aggregate_id` 하나로 `MessageGroupId` 와 처리 대상을 같이 담으려 했는데 FIFO 셋이 안 맞았다 — 회의 분석은 GroupId 가 `noteId` 이고 대상은 `analysisJobId` 다. 갈랐다. **표 없이 논쟁만 했으면 못 봤다.**

② **본문 열을 안 둔다.** 열이 없는 것이 claim-check 다. 두면 거기 입력이 실리기 시작하고, 그러면 재시도 때 낡은 입력이 나가고 DLQ 와 로그에 원문이 남는다. 받는 쪽은 `event_type` · `aggregate_id` 로 행을 찾아 스스로 읽는다.

③ **`event_type` CHECK 을 안 건다.** 이 저장소 관례지만 공용 표에서는 **이벤트가 늘 때마다 마이그레이션 하나**를 요구한다. enum 이 이미 막는다.

`aggregate_id` 가 여러 표를 가리켜 **FK 를 못 건다.** 30일 뒤 지우는 전이 행이라 감수한다.

### DedupId 는 아웃박스 행의 `id` 다

poller 가 보내고 표시하기 전에 죽어 같은 행을 다시 보내도 **5분 창 안이면 SQS 가 거른다.** 행 하나 = 메시지 하나가 중복 차단까지 공짜로 준다.

### 조용히 깨지는 자리 하나

`claimPending` 을 트랜잭션 밖에서 부르면 `SKIP LOCKED` 가 잡은 잠금이 즉시 풀려 두 인스턴스가 같은 행을 보낸다. **오류가 안 난다.** `@Transactional(propagation = MANDATORY)` 로 강제하고 검사로 고정했다.

### 브로커는 포트 뒤에 둔다

`OutboxDispatcher` 는 「이 행으로 무엇을 하나」이고, 그중 **브로커로 나가는 것들이 지나는 수단**은 `MessageProducer` 하나다 — `send(destination, body, groupKey, deduplicationKey)`. SQS 일 수도 SNS 일 수도 있고, 바꿀 때 구현 하나만 갈린다. 목적지와 본문을 정하는 것은 디스패처의 몫이다.

브로커를 안 지나는 이벤트는 이 경계를 지나지 않는다 — 초대 메일은 이미 포트인 `SendInvitationEmailHandler` 로 SES 에 바로 간다.

### 정리 잡

`published_at IS NOT NULL AND created_at < now - 30d` 삭제, 하루 한 번. 도메인 행 방식엔 없던 비용이다.

## job 표 — 손대지 않는다

아웃박스가 발행을 맡으므로 도메인 표는 **상태만** 든다.

| 표 | 이번에 바뀌나 |
|---|---|
| `workspace_invitations` | **안 바뀐다.** 아웃박스 행이 발송 여부를 든다. job 표도 안 만든다 |
| `diarization_jobs` | 안 바뀐다 — `stage` · `outcome` · lease · 산출물 그대로 |
| `analysis_jobs` | 안 바뀐다. **APP-563 이 지운 것은 워치독뿐**이고 표와 도메인은 살아 있다 |
| `meeting_analysis_requests` · `project_analysis_requests` | 안 바뀐다 — 요청·콜백 **원문 보관소**다 |
| `agent_chat_turns` | 안 바뀐다. 워치독 주기만 1초 → 1분 |

**공용 표의 값이 실제로 나타나는 자리가 여기다 — 도메인 넷 중 스키마가 바뀌는 표가 0개다.**

실행 재시도 횟수는 어디에도 안 둔다. SQS 가 `ApproximateReceiveCount` 로 세고 `maxReceiveCount` 3 에서 DLQ 로 보낸다. 아웃박스의 `attempts` 는 **발행** 재시도이고 다른 수다.

## poller — 하나

발행 백스톱은 **`@Scheduled` 하나 · 쿼리 하나**다. 도메인은 행을 INSERT 할 뿐이고 poller 는 표 하나를 훑는다.

| 노브 | 값 | 왜 그 값인가 |
|---|---|---|
| 주기 | **10초** | **커밋 직후 깨우는 경로를 두지 않는다.** 그 경로는 executor 하나이거나 요청 스레드에서 외부 왕복을 기다리는 것 둘 중 하나인데, 주기를 짧게 잡으면 둘 다 없이 끝난다. 이 값이 곧 발송 지연의 상한이다 |
| 유예 | **0** | 즉시 경로가 없으니 겹칠 것이 없다 |
| 배치 | **한 트랜잭션에 한 건 · tick 당 최대 100회** | 집기와 내보내기가 한 트랜잭션이어야 `SKIP LOCKED` 잠금이 유지된다. 100건을 한 트랜잭션에 묶으면 외부 왕복 100번 동안 커넥션 하나를 문다 |
| 잠금 | `FOR UPDATE SKIP LOCKED` | advisory lock 하나면 한 인스턴스만 돌아 처리량이 반이 된다. 발행 순서는 `MessageGroupId` 가 잡는다 |
| 발행 실패 | `attempts++` · 표시 안 함 → 다음 tick | **상한을 두지 않는다.** 멈추면 SQS 가 복구돼도 사람이 깨워야 한다. `attempts >= 5` 면 경고 로그 + 메트릭 |
| 스레드 | **전용 풀** | `taskScheduler` 에 넣지 않는다 |

같은 `group_key` 에 미발행 행이 둘 이상 쌓이면 `SKIP LOCKED` 가 순서를 뒤집을 수 있다. 그런 경우가 실제로 생기는지는 **미측정**이고, 생기면 `group_key` 단위 advisory lock 이 답이다.

### 실행 백스톱은 도메인별로 남는다

컨슈머가 메시지를 짧게 물고 지운 뒤 죽으면 SQS 가 못 잡는다. 그 그물은 도메인이 각자 든다.

| 백스톱 | 대기 조건 | 지금 | 뒤 |
|---|---|---|---|
| 화자 분리 진행 | `stage='READY' OR (ASSEMBLING AND lease_expires_at < now)` | 1분 (`DiarizationScheduler`) | **그대로** |
| 화자 분리 회수 | `stage='SUBMITTED' AND submitted_at < now-10m` | 1분 (같은 클래스) | **그대로** |
| 채팅 정산 | `status='IN_PROGRESS'` | **1초** | **1분** — 정산 트리거가 큐로 오면 1초일 이유가 없다 |
| 분석 실행 | `status` 가 진행 중인데 진전이 없다 | **없다** — APP-563 이 워치독을 지웠다 | **새로 · 5분** |
| 노트 토픽 발행 | `published_at IS NULL` | 5초 + 커밋 kick | **그대로** — 이 프로젝트가 안 건드린다 |

### 스레드 풀을 가른다

`taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 **일곱** 물려 있다. keepalive 는 8초마다 돌아야 하고 조립은 몇 분을 무는데 같은 두 스레드를 쓴다 — 그것이 Soniox 상한(20초)에 걸려 남의 회의 녹음을 끊었다. 위 표대로면 아홉이 된다.

- 지연에 민감한 것(keepalive)은 **전용 풀**로 뺀다
- 아웃박스 poller 도 **전용 풀**
- 나머지 백스톱은 공용 풀에 두고 `poolSize` 를 늘린다
- SQS 리스너는 스케줄러 풀을 **아예 안 쓴다** — 자기 컨테이너·자기 executor 다

**큐를 넣지 않아도 고쳐야 하는 자리이고, 큐를 넣으면 반드시 같이 해야 하는 자리다.**

## 큐 규격 — 종류 · DLQ · 옵션

### 큐 넷

| 큐 | 종류 | 싣는 것 | GroupId | DedupId | visibility |
|---|---|---|---|---|---|
| `heymoa-ai-task.fifo` | **FIFO** | 분석 · 요약 · 채팅 턴 · 승인 재개 · 개념 요약 — `{ kind, requestId }` | `noteId` · `projectId` · `chatId` | `requestId` | 5분 |
| `heymoa-ai-result.fifo` | **FIFO** | 위의 결과 — `{ kind, requestId, 결과 \| s3ref }` | 같은 값 | `requestId` | 30초 |
| `heymoa-media.fifo` | **FIFO** | 조립 kick · 제출 kick — `{ kind, jobId }` | `noteId` | `jobId:stage` | 2분 |
| `heymoa-outbound` | Standard | 초대 메일 — `{ kind, id }` | — | — | 2분 |

이름에 환경 접두어를 붙이지 않는다 — ECS 서비스가 `heymoa-server` · `heymoa-ai` 로 이미 그 관례다.

### 왜 그 종류인가

| | 이유 |
|---|---|
| `ai-task` · `ai-result` 가 FIFO | 같은 노트·대화에 대한 일이 **동시에 두 개 돌면 안 된다.** 지금 `pg_advisory_lock` 이 스레드를 잠가서 하는 일을 `MessageGroupId` 가 잠그지 않고 한다 |
| `media` 가 FIFO | 같은 노트를 두 번 조립하면 **과금이 두 배**고 먼저 보낸 잡의 결과를 영영 못 받는다. GroupId 가 동시 실행을, DedupId 가 5분 창을 막는다 |
| `outbound` 가 Standard | 초대 메일은 순서도 그룹도 필요 없다. **싸고 처리량 제한이 없다** |
| 넷으로 가른 이유 | 성격이 섞이면 **몇 분짜리 조립·LLM 뒤에 메일이 줄을 선다.** 이미 코드가 같은 이유로 executor 를 갈라 놨다 |

### DLQ 넷

| 본 큐 | DLQ | 제약 |
|---|---|---|
| `heymoa-ai-task.fifo` | `heymoa-ai-task-dlq.fifo` | **FIFO 큐의 DLQ 는 FIFO 여야 한다** — 이름이 `.fifo` 로 끝나지 않으면 `RedrivePolicy` 를 못 건다 |
| `heymoa-ai-result.fifo` | `heymoa-ai-result-dlq.fifo` | 〃 |
| `heymoa-media.fifo` | `heymoa-media-dlq.fifo` | 〃 |
| `heymoa-outbound` | `heymoa-outbound-dlq` | Standard 는 Standard DLQ |

- **만드는 순서**: DLQ 를 먼저 만들고 그 ARN 을 본 큐의 `RedrivePolicy` 에 넣는다
- **알람**: DLQ 의 `ApproximateNumberOfMessagesVisible >= 1`. 「나중에 보자」가 아니라 「지금 봐라」다
- **재처리**: DLQ redrive(`StartMessageMoveTask`). 원문이 아니라 식별자만 실려 있으므로 재처리해도 **행이 정본**이다
- **보존**: 14일 (SQS 최댓값). 주말을 두 번 넘긴다

### 옵션

| 노브 | 값 | 왜 그 값인가 |
|---|---|---|
| 롱 폴링 (`ReceiveMessageWaitTimeSeconds`) | **20초** | SQS 최댓값. 빈 수신 과금을 최소로 누른다 |
| 배치 수신 | **1** | 메시지 하나가 일 하나다. 10개를 받아 놓고 하나에서 죽으면 나머지 아홉이 visibility 만료를 기다린다 |
| `maxReceiveCount` | **3** | 일시 장애는 2회 안에 회복된다. 3회면 사람이 볼 문제다 |
| 메시지 보존 (본 큐) | **4일** (기본) | 백스톱이 5분 안에 다시 넣는다. 길게 잡을 이유가 없다 |
| `ContentBasedDeduplication` | **끈다** | 본문이 `{kind, requestId}` 라 같은 일의 재요청과 진짜 중복을 본문으로 못 가른다. **DedupId 를 명시**한다 |
| `FifoThroughputLimit` | **`perQueue`** (기본) | `perMessageGroupId` 는 고처리량용이고 이 규모에 필요 없다 |
| 서버측 암호화 | **SSE-SQS** (기본) | KMS 키를 소유할 이유가 없다. 어차피 본문에 비밀을 안 싣는다 |
| 리스너 규약 | 받자마자 전용 executor 로 넘기고 즉시 반환 | 리스너 스레드에서 무거운 일을 하면 visibility 가 만료되며 같은 일이 두 번 돈다 |
| 멱등 | **큐가 아니라 행이 보장한다** | FIFO `DedupId` 는 5분 창이고 Standard 는 중복이 정상이다. 받는 쪽은 항상 조건부 UPDATE 를 통과한다 — 이 코드베이스는 이미 그렇게 돼 있다 |
| 메시지 본문 | **식별자만**(claim-check). 자격 증명 금지 | 메시지에 실린 비밀은 DLQ 14일과 로그에 남는다. 예외는 `ai-result` 의 완성본 하나이고 256KB 를 넘으면 S3 |

## 통합 테스트 — **보류**

> 🟡 **정하지 않았다.** 아래는 후보 비교까지다. 첫 이슈를 쓸 때 결정한다.

후보는 ElasticMQ 를 `GenericContainer` 로 띄우는 쪽이다. LocalStack 이 아닌 이유는 — 그쪽의 강점은 S3·SES 까지 한 번에 되는 것인데 이 저장소는 둘 다 테스트 더블로 가리고 있어(`RecordingInvitationEmailSender` · S3 스텁) 남는 요구가 SQS 하나다. 이미지가 수십 MB 대 수백 MB 이고 기동이 1~2초 대 십수 초다.

Testcontainers 모듈이 없는 것이 오히려 맞다 — **`ValkeyContainerInitializer` 가 정확히 같은 방식**이라 새 의존성이 0 이다. initializer 는 `AbstractIntegrationTest` 의 `initializers` 에 넣는다. 개별 검사에서 `@Import` 하면 컨텍스트 캐시 키가 갈라져 컨텍스트가 한 벌씩 더 뜬다 — 그 파일 주석에 실측이 적혀 있다.

이 길로 가면 컨테이너는 **항상 뜬다.** 스위트가 시작할 때 하나 떠서 전 통합 검사가 공유한다 — Postgres·Valkey 와 같다. 목으로 대신하지 않는다. 값은 스위트 기동 +1~2초다.

### 큐 위에서만 확인되는 검사 셋 — 이건 꼭 쓴다

| 무엇을 보나 | 목으로 되나 |
|---|---|
| FIFO `MessageGroupId` 가 같은 그룹을 **직렬화**하나 | **안 된다** |
| visibility 만료 뒤 **재배달**되나 | **안 된다** |
| `maxReceiveCount` 3 뒤 **DLQ** 로 가나 | **안 된다** |

**값만 흉내 내고 재배달·직렬화를 지우면 큐를 산 이유가 검사에서 사라진다.**

나머지는 원래 Spring 컨텍스트를 안 띄우는 단위 검사라 컨테이너와 무관하다 — 아웃박스 행이 비즈니스 커밋과 같은 트랜잭션에 생기나(Postgres 만), poller 가 `published_at` 을 찍나(발행 포트를 더블로), 컨슈머 핸들러가 조건부 UPDATE 를 통과하나(핸들러 직접 호출).

### 손이 가는 자리 넷

| | |
|---|---|
| 큐 생성 | 리스너는 큐가 없으면 못 뜬다. 컨테이너 `init` 에서 SDK 로 만든다 — **DLQ 를 먼저** 만들고 그 ARN 을 `RedrivePolicy` 에 넣어 본 큐를 만든다 |
| 검사 사이 격리 | `PostgresDataCleanupExtension` 옆에 purge 확장 하나. 실제 SQS 의 `PurgeQueue` 60초 제한이 ElasticMQ 엔 없다 |
| 비동기 | 리스너가 컨텍스트와 함께 뜨므로 검사가 비동기가 된다. Awaitility 는 `spring-boot-starter-test` 로 이미 들어와 있고 쓰고 있다 |
| visibility 검사 | 5분 만료를 기다릴 수 없다. `visibility=2s` 짜리 전용 큐를 하나 더 만들어 재배달만 본다 |

### ElasticMQ 가 못 보는 것

- **IAM 을 안 본다.** 권한 오류는 검사가 못 잡는다 (LocalStack 무료판도 같다). 스테이징 배포가 그 자리다
- **`DedupId` 5분 창**은 검사에서 못 기다린다 — **미확인**으로 남긴다
- **Extended Client(S3 claim-check)** 는 S3 가 없어 여기서 못 돈다. 기존 S3 더블과 붙여 따로 본다

## 안 하는 것

### 큐가 아닌 것 — 판정이 끝났다

| 뺀 것 | 왜 |
|---|---|
| **DB 큐를 큐로 대체하기** | `diarization_jobs` · `transcript_analysis_runs` · `agent_chat_turns` 는 **상태 머신이지 작업 목록이 아니다.** 큐는 그 위에 얹는 kick 이고 테이블은 백스톱으로 남는다 |
| 노트 토픽 팬아웃 | SQS 는 분배지 팬아웃이 아니다. Pub/Sub 그대로 |
| 토큰 델타 스트리밍 | 초당 수십 개 연속 데이터. Valkey 스트림 그대로 — 단계 3 뒤에는 **순수 뷰**가 되어 잃어도 된다 |
| 채팅 중지 | **실행 중인 그 프로세스**에 닿아야 한다. 큐에 넣으면 노는 워커가 받는다. `heymoa:turn:{turnId}:cancel` 키 그대로 |
| 회의 결과 확정 | 원자성이 요구사항이다 |
| 실시간 맥락 분석 배정 | 주기 배치가 본질이고 지연 예산이 초 단위다 |

### 이번에 안 하는 것

| 뺀 것 | 왜 · 언제 |
|---|---|
| **조립을 별도 ECS 서비스로 빼기** | 여기서 필요한 것은 프로세스 분리가 아니라 **스레드 풀 격리**다. 서비스를 늘리면 배포·비용·관측이 같이 는다. CPU 경합이 실제로 재어지면 그때 |
| 삭제 뒤 S3 음성 정리 | 지금 **아예 안 하는 기능**이다 — 행만 지우고 객체는 수명주기에 미뤄 뒀다. 기능이 생길 때 `heymoa-outbound` 에 얹는다 |
| 푸시 · 메일 알림 | 기능이 없다. 인앱 알림은 DB 쓰기뿐이라 큐가 아니다 |
| 큐 깊이로 오토스케일링 | 배압을 **관측**하는 것까지가 이번. 태스크 수를 움직이는 것은 이중화 과제 쪽이다 |
| 백스톱 제거 | **지우지 않는다.** 큐가 사는 것은 「즉시」이지 「확실히」가 아니다. 유실되지 않는다는 가정은 배포·권한·리전 장애 앞에서 깨진다 |
| web 변경 | 공개 REST 가 안 바뀐다. 분석 흐름 상태 화면(APP-464)은 이 프로젝트 밖이다 |

### 사지 않는 것 — 다시 꺼내지 않는다

| 후보 | 기각 이유 |
|---|---|
| CDC (Debezium · DMS) | `rds.logical_replication` 이 정적 파라미터라 재부팅이 필요하고, 컨슈머가 멈춰 replication slot 이 안 밀리면 WAL 이 쌓여 **RDS 가 선다.** 큐 하나 아끼려고 DB 를 세울 위험을 산다 |
| LISTEN / NOTIFY | 내구성이 없다(구독자가 없으면 사라진다) · 페이로드 8,000바이트 · 인스턴스마다 전용 커넥션 상시 점유. 백스톱이 어차피 필요하다 |
| Kafka · MSK | 보존·재생·파티션 순서가 필요한 규모가 아니다. 교차점이 초당 30 메시지인데 예상은 그 1/80 지점이다 |
| Amazon MQ | 브로커 인스턴스를 소유하게 된다. 이중화하면 지금 인프라 전체보다 비싸진다 |
| 잡 페이로드를 메시지에 싣기 | 256KB 상한 · DLQ 에 남는 원문 · 재시도 때 낡은 입력. **행이 정본**이면 셋 다 없다 |
| job 테이블을 `jobs(kind, subject_id, stage, …)` 하나로 합치기 | `kind` 마다 stage 집합·외부 식별자·산출물이 달라 CHECK·FK·partial index 를 못 건다. DB 가 지켜 주던 것이 전부 앱 코드로 내려간다 |
| 도메인 행에 발행 표시 열을 두기 | 도메인이 늘 때마다 열 마이그레이션과 조회·표시 구현이 따라온다. 공용 표면 행 INSERT 한 줄이고, **도메인 표 스키마가 하나도 안 바뀐다** |
| ai 쪽에 아웃박스 | 채팅 완료는 ai 가 발행자인데 Python·LangGraph 에 그 장치를 세울 값이 없다. server 의 백스톱 워치독이 그물이고 이미 있다 |

## 비용

**큐 4 + DLQ 4 · 월 약 $0.02.** 과금 단위는 API 요청이고, 큐가 비어 있어도 나가는 **빈 수신**이 고정비다.

| 항목 | 계산 | 월 요청 |
|---|---|---|
| 빈 수신 — server | 큐 3 × 태스크 2 × 3회/분 | 777,600 |
| 빈 수신 — ai | 큐 1 × 태스크 2 × 3회/분 | 259,200 |
| 실제 메시지 | 건당 send+receive+delete 3요청 | **미측정** |
| 합 | | **1,036,800** |

무료 구간이 월 100만이라 **3.7만 건 초과**, FIFO $0.5/M 기준 **월 $0.02** 다. 큐를 셋으로 줄이면 무료 안(78만)이지만, 초대 메일과 조립을 한 큐에 섞으면 **몇 분짜리 조립 뒤에 메일이 줄을 선다** — 이미 코드가 같은 이유로 executor 를 갈라 놨다. $0.02 로 살 수 있는 격리다.

실제 메시지 건수는 **미측정**이다(회의·채팅 볼륨을 안 쟀다). AWS ap-northeast-2 공개 요금표 정가 기준 — Cost Explorer·Pricing API 는 SCP 로 막혀 있다.

## 다 됐다고 판단하는 기준

| 기준 | 어떻게 확인하나 |
|---|---|
| 초대 메일이 **재배포를 견딘다** | 발송 직전에 태스크를 내리고, 새 태스크가 그 메일을 보낸다 |
| 답이 흐르는 중 탭을 닫고 **10분 뒤** 돌아와도 답이 있다 | 스트림 TTL(600초) 밖. 지금은 없어진다 |
| 회의 분석 요청이 **재배포를 견딘다** | 요청 직후 server 재시작 → 새 인스턴스가 이어 받는다 |
| ai 태스크가 도중에 죽어도 **같은 일이 다시 돈다** | visibility 만료 → 재배달. 3회 실패면 DLQ |
| `callbackUrl` 을 쓰는 코드가 **0** | grep. 인터널 콜백 엔드포인트도 같이 |
| `analysisDispatchExecutor` · `invitationEmailExecutor` 가 **없다** | grep |
| 같은 초대 메일이 **두 번 안 나간다** | 아웃박스 행의 `published_at` 조건부 UPDATE |
| 조립이 몇 분 돌아도 **keepalive 가 안 굶는다** | 조립 중 `transcription.soniox.keepalive` 로그 간격. 지금은 8초를 넘긴다 |
| 같은 요청이 **두 번 과금되지 않는다** | 조건부 UPDATE 가 두 번째를 떨군다 |
| 큐가 죽어도 **앱이 뜬다** | 큐 권한을 뺀 채 기동. 헬스는 살고 해당 기능만 실패 |
| 백스톱이 **살아 있다** | 큐 발행을 막아도 5분 안에 행이 처리된다 |

## 안 잰 것

- 회의·채팅의 실제 메시지 건수. 위 비용 계산의 「실제 메시지」 칸
- 큐를 거치며 늘어나는 지연. 지금 HTTP 직접 호출 대비
- ai 워커의 동시 처리량과 `MessageGroupId` 당 직렬화가 만드는 대기

## 이슈

아직 없다. 위 「하는 것」의 1~8 을 각각 이슈로 만든다. **첫 이슈는 1** 이고, 2·3 은 그것과 병렬로 시작할 수 있다.

스파이크 `spike/pro-47-outbox` 가 1 의 절반(표 · 엔티티 · 리포지토리 · 검사 다섯)을 이미 들고 있다.

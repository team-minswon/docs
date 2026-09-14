# APP-X-3 인프라 — 무엇을 어떻게 만드나

갱신: 2026-09-14 · 리전 `ap-northeast-2`

값의 근거는 [큐 규격](../../docs/큐-규격.md)에 있다. 여기는 **만드는 절차**다.

## 순서가 중요하다

1. **DLQ 넷을 먼저** 만든다
2. 각 DLQ 의 ARN 을 본 큐의 `RedrivePolicy` 에 넣어 본 큐 넷을 만든다
3. ECS 태스크 롤에 큐별 권한을 붙인다
4. DLQ 알람 넷을 건다

**거꾸로 하면 본 큐를 만든 뒤 `RedrivePolicy` 를 다시 붙여야 하고, 그 사이에 들어온 메시지는 DLQ 없이 사라진다.**

## 큐 여덟

| 본 큐 | DLQ | 종류 | visibility |
|---|---|---|---|
| `heymoa-ai-task.fifo` | `heymoa-ai-task-dlq.fifo` | FIFO | 5분 |
| `heymoa-ai-result.fifo` | `heymoa-ai-result-dlq.fifo` | FIFO | 30초 |
| `heymoa-media.fifo` | `heymoa-media-dlq.fifo` | FIFO | 2분 |
| `heymoa-outbound` | `heymoa-outbound-dlq` | Standard | 2분 |

**FIFO 큐의 DLQ 는 FIFO 여야 한다.** 이름이 `.fifo` 로 안 끝나면 `RedrivePolicy` 를 못 건다 — 콘솔에서 조용히 후보 목록에 안 뜬다.

이름에 환경 접두어를 안 붙인다. ECS 서비스가 `heymoa-server` · `heymoa-ai` 로 이미 그 관례다.

## 본 큐 공통 속성

| 속성 | 값 |
|---|---|
| `ReceiveMessageWaitTimeSeconds` | `20` |
| `MessageRetentionPeriod` | `345600` (4일, 기본) |
| `RedrivePolicy.maxReceiveCount` | `3` |
| `ContentBasedDeduplication` (FIFO) | `false` |
| `FifoThroughputLimit` (FIFO) | `perQueue` (기본) |
| `SqsManagedSseEnabled` | `true` |

## DLQ 공통 속성

| 속성 | 값 |
|---|---|
| `MessageRetentionPeriod` | `1209600` (14일, 최댓값) |
| `FifoQueue` | 짝이 되는 본 큐와 같게 |

## IAM

ECS **태스크 롤**에 붙인다(실행 롤이 아니다). 큐 ARN 을 열거하고 와일드카드를 쓰지 않는다 — 다른 계정 리소스가 같은 접두어를 갖게 되는 날을 대비한다.

| 주체 | 큐 | 액션 |
|---|---|---|
| `heymoa-server` 태스크 롤 | `heymoa-outbound` · `heymoa-media.fifo` · `heymoa-ai-result.fifo` | `SendMessage` · `ReceiveMessage` · `DeleteMessage` · `ChangeMessageVisibility` · `GetQueueAttributes` |
| 〃 | `heymoa-ai-task.fifo` | `SendMessage` · `GetQueueAttributes` |
| `heymoa-ai` 태스크 롤 | `heymoa-ai-task.fifo` | `ReceiveMessage` · `DeleteMessage` · `ChangeMessageVisibility` · `GetQueueAttributes` |
| 〃 | `heymoa-ai-result.fifo` | `SendMessage` · `GetQueueAttributes` |

DLQ 에는 애플리케이션 권한을 안 준다. SQS 가 스스로 옮기고, 재처리는 사람이 콘솔·CLI 로 한다.

## 알람

큐별 DLQ 에 하나씩 — `ApproximateNumberOfMessagesVisible >= 1`, 5분 주기, 1회 위반.

**임계값이 1 인 이유**: DLQ 는 `maxReceiveCount` 3 을 넘긴 것만 들어온다. 한 건이라도 들어왔으면 일시 장애가 아니다.

## 재처리

`StartMessageMoveTask` 로 DLQ → 본 큐. 메시지에 식별자만 실려 있으므로 **재처리해도 행이 정본**이고 낡은 입력이 나가지 않는다.

## 확인

- [ ] `aws sqs get-queue-attributes` 로 여덟 큐의 위 속성이 실제 값과 맞는다
- [ ] 본 큐 넷에 `RedrivePolicy` 가 붙어 있고 대상이 짝 DLQ 다
- [ ] 태스크 롤로 다른 큐에 `SendMessage` 하면 거부된다
- [ ] DLQ 에 메시지를 하나 넣으면 알람이 울린다

# APP-589 인프라 — 무엇을 어떻게 만드나

리전 `ap-northeast-2`. 무엇을 가르고 무엇을 안 만드는지는 [spec](spec.md) 과 [큐 규격](../../docs/큐-규격.md)에 있다. 여기는 **만드는 절차와 값**이다.

## 순서가 중요하다

1. **DLQ 둘을 먼저** 만든다
2. 각 DLQ 의 ARN 을 본 큐의 `RedrivePolicy` 에 넣어 본 큐 둘을 만든다
3. ECS 태스크 롤에 큐별 권한을 붙인다
4. DLQ 알람 둘을 건다

**거꾸로 하면 본 큐를 만든 뒤 `RedrivePolicy` 를 다시 붙여야 하고, 그 사이에 들어온 메시지는 DLQ 없이 사라진다.**

## 큐 넷

| 본 큐 | DLQ | 종류 | visibility | 싣는 것 |
|---|---|---|---|---|
| `heymoa-outbound` | `heymoa-outbound-dlq` | Standard | 2분 | 바깥으로 나가는 것 — 지금은 초대 메일 |
| `heymoa-media` | `heymoa-media-dlq` | Standard | 2분 | server 안의 무거운 미디어 일 — 조립·제출 kick |

**둘 다 Standard 다.** 실제 배제는 `diarization_jobs` 의 lease 와 `FOR UPDATE SKIP LOCKED` 가 하고, 같은 행이 두 번 나가는 것은 아웃박스의 `PUBLISHED` 가 막는다. FIFO 는 그 위의 약한 사본이면서 그룹 단위 head-of-line blocking 을 새로 만든다 — 근거는 [spec](spec.md) 의 「FIFO 를 사지 않는다」.

**`visibility` 는 리스너가 붙잡는 시간에 맞춘다.** 둘 다 받자마자 전용 executor 로 넘기고 즉시 반환하므로 짧다 — 조립 길이(몇 분)에 맞추지 않는다. 그러면 죽은 워커의 메시지가 그만큼 묶이고 lease 백스톱과 큐가 서로 다른 판정을 든다.

**이름에 환경 접두어도 `-processing` 같은 접미어도 안 붙인다.** ECS 서비스가 `heymoa-server` · `heymoa-ai` 로 이미 그 관례이고, 모든 큐가 처리할 일을 싣는다.

**지금 안 만드는 큐**: ai 에게 일을 보내고 결과를 받는 쌍은 그 일을 큐로 옮기는 이슈가 열릴 때 만든다. [보류](../../docs/issue-map.md) 상태라 지금 만들면 아무도 안 읽는 큐가 선다.

## 본 큐 공통 속성

| 속성 | 값 |
|---|---|
| `ReceiveMessageWaitTimeSeconds` | `20` (long polling) |
| `MessageRetentionPeriod` | `345600` (4일, 기본) |
| `RedrivePolicy.maxReceiveCount` | `3` |
| `SqsManagedSseEnabled` | `true` |

## DLQ 공통 속성

| 속성 | 값 |
|---|---|
| `MessageRetentionPeriod` | `1209600` (14일, 최댓값) — 주말을 두 번 넘긴다 |

## IAM

ECS **태스크 롤**에 붙인다(실행 롤이 아니다). 큐 ARN 을 열거하고 와일드카드를 쓰지 않는다 — 다른 계정 리소스가 같은 접두어를 갖게 되는 날을 대비한다.

| 주체 | 큐 | 액션 |
|---|---|---|
| `heymoa-server` 태스크 롤 | `heymoa-outbound` · `heymoa-media` | `SendMessage` · `ReceiveMessage` · `DeleteMessage` · `ChangeMessageVisibility` · `GetQueueAttributes` |

`heymoa-ai` 태스크 롤에는 **아직 아무 권한도 안 준다.** 그쪽이 쓰는 큐를 이번에 안 만든다.

DLQ 에는 애플리케이션 권한을 안 준다. SQS 가 스스로 옮기고, 재처리는 사람이 콘솔·CLI 로 한다.

## 알람

DLQ 마다 하나씩 — `ApproximateNumberOfMessagesVisible >= 1`, 5분 주기, 1회 위반.

**임계값이 1 인 이유**: DLQ 는 재배달 상한을 넘긴 것만 들어온다. 한 건이라도 들어왔으면 일시 장애가 아니다.

## 재처리

`StartMessageMoveTask` 로 DLQ → 본 큐. 메시지에 식별자만 실려 있으므로 **재처리해도 행이 정본**이고 낡은 입력이 나가지 않는다.

## 확인

- [ ] `aws sqs get-queue-attributes` 로 네 큐의 위 속성이 실제 값과 맞는다
- [ ] 본 큐 둘에 `RedrivePolicy` 가 붙어 있고 대상이 짝 DLQ 다
- [ ] 태스크 롤로 다른 큐에 `SendMessage` 하면 거부된다
- [ ] DLQ 에 메시지를 하나 넣으면 알람이 울린다

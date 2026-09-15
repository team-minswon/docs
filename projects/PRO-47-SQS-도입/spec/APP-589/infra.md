> **이 문서는 유효하다.** APP-589 는 [접혔지만](spec.md) 여기 적힌 큐 넷과 IAM 은 **실제로 서 있고** 2026-09-14 실측으로 값이 일치한다. [APP-596](../APP-596/spec.md) 이 이 위에 배선을 얹는다 — **다시 만들지 않는다.**

# APP-589 인프라 — 무엇을 어떻게 만드나

리전 `ap-northeast-2`. 무엇을 가르고 무엇을 안 만드는지는 [spec](spec.md) 과 [큐 규격](../../docs/큐-규격.md)에 있다. 여기는 **만드는 절차와 값**이다.

## 순서가 중요하다

1. **DLQ 둘을 먼저** 만든다
2. 각 DLQ 의 ARN 을 본 큐의 `RedrivePolicy` 에 넣어 본 큐 둘을 만든다
3. ECS 태스크 롤에 큐별 권한을 붙인다
4. ~~DLQ 알람 둘을 건다~~ — **보류.** 전달 경로를 정한 뒤에 건다

**거꾸로 하면 본 큐를 만든 뒤 `RedrivePolicy` 를 다시 붙여야 한다.** 그 사이 메시지가 사라지는 것은 아니다 — 정책이 없으면 DLQ 로 **안 옮겨질 뿐**이고 보존 기간까지 계속 재배달된다. 못 고칠 메시지가 그동안 소비자를 계속 물고, 알람이 없어 아무도 모른다.

## 큐 넷

```mermaid
flowchart LR
    S["heymoa-server<br/>태스크 롤"] -->|"SendMessage"| OB["heymoa-outbound<br/>Standard · vis 120s"]
    S -->|"SendMessage"| MD["heymoa-media<br/>Standard · vis 120s"]
    S -->|"Receive · Delete"| OB
    S -->|"Receive · Delete"| MD
    OB -->|"maxReceiveCount 3"| OBD["heymoa-outbound-dlq<br/>보존 14일"]
    MD -->|"maxReceiveCount 3"| MDD["heymoa-media-dlq<br/>보존 14일"]
```

**DLQ 에는 애플리케이션 권한을 안 준다.** SQS 가 스스로 옮기고, 재처리는 사람이 한다.


| 본 큐 | DLQ | 종류 | visibility | 싣는 것 |
|---|---|---|---|---|
| `heymoa-outbound` | `heymoa-outbound-dlq` | Standard | 2분 | 바깥으로 나가는 것 — 지금은 초대 메일 |
| `heymoa-media` | `heymoa-media-dlq` | Standard | 2분 | server 안의 무거운 미디어 일 — 조립·제출 kick |

**둘 다 Standard 다.** 실제 배제는 `diarization_jobs` 의 lease 와 `FOR UPDATE SKIP LOCKED` 가 하고, 같은 행이 두 번 나가는 것은 아웃박스의 `PUBLISHED` 가 막는다. FIFO 는 그 위의 약한 사본이면서 그룹 단위 head-of-line blocking 을 새로 만든다 — 근거는 [spec](spec.md) 의 「FIFO 를 사지 않는다」.

**`visibility` 는 리스너가 붙잡는 시간에 맞춘다.** 길게 잡으면 죽은 워커의 메시지가 그만큼 묶이고 lease 백스톱과 큐가 서로 다른 판정을 든다. **2분 안에 못 끝나는 일을 리스너에서 직접 돌리면 처리 중에 재배달된다** — Standard 경로에는 처리 중 visibility 를 미는 장치가 없다. 그 판단은 [APP-591](../APP-591/spec.md) 이 한다.

**이름에 환경 접두어도 `-processing` 같은 접미어도 안 붙인다.** ECS 서비스가 `heymoa-server` · `heymoa-ai` 로 이미 그 관례이고, 모든 큐가 처리할 일을 싣는다.

**이 결정은 「환경이 하나다」에 기댄다.** 이 계정에 ECS 클러스터 하나와 서비스 둘뿐이고 스테이징이 없다. **스테이징이 생기면 계정을 가르거나 이름을 갈라야 한다** — 같은 계정·리전이면 같은 이름은 같은 큐라서, 스테이징 소비자가 운영 메시지를 집어가는 것을 이름 관례로는 못 막는다.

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
| `MessageRetentionPeriod` | `1209600` (14일, 최댓값) |

**14일은 DLQ 에 들어간 시점부터가 아니다.** SQS 의 만료는 **최초 enqueue 시각** 기준이라, 본 큐에서 재배달을 반복한 시간만큼 DLQ 에서 남는 시간이 줄어든다. 본 큐 보존(4일)을 거의 다 쓴 메시지는 DLQ 에서 열흘밖에 안 남는다.

## IAM

ECS **태스크 롤**에 붙인다(실행 롤이 아니다). 큐 ARN 을 열거하고 와일드카드를 쓰지 않는다 — 다른 계정 리소스가 같은 접두어를 갖게 되는 날을 대비한다.

| 주체 | 큐 | 액션 |
|---|---|---|
| `heymoa-server` 태스크 롤 | `heymoa-outbound` · `heymoa-media` | `SendMessage` · `ReceiveMessage` · `DeleteMessage` · `ChangeMessageVisibility` · `GetQueueAttributes` · **`GetQueueUrl`** |

**`GetQueueUrl` 을 빼면 안 된다.** 큐를 **이름**으로 지정하면 라이브러리가 기동 때 이름을 URL 로 바꾸고, 그 권한이 없으면 리스너가 안 뜬다. URL 을 직접 설정으로 주면 필요 없지만 그러면 큐 이름이 설정 두 곳에 생긴다.

`heymoa-ai` 태스크 롤에는 **아직 아무 권한도 안 준다.** 그쪽이 쓰는 큐를 이번에 안 만든다. 역할은 이미 갈려 있다 — server 는 `heymoa-ecs-task-role`, ai 는 `heymoa-ai-task-role`.

**새 정책을 만들지 않고 기존 인라인 정책(`heymoa-ecs-task-runtime`)에 `Sid` 로 나란히 붙인다.** 이 롤의 런타임 권한이 거기 한 곳에 모여 있고, S3·SES 도 같은 방식이다. `put-role-policy` 는 문서를 통째로 갈아치우므로 **붙이기 전에 원본을 받아 두고** 거기에 더한다.

DLQ ARN 은 넣지 않는다. 확인은 시뮬레이션으로 한다 — 두 큐는 `allowed`, DLQ 는 `implicitDeny` 여야 맞다.

DLQ 에는 애플리케이션 권한을 안 준다. SQS 가 스스로 옮기고, 재처리는 사람이 콘솔·CLI 로 한다.

## 알람 — 보류

**큐는 섰지만 알람은 아직 안 건다.** 지금 걸어도 **울릴 곳이 없기 때문**이다.

이 계정을 실측했다(2026-09-14).

| | |
|---|---|
| CloudWatch 알람 | **0개** |
| SNS 토픽 | **0개** |
| Grafana ↔ CloudWatch | **안 붙어 있다** |

알람은 두 부분이다 — **메트릭 → 상태**(CloudWatch)와 **상태 → 사람**(전달 경로). 앞만 만들면 상태가 `ALARM` 으로 바뀌고 끝나서, 콘솔을 열어 봐야만 안다. **전달 경로를 먼저 정한다.**

### 전달 경로 후보

| | 드는 것 | 걸리는 것 |
|---|---|---|
| SNS + 이메일 구독 | 5분 | 받는 사람마다 구독 확인 메일을 눌러야 한다 |
| SNS + Slack (AWS Chatbot) | 워크스페이스 설정 | Slack 앱 설치 권한이 필요하다 |
| Grafana | 데이터소스 연결이 **선행** | 관측을 Grafana 로 모아 놨지만 **CloudWatch 데이터소스가 없다.** 붙이면 알람이 한 군데로 모인다 |

### 정할 때 같이 볼 것

**DLQ 알람 하나로는 안 덮인다.** 무엇이 깨졌느냐에 따라 보이는 자리가 다르다.

| 깨진 것 | 어디서 보이나 |
|---|---|
| 메시지가 큐에 갔는데 소비가 실패 | DLQ 의 `ApproximateNumberOfMessagesVisible` |
| **메시지가 큐에 못 감** (권한·SQS 장애) | **아웃박스의 `FAILED` 행** — CloudWatch 메트릭이 아니다. DLQ 는 비어 있고 알람은 조용하다 |
| 소비자가 못 따라감 | 본 큐의 `ApproximateAgeOfOldestMessage` |

### 걸게 되면

DLQ 마다 하나씩 — `ApproximateNumberOfMessagesVisible >= 1`, 5분 주기, 1회 위반.

**임계값이 1 인 이유**: DLQ 는 재배달 상한을 넘긴 것만 들어온다. 한 건이라도 들어왔으면 일시 장애가 아니다.

## 재처리

`StartMessageMoveTask` 로 DLQ → 본 큐. 메시지에 식별자만 실려 있으므로 **재처리해도 행이 정본**이고 낡은 입력이 나가지 않는다.

## 확인

- [ ] `aws sqs get-queue-attributes` 로 네 큐의 위 속성이 실제 값과 맞는다
- [ ] 본 큐 둘에 `RedrivePolicy` 가 붙어 있고 대상이 짝 DLQ 다
- [ ] 태스크 롤로 다른 큐에 `SendMessage` 하면 거부된다
- [ ] ~~DLQ 에 메시지를 하나 넣으면 알람이 울린다~~ — 알람은 보류다

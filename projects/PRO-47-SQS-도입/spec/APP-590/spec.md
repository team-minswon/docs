# 초대 메일 발송을 큐로 옮긴다

> 아웃박스 poller 가 SES 를 직접 부르는 대신 `heymoa-outbound` 로 보내고, 리스너가 받아 메일을 만든다. **제품 동작은 안 바뀐다.**

- 이슈: [APP-590](https://linear.app/minswon/issue/APP-590)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 선행: [APP-587](../APP-587/spec.md) 아웃박스 · [APP-596](../APP-596/spec.md) 배선

## 1. 무엇이 어디로 옮겨가나

지금은 poller 스레드가 SES 왕복까지 전부 한다.

```mermaid
flowchart LR
    subgraph now["지금"]
        P1["OutboxPublishScheduler"] --> D1["InvitationEmailDispatcher<br/>dispatch()"]
        D1 --> S1["SES sendEmail"]
    end
    subgraph after["뒤"]
        P2["OutboxPublishScheduler"] --> D2["InvitationEmailDispatcher<br/>dispatch()"]
        D2 -->|"SendMessage"| Q["heymoa-outbound"]
        Q -->|"@SqsListener"| C["InvitationEmailConsumer<br/>consume()"]
        C --> S2["SES sendEmail"]
    end
```

**`InvitationEmailDispatcher.dispatch()` 의 몸통이 통째로 소비자로 내려간다.** 디스패처에는 발행 한 줄만 남는다.

## 2. 그대로 두는 것

`dispatch()` 안의 가드 넷은 **소비자에서도 같은 순서로** 돈다. 큐가 생겼다고 완화하지 않는다.

```mermaid
flowchart TD
    A["consume(message)"] --> B["findByIdForUpdate(invitationId)"]
    B -->|"없다"| X1["건너뛴다 · WARN"]
    B --> C{"status == PENDING?"}
    C -->|"아니다"| X2["건너뛴다 · INFO"]
    C --> D{"isExpired?"}
    D -->|"그렇다"| X3["건너뛴다 · INFO"]
    D --> E["토큰 재발급 → SES 발송"]
    E -->|"실패"| F["digest 되돌리고 다시 던진다"]
    E -->|"성공"| G["소비 완료를 남긴다"]
```

- **행 잠금(`findByIdForUpdate`)** — 읽은 뒤 취소가 커밋되면 토큰 갱신 UPDATE 가 `PENDING` 을 되살린다
- **`PENDING` 가드** — 발행이 밀린 사이 취소·수락됐을 수 있다
- **만료 가드** — 초대는 스스로 `EXPIRED` 가 안 되고 누가 건드릴 때만 전이한다
- **실패 시 digest 복원** — SES 가 접수하고 응답만 늦은 경우, 다음 시도가 도착한 링크를 죽이지 않게

## 3. 새로 정해야 하는 것 — 중복 수신

**Standard 큐에서 중복 수신은 정상이다.** 그런데 위 가드로는 메일이 두 통 나간다.

```mermaid
sequenceDiagram
    participant Q as heymoa-outbound
    participant C as InvitationEmailConsumer
    participant DB as workspace_invitations
    Q->>C: 봉투 (1차)
    C->>DB: PENDING 확인 ✓
    C->>C: 토큰 재발급 · 메일 발송 ①
    Note over DB: status 는 여전히 PENDING
    Q->>C: 같은 봉투 (2차)
    C->>DB: PENDING 확인 ✓
    C->>C: 토큰 재발급 · 메일 발송 ②
```

발송해도 초대는 `PENDING` 으로 남으므로 **둘 다 가드를 통과한다.** 행 잠금은 **동시 실행만** 직렬화하지 순차 중복을 못 막는다.

**착수 전에 셋 중 하나를 고른다.**

| 후보 | 장점 | 대가 |
|---|---|---|
| 초대 행에 마지막 발송 시각을 남긴다 | 초대가 정본이라 자연스럽다 | 재발송 정책과 얽힌다 |
| `eventId` 단위 소비 기록 표 | 모든 소비자가 같은 방식을 쓴다 | 표가 하나 는다 |
| ~~아웃박스 `PUBLISHED` 를 쓴다~~ | — | **안 된다** — 「큐에 넣었다」이지 「메일이 나갔다」가 아니다 |

## 4. 구현

| 무엇 | 어디 |
|---|---|
| `InvitationEmailDispatcher.dispatch()` | `MessageProducer.send(ProduceMessageCommand.of("outbound", event))` 한 줄로 줄인다 |
| `InvitationEmailConsumer` (신규) | `MessageConsumer` 구현. `destination = "outbound"`, `eventType = WorkspaceOutboxEvent.MEMBER_INVITED.name` |
| `isRetryable` | **디스패처에 남는다.** 이제 SQS 예외를 판정한다 — SES 4xx 판정은 소비자로 간다 |

**`destination` 은 논리 이름(`outbound`)이다.** 큐 이름(`heymoa-outbound`)이 아니다 — 매핑은 `aws.sqs.queues` 가 소유한다. dedup 값은 별도 인자가 아니라 봉투의 `eventId` 에서 나온다.

## 5. 지연이 어떻게 바뀌나

| | 발송까지 |
|---|---|
| PRO-47 이전 | 즉시 (AFTER_COMMIT executor) |
| APP-587 뒤 | 최대 10초 (poller 주기) |
| **APP-590 뒤** | 최대 10초 + 큐 왕복 |

**줄지 않는다.** 커밋 직후 깨우는 경로를 안 두기로 한 결과이고, 큐로 옮기는 것이 그것을 되돌리지 않는다.

## 6. 안 하는 것

| 뺀 것 | 왜 |
|---|---|
| 아웃박스 스키마 변경 | APP-587 이 정한 그대로다 |
| `SendInvitationEmailHandler` 안쪽 | SES 호출은 안 바뀐다 |
| FIFO | 초대 메일은 순서도 그룹도 필요 없다 |
| **백스톱 제거** | 아웃박스 poller 는 그대로 남는다 — 큐가 사는 것은 「즉시」이지 「확실히」가 아니다 |

## 7. 성공 기준

- [ ] 초대 하나가 **아웃박스 행 → 큐 메시지 → 메일 한 통**으로 끝까지 간다
- [ ] 리스너를 내린 채 초대를 만들면 메시지가 큐에 쌓이고, 올리면 나간다
- [ ] 같은 메시지를 **순차로** 두 번 넣어도 **메일이 한 통만** 나간다
- [ ] 취소된 초대의 메시지는 메일을 안 보낸다
- [ ] 큐 발행이 실패하면 아웃박스 행이 미발행으로 남아 다음 tick 에 다시 나간다
- [ ] `./gradlew spotlessCheck build` 초록

# 초대 메일 발송을 큐로 옮긴다

> poller 가 SES 를 직접 부르는 대신 `heymoa-outbound` 로 보내고, 리스너가 받아 메일을 만든다. **제품 동작은 안 바뀐다.**

- 이슈: [APP-590](https://linear.app/minswon/issue/APP-590)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (public REST · WebSocket 둘 다)
- 스키마 변경: **있다** — `workspace_invitations` 에 열 하나
- 선행: [APP-587](../APP-587/spec.md) 아웃박스 · [APP-596](../APP-596/spec.md) 배선

## 1. 무엇이 어디로 옮겨가나

```mermaid
flowchart LR
    subgraph now["지금"]
        P1["PublishOutboxHandler<br/>@Transactional"] --> D1["InvitationEmailDispatcher<br/>dispatch()"]
        D1 --> S1["SES"]
    end
    subgraph after["뒤"]
        P2["PublishOutboxHandler<br/>@Transactional"] --> D2["InvitationEmailDispatcher<br/>dispatch()"]
        D2 -->|"SendMessage"| Q(("heymoa-outbound"))
        Q -->|"@SqsListener"| C["InvitationEmailConsumer<br/>@Transactional"]
        C --> S2["SES"]
    end
```

**`dispatch()` 의 몸통이 통째로 소비자로 이사한다.** 디스패처에는 발행 한 줄만 남는다. 가드도 토큰 재발급도 로직이 안 바뀐다 — **자리만 옮긴다.**

트랜잭션 경계가 갈리는 것이 이 이슈의 본질이다.

| | 지금 | 뒤 |
|---|---|---|
| 초대 행을 잠그고 고치는 트랜잭션 | poller 의 것 | **소비자의 것** |
| SES 왕복이 트랜잭션 안인가 | 그렇다 | 그렇다 (소비자 것) |
| poller 트랜잭션이 붙잡는 시간 | SES 왕복만큼 | **SendMessage 만큼**(수십 ms) |

## 2. 그대로 두는 가드 넷

소비자에서도 **같은 순서로** 돈다. 큐가 생겼다고 완화하지 않는다.

```mermaid
flowchart TD
    A["consume(message)"] --> B["findByIdForUpdate"]
    B -->|"없다"| X1["건너뛴다 · WARN"]
    B --> N{"email_sent_at 이<br/>이미 있나"}
    N -->|"있다"| X0["건너뛴다 · INFO<br/>(중복 수신)"]
    N --> C{"status == PENDING?"}
    C -->|"아니다"| X2["건너뛴다 · INFO"]
    C --> D{"isExpired?"}
    D -->|"그렇다"| X3["건너뛴다 · INFO"]
    D --> E["토큰 재발급"]
    E --> F["SES 발송"]
    F -->|"성공"| G["email_sent_at 기록"]
    F -->|"실패"| H["digest 되돌리고 다시 던진다"]
```

- **행 잠금** — 읽은 뒤 취소가 커밋되면 토큰 갱신 UPDATE 가 `PENDING` 을 되살린다(`@DynamicUpdate` 가 없다)
- **`PENDING` 가드** — 발행이 밀린 사이 취소·수락됐을 수 있다
- **만료 가드** — 초대는 스스로 `EXPIRED` 가 안 되고 누가 건드릴 때만 전이한다
- **실패 시 digest 복원** — SES 가 접수하고 응답만 늦은 경우, 다음 시도가 도착한 링크를 죽이지 않게

## 3. 새로 생기는 것 — `email_sent_at`

**Standard 큐에서 중복 수신은 정상이다.** 그런데 지금 가드로는 막히지 않는다.

```mermaid
sequenceDiagram
    participant Q as heymoa-outbound
    participant C as InvitationEmailConsumer
    participant I as workspace_invitations
    Q->>C: 봉투 (1차)
    C->>I: PENDING ✓ → 토큰 재발급
    C->>C: 메일 ① 발송
    Note over I: status 는 여전히 PENDING
    Q->>C: 같은 봉투 (2차)
    C->>I: PENDING ✓ → 토큰 재발급
    C->>C: 메일 ② 발송
    Note over C: ①의 링크가 죽는다
```

**피해가 「두 통」보다 나쁘다** — 사용자는 두 통을 받고 **먼저 온 것이 안 열린다.**

`status` 로는 못 막는다. 발송해도 초대는 `PENDING` 이고, 그게 맞다 — 아직 아무도 수락 안 했다. **「보냈다」를 적을 자리가 따로 필요하다.**

### 규격

| | |
|---|---|
| 열 | `workspace_invitations.email_sent_at TIMESTAMPTZ NULL` |
| 마이그레이션 | **`V20260914_2206__invitation_email_sent_at.sql`** |
| 언제 쓰나 | SES 가 성공으로 돌아온 **직후, 같은 트랜잭션** |
| 가드 | `email_sent_at != null` 이면 건너뛴다 |

**번호가 시각인 이유**: 처음엔 순번으로 `V48` 을 썼다. 그 방식은 **브랜치 둘이 같은 번호를 잡는다** — 실제로 같은 날 `dev`(`V46__session_heal_window`)와 pro-34(`V46__pro_34_...`)가 겹쳤다. 파일 이름이 달라 git 은 조용하고, Flyway 가 기동에서 `DUPLICATE_VERSIONED_MIGRATION` 으로 죽는다.

APP-623(heymoa-server#212)이 번호를 **만든 시각**(`V{yyyyMMdd}_{HHmm}__{slug}.sql`)으로 바꾼다. Flyway 가 `_` 를 `.` 로 읽어 `20260914.2206` 으로 정렬하므로 기존 `V1`~`V46` 뒤에 온다. 이 spec 의 마이그레이션도 그 규칙을 따른다.

### 이 가드가 막는 것과 못 막는 것

| | |
|---|---|
| ✅ 막는다 | SQS 가 같은 메시지를 두 번 배달하는 경우 — **Standard 에서 정상인 그것** |
| ❌ 못 막는다 | SES 가 접수하고 **응답만 유실**된 경우. 기록이 안 남아 다음 배달이 또 보낸다 |

둘째는 원리상 못 막는다(외부 호출과 DB 커밋을 원자적으로 못 묶는다). **PRD 가 이미 받아들인 거래다** — 「유실을 중복으로 바꾼다」. 이 열은 그 창을 **「항상」에서 「응답 유실 때만」으로** 줄인다.

## 4. 없어지는 것 — SES 4xx 판정

지금 `InvitationEmailDispatcher.isRetryable` 이 AWS 4xx(미인증 identity · suppression · 잘못된 주소)를 **재시도 무의미**로 보고 한 번에 격리한다. 스로틀만 예외다.

**옮기면 그 자리가 없다.** `MessageConsumer` 에는 `isRetryable` 이 없고, SQS 에서 「재시도 안 함」은 **「메시지를 지운다」**라 증거가 안 남는다.

| | 지금 | 뒤 |
|---|---|---|
| 영구 실패한 메일 | 1회 만에 아웃박스 `FAILED` | **재배달 3회 뒤 DLQ** |
| 걸리는 시간 | 즉시 | 약 4분 (visibility 120초 × 3) |
| 사람이 보는 자리 | `outbox_events.status = FAILED` | **DLQ** |

**버린다.** DLQ 가 「사람이 봐야 하는 것」의 설계된 자리이고, 4xx 는 빠르게 실패해서 왕복 둘이 싸다.

`InvitationEmailDispatcher.isRetryable` 은 **기본값(항상 재시도)으로 돌아간다** — 이제 그것이 판정하는 것은 SQS `SendMessage` 실패다.

## 5. 테스트 배선 — 페이크 producer

`InvitationEmailDispatcherIT` **8건**과 `InvitationEmailAcceptanceTest` 가 `publishOutboxHandler.publishNext()` 로 흐름을 돌린다. 옮기면 그 호출이 **SQS 로 보내고 끝**이라 전부 헛돈다.

**리스너를 테스트에서 켜면 안 된다** — 모든 IT 가 컨테이너를 물고 컨텍스트 캐시 키가 갈린다.

```mermaid
flowchart LR
    subgraph prod["운영"]
        A1["publishNext()"] --> B1["SqsMessageProducer"] --> Q(("SQS")) --> C1["@SqsListener"] --> D1["consume()"]
    end
    subgraph test["테스트"]
        A2["publishNext()"] --> B2["DirectMessageProducer<br/>(페이크)"] --> D2["consume()"]
    end
```

| | |
|---|---|
| 무엇 | `MessageConsumer` 목록을 들고, 받은 봉투를 같은 `destination`·`eventType` 소비자에게 **그 자리에서** 넘긴다 |
| 어디 | `src/test/.../support/sqs/`. `@TestConfiguration` + `@Primary` |
| 어떻게 | `AbstractIntegrationTest` 의 기존 `@Import` 목록에 더한다 — **컨텍스트가 안 갈린다** |

**실제 SQS 왕복은 이미 `SqsRoundTripIT` 가 본다.** 페이크는 배선이 아니라 **도메인 로직**을 보게 해 준다.

이 페이크 덕에 **기존 검사 8건과 인수 테스트가 한 줄도 안 바뀐다.**

## 6. 구현

| 무엇 | 어디 |
|---|---|
| `V20260914_2206__invitation_email_sent_at.sql` | `email_sent_at` 열 추가 |
| `WorkspaceInvitation` | `emailSentAt` 프로퍼티 + `markEmailSent(now)` |
| `InvitationEmailDispatcher` | 몸통 제거, `messageProducer.send(ProduceMessageCommand.of("outbound", event))` 한 줄. `isRetryable` 오버라이드 삭제 |
| `InvitationEmailConsumer` (신규) | `MessageConsumer` 구현. `destination = "outbound"`, `eventType = WorkspaceOutboxEvent.MEMBER_INVITED.name`. `@Transactional` |
| `DirectMessageProducer` (테스트) | 위 5절 |

**`destination` 은 논리 이름(`outbound`)이다** — 큐 이름(`heymoa-outbound`)이 아니다. 매핑은 `aws.sqs.queues` 가 소유한다.

## 7. 지연이 어떻게 바뀌나

| | 발송까지 |
|---|---|
| PRO-47 이전 | 즉시 (AFTER_COMMIT executor) |
| APP-587 뒤 | 최대 10초 (poller 주기) |
| **APP-590 뒤** | 최대 10초 + 큐 왕복 |

**줄지 않는다.** 커밋 직후 깨우는 경로를 안 두기로 한 결과이고, 큐로 옮기는 것이 그것을 되돌리지 않는다.

## 8. 안 하는 것

| 뺀 것 | 왜 |
|---|---|
| 아웃박스 스키마 변경 | APP-587 이 정한 그대로다 |
| `SendInvitationEmailHandler` 안쪽 | SES 호출은 안 바뀐다 |
| 재발송 기능 | `email_sent_at` 이 생기지만 그것을 쓰는 API 는 안 만든다 |
| FIFO | 초대 메일은 순서도 그룹도 필요 없다 |
| **백스톱 제거** | 아웃박스 poller 는 그대로 남는다 |

## 9. 성공 기준

- [ ] 초대 하나가 **아웃박스 행 → 큐 메시지 → 메일 한 통**으로 끝까지 간다
- [ ] 같은 봉투를 **순차로** 두 번 소비해도 **메일이 한 통**이고 **첫 링크가 살아 있다**
- [ ] 취소된 초대·만료된 초대의 봉투는 메일을 안 보낸다
- [ ] SES 가 실패하면 `email_sent_at` 이 **안 남고** digest 가 **안 바뀐다**
- [ ] 큐 발행이 실패하면 아웃박스 행이 미발행으로 남아 다음 tick 에 다시 나간다
- [ ] **기존 IT 8건과 인수 테스트가 안 바뀌고 통과한다**
- [ ] `./gradlew spotlessCheck build` 초록

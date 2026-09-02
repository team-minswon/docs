# Valkey ElastiCache

**넷을 옮기고, 하나는 못 옮기고, 하나는 일부러 안 옮긴다.**

---

## 한 장

```mermaid
flowchart TB
    subgraph 옮긴다["✅ Valkey로 옮긴다"]
        M1["<b>노트 토픽 팬아웃</b><br/>Pub/Sub"]
        M2["<b>채팅 이벤트 로그</b><br/>Sorted Set"]
        M3["<b>채팅 SSE 팬아웃</b><br/>Pub/Sub"]
        M4["<b>전사 세션 → 인스턴스 지도</b><br/>String + TTL"]
    end
    subgraph 못옮긴다["✗ 옮길 수 없다"]
        N1["<code>contexts</code> 맵<br/><i>Soniox WebSocket 객체</i>"]
    end
    subgraph 안옮긴다["✗ 일부러 안 옮긴다"]
        K1["스케줄러 단일 실행 잠금<br/><i>PG advisory lock 유지</i>"]
        K2["세션 저장소<br/><i>JWT라 서버 세션이 없다</i>"]
        K3["일반 캐시<br/><i>지금 캐시가 없다. 만들지 않는다</i>"]
    end

    classDef move fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef cant fill:#ffebee,stroke:#c62828,color:#000
    classDef wont fill:#eceff1,stroke:#455a64,color:#000
    class M1,M2,M3,M4 move
    class N1 cant
    class K1,K2,K3 wont
```

> 🔴 **2026-09-02 정정 — 넷 중 둘이 이 프로젝트 밖으로 갔다.** 그림의 `채팅 이벤트 로그`(M2)·
> `채팅 SSE 팬아웃`(M3) 은 [APP-533](../../spec/APP-533/spec.md) 이 아니라
> **[PRO-44](../../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md)(APP-541)** 가 맡는다.
> **APP-533 에 남는 것은 M1(노트 토픽 팬아웃) 하나**이고, M4(전사 세션 지도)는 원래
> 「지금은 안 만든다」다 ([프로세스 메모리](프로세스-메모리.md#선택--세션-지도-지금은-안-만든다)).
>
> ⚠️ **자료구조 판정도 같이 뒤집혔다.** 아래 [2 절](#2-채팅-이벤트-로그--sorted-set) 이
> 「Stream 이냐 Sorted Set 이냐 — **Sorted Set 이다**」로 닫아 뒀는데, PRO-44 는
> **Redis Streams** 로 간다. 그 절의 「[언제 뒤집히나](#언제-뒤집히나)」가 든 신호 중
> **`XADD` 가 돌려주는 id 가 곧 순서라 `AgentChatSeqAllocator` 가 통째로 사라진다**는 것이
> 실제로 값을 넘겼다 (PRO-44 PRD 「무엇이 사라지나」).
>
> **아래 2·3 절의 진단은 지우지 않는다** — 무엇이 왜 깨지는지는 그대로 참이고, 바뀐 것은
> **누가 어떤 자료구조로 고치나**다.

---

## 왜 Valkey 인가 (Redis 가 아니라)

| | |
|---|---|
| 프로토콜 | RESP 호환. **Lettuce·Spring Data Redis 를 그대로 쓴다.** 코드에서 구분이 없다 |
| 라이선스 | Redis 7.4가 RSALv2/SSPL로 바뀐 뒤 갈라진 BSD 포크. AWS·Google·Oracle이 미는 쪽 |
| ElastiCache | 같은 노드 타입에서 **Redis OSS 보다 요금이 낮다** (AWS 공표. 정확한 배율은 미확인 — 콘솔에서 확인) |
| 우리가 쓰는 기능 | Pub/Sub · Sorted Set · String TTL — **셋 다 오래된 기본 명령**이라 포크 차이가 안 걸린다 |

엔진 버전은 **7.2 · 8.0 · 8.1 · 8.2 · 9.0 · 9.1** 이 열려 있다 (2026-09-01 실측,
`describe-cache-engine-versions`). **9.1을 쓴다** — 우리가 쓰는 명령이 전부 오래된 기본이라
버전 선택이 기능을 안 가른다.

같은 날 실측으로 **기존 ElastiCache는 클러스터·서버리스 둘 다 0개**, ECR 저장소 0개,
CloudWatch 로그 그룹 0개, 알람 0개다.

---

## 1. 노트 토픽 팬아웃 — Pub/Sub

### 먼저: 실시간 전사는 **두 갈래**이고 한쪽은 Valkey가 필요 없다

「실시간 전사를 Pub/Sub으로」라고 뭉치면 절반이 헛일이다. 나가는 길이 둘이다.

```mermaid
flowchart TB
    SH["TranscriptionStreamHandler<br/><i>Soniox 응답을 받는다</i>"]
    SH --> P1["<b>① 녹음하는 본인</b><br/><code>convertAndSendToUser(stompSessionId, ...)</code><br/><code>/user/queue/transcription-sessions/{replyId}/events</code>"]
    SH --> P2["<b>② 뷰어 전원</b><br/><code>NoteTranscriptPartial/FinalEvent</code><br/><code>/topic/notes/{noteId}</code>"]

    P1 --> R1["✅ <b>Valkey 불필요</b><br/>그 STOMP 세션은 <b>정의상 같은 JVM</b>에 있다<br/>Soniox 소켓도 그 JVM의 <code>contexts</code>에 있다"]
    P2 --> R2["🔴 <b>Valkey Pub/Sub 필요</b><br/>뷰어는 아무 인스턴스에나 붙는다"]

    classDef src fill:#e3f2fd,stroke:#1565c0,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    class SH,P1,P2 src
    class R1 ok
    class R2 bad
```

**①은 어피니티 덕이 아니라 구조적으로 같은 JVM이다.** Soniox WebSocket이 A에 있으니 그
응답을 A가 받고, A는 자기에게 붙은 STOMP 세션 id로 직접 보낸다
(`TranscriptionStompController.kt:192`). 브라우저가 옮겨가면 세션이 새로 나므로
「옛 JVM으로 보내는」 경우 자체가 없다.

**②만 릴레이를 탄다.** `NoteTopicEvent` 는 지금 **여섯 종**이고 전부 ②다.

> 🔴 **2026-09-01 정정 — 이미 여덟 종이다.** `heymoa-web` 의 `note-topic-protocol.ts` 가
> `context-candidates/contract.ts` 의 `contextCandidateChangedSchema`·`contextBatchAppliedSchema`
> 를 가져와 union 에 넣고 있고, `reduceContextEvent` 가 그 본문을 실제로 소비한다.
> **APP-454(`7c6b75f`)가 고쳤다** — 이 묶음을 쓸 때는 6종이었고 그 뒤에 바뀌었다.
> 그래서 **web 쪽에 할 일이 없다.**


| 이벤트 | 무엇 |
|---|---|
| `NoteTranscriptPartialEvent` · `NoteTranscriptFinalEvent` | 뷰어 화면의 전사 조각 |
| `NoteRecordingStartedEvent` · `NoteRecordingStoppedEvent` | 녹음 상태 |
| `NoteMeetingStartedEvent` · `NoteMeetingEndedEvent` | 회의 상태 |
| `NoteContextCandidateChangedEvent` · `NoteContextClassificationBatchAppliedEvent` | **실시간 맥락 반영** |

**「실시간 맥락 반영」도 같은 목적지다.** 아웃박스 릴레이가 `eventPublisher.publishEvent` 로
쏘면 `NoteTopicEventListener` 가 받아 같은 `/topic/notes/{noteId}` 로 보낸다
(`RelayContextOutboxService.kt:48`). **전사 ②와 맥락은 같은 채널 하나로 처리된다** —
릴레이를 두 벌 만들 이유가 없다.

⚠️ 아웃박스가 재시도해 줄 것 같지만 **아니다.** 릴레이는 `publishEvent` 직후
`markPublished` 를 찍고, 리스너는 `AFTER_COMMIT` 이라 그 뒤에 돈다. Valkey 발행이 실패해도
행은 이미 published다(그리고 `runCatching` 이 삼킨다). **놓친 프레임을 메우는 것은 아웃박스가
아니라 브라우저의 `onCatchUp()` REST 재조회다.**

### 왜 `StompBrokerRelay` 를 못 쓰나

Spring이 주는 `enableStompBrokerRelay()` 는 **STOMP를 말하는 브로커**를 요구한다 —
RabbitMQ, ActiveMQ. **Valkey는 STOMP를 모른다.** 그래서 릴레이를 직접 짠다.

다행히 짧다. **로컬 simple broker를 그대로 두고, 발행을 한 번 더 돌린다.**

```mermaid
sequenceDiagram
    autonumber
    participant Src as 발행부<br/>(전사·워치독·아웃박스)
    participant A as 인스턴스 A
    participant V as Valkey
    participant B as 인스턴스 B
    participant U2 as 브라우저<br/>(B에 붙음)

    Src->>A: NoteTopicEvent
    A->>V: PUBLISH heymoa:note:{noteId} <json>
    Note over A: 자기 로컬 브로커에는 <b>안</b> 넣는다.<br/>넣으면 아래 구독에서 또 받아 두 번 간다
    V-->>A: (구독) → 로컬 simple broker → A의 브라우저
    V-->>B: (구독) → 로컬 simple broker → B의 브라우저
    B->>U2: /topic/notes/{noteId} ✅
```

### 모양

```
발행:  NoteTopicEventListener  →  ValkeyNoteTopicRelay.publish(noteId, message)
                                    → PUBLISH heymoa:note:{noteId}

수신:  RedisMessageListenerContainer (패턴 heymoa:note:*)
         → SimpMessagingTemplate.convertAndSend("/topic/notes/{id}", ...)
```

⚠️ **자기가 보낸 것을 자기가 받는다.** Valkey Pub/Sub은 발행자에게도 되돌려 준다.
그래서 발행부는 로컬 브로커에 직접 넣지 **않고** 구독 경로 하나로만 흘린다 —
안 그러면 A의 브라우저가 모든 프레임을 두 번 받는다. **여기가 이 릴레이의 유일한 함정**이다.

### 왜 Pub/Sub 인가 — 놓쳐도 되기 때문

```mermaid
flowchart TD
    Q{"놓치면<br/>어떻게 되나?"} -->|"안 된다"| S["Sorted Set / Stream<br/><i>커서 재생</i>"]
    Q -->|"된다"| P["Pub/Sub<br/><i>가볍다</i>"]

    P --> P1["노트 토픽이 여기다"]
    P1 --> P2["브라우저가 <code>onCatchUp()</code>으로<br/>REST 재조회를 이미 한다"]
    P2 --> P3["프레임 하나를 놓쳐도<br/>다음 재검증이 메운다"]

    classDef q fill:#fff3e0,stroke:#e65100,color:#000
    classDef a fill:#e8f5e9,stroke:#2e7d32,color:#000
    class Q q
    class P,P1,P2,P3,S a
```

**「놓쳐도 되나」가 자료구조를 가른다.** 노트 토픽은 정본이 DB에 있고 브라우저가 재조회를
하므로 놓쳐도 된다. SQS로는 이걸 못 한다 — **팬아웃이 안 되기 때문**이다 (한 메시지를 여러
인스턴스가 각자 받아야 하는데 SQS는 하나가 가져가면 끝이다).

---

## 2. 채팅 이벤트 로그 — Sorted Set

**가장 쉬운 자리다.** 인터페이스가 이미 넷으로 잘려 있다.

```kotlin
// agentchat/application/AgentChatEventLog.kt
interface AgentChatEventLog {
    fun appendAll(events: List<AgentChatEvent>)
    fun readAfter(chatId: String, after: Long): AgentChatEventReplay
    fun maxSeq(chatId: String): Long?
    fun deleteSettledBefore(threshold: Instant)
}
```

`InMemoryAgentChatEventLog` 옆에 `ValkeyAgentChatEventLog` 를 하나 더 쓰고 `@Primary` 만
옮긴다. **호출부를 한 줄도 안 고친다.**

### Stream 이냐 Sorted Set 이냐 — **Sorted Set 이다**

⚠️ **이 문서의 앞선 두 판이 다 과했다.**
1판: 「Stream ID를 Valkey가 발급하므로 우리 seq와 이중이 된다」 → `XADD` 는 명시 ID를 받는다.
2판: 「`XTRIM MAXLEN ~ 512` 가 딱 맞아 Stream 을 골라도 틀리지 않는다」 → **아래에서 뒤집힌다.**

근거를 접근 패턴으로 다시 세운다.

#### 로그를 부르는 곳 다섯 — 스트림처럼 읽는 곳이 하나도 없다

| 호출부 | 연산 |
|---|---|
| `AgentChatEventPublishHandler.kt:35` | `appendAll` — 쓰기 |
| `SubscribeAgentChatEventsService.kt:53` | `readAfter(chatId, after)` — **범위 조회** |
| `AgentChatTurnCreationHandler.kt:46` · `GetAgentChatMessagesService.kt:55` · `AgentChatController.kt:282` | `maxSeq(chatId)` — **최댓값 조회** |
| `FailStaleAgentChatTurnsService.kt:57` | `deleteSettledBefore` — 트림 |

**아무도 라이브 테일을 읽지 않는다.** 실시간 전달은 `AgentChatEventBuffer` 가 맡고, 로그는
**임의 접근 재생 저장소**다 — 스트림으로 소비되는 대상이 아니다.

```mermaid
flowchart LR
    subgraph need["필요한 연산"]
        N1["appendAll"] --> Z1["<code>ZADD chat:{id} &lt;seq&gt; &lt;payload&gt;</code>"]
        N2["readAfter(after)"] --> Z2["<code>ZRANGEBYSCORE chat:{id} (after +inf</code>"]
        N3["maxSeq"] --> Z3["<code>ZREVRANGE chat:{id} 0 0 WITHSCORES</code>"]
        N4["floor"] --> Z4["<code>ZRANGE chat:{id} 0 0 WITHSCORES</code>"]
    end
    Z1 & Z2 & Z3 & Z4 --> OK["<b>넷 다 ZSet 원시 연산에 직결</b>"]

    classDef n fill:#e3f2fd,stroke:#1565c0,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    class N1,N2,N3,N4,Z1,Z2,Z3,Z4 n
    class OK ok
```

Stream 으로 하면 `seq` 를 Stream ID(`43-0`)에 인코딩하고 **읽을 때마다 되돌려야 한다.**
얻는 것 없이 변환 층만 생긴다.

#### 차선이 아니다 — Stream 이 더 나은 자리가 우리에게 없다

「Stream 이 정석인데 ZSet 으로 타협한 것」이 아니다. **Stream 의 장점 다섯을 하나씩 대보면
쓸 자리가 없고, 하나는 오히려 손해다.**

| Stream 이 더 나은 자리 | 우리에게 |
|---|---|
| 라이브 테일 (`XREAD BLOCK`) | Pub/Sub 이 한다. 그리고 **팬아웃 때문에 Pub/Sub 은 어차피 필요하다** |
| 소비자 그룹 + ack + PEL | **커서를 브라우저가 든다.** 서버 쪽에 ack 할 소비자가 없어 그룹이 논다 |
| ID 자동 발급 | `AgentChatSeqAllocator` 가 이미 발급한다 (DB 상대 증가 UPDATE) |
| 대용량 append 메모리 효율 (radix tree) | 상한이 2,000 / 20,000 이고 TTL 5분이다 |
| 트림 `MAXLEN` | 🔴 **오히려 못 쓴다** — 우리 트림은 「굳었고 조용하다」라서 **개수로 표현이 안 된다** |

| ZSet 이 치르는 값 | 크기 |
|---|---|
| score 가 double — 정수 정확도가 2<sup>53</sup> 까지 | seq 가 그 위로 갈 일이 없다 |
| 큰 로그에서 Stream 보다 메모리 비효율 | 위 상한이 작다 |

**Stream 을 골랐으면 두 가지를 더 짜야 한다** — `seq`↔StreamID 변환 층과, 개수로 표현 안 되는
트림을 앱에서 다시. **얻는 것은 없다.**

⚠️ 딱 하나 Stream 이 값을 갖는 경우가 있다 — AI↔Spring 릴레이를 스트림으로 옮기면 로그도
같은 모양이라 합이 맞는다. 그런데 그것은 📌 **안 하기로 했다**
([에이전트 채팅 전송](에이전트-채팅-전송.md)). 그 판정이 뒤집히면 여기도 같이 다시 본다.

#### 구현 메모 — 상한 셋을 어떻게 나누나

지금 상한이 셋인데 **하나만 Valkey 가 대신해 준다.**

| 상한 | 지금 | Valkey 에서 |
|---|---|---|
| `LOG_RETENTION = 5분` (조용하면 버린다) | 스케줄러 스캔 | ✅ **`EXPIRE chat:{id} 300`** — 쓸 때마다 갱신 |
| `SETTLED_EVENTS_KEPT = 2_000` (굳은 것만) | `settledThrough` 를 본다 | 🔴 **앱 코드에 남는다.** `ZREMRANGEBYRANK` 로 자르되 **몇 개를 자를지는 우리가 정한다** |
| `SAFETY_VALVE_EVENTS = 20_000` (폭주 방어) | 무조건 앞에서 | ✅ `ZREMRANGEBYRANK chat:{id} 0 <초과분-1>` |

⚠️ `floor` 도 같이 옮긴다 — 「버려진 마지막 번호」라 `after < floor` 면 브라우저에게
**구멍이 있다**고 알려야 한다(`AgentChatEventReplay`). 버린 뒤의 첫 score 가 곧 floor 이므로
`ZRANGE chat:{id} 0 0 WITHSCORES` 로 읽거나, 별도 키에 적어 둔다.

⚠️ **`deleteSettledBefore` 는 no-op 이 되지 않는다.** TTL 이 시간 축만 덮고 개수 축은
그대로 남기 때문이다. 앞선 판이 「`EXPIRE` 로 대체, 구현은 no-op」이라고 적었는데 **틀렸다.**

#### Stream 의 존재 이유가 우리 구조에서 비어 있다

Stream 이 ZSet 보다 나은 유일한 축은 **「누가 어디까지 처리했나」를 서버가 추적**하는 것이다
— consumer group · ack · PEL · `XAUTOCLAIM`.

**우리는 그걸 브라우저가 한다.** `Last-Event-ID` / `after=` 커서를 브라우저가 들고, 서버는
요청받은 구간을 주기만 한다. 서버가 추적할 것이 없어 그 기능 전체가 논다.

⚠️ **여기서 「소비자가 브라우저뿐」이 전제다.** AI↔Spring 전송까지 스트림으로 올리면
**영속화라는 서버 측 소비자**가 생기고, 그때는 consumer group 이 정확히 맞는 도구가 된다
— [에이전트 채팅 전송](에이전트-채팅-전송.md). **소비자가 바뀌면 도구도 바뀐다.**

| 기능 | 우리한테 |
|---|---|
| consumer group + ack + PEL | ✗ ack 역할을 브라우저 커서가 한다 |
| `XAUTOCLAIM` | ✗ 일을 나눠 갖는 모양이 아니다 — 전원 팬아웃이다 |
| `XREAD BLOCK` | ✗ 대화마다 연결 점유. 패턴 구독은 인스턴스당 1개 |
| `XTRIM MAXLEN` | 🔴 **오히려 해롭다** — 아래 |
| 메모리 효율(radix tree) | ✗ 총 10 MB 대. 무의미 |

#### 🔴 `XTRIM MAXLEN` 이 왜 해로운가

트림 정책이 **2단이고 「굳었는지」를 본다.**

```kotlin
// InMemoryAgentChatEventLog.trim()
while (events.size > SETTLED_EVENTS_KEPT && settledThrough > 0) discardFirst()  // 2,000
while (events.size > SAFETY_VALVE_EVENTS) discardFirst()                        // 20,000
```

주석이 이유를 적어 뒀다.

> 1을 살아 있는 턴에도 적용하면 **긴 답 하나가 자기 앞부분을 스스로 버린다.** 아직 아무도
> 그 답을 다 못 받았는데 재생이 닿지 못하는 구간이 생기고, 그 구멍은 무증상으로 샌다.

`MAXLEN` 은 개수로만 자른다 — **코드가 일부러 피한 그 일을 한다.** ZSet 의
`ZREMRANGEBYRANK` 도 똑같이 못 한다. **트림은 어느 쪽이든 애플리케이션 코드에 남는다**
(`settledThrough` 를 읽어야 하므로). 그래서 이 축은 선택 근거가 못 된다.

> ⚠️ 앞선 판이 `MAX_BUFFERED_EVENTS = 512` 를 로그의 상한으로 착각했다. **512 는 링 버퍼
> (`AgentChatEventBuffer`)의 것**이고, Valkey 로 옮기는 `AgentChatEventLog` 의 상한은
> `SETTLED_EVENTS_KEPT = 2_000` · `SAFETY_VALVE_EVENTS = 20_000` 이다. 컴포넌트 둘을 섞어 봤다.

#### 언제 뒤집히나

**서버 측 소비자가 생겼을 때** — Langfuse 내보내기, 분석 싱크, 대화 감사처럼 **각자 커서를
갖고 「놓치면 안 되는」** 소비자가 붙으면 그때 consumer group 이 정확히 맞는 도구다.
지금 다섯 호출부 중 그런 것이 하나도 없다.

**결론: Sorted Set. 그리고 어느 쪽이든 Pub/Sub 은 안 사라진다.**

`AgentChatEventBuffer.publish()` 가 `nextSeq()` 로 DB 블록에서 번호를 뽑고 그 번호가 SSE 의
`Last-Event-ID` 로 나간다 — **번호 발급은 우리가 계속 한다.**

## 3. 채팅 SSE 팬아웃 — Pub/Sub

2번과 같은 구멍의 다른 면이다. 로그가 Valkey에 있어도 **B에 붙은 SSE가 「새 프레임이 왔다」를
알아야** 한다.

### 무엇이 실제로 깨지나 — 커서는 DB 에서 오고 내용은 로그에서 온다

재생 커서의 출처가 갈림길이다.

```kotlin
// GetAgentChatMessagesService.kt:55
cursor = activeTurn?.startSeq ?: eventLog.maxSeq(chatId) ?: 0
```

`activeTurn` 은 **DB** 에서 읽는다(`turnRepository.findLatestByChatId`). 그래서 두 경우가 갈린다.

| | 2대에서 |
|---|---|
| **턴이 안 도는 중** | ✅ **멀쩡하다.** 완성된 답은 `agent_chat_messages` 에 있고 `activeTurn=null` 이라 흘릴 것이 없다. SSE 가 바로 닫힌다 |
| **턴이 도는 중** | 🔴 커서는 DB 라 **정상값**이 나오고, `running` 도 DB 라 **true** 다. 그런데 `readAfter` 가 보는 로그는 B 의 인메모리라 **비어 있다** |

즉 **스트림이 열린 채로 유지되는데 프레임이 한 장도 안 온다.** 하트비트만 나간다.
「오류가 안 나서 더 나쁘다」가 여기다.

> ✅ **경합은 없다.** `uq_agent_chat_turns_live` 가 대화당 도는 턴을 하나로 묶으므로
> **한 대화의 이벤트 생산자는 항상 한 인스턴스**다. 로그의 「번호 순서로만 커밋된다」는
> 계약이 2대에서도 저절로 지켜진다.

### 그래서 둘을 합칠 수 없다

`AgentChatEventLog` 의 클래스 주석이 이유를 적어 뒀다.

> **둘은 지우는 규칙이 달라서 못 합친다.** 링은 「못 따라가는 구독자 하나」 때문에 앞을 버리고,
> 로그는 「이 대화가 끝났고 조용하다」 때문에 버린다.

| | 지금 | 이중화에서 | 없으면 |
|---|---|---|---|
| `AgentChatEventBuffer` (링·팬아웃) | 프로세스 메모리 | **Pub/Sub 알림** | 토큰이 **한 자도** 안 온다 |
| `AgentChatEventLog` (재생) | 프로세스 메모리 | **Sorted Set** | 붙기 **전에** 흘러간 앞부분이 빈다 |

✅ **로그 쪽은 그러라고 이미 설계돼 있다** — 인터페이스 주석이
*"Redis 로 갈아타는 자리가 여기이고, **부르는 쪽은 한 줄도 안 바뀐다**"* 라고 적어 뒀다.

```mermaid
sequenceDiagram
    autonumber
    participant R as 릴레이 (A)
    participant V as Valkey
    participant B as 인스턴스 B
    participant U as 브라우저 (B)

    R->>V: ZADD chat:{id} 43 <frame>
    R->>V: PUBLISH heymoa:chat:{id} 43
    V-->>B: (구독) seq=43
    B->>V: ZRANGEBYSCORE chat:{id} (42 +inf
    V-->>B: [43]
    B->>U: data: <frame>  id: 43
```

**Pub/Sub은 알림만 나른다.** 내용은 Sorted Set에서 읽는다. 이렇게 나누면 Pub/Sub이
프레임을 놓쳐도 **다음 알림에서 커서가 메운다** — 놓친 것이 43이어도 44 알림에
`(42 +inf` 로 물으면 43과 44가 같이 온다.

이 조합 하나가 「Pub/Sub은 못 미덥다」를 없앤다.

---

## 4. 전사 세션 지도 — String + TTL

[프로세스 메모리](프로세스-메모리.md)에서 봤듯 **상태는 못 옮긴다.**
옮기는 것은 **어느 인스턴스에 있는지**뿐이다.

```
SET  heymoa:session:{sessionId} {instanceId}  EX 60
```

15초마다 하는 touch에 얹는다 (`TranscriptionStreamHandler.kt:293`).

### 어디에 쓰나

| 쓰임 | 어떻게 |
|---|---|
| 진단 | 「이 세션은 지금 어느 태스크에 있나」를 로그·대시보드에서 답한다 |
| 종료 방송 | `@PreDestroy` 가 자기 것만 골라 재연결 신호를 쏜다 |
| ⚠️ 라우팅에는 **안 쓴다** | 요청을 다른 인스턴스로 넘기는 것은 프록시를 새로 만드는 일이다. 어피니티로 충분하다 |

### 세 번째 쓰임 — stale 판정의 빠른 길

`stale-after` ([실행-순서 1-0-1](../실행-순서.md)) 는 **시각을 보고 추측하는** 판정이다.

```
lastChunkAt 이 60초 전이다  →  아마 죽었겠지  →  닫는다
```

「아마」가 임계값이고, 짧으면 살아 있는 것을 죽이고 길면 죽은 것이 노트를 잠근다.
**어디를 골라도 한쪽은 나쁘다.** 지금은 60초로 절충해 뒀다.

이 키는 **직접 확인**이다. 그리고 판정을 사람이 안 한다 —

| 세션이 | 키가 |
|---|---|
| 살아 있다 | 15초마다 `EX 60` 이 **다시 걸린다.** 사라지지 않는다 |
| 죽었다 | 아무도 안 되살린다. **60초 뒤 Valkey가 스스로 지운다** |

#### 그런데 임계값을 없애지는 못한다

키가 없는 것과 **Valkey를 못 읽는 것**을 구별해야 한다. 안 하면 Valkey가 잠깐 안 보일 때
**살아 있는 녹음을 통째로 걷는다** — 이 문서 맨 앞의 *「Valkey가 죽어도 앱은 열화되지 그
자체로 죽지 않는다」* 가 깨지는 자리다. 그래서 대체가 아니라 **빠른 길 + 안전망**이 된다.

```
키가 있다   → 살아 있다. 안 걷는다
키가 없다   → 죽었다. 즉시 걷는다              ← 빠른 길. 60초면 끝
조회 실패   → 모르겠다. lastChunkAt 로 판정     ← 안전망. 그때만 임계값
```

**이건 필수가 아니다.** A~C·E가 끝나고 나서 관측이 부족하거나 60초도 길다고 느껴지면
그때 붙인다. 지금 필요한 것은 **신호가 아니라 임계값**이고, `lastChunkAt` 이 이미 신호를 준다.

---

## 잠금은 Valkey로 안 옮긴다

```mermaid
flowchart TB
    L{"단일 실행 잠금을<br/>어디에 두나"} --> LV["Valkey<br/><code>SET NX PX</code>"]
    L --> LP["PostgreSQL<br/><code>pg_try_advisory_xact_lock</code>"]

    LV --> LV1["🔴 fencing 토큰이 없다<br/>GC 정지 뒤 <b>둘이 동시에</b> 잡았다고 믿는다"]
    LV --> LV2["🔴 failover 시 잠금이 사라진다<br/>복제가 비동기다"]
    LV --> LV3["🔴 장애 지점이 하나 는다"]

    LP --> LP1["✅ 트랜잭션과 <b>같은 곳</b>에 있다<br/>커밋과 함께 풀린다"]
    LP --> LP2["✅ 이미 아웃박스가 쓰고 있다<br/><code>ContextOutboxDeliveryRepositoryImpl.kt:18</code>"]
    LP --> LP3["✅ heymoa-ai 전체가 이 방식이다"]

    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    classDef good fill:#e8f5e9,stroke:#2e7d32,color:#000
    class LV,LV1,LV2,LV3 bad
    class LP,LP1,LP2,LP3 good
```

**Valkey를 도입한다고 잠금까지 옮기지 않는다.** advisory lock은 DB 트랜잭션과 같은 자리에서
같이 풀리는 것이 값이고, Valkey 잠금은 그 성질을 못 준다. 우리 스케줄러 여덟 중
중복 실행으로 깨지는 것이 하나도 없다는 것도([스케줄러](../뒤에서-도는-일/스케줄러.md))
같은 결론을 민다.

---

## 사이징

**부하가 아주 작다.** 2026-08-31 실측 — ALB 동시 연결 ~4, 주당 ~58k 요청(~0.1 rps).

| 무엇 | 크기 계산 |
|---|---|
| 채팅 이벤트 로그 | 대화당 최대 512 프레임(`MAX_BUFFERED_EVENTS`) × 프레임 ~200B ≈ **100KB/대화**, TTL 5분 |
| 동시 대화 100개 가정 | ≈ **10MB** |
| Pub/Sub | 저장하지 않는다 |
| 세션 지도 | 세션당 ~60B |

**`cache.t4g.micro` (0.5 GiB) 로 넘친다.** 두 자릿수 배 여유다.

### 그런데 단일 노드로 두면 모순이다

이중화 문서에서 캐시가 한 대면 **장애 지점을 새로 만드는 것**이다.

| 항목 | 값 |
|---|---|
| 배포 | **복제 그룹** (Replication Group) |
| 노드 | `cache.t4g.micro` × 2 — primary + replica |
| AZ | **`2a` / `2b`** — VPC 에 서브넷이 이 둘뿐이다 (2026-09-01 실측). RDS 서브넷 그룹도 같은 쌍 |
| 서브넷 | **private1(2a) · private2(2b)** — 인터넷이 필요 없다 |
| 파라미터 그룹 | 🔴 **커스텀. `maxmemory-policy = noeviction`** — 아래 |
| 자동 장애 조치 | **켠다** (Multi-AZ) |
| 암호화 | 전송 중(TLS) 켠다. 저장 시도 켠다 |
| AUTH | Valkey user/password 또는 IAM 인증 — **Secrets Manager `heymoa/server/prod` 에 키 추가** |
| 백업 | **끈다** — 담는 것이 전부 5분 TTL이라 복구할 것이 없다 |

### 🔴 노드 기반인 결정적 이유 — `maxmemory-policy`

Serverless 를 안 쓰는 진짜 이유는 요금이 아니다. **파라미터를 못 고른다는 것**이다.

```bash
aws elasticache describe-cache-parameters --cache-parameter-group-name default.valkey8 \
  --query "Parameters[?ParameterName=='maxmemory-policy']"
# → volatile-lru   (허용값에 noeviction 있음)   2026-09-01 실측
```

⚠️ **기본값 `volatile-lru` 가 우리에게 틀렸다.** 우리가 넣는 것은 캐시가 아니라
**전부 TTL 붙은 짧은 로그**다. 메모리가 차면 `volatile-lru` 는 **TTL 붙은 키부터 버린다** —
즉 우리 데이터를 정확히 겨냥해서 버린다. 그리고 그 손실은 **재생의 조용한 구멍**으로만
드러난다 (`floor` 가 올라가고 브라우저는 「그 사이엔 아무것도 없었다」로 읽는다).

**`noeviction` 으로 둔다.** 가득 차면 **쓰기가 실패하고**, 실패는 로그와 지표에 남는다.
조용히 틀리는 것보다 낫다.

| | 노드 (`cache.t4g.micro` × 2) | Serverless |
|---|---|---|
| `maxmemory-policy` | ✅ 커스텀 파라미터 그룹 | 🔴 **못 고친다** |
| Multi-AZ | 자동 장애 조치를 켠다 | ✅ 기본이고 끌 수 없다 |
| 요금 | 예측 가능 | **최소 과금**이 있어 10MB 에도 바닥을 낸다 |
| 사이징 | 우리가 (10MB → micro 로 충분) | 자동 |

⚠️ **요금은 확인 못 했다** — `pricing:GetProducts` 가 조직 SCP 로 막혀 있다(explicit deny).
콘솔에서 봐야 한다. **다만 결정은 요금이 아니라 위 첫 줄로 갈린다.**

> Serverless 의 유일한 진짜 장점은 「Multi-AZ 가 구조적으로 강제」인데, 복제 그룹에서
> 자동 장애 조치를 켜면 같다. 체크박스 하나 차이다.

### 네트워크

```mermaid
flowchart LR
    ECS["ECS 태스크<br/>heymoa-server"] -->|"6379 TLS"| VG["heymoa-valkey-sg"]
    VG --> VN[("Valkey 복제 그룹<br/>primary + replica")]

    classDef n fill:#e3f2fd,stroke:#1565c0,color:#000
    class ECS,VG,VN n
```

- 서브넷 그룹: 지금 EC2·RDS가 있는 **사설 대역**. 새 서브넷을 만들지 않는다
- 보안 그룹 `heymoa-valkey-sg`: 인바운드 6379를 **ECS 태스크 SG 에서만**. `0.0.0.0/0` 절대 아님
- 🔴 관련: `heymoa-app-sg` 의 **SSH 22가 0.0.0.0/0 에 열려 있다** (2026-08-31 실측).
  SSM이 두 대 다 Online이라 22가 필요 없다 — **Valkey를 만들기 전에 이것부터 닫는다**

---

## Valkey가 죽으면 무엇이 어떻게 되나

**필수 의존으로 만들지 않는다.** 죽었을 때 앱이 못 뜨면 장애 지점을 늘린 것이다.

```mermaid
flowchart TB
    D["Valkey 장애"] --> D1["노트 토픽 팬아웃"]
    D --> D2["채팅 이벤트 로그"]
    D --> D3["채팅 SSE 팬아웃"]

    D1 --> R1["⚠️ 실시간 갱신이 멈춘다<br/>→ 브라우저 <code>onCatchUp()</code> REST 재조회로 버틴다<br/><b>열화지 장애가 아니다</b>"]
    D2 --> R2["🔴 재생 불가<br/>→ 새 턴은 계속 돈다<br/>→ 완성된 답은 <code>agent_chat_messages</code>에 남는다"]
    D3 --> R3["🔴 다른 인스턴스 구독자에게<br/>토큰이 안 간다<br/>→ 턴은 끝나고 DB에 남는다"]

    R1 & R2 & R3 --> OK["<b>데이터 손실은 없다</b><br/>정본이 전부 PostgreSQL에 있다"]

    classDef warn fill:#fff3e0,stroke:#e65100,color:#000
    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    class R1 warn
    class R2,R3 bad
    class OK ok
```

### 규칙 셋

1. **조용히 로컬로 떨어지지 않는다.** Valkey 실패 시 인메모리 구현으로 fallback하면
   [프로세스 메모리](프로세스-메모리.md)의 「재생이 반만 닿고
   오류로 안 드러난다」가 그대로 돌아온다. **명확히 실패하고** 브라우저가 REST로 떨어지게 한다
2. **연결 실패로 기동을 막지 않는다.** Lettuce는 lazy 연결이 기본이다 — 그대로 둔다
3. **failover 시 최근 몇 프레임을 잃는다.** 복제가 비동기라서다. 브라우저가 `after=` 로 물었을 때
   **구멍이 생길 수 있다** — 감수한다. 정본은 DB에 있고, 잃는 것은 도는 턴의 중간뿐이다

### 붙일 알람 — 지금 알람이 0개다

⚠️ 2026-08-31 실측에서 **CloudWatch 알람이 계정 전체에 0개**였다. Valkey를 만들면서 같이 만든다.

| 지표 | 임계 |
|---|---|
| `CurrConnections` | 실측 뒤 정함 (**안 잼**) |
| `DatabaseMemoryUsagePercentage` | > 70% — **`noeviction` 에서는 이것이 1차 경보다** |
| ~~`Evictions`~~ | 🔴 **`noeviction` 이면 이 지표가 안 움직인다.** 대신 아래를 본다 |
| **쓰기 실패** (앱 쪽) | > 0 — 메모리가 찼다는 뜻 |
| `ReplicationLag` | > 1s |
| 자동 장애 조치 발생 | 이벤트 알림 |

---

## 만드는 순서와 값 — 지금 구성 위에 얹는다

**넷 중 셋은 공짜고 하나만 과금이다.** 그래서 순서가 곧 지출 시점이다.

> ✅ **넷 다 2026-09-01 에 만들었다** (APP-527). 복제 그룹을 코드보다 **먼저** 만든 것은
> 「값이 0」이라는 이전 판단을 뒤집은 것이다 — **되돌릴 수 없는 선택 넷과 TLS·AUTH 클라이언트
> 설정을 코드 착수 전에 밟아 보는 값**을 빠뜨렸었다. 그것을 S3 착수일에 처음 만나면
> 그 날이 통째로 인프라 디버깅이 된다.
>
> AUTH 토큰은 별도 시크릿 `heymoa/valkey/auth` 에 있다. 기존 `heymoa/server/prod` 에
> 합치지 않은 이유는 **합치려면 기존 값을 읽어야 하기 때문**이다.

```mermaid
flowchart LR
    subgraph FREE["✅ 만들었다 — 과금 0"]
        direction TB
        S1["<b>① ✅ 서브넷 그룹</b><br/><code>heymoa-valkey-subnets</code>"]
        S2["<b>② ✅ 파라미터 그룹</b><br/><code>heymoa-valkey9</code>"]
        S3["<b>③ ✅ SG</b> <code>heymoa-valkey-sg</code><br/><i>규칙 없이 껍데기만</i>"]
    end
    subgraph PAY["💸 과금 — C 착수일에"]
        S4["<b>④ 복제 그룹</b><br/><code>heymoa-valkey</code> 2노드"]
    end
    S1 & S2 & S3 --> S4
    S3 -.3단계 후.-> R["인바운드 6379<br/>← ECS 태스크 SG"]

    classDef free fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef pay fill:#fff3e0,stroke:#e65100,color:#000
    class S1,S2,S3 free
    class S4,R pay
```

### ① ✅ 서브넷 그룹 — RDS 와 **같은 쌍**을 쓴다 *(2026-09-01 생성)*

| | |
|---|---|
| 이름 | `heymoa-valkey-subnets` (RDS 가 `heymoa-database-subnets` 라 규약을 맞춘다) |
| 서브넷 | `subnet-0e58c4a9314636f84` (private1 · 2a) · `subnet-03e9b9ab06bca0003` (private2 · 2b) |

**RDS 서브넷 그룹과 정확히 같은 두 개다.** 새 서브넷을 안 만든다. 인터넷이 필요 없으므로
`0.0.0.0/0` 이 없는 것이 오히려 맞다.

⚠️ **생성 후 변경 불가**다.

### ② ✅ 파라미터 그룹 — `noeviction` 하나 때문에 만든다 *(2026-09-01 생성)*

| | |
|---|---|
| 이름 | `heymoa-valkey9` · family **`valkey9`** |
| 엔진 | **9.1** (열린 것은 7.2 · 8.0 · 8.1 · 8.2 · 9.0 · 9.1) |
| 바꾸는 값 | `maxmemory-policy` : `volatile-lru` → **`noeviction`** |

```bash
aws elasticache describe-cache-parameters --cache-parameter-group-name default.valkey9   --query "Parameters[?ParameterName=='maxmemory-policy']"
# → volatile-lru · IsModifiable=true · 허용값에 noeviction 있음   (2026-09-01 실측)
```

📌 **이 그룹의 필요성은 열린 결정 하나에 달렸다** — 채팅 로그를 Valkey 에 둘지 Postgres 에
둘지(아래 「무엇을 안 만드나」 참조). Postgres 로 가면 Valkey 가 **아무것도 저장하지 않으므로**
쫓아낼 키가 없어 기본값이어도 무방하다. 그래도 만들어 둔다 — 공짜고, 되돌리기 쉽고,
결정이 반대로 나면 그때 바꿀 것이 없다.

### ③ ✅ SG *(2026-09-01 · `sg-07ab0940ddd5cccf6`)*

앞선 판이 「소스가 될 ECS 태스크 SG 가 없어 지금 만들면 임시 형태가 된다」고 적었는데,
**규칙 없이 SG 만 만들면 그 문제가 없다.**

| | |
|---|---|
| 이름 | `heymoa-valkey-sg` · `sg-07ab0940ddd5cccf6` · VPC `vpc-00a27b208cb814690` |
| 인바운드 | ✅ **둘 다 열려 있다** (2026-09-01) |

| 규칙 | 소스 | |
|---|---|---|
| `sgr-039ba9662ee69b1b5` | `heymoa-app-sg` | 현재 EC2. **4단계 코드를 여기서 검증한다** |
| `sgr-07930736fa210cbe6` | `heymoa-ecs-task-sg` (`sg-089179d9e8038f959`) | 태스크가 뜨면 바로 |

태스크 SG 를 **먼저 만들어 뒀다.** 규칙 없는 껍데기로 시작한 이 SG 가 이제 소스를 둘 다
가진다. Fargate 로 옮긴 뒤 옛 규칙 한 줄만 지우면 끝이다 —
**규칙 추가·삭제는 언제든 되므로 이것은 순서를 안 막는다.**

### ④ ✅ 복제 그룹 — 여기서부터 과금이다 *(2026-09-01 생성)*

| | | 되돌릴 수 있나 |
|---|---|---|
| `ReplicationGroupId` | `heymoa-valkey` | — |
| 엔진 | valkey **9.1** | 올리기만 가능 |
| 노드 | `cache.t4g.micro` × **2** (primary + replica) | ✅ 수정 가능 |
| **클러스터 모드** | 🔴 **끈다** (단일 샤드) | ❌ |
| Multi-AZ · 자동 장애 조치 | 켠다 — 2a / 2b | ✅ |
| 서브넷 그룹 | `heymoa-valkey-subnets` | ❌ |
| 파라미터 그룹 | `heymoa-valkey9` | ✅ |
| 전송 중 암호화 (TLS) | 켠다 | ❌ **클라이언트 설정이 달라진다** |
| 저장 시 암호화 | 켠다 | ❌ |
| AUTH | Secrets Manager `heymoa/server/prod` 에 키 추가 | ✅ |

#### 🔴 클러스터 모드를 끄는 결정적 이유는 Pub/Sub 이다

켜면 채널이 슬롯에 묶여 **`SPUBLISH`/`SSUBSCRIBE`(sharded pub/sub)** 를 써야 하고,
「노트 하나의 구독자가 어느 노드에 있나」를 우리가 신경 쓰게 된다. **단일 샤드면 그 고민이
통째로 없다.** 사이징으로도 단일 샤드가 남는다 — `cache.t4g.micro` 하나로 두 자릿수 배 여유다.

#### ⚠️ **reader endpoint 를 쓰지 않는다**

클러스터 모드를 끄면 endpoint 가 둘 나온다(primary · reader). **둘 다 primary 를 쓴다.**
reader 로 읽으면 복제 지연 때문에 방금 쓴 이벤트가 안 보이고, 그것이 화면에는
**재생에 구멍이 난 것**으로 보인다. replica 는 읽기 분산이 아니라 **장애 조치용**이다.

⚠️ primary endpoint 는 장애 조치 때 **DNS 가 바뀐다.** 클라이언트가 DNS 를 다시 풀도록
해 둔다 — 안 하면 조치가 끝나도 옛 노드를 계속 부른다.

---

## 어떻게 테스트하나 — 실물을 띄운다

**저장소에 이미 그 경계가 서 있다.** `PostgresContainerInitializer` 가 실물 Postgres 를 띄우고,
Soniox·외부 HTTP 는 목(`MockSoniox` · `MockServer`)이다. 기준은 하나다 —
**성질을 흉내낼 수 있으면 목, 못 하면 실물.**

### Valkey 는 못 흉내내는 쪽이다

| 의존하는 성질 | 목으로 하면 |
|---|---|
| 🔴 **발행자가 자기 Pub/Sub 메시지를 받는다** | 목에서는 **자연히 안 나온다.** 브로커 릴레이의 **이중 수신 함정을 못 잡는다** |
| `ZRANGEBYSCORE (after +inf` 배타 경계 | 손으로 짜면 off-by-one 이 목 안에 숨는다 |
| `ZREMRANGEBYRANK` 인덱스 의미 | 트림이 앞을 몇 개 자르는지가 **목 구현자의 해석**이 된다 |
| 쓸 때마다 `EXPIRE` 갱신 | 시간 흐름을 안 흉내내면 만료가 영영 안 온다 |

**값만 흉내 내고 기다림·던짐을 지우면, 그것이 종료 조건인 자리에서 무한 루프가 난다.**
Pub/Sub 자가 수신은 특히 **실물이 아니면 존재조차 모르는** 종류다.

### 그런데 전부에 붙이지 않는다

`AgentChatEventLog` 가 인터페이스로 갈라져 있는 것이 여기서 값을 한다.

| 층 | 무엇으로 |
|---|---|
| 서비스 · 컨트롤러 | **인메모리 구현 그대로.** 지금 테스트를 한 줄도 안 고친다 |
| `ValkeyAgentChatEventLog` 어댑터 | 🔴 **실물** — `appendAll` · `readAfter` · `maxSeq` · `deleteSettledBefore` |
| STOMP 브로커 릴레이 | 🔴 **실물** — 자가 수신 함정 |

`valkey/valkey` 이미지를 `GenericContainer` 로 띄우고 Postgres 와 같은
`ApplicationContextInitializer` 패턴을 쓴다. 추가 코드가 작다.

> ✅ **한 JVM 에서 2대를 흉내낼 수 있다.** 같은 컨테이너에 클라이언트를 둘 붙이면
> 「A 가 쓰고 B 가 읽는다」를 **한 테스트 안에서** 검증한다. 실제 두 JVM 을 띄우기 전에
> 이것이 먼저다.

⚠️ **테스트를 먼저 쓴다.** 인메모리 구현으로 돌리면 통과하고 Valkey 구현으로 돌리면
**빨간불이 뜨는 것**부터 쓴다. 특히 `deleteSettledBefore` 는 의미가 TTL 로 바뀌므로,
구현을 보고 쓰면 그 테스트가 구현을 비추는 거울이 된다.

---

## 무엇을 안 만드나

| 안 만드는 것 | 왜 |
|---|---|
| 세션 저장소 | JWT라 서버 세션이 없다 |
| 일반 캐시 (`@Cacheable`) | **지금 캐시가 한 곳도 없다.** 느린 곳을 실측하기 전에 캐시를 만들면 무효화 버그만 새로 생긴다 |
| 분산 잠금 | 위 「잠금은 Valkey로 안 옮긴다」 |
| 속도 제한 | 필요해진 적이 없다. ALB 주당 58k 요청 |

**캐시라고 부르지만 캐시로 안 쓴다.** 이 Valkey는 전부 **팬아웃과 짧은 로그**다.

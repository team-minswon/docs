# 웹소켓과 STOMP

세 갈래가 소켓을 탄다. **한 갈래는 이미 안전하고, 한 갈래만 깨지고, 한 갈래는 반만 깨진다.**

---

## 1 현재 상태 및 흐름

```mermaid
flowchart TB
    B["브라우저"] -->|"STOMP over WS<br/><code>/ws/transcriptions</code>"| EP["엔드포인트 하나"]

    EP --> D1["<b>① 내 전사 화면</b><br/><code>/user/queue/transcription-sessions/{replyId}/events</code>"]
    EP --> D2["<b>② 노트 토픽</b><br/><code>/topic/notes/{noteId}</code>"]
    EP --> D3["<b>③ 구독 관리</b><br/>SUBSCRIBE 가로채기"]

    D1 --> S1["<code>TranscriptionStompController.send</code><br/><code>convertAndSendToUser(stompSessionId, ...)</code>"]
    D2 --> S2["<code>NoteTopicEventListener.publish</code><br/><code>convertAndSend(&quot;/topic/notes/…&quot;)</code>"]
    D3 --> S3["<code>NoteTopicSubscriptionInterceptor</code><br/><code>subscriptions</code> 맵 + 30초 재검증"]

    BR["<b>simple broker</b><br/><code>enableSimpleBroker(&quot;/queue&quot;, &quot;/topic&quot;)</code><br/>구독자 목록이 <b>이 JVM 안에만</b>"]
    S1 & S2 --> BR

    classDef ep fill:#e3f2fd,stroke:#1565c0,color:#000
    classDef br fill:#ffebee,stroke:#c62828,color:#000
    class B,EP,D1,D2,D3,S1,S2,S3 ep
    class BR br
```

| 자리 | 파일 |
|---|---|
| 브로커 설정 | `TranscriptionStompConfig.kt:31` |
| ① 전사 송신 | `TranscriptionStompController.kt:192` |
| ② 토픽 송신 | `NoteTopicEventListener.kt:34` |
| ③ 구독 가로채기 | `NoteTopicSubscriptionInterceptor.kt:30` |
| 아웃바운드 풀 | `TranscriptionStompConfig.configureClientOutboundChannel` — core 4 / max 4 / queue 1000 / `CallerRunsPolicy` |

`application.yml:163` 이 이미 답을 적어 뒀다.

> 단일 JVM simple broker 기준입니다. 다중 인스턴스에서는 Redis/RabbitMQ broker relay로 교체해야 합니다.

### `/topic/notes/{noteId}` 로 흐르는 것 — 여덟 종

| 이벤트 | 무엇 |
|---|---|
| `NoteTranscriptPartialEvent` · `NoteTranscriptFinalEvent` | **뷰어 화면의 전사 조각** |
| `NoteRecordingStartedEvent` · `NoteRecordingStoppedEvent` | 녹음 상태 |
| `NoteMeetingStartedEvent` · `NoteMeetingEndedEvent` | 회의 상태 |
| `NoteContextCandidateChangedEvent` · `NoteContextClassificationBatchAppliedEvent` | **실시간 맥락 반영** |

---

## 2 이중화 시 문제

```mermaid
sequenceDiagram
    autonumber
    participant U1 as 브라우저 1<br/>(녹음)
    participant A as 인스턴스 A
    participant B as 인스턴스 B
    participant U2 as 브라우저 2<br/>(뷰어)

    U1->>A: 소켓 연결 · 오디오
    U2->>B: SUBSCRIBE /topic/notes/N

    A->>A: Soniox 응답 도착
    A-->>U1: ① /user/queue/… ✅ <b>같은 JVM이라 닿는다</b>
    A->>A: ② convertAndSend("/topic/notes/N")
    A--xU2: ✗ <b>B의 구독자를 모른다</b>

    Note over U2: 전사가 한 줄도 안 뜬다.<br/>오류가 아니라 <b>조용한 정지</b>
```

### ① 내 전사 화면 — ✅ 안 깨진다

`convertAndSendToUser(connection.stompSessionId, ...)` 는 **그 STOMP 세션 id를 직접 지목**한다.
그 세션은 정의상 이 JVM에 붙어 있다 — Soniox 소켓이 이 JVM의 `contexts` 에 있고, 그 응답을
이 JVM이 받아 이 JVM의 세션으로 보내기 때문이다.

**어피니티 덕이 아니라 구조적으로 그렇다.** 브라우저가 다른 인스턴스로 옮겨가면 STOMP 세션이
새로 나므로 「옛 JVM으로 보내는」 경우 자체가 없다.

### ② 노트 토픽 — 🔴 깨진다. 가장 넓다

위 여덟 종 **전부**가 다른 인스턴스의 뷰어에게 안 닿는다. 그리고 **실시간 맥락 반영이 같은
목적지**라 릴레이 하나가 둘을 같이 푼다.

⚠️ **아웃박스가 재시도해 줄 것 같지만 아니다.** 릴레이가 `publishEvent` 직후 `markPublished`
를 찍고, 리스너는 `@TransactionalEventListener(AFTER_COMMIT)` 이라 그 뒤에 돈다. 발행이
실패해도 행은 이미 published이고 `runCatching` 이 삼킨다 (`NoteTopicEventListener.kt:32`).

### ③ 구독 상한 — ⚠️ 반만 깨진다

```yaml
note-topic:
  max-subscribers-per-note: 100
```

`subscriptions` 맵이 JVM마다 하나라 **상한이 인스턴스마다 100**이 된다. 2대면 실효 200이다.
막는 것이 목적이었다면 목적을 반만 달성한다.

### ④ 아웃바운드 스레드 4개 — ⚠️ 늘긴 하는데 근거가 낡는다

```
core-pool-size: 4   # "t4g.small 2 vCPU의 Spring 기본(2 × CPU)과 같은 4개 worker"
```

값의 근거가 **인스턴스 사양**이다. 2대가 되면 총 8개로 늘어 좋지만, Fargate 1 vCPU로 가면
근거가 안 맞는다.

---

## 3 해결 방법

```mermaid
flowchart TB
    P["발행부<br/>NoteTopicEventListener"] --> R["<b>ValkeyNoteTopicRelay</b><br/><code>PUBLISH heymoa:note:{noteId}</code>"]
    R --> V[("Valkey Pub/Sub")]
    V -->|"패턴 구독<br/><code>heymoa:note:*</code>"| LA["인스턴스 A<br/>로컬 simple broker"]
    V -->|"〃"| LB["인스턴스 B<br/>로컬 simple broker"]
    LA --> UA["A의 뷰어"]
    LB --> UB["B의 뷰어"]

    classDef v fill:#ede7f6,stroke:#4527a0,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    class R,V v
    class LA,LB,UA,UB ok
```

### 왜 `StompBrokerRelay` 를 못 쓰나

Spring의 `enableStompBrokerRelay()` 는 **STOMP를 말하는 브로커**(RabbitMQ·ActiveMQ)를 요구한다.
**Valkey는 STOMP를 모른다.** 그래서 직접 짠다 — 대신 짧다(~50줄).

```
발행:  NoteTopicEventListener → relay.publish(noteId, message) → PUBLISH heymoa:note:{id}
수신:  RedisMessageListenerContainer (패턴 heymoa:note:*)
         → SimpMessagingTemplate.convertAndSend("/topic/notes/{id}", ...)
```

🔴 **함정 하나 — 발행자가 자기 것을 되받는다.** Valkey Pub/Sub은 발행자에게도 돌려준다.
발행부가 로컬 브로커에 **직접 넣으면 A의 뷰어가 모든 프레임을 두 번 받는다.** 발행은
구독 경로 하나로만 흘린다. 한 대에서 켜 보면 바로 드러난다.

### 왜 Pub/Sub 인가

**「놓쳐도 되나」가 자료구조를 가른다.** 정본이 DB에 있고 브라우저가 `onCatchUp()` 으로
REST 재검증을 이미 하므로 **놓쳐도 된다.** 커서 재생이 필요 없으니 Stream을 쓸 이유가 없다.

> SQS로는 못 한다 — **팬아웃이 안 되기 때문**이다. 한 메시지를 여러 인스턴스가 각자 받아야
> 하는데 SQS는 하나가 가져가면 끝난다.

### 나머지 셋

| 문제 | 해결 |
|---|---|
| ① 내 전사 화면 | **아무것도 안 한다.** 이미 안전 |
| ③ 구독 상한 200 | 상한의 목적을 정하고 결정한다 — 「노트당 총합」이면 Valkey 카운터, 「인스턴스 보호」면 지금이 맞다. ⚠️ **지금 판단이 필요한 자리** |
| ④ 스레드 4 | `-Xmx` 와 함께 vCPU 기준으로 다시 정한다 ([플랫폼 선택](../인프라와-배포/플랫폼-선택.md)) |

### 그리고 프로토콜 구멍 하나를 먼저 막는다

🔴 **서버는 여덟 종을 보내는데 브라우저 스키마는 여섯 종만 안다** (2026-09-01 전수 대조).

> 🔴 **2026-09-01 정정 — 이미 여덟 종이다.** `heymoa-web` 의 `note-topic-protocol.ts` 가
> `context-candidates/contract.ts` 의 `contextCandidateChangedSchema`·`contextBatchAppliedSchema`
> 를 가져와 union 에 넣고 있고, `reduceContextEvent` 가 그 본문을 실제로 소비한다.
> **APP-454(`7c6b75f`)가 고쳤다** — 이 묶음을 쓸 때는 6종이었고 그 뒤에 바뀌었다.
> 그래서 **web 쪽에 할 일이 없다.**


| | 서버 (`NoteTopicEventListener`) | web (`noteTopicEventSchema`) |
|---|---|---|
| `transcript.partial` · `transcript.final` | ✅ | ✅ |
| `meeting.started` · `meeting.ended` | ✅ | ✅ |
| `recording.started` · `recording.stopped` | ✅ | ✅ |
| **`context.candidate.changed`** | ✅ | 🔴 **없다** |
| **`context.classification.batch.applied`** | ✅ | 🔴 **없다** |

그리고 `note-topic-client.ts:57` 의 `} catch {` 가 파싱 오류를 **조용히 삼킨다.**

> ⚠️ 지금은 안 터진다 — 실시간 맥락 lane 이 `LIVE_CONTEXT_ENABLED=false` 로 꺼져 있어
> 그 둘이 아예 안 나간다. **켜는 순간, 또는 릴레이를 붙이는 순간 드러난다.**

**릴레이보다 먼저 고친다** — 안 그러면 「Valkey 릴레이가 안 되는 것」과 구분이 안 된다.

---

## 검증

| 무엇 | 어떻게 |
|---|---|
| 이중 수신 함정 (한 대) | 릴레이 켜고 프레임이 **두 번 안 오는지** |
| 팬아웃 (두 대) | 시크릿 창 둘로 같은 노트. 한쪽 녹음, **다른 쪽 화면이 움직이나** |
| ①이 안 깨지는 것 | 녹음하는 본인 화면은 릴레이를 꺼도 정상이어야 한다 |

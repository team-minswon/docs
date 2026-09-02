# Realtime 분리와 배포 수명주기

외부에서 받은 검토 문서(「Spring WebSocket 배포·이중화와 API/Realtime 분리 정리」)를
**우리 코드에 대고** 검증한 결과다. 맞는 것, 우리 조건에서 안 맞는 것, 빠진 것으로 갈랐다.

---

## 1 판정 요약

| 주장 | 판정 | 근거 |
|---|---|---|
| 기존 WS를 새 서버로 옮길 수 없다 | ✅ 맞다 | 이 저장소도 같은 결론 |
| **sticky session 불필요** | ✅ **맞다 — 우리 문서가 틀렸었다** | 아래 §2 |
| Soniox 재연결은 유실·중복·결과 변경 | ✅ 맞다 | ⚠️ 단 **우리는 이미 그 비용을 치르고 있다** (§3) |
| 브라우저 오디오 버퍼는 fallback | ✅ 맞다 | `ResendBuffer` 10 MiB 가 이미 그 자리 |
| **Drain first, reconnect last resort** | ✅ 방향은 맞다 | 🔴 **지금은 불가능하다** (§4) |
| 회의 최대 5시간이 drain 상한 | 🔴 **우리에겐 안 맞다** | 정책 상한이 **없다** (§3) |
| 서버 간 fan-out은 메시지 채널 | ✅ 맞다 | [웹소켓과 STOMP](웹소켓과-STOMP.md)·[Valkey ElastiCache](../상태/Valkey-ElastiCache.md)과 같다 |
| 오디오 stream 하나 = 인스턴스 하나 | ✅ 맞다 | [프로세스 메모리](../상태/프로세스-메모리.md)와 같다 |
| Agent SSE 는 API 쪽 | ✅ 맞다 — **조건부** | 🔴 **그 조건을 지금 못 지킨다** (§5) |
| API / Realtime 분리 | ✅ 방향은 맞다 | ⚠️ 문서가 안 다룬 것 셋 (§6) |
| ticket 발급 모델 | ⚠️ 우리에겐 없다 | STOMP 인증이다. 도입은 별건 |

---

## 2 🔴 정정 — sticky session 은 필요 없다

**이 저장소의 이전 판이 틀렸다.** [프로세스 메모리](../상태/프로세스-메모리.md)·[배포 재설계](../인프라와-배포/배포-재설계.md)·README가
「ALB `stickiness.enabled = true` 가 필수」라고 적었다.

검토 문서의 근거가 맞다.

> ALB는 최초 HTTP Upgrade 요청에서 대상 인스턴스를 선택합니다. 연결이 맺어진 뒤에는
> 메시지마다 A와 B에 다시 분산하는 것이 아니라, 해당 연결의 모든 메시지가 계속 A로 갑니다.

**그리고 우리 코드로 확인했다.** `contexts` 를 건드리는 호출부가 전부 그 WebSocket 안에 있다.

| `streamHandler` 호출부 | 경로 |
|---|---|
| `TranscriptionStompController.kt` — `connect`·`receiveAudio`·`stop`·`disconnect` 등 7곳 | **STOMP (같은 연결)** |
| `TranscriptionKeepaliveScheduler.kt:24` | 자기 JVM 내부 |

```bash
# transcription REST 컨트롤러가 handler 를 쓰나 → 안 쓴다
grep -n "streamHandler" transcription/presentation/api/*.kt   # 결과 없음
```

`TranscriptController` · `TranscriptionSessionController` 는 **DB만 읽는다.**

```mermaid
flowchart TB
    B["브라우저"]
    B -->|"① Upgrade (한 번)"| ALB
    ALB -->|"대상 선택"| A["인스턴스 A"]
    B ==>|"② 이후 모든 프레임<br/><b>같은 TCP</b>"| A
    A --> CTX["<code>contexts</code>"]
    B -->|"③ REST (아무 데나)"| ALB2["ALB"]
    ALB2 --> ANY["A 또는 B"]
    ANY --> DB[("PostgreSQL")]

    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    class A,CTX,ANY,DB ok
```

**②가 TCP로 이미 고정이고 ③은 `contexts` 를 안 본다.** 그래서 어피니티가 붙을 자리가 없다.

⚠️ **그래도 stickiness 를 켜는 것이 해롭진 않다.** 다만 **필수 항목에서 뺀다** — 켜도 안 켜도
동작이 같고, 켜면 재연결이 죽은 인스턴스로 다시 가려 할 수 있어 오히려 나쁠 수 있다.

### 대신 진짜 필요한 것

「같은 인스턴스로 보낸다」가 아니라 **「끊기면 새로 만들고 상태를 복구한다」**다.
검토 문서의 표현이 정확하다.

> WebSocket 세션을 서버 간에 공유하거나 이동시키는 것이 아니라, 새 연결을 만들고
> 애플리케이션 상태를 복구한다.

---

## 3 ⚠️ 「최대 5시간」은 우리 정책이 아니다

검토 문서 7절이 **회의 최대 5시간**을 drain 시간의 상한으로 삼는다.
**우리 코드에는 최대 회의·녹음 시간이 없다.**

코드에서 「5시간」이 나오는 자리는 하나뿐이고, 뜻이 다르다.

```kotlin
// TranscriptionStreamHandler.kt:566
// 예전에는 업체 코드를 전부 치명으로 보내 5시간 회의가 상한에서 죽었다.
if (event.code == CONNECTION_ERROR_CODE || event.retryable) {
    reconnectOrFailLocked(context, detail = detail)
}
```

**이건 Soniox 의 스트림 상한이다.** 우리가 회의를 5시간에 자르는 것이 아니라,
업체 스트림이 상한에 닿으면 **코드가 알아서 새 Soniox 세션을 연다**(APP-479).

### 이게 두 가지를 바꾼다

```mermaid
flowchart TB
    F1["🔴 <b>drain 시간의 상한이 없다</b>"]
    F1 --> F1a["v1 이 언제까지 살지 <b>계산이 안 된다</b><br/>검토 문서 7절의 「최대 유지 시간을 계산할 수 있다」가<br/>우리에겐 성립하지 않는다"]
    F1a --> F1b["→ <b>강제 상한을 우리가 정해야 한다</b><br/>예: DRAINING 24시간 뒤 강제 전환"]

    F2["⚠️ <b>재연결 비용을 이미 치르고 있다</b>"]
    F2 --> F2a["Soniox 재연결이 <b>정상 경로</b>다<br/><code>MAX_RECONNECT_ATTEMPTS = 3</code>"]
    F2a --> F2b["「결과가 달라진다」는 4절의 비용을<br/>긴 회의는 <b>이미 겪는다</b>"]

    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    classDef warn fill:#fff3e0,stroke:#e65100,color:#000
    class F1,F1a,F1b bad
    class F2,F2a,F2b warn
```

⚠️ **그렇다고 4절이 틀린 것은 아니다.** 둘이 다르다.

| | 끊기는 것 | 버퍼 |
|---|---|---|
| **Soniox 재연결** (지금 일어남) | Soniox 다리만 | `contexts` 와 오디오 버퍼가 **산다** |
| **배포로 인한 재연결** | 브라우저 다리 + Soniox 다리 + `contexts` | 전부 잃는다. `ResendBuffer` 로 메워야 한다 |

**「결과가 달라진다」 비용은 같고, 잃는 것은 배포 쪽이 훨씬 크다.** 그래서 drain 방향은 맞다.

### ALB 로는 5시간을 못 뺀다 — 숫자로

검토 문서가 *"단순히 로드밸런서의 짧은 connection draining 설정만으로 5시간을 처리한다고
생각하면 안 됩니다"* 라고 적었다. 맞고, 구체 숫자는 이렇다.

| | 값 |
|---|---|
| ALB `deregistration_delay` **최대** | **3600초 (1시간)** |
| 우리 현재 값 | **300초** (2026-08-31 실측) |
| 필요한 drain | **상한 없음** (위) |

**대상 그룹에서 빼는 것으로는 절대 안 된다.** 배포 오케스트레이션이 「신규 라우팅 차단」과
「프로세스 종료」를 따로 잡아야 한다 — 검토 문서 6절의 `RUNNING → DRAINING → DRAINED →
TERMINATED` 가 그래서 필요하다.

---

## 4 🔴 이 문서가 모르는 것 — drain 전략이 첫 단계에서 죽는다

**검토 문서의 6·7·21절 전략은 우리 코드에서 지금 작동하지 않는다.**

```mermaid
sequenceDiagram
    autonumber
    participant U as 브라우저
    participant V1 as Realtime v1<br/>(회의 진행 중)
    participant DB as PostgreSQL
    participant V2 as Realtime v2<br/>(방금 띄움)

    Note over V1: 검토 문서 21절 1단계<br/>「v2 인스턴스를 먼저 띄운다」
    V2->>DB: ApplicationRunner: findAllOpen()
    Note over V2,DB: 🔴 <b>인스턴스 조건이 없다</b>
    V2->>DB: interrupt(INTERNAL_ERROR) + pauseMeeting()
    Note over V1: v1 은 아무것도 모른다.<br/>Soniox 소켓도 contexts 도 살아 있다
    U-->>U: 🔴 <b>drain 하려던 그 회의가 죽는다</b>
```

`RecoverTranscriptionSessionsHandler.kt:29` 다 ([기동과 종료](기동과-종료.md)).

**「기존 회의를 안 끊는다」가 목적인 전략인데, 새 버전을 띄우는 행위 자체가 기존 회의를 끊는다.**
그래서 순서가 이렇게 된다.

```mermaid
flowchart LR
    S0["🔴 기동 복구 좁히기<br/><code>findActiveStale(...)</code>"] --> S1["v2 를 띄워도<br/>v1 이 안 죽는다"]
    S1 --> S2["그제서야 DRAINING<br/>수명주기가 의미를 갖는다"]

    classDef must fill:#ffebee,stroke:#c62828,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    class S0 must
    class S1,S2 ok
```

**기동 복구 좁히기가 이중화의 전제일 뿐 아니라 drain 배포의 전제이기도 하다.**

---

## 5 🔴 Agent SSE 의 조건을 지금 못 지킨다

검토 문서 14절이 정확한 조건을 걸었다.

> * AgentRun이 특정 API 프로세스에 귀속되지 않음
> * 이벤트에 순서 또는 ID가 있음
> * API 재시작 후 replay 가능
> * 새로운 API 인스턴스가 run을 다시 조회하거나 구독할 수 있음

**우리 코드는 넷 중 하나만 지킨다.**

| 조건 | 지금 | 근거 |
|---|---|---|
| run 이 프로세스에 안 묶임 | 🔴 **묶여 있다** | 아래 |
| 이벤트에 순서·ID | ✅ | `seq` — `AgentChatSeqAllocator` |
| 재시작 후 replay | 🔴 **못 한다** | `InMemoryAgentChatEventLog` |
| 다른 인스턴스가 이어받기 | 🔴 **못 한다** | 〃 |

`InMemoryAgentChatEventLog` 의 클래스 주석이 스스로 적어 뒀다.

> **재시작하면 통째로 사라진다.** 되돌리지 않는다 — **릴레이가 인프로세스라 프로세스와 함께
> 턴도 죽고**, 완성된 답은 `agent_chat_messages` 에 이미 있다.

그리고 턴 실행이 `AGENT_CHAT_TURN_EXECUTOR`(프로세스 안 스레드풀)에서 돈다
(`AgentChatController.kt:64`).

**검토 문서가 경고한 안티패턴이 정확히 그 모양이다.**

```text
AI Server ──stream── API A ──SSE── Browser      ← API A 배포 시 relay 가 끊기고 이벤트 유실
```

### 두 갈래

```mermaid
flowchart TB
    Q["Agent SSE 를 API 에 두려면"]
    Q --> A["<b>A. 이벤트만 밖으로</b><br/>Valkey ZSet + Pub/Sub"]
    Q --> B["<b>B. run 자체를 밖으로</b><br/>릴레이를 AI 서버나 워커가 소유"]

    A --> A1["✅ 재시작 후 replay ○"]
    A --> A2["✅ 다른 인스턴스 이어받기 ○"]
    A --> A3["🔴 <b>배포 순간 도는 턴은 여전히 죽는다</b><br/>릴레이가 인프로세스라서"]

    B --> B1["✅ 넷 다 충족"]
    B --> B2["⚠️ AI 서버 계약 변경<br/>별도 프로젝트"]

    classDef q fill:#fff3e0,stroke:#e65100,color:#000
    classDef ok fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    class Q q
    class A,A1,A2,B,B1 ok
    class A3 bad
    class B2 q
```

**[Valkey ElastiCache](../상태/Valkey-ElastiCache.md)이 하려는 것은 A다.** A만으로 검토 문서의 조건 넷 중
**셋이 채워지고 하나가 남는다** — 배포 순간 진행 중이던 턴은 여전히 죽는다.

> 🔴 **2026-09-02 정정 — A 를 하는 것이 [APP-533](../../spec/APP-533/spec.md) 이 아니다.**
> 채팅 쪽 A(재생 로그 · SSE 팬아웃)는
> **[PRO-44](../../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md)(APP-541)** 로 갔고,
> APP-533 에는 **노트 토픽 팬아웃**만 남는다. 위 표의 「지금」 넷은 그대로 참이다.
>
> ⚠️ **그리고 「셋이 채워지고 하나가 남는다」도 PRO-44 에서는 안 남는다.** PRO-44 는 `POST`
> 가 스트림을 안 붙잡고 이벤트를 Stream 이 나르므로 **run 이 프로세스에 안 묶인다** — 아래
> [5-1](#5-1--정정--승인-흐름은-이미-stateless-다) 이 「Streams 전환을 오히려 쉽게 만든다」고
> 적어 둔 그 자리다. 넷째 조건까지 채워진다.

⚠️ **그 하나를 감수할지가 판단 자리다.** 지금 턴은 초 단위이고 SSE 타임아웃이 30분이라,
「도는 턴이 배포에 걸릴 확률」이 낮다. **재질문으로 복구되는 종류**이기도 하다 —
전사와 달리 되돌릴 수 없는 손실이 아니다.

---

## 5-1 ✅ 정정 — 승인 흐름은 이미 stateless 다

제가 «Streams 로 옮기면 승인 역방향 채널을 따로 만들어야 한다»고 적었다. **틀렸다.**

```kotlin
// AgentChatEvent.kt:33
val STREAM_CLOSING_EVENTS = setOf("message_end", "turn_failed", "turn_cancelled", "tool_approval_request")
```

**`tool_approval_request` 가 스트림을 닫는다.** 그리고 재개는 별개의 HTTP 호출이다
(`DispatchAgentChatHandler.resume` → `agentChatSseClient.resume`). 주석이 근거를 적어 뒀다.

> **메시지 요청이 받는 것을 전부 다시 받는다** — ai 가 1차에서 붙들어 둔 것이 하나도
> 없으므로 범위도 크리덴셜도 이 요청이 다시 실어 와야 한다 (APP-482).

```mermaid
sequenceDiagram
    autonumber
    participant U as 브라우저
    participant S as Spring
    participant AI as AI 서버
    S->>AI: ① POST /messages (SSE)
    AI-->>S: … tool_approval_request
    Note over S,AI: <b>스트림이 닫힌다.</b> AI 는 아무것도 안 들고 있다
    U->>S: ② 승인 POST (평범한 HTTP)
    S->>AI: ③ POST /approvals/{id} (새 SSE)
    AI-->>S: … message_end
```

**즉 「양방향 채널」이 애초에 없다.** 한 턴이 두 스트림으로 잘리는 것이 이미 설계다(APP-487 —
그래서 `AgentChatEventBuffer` 의 단위가 턴이 아니라 대화다).

### 이게 Streams 전환을 오히려 쉽게 만든다

| | 지금 | Valkey Stream 으로 옮기면 |
|---|---|---|
| 각 구간 | 시작·끝이 분명한 **단방향** | 그대로 |
| 승인 대기 중 | 1차는 죽었고 2차는 없다. `AgentChatEventBuffer` 가 **대화 단위**로 그 틈을 덮는다 | 스트림 하나에 두 구간을 이어 써서 **이음매가 사라진다** |
| 대기 중 Spring 배포 | 🔴 도는 턴이 죽는다 | ✅ 스트림이 남아 **아무 인스턴스나 2차를 받는다** |

⚠️ 단 `stream_resync` 는 스트림에 **안 넣는다.** 「연결당 사실」이라 로그에도 링에도 안 들어간다
— 주석: *"발행하면 다른 탭이 남의 바닥을 받는다."* Streams 로 가도 그 인스턴스가 그 연결에만
직접 쓴다.

---

## 6 ⚠️ API / Realtime 분리 — 문서가 안 다룬 것 셋

방향은 맞다. *"일반 API 기능 하나를 배포할 때도 5시간짜리 Soniox 세션이 영향을 받습니다"* 가
우리 상황 그대로다. 다만 우리 코드에는 문서가 다루지 않은 것이 셋 있다.

```mermaid
flowchart TB
    SPLIT["API / Realtime 분리"]
    SPLIT --> G1["🔴 <b>노트 토픽이 어디로 가나</b>"]
    SPLIT --> G2["🔴 <b>조립(diarization)이 어디로 가나</b>"]
    SPLIT --> G3["⚠️ <b>배포 파이프라인이 없다</b>"]
    SPLIT --> G4["✅ <b>서브넷은 안 갈린다</b>"]
    G4 --> G4a["둘 다 <b>public</b> 이다.<br/>realtime 이 오히려 private 에 가장 안 맞는다"]

    G1 --> G1a["<code>/topic/notes/{id}</code> 는 <b>같은 STOMP 엔드포인트</b>를 탄다<br/>발행부는 REST·워치독·아웃박스 = <b>API 쪽</b><br/>구독자는 브라우저 = <b>Realtime 쪽</b>"]
    G1a --> G1b["→ API → Realtime <b>이벤트 채널이 필수</b>가 된다<br/>지금은 같은 JVM 안 이벤트다"]

    G2 --> G2a["ffmpeg + 시간당 290 MB + lease<br/>API 도 Realtime 도 아니다"]

    G3 --> G3a["지금 <b>박스에서 빌드</b>한다<br/>앱을 둘로 나누면 그 문제가 <b>2배</b>"]

    classDef bad fill:#ffebee,stroke:#c62828,color:#000
    classDef warn fill:#fff3e0,stroke:#e65100,color:#000
    class G1,G2 bad
    class G3 warn
    classDef good fill:#e8f5e9,stroke:#2e7d32,color:#000
    class G4,G4a good
```

### ① 노트 토픽이 분리의 진짜 난점이다

검토 문서는 audio WebSocket 만 옮긴다. 그런데 우리는 **엔드포인트가 하나**다 —
`/ws/transcriptions` 하나에 `/user/queue/…`(내 전사)와 `/topic/notes/…`(뷰어)가 같이 탄다
([웹소켓과 STOMP](웹소켓과-STOMP.md)).

그리고 **노트 토픽의 발행부 여덟 종 중 audio 에서 나오는 것은 둘뿐**이다.

| 발행부 | 어디 소속이 되나 |
|---|---|
| `NoteTranscriptPartial/FinalEvent` | Realtime |
| `NoteRecordingStarted/StoppedEvent` | 걸쳐 있다 (워치독은 API) |
| `NoteMeetingStarted/EndedEvent` | **API** |
| `NoteContextCandidateChanged` · `…BatchApplied` | **API** (아웃박스 릴레이) |

**즉 분리하면 API → Realtime 이벤트 채널이 반드시 생긴다.** 지금은 같은 JVM 안
`ApplicationEventPublisher` 한 줄인 것이 **네트워크 계약**이 된다.

> ✅ **그런데 [Valkey ElastiCache](../상태/Valkey-ElastiCache.md)의 Valkey Pub/Sub 릴레이가 바로 그 채널이다.**
> 이중화를 위해 만드는 것이 분리의 선행 작업이기도 하다 — **순서가 맞다.**

### ② 조립은 셋째 자리다

`DiarizationScheduler` + ffmpeg + `lease_owner` + 시간당 290 MB. API 도 Realtime 도 아니고,
**분리한다면 이게 세 번째 배포 단위**다. 검토 문서에 없다.

### ④ 서브넷은 안 갈린다 — realtime 이 오히려 private 에 가장 안 맞는다

**둘 다 public 이다.** 근거 셋.

| | |
|---|---|
| **egress 가 realtime 에 몰려 있다** | 16kHz·1ch·PCM16 = **초당 32 KB** (`CaptureContract`). 세션당 **시간당 115 MB** 가 Soniox 로 나간다. 동시 50이면 **시간당 5.8 GB** 가 전부 NAT 를 지난다. API 쪽 진짜 인터넷 egress 는 OTLP 정도고, S3 는 이미 Gateway Endpoint 라 NAT 를 안 탄다 |
| **NAT 가 하필 오디오 경로에 단일 장애점을 만든다** | 지금은 EC2 → IGW **직결**이다. 비용 때문에 NAT 를 하나만 두면 **AZ 하나가 죽을 때 반대편의 Soniox 연결이 통째로 끊긴다** — 이중화를 무력화한다 |
| **private 로 옮겨도 줄어드는 노출이 없다** | 분리해도 둘 다 같은 internet-facing ALB 뒤다. 인바운드는 SG 가 막는다. **public 서브넷에 있다 ≠ 인터넷에서 닿는다** |

⚠️ **나중에 NAT 를 놓게 되면 순서는 반대다** — API 쪽을 먼저 옮긴다. 다만 interface endpoint 도
AZ 마다 시간당 과금이라 **「private = 절약」이 아니라 「private = 다른 청구서」**다.

> **분리의 이유는 네트워크가 아니라 배포 blast radius 다.** 서브넷은 egress 문제다.
> 두 축을 섞으면 오디오 경로에 NAT 가 끼는 대가만 치른다.

### ③ 분리 전에 배포부터

**앱을 둘로 나누면 「박스에서 빌드」 문제가 2배가 된다** ([배포 재설계](../인프라와-배포/배포-재설계.md)).
CI·ECR·롤링이 먼저다.

---

## 7 반영 — 이 저장소가 바꾸는 것

```mermaid
flowchart TB
    C1["🔴 <b>정정</b>: stickiness 필수 → <b>불필요</b>"] --> D1["README · 05 · 09"]
    C2["➕ <b>추가</b>: DRAINING 수명주기"] --> D2["기동과 종료 · 배포 재설계"]
    C3["➕ <b>추가</b>: drain 은 기동 복구 수정이 <b>선행</b>"] --> D3["기동과 종료 · 실행 순서"]
    C4["➕ <b>추가</b>: Agent SSE 조건 넷 중 셋만 채워진다"] --> D4["프로세스 메모리 · Valkey"]
    C5["📌 <b>보류</b>: API/Realtime 분리"] --> D5["이 문서. 이중화 <b>다음</b>"]

    classDef fix fill:#ffebee,stroke:#c62828,color:#000
    classDef add fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef hold fill:#eceff1,stroke:#455a64,color:#000
    class C1 fix
    class C2,C3,C4 add
    class C5 hold
```

### 배포 수명주기 — 우리 판

검토 문서 6절을 우리 조건으로 옮기면 이렇다.

```mermaid
stateDiagram-v2
    [*] --> RUNNING
    RUNNING --> DRAINING: 새 버전 배포 시작
    DRAINING --> DRAINED: active session = 0
    DRAINED --> TERMINATED

    note right of DRAINING
        신규 녹음 세션 거부
        기존 세션·Soniox 연결 유지
        상한이 없으므로 우리가 정한다
    end note
```

| 단계 | 무엇이 필요한가 | 지금 |
|---|---|---|
| **선행** | 기동 복구 좁히기 | 🔴 없다 → [기동과 종료](기동과-종료.md) |
| DRAINING 진입 | 「신규 녹음 거부」 플래그 | 🔴 없다 |
| active session 세기 | `contexts.size` 를 지표로 | ⚠️ 지표가 없다 |
| DRAINED 판정 | 오케스트레이터가 읽을 엔드포인트 | 🔴 없다 |
| 강제 상한 | **우리가 정해야 한다** (예: 24시간) | 🔴 정한 적 없다 |
| 대상 그룹에서 빼기 | ALB dereg **최대 3600초** | 300초 |

### 그래서 순서는 안 바뀐다

**이중화 코드 과제가 여전히 앞이다.** 이유가 하나 더 늘었을 뿐이다 —
노트 토픽 릴레이가 **API/Realtime 분리의 선행 작업**이기도 하기 때문이다.

[실행 순서](../실행-순서.md)에 **DRAINING 수명주기를 6단계 뒤**로 붙인다.
분리는 그 다음이다.

---

## 남은 판단 자리

| 무엇 | 왜 지금 못 정하나 |
|---|---|
| DRAINING 강제 상한 | 회의 길이 분포를 **안 잼**. 지금은 회의당 시간을 재는 지표가 없다 |
| 배포 순간 도는 턴을 죽일 것인가 | 재질문으로 복구되는 종류라 감수할 수도 있다. **빈도를 모른다** |
| API/Realtime 분리를 할 것인가 | 이중화가 끝나야 비용이 정확해진다 |
| ticket 발급 모델 도입 | 지금 STOMP 인증으로 되고 있다. 분리할 때 같이 본다 |

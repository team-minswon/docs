# PRO-44 AgentChat 기능 Redis Streams 로 개선

> **무엇을 바꾸는가**: 답이 흐르는 중에 새로고침하거나 다른 서버에 붙으면 그 답의 **중간이 빈다** → 어디에 붙어도 지나간 토큰부터 이어받는다

- 닿는 곳: `heymoa-server` · `heymoa-web` · `heymoa-ai` — **셋 다**
- 계약 변경: **있다.** SSE 진입점과 커서 타입이 바뀐다
- 🔴 **[ADR-0012](../../adr/0012-agent-chat-sse-relay.md) 를 대체한다** — 「POST 응답이 곧 SSE」가 계약 문서 셋에 박혀 있다
- 관계: [PRO-43 서버 이중화](../PRO-43-서버-이중화/prd.md) 가 **한 대**로 끝난 뒤. 태스크를 늘리는 것은 이 프로젝트 뒤다

## 왜 지금

**PRO-43 이 이 문제를 드러냈다.** 인스턴스를 늘리려고 프로세스 메모리를 전수로 훑다가, 채팅 재생이 인스턴스 하나에 묶여 있는 것을 확인했다. 그런데 파고 보니 **한 대에서도 이미 아프다.**

지금 재생은 저장소 **둘**이 나눠 든다 — 살아 있는 구독자에게 미는 링(`AgentChatEventBuffer`)과 나중에 붙은 쪽이 읽는 로그(`InMemoryAgentChatEventLog`). 둘 다 프로세스 메모리다.

| 언제 | 지금 |
|---|---|
| 서버를 재시작한다 | 🔴 도는 턴의 중간이 **통째로** 사라진다 |
| 5분 넘게 조용했다 | 🔴 로그가 버려져 그 뒤엔 못 이어받는다 |
| 인스턴스가 둘이 된다 | 🔴 절반의 브라우저가 **아무것도 못 받는다** |

그리고 그 둘을 잇느라 **경계 계산**이 하나 산다(`drainThrough`). 「구독을 먼저 붙이고 그다음 재생을 읽는다」는 순서를 지켜야 하고, 겹치는 구간을 손으로 잘라내야 하며, 그것이 「겹치지도 비지도 않는다」는 증명을 주석에 달고 있다. **정교하지만, 저장소가 둘이라서 생긴 정교함이다.**

### 그리고 상한이 하나 더 있다

`POST /v1/agent-chats/{chatId}/messages` 의 **응답 본문이 SSE 그 자체**다. 그래서 중계 스레드가 스트림이 끝날 때까지 붙잡혀 있고, **동시 채팅 수의 상한이 곧 스레드 수**다 (전용 executor `core=max=32`, `queue=0`). ADR-0012 가 그것을 대가로 적어 뒀다.

## 시나리오

답이 흐르는 중에 사용자가 탭을 닫는다. 에이전트는 계속 돈다. 몇 분 뒤 돌아와 다시 열면 — **그동안 쌓인 토큰부터 이어서** 그려지고, 이어서 실시간이 붙는다. 그 사이에 배포가 나갔든 다른 서버로 붙었든 결과가 같다.

## 흐름

```mermaid
flowchart TB
    B["🖥 브라우저"]
    B -->|"① POST /messages<br/><i>명령. 즉시 id 를 받는다</i>"| S
    B -->|"② GET /events?after=<br/><i>첫 연결도 재접속도 같은 길</i>"| S

    subgraph SV["Spring"]
        S["AgentChat<br/><i>스트림을 안 붙잡는다</i>"]
    end

    S -->|"run 생성"| AI["heymoa-ai<br/>LangGraph"]
    AI ==>|"XADD"| R[("<b>Redis Stream</b><br/>heymoa:stream:{id}")]
    R ==>|"XRANGE (after +"| S
    S ==>|"SSE"| B

    S --> DB[("PostgreSQL<br/>완성된 답 · activeStreamId")]

    classDef new fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#000
    classDef keep fill:#e3f2fd,stroke:#1565c0,color:#000
    class R,S new
    class AI,DB,B keep
```

**명령과 이벤트를 가른다.** `POST` 는 run 을 만들고 id 만 돌려주고 끝난다. 이벤트는 Stream 이 나른다.

## 무엇이 사라지나

이 프로젝트의 값은 **더하는 것보다 지우는 것**에 있다.

| 지금 | 왜 있었나 | 없어지는 이유 |
|---|---|---|
| `AgentChatEventBuffer` (링) | 실시간 팬아웃 | 저장소가 하나면 실시간도 같은 축 |
| **`drainThrough`** | 링과 로그가 **내용이 겹치는 두 저장소** | 겹칠 자리가 없다 |
| `AgentChatEventStream` | 「구독 먼저, 재생 나중」 순서 강제 | 순서가 없어진다 |
| `AgentChatSeqAllocator` · `agent_chats.last_seq` | 대화 스코프 `Long` 번호 | Stream ID 가 대신한다 |
| `floor` · `stream_resync` | 「이 아래는 못 준다」 | `XINFO first-entry` 로 파생 |
| `SETTLED_EVENTS_KEPT 2,000` | 한 로그에 여러 턴이 섞여서 | **run 단위면 섞이지 않는다** |
| `deleteSettledBefore` + 청소부 | 「조용하고 도는 턴 없음」 판정 | 종료 시 `EXPIRE` |
| SSE 진입점 **셋** | POST·GET·승인이 각자 스트림 | **하나** |
| 동시 스트림 상한 32 | POST 가 스트림을 붙잡아서 | 안 붙잡는다 |

## 무엇이 생기나

| | |
|---|---|
| `infra/redis/` 3~4 파일 | 로그 구현 · Pub/Sub 리스너 · 설정 · Properties |
| `agent_chat_turns.stream_id` | 승인이 한 턴을 두 스트림으로 자르는 이음매를 DB 가 든다 |
| 커서 타입 변경 | `Long` → Stream ID. **web 과 계약까지** |
| 하트비트 시계 | 지금은 큐의 `poll(timeout)` 이 그 일을 한다. 링이 사라지면 옮겨야 한다 |

⚠️ **순증이 500~800줄로 어림된다.** 지우는 것이 많아 보이지만 배관이 그만큼 는다.

## 🔴 결정해야 하는 것

| | |
|---|---|
| **스트림 단위** | **run 별**(메시지 요청 하나 = 스트림 하나)로 기운다. 승인 이음매를 `activeStreamId` 가 잇는다 |
| Stream 이냐 ZSet 이냐 | ⚠️ **PRO-43 의 기존 판정은 ZSet 이다.** 그 판정이 「서버 측 소비자가 생기면 뒤집힌다」를 조건으로 달아 뒀다. 명령/이벤트를 가르면 ai 가 곧 그 생산자이므로 **조건이 충족된다** |
| 인증 갱신 | 지금 401 이 나야 갱신한다. 전송 넷이 각자 그 순서를 안다. **별건으로 뗄지 여기 넣을지** |

## 범위 밖

- **인스턴스를 늘리는 것** — [PRO-43](../PRO-43-서버-이중화/prd.md) 이다. 이 프로젝트 뒤에 온다
- **노트 토픽(전사) 팬아웃** — PRO-43 의 Pub/Sub 릴레이다. 채팅과 다른 채널이고 유실을 감수한다
- **죽은 ai 워커의 실행 복구** — Stream 은 **이미 만들어진 이벤트를 나를** 뿐이다. LangGraph 실행을 이어 돌리는 것은 durable execution 이고 별건이다

## 어떻게 실패하나

| | |
|---|---|
| `XADD` 를 대화 락 **밖**에서 부른다 | 발행부 넷이 겹치는 순간 **명령이 실패한다** |
| `XADD` 를 락 **안**에서 부른다 | 대화당 락 안에서 Redis 왕복이 돈다 |
| `RedisMessageListenerContainer` 에 executor 를 안 준다 | 기본이 `SimpleAsyncTaskExecutor` 라 **메시지마다 스레드를 새로 띄운다** |
| 블로킹 `XREAD` 를 쓴다 | SSE 연결마다 Redis 커넥션을 문다. **Pub/Sub 으로 깨우고 `XRANGE` 로 읽는다** |
| Valkey 가 죽는데 앱이 같이 죽는다 | 채팅은 열화되어야지 기동을 막으면 안 된다 |

## 다 됐다고 판단하는 기준

- 답이 흐르는 중에 **새로고침**하면 지나간 토큰부터 이어진다 (**한 대에서도 값이 있다**)
- 답이 흐르는 중에 **서버를 재시작**해도 다시 붙으면 이어진다
- SSE 진입점이 **하나**다
- 동시 채팅이 32를 넘는다
- Valkey 를 **일부러 끊고** 앱이 안 죽는다

## 안 잰 것

- 턴 하나가 내는 프레임 수 (`eventCount`) — 상한 값의 근거
- 대화당 실제 프레임 크기
- 현재 동시 채팅 수 — 32 상한에 실제로 닿는지

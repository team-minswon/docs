# PRO-44 AgentChat 기능 Redis Streams 로 개선

> **무엇을 바꾸는가**: 답이 흐르는 중에 새로고침하거나 다른 서버에 붙으면 그 답의 **중간이 빈다** → 어디에 붙어도 지나간 토큰부터 이어받는다

- 닿는 곳: `heymoa-server` 가 거의 전부. `heymoa-web` 은 커서 타입 하나
- 계약 변경: **커서 타입 하나** (`after` 가 `int64` → `string`). [계약 변경](계약-변경.md)
- 관계: [PRO-43 서버 이중화](../PRO-43-서버-이중화/prd.md) 가 **한 대**로 끝난 뒤.
  [APP-537](../PRO-43-서버-이중화/spec/APP-537/spec.md)(2대)의 **선행**이다

> 🔴 **2026-09-02 범위 축소.** 앞 판은 `POST → GET SSE` 분리, `EventSource` 전환,
> ai 를 Stream producer 로, 진입점 셋을 하나로, 를 전부 안고 있었다. **전부 뺐다.**
>
> | 뺀 것 | 왜 |
> |---|---|
> | POST→GET SSE 분리 | 지금 문제 셋 중 무엇도 안 고친다. 계약·web·ai 를 다 흔든다 |
> | `EventSource` 전환 | 헤더를 못 실어 쿠키 인증으로 가야 한다. 별건 |
> | ai 를 producer 로 | ai 에 Valkey 자격증명·TLS·보안그룹이 생기고 배포가 묶인다 |
> > | ADR-0012 대체 | POST SSE 가 남으므로 ADR 은 유효하다 |
>
> **남은 것은 하나다 — 프레임을 JVM 밖으로 옮긴다.**

> 🔴 **채팅 팬아웃(구 [APP-533](../PRO-43-서버-이중화/spec/APP-533/spec.md) ②)이 여기로 왔다.**
>
> APP-533 이 `AgentChatEventBuffer`(링)에 Pub/Sub 릴레이를 얹으려던 것을 뗐다. **이 프로젝트가
> 그 링을 지우기 때문**이다. APP-533 에는 **노트 토픽 팬아웃만** 남는다.
>
> 순서가 `APP-533(노트 토픽만) → PRO-44 → APP-537` 이다.
>
> ⚠️ **「한 대에서도 값이 있다」는 그대로다.** 새로고침·재시작 재생은 인스턴스 수와 무관하다.

## 왜 지금

**PRO-43 이 이 문제를 드러냈다.** 인스턴스를 늘리려고 프로세스 메모리를 전수로 훑다가, 채팅 재생이 인스턴스 하나에 묶여 있는 것을 확인했다. 그런데 파고 보니 **한 대에서도 이미 아프다.**

지금 재생은 저장소 **둘**이 나눠 든다 — 살아 있는 구독자에게 미는 링(`AgentChatEventBuffer`)과 나중에 붙은 쪽이 읽는 로그(`InMemoryAgentChatEventLog`). 둘 다 프로세스 메모리다.

| 언제 | 지금 |
|---|---|
| 서버를 재시작한다 | 🔴 도는 턴의 중간이 **통째로** 사라진다 |
| 5분 넘게 조용했다 | 🔴 로그가 버려져 그 뒤엔 못 이어받는다 |
| 인스턴스가 둘이 된다 | 🔴 절반의 브라우저가 **아무것도 못 받는다** |
| 인스턴스가 둘일 때 중지를 누른다 | 🔴 `turn_cancelled` 가 **누른 인스턴스 메모리에만** 간다 |

그리고 그 둘을 잇느라 **경계 계산**이 하나 산다(`drainThrough`). 「구독을 먼저 붙이고 그다음 재생을 읽는다」는 순서를 지켜야 하고, 겹치는 구간을 손으로 잘라내야 하며, 그것이 「겹치지도 비지도 않는다」는 증명을 주석에 달고 있다. **정교하지만, 저장소가 둘이라서 생긴 정교함이다.**

### 그리고 중지하면 답이 사라진다

답이 흐르는 중에 중지를 누르면 **그때까지 받은 토큰이 통째로 버려진다.** `finalContent` 가
`message_end` 에서만 오는데 취소는 그 전에 예외로 빠져서다. 화면에는 남아 있다가
새로고침하면 없다.

**프레임이 Valkey 에 있으면 이걸 거의 공짜로 고친다** — 굳힐 때 `XRANGE` 로 이어 붙이면 된다.

## 시나리오

답이 흐르는 중에 사용자가 탭을 닫는다. 에이전트는 계속 돈다. 몇 분 뒤 돌아와 다시 열면 — **그동안 쌓인 토큰부터 이어서** 그려지고, 이어서 실시간이 붙는다. 그 사이에 배포가 나갔든 다른 서버로 붙었든 결과가 같다.

## 흐름

```mermaid
flowchart TB
    B["🖥 브라우저"]
    B -->|"POST /messages (SSE)<br/>GET /events?after=<br/><i>엔드포인트 그대로</i>"| S

    subgraph SV["Spring — 아무 인스턴스"]
        S["AgentChat"]
    end

    S -->|"턴 시작 (HTTP)"| AI["heymoa-ai<br/>LangGraph"]
    AI -->|"SSE 프레임<br/><i>지금 그대로</i>"| S
    S ==>|"XADD"| R[("<b>Valkey Stream</b><br/>heymoa:turn:{turnId}<br/>TTL 600s")]
    R ==>|"XRANGE (after +<br/>200ms 폴링"| S
    S ==>|"SSE"| B

    S --> DB[("PostgreSQL<br/>완성된 답 · 턴 상태")]

    classDef new fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#000
    classDef keep fill:#e3f2fd,stroke:#1565c0,color:#000
    class R new
    class AI,DB,B,S keep
```

🔴 **producer 는 server 다.** ai 는 지금처럼 server 에게 SSE 로 흘리고, 릴레이가 그것을
`XADD` 한다. **ai 는 Valkey 를 모른다.**

## 무엇이 사라지나

| 지금 | 없어지는 이유 |
|---|---|
| `AgentChatEventBuffer` (링) | 저장소가 하나면 실시간도 같은 축 |
| `InMemoryAgentChatEventLog` | 위와 같다 |
| `AgentChatSeqAllocator` · `last_seq` · `startSeq` | Redis entry id 가 순서다. `updated_at` 은 턴 생성이 이미 민다 |
| **`drainThrough`** | 링과 로그가 겹칠 자리가 없다 |
| `AgentChatEventStream` | 「구독 먼저, 재생 나중」 순서가 없어진다 |
| `SETTLED_EVENTS_KEPT 2,000` · `SAFETY_VALVE 20,000` | **턴 단위면 섞이지 않는다** |
| `deleteSettledBefore` + 청소부 | TTL 이 대신한다 |

## 무엇이 생기나

| | |
|---|---|
| `AgentChatStreamWriter` | `XADD` + `EXPIRE` 파이프라인 |
| `AgentChatStreamReader` | `XRANGE` 폴링 · 커서 파싱 · `stream_resync` 판정 |
| 커서 타입 변경 | `Long` → `{turnId}-{entryId}`. **계약 한 줄** |
| 하트비트 시계 | 지금은 큐의 `poll(timeout)` 이 그 일을 한다. 링이 사라지면 옮겨야 한다 |

## 무엇이 남나

| | 왜 |
|---|---|
| `POST /messages` SSE | 바꿀 이유가 없다. ADR-0012 유효 |
| 동시 스트림 상한 32 | POST 가 스트림을 붙잡는 구조가 그대로다. **이 프로젝트가 안 푼다** |
| `stream_resync` | **이미 있다.** 발생 조건만 넓힌다 |
| 취소 감지 (`touch` 0행) | 이미 인스턴스를 건넌다. 새로 만들 게 없다 |
| 워치독 5분 · 스케줄러 | 손댈 것 없음 |
| heymoa-ai | **커밋 0** |

## 결정된 것

| | |
|---|---|
| 스트림 단위 | **턴 별** `heymoa:turn:{turnId}`. 지나간 턴은 Postgres 에 있다 |
| Stream 이냐 ZSet 이냐 | **Stream.** `XADD` 의 entry id 가 곧 커서라 발급기가 필요 없다 |
| 커서 | `{turnId}-{entryId}` 문자열 |
| 알림 | **폴링 200ms.** Pub/Sub 안 씀 — 알림 유실이 곧 영구 정지다 |
| TTL | 600초. 종료 시 삭제 안 함 |
| 상한 | `MAXLEN ~ 10000` (보장 아님, 안전밸브) |
| 부분 답 | **저장한다. 표시는 안 한다** |
| 인증 갱신 | **범위 밖** |
| `CANCELLING` 상태 | **범위 밖.** 별도 이슈 |

## 범위 밖

- **인스턴스를 늘리는 것** — [APP-537](../PRO-43-서버-이중화/spec/APP-537/spec.md) 이다
- **노트 토픽 팬아웃** — [APP-533](../PRO-43-서버-이중화/spec/APP-533/spec.md) 에 남았다
- **동시 스트림 상한 32** — POST SSE 를 그대로 두므로 안 풀린다
- **죽은 ai 워커의 실행 복구** — durable execution 이고 별건이다

## 어떻게 실패하나

| | |
|---|---|
| 🔴 Valkey 가 죽는다 | **채팅이 안 돈다.** 지금은 Valkey 없이 돌았다. 새 단일 장애점 |
| `XADD` 만 하고 `EXPIRE` 를 안 건다 | **긴 턴 도중 키가 사라진다.** `XADD` 는 TTL 을 갱신 안 한다(실측) |
| 첫 `EXPIRE` 에 `GT` 를 붙인다 | **TTL 이 안 걸린다.** `GT` 는 없는 TTL 을 무한으로 친다(실측) |
| 블로킹 `XREAD` 를 쓴다 | SSE 연결마다 Redis 커넥션을 문다 |
| Pub/Sub 으로 깨운다 | 알림 하나가 유실되면 **마지막 프레임 뒤에 「다음」이 없어 영영 멈춘다** |
| 커서를 `split("-")` 로 자른다 | entry id 안에 `-` 가 있다 |

## 다 됐다고 판단하는 기준

- 답이 흐르는 중에 **새로고침**하면 지나간 토큰부터 이어진다 (**한 대에서도**)
- 답이 흐르는 중에 **서버를 재시작**해도 다시 붙으면 이어진다
- 🔴 **2대에서**: A 에서 턴을 시작하고 B 에 붙어도 답이 흐른다
- 🔴 **2대에서**: A 에서 도는 턴을 B 에 눌러 중지하면 멎는다
- **중지한 답이 새로고침 후에도 남아 있다**
- heymoa-ai 커밋 **0**. web 은 커서 타입만

## 안 잰 것

- 턴 하나가 내는 프레임 수 (`eventCount`) — `MAXLEN 10000` 의 근거
- `XADD` p99 — 릴레이 루프에 붙는 비용
- 끊긴 브라우저가 돌아오기까지의 시간 — TTL 600초의 근거

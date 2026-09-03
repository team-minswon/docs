# PRO-44 AgentChat 기능 Redis Streams 로 개선

> **무엇을 바꾸는가**: 답이 흐르는 중에 새로고침하거나 탭을 닫았다 오거나 다른 서버에 붙으면 그 답의 **중간이 빈다** → 어디에 붙어도 지나간 프레임부터 이어받고, 탭을 닫아도 답이 남는다

- 닿는 곳: `heymoa-ai` · `heymoa-server` · `heymoa-web` 셋 다. 저장소마다 이슈 하나
- 계약 변경: 있음. 공개 REST 셋(`POST /messages` · `POST …/resolve` 가 `202`, `GET …/turns/{turnId}/events` 신설), SSE 프레임의 `id:`, server↔ai 경계(SSE → Valkey Stream). 정본은 [계약](docs/계약.md)과 `contracts/specs/`
- 관련 ADR: [0012 agent-chat-sse-relay](../../adr/0012-agent-chat-sse-relay.md) 의 「POST 응답이 곧 SSE」·「server 가 ai 의 SSE 를 통과시킨다」와 어긋난다. ADR 갱신은 이 프로젝트 범위 밖이다
- 관계: [PRO-43 서버 이중화](../PRO-43-서버-이중화/prd.md) 의 [APP-537](../PRO-43-서버-이중화/spec/APP-537/spec.md)(server 2대) **선행**이다. ai 를 Fargate 로 옮기는 일은 PRO-43 이 한다

> ✅ **2026-09-03 운영 배포 완료.** ai(`heymoa-ai:4`) → server(`heymoa-server:5`) → web 순으로 나갔고 새로고침·중지·승인을
> 실사용으로 확인했다. 후속으로 남은 것 하나 — 답이 끝날 때 web 이 그 턴을 지웠다 다시 그려 한 번 번쩍인다. 원인과 수정 계획은
> [docs/후속/2026-09-03-답-끝-번쩍임](docs/후속/2026-09-03-답-끝-번쩍임.md).

> 🔴 **2026-09-03 재계획.** 앞 판(설계·spec·계약-변경)은 세부까지 정해 놓고도 근거 없는 값이 많아 통째로 버렸고,
> 방향도 하나 바뀌었다. **producer 가 server 가 아니라 ai 다.** 앞 판은 server 가 ai 의 SSE 를 받아 `XADD` 하는
> 그림이었는데, 그러면 server 인스턴스가 배포로 죽을 때 ai 로 가는 연결이 끊겨 턴이 통째로 죽는 자리가 그대로
> 남는다. 이번 판은 ai 가 직접 Valkey 에 쓰고 server 는 읽기만 한다.

## 왜 지금

PRO-43 이 인스턴스를 늘리려고 프로세스 메모리를 훑다가 드러냈다. 채팅 프레임이 **JVM 메모리에만** 있다.
살아 있는 구독자에게 미는 링(`AgentChatEventBuffer`)과 나중에 붙은 쪽이 읽는 로그(`InMemoryAgentChatEventLog`),
둘 다 프로세스 안이다. 그리고 ai 로 가는 SSE 를 server 의 릴레이 스레드가 붙들고 있어서 **턴의 수명이 그
스레드의 수명**이다.

| 언제 | 지금 |
|---|---|
| 서버를 재시작한다 | 도는 턴의 중간이 **통째로** 사라진다. ai 로 가는 연결도 끊겨 턴 자체가 죽는다 |
| 5분 넘게 조용했다 | 로그가 버려져 그 뒤엔 못 이어받는다 |
| server 인스턴스가 둘이 된다 | 절반의 브라우저가 **아무것도 못 받는다** |
| 인스턴스가 둘일 때 중지를 누른다 | `turn_cancelled` 가 **누른 인스턴스 메모리에만** 간다 |
| 답이 흐르는 중에 중지한다 | **그때까지 받은 토큰이 버려진다.** 화면에 남았다가 새로고침하면 없다 |
| ai 인스턴스가 둘이 된다 | 승인 대기 중 넓혀 본 회의록(`_turn_refs`)이 프로세스 캐시라 다른 인스턴스에서 재개하면 잃는다 |

**전부 「프레임이 프로세스 안에 있다」는 한 원인이다.** 승인 대기만은 이미 밖에 있다. server 가
`WAITING_APPROVAL` 로 닫고 아무것도 안 들며, ai 는 LangGraph 체크포인트를 Postgres 에 두고 같은 `turnId` 로
재개한다. 이 성질은 지킨다.

## 시나리오

답이 흐르는 중에 사용자가 탭을 닫는다. 에이전트는 계속 돈다. 몇 분 뒤 돌아와 다시 열면 **그동안 쌓인
프레임부터 이어서** 그려지고, 이어서 실시간이 붙는다. 그 사이에 server 배포가 나갔든 다른 server 에 붙었든
결과가 같다. 안 돌아와도 답은 DB 에 남는다. 중지를 누르면 그때까지의 답이 남는다.

## 흐름

### 구조

```mermaid
flowchart LR
    B["🖥 브라우저<br/>heymoa-web"]
    subgraph SV["heymoa-server (Spring, 아무 인스턴스)"]
        C["명령 컨트롤러<br/>POST messages · resolve · cancel"]
        R["전달용 리더<br/>GET …/turns/{turnId}/events<br/>XRANGE 200ms 폴링 → SSE"]
        ST["정산 settle()<br/>XRANGE 한 번 → 행 + 조건부 UPDATE"]
        W["워치독 1초<br/>XREVRANGE COUNT 1"]
    end
    subgraph AI["heymoa-ai (FastAPI + LangGraph, 아무 인스턴스)"]
        H["핸들러 → 202"]
        T["백그라운드 태스크<br/>그래프 실행 · 프레임마다 취소 키 확인"]
    end
    V[("Valkey<br/>heymoa:turn:{turnId} (Stream, TTL 600s)<br/>heymoa:turn:{turnId}:cancel")]
    DB[("Postgres heymoa<br/>agent_chat_turns · agent_chat_messages")]
    ADB[("Postgres heymoa_ai<br/>LangGraph checkpoint")]
    LLM["OpenRouter / OpenAI"]
    EXT["Linear · GitHub"]

    B -->|"HTTP 명령 → 202 {turnId} / 204"| C
    B <-->|"SSE"| R
    C -->|"HTTP 202"| H
    H --> T
    T ==>|"XADD + EXPIRE"| V
    V ==>|"XRANGE"| R
    V ==>|"XRANGE"| ST
    V ==>|"XREVRANGE"| W
    C -->|"SET cancel · XADD turn_cancelled"| V
    T -.->|"GET cancel"| V
    R --> ST
    W --> ST
    C --> ST
    ST --> DB
    C --> DB
    T --> ADB
    T --> LLM
    T --> EXT

    classDef new fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px,color:#000
    classDef keep fill:#e3f2fd,stroke:#1565c0,color:#000
    class V,R,ST,W,T new
    class B,C,H,DB,ADB,LLM,EXT keep
```

초록이 이 프로젝트가 만드는 자리다. ai → server 로 가는 HTTP 는 없다.

### 시퀀스 — 탭을 닫았다 다른 server 로 돌아온다

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant SA as server A
    participant SB as server B
    participant V as Valkey
    participant AI as ai
    participant DB as Postgres heymoa

    B->>SA: POST /messages
    SA->>DB: 턴 IN_PROGRESS + USER 행
    SA->>AI: POST /internal/…/messages
    AI-->>SA: 202
    SA-->>B: 202 {turnId}
    B->>SA: GET …/turns/{turnId}/events
    loop 태스크
        AI->>V: XADD token … + EXPIRE
        SA->>V: XRANGE (200ms)
        SA-->>B: SSE id:{entryId}
    end
    Note over B: 탭을 닫는다. SA 리더는 조용히 나간다. ai 는 계속 쓴다
    AI->>V: XADD message_end
    SB->>V: 워치독 1초: XREVRANGE → message_end
    SB->>DB: 정산: 행 + COMPLETED (조건부 UPDATE)
    Note over B: 3분 뒤 돌아온다. ALB 가 B 로 보낸다
    B->>SB: GET /messages
    SB-->>B: activeTurn 없음. 답이 messages 에 있다
```

새로고침이면 마지막 `id:` 를 `after` 로 같은 URL 에 다시 붙고, 그 뒤 프레임부터 받는다.

| 자리 | 하는 일 |
|---|---|
| **ai** | 턴 시작 요청에 `202` 로 답하고 백그라운드 태스크가 그래프를 돌리며 프레임을 `XADD`. 프레임마다 취소 키를 봐서 다음 경계에서 멈춤. SIGTERM 이면 도는 턴을 마치고 내려감. **server 를 부르지 않는다** |
| **server 전달용** | 브라우저가 SSE 를 열면 커서 뒤부터 `XRANGE` 반복. 종료 프레임을 보면 정산을 먼저 부르고 보낸 뒤 닫음. 브라우저가 없으면 안 읽음 |
| **server 정산** | 함수 하나. 스트림을 처음부터 읽어 thinking·tool·assistant 행을 만들고 조건부 UPDATE 로 턴을 굳힘. 부르는 곳 셋: 전달용 리더 · 중지 핸들러 · 워치독 |
| **server 워치독** | 1초마다 `IN_PROGRESS` 턴의 스트림 꼬리를 봄. 종료 프레임이면 정산, 5분 침묵이면 실패로 정산 |
| **web** | `202 {turnId}` 를 받고 `GET …/turns/{turnId}/events?after=` 로 붙음. 첫 연결과 재접속이 같은 길 |

어떻게 그렇게 되는지는 [아키텍처](docs/아키텍처.md), 무엇이 오가는지는 [계약](docs/계약.md).

## 하는 것

| | 저장소 | 이슈 |
|---|---|---|
| 프레임 producer 를 ai 로. `202` + 백그라운드 태스크 · `XADD` · 취소 키 폴링 · 드레인 · 프로세스 캐시 둘 제거 | heymoa-ai | APP-550 |
| 인메모리 링·로그·번호 발급기 삭제. 전달용 리더 · 정산 · 워치독 · 중지 키 · 새 엔드포인트 | heymoa-server | APP-541 |
| `202` 흐름 · 턴 스코프 GET · 문자열 커서 · `turn_started`/`stream_resync` 제거 | heymoa-web | APP-551 |
| contracts 미러 셋 갱신 | docs | 구현 후 |

## 안 하는 것

- **server 인스턴스를 늘리는 것** — [APP-537](../PRO-43-서버-이중화/spec/APP-537/spec.md). 이 프로젝트는 그 선행이다
- **ai 를 Fargate 로 옮기는 것과 종료 드레인의 배포 설정** — PRO-43. 이 프로젝트는 ai 코드의 드레인만 만든다
- **ai 인스턴스가 턴 도중 죽었을 때 다른 인스턴스가 이어 돌리는 것** — 드레인이 못 받는 턴(Fargate `stopTimeout` 상한 120초를 넘는 턴)은 워치독이 실패로 굳히고 부분 답을 남긴다. 이어 돌리기는 별 프로젝트
- **노트 토픽 팬아웃** — [APP-533](../PRO-43-서버-이중화/spec/APP-533/spec.md). 채팅 팬아웃만 여기로 왔다. 순서는 `APP-533(노트 토픽만) → PRO-44 → APP-537`
- **`EventSource` 전환과 인증 갱신** — web 은 `fetch` 로 남는다. server 는 `Last-Event-ID` 헤더를 `after` 와 같은 값으로 받아만 둔다
- **pub/sub 으로 취소를 즉시 전파하는 것** — 플래그 폴링이 본체다. pub/sub 을 얹어도 유실 대비로 플래그가 밑에 있어야 하므로 플래그가 먼저다
- **`CANCELLING` 중간 상태 · 「중지됨」 표시** — 중지한 답은 문장이 끊긴 채로 남는다. ChatGPT·Claude 가 같은 선택이다
- **승인 대기 만료** — 앞 판의 결정 그대로 만료를 두지 않는다. 실행 시점 재검증이 신선도를 지키고, 출구는 카드의 중지다

## 확정된 것과 값

| | 정한 것 | 근거 |
|---|---|---|
| 스트림 단위 | **턴별** `heymoa:turn:{turnId}`. 승인으로 멈췄다 재개돼도 같은 키 | DB 턴이 승인을 건너 같은 `turnId` 다. 지나간 턴은 Postgres 에 있다 |
| 커서 | Stream entry id 그대로. 브라우저에게 불투명한 문자열 | 발급기가 없다. 승인 경계를 넘는다 |
| 프레임 producer | **ai**. server 는 `turn_cancelled` · `turn_failed` 둘만 쓴다 | 「만드는 쪽이 저장·발행」이 업계 표준. server 릴레이 스레드가 없어진다 |
| 저장(정산) | 끝날 때 한 번, 스트림에서. 종료 프레임을 먼저 본 쪽이 부른다 | 항상 도는 소비자 없이 워치독 주기만 당기면 된다 |
| 취소 전파 | Valkey 키 플래그, ai 가 프레임마다 봄 | pub/sub 은 유실 시 플래그가 필요하다. 협조적 취소는 다 같다 |
| 첫 요청 전송 | `POST` 는 `202 {turnId}`, 프레임은 `GET …/turns/{turnId}/events` | 흘리는 코드가 하나가 된다. POST 가 SSE 를 안 붙든다 |
| 스트림 TTL | 마지막 쓰기 후 600초. 쓸 때마다 `EXPIRE` | 워치독 침묵 판정 5분(기존 상수) + 돌아온 브라우저가 읽을 5분 |
| `MAXLEN ~` | 20,000 | 기존 `SAFETY_VALVE_EVENTS` 그대로 |
| 전달 폴링 | 200ms, `COUNT 200` | 토큰 스트림에서 안 보이는 지연. SSE 하나당 초당 5회 |
| 워치독 주기 | 1초 | 브라우저 없을 때 정산 지연의 상한 |
| 침묵 판정 | 5분. 마지막 entry id 의 시각 기준 | 기존 `STALE_WINDOW` 그대로. `touch` 는 없어진다 |
| SSE 하트비트 · 절대 상한 | 10초 · 30분 | 기존 그대로 |
| ai 취소 키 TTL | 스트림과 같은 600초 | 같이 사라지면 된다 |
| ai 종료 | SIGTERM 에 새 요청 거절, 도는 태스크는 기다림 | Fargate `stopTimeout` 상한 120초가 실제 한계. 넘는 턴은 워치독 몫 |

### 뒤집혀 뺀 것 — 다시 꺼내지 않는다

| 뺀 것 | 왜 |
|---|---|
| server 가 producer | server 릴레이가 ai 연결을 붙드는 구조가 그대로 남아 배포에 턴이 죽는다 |
| consumer group 으로 프레임마다 DB 저장 | 스트림에 전부 있으니 프레임마다 쓸 이유가 없다. 컨트롤 스트림·클레임까지 딸려 온다 |
| ai → server HTTP 완료 콜백 | ai 가 server 를 몰라도 워치독이 1초 안에 본다 |
| `EventSource` 전환 | 헤더를 못 실어 인증 흐름이 바뀐다. 별건 |
| Pub/Sub 으로 깨우기·취소 | 마지막 알림 하나가 유실되면 「다음」이 없어 영영 멈춘다 |
| 대화 스코프 `GET /events?after=` 유지 | 커서의 턴 판정과 `stream_resync` 를 계속 들고 가야 한다 |

## 확인된 사실

| | 값 | 어떻게 |
|---|---|---|
| Valkey | 9.1.2 (`redis_version` 7.2.4) | `INFO` |
| `maxmemory-policy` | `noeviction` | 파라미터 그룹 `heymoa-valkey9`, source `user` |
| `XADD` 가 TTL 을 갱신하나 | **안 한다** | 실측 |
| `EXPIRE … GT` 가 첫 TTL 을 거나 | **못 건다** — 없는 TTL 을 무한으로 친다 | 실측. 그래서 `GT` 없이 매번 덮어쓴다 |
| 복제 | 비동기. 장애 조치 때 최근 `XADD` 를 잃고 entry id 를 다시 낼 수 있다 | ElastiCache 문서. 정본은 Postgres 라 감수 |
| server ↔ ai 의 Postgres | 같은 RDS, **다른 논리 DB**(`heymoa` · `heymoa_ai`). cross-database 조회 없음 | 코드·설정 |
| ai 의 실행 상태 | LangGraph `AsyncPostgresSaver`, `thread_id = chatId`. 대화 잠금은 advisory lock | 코드 |
| ai 의 취소 통로 | **없다.** server 가 연결을 끊는 것뿐 | 코드 |
| Fargate `stopTimeout` 상한 | 120초 | ECS 문서 |

**Valkey 가 새 단일 장애점이 된다.** 지금은 채팅이 Valkey 없이 돈다. 뒤에는 못 돈다. 노트 토픽 Pub/Sub 이 같은
의존을 이미 만들었으므로 새 종류의 위험은 아니지만 범위가 넓어진다. Valkey 가 죽어도 **앱은 떠 있어야** 한다.

## 배포

세 저장소가 서로 호환이 안 된다. **한 창에** `ai → server → web` 순으로 나간다. 그 몇 분 동안 에이전트
채팅만 멈춘다(도는 턴은 워치독이 실패로 굳힌다). ai 가 Valkey 에 붙으려면 배포 쪽에서 셋이 필요하다.
Valkey 주소·인증(`heymoa/valkey/auth`)·TLS 설정, ai 태스크의 보안그룹에 Valkey 인바운드, `stopTimeout`.
그것은 PRO-43 의 ai 배포 이슈가 받는다.

브랜치는 저장소마다 `pro-44`. 이슈 브랜치를 `pro-44` 로 squash merge 하고, 셋이 모이면 `pro-44` 를 `dev` 로.

## 다 됐다고 판단하는 기준

| 기준 | 어떻게 확인하나 |
|---|---|
| 답이 흐르는 중 **새로고침**하면 지나간 프레임부터 이어진다 (한 대에서도) | 수동. web 테스트는 `after` 재접속이 그 뒤만 받는 것 |
| 답이 흐르는 중 **server 를 재시작**해도 다시 붙으면 이어진다 | 로컬에서 server 만 재시작. ai 는 계속 돈다 |
| **탭을 닫아도** 답이 DB 에 남는다 | 질문 직후 탭 종료 → `agent_chat_messages` 에 ASSISTANT 행. server 테스트는 브라우저 없이 워치독 정산 |
| **두 server**: A 에서 시작한 턴을 B 에서 받는다 | 로컬 server 둘 + 같은 Valkey·Postgres |
| **두 server**: B 에서 중지하면 멎고 **부분 답이 남는다** | 같은 구성. ai 테스트는 키를 세우면 다음 경계에서 멈추는 것 |
| 승인 대기 중 **다른 server** 에서 재개된다 | 같은 구성 |
| 승인 대기 중 넓혀 본 회의록이 **다른 ai** 에서 재개해도 `message_end.refs` 에 남는다 | ai 테스트: 새 runner 인스턴스로 재개 |
| 정산이 **두 번 안 된다** | server 테스트: 리더와 워치독이 동시에 불러도 행 하나 |
| `message_end` 를 받은 직후 `GET /messages` 에 답이 있다 | server 테스트: 리더가 보내기 전에 정산 |
| ai 가 SIGTERM 뒤 도는 턴을 **마치고** 내려간다 | ai 테스트: 종료 중에도 `message_end` 까지 `XADD` |
| Valkey 를 끊어도 server 가 안 죽는다 | 수동. 헬스는 살고 채팅만 실패 |
| heymoa-ai 가 server 를 부르는 코드가 **0** | grep |

## 안 잰 것

- 턴 하나가 내는 프레임 수. `MAXLEN 20,000` 의 여유
- 끊긴 브라우저가 돌아오기까지의 시간. TTL 600초의 여유
- `XRANGE` 폴링이 Valkey 에 주는 부하. 동시 SSE 수 × 5회/초

## 이슈

- APP-541 (server)
- APP-550 (ai)
- APP-551 (web)

---

## 문서

| 파일 | 무엇 |
|---|---|
| [아키텍처](docs/아키텍처.md) | 구조 · 시퀀스 · 정산 알고리즘 · 실패 모드 |
| [계약](docs/계약.md) | 스트림 키·엔트리, 공개 REST·SSE, 내부 REST 의 전후 diff |
| [spec/APP-541](spec/APP-541/spec.md) · [spec/APP-550](spec/APP-550/spec.md) · [spec/APP-551](spec/APP-551/spec.md) | 저장소별 구현 spec. 이것만 보고 구현한다 |
| [조사](docs/조사/2026-09-03-업계-사례.md) | 재개 가능한 에이전트 채팅 스트림, 남들은 어떻게 하나 |

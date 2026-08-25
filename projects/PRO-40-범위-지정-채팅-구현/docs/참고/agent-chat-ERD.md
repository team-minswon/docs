# 참고 — agent chat은 보통 어떤 ERD를 갖나

> 조사일: 2026-08-23
>
> **참고자료입니다.** 우리 스키마는 [04-저장](../04-저장/README.md), 설계 판단은 [문서 넷](../README.md#어떻게-갈랐나)에 있습니다.
>
> 서드파티 스키마를 그대로 옮긴 것이 아니라 **공개된 API 모양에서 읽히는 구조**를 그린 것입니다.
> 컬럼 이름은 설명을 위한 것이고 실제 제품의 것이 아닙니다.

**다섯 층이 쌓입니다.** 아래로 갈수록 에이전트다워지고 테이블이 늡니다.
그리고 옆에 **선택적으로 넷**이 붙습니다.

```mermaid
flowchart TB
    subgraph CORE["핵심 다섯 층"]
        direction TB
        A["① 최소형<br/>conversation + message"] --> B["② 트리형<br/>message.parent_id"]
        B --> C["③ parts 분해형<br/>message → part"]
        C --> D["④ 실행 계층<br/>run · step"]
        D --> E["⑤ 도구 · 승인 · 감사"]
    end

    subgraph SIDE["옆에 붙는 것"]
        direction TB
        F["㉮ 사용량 · 비용"]
        G["㉯ 첨부 · 근거"]
        H["㉰ 요약 · 메모리"]
        I["㉱ 피드백 · 공유"]
    end

    A -.- A1["단순 챗봇"]
    B -.- B1["재생성 · 편집이 있을 때"]
    C -.- C1["한 답변에 도구가 끼어들 때"]
    D -.- D1["브라우저를 닫아도 살아야 할 때"]
    E -.- E1["외부 부수 효과가 있을 때"]
```

---

# 핵심 다섯 층

## ① 최소형

거의 모든 것이 여기서 시작합니다.

```mermaid
erDiagram
    users ||--o{ conversations : ""
    conversations ||--o{ messages : ""

    conversations {
        uuid id PK
        uuid user_id FK
        text title
        timestamptz created_at
    }
    messages {
        uuid id PK
        uuid conversation_id FK
        text role "user | assistant | system"
        text content
        timestamptz created_at
    }
```

| 되는 것                          | 안 되는 것                            |
| -------------------------------- | ------------------------------------- |
| 대화 목록 · 히스토리 · 이어 묻기 | 분기 · 도구 · 스트림 재개 · 부분 저장 |

## ② 트리형 — 재생성과 편집이 생기면

「Regenerate」와 「Edit」를 지원하는 순간 **메시지가 선형이 아니라 트리**가 됩니다.
같은 질문에서 답이 여러 개 갈라지고, 사용자가 그중 하나를 고릅니다.

```mermaid
erDiagram
    conversations ||--o{ messages : ""
    messages ||--o{ messages : "parent_id"

    conversations {
        uuid id PK
        uuid current_leaf_id FK "지금 보고 있는 경로의 끝"
    }
    messages {
        uuid id PK
        uuid conversation_id FK
        uuid parent_id FK "null 이면 루트"
        text role
        text content
        text model "재생성마다 다를 수 있다"
    }
```

**대가가 큽니다.** 「현재 대화」가 트리의 **한 경로**가 되므로

- 활성 잎을 따로 들어야 하고 (`current_leaf_id`)
- 컨텍스트를 만들 때 **루트까지 거슬러 올라가야** 하고
- 「마지막 메시지」가 `ORDER BY created_at`이 아니게 됩니다

> 재생성·편집을 안 할 거면 이 층은 **순수한 비용**입니다. 건너뛰는 제품도 많습니다.

## ③ parts 분해형 — 답 하나가 여러 조각일 때

에이전트의 한 답변 안에는 **텍스트 · 도구 호출 · 도구 결과 · 추론**이 섞이고 **순서를 갖습니다.**
Anthropic의 콘텐츠 블록, Vercel AI SDK v5의 `UIMessage.parts`가 이 모양입니다.

```mermaid
erDiagram
    messages ||--o{ message_parts : ""

    messages {
        uuid id PK
        uuid conversation_id FK
        text role
    }
    message_parts {
        uuid id PK
        uuid message_id FK
        int ordinal "순서가 곧 시간"
        text type "text | reasoning | tool-call | tool-result | file"
        jsonb payload
    }
```

**이걸 안 두면 잃는 것이 구체적입니다.**

```
"검색해 볼게요"  →  [transcripts.search]  →  "세 곳에서 나왔고"  →  [linear.create]  →  "만들었습니다"
                          ↑ 이 자리가 평평한 content 로는 복원되지 않는다
```

새로고침하면 **도구가 어디에 끼어들었는지**가 사라지고 텍스트만 이어 붙습니다.

## ④ 실행 계층 — 「턴을 리소스로」

**메시지와 실행을 분리**하는 층입니다. OpenAI Assistants API가 `thread → run → run_step`,
LangGraph가 `thread → run`(+ 체크포인트)로 이 모양을 공개하고 있습니다.

```mermaid
erDiagram
    threads ||--o{ runs : ""
    threads ||--o{ messages : ""
    runs ||--o{ run_steps : ""
    runs ||--o{ messages : "이 실행이 만든 것"

    threads {
        uuid id PK
        text title
    }
    runs {
        uuid id PK
        uuid thread_id FK
        text status "queued | in_progress | requires_action<br/>completed | failed | cancelled | expired"
        text last_error
        timestamptz expires_at
    }
    run_steps {
        uuid id PK
        uuid run_id FK
        text type "message_creation | tool_calls"
        jsonb step_details
    }
    messages {
        uuid id PK
        uuid thread_id FK
        uuid run_id FK "null 이면 사용자 메시지"
        text role
    }
```

**이 층이 있어야 되는 것들.**

|                        | 왜 실행이 리소스여야 하나                         |
| ---------------------- | ------------------------------------------------- |
| 브라우저를 닫아도 산다 | 연결이 아니라 **행**이 실행을 대표한다            |
| 좀비 청소              | `status`가 없으면 「죽었다」를 표현할 방법이 없다 |
| 재시도 · 취소          | 무엇을 취소하는지 **가리킬 대상**이 필요하다      |
| 승인 대기              | `requires_action`이 **상태로** 존재한다           |
| 스트림 재개            | 어느 실행의 이벤트인지                            |

> **`requires_action` 상태에서 연결이 없다는 것**이 요점입니다. 사람이 결정하는 동안
> 아무것도 안 붙들고, 결정이 오면 **새 POST**(`submitToolOutputs`)가 다시 엽니다.

## ⑤ 도구 · 승인 · 감사

외부에 **부수 효과**가 나가는 순간 필요해집니다.

```mermaid
erDiagram
    runs ||--o{ tool_calls : ""
    tool_calls |o--o| approvals : ""
    tool_calls ||--o| tool_executions : "멱등"

    tool_calls {
        text id PK "모델이 준 id 를 그대로 쓴다"
        uuid run_id FK
        text name
        jsonb args
        text args_hash
        text risk "read_only | reversible | destructive"
    }
    approvals {
        uuid id PK
        text tool_call_id FK
        uuid requested_by FK
        text status "pending | approved | rejected | expired"
        timestamptz expires_at
    }
    tool_executions {
        text tool_call_id PK "두 번째 삽입이 실패한다"
        jsonb result
        timestamptz executed_at
    }
```

**`tool_call_id`가 PK인 것이 핵심**입니다. 중복 실행 경로가 셋이라 멱등이 없으면
이슈가 두 번 만들어집니다.

```mermaid
flowchart LR
    A["모델 재시도"] --> X["같은 도구가 두 번"]
    B["interrupt 노드 재진입<br/>노드가 위에서부터 다시 돈다"] --> X
    C["승인 POST 재전송"] --> X
    X -.->|"막는 것"| K["tool_call_id PK"]
```

`args_hash`는 **화면에서 본 인자 = 실행될 인자**를 보장합니다.
없으면 승인이 무엇을 승인한 것인지 말할 수 없습니다.

**위험도 3단**이 실용적 균형점으로 자주 쓰입니다 — 조회는 승인 없음, 되돌릴 수 있는 것은
감사만, **파괴적인 것만 승인**.

---

# 옆에 붙는 것 넷

핵심 층과 독립입니다. **하나씩 나중에 붙여도 앞의 다섯이 안 흔들립니다.**

```mermaid
erDiagram
    messages ||--o| message_usage : "㉮"
    messages ||--o{ message_citations : "㉯"
    messages ||--o{ attachments : "㉯"
    conversations ||--o{ conversation_summaries : "㉰"
    messages ||--o{ feedback : "㉱"

    message_usage {
        uuid message_id PK
        text model
        int input_tokens
        int output_tokens
        int cached_tokens
        numeric cost
    }
    message_citations {
        uuid id PK
        uuid message_id FK
        text source_kind "note | doc | url"
        text source_id
        text quote
        int char_start
    }
    attachments {
        uuid id PK
        uuid message_id FK
        text kind "image | pdf | audio"
        text storage_key
    }
    conversation_summaries {
        uuid id PK
        uuid conversation_id FK
        int up_to_seq "여기까지를 요약했다"
        text summary
    }
    feedback {
        uuid id PK
        uuid message_id FK
        int rating "-1 | 1"
        text reason
    }
```

|                    | 없으면 나중에 아픈 것                                                 |
| ------------------ | --------------------------------------------------------------------- |
| **㉮ 사용량·비용** | 「어느 대화가 비싼가」를 **소급해서 못 안다.** 토큰은 지나가면 끝이다 |
| **㉯ 첨부·근거**   | 인용을 나중에 붙일 때 **과거 답변에는 근거가 없다**                   |
| **㉰ 요약·메모리** | 긴 대화의 컨텍스트를 자를 때 **무엇을 잘랐는지** 모른다               |
| **㉱ 피드백**      | 품질 변화를 **잴 방법이 없다**                                        |

**㉮의 DB 집계가 특히 소급이 안 됩니다.** 나머지 셋은 나중에 붙여도 앞으로의 데이터는 쌓이는데,
비용은 **그 순간 안 적으면 영영 모릅니다.**

---

# 스트리밍 재개는 테이블로 안 푼다

자주 오해되는 자리입니다.

```mermaid
flowchart LR
    D["토큰 델타"] --> Q{"어디에?"}
    Q -->|"❌ DB 행 하나씩"| BAD["쓰기 증폭<br/>답 하나에 수백 행"]
    Q -->|"○ 메모리 · Redis Streams"| BUF[("버퍼 + TTL")]
    Q -->|"○ 누적 텍스트만 주기적으로"| PT[("run.partial_text")]

    classDef store fill:#f1f5f9,stroke:#94a3b8,color:#334155
    class BUF,PT store
```

**어디서도 델타를 영구 저장하지 않습니다.** 공개된 구현들이 쓰는 방식이 대체로 이렇습니다 —
시퀀스 번호 + 커서로 짧게 보관(수 분 단위), 버퍼는 메모리나 Redis, 영속되는 것은
**완성된 메시지**와 **주기적으로 flush한 누적 텍스트**뿐입니다.

복구가 세 계단인 것도 여기서 나옵니다.

```
버퍼에 남아 있나?      → 델타를 그대로 재생        (매끄럽다)
누적 텍스트가 있나?    → 스냅숏 하나로 덮고 이어감  (조금 튄다)
둘 다 없나?            → 히스토리부터 다시          (다시 그린다)
```

---

# 층별로 「안 두면 나중에 아픈 것」

| 층          | 나중에 붙이는 비용                                                                       |
| ----------- | ---------------------------------------------------------------------------------------- |
| ① 최소형    | —                                                                                        |
| ② 트리형    | **크다.** 기존 메시지에 `parent_id`를 채우는 마이그레이션 + 조회 전면 수정               |
| ③ parts     | **중간.** 과거 답변은 텍스트 한 덩어리로 남는다 (소급 불가)                              |
| ④ 실행 계층 | **크다.** 계약이 바뀐다 — `turnId`·`seq`·terminal 이벤트·멱등키가 한꺼번에               |
| ⑤ 도구·승인 | 중간. 다만 **`tool_call_id` 멱등만은 처음부터** — 없으면 그 사이 중복 실행이 실제로 난다 |
| ㉮ 사용량   | 로그로는 이미 잰다. **DB 집계는 소급 불가** — 아래 정정 절                                |
| ㉯ 근거     | 앞으로만 쌓인다                                                                          |
| ㉰ 요약     | 언제든                                                                                   |
| ㉱ 피드백   | 언제든                                                                                   |

**「처음부터 넣어야 싼 것」이 셋**입니다 — ④의 `seq`·`turnId`·terminal 이벤트,
⑤의 `tool_call_id` 멱등, ㉮의 사용량. 나머지는 미뤄도 비용이 선형입니다.

---

# 우리는 어디쯤인가

| 층             | 지금                                          | PRO-40 뒤                                             |
| -------------- | --------------------------------------------- | ----------------------------------------------------- |
| ① 최소형       | ✅ `agent_chats` + `agent_chat_messages`      | 유지                                                  |
| ② 트리형       | ❌ **안 한다**                                | 안 한다                                               |
| ③ parts 분해   | 🔶 **화면에서만**(`blocks[]`). 저장은 평평    | 그대로                                                |
| ④ 실행 계층    | ❌ 턴이 곧 HTTP 요청                          | ✅ **했다** — `agent_chat_turns` + 상태 머신 + 워치독 |
| ⑤ 도구·승인    | 🔶 승인 테이블만                              | 🔶 **그대로.** 도구 실행 주체를 안 옮겼다             |
| ㉮ 사용량·비용 | 🔶 **로그·Langfuse 로는 잰다.** DB 행이 없을 뿐 | 그대로 — [아래](#사용량은-db-에만-없다) |
| ㉯ 근거        | 🔶 `refs` JSONB — 「본 것」이지 인용이 아니다 | 그대로                                                |
| ㉰ 요약·메모리 | ❌ `max_chars`로 자를 뿐                      | 안 한다                                               |
| ㉱ 피드백      | ❌ 없다                                       | 안 한다                                               |
| 스트림 버퍼    | ❌ 없다                                       | ✅ **했다** — 메모리 버퍼 + 누적본                    |

**②를 건너뛰는 것이 눈에 띕니다.** 대부분의 챗 제품이 재생성·편집 때문에 트리로 가는데
우리는 안 갑니다 — **스코프를 턴마다 바꾸는 것**이 「다시 물어보기」의 자리를 대신합니다.

**③이 반쪽인 것도 의도입니다.** 화면은 타임라인인데 저장은 평평해서, 히스토리를 그릴 때
되접습니다. **도구 기록이 답변 본문 사이 어디에 있었는지는 잃고**, 연속된 TOOL 행을
한 묶음으로 접는 것으로 근사합니다.

<a id="사용량은-db-에만-없다"></a>

## ㉮는 「없는 게 아니라 DB 에 없다」

> **이 절은 정정입니다.** 위 다섯 층 표는 **업계 일반론**이라 그대로지만,
> 「우리는 어디쯤인가」에서 ㉮ 를 ❌ 로 적었던 것은 **틀렸습니다.**

`heymoa-ai` 가 실행마다 토큰을 셉니다 —
`observability/metrics.py` 가 `prefill_tokens` · `cache_read_tokens` ·
`cache_write_tokens` · `reasoning_tokens` · `output_tokens` 를 로그 한 줄로 내고,
`cache_hit_ratio` 를 Langfuse 점수로 남깁니다. 로그는 OTLP 로 Grafana 로 갑니다.

**없는 것은 둘뿐입니다** — **대화·턴별 소급 집계용 DB 행**과 **원화 환산.**

그래서 이 층의 실제 판단은 「토큰을 재나」가 아닙니다. **「잰 것을 무엇으로 묶어 보나」**이고,
그건 아래와 같은 문제입니다.

> **묶는 열쇠는 턴입니다** — `runner.py` 가
> `measure(CHAT, turn.turn_id or turn.chat_id, …, session=turn.chat_id)` 로 잽니다.
> trace 가 턴, session 이 대화라 실무 표준과 같은 모양입니다. 대화로 재면 한 대화의 실행
> 수십 개가 한 값으로 뭉칩니다. server 없이 부르는 eval 경로는 `turn_id` 가 비어서 대화로
> 떨어집니다.
>
> server 지표는 저카디널리티 태그(`scope`·`outcome`)뿐이고 `turnId` 는 MDC 로그에만 있습니다.
> **지표에서 턴을 짚을 수는 없고, 그건 정상입니다** — 카디널리티가 터집니다. 로그와 trace 로
> 잇습니다.

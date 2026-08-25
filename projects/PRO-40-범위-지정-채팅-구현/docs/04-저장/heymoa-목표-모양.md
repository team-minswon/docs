# `heymoa` — 목표 모양

> [04-저장](README.md) 의 일부입니다. **구현한 것이 아닙니다** — `agent-run` 을 전부
> 받았다고 가정한 모양입니다. 지금 실제 모양은 [heymoa-바뀐-것](heymoa-바뀐-것.md).

> **가정**: [결정.md](../원장/결정.md)·[미결.md](../원장/미결.md)의 T-01~T-20을 전부 `○`로 놓았습니다.
> 아래 판단 넷은 제가 정한 것이라 **뒤집을 수 있습니다** — 각 절에 사유를 적었습니다.

```mermaid
erDiagram
    users ||--o{ agent_chats : "user_id"
    workspaces ||--o{ agent_chats : "workspace_id"
    agent_chats ||--o{ agent_chat_turns : "chat_id"
    agent_chat_turns ||--o{ agent_chat_messages : "turn_id 🆕"
    agent_chat_turns ||--o{ agent_chat_approvals : "turn_id 🆕"
    agent_chat_turns ||--o{ tool_executions : "turn_id 🆕"
    agent_chat_approvals |o--o| tool_executions : "tool_call_id"
    users ||--o{ agent_chat_approvals : "requested_by_user_id"
    workspace_tool_connections ||--o{ tool_executions : "🆕 토큰이 server 밖으로 안 나간다"

    agent_chats {
        varchar id PK
        varchar user_id FK
        varchar workspace_id FK
        varchar title
        varchar thread_id "🆕 LangGraph 열쇠. 지금은 id와 같은 값"
        bigint last_seq "🆕 대화 스코프 커서. 이어받기의 좌표"
    }

    agent_chat_turns {
        varchar id PK "🆕 테이블 전체가 신규"
        varchar chat_id FK
        varchar status "IN_PROGRESS WAITING_APPROVAL COMPLETED FAILED CANCELLED"
        varchar failure_code "FAILED 일 때만. retryable 은 컬럼이 아니라 파생"
        bigint start_seq "이 턴 직전의 대화 커서"
        text partial_text "1~2초 flush. 복구 2계단"
        timestamptz updated_at "델타마다 갱신. 워치독 근거"
    }

    agent_chat_messages {
        varchar id PK
        varchar turn_id FK "🆕 어느 실행이 만들었나"
        varchar role "USER ASSISTANT TOOL"
        text content
        jsonb scope "USER 행"
        jsonb refs "ASSISTANT 행"
        varchar tool_name
        varchar tool_decision
        varchar tool_status
        text tool_url
    }

    agent_chat_approvals {
        varchar id PK
        varchar turn_id FK "🆕 chat_id 를 대체"
        varchar requested_by_user_id FK
        varchar tool_call_id "🆕 실행과 잇는 열쇠"
        varchar tool
        text summary
        jsonb args "🆕 무엇을 승인하는지 서버가 갖는다"
        varchar args_hash "🆕 게이트 5 — 본 인자 = 실행될 인자"
        varchar risk "🆕 READ_ONLY REVERSIBLE DESTRUCTIVE"
        varchar status
        timestamptz expires_at "🆕 위험도별. 상수 5분을 대체"
    }

    tool_executions {
        varchar tool_call_id PK "🆕 테이블 전체가 신규. 멱등키"
        varchar turn_id FK
        varchar tool_name
        varchar args_hash
        jsonb result
        timestamptz executed_at
    }
```

### 불변식

```sql
-- ❌ X-07 로 없앤다 — 활성 대화가 하나라는 전제가 사라졌다.
--    active 컬럼도 같이 지운다. 어느 대화를 보고 있는지는 클라이언트가 안다.

-- 대화당 도는 턴 하나 (double-texting 정책)
create unique index uq_agent_chat_turns_live
  on agent_chat_turns (chat_id) where status in ('IN_PROGRESS','WAITING_APPROVAL');

-- 워치독 전용 부분 인덱스
create index ix_agent_chat_turns_stale
  on agent_chat_turns (updated_at) where status = 'IN_PROGRESS';

-- 만료 스캔 (지금은 created_at 기준이었다)
create index ix_agent_chat_approvals_expiring
  on agent_chat_approvals (expires_at) where status in ('PENDING','RESOLVING');
```

---

## 여기서 제가 정한 것 넷

> **구현 뒤 정정 셋** — 아래 「제가 정한 것 넷」 중 둘이 실제와 다릅니다.
> `retryable`은 **컬럼으로 안 만들었고**(정책이 바뀌면 옛 행이 굳습니다),
> 승인은 **대화에 매단 채로 뒀습니다**(근거는 틀렸지만 결론은 유지 — [정정 J-04](../원장/정정.md)).
> 그리고 **엔티티에 상태를 바꾸는 메서드가 하나도 없습니다** — 확정은 조건부 UPDATE만
> 합니다([정정 J-03](../원장/정정.md)).

### ① 이벤트 테이블을 **안 만든다**

버퍼는 **메모리**입니다. 델타를 DB 행으로 남기지 않습니다.

토큰 하나당 행 하나면 답 한 번에 수백 행이고, 그 쓰기 증폭이 이 설계의 알려진 함정입니다.

> 되돌리는 신호: 인스턴스를 늘려야 할 때. 그때 Redis Streams로 갑니다. **테이블은 그때도
> 안 만듭니다.**

> **이 판정은 한 번 뒤집혔다가 되돌아왔습니다.** 표를 만드는 설계가 실제로 커밋됐다가
> 걷혔습니다 — 「5분 뒤 지울 거면 내구 저장이 아니라 버퍼다」가 되돌린 이유이고,
> 위 문단이 이미 같은 말을 하고 있었습니다. 경위는
> [이벤트 로그](../06-이벤트-로그.md)와 [원장/정정 · J-15](../원장/정정.md).
>
> **다만 계단 수는 바뀌었습니다.** 여기 적힌 세 계단(버퍼 → `partial_text` → `resync`)에서
> **가운데가 걷혀 둘이 됐습니다.** `partial_text` 는 좌표가 없어서, 좌표 있는 재생과
> 이어 붙이는 자리마다 손계산이 필요했습니다.

### ② `agent_chat_messages.turn_id`를 **붙인다**

agent-run은 `message` 테이블을 자세히 안 그렸습니다. 붙이는 쪽으로 정한 이유:

- 실패한 턴의 TOOL 행이 어디 소속인지 알아야 `lastTurn` 화면을 그린다
- 재시도했을 때 「앞 시도의 도구 기록」과 「이번 시도」가 안 섞인다
- `chat_id`는 턴을 타고 가면 되므로 **중복 컬럼을 안 둔다**

> 대신 「대화의 모든 메시지」 조회에 조인이 하나 붙습니다. 히스토리는 어차피 턴 상태를
> 같이 읽어야 해서(§`activeTurn`) 그 조인은 이미 있습니다.

### ③ 승인의 `chat_id`를 **`turn_id`로 갈아탄다**

승인은 대화가 아니라 **실행**에 속합니다. 지금 `chat_id`인 것은 턴이라는 개념이 없어서였습니다.

- 턴이 죽으면 승인도 같이 무의미해진다 → CASCADE가 뜻을 갖는다
- 「이 대화의 대기 중 승인」은 `activeTurn`을 이미 들고 있어서 조인이 공짜다

### ④ 테이블 이름을 **안 바꾼다**

agent-run은 `conversation` · `turn` · `message`로 씁니다. 우리는 `agent_chats` ·
`agent_chat_turns` · `agent_chat_messages`를 유지합니다.

이름을 갈면 마이그레이션이 커지고 세 레포의 생성 클라이언트가 통째로 흔들리는데,
**얻는 것이 이름뿐**입니다. (T-15의 이벤트 이름 판단과 같은 이유)

---

## 이 모양이 만드는 것 셋

### 도구 토큰이 server 밖으로 안 나간다 (T-14의 부수 효과)

`workspace_tool_connections`가 지금은 **ai로 주입되어 나갑니다.** Spring이 도구를
실행하면 토큰이 프로세스 경계를 안 넘습니다.

```mermaid
flowchart LR
    subgraph NOW["지금"]
        direction LR
        W1[("workspace_tool_connections")] -->|"주입"| AI1["ai 가 실행"] --> E1["Linear · GitHub"]
    end
    subgraph AFTER["T-14 뒤"]
        direction LR
        W2[("workspace_tool_connections")] --> S2["server 가 실행"] --> E2["Linear · GitHub"]
        AI2["ai 는 제안만"] -.->|"toolCallId + args"| S2
    end
```

**감사도 한 곳에 모입니다** — `tool_executions`가 「무엇을 언제 어떤 인자로 실행했나」의
정본이 됩니다. 지금은 그 기록이 ai 로그와 `agent_chat_messages.tool_*` 컬럼에 갈려 있습니다.

### 실행 상태의 정본이 둘이 된다

|                           | 어디        | 무엇의 정본                                    |
| ------------------------- | ----------- | ---------------------------------------------- |
| `agent_chat_turns.status` | `heymoa`    | **사용자에게 보이는 상태.** 화면·워치독·재시도 |
| `checkpoints`             | `heymoa_ai` | **그래프 재개 지점.** 어느 노드에서 멈췄나     |

**어긋날 수 있습니다.** 워치독이 턴을 `FAILED`로 내렸는데 체크포인트에는 `interrupt`
대기가 남아 있는 경우입니다.

한 줄 규칙을 못 박아야 합니다 — **화면이 믿는 것은 `turns.status` 하나**이고,
체크포인트는 재개할 때만 봅니다. 턴이 `FAILED`면 재개하지 않으므로 어긋남이 관측되지
않습니다.

### 실패한 턴의 체크포인트가 다음 턴에 딸려간다

`thread_id`가 대화 단위라, **한 대화의 모든 턴이 같은 줄기를 씁니다.**
턴 N이 중간에 죽으면 그 반쯤 진행된 상태가 체크포인트에 남고, **턴 N+1이 그 위에서
시작합니다.**

지금도 같은 구조인데, 턴을 안 세고 있어서 **문제가 보이지 않았습니다.**

셋 중 하나를 골라야 합니다. **아직 안 정했습니다.**

|        | 무엇                                                                  | 대가                                                                             |
| ------ | --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **가** | 그대로 둔다 — 실패한 시도의 메시지가 이력에 섞여도 모델이 알아서 무시 | 조용히 이상해질 수 있다                                                          |
| **나** | 실패 시 체크포인트를 **그 턴 시작 지점으로 되감는다**                 | 되감을 좌표를 턴이 들고 있어야 한다 (`start_checkpoint_id` 컬럼)                 |
| **다** | `thread_id`를 **턴 단위**로 바꾼다                                    | 대화 이력이 체크포인트에서 안 오므로 `MESSAGES`를 server가 매번 실어 보내야 한다 |

**「다」가 agent-run의 `thread_id` 별도 컬럼(T-20)이 열어 두는 문**입니다.
`conversationId`와 `threadId`를 나눠 두면 나중에 이 결정을 마이그레이션 없이 바꿀 수 있습니다.

---

# `heymoa` — 대화 · 턴 · 메시지 · 승인

> 갱신: 2026-08-25 · [04-저장](README.md) 의 일부입니다 · 다이어그램 색: [README](../README.md#다이어그램-색)

Flyway `V33`~`V36` 가 이 모양을 만듭니다.

> **번호가 세 번 움직였습니다.** 처음 `V30`~`V34` → `dev` 와 겹쳐 `V34`~`V38` → **우리가 먼저
> 배포하기로 정하면서 `V33`~`V37` 로 당겼고**, 마지막으로 **다섯을 넷으로 줄이며 `V33`~`V36`**
> 이 됐습니다. `V33` 을 PR #165(APP-459)에 비워 두면, 우리가 먼저 나간 뒤 그쪽이 오는 순간
> **out-of-order 로 기동이 거부됩니다** (`out-of-order` 설정이 없어 기본 `false`).
> 자세한 것은 `heymoa/변경사항/flyway-리넘버링-절차.md`.
>
> **다섯 → 넷.** `partial_text` 를 만들고 바로 지우던 두 마이그레이션을 하나로 접었습니다 —
> 이슈를 나눠 구현하는 동안에는 순서가 근거였지만, 한 배포로 나가는 지금은 왕복일 뿐입니다.

번호는 `dev` 에 머지하기 직전에 한 번 더
확인합니다 — 같은 버전이 둘이면 **Flyway 가 기동을 막고** 컨테이너를 쓰는 테스트가 통째로
죽습니다.

```mermaid
erDiagram
    users ||--o{ agent_chats : "user_id"
    workspaces ||--o{ agent_chats : "workspace_id"
    agent_chats ||--o{ agent_chat_turns : "chat_id (CASCADE)"
    agent_chats ||--o{ agent_chat_messages : "chat_id (CASCADE)"
    agent_chats ||--o{ agent_chat_approvals : "chat_id (CASCADE)"
    agent_chat_turns ||--o{ agent_chat_messages : "turn_id (SET NULL)"
    agent_chat_turns ||--o{ agent_chat_approvals : "turn_id (CASCADE)"
    users ||--o{ agent_chat_approvals : "requested_by_user_id"

    agent_chats {
        varchar id PK
        varchar user_id FK
        varchar workspace_id FK
        varchar title "기본값 새 대화. 첫 USER 메시지가 채운다"
        bigint last_seq "seq 의 고수위. 블록 1000 을 떼는 자리"
    }
    agent_chat_turns {
        varchar id PK
        varchar chat_id FK
        varchar status "IN_PROGRESS WAITING_APPROVAL COMPLETED FAILED CANCELLED"
        varchar failure_code "FAILED 일 때만. retryable 은 컬럼이 아니라 파생"
        bigint start_seq "이 턴이 블록을 떼기 직전의 대화 커서"
        timestamptz created_at "lastTurn 이 이 순서로 마지막 턴을 집는다"
        timestamptz updated_at "touch 가 민다. 워치독의 근거"
    }
    agent_chat_messages {
        varchar id PK
        varchar chat_id FK
        varchar turn_id FK "어느 실행이 만들었나. nullable"
        varchar role "USER ASSISTANT TOOL THINKING"
        text content
        jsonb scope "USER 행 — 붙인 것"
        jsonb refs "ASSISTANT 행 — 실제로 본 것"
        varchar tool_name
        varchar tool_decision
        varchar tool_status
        text tool_url
    }
    agent_chat_approvals {
        varchar id PK
        varchar chat_id FK
        varchar turn_id FK "어느 실행의 승인인가"
        varchar requested_by_user_id FK
        varchar tool
        text summary
        jsonb args "무엇을 승인하는지 서버가 갖는다"
        varchar status
    }

    notes }o..o{ agent_chat_messages : "❌ FK 없음 — scope/refs 안의 id"
```

**점선은 「JSONB 안에 id 가 들어 있지만 DB 는 모른다」는 뜻입니다.**

## 불변식 넷

```sql
-- 대화당 도는 턴 하나. 도는 중에 온 새 질문은 409 다.
create unique index uq_agent_chat_turns_live
  on agent_chat_turns (chat_id) where status in ('IN_PROGRESS','WAITING_APPROVAL');

-- 워치독 전용. 확정된 턴은 계속 쌓이지만 색인 대상이 아니다.
create index ix_agent_chat_turns_stale
  on agent_chat_turns (updated_at) where status = 'IN_PROGRESS';

-- lastTurn 조회 전용 -- 대화의 마지막 턴 하나.
create index ix_agent_chat_turns_chat_created
  on agent_chat_turns (chat_id, created_at desc);

-- 목록 질의가 이 인덱스를 탄다.
create index idx_agent_chats_user_workspace_updated
  on agent_chats (user_id, workspace_id, updated_at desc);
```

**`uq_agent_chat_turns_live` 에 `WAITING_APPROVAL` 을 처음부터 넣습니다.** 나중에 부분 인덱스를
갈면 **그 사이 진입한 턴이 제약 없이 샙니다.**

**`ix_agent_chat_turns_chat_created` 는 조회 하나를 위해 있습니다** — 「이 대화의 마지막 턴」.
확정된 턴이 계속 쌓이므로 색인이 없으면 그 조회가 대화의 턴 전부를 훑습니다.

## 여기서 정한 것 넷

### ① 대화의 「활성」 컬럼을 안 둔다

「지금 **화면에 떠 있는** 대화인가」는 **클라이언트가 알 일**입니다. 서버가 그것을 대신 기억하면
유저·워크스페이스당 활성 대화 하나라는 전제가 따라붙고, 그 전제가 「대화가 여럿 산다」를 막는
유일한 물건이 됩니다.

**안 두면 코드가 줍니다** — 컬럼 · 부분 유니크 인덱스 · 비활성화 호출, 그리고 Hibernate 가
insert 를 update 보다 먼저 flush 해서 부분 유니크 인덱스에 활성 두 행이 걸리는 것을 피하려던
**flush 순서 강제**까지 같이 안 생깁니다. **우회가 우회를 부르던 자리**입니다.

**「새 대화」의 근거는 그대로입니다.** 컨텍스트 오염과 토큰 비용 때문에 맥락을 끊는 수단은
여전히 필요합니다 — 한 줄기로 두면 이력 블록이 매 턴 상한(`max_chars: 24000`)에 붙어 있고,
그 상한은 **비용의 천장을 정할 뿐 오염을 없애지 않습니다.** 바뀌는 것은 **끊는 방법**뿐입니다:
앞 대화를 죽이지 않고 새 줄기를 하나 엽니다.

### ② 메시지에 `turn_id` 를 붙인다

- 실패한 턴의 TOOL 행이 어디 소속인지 알아야 `lastTurn` 화면을 그린다
- 재시도했을 때 「앞 시도의 도구 기록」과 「이번 시도」가 안 섞인다
- 진행 중인 턴의 도구 기록이 히스토리와 백로그 **양쪽에서** 오는데, 화면이 이 값으로 두 벌을
  하나로 접는다. 없으면 도구 카드가 두 개 그려진다
- `chat_id` 는 턴을 타고 가도 되지만 **그대로 둡니다** — 히스토리 조회가 대화 단위라 조인을
  하나 아끼는 쪽이 싸고, 턴 없이 만들어진 옛 행이 있을 수 있어 `turn_id` 는 nullable 입니다

### ③ 승인이 자기 턴을 든다

승인은 대화가 아니라 **실행**에 속합니다. 대화에만 매달면 **중지된 턴의 고아 카드가 남의 턴을
재개시킵니다** — 받던 답이 사라집니다. `chat_id` 도 남겨 두는 것은 대화 삭제 CASCADE 가
그 열쇠로 걸려 있어서입니다.

### ④ `scope` · `refs` 에 인덱스를 안 만든다

언제나 `chat_id` 로 이미 좁혀진 행을 읽고, **범위로 메시지를 검색하는 요구가 없습니다.**

> **나중에 정합니다** — 「이 회의록을 범위로 쓴 대화들」이 필요해지면 GIN 이 필요하고, 정규화
> 테이블이 나을 수도 있습니다. 그 요구는 프로젝트 홉 연산과 함께 옵니다.

## 이 모양이 만드는 것 둘

### 회의록을 지워도 채팅이 안 지워진다

대화가 노트를 참조하지 않으므로 **cascade 사슬이 끊깁니다.** `scope`·`refs` JSONB 에
**죽은 id 가 남습니다.**

대응은 **조회 시 재검증**입니다(`ScopeRefResolver`) — 사라진 대상은 `unavailable` 로 표시되어
화면에서 걸러집니다. 남는 위험은 **비용**입니다: 히스토리 한 번에 범위 id 가 수십 개면
재검증이 그만큼 붙고, `IN` 하나로 묶어도 대화가 길면 누적됩니다.

> **되짚을 신호**: 히스토리 조회가 눈에 띄게 느려질 때 → 삭제 시 JSONB 를 훑는 배치로 승격

### 옛 채팅 데이터를 되돌릴 수 없다

스키마는 되돌릴 수 있지만 **데이터는 못 되돌립니다.** 채팅은 전사·요약과 달리 **원본이 아니라
파생물**이고, 같은 판단을 한 선례가 이 저장소에 이미 있습니다.

**「크게 운영 중이 아니다」는 가정입니다. 프로덕션 row 수를 안 쟀습니다.**

## 안 만드는 것

|                          | 대신                                                                       |
| ------------------------ | -------------------------------------------------------------------------- |
| **이벤트 테이블**        | 프로세스 메모리 로그 → [README](README.md#이벤트-로그--프로세스-메모리에-산다) |
| **누적 전문 컬럼**       | 좌표가 없어 스트림에 못 흘린다. 재생이 대신한다                            |
| **`tool_executions`**    | 도구 실행 주체를 옮기는 작업과 한 묶음. 그때 「한 번만」과 「감사」가 같이 온다 |
| **승인 `expires_at`**    | 만료를 안 둔다 → [05-실패와-복구 §8](../05-실패와-복구.md#8-승인을-안-누르면--아무도-안-치운다) |
| **테이블 이름 갈기**     | `conversation`·`turn`·`message` 로 갈면 마이그레이션이 커지고 세 레포의 생성 클라이언트가 통째로 흔들리는데 **얻는 것이 이름뿐**이다 |

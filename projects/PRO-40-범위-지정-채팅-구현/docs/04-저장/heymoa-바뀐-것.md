# `heymoa` — 바뀐 것

> [04-저장](README.md) 의 일부입니다. **실제로 구현한 스키마 변화**입니다.
> 「다 받았다고 치면」의 모양은 [heymoa-목표-모양](heymoa-목표-모양.md) 에 따로 있습니다.

## 전 — 챗봇이 둘, 각자 노트 하나에 묶임

```mermaid
erDiagram
    users ||--o{ agent_chats : "user_id"
    workspaces ||--o{ agent_chats : "workspace_id"
    notes ||--o{ agent_chats : "note_id (FK)"
    agent_chats ||--o{ agent_chat_messages : "chat_id (CASCADE)"

    notes ||--|| note_shared_chats : "note_id (UNIQUE)"
    workspaces ||--o{ note_shared_chats : "workspace_id"
    users ||--o{ note_shared_chats : "locked_by_user_id"
    note_shared_chats ||--o{ note_shared_chat_messages : "chat_id"
    users ||--o{ note_shared_chat_messages : "author_user_id"

    notes ||--o{ agent_chat_approvals : "note_id (V18 우회)"
    users ||--o{ agent_chat_approvals : "requested_by_user_id"

    agent_chats {
        varchar id PK
        varchar user_id FK
        varchar workspace_id FK
        varchar note_id FK "NOTE 스코프일 때"
        varchar scope "NOTE | WORKSPACE"
        boolean active
        varchar title
    }
    agent_chat_messages {
        varchar id PK
        varchar chat_id FK
        varchar role
        text content
        varchar tool_name
        varchar tool_decision
        varchar tool_status
        text tool_url
    }
    note_shared_chats {
        varchar id PK
        varchar note_id FK "UNIQUE"
        varchar workspace_id FK
        varchar locked_by_user_id FK "입력 잠금"
        timestamptz lock_expires_at
    }
    note_shared_chat_messages {
        varchar id PK
        varchar chat_id FK
        varchar author_user_id FK "누가 물었나"
        varchar role
        text content
        varchar tool_name
    }
    agent_chat_approvals {
        varchar id PK
        varchar chat_id "❌ FK 없음 — 다형 참조"
        varchar note_id FK "V18 이 cascade 흉내용으로 단 것"
        varchar requested_by_user_id FK
        varchar tool
        varchar status
    }
```

**여기 문제 셋이 보입니다.**

|                     | 무엇                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| **다형 참조**       | `agent_chat_approvals.chat_id`가 `agent_chats`·`note_shared_chats` **둘 중 하나**를 가리켜 FK를 못 걸었다 |
| **우회**            | 그래서 V18이 노트 삭제 cascade를 흉내 내려고 `note_id` 컬럼 + FK + 인덱스를 **따로** 달았다               |
| **스코프가 대화에** | `agent_chats.scope`·`note_id`가 대화 하나의 성질이라 **턴마다 못 바꾼다**                                 |

---

## 후 — 챗봇 하나, 스코프가 메시지에

```mermaid
erDiagram
    users ||--o{ agent_chats : "user_id"
    workspaces ||--o{ agent_chats : "workspace_id"
    agent_chats ||--o{ agent_chat_messages : "chat_id (CASCADE)"
    agent_chats ||--o{ agent_chat_approvals : "chat_id (CASCADE) ✅"
    agent_chat_turns ||--o{ agent_chat_approvals : "turn_id (CASCADE) ✅ V32"
    users ||--o{ agent_chat_approvals : "requested_by_user_id"

    agent_chats {
        varchar id PK
        varchar user_id FK
        varchar workspace_id FK
        boolean active "uq (user_id, workspace_id) WHERE active"
        varchar title
    }
    agent_chat_messages {
        varchar id PK
        varchar chat_id FK
        varchar role
        text content
        jsonb scope "USER 행 — [{kind,id}]"
        jsonb refs "ASSISTANT 행 — [{kind,id,title}]"
        varchar tool_name
        varchar tool_decision
        varchar tool_status
        text tool_url
    }
    agent_chat_approvals {
        varchar id PK
        varchar chat_id FK "✅ 진짜 FK"
        varchar turn_id FK "V32 — nullable, 옛 행엔 없다"
        varchar requested_by_user_id FK
        varchar tool
        varchar status
    }

    notes }o..o{ agent_chat_messages : "❌ FK 없음 — scope/refs 안의 id"
```

**`notes`와의 실선이 통째로 사라졌습니다.** 점선은 「JSONB 안에 id가 들어 있지만
DB는 모른다」는 뜻입니다.

---

## 무엇이 사라지고 무엇이 생겼나

|                                    | 전                                      | 후                                                           |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------ |
| 테이블                             | 5                                       | **4** — 공유챗 둘 DROP · `agent_chat_turns` 신설(`V31`)       |
| `agent_chats`의 컬럼               | `note_id` · `scope`                     | **둘 다 DROP**                                               |
| `agent_chats`의 부분 유니크 인덱스 | 2 (`_note` · `_workspace`)              | **1** (`uq_agent_chats_active`) |
| `agent_chat_approvals`             | `chat_id` FK 없음 + `note_id` 우회      | **`chat_id` FK CASCADE**, `note_id` DROP, **`turn_id` FK 추가(`V32`)** |
| `agent_chat_messages`              | —                                       | **`scope` JSONB · `refs` JSONB**                             |
| 잠금 컬럼                          | `locked_by_user_id` · `lock_expires_at` | **없음**                                                     |
| 작성자 컬럼                        | `author_user_id` (공유챗)               | **없음** — 대화가 개인 것이라 자명                           |

### 지운 인덱스 셋

```
uq_agent_chats_active_note        스코프 축이 사라짐
uq_agent_chats_active_workspace   위와 합쳐 하나로
idx_agent_chats_note_id           V18 이 CASCADE 성능용으로 만든 것
idx_agent_chat_approvals_note_id  V18 우회의 짝
```

### 다음에 `active` 를 없애면 코드가 준다 — **아직 안 했다**

> **이 절은 [X-07](../원장/결정.md#-대화가-여럿-살아-있다-새-대화는-하나를-더하는-것이다) 뒤의 모습입니다.**
> 지금은 `V30` 이 `uq_agent_chats_active` 를 **만들고**, `AgentChat.active` · `deactivate()` ·
> `GET /v1/agent-chats/active` 가 **전부 살아 있습니다.** 없애는 것은 [I08](../issue-map.md#i08--대화가-여럿-산다) 입니다.

인덱스만 지우는 게 아닙니다. **딸린 것이 넷 더 사라집니다.**

| 사라지는 것                                                      | 무엇이었나                                                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `AgentChat.active` · `deactivate()`                              | 「화면에 떠 있는 대화인가」 — 서버가 클라이언트 상태를 대신 기억                                                   |
| `CreateAgentChatHandler.deactivateActive()`                      | 새 대화를 만들며 앞 것을 내리던 것                                                                                 |
| `agentChatRepository.flush()` 순서 강제                          | Hibernate 가 insert 를 update 보다 먼저 flush 해서 **부분 유니크 인덱스에 활성 두 행이 걸리던 것**을 피하려던 우회 |
| `findActiveByUserIdAndWorkspaceId` · `GetActiveAgentChatService` | 목록이 대신한다                                                                                                    |

**우회가 우회를 부르던 자리**입니다 — 인덱스가 없으면 flush 순서를 강제할 이유도 없습니다.

### 새 인덱스는 **안 만듭니다**

`scope`·`refs`에 GIN을 안 얹었습니다. 사유가 마이그레이션에 적혀 있습니다 —
언제나 `chat_id`로 이미 좁혀진 행을 읽고, **스코프로 메시지를 검색하는 요구가 없습니다.**

---

## 이 변화가 만드는 것 둘

### ① 데이터를 되돌릴 수 없다 (S-07)

```sql
DELETE FROM agent_chat_approvals;
DELETE FROM agent_chat_messages;
DELETE FROM agent_chats;
```

스키마는 되돌릴 수 있지만 **데이터는 못 되돌립니다.** V10이 같은 판단을 한 선례를
근거로 들었습니다 — 채팅은 전사·요약과 달리 **원본이 아니라 파생물**이고 아직 크게
운영 중이 아니라는 것.

**「크게 운영 중이 아니다」는 가정입니다. 프로덕션 row 수를 안 쟀습니다.**

### ② 노트를 지워도 채팅이 안 지워진다 (S-14)

`agent_chats.note_id` FK가 사라져 **cascade 사슬이 끊겼습니다.**
`scope`·`refs` JSONB에 **죽은 noteId가 남습니다.**

대응은 조회 시 재검증(`ScopeRefResolver`)입니다. 남는 위험은 **비용**입니다 —
히스토리 한 번에 스코프 id가 수십 개면 재검증 쿼리가 그만큼 붙습니다.
`IN` 하나로 묶어도 대화가 길면 누적됩니다.

> **되짚을 신호**: 히스토리 조회가 눈에 띄게 느려지면 → 삭제 시 JSONB를 훑는 배치로 승격

---

---

## 부록 · 마이그레이션 번호 — `V29` → **`V30`**

`dev`를 rebase해 오면서 같은 번호가 둘이 됐습니다. **Flyway는 같은 버전이 둘이면
기동이 막히고**, 실제로 컨테이너를 쓰는 테스트 63개 클래스가 통째로 죽었습니다
(`FlywayException at CompositeMigrationResolver.java:92`).

```
V29__drop_transcript_segments_utterance_id.sql   ← dev (APP-477)
V30__scope_chat.sql                              ← 이 브랜치 (V29에서 올림)
```

**고쳤습니다(커밋 안 함).** rebase를 한 번 더 하면 또 밀릴 수 있으니 **머지 직전에**
번호를 다시 확인합니다.

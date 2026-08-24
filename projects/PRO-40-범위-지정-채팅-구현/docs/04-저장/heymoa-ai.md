# `heymoa_ai` — 안 바뀐 것

> [04-저장](README.md) 의 일부입니다. PRO-40 은 이 DB 의 **스키마**를 하나도 안 건드립니다
> — ai 코드는 바꿨습니다(`feature/scope-chat` 커밋 둘). 스키마만 그대로입니다.
> 그런데 **두 DB 를 잇는 삭제 경로가 없어** 여기 남는 것이 있습니다.

`git diff dev...feature/scope-chat -- migrations src/heymoa/infrastructure/persistence`가
**비어 있습니다.** A에서도 B에서도 스키마를 안 건드립니다.

|                                                                                    | PRO-40에서 |
| ---------------------------------------------------------------------------------- | ---------- |
| `checkpoints` · `checkpoint_blobs` · `checkpoint_writes` · `checkpoint_migrations` | 그대로     |
| `transcript_embeddings`                                                            | 그대로     |
| `analysis_results`                                                                 | 그대로     |

**T-14(도구를 Spring이 실행)를 받아도 안 바뀝니다.** 결과가 `Command(resume=…)`로
그래프에 돌아가 `ToolMessage`가 되므로 **똑같이 `checkpoint_blobs`에 실립니다.**

**바뀌는 것은 스키마가 아니라 「무엇이 정본인가」입니다** — [heymoa-목표-모양의 「실행 상태의 정본이 둘이 된다」](heymoa-목표-모양.md#실행-상태의-정본이-둘이-된다) 참조.

## 지금 있는 것

```mermaid
erDiagram
    transcript_embeddings {
        bigint id PK
        varchar note_id "index. heymoa.notes.id — FK 아님"
        int chunk_index
        text text "전사 조각 원문"
        bigint start_ms
        vector embedding "pgvector, 1536차원"
    }
    analysis_results {
        varchar analysis_id PK
        jsonb sections "섹션 키 → 항목 목록"
        text overview
        text action_items
        text insights
    }
    checkpoints {
        text thread_id PK "= heymoa.agent_chats.id — FK 아님"
        text checkpoint_ns PK
        text checkpoint_id PK
        jsonb checkpoint
        jsonb metadata
    }
    checkpoint_blobs {
        text thread_id PK
        text channel PK
        bytea blob "채널 값 — 도구 결과가 여기 실린다"
    }
    checkpoint_writes {
        text thread_id PK
        text task_id PK
        bytea value
    }
    checkpoint_migrations {
        int v PK
    }
```

| 테이블                                                                             | 누가 만드나                                | 열쇠가 가리키는 곳                    |
| ---------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------- |
| `transcript_embeddings`                                                            | alembic `0003`                             | `heymoa.notes.id`                     |
| `analysis_results`                                                                 | alembic `0002`·`0004`·`0006`               | 분석 id                               |
| `checkpoints` · `checkpoint_blobs` · `checkpoint_writes` · `checkpoint_migrations` | **LangGraph** `AsyncPostgresSaver.setup()` | `thread_id` = `heymoa.agent_chats.id` |

## 두 DB를 잇는 삭제 경로가 **하나도 없다**

ai에 `DELETE` 라우트가 없고(`messages`·`approvals`·`analyses`·`health` 넷뿐),
server의 `DeleteNoteService`는 **자기 DB의 FK CASCADE만 믿고** ai를 부르지 않습니다.

```mermaid
flowchart LR
    N["heymoa.notes<br/>행 삭제"] -->|"FK CASCADE"| OK["같은 DB 안은 정리됨"]
    N -.->|"❌ 아무도 안 부름"| AI["heymoa_ai<br/>transcript_embeddings<br/>analysis_results<br/>checkpoints"]
```

| 무엇                    | 열쇠                   | 왜 안 지워지나                                                                                                                  |
| ----------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 체크포인트              | `thread_id` = `chatId` | **채팅 삭제 기능 자체가 없다.** 「새 대화」가 줄기를 하나 더 열 뿐이라 계속 쌓이고, X-07 로 대화가 여럿 살면 **더 빨리 쌓인다** |
| `transcript_embeddings` | `note_id`              | 지우는 코드는 `reindex()`의 「같은 노트 것 갈아끼우기」 하나뿐                                                                  |
| `analysis_results`      | 분석 id                | 정리 경로가 없다                                                                                                                |

**보존 관점에서 걸리는 것은 체크포인트입니다.** 주입한 전사와 크리덴셜은 안 실립니다
(`test_checkpoint에_전사도_크리덴셜도_없다`가 지킵니다). 그런데 **도구 결과는 실립니다** —
`notes.read`가 읽은 회의록 본문이 `MAX_NOTE_CHARS = 8000`자까지 `ToolMessage`로
`checkpoint_blobs`에 남습니다.

> **노트를 `heymoa`에서 지워도 그 회의 본문 조각이 `heymoa_ai`에 남습니다.**

이 설계가 만든 것은 아니지만 **표면을 넓혔습니다** — `agent_chats.note_id`가 사라지면서
대화가 노트보다 오래 살고, 범위에 회의록을 여럿 붙일 수 있어져 한 줄기에 실릴 수 있는
본문 조각이 늘었습니다.

## 대응 (안 함)

싼 것부터입니다. **셋 다 안 했습니다.**

1. ai에 내부 `DELETE`를 하나 두고 `DeleteNoteService`가 **커밋 뒤에** 부른다 —
   `transcript_embeddings`·`analysis_results`를 `note_id`로. **실패는 로그만 남긴다**
   (삭제 자체를 막으면 안 된다). 이것만 해도 _지워진 노트가 다른 대화의 전사 검색에
   걸리는_ 경로가 막힌다
2. 체크포인트는 `AsyncPostgresSaver.adelete_thread(thread_id)`가 **이미 있다.**
   채팅 삭제 기능이 생기면 거기 붙이고, 그 전까지는 **보존 기간 배치**가 현실적이다 —
   지금은 상한도 만료도 없다
3. 그래도 `notes.read` 결과가 체크포인트에 남는 것은 그대로다. 진짜로 막으려면
   **도구 결과를 체크포인트에 안 싣는** 설계가 필요하고 그건 이 작업 밖이다

## T-14를 받아도 이 누수는 **안 막힌다**

도구를 Spring이 실행해도 결과는 `Command(resume=…)`로 그래프에 돌아가고, 거기서
`ToolMessage`가 되어 **똑같이 `checkpoint_blobs`에 실립니다.**

막으려면 도구 결과를 체크포인트에 안 싣는 설계가 필요하고, **그건 이 작업 밖입니다.**
위의 [대응 (안 함)](#대응-안-함) 3번이 그 얘기입니다.

실행 상태가 두 DB에 갈리는 문제는 [실행 상태의 정본이 둘](heymoa-목표-모양.md#실행-상태의-정본이-둘이-된다)와
[체크포인트가 딸려가는 것](heymoa-목표-모양.md#실패한-턴의-체크포인트가-다음-턴에-딸려간다)를 보십시오.

---

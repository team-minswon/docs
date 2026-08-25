# `heymoa_ai` — 스키마는 그대로, 삭제 경로가 없다

> 갱신: 2026-08-25 · [04-저장](README.md) 의 일부입니다 · 다이어그램 색: [README](../README.md#다이어그램-색)

이 작업은 `heymoa_ai` 의 **스키마를 하나도 안 건드립니다** — ai 코드는 바꾸지만 마이그레이션은
안 늘어납니다. 그런데 **두 DB 를 잇는 삭제 경로가 없어** 여기 남는 것이 있습니다.

|                                                                                   | 이 작업에서 |
| --------------------------------------------------------------------------------- | ----------- |
| `checkpoints` · `checkpoint_blobs` · `checkpoint_writes` · `checkpoint_migrations` | 그대로      |
| `transcript_embeddings`                                                           | 그대로      |
| `analysis_results`                                                                | 그대로      |

**도구 실행 주체를 옮겨도 안 바뀝니다.** 결과가 `Command(resume=…)` 로 그래프에 돌아가
`ToolMessage` 가 되므로 **똑같이 `checkpoint_blobs` 에 실립니다.**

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

| 테이블                                                                            | 누가 만드나                                | 열쇠가 가리키는 곳                    |
| --------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------- |
| `transcript_embeddings`                                                           | alembic `0003`                             | `heymoa.notes.id`                     |
| `analysis_results`                                                                | alembic `0002`·`0004`·`0006`               | 분석 id                               |
| `checkpoints` · `checkpoint_blobs` · `checkpoint_writes` · `checkpoint_migrations` | **LangGraph** `AsyncPostgresSaver.setup()` | `thread_id` = `heymoa.agent_chats.id` |

## `thread_id` 는 **대화 단위**다

한 대화의 모든 턴이 같은 줄기를 씁니다. 그래서 **턴 N 이 중간에 죽으면 그 반쯤 진행된 상태가
체크포인트에 남고, 턴 N+1 이 그 위에서 시작합니다.**

|        | 무엇                                                     | 대가                                                                        |
| ------ | -------------------------------------------------------- | --------------------------------------------------------------------------- |
| **가** | 그대로 둔다 — 실패한 시도의 메시지를 모델이 알아서 무시  | 조용히 이상해질 수 있다                                                     |
| **나** | 실패 시 체크포인트를 **그 턴 시작 지점으로 되감는다**    | 되감을 좌표를 턴이 들고 있어야 한다                                         |
| **다** | `thread_id` 를 **턴 단위**로 바꾼다                       | 대화 이력이 체크포인트에서 안 오므로 server 가 매번 실어 보내야 한다        |

> **나중에 정합니다.** 지금은 「가」이고, `agent_chats.id` 를 그대로 `thread_id` 로 씁니다.
> **별도 컬럼으로 떼어 두면** 이 결정을 나중에 마이그레이션 없이 바꿀 수 있습니다 — 「다」로
> 가는 문이 그것입니다.

## 실행 상태의 정본이 둘이다

|                           | 어디        | 무엇의 정본                                    |
| ------------------------- | ----------- | ---------------------------------------------- |
| `agent_chat_turns.status` | `heymoa`    | **사용자에게 보이는 상태.** 화면·워치독·재시도 |
| `checkpoints`             | `heymoa_ai` | **그래프 재개 지점.** 어느 노드에서 멈췄나     |

**어긋날 수 있습니다** — 워치독이 턴을 `FAILED` 로 내렸는데 체크포인트에는 `interrupt` 대기가
남아 있는 경우입니다.

**한 줄 규칙**: 화면이 믿는 것은 `turns.status` 하나이고, 체크포인트는 재개할 때만 봅니다.
턴이 `FAILED` 면 재개하지 않으므로 어긋남이 관측되지 않습니다.

## 두 DB를 잇는 삭제 경로가 **하나도 없다**

ai 에 `DELETE` 라우트가 없고, server 의 노트 삭제는 **자기 DB 의 FK CASCADE 만 믿고** ai 를
부르지 않습니다.

```mermaid
flowchart LR
    N["heymoa.notes<br/>행 삭제"] -->|"FK CASCADE"| OK["같은 DB 안은 정리됨"]
    N -.->|"❌ 아무도 안 부름"| AI["heymoa_ai<br/>transcript_embeddings<br/>analysis_results<br/>checkpoints"]
```

| 무엇                    | 열쇠                   | 왜 안 지워지나                                                                       |
| ----------------------- | ---------------------- | ------------------------------------------------------------------------------------ |
| 체크포인트              | `thread_id` = `chatId` | **채팅 삭제 기능 자체가 없다.** 「새 대화」가 줄기를 하나 더 열 뿐이라 계속 쌓이고, 대화가 여럿 살면 **더 빨리 쌓인다** |
| `transcript_embeddings` | `note_id`              | 지우는 코드는 재색인의 「같은 노트 것 갈아끼우기」 하나뿐                            |
| `analysis_results`      | 분석 id                | 정리 경로가 없다                                                                     |

**보존 관점에서 걸리는 것은 체크포인트입니다.** 주입한 전사와 크리덴셜은 안 실립니다 —
`test_checkpoint에_전사도_크리덴셜도_없다` 가 그것을 지킵니다. 그런데 **도구 결과는 실립니다**:
`notes.read` 가 읽은 회의록 본문이 `MAX_NOTE_CHARS = 8000` 자까지 `ToolMessage` 로
`checkpoint_blobs` 에 남습니다.

> **회의록을 `heymoa` 에서 지워도 그 회의 본문 조각이 `heymoa_ai` 에 남습니다.**

이 설계가 만든 문제는 아니지만 **표면을 넓힙니다** — 대화가 회의록보다 오래 살고, 범위에
회의록을 여럿 붙일 수 있어져 한 줄기에 실릴 수 있는 본문 조각이 늡니다.

### 대응 — **이번에 안 합니다**

싼 것부터입니다. **셋 다 안 합니다.**

1. ai 에 내부 `DELETE` 를 하나 두고 노트 삭제가 **커밋 뒤에** 부른다 —
   `transcript_embeddings`·`analysis_results` 를 `note_id` 로. **실패는 로그만 남긴다**
   (삭제 자체를 막으면 안 됩니다). 이것만 해도 _지워진 회의록이 다른 대화의 전사 검색에
   걸리는_ 경로가 막힙니다
2. 체크포인트는 `AsyncPostgresSaver.adelete_thread(thread_id)` 가 **이미 있습니다.**
   대화 삭제 기능이 생기면 거기 붙이고, 그 전까지는 **보존 기간 배치**가 현실적입니다 —
   지금은 상한도 만료도 없습니다
3. 그래도 `notes.read` 결과가 체크포인트에 남는 것은 그대로입니다. 진짜로 막으려면
   **도구 결과를 체크포인트에 안 싣는** 설계가 필요하고, **도구 실행 주체를 옮겨도 안 막힙니다**
   — 결과가 `Command(resume=…)` 로 그래프에 돌아가 `ToolMessage` 가 되기 때문입니다

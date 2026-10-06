# 데이터 관계 변경 제안

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03).
>
> - **관계 사건 이력: 다르게 들어감.** heymoa DB(server)가 아니라 heymoa-ai DB `relation_events`에 들어갔다(`migrations/versions/0024_relation_events.py`, APP-775). 이 표는 실시간 흐름의 작업 원장이고, 최종 관계는 회의 뒤 `RELATIONS` callback으로 server에 간다. 서버 원장 이전은 APP-816(Backlog), 서버 저장 API는 APP-606(Backlog)이다.
> - **관계 현재 상태 테이블: 폐기 — 이력을 읽을 때마다 접어 계산하므로 행으로 두지 않는다**(`fold_relation_events`).
> - **파생 데이터: 일부 다르게 들어감.** `candidate_index`의 trgm GIN·HNSW 인덱스는 지워졌다(`0021`, APP-767). 커뮤니티 테이블은 아직 구현 안 됨.
> - **heymoa DB 쪽 사건·기억 구조: 미확인.** heymoa-server 현재 코드와 대조하지 않았다. 아래 테이블 이름은 2026-09-18 `V46` 확인 결과다.

## 다루는 데이터

데이터는 두 DB에 나뉜다.

| DB | 정본으로 갖는 것 | 파생·작업 데이터 |
|---|---|---|
| heymoa-server `heymoa` | 명제 원장, 검토 항목과 사람 수정, 승인 지식(할 일·지식 노드·관계), 회의 뒤 `RELATIONS` 결과 | — |
| heymoa-ai `heymoa_ai` | **실시간 관계 작업 원장 `relation_events`**(다른 곳에서 다시 만들 수 없다) | 실시간 lane 진행 기록, 분석 실행 보관, 검색 색인(전사 단위·명제 사본·승인 항목 사본) |

- 파생 데이터는 `heymoa` DB 원본에서 언제든 다시 만들 수 있어야 한다. heymoa-ai는 `heymoa` DB에 쓰지 않는다.
- `relation_events`는 이 원칙의 **예외**다. 다시 만들 원본이 없어서 행이 있으면 downgrade를 거부한다(`0024_relation_events.py`의 `downgrade`).
- 종류 정의(관계 종류의 이름표·정의문·반례·끝점·질문 문장)는 heymoa-ai 정책 파일 `src/heymoa/infrastructure/policies/relations.yml`에 들어갔다(APP-601). 명제 종류 정의의 위치는 미확인이다.

서버 테이블 이름은 2026-09-18에 heymoa-server `pro-34/회의-결과-확정과-프로젝트-연결` 브랜치의 `V46__pro_34_meeting_results_and_project_knowledge.sql`에서 확인했다(`meeting_review_items` 151행, `meeting_review_item_citations` 185행, `knowledge_relations` 198행, `knowledge_relation_evidence` 225행, `project_tasks` 92행, `note_agendas` 331행). 이번 갱신에서 server를 다시 보지 않았다. 지식 노드 테이블과 명제 원장 테이블 이름도 미확인이다.

## 관계

### 관계 작업 원장 (heymoa_ai DB)

> **다르게 들어감.** 처음 설계는 heymoa DB의 `RELATION_EVENT` + `RELATION_CURRENT_STATE`였다. 실제로는 heymoa-ai DB의 표 하나다.

```mermaid
erDiagram
    PROPOSAL_COPY ||--o{ RELATION_EVENTS : "source_proposal_id"
    PROPOSAL_COPY ||--o{ RELATION_EVENTS : "target_proposal_id"
    RELATION_EVENTS {
        string note_id PK "회의 · 13자 TSID"
        int seq PK "회의 안 0부터 매긴 이력 위치"
        string type "사건 종류 · 16자"
        string source_proposal_id "출발 명제 정체성"
        string target_proposal_id "도착 명제 정체성"
        string kind "관계 종류 · 32자"
        string actor "AI 또는 USER"
        jsonb payload "판 · 근거 · 병합 원래 끝점"
        timestamptz created_at "기본값 now()"
    }
```

- 키는 `(note_id, seq)`다. 덧붙일 때 읽은 길이가 첫 순번이 된다.
- 두 끝점의 판, 근거, 병합 전 원래 끝점은 관계를 가르지 않는 사건 내용이라 칸이 아니라 `payload`에 둔다(`0024` docstring).
- 칸 이름은 server 시제품(heymoa-server `test/pro-48-relation-events`의 `5031a4b0`)과 wire 모양 `RelationEventBody`를 따른다.
- 명제와 외래 키는 없다. 끝점 존재는 DB 제약이 아니라 실시간 흐름이 스냅숏의 판으로 확인한다. `PROPOSAL_COPY`는 표가 아니라 server 명제를 가리키는 관계를 나타낸다.
- 처음 설계의 `definition_version`(정의 버전) 칸은 없다. 정의 버전을 사건에 남길지는 미확인이다.
- 현재 상태는 행으로 두지 않는다. `RelationLedger.load_relation_states`가 이력을 접어 계산한다(`application/interfaces/relations.py`). 사건 종류·상태값은 [state.md](state.md#관계-한-건의-생애주기)가 정본이다.
- 회의를 지우면 `PgDeletedNotes`가 다른 실시간 표와 함께 이 표의 행을 지운다(`infrastructure/persistence/deleted_notes.py`).

### 사건과 기억 (heymoa DB)

> **미확인.** 처음 설계 그대로 둔다. 명제 설명 칸, 효과 칸, 기억 집합 전환은 server 현재 코드와 대조하지 않았다.

```mermaid
erDiagram
    KIND_DEFINITION ||--o{ PROPOSAL : "사건 종류"
    KIND_DEFINITION ||--o{ MEMORY_ITEM : "기억 종류"
    RELATION_DEFINITION ||--o{ KNOWLEDGE_RELATIONS : "kind · definition_version"
    PROPOSAL ||--o| MEETING_REVIEW_ITEMS : "원본"
    MEETING_REVIEW_ITEMS ||--o{ MEETING_REVIEW_ITEM_CITATIONS : "근거 발화"
    MEETING_REVIEW_ITEMS |o--o| MEMORY_ITEM : "확정 뒤 전환 (정의가 정함)"
    MEMORY_ITEM ||--o{ KNOWLEDGE_RELATIONS : "끝점"
    KNOWLEDGE_RELATIONS ||--o{ KNOWLEDGE_RELATION_EVIDENCE : "근거"
    PROPOSAL {
        string id PK
        string kind "사건 집합"
        text content "본문 한 줄"
        text description "설명 · 신설 · 이름 미확인"
        string status "OPEN · CLOSED"
    }
    MEETING_REVIEW_ITEMS {
        string id PK
        string proposal_id FK
        text description "설명 칸 · 신설 · 미확인"
        json post_values "임의 후처리 값 · 모양 미확인"
    }
    MEMORY_ITEM {
        string id PK
        string kind "기억 집합"
        bigint revision
        text description "설명 · 신설"
    }
    KNOWLEDGE_RELATIONS {
        string id PK
        string source_kind
        string target_kind
        text kind "열린 문자열"
        text label
        bigint definition_version
        string effect "상태 효과 · 분리 · 미확인"
    }
```

- `MEMORY_ITEM`은 `project_tasks`와 지식 노드를 기억 집합으로 부르는 이름이다. 두 테이블을 합칠지, 종류 칸으로 가를지는 미확인이다.
- `KIND_DEFINITION`·`RELATION_DEFINITION`은 DB 테이블이 아니라 heymoa-ai 설정 데이터다. 관계 쪽은 `relations.yml`에 들어갔다. server는 `kind`·`label`·`definition_version`을 해석하지 않고 보존한다.

### 파생 데이터 (heymoa_ai DB)

```mermaid
erDiagram
    TRANSCRIPT_UNITS ||--o{ TRANSCRIPT_UNIT_SEGMENTS : "구성 세그먼트"
    CANDIDATE_INDEX }o--|| PROPOSAL_COPY : "명제 사본"
    PROJECT_KNOWLEDGE_VERSIONS ||--o{ PROJECT_KNOWLEDGE_INDEX : "승인 버전"
    PROJECT_KNOWLEDGE_VERSIONS ||--o{ AI_COMMUNITY : "계산 기준 버전 · 미구현"
    AI_COMMUNITY ||--o{ AI_COMMUNITY_MEMBER : "구성원 · 미구현"
    PROJECT_KNOWLEDGE_INDEX ||--o{ AI_COMMUNITY_MEMBER : "항목"
    TRANSCRIPT_UNITS {
        bigint id PK
        string note_id
        string kind
        text text "trgm GIN"
        vector embedding "HNSW · 차원은 DIMENSIONS"
        text_array candidate_ids
    }
    CANDIDATE_INDEX {
        string candidate_id PK
        string note_id
        text content "trgm GIN 은 0021 에서 삭제"
        vector embedding "HNSW 는 0021 에서 삭제"
        text embedding_model
    }
    PROJECT_KNOWLEDGE_INDEX {
        string project_id PK
        string item_id PK
        bigint revision
        string kind
        text content
        vector embedding
        text embedding_model
    }
    AI_COMMUNITY {
        string project_id
        bigint approval_version
        int level
        string community_key "실행마다 달라질 수 있음"
        string parent_key
        string seed_and_params "계산 조건"
    }
    AI_COMMUNITY_MEMBER {
        string community_key FK
        string item_id FK
        bigint item_revision
    }
```

| 테이블 | 마이그레이션 | 상태 |
|---|---|---|
| `transcript_units`·`candidate_index` | `0009` | 있음. `candidate_index`의 trgm GIN·HNSW는 `0021`에서 지웠다. 늘 `note_id`로 좁힌 뒤 회의 하나를 전수 계산해 인덱스를 타지 않았다(운영 `idx_scan` 0, APP-767) |
| `project_knowledge_index`·`project_knowledge_versions` | `0016` | 있음 |
| `transcript_embeddings` | `0003` | 아직 있음. 회의 삭제 정리 목록에 남아 있다(`deleted_notes.py`). 폐기(APP-522) 진행 여부는 미확인 |
| `relation_events` | `0024` | 있음. 위 「관계 작업 원장」 |
| `AI_COMMUNITY`·`AI_COMMUNITY_MEMBER` | 없음 | **아직 구현 안 됨.** PRO-34 제안을 구성원 테이블로 나눈 설계안이다. 칼럼 이름은 정하지 않았다 |

`DIMENSIONS`는 1536이다(`src/heymoa/infrastructure/persistence/search/embeddings.py`).

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 | 상태 |
|---|---|---|---|
| 관계 사건은 저장된 두 명제와 판만 가리킨다 | 실시간 흐름이 스냅숏의 판으로 사건을 만든다. DB 참조 무결성은 없다 | 판이 없는 명제로 `RelationCycle`을 만들면 `ValueError`(`stage.py`) | 다르게 들어감 |
| 한 회의의 이력은 순번이 끊기지 않고 겹쳐 쓰이지 않는다 | `pg_advisory_xact_lock` + 길이 대조 | `RelationLedgerConflictError` | 새로 생김 |
| 승인·기각 상태는 AI 사건이 바꾸지 않는다 | heymoa-ai 접기 규칙(`fold_relation_events`) | `RelationHistoryError` | 들어감. 단 원장에 사람 사건이 아직 안 들어온다 |
| 기각 관계는 같은 근거로 다시 제안되지 않는다 | `propose_relation`의 `rejected_evidence` | 같은 끝점·종류·근거 재제안 수 0 | 들어감. 사람 사건이 없어 실효 미확인 |
| 사람이 고친 명제 설명·검토 항목은 늦게 온 AI 결과가 덮지 않는다 | heymoa-server | 수정 뒤 AI 결과를 다시 넣어 값이 유지되는지 보는 테스트 | 미확인 |
| 관계 행은 `kind`·`label`·`definition_version`을 함께 가진다 | `knowledge_relations` NOT NULL | 스키마 검토 | 미확인(2026-09-18 확인) |
| server는 모르는 `kind`도 버리지 않고 보존·재전달한다 | heymoa-server | 미등록 kind를 넣어 조회로 돌아오는지 보는 테스트 | 미확인 |
| 정의가 허용하지 않는 끝점·방향의 관계는 만들어지지 않는다 | heymoa-ai 정책 끝점 표(`RelationPolicy.accepts`) | 허용 밖 관계를 제안하면 `ValueError`(`propose_relation`) | 들어감 |
| 승인 전 명제는 기억 항목이 아니다 | heymoa-server 확정 | 확정 전 명제가 프로젝트 조회에 나오지 않는지 질의 | 미확인 |
| 파생 데이터는 server 원본에서 다시 만들 수 있다 | heymoa-ai | 파생 테이블을 비우고 다시 만든 결과와 대조 | 들어감. `relation_events`는 예외 |
| 커뮤니티 구성원은 계산 기준 승인 버전의 항목 revision을 가리킨다 | heymoa-ai | 구성원 `item_revision`과 색인 revision이 다른 행 질의 | 아직 구현 안 됨 |
| 한 색인의 임베딩은 한 모델·한 차원이다 | `embedding_model` 칼럼 | `embedding_model`이 둘 이상인 행 질의 | 들어감 |
| 커뮤니티 묶음 키는 실행 사이 동일성을 보장하지 않는다 | 설계 규칙 | 묶음 키를 외부 참조로 쓰는 코드 검토 | 아직 구현 안 됨 |

## 생성·변경·삭제

| 데이터 | 만드는 쪽 | 바꾸는 쪽 | 지우는 쪽 |
|---|---|---|---|
| 명제 원장·명제 설명 | 실시간 lane 적용(heymoa-ai → heymoa-server) | 실시간 lane 정정·철회, 사람 수정 | 노트 삭제 규칙 |
| 관계 작업 원장 | heymoa-ai 실시간 관계 흐름(`finish_round`) | 고치지 않는다. 새 사건만 덧붙인다 | 회의 삭제 시 `PgDeletedNotes`. 그 밖의 보존 기간은 미확인 |
| 관계 현재 상태 | 행 없음. 읽을 때 이력을 접는다 | — | — |
| 회의 뒤 최종 관계 | heymoa-ai 회의 뒤 분석 `RELATIONS` → server 저장 | 미확인 | 미확인 |
| 검토 항목·설명·후처리 값 | heymoa-server (회의 분석 결과) | 사람 수정은 revision을 더한다 | 노트 삭제 규칙 |
| 기억 항목·관계 | heymoa-server (확정) | 새 revision만 더한다 | 확정 권한의 삭제 규칙 |
| 관계 종류 정의 | 운영자 (`relations.yml` 배포) | 정책 파일을 고쳐 배포한다. 관계 종류는 server 계약 값과 대조 테스트가 막는다 | 옛 버전 보존 방식은 미확인 |
| 전사 단위·명제 사본 색인 | heymoa-ai (실시간 lane, 명제 피드) | heymoa-ai | heymoa-ai (노트 삭제·권한 회수 신호) |
| 승인 항목 색인 | heymoa-ai (색인 따라잡기) | 승인 버전이 오르면 교체 | heymoa-ai (삭제·권한 회수 신호) |
| 커뮤니티 | 아직 구현 안 됨 | — | — |

## 기존 데이터

임베딩 차원 변경, 옛 전사 임베딩 테이블 폐기, 기존 명제·관계를 새 정의로 읽는 방법은 [migration.md](migration.md)에 있다.

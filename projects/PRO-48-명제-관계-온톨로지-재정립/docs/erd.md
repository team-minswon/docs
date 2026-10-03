# 데이터 관계 변경 제안

갱신: 2026-09-18. 관계 사건·현재 상태의 이름과 필드는 계약 전 제안이며, 확인하지 못한 저장 모양은 `미확인`으로 둔다.

## 다루는 데이터

heymoa-server의 `heymoa` DB가 명제 원장, 검토 항목과 사람 수정, 승인 지식(할 일·지식 노드·관계)의 정본을 갖는다. heymoa-ai의 `heymoa_ai` DB는 실시간 lane 진행 기록, 분석 실행 보관, 검색 색인(전사 단위·명제 사본·승인 항목 사본)과 커뮤니티 같은 파생 데이터를 갖는다. 파생 데이터는 `heymoa` DB 원본에서 언제든 다시 만들 수 있어야 하고 heymoa-ai는 `heymoa` DB에 쓰지 않는다. 종류 정의(명제 종류·관계 종류의 이름표·정의문·끝점·효과·후처리 항목·문장 형식·정의 버전)는 heymoa-ai가 소유하는 설정 데이터로 두는 것을 제안하며 저장 위치는 미확인이다.

서버 테이블 이름은 heymoa-server `pro-34/회의-결과-확정과-프로젝트-연결` 브랜치의 `src/main/resources/db/migration/V46__pro_34_meeting_results_and_project_knowledge.sql`에서 확인했다(`meeting_review_items` 151행, `meeting_review_item_citations` 185행, `knowledge_relations` 198행, `knowledge_relation_evidence` 225행, `project_tasks` 92행, `note_agendas` 331행). 할 일이 아닌 지식 노드의 테이블과 명제 원장 테이블의 이름은 이번에 확인하지 않았다.

## 관계

### 관계 사건 이력 (heymoa DB, 제안)

heymoa-server가 관계 사건 이력의 정본을 저장한다. 관계 현재 상태는 이력에서 계산한 파생값이며, 기존 `knowledge_relations`는 검토 확정 뒤 승인 관계로 구분한다. 둘 사이의 정확한 전환은 미확인이다.

```mermaid
erDiagram
    PROPOSAL ||--o{ RELATION_EVENT : "출발 명제 정체성 · 판"
    PROPOSAL ||--o{ RELATION_EVENT : "도착 명제 정체성 · 판"
    RELATION_EVENT ||--|| RELATION_CURRENT_STATE : "이력에서 계산"
    RELATION_EVENT }o--o| KNOWLEDGE_RELATIONS : "검토 확정 뒤 승인 관계"
    RELATION_EVENT {
        string relation_identity "관계 정체성 · 모양 미확인"
        string source_proposal_id "출발 명제 정체성"
        bigint source_revision "판정 당시 출발 판"
        string target_proposal_id "도착 명제 정체성"
        bigint target_revision "판정 당시 도착 판"
        string kind "관계 종류"
        bigint definition_version "정의 버전"
        string event_type "사건 종류"
        string actor "AI 또는 USER"
        string evidence_utterance "근거 발화"
        string original_endpoint "병합 전 끝점"
        timestamp occurred_at "사건 시각"
    }
    RELATION_CURRENT_STATE {
        string relation_identity "관계 정체성"
        string state "이력에서 계산"
        bigint source_revision "상태가 읽은 출발 판"
        bigint target_revision "상태가 읽은 도착 판"
    }
```

### 사건과 기억 (heymoa DB)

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

`MEMORY_ITEM`은 지금의 `project_tasks`와 지식 노드를 기억 집합으로 부르는 이름이다. 두 테이블을 합칠지, 종류 칸으로 가를지는 미확인이다. `KIND_DEFINITION`·`RELATION_DEFINITION`은 DB 테이블이 아니라 heymoa-ai 설정 데이터이며, 서버는 `kind`·`label`·`definition_version`을 해석하지 않고 보존한다.

### 파생 데이터 (heymoa_ai DB)

```mermaid
erDiagram
    TRANSCRIPT_UNITS ||--o{ TRANSCRIPT_UNIT_SEGMENTS : "구성 세그먼트"
    CANDIDATE_INDEX }o--|| PROPOSAL_COPY : "명제 사본"
    PROJECT_KNOWLEDGE_VERSIONS ||--o{ PROJECT_KNOWLEDGE_INDEX : "승인 버전"
    PROJECT_KNOWLEDGE_VERSIONS ||--o{ AI_COMMUNITY : "계산 기준 버전 · 제안"
    AI_COMMUNITY ||--o{ AI_COMMUNITY_MEMBER : "구성원 · 제안"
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
        text content "trgm GIN"
        vector embedding "HNSW"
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

`TRANSCRIPT_UNITS`·`CANDIDATE_INDEX`는 마이그레이션 `0009`, `PROJECT_KNOWLEDGE_INDEX`·`PROJECT_KNOWLEDGE_VERSIONS`는 `0016`에 있다(heymoa-ai `pro-34`). `transcript_embeddings`(`0003`)는 읽는 곳이 없어 폐기 대상이다(APP-522). `AI_COMMUNITY`·`AI_COMMUNITY_MEMBER`는 PRO-34 제안(`AI_COMMUNITY`)을 구성원 테이블로 나눈 제안이고 칼럼 이름은 확정되지 않았다. `PROPOSAL_COPY`는 별도 테이블이 아니라 `CANDIDATE_INDEX`가 server 명제를 비추는 관계를 나타낸다.

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 관계 사건은 이미 저장된 두 명제 정체성과 판만 가리킨다 | DB 참조 무결성 + server 반영 검증 | 없는 명제·판을 넣은 요청 거절 |
| 승인·기각 상태는 AI 사건이 바꾸지 않는다 | server 현재 상태 계산 | 사람 판단 뒤 `REJUDGED`·`WITHDRAWN`을 넣어 상태와 차이 기록 대조 |
| 기각 관계는 같은 근거로 다시 제안되지 않는다 | server 이력 조회 + AI 제안 필터 | 같은 끝점·종류·근거 재제안 수 0 |
| 사람이 고친 명제 설명·검토 항목은 늦게 온 AI 결과가 덮지 않는다 | 애플리케이션 (heymoa-server) | 수정 뒤 AI 결과를 다시 넣어 값이 유지되는지 보는 테스트 |
| 관계 행은 `kind`·`label`·`definition_version`을 함께 가진다 | DB 제약 (`knowledge_relations` NOT NULL) | 스키마 검토 |
| 서버는 모르는 `kind`도 버리지 않고 보존·재전달한다 | 애플리케이션 (heymoa-server) | 미등록 kind를 넣어 조회로 돌아오는지 보는 테스트 |
| 정의가 허용하지 않는 끝점·방향의 관계는 만들어지지 않는다 | heymoa-ai 출력 스키마 생성 | 허용 밖 방향을 넣은 출력이 스키마 검증에서 거절되는 테스트 |
| 승인 전 명제는 기억 항목이 아니다 | 애플리케이션 (heymoa-server 확정) | 확정 전 명제가 프로젝트 조회에 나오지 않는지 질의 |
| 파생 데이터는 서버 원본에서 다시 만들 수 있다 | heymoa-ai | 파생 테이블을 비우고 다시 만든 결과와 대조 |
| 커뮤니티 구성원은 계산 기준 승인 버전의 항목 revision을 가리킨다 | heymoa-ai | 구성원의 `item_revision`이 색인 revision과 다른 행 질의 |
| 한 색인의 임베딩은 한 모델·한 차원이다 | heymoa-ai (`embedding_model` 칼럼) | `embedding_model`이 둘 이상인 행 질의 |
| 커뮤니티 묶음 키는 실행 사이 동일성을 보장하지 않는다 | 설계 규칙 | 묶음 키를 외부 참조로 쓰는 코드 검토 |

## 생성·변경·삭제

| 데이터 | 만드는 쪽 | 바꾸는 쪽 | 지우는 쪽 |
|---|---|---|---|
| 명제 원장·명제 설명 | 실시간 lane 적용(heymoa-ai → heymoa-server) | 실시간 lane 정정·철회, 사람 수정 | 노트 삭제 규칙 |
| 관계 사건 이력 | AI 제안·재판정과 사람 판단을 server가 추가 | 기존 사건은 고치지 않고 새 사건만 추가 | 무효 관계도 이력 보존. 삭제 범위는 미확인 |
| 관계 현재 상태 | server가 사건 이력에서 계산 | 새 사건마다 다시 계산 | 정본 행이 아님 |
| 검토 항목·설명·후처리 값 | heymoa-server (회의 분석 결과) | 사람 수정은 revision을 더한다 | 노트 삭제 규칙 |
| 기억 항목·관계 | heymoa-server (확정) | 새 revision만 더한다 | 확정 권한의 삭제 규칙 |
| 종류 정의 | 운영자 (heymoa-ai 설정 배포) | 새 정의 버전을 더한다 | 옛 버전은 저장된 관계를 읽기 위해 남긴다 |
| 전사 단위·명제 사본 색인 | heymoa-ai (실시간 lane, 명제 피드) | heymoa-ai | heymoa-ai (노트 삭제·권한 회수 신호) |
| 승인 항목 색인 | heymoa-ai (색인 따라잡기) | 승인 버전이 오르면 교체 | heymoa-ai (삭제·권한 회수 신호) |
| 커뮤니티 | heymoa-ai (플래그 켠 프로젝트의 확정마다) | 다시 계산한다 | 플래그를 끄면 계산·조회하지 않는다. 행을 지울지는 미확인 |

## 기존 데이터

임베딩 차원 변경, 옛 전사 임베딩 테이블 폐기, 기존 명제·관계를 새 정의로 읽는 방법은 [migration.md](migration.md)에 있다.

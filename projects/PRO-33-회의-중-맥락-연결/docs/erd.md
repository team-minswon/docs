# PRO-33 데이터 모델과 DB 경계

갱신: 2026-08-19

이 문서는 제품 RDS에 적용할 목표 모델을 설명한다. ontology POC가 제품에 배포됐다는 뜻은 아니다. 실제 이름·컬럼·제약은 구현 spec에서 현재 schema와 대조해 확정한다.

## DB 소유 경계

~~~mermaid
flowchart LR
    subgraph RDS["동일 PostgreSQL 인스턴스"]
        subgraph SERVERDB["heymoa · server 소유"]
            SOURCE["원본<br/>note·session·segment"]
            LIVE["실시간 후보<br/>line·transition·evidence"]
            DELIVERY["발행<br/>emitted event"]
            HUMAN["사람 행동<br/>confirmation"]
            APPROVED["승인 항목·근거"]
            GRAPH["검증된 관계"]
            SOURCE --> LIVE --> DELIVERY
            LIVE --> HUMAN --> APPROVED --> GRAPH
        end
        subgraph AIDB["heymoa_ai · ai 소유"]
            RAWINDEX["확정 전사 검색 투영"]
            KNOWINDEX["승인 항목 검색 투영"]
        end
    end
    SOURCE -. "revision event" .-> RAWINDEX
    APPROVED -. "upsert·delete revision" .-> KNOWINDEX
    classDef server fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#3b0764,stroke-width:2px
    class SOURCE,LIVE,DELIVERY,HUMAN,APPROVED,GRAPH server
    class RAWINDEX,KNOWINDEX ai
    style SERVERDB fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style AIDB fill:#faf5ff,stroke:#9333ea,stroke-width:2px
~~~

- 두 DB 사이에 FK, view, cross-database join과 분산 transaction을 만들지 않는다.
- server DB가 권한·삭제·현재성·승인 상태의 정본이다.
- ai DB는 source revision에서 재구축할 수 있어야 한다.
- ai DB를 나중에 다른 인스턴스로 옮겨도 계약과 ID를 바꾸지 않는다.

## 실시간 후보 모델

~~~mermaid
erDiagram
    NOTE ||--o{ TRANSCRIPTION_SESSION : has
    TRANSCRIPTION_SESSION ||--o{ TRANSCRIPT_SEGMENT : produces
    TRANSCRIPTION_SESSION ||--o{ ANALYSIS_RUN : analyzed_by
    ANALYSIS_RUN ||--o{ LIVE_LINE : writes
    LIVE_LINE ||--o{ LINE_TRANSITION : changes
    LIVE_LINE ||--o{ LINE_EVIDENCE : supported_by
    TRANSCRIPT_SEGMENT ||--o{ LINE_EVIDENCE : anchors
    LIVE_LINE ||--o{ LINE_CLAIM : contains
    LIVE_LINE ||--o{ PERSON_MENTION : mentions
    LIVE_LINE ||--o{ EMITTED_EVENT : publishes
    LIVE_LINE ||--o{ HUMAN_CONFIRMATION : reviewed
    LINE_TRANSITION ||--o{ HUMAN_CONFIRMATION : reviewed
~~~

| 개념 | 핵심 데이터 | 규칙 |
|---|---|---|
| AnalysisRun | run ID, session ID, prompt hash, model·workflow revision, 시작·종료·실패 | 같은 입력도 run이 다르면 덮어쓰지 않음 |
| LiveLine | event ID, session line ID, run ID, kind, content, formation state, value, extra, sequence 범위 | 지속 정체는 event ID. 후보 lifecycle 유지 |
| LineTransition | event·segment ID, before/after content·state, change type, applied·reason | 모델 응답이 아니라 code diff가 생성 |
| LineEvidence | event·segment ID, role, origin, passage reference | 병합 묶음의 segment 전체 보존 |
| LineClaim | event ID, ordinal, subject·axis·value | axis 승격과 조회 가치 확인 전에는 graph node로 만들지 않음 |
| PersonMention | text span, proposed role, resolution | 실시간에는 account나 Person으로 자동 해소하지 않음 |
| EmittedEvent | ID, session·event ID, type, severity, payload, suppression | PRO-34 service feed 재생 원장. Viewer가 직접 소비하지 않으며 지식 정본도 아님 |
| HumanConfirmation | target kind·ID, verdict, editor, base revision, evidence IDs, prompt hash | 한 row가 한 번의 사람 행동 |

### 불변식

- event ID는 한 run 안에서 line을 식별한다. 다른 run의 line을 kind·본문 유사도로 자동 동일시하지 않는다.
- 알려지지 않은 ai 출력은 extra에 보존한다. 조회·제약·두 개 이상 run이라는 조건을 만족하면 정식 컬럼으로 이동한다.
- state는 명시적 철회 근거가 없으면 뒤로 가지 않는다.
- axis는 현재 parser의 정식 필드가 아니다. extra 관측과 fixture를 거쳐 승격하기 전에는 value overwrite guard가 구현됐다고 보지 않는다.
- transition은 근거 segment 없이 존재할 수 없다.
- confirmation은 현재 권한과 target base revision을 가진다.
- 같은 input ID·run ID·prompt hash·target revision 재시도는 하나로 수렴한다.

## 승인 회의 항목

~~~mermaid
erDiagram
    NOTE ||--o{ NOTE_ITEM : contains
    NOTE_ITEM ||--o{ NOTE_ITEM_EVIDENCE : evidenced_by
    TRANSCRIPT_SEGMENT ||--o{ NOTE_ITEM_EVIDENCE : anchors
    HUMAN_CONFIRMATION ||--o{ CONFIRMATION_EFFECT : applies
    NOTE_ITEM ||--o{ CONFIRMATION_EFFECT : affected
    NOTE_ITEM ||--o{ NOTE_RELATION : from_item
    NOTE_ITEM ||--o{ NOTE_RELATION : to_item
~~~

| 개념 | 역할 | 경계 |
|---|---|---|
| NoteItem | 사람이 확인한 회의 결과 항목 | 기존 meeting_items와 하나의 정본으로 통합 |
| NoteItemEvidence | 승인 항목과 전사·첨부 passage의 근거 | analysis run에 종속시키지 않음 |
| ConfirmationEffect | 사람 행동이 항목 생성·수정·기각에 미친 효과 | 멱등 재시도와 감사에 사용 |
| NoteRelation | 사람 또는 검증된 규칙으로 확정한 관계 | 자동 관계 실증 전에는 생성 범위를 넓히지 않음 |

사람이 줄을 확인했다고 모든 필드를 HUMAN_VERIFIED로 승격하지 않는다. 확인 범위와 수정 필드, 근거를 구분한다. DEFERRED는 승인도 기각도 아니다.

## 관계형 지식 그래프

ADR-0021에 따라 관계를 저장할 때 heymoa의 관계형 테이블을 사용한다. 그러나 최신 실험은 회의 안 자동 관계의 제품 이득을 아직 증명하지 못했다.

현재 허용하는 관계 재료:

- 항목에서 전사·첨부로 가는 근거
- 사용자 확인에서 항목·전이로 가는 효과
- 사람이 명시적으로 확인한 회의·항목 링크
- 실제 제품 질문과 사람 자료로 검증한 관계

현재 자동 생성하지 않는 것:

- 같은 회의에 있다는 이유만으로 만든 항목 간 관계
- 재사용되지 않는 subject node와 ABOUT
- 근거 공유만으로 만든 지식 계보
- ai 유사도만으로 만든 회의 간 LINKED_TO
- 관측되지 않은 SUPERSEDES

가변 깊이 탐색이 실제로 필요해지면 깊이 예산과 cycle guard를 둔 recursive CTE를 server DB에서 실행한다.

## ai 검색 투영

~~~mermaid
erDiagram
    SOURCE_REVISION ||--o{ TRANSCRIPT_CHUNK : projects
    SOURCE_REVISION ||--o{ KNOWLEDGE_CHUNK : projects
    TRANSCRIPT_CHUNK ||--o| CHUNK_EMBEDDING : may_have
    KNOWLEDGE_CHUNK ||--o| CHUNK_EMBEDDING : may_have
~~~

| 개념 | 필수 데이터 | 규칙 |
|---|---|---|
| SourceRevision | source type·ID, revision, operation, occurred time | upsert·delete 순서를 단조 적용 |
| TranscriptChunk | text, scope, segment IDs, revision, deleted flag | pg_trgm 원문 검색 계열 |
| KnowledgeChunk | 승인 항목 text, item ID·kind, scope, evidence IDs, revision, deleted flag | 후보와 분리한 승인 계열 |
| ChunkEmbedding | chunk ID, model revision, vector | pgvector 채택 전에는 필수 아님 |

ai 검색 row는 server DB join 없이 권한 필터와 citation 조립에 필요한 metadata를 스스로 가진다. server가 요청 scope를 확정하고 최종 반환 권한·삭제 상태를 다시 확인한다.

## 삭제

- note·session·segment 삭제는 관련 line, transition, evidence, emitted event, confirmation effect와 승인 항목 근거에 전파한다.
- 삭제가 시작되면 Viewer 재생, PRO-34 projection, 후처리, 검색에서 즉시 제외한다.
- ai DB에는 tombstone revision을 보내며 늦은 upsert가 삭제를 되돌리지 못한다.
- 감사 기록에는 본문을 복제하지 않고 주체·범위·시각·결과만 남긴다.

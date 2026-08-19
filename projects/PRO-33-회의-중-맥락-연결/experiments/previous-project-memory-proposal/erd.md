# PRO-33 데이터 모델과 DB 경계

갱신: 2026-08-19

> 상태: 목표 논리 모델. 연구 schema가 제품 RDS에 적용됐다는 뜻이 아니며, 구현 이슈에서 현재 migration과 대조해 물리 이름·type·enum을 확정한다. 아래 Mermaid 박스는 PRO-33이 새로 소유하는 테이블의 전체 컬럼을 나열한다. `meeting`, `note`, `artifact_passage`, 권한 테이블은 기존 정본을 FK/ID로 참조하며 이 프로젝트에서 재정의하지 않는다.

## 1. 소유 경계

```mermaid
flowchart LR
    subgraph PG["같은 PostgreSQL 18 인스턴스"]
        subgraph SDB["heymoa DB · server 정본"]
            T["전사 원본"] --> C["후보·전이·근거"]
            C --> H["사람 행동"]
            H --> G["승인 지식 그래프"]
            G --> O["projection outbox"]
        end
        subgraph ADB["heymoa_ai DB · ai projection"]
            P["text projection"] --> V["embedding"]
            P --> K["pg_trgm"]
            V --> R["pgvector"]
            K --> F["RRF"]
            R --> F
        end
    end
    O -. "self-contained revision event" .-> P
```

- DB 사이에 FK, view, cross-database join, 분산 transaction이 없다.
- `heymoa` DB가 승인·권한·삭제·관계의 정본이다.
- `heymoa_ai` DB는 source revision event로 재구축할 수 있는 파생 projection이다.
- ID는 UUID/TSID 같은 기존 전사 ID 정책을 따른다. 아래 `uuid`는 논리 type이며 실제 외부 ID type은 기존 ADR와 대조한다.

## 2. 전사와 실시간 후보

### 2.1 전체 ERD

```mermaid
erDiagram
    TRANSCRIPT_SEGMENT {
        uuid segment_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        bigint sequence
        int source_revision
        bigint start_ms
        bigint end_ms
        text text
        text speaker_label
        text finality
        boolean human_revised
        text deletion_state
        timestamptz occurred_at
        timestamptz recorded_at
    }
    CONTEXT_INPUT_BATCH {
        uuid input_batch_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        bigint first_sequence
        bigint last_sequence
        text merged_text
        text payload_hash
        timestamptz accepted_at
    }
    CONTEXT_INPUT_SEGMENT {
        uuid input_batch_id PK,FK
        uuid segment_id PK,FK
        int ordinal
    }
    CONTEXT_ANALYSIS_RUN {
        uuid run_id PK
        uuid input_batch_id FK
        uuid meeting_id FK
        uuid source_run_id FK
        bigint source_snapshot_revision
        bigint review_revision
        text run_type
        text status
        text idempotency_key
        text request_hash
        text prompt_hash
        text model_revision
        text workflow_revision
        int attempt
        text failure_code
        text failure_detail_code
        timestamptz started_at
        timestamptz finished_at
        timestamptz created_at
    }
    CONTEXT_LINE {
        uuid line_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        uuid opened_run_id FK
        text kind
        text content
        text formation_state
        text value
        jsonb extra
        bigint opened_sequence
        bigint last_sequence
        int revision
        int amendment_count
        boolean ever_presented
        uuid human_lock_confirmation_id
        timestamptz created_at
        timestamptz updated_at
    }
    CONTEXT_LINE_TRANSITION {
        uuid transition_id PK
        uuid line_id FK
        uuid run_id FK
        int delta_ordinal
        bigint sequence
        text change_type
        boolean applied
        text rejection_reason
        text from_state
        text to_state
        text from_content
        text to_content
        int base_revision
        int result_revision
        timestamptz created_at
    }
    POSTPROCESS_NODE_RESULT {
        uuid run_id PK,FK
        text node_name PK
        text status
        jsonb warnings
        text failure_code
        timestamptz started_at
        timestamptz finished_at
    }
    POSTPROCESS_DIFF {
        uuid postprocess_diff_id PK
        uuid run_id FK
        int diff_ordinal
        text change_scope
        uuid target_line_id FK
        jsonb before_value
        jsonb after_value
        text status
        text rejection_reason
        timestamptz created_at
    }
    CONTEXT_LINE_EVIDENCE {
        uuid line_evidence_id PK
        uuid line_id FK
        uuid transition_id FK
        uuid segment_id FK
        uuid artifact_passage_id
        text evidence_role
        text origin
        text evidence_group
        int source_revision
        timestamptz created_at
    }
    CONTEXT_PERSON_MENTION {
        uuid mention_id PK
        uuid line_id FK
        uuid segment_id FK
        int char_start
        int char_end
        text mention_text
        text mention_role
        text speaker_label
        text resolution_state
        uuid resolved_person_id
        int source_revision
        timestamptz created_at
        timestamptz resolved_at
    }
    MEETING_EVENT_LOG {
        uuid event_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        bigint event_sequence
        bigint previous_event_sequence
        text event_type
        text aggregate_type
        uuid aggregate_id
        int aggregate_revision
        uuid caused_by_transition_id FK
        uuid trigger_segment_id FK
        text severity_hint
        boolean suppressed
        uuid suppressed_by_event_id FK
        text dedup_key
        jsonb payload
        timestamptz committed_at
    }

    TRANSCRIPT_SEGMENT ||--o{ CONTEXT_INPUT_SEGMENT : INCLUDED_IN
    CONTEXT_INPUT_BATCH ||--|{ CONTEXT_INPUT_SEGMENT : CONTAINS
    CONTEXT_INPUT_BATCH ||--o{ CONTEXT_ANALYSIS_RUN : EXECUTED_AS
    CONTEXT_ANALYSIS_RUN ||--o{ CONTEXT_LINE : OPENS
    CONTEXT_ANALYSIS_RUN ||--o{ CONTEXT_LINE_TRANSITION : PRODUCES
    CONTEXT_ANALYSIS_RUN ||--o{ POSTPROCESS_NODE_RESULT : EXECUTES
    CONTEXT_ANALYSIS_RUN ||--o{ POSTPROCESS_DIFF : PROPOSES
    CONTEXT_LINE ||--|{ CONTEXT_LINE_TRANSITION : CHANGES
    CONTEXT_LINE ||--o{ CONTEXT_LINE_EVIDENCE : HAS
    CONTEXT_LINE_TRANSITION ||--o{ CONTEXT_LINE_EVIDENCE : ADDS
    TRANSCRIPT_SEGMENT ||--o{ CONTEXT_LINE_EVIDENCE : ANCHORS
    CONTEXT_LINE ||--o{ CONTEXT_PERSON_MENTION : MENTIONS
    TRANSCRIPT_SEGMENT ||--o{ CONTEXT_PERSON_MENTION : CONTAINS
    CONTEXT_LINE_TRANSITION ||--o{ MEETING_EVENT_LOG : CAUSES
```

### 2.2 컬럼·제약·인덱스

`TRANSCRIPT_SEGMENT`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `segment_id` | N | PK. STT final 원본 식별자 |
| `workspace_id`, `project_id`, `meeting_id` | N | 권한·삭제 scope. meeting FK는 server DB 내부 |
| `sequence` | N | 회의 내 단조 순서. UK `(meeting_id, sequence)` |
| `source_revision` | N | 전사 정정 revision, 0 이상 |
| `start_ms`, `end_ms` | N | 음성 시작·종료. `end_ms >= start_ms` |
| `text` | N | final 전사 원문 |
| `speaker_label` | Y | 화자 배치 전에는 null |
| `finality` | N | PRO-33은 `FINAL`만 소비 |
| `human_revised` | N | 사람 정정 여부 |
| `deletion_state` | N | `ACTIVE`, `DELETING`, `DELETED` |
| `occurred_at`, `recorded_at` | N | 발화 시각과 DB 기록 시각 |

인덱스: `(meeting_id, sequence)`, `(project_id, deletion_state, occurred_at)`, `(meeting_id, source_revision)`.

`CONTEXT_INPUT_BATCH`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `input_batch_id` | N | PK. AI 호출·재시도의 안정 입력 ID |
| scope 3필드 | N | segment scope와 일치 |
| `first_sequence`, `last_sequence` | N | 병합 범위, `last >= first` |
| `merged_text` | N | 호출에 사용한 정규화 text |
| `payload_hash` | N | 같은 ID의 다른 payload 거부 |
| `accepted_at` | N | server 수락 시각 |

UK `(meeting_id, first_sequence, last_sequence, payload_hash)`. `CONTEXT_INPUT_SEGMENT` PK `(input_batch_id, segment_id)`, UK `(input_batch_id, ordinal)`.

`CONTEXT_ANALYSIS_RUN`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `run_id` | N | PK |
| `input_batch_id` | 조건부 | LIVE일 때 필수, POSTPROCESS일 때 null |
| `meeting_id` | N | 회의 scope |
| `source_run_id`, `source_snapshot_revision` | 조건부 | POSTPROCESS일 때 둘 다 필수, 그 밖에는 null |
| `review_revision` | 조건부 | KNOWLEDGE_PROPOSAL일 때 필수, 그 밖에는 null |
| `run_type` | N | `LIVE`, `POSTPROCESS`, `KNOWLEDGE_PROPOSAL` |
| `status` | N | `RECEIVED`, `CONTEXT_BUILT`, `MODEL_CALLED`, `PARSED`, `APPLIED`, `PUBLISHED`, `FAILED`, `IGNORED_STALE` |
| `idempotency_key`, `request_hash` | N | 같은 키·같은 hash는 기존 결과, 같은 키·다른 hash는 충돌 |
| `prompt_hash`, `model_revision`, `workflow_revision` | N | 실행 계보 |
| `attempt` | N | 같은 run 정책 내 재시도 횟수 |
| `failure_code`, `failure_detail_code` | Y | 실패 시 본문 없는 유형 코드 |
| `started_at`, `created_at` | N | 시작·기록 시각 |
| `finished_at` | Y | 종료 전 null |

UK `(meeting_id, idempotency_key)`. LIVE 부분 UK `(input_batch_id, prompt_hash, model_revision, workflow_revision, attempt)`, POSTPROCESS 부분 UK `(source_run_id, source_snapshot_revision, prompt_hash, model_revision, workflow_revision, attempt)`, KNOWLEDGE_PROPOSAL 부분 UK `(meeting_id, review_revision, prompt_hash, model_revision, workflow_revision, attempt)`이다.

`POSTPROCESS_NODE_RESULT` PK `(run_id, node_name)`이고 node는 `REGRESS`, `REKIND`, `DERIVE`, `CHECK`; status는 `APPLIED`, `SKIPPED`, `FAILED`다. `failure_code`는 FAILED일 때만 필수이고 `finished_at`은 종료 상태에서 필수다. `POSTPROCESS_DIFF` UK `(run_id, diff_ordinal)`이고 status는 `PROPOSED`, `APPLIED`, `REJECTED`; `APPLIED`는 server 저장 경계에서만 설정한다. ADDITION이면 `target_line_id`와 `before_value`는 null이고 `after_value`는 필수다. 그 밖에는 target과 before/after가 필수다. 조회 인덱스는 `(run_id,status,diff_ordinal)`, `(target_line_id,created_at)`이다.

`CONTEXT_LINE`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `line_id` | N | PK. 회의 내 지속 후보 줄 ID |
| scope 3필드 | N | 조회·삭제 경계 |
| `opened_run_id` | N | 최초 생성 run |
| `kind` | N | `AGENDA`, `DECISION`, `ACTION_ITEM`, `QA`, `ISSUE`, `STATUS_REPORT`, `INSIGHT` |
| `content` | N | 현재 표시 문장 |
| `formation_state` | N | `PROPOSED`, `CONDITIONED`, `AGREED`, `WITHDRAWN` |
| `value` | Y | 일자·수치 등 추출값. 축 승격 전에는 단일 선택값 |
| `extra` | N | 미지 AI 필드, 기본 `{}` |
| `opened_sequence`, `last_sequence` | N | 첫·최종 근거 순서 |
| `revision` | N | 적용 성공할 때 1 증가 |
| `amendment_count` | N | `AMENDED` 적용 횟수 |
| `ever_presented` | N | 사람 화면 노출 여부 |
| `human_lock_confirmation_id` | Y | 사람 수정 후 늦은 AI 적용 방지 |
| `created_at`, `updated_at` | N | 기록 시각 |

인덱스: `(meeting_id, formation_state, opened_sequence)`, `(project_id, kind, updated_at)`. 현재 행은 전이 fold의 cache이며 불일치 시 transition을 우선한다.

`CONTEXT_LINE_TRANSITION`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `transition_id` | N | PK |
| `line_id`, `run_id` | N | 적용 대상·계보. 입력 batch나 원 live snapshot은 run에서 찾음 |
| `delta_ordinal` | N | run 응답 내 순서 |
| `sequence` | N | 원인 전사 마지막 sequence |
| `change_type` | N | `OPENED`, `STATE_ADVANCED`, `AMENDED`, `REAFFIRMED`, `WITHDRAWN` |
| `applied` | N | 거부 전이도 영구 보존 |
| `rejection_reason` | Y | `applied=false`일 때 필수 |
| `from_state`, `from_content` | Y | `OPENED`는 null |
| `to_state`, `to_content` | Y | 유효 출력. 완전 파싱 실패는 transition을 만들지 않음 |
| `base_revision`, `result_revision` | N | 낙관적 동시성. 거부면 같을 수 있음 |
| `created_at` | N | 기록 시각 |

UK `(run_id, delta_ordinal)`. CHECK: `result_revision >= base_revision`, `STATE_ADVANCED` 시 from/to state 필수. POSTPROCESS의 regress 추가도 `input_batch_id`가 없는 post run에 연결할 수 있다.

`CONTEXT_LINE_EVIDENCE`

| 컬럼 | null | 의미·제약 |
|---|---|---|
| `line_evidence_id` | N | PK |
| `line_id` | N | 후보 줄 |
| `transition_id` | Y | 특정 변경을 만든 근거 |
| `segment_id`, `artifact_passage_id` | 조건부 | 둘 중 하나만 non-null |
| `evidence_role` | N | `SUPPORTS`, `CONDITIONS`, `REFUTES`, `RETRACTS`, `REFERENCES` |
| `origin` | N | `AI`, `USER`, `SYSTEM` |
| `evidence_group` | Y | 제안·조건·합의 묶음 ID |
| `source_revision` | N | 원본 revision |
| `created_at` | N | 기록 시각 |

UK 부분 제약: `(line_id, segment_id, evidence_role, source_revision)`, `(line_id, artifact_passage_id, evidence_role, source_revision)`.

`CONTEXT_PERSON_MENTION`은 ERD의 모든 컬럼을 사용한다. `char_start/end`는 segment text 범위이고 `end >= start`; `resolution_state`는 `ABSENT`, `MENTION_ONLY`, `SPEAKER_BOUND`, `RESOLVED`; `RESOLVED`면 `resolved_person_id` 필수. 화자와 담당자를 자동 동일시하지 않는다.

`MEETING_EVENT_LOG`는 `(meeting_id, event_sequence)` UK, `(meeting_id, dedup_key)` 부분 UK를 가진다. `previous_event_sequence` 공백으로 gap을 판정하고, `suppressed=true`여도 원 transition을 삭제하지 않는다. payload는 projection용이며 지식 정본이 아니다.

## 3. 사람 행동과 승인 revision

```mermaid
erDiagram
    REVIEW_EFFECT_PROPOSAL {
        uuid proposal_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        uuid source_run_id FK
        uuid source_postprocess_diff_id FK
        int proposal_ordinal
        text target_type
        uuid target_id
        int base_revision
        text effect_type
        text proposal_hash
        jsonb proposed_value
        jsonb evidence_ids
        text status
        timestamptz created_at
        timestamptz superseded_at
    }
    HUMAN_CONFIRMATION {
        uuid confirmation_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        text target_type
        uuid target_id
        int base_revision
        uuid actor_user_id
        text verdict
        jsonb edited_fields
        text reason
        text idempotency_key
        text payload_hash
        text processing_state
        text failure_code
        timestamptz presented_at
        timestamptz decided_at
        timestamptz created_at
    }
    CONFIRMATION_EFFECT_SELECTION {
        uuid confirmation_id PK,FK
        uuid proposal_id PK,FK
        int ordinal
        jsonb edited_value
    }
    APPROVAL_REVISION {
        uuid approval_revision_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id FK
        bigint revision
        uuid confirmation_id FK
        uuid actor_user_id
        timestamptz applied_at
        timestamptz created_at
    }
    APPROVAL_EFFECT {
        uuid approval_effect_id PK
        uuid approval_revision_id FK
        int ordinal
        text effect_type
        uuid proposal_id FK
        uuid knowledge_item_id FK
        uuid relation_id FK
        uuid resolution_id FK
        uuid action_change_id FK
        uuid knowledge_evidence_id FK
        int target_revision
        jsonb before_value
        jsonb after_value
        timestamptz created_at
    }
    REVIEW_EFFECT_PROPOSAL ||--o{ CONFIRMATION_EFFECT_SELECTION : SELECTED_AS
    HUMAN_CONFIRMATION ||--o{ CONFIRMATION_EFFECT_SELECTION : SELECTS
    HUMAN_CONFIRMATION ||--o| APPROVAL_REVISION : APPLIES_AS
    APPROVAL_REVISION ||--|{ APPROVAL_EFFECT : CONTAINS
```

`REVIEW_EFFECT_PROPOSAL`은 `source_postprocess_diff_id`, `superseded_at`만 null을 허용한다. `source_run_id`는 KNOWLEDGE_PROPOSAL run이고 `proposal_ordinal`은 그 run 안에서 안정적이다. post diff에서 나온 제안만 `source_postprocess_diff_id`를 가진다. `target_type`은 `CONTEXT_LINE`, `LINE_TRANSITION`; `effect_type`은 `UPSERT_ITEM`, `UPSERT_RELATION`, `CREATE_DECISION_RESOLUTION`, `CREATE_ACTION_CHANGE`, `ADD_EVIDENCE`; `status`는 `PROPOSED`, `SUPERSEDED`, `SELECTED`, `REJECTED`. `proposal_hash`는 effect type·정규화된 제안값·정렬된 evidence ID의 hash다. UK `(source_run_id, proposal_ordinal)`, UK `(source_run_id, target_type, target_id, base_revision, effect_type, proposal_hash)`이고 조회 인덱스는 `(meeting_id, status, created_at)`이다.

`HUMAN_CONFIRMATION` UK `(actor_user_id, idempotency_key)`이며 같은 키에 다른 `payload_hash`를 거부한다. `target_type`은 `CONTEXT_LINE`, `LINE_TRANSITION`; `verdict`는 `CONFIRMED`, `EDITED`, `REJECTED`, `DEFERRED`. `edited_fields`는 EDITED일 때만 필수다. `processing_state`는 `PENDING`, `APPLIED`, `FAILED`; `failure_code`는 FAILED일 때만 non-null이다. 인덱스는 `(meeting_id, decided_at)`, `(processing_state, created_at)`이다.

`CONFIRMATION_EFFECT_SELECTION` PK `(confirmation_id, proposal_id)`, UK `(confirmation_id, ordinal)`이다. `edited_value`는 사용자가 proposal를 수정했을 때만 non-null이다. 선택된 proposal 목록과 수정값이 approval transaction의 입력을 고정한다.

`APPROVAL_REVISION` 전체 컬럼은 non-null이고 UK `(project_id, revision)`, UK `confirmation_id`다. 이 행은 승인 그래프·outbox·`HUMAN_CONFIRMATION.processing_state=APPLIED`와 같은 transaction에서만 생성한다. 적용 실패는 graph transaction을 rollback한 후 별도 transaction으로 confirmation의 `FAILED/failure_code`를 남기므로 확인되지 않은 revision 행이 남지 않는다.

`APPROVAL_EFFECT` UK `(approval_revision_id, ordinal)`, UK `(approval_revision_id, proposal_id)`다. `knowledge_item_id`, `relation_id`, `resolution_id`, `action_change_id`, `knowledge_evidence_id` 중 effect type에 해당하는 하나만 non-null이고 deferrable FK로 연결한다. `before_value`는 생성 효과일 때 null, `after_value`는 삭제 효과일 때 null이다. 효과 한 건을 사람 행동 한 건으로 중복 집계하지 않는다.

## 4. 승인 지식 그래프

### 4.1 노드·관계·근거 ERD

```mermaid
erDiagram
    KNOWLEDGE_ITEM {
        uuid knowledge_item_id PK
        uuid logical_id
        uuid workspace_id
        uuid project_id
        uuid origin_meeting_id FK
        uuid origin_note_id
        text item_type
        text title
        text content
        text lifecycle
        text verification_level
        text currency
        text dispute_state
        timestamptz occurred_at
        timestamptz effective_from
        timestamptz effective_to
        uuid approval_revision_id FK
        int item_revision
        uuid created_by_user_id
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    KNOWLEDGE_RELATION {
        uuid relation_id PK
        uuid workspace_id
        uuid project_id
        uuid from_item_id FK
        uuid to_item_id FK
        text relation_type
        boolean is_primary
        text lifecycle
        uuid approval_revision_id FK
        int relation_revision
        uuid created_by_user_id
        timestamptz created_at
        timestamptz deleted_at
    }
    KNOWLEDGE_EVIDENCE {
        uuid knowledge_evidence_id PK
        uuid knowledge_item_id FK
        uuid relation_id FK
        uuid resolution_id FK
        uuid action_change_id FK
        uuid segment_id FK
        uuid artifact_passage_id
        text evidence_role
        text evidence_group
        int source_revision
        uuid approval_revision_id FK
        uuid confirmed_by_user_id
        timestamptz created_at
        timestamptz deleted_at
    }
    DECISION_DETAIL {
        uuid knowledge_item_id PK,FK
        uuid subject_id FK
        text scope_key
        jsonb qualifiers
        text decided_value
        timestamptz valid_from
        timestamptz valid_to
    }
    DECISION_SUBJECT {
        uuid subject_id PK
        uuid workspace_id
        uuid project_id
        text predicate
        text scope_key
        jsonb qualifiers
        text canonical_key
        timestamptz created_at
    }
    DECISION_RESOLUTION {
        uuid resolution_id PK
        uuid workspace_id
        uuid project_id
        text resolution_type
        text scope_expression
        text reason
        uuid approval_revision_id FK
        uuid created_by_user_id
        timestamptz occurred_at
        timestamptz created_at
    }
    DECISION_RESOLUTION_LINK {
        uuid resolution_id PK,FK
        uuid decision_item_id PK,FK
        text link_role
        int ordinal
    }
    ACTION_ITEM_DETAIL {
        uuid knowledge_item_id PK,FK
        text action_state
        uuid current_assignee_person_id
        timestamptz due_at
        timestamptz completed_at
    }
    ACTION_ITEM_CHANGE {
        uuid change_id PK
        uuid action_item_id FK
        text change_type
        jsonb before_value
        jsonb after_value
        uuid approval_revision_id FK
        uuid changed_by_user_id
        timestamptz occurred_at
        timestamptz created_at
    }
    QUESTION_DETAIL {
        uuid knowledge_item_id PK,FK
        text question_state
        timestamptz answered_at
    }
    ANSWER_DETAIL {
        uuid knowledge_item_id PK,FK
        uuid question_item_id FK
        uuid answered_by_person_id
    }
    AGENDA_THREAD {
        uuid agenda_thread_id PK
        uuid workspace_id
        uuid project_id
        text title
        text status
        uuid approval_revision_id FK
        timestamptz created_at
        timestamptz closed_at
    }
    AGENDA_OCCURRENCE {
        uuid agenda_occurrence_id PK
        uuid agenda_thread_id FK
        uuid meeting_id FK
        int ordinal
        text live_state
        text outcome_state
        text origin
        uuid approval_revision_id FK
        timestamptz started_at
        timestamptz ended_at
        timestamptz created_at
    }
    AGENDA_OUTCOME {
        uuid agenda_occurrence_id PK,FK
        uuid knowledge_item_id PK,FK
        boolean is_primary
        uuid approval_revision_id FK
        timestamptz created_at
    }

    KNOWLEDGE_ITEM ||--o{ KNOWLEDGE_RELATION : FROM
    KNOWLEDGE_ITEM ||--o{ KNOWLEDGE_RELATION : TARGET
    KNOWLEDGE_ITEM ||--o{ KNOWLEDGE_EVIDENCE : EVIDENCED_BY
    KNOWLEDGE_RELATION ||--o{ KNOWLEDGE_EVIDENCE : EVIDENCED_BY
    DECISION_RESOLUTION ||--o{ KNOWLEDGE_EVIDENCE : EVIDENCED_BY
    ACTION_ITEM_CHANGE ||--o{ KNOWLEDGE_EVIDENCE : EVIDENCED_BY
    KNOWLEDGE_ITEM ||--o| DECISION_DETAIL : DECISION
    DECISION_SUBJECT ||--o{ DECISION_DETAIL : IDENTIFIES
    DECISION_RESOLUTION ||--|{ DECISION_RESOLUTION_LINK : LINKS
    KNOWLEDGE_ITEM ||--o{ DECISION_RESOLUTION_LINK : DECISION
    KNOWLEDGE_ITEM ||--o| ACTION_ITEM_DETAIL : ACTION
    KNOWLEDGE_ITEM ||--o{ ACTION_ITEM_CHANGE : CHANGES
    KNOWLEDGE_ITEM ||--o| QUESTION_DETAIL : QUESTION
    KNOWLEDGE_ITEM ||--o| ANSWER_DETAIL : ANSWER
    KNOWLEDGE_ITEM ||--o{ ANSWER_DETAIL : ANSWERED_BY
    AGENDA_THREAD ||--o{ AGENDA_OCCURRENCE : OCCURS_AS
    AGENDA_OCCURRENCE ||--o{ AGENDA_OUTCOME : HAS_OUTCOME
    KNOWLEDGE_ITEM ||--o{ AGENDA_OUTCOME : OUTCOME_OF
```

### 4.2 공통 제약

`KNOWLEDGE_ITEM`의 `logical_id + item_revision`은 UK다. `item_type`은 `DECISION`, `ACTION_ITEM`, `QUESTION`, `ANSWER`, `STATUS_REPORT`, `INSIGHT`; `lifecycle`은 `APPROVED`, `RETRACTED`; `verification_level`은 `BUNDLE_ACCEPTED`, `HUMAN_EDITED`, `HUMAN_VERIFIED`; `currency`는 `CURRENT`, `SUPERSEDED`, `RETRACTED`; `dispute_state`는 `NONE`, `OPEN`, `RESOLVED`다. 현재 행은 `(project_id, item_type, currency, deleted_at)`로 조회한다.

`KNOWLEDGE_RELATION`은 문장으로 읽히는 한 방향만 저장한다. UK `(from_item_id, to_item_id, relation_type, relation_revision)`. 허용 초기 관계는 `ABOUT`, `OUTCOME_OF`, `ANSWERED_BY`, `EVIDENCED_BY`이며 변경 이력이 필요한 결정·할 일은 사건 테이블을 쓴다.

`KNOWLEDGE_EVIDENCE`는 `knowledge_item_id`, `relation_id`, `resolution_id`, `action_change_id` 중 하나만 non-null이고 `segment_id`, `artifact_passage_id` 중 하나만 non-null이다. 승인 대상과 근거 종류별 부분 UK를 둔다. 원본 삭제 중에는 조회에서 즉시 제외한다.

`DECISION_SUBJECT` UK `(project_id, canonical_key)`. `canonical_key`는 predicate + scope + qualifiers의 정규화 값이며 `decided_value`를 포함하지 않는다. 값을 키에 넣으면 변경 전·후를 같은 주제로 비교할 수 없다.

`DECISION_RESOLUTION.resolution_type`은 `SUPERSEDES`, `PARTIALLY_SUPERSEDES`, `COEXISTS`, `RETRACTS`, `REAFFIRMS`; link role은 `NEW_DECISION`, `AFFECTS_PREVIOUS`다. 하나의 resolution은 각 role을 최소 하나씩 가진다. 현재 결정은 승인 사건을 fold해 구하며 검색 점수로 추측하지 않는다.

`ACTION_ITEM_CHANGE.change_type`은 `CREATED`, `CONTENT_CHANGED`, `ASSIGNEE_CHANGED`, `DUE_CHANGED`, `STATE_CHANGED`, `CANCELLED`, `EXTERNAL_SIGNAL`. UK `(action_item_id, approval_revision_id, change_type)`. current detail은 change fold의 cache다.

`QUESTION_DETAIL.question_state`는 `UNANSWERED`, `PARTIALLY_ANSWERED`, `ANSWERED`, `CLOSED`. 답이 없어도 정상이다. `AGENDA_OCCURRENCE` UK `(meeting_id, ordinal)`이며 `live_state`와 `outcome_state`를 하나의 enum으로 합치지 않는다. `AGENDA_OUTCOME` PK `(agenda_occurrence_id, knowledge_item_id)`이고 한 item의 `is_primary=true`는 하나만 허용한다.

### 4.3 null·FK·인덱스 완결 규칙

아래에 null로 적은 컬럼을 제외한 ERD 컬럼은 모두 non-null이다. 모든 `approval_revision_id`는 `APPROVAL_REVISION.approval_revision_id`를 참조하고 같은 `project_id`를 가지는지 transaction에서 검사한다.

| 테이블 | null 허용 | 핵심 인덱스·제약 |
|---|---|---|
| `KNOWLEDGE_ITEM` | `origin_note_id`, `effective_from`, `effective_to`, `updated_at`, `deleted_at` | UK `(logical_id, item_revision)`; `(project_id,item_type,currency,deleted_at)`; 회의 유래는 `origin_meeting_id` 필수 |
| `KNOWLEDGE_RELATION` | `deleted_at` | UK `(from_item_id,to_item_id,relation_type,relation_revision)`; self edge 금지; 두 item의 project 일치 |
| `KNOWLEDGE_EVIDENCE` | 네 target FK 중 세 개, 두 source FK 중 하나, `evidence_group`, `deleted_at` | `num_nonnulls(targets)=1`, `num_nonnulls(sources)=1`; source/role/revision 부분 UK |
| `DECISION_DETAIL` | `valid_from`, `valid_to` | PK/FK `knowledge_item_id`; item type DECISION 검사 |
| `DECISION_RESOLUTION` | 없음 | `(project_id,occurred_at)`; 최소 NEW 1개+AFFECTS_PREVIOUS 1개 |
| `ACTION_ITEM_DETAIL` | `current_assignee_person_id`, `due_at`, `completed_at` | PK/FK; COMPLETED이면 `completed_at` 필수 |
| `ACTION_ITEM_CHANGE` | `before_value`(생성), `after_value`(삭제) | UK `(action_item_id,approval_revision_id,change_type)`; `(action_item_id,occurred_at)` |
| `QUESTION_DETAIL` | `answered_at` | ANSWERED이면 `answered_at` 필수 |
| `ANSWER_DETAIL` | `answered_by_person_id` | question FK 필수 |
| `AGENDA_THREAD` | `closed_at` | `(project_id,status,created_at)` |
| `AGENDA_OCCURRENCE` | `started_at`, `ended_at` | UK `(meeting_id,ordinal)`; `(agenda_thread_id,meeting_id)` |
| `AGENDA_OUTCOME` | 없음 | PK `(agenda_occurrence_id,knowledge_item_id)`; primary 부분 UK |

## 5. projection outbox과 AI DB

```mermaid
erDiagram
    SEARCH_PROJECTION_OUTBOX {
        uuid outbox_id PK
        uuid workspace_id
        uuid project_id
        text source_type
        uuid source_id
        bigint source_revision
        text operation
        jsonb payload
        text payload_hash
        text status
        int attempt_count
        timestamptz next_attempt_at
        timestamptz created_at
        timestamptz published_at
    }
    SEARCH_PROJECTION {
        uuid projection_id PK
        uuid workspace_id
        uuid project_id
        uuid meeting_id
        text source_type
        uuid source_id
        bigint source_revision
        text kind
        text title
        text search_text
        jsonb citation_ids
        text deletion_state
        timestamptz occurred_at
        timestamptz source_updated_at
        timestamptz indexed_at
        timestamptz deleted_at
    }
    SEARCH_EMBEDDING {
        uuid projection_id PK,FK
        text embedding_model
        text embedding_revision
        int embedding_dimension
        vector embedding
        text content_hash
        timestamptz embedded_at
    }
    PROJECTION_APPLY_LOG {
        uuid apply_id PK
        text source_type
        uuid source_id
        bigint source_revision
        text operation
        text payload_hash
        text status
        text failure_code
        int attempt_count
        timestamptz received_at
        timestamptz applied_at
    }
    SEARCH_PROJECTION ||--o| SEARCH_EMBEDDING : EMBEDDED_AS
```

### 5.1 server outbox

`SEARCH_PROJECTION_OUTBOX` UK `(source_type, source_id, source_revision, operation)`. `operation`은 `UPSERT`, `DELETE`; `status`는 `PENDING`, `PUBLISHED`, `FAILED`. payload는 text, scope, kind, citation IDs, deletion state를 포함하며 AI DB join을 요구하지 않는다. 그래프 revision과 outbox는 같은 server transaction에서 커밋한다.

### 5.2 AI projection

`SEARCH_PROJECTION` UK `(source_type, source_id)`. 현재보다 낮은 `source_revision`은 무시하고, 같은 revision에 다른 payload hash는 충돌로 거부한다. `source_type`은 `APPROVED_KNOWLEDGE`, `TRANSCRIPT`; 두 계열은 필터로 분리한다. 승인 전 후보는 들어오지 않는다.

키워드 인덱스: `search_text gin_trgm_ops` 또는 실측 후 GiST/GIN 선택. 벡터 인덱스: pgvector HNSW/IVFFlat 선택은 실제 규모·write/read 비율를 측정한 후 구현 spec에서 확정한다. vector 차원은 model이 확정되기 전에 숫자를 지어내지 않는다. `embedding_dimension` 값과 실제 vector 차원은 반드시 일치한다.

`PROJECTION_APPLY_LOG`의 모든 컬럼은 non-null이다. 단 `failure_code`, `applied_at`은 각각 실패 또는 적용 전에 null이다. UK `(source_type, source_id, source_revision, operation)`. `status`는 `RECEIVED`, `APPLIED`, `IGNORED_STALE`, `FAILED`. DELETE revision 이후의 낮은 UPSERT는 `IGNORED_STALE`다.

### 5.3 null·상태·인덱스

| 테이블 | null 허용 | 상태 규칙·조회 인덱스 |
|---|---|---|
| `SEARCH_PROJECTION_OUTBOX` | `next_attempt_at`, `published_at` | PUBLISHED면 `published_at` 필수, 재시도 예정이면 `next_attempt_at` 필수; `(status,next_attempt_at,created_at)` |
| `SEARCH_PROJECTION` | `meeting_id`, `kind`, `title`, `search_text`, `occurred_at`, `deleted_at` | ACTIVE면 `search_text` 필수·`deleted_at` null, DELETED면 `deleted_at` 필수; `(workspace_id,project_id,source_type,deletion_state)`, trigram index |
| `SEARCH_EMBEDDING` | 없음 | `embedding_dimension`과 vector 차원 일치; `(embedding_model,embedding_revision)`와 선택한 vector index |
| `PROJECTION_APPLY_LOG` | `failure_code`, `applied_at` | FAILED면 failure 필수, APPLIED면 applied 시각 필수; `(status,received_at)` |

## 6. RRF는 저장 모델이 아니다

RRF 점수는 질의마다 계산하는 파생값이므로 지식 정본 테이블을 만들지 않는다.

```text
rrf(source) = keyword lane에 있으면 1 / (k + keyword_rank)
            + vector lane에 있으면 1 / (k + vector_rank)
```

응답에는 `source_id`, `source_revision`, `keyword_rank?`, `vector_rank?`, `rrf_score`, `citation_ids`를 담는다. 운영 관측이 필요하면 본문 없이 query trace ID, lane 지연, 후보 수, degraded 여부만 telemetry에 남긴다.

## 7. 삭제·재구축 불변식

1. server가 삭제를 시작하면 원본·후보·승인 조회에서 즉시 제외한다.
2. 더 높은 DELETE revision을 outbox로 보낸다.
3. AI DB는 projection을 tombstone하고 낮은 UPSERT를 거부한다.
4. 챗봇 반환 직전 server가 source ID batch를 재검사한다.
5. AI DB 전체 재구축은 server의 현재 승인 revision·확정 전사만 순서대로 재생한다. 기존 AI DB를 정본으로 사용하지 않는다.

# APP-570 이 바꾸는 표

검토용이다. 열 이름은 spec 의 결정을 그리기 위한 것이고 정본은 마이그레이션 파일이다. 바뀌지
않는 열(created_at·updated_at, 교환 원문 TEXT)은 생략했다. `dev` 에 이미 있는 표는 참조 대상으로만
나온다.

## 승인 지식과 계보

```mermaid
erDiagram
    projects ||--o{ approved_knowledge_items : ""
    projects ||--o{ approved_knowledge_relations : ""
    projects ||--o{ approved_knowledge_evidence : ""
    projects ||--o{ meeting_approvals : ""
    notes ||--o{ meeting_approvals : "RESTRICT"
    notes ||--o{ approved_knowledge_evidence : "RESTRICT"
    transcript_segments ||--o{ approved_knowledge_evidence : "RESTRICT"
    proposals |o--o{ approved_knowledge_evidence : "proposal_id + proposal_revision, RESTRICT"

    meeting_approvals ||--o{ meeting_approval_items : "CASCADE"
    meeting_approvals ||--o{ approved_knowledge_item_revisions : "approval_id"
    meeting_approvals ||--o{ approved_knowledge_relations : "approval_id"
    meeting_approvals ||--o{ approved_knowledge_evidence : "approval_id"
    meeting_approvals |o--o| meeting_reviews : "approval_id"

    approved_knowledge_items ||--o{ approved_knowledge_item_revisions : "CASCADE"
    approved_knowledge_items ||--o{ approved_knowledge_item_evidence : "CASCADE"
    approved_knowledge_items ||--o{ approved_knowledge_relations : "source_item_id"
    approved_knowledge_items ||--o{ approved_knowledge_relations : "target_item_id"
    approved_knowledge_items ||--o{ meeting_approval_items : "item_id"
    approved_knowledge_item_revisions ||--o{ approved_knowledge_item_revision_evidence : "CASCADE"
    approved_knowledge_relations ||--o{ approved_knowledge_relation_evidence : "CASCADE"
    approved_knowledge_evidence ||--o{ approved_knowledge_item_evidence : "RESTRICT"
    approved_knowledge_evidence ||--o{ approved_knowledge_relation_evidence : "RESTRICT"
    approved_knowledge_evidence ||--o{ approved_knowledge_item_revision_evidence : "RESTRICT"

    approved_knowledge_items {
        varchar id PK
        varchar project_id FK
        bigint revision
        varchar kind "ck"
        text content
        boolean current
        varchar task_status "ck, ACTION_ITEM 만"
        text assignee_text
        text due_text
    }
    approved_knowledge_item_revisions {
        varchar id PK
        varchar item_id FK
        bigint revision "uk (item_id, revision)"
        varchar approval_id FK
        varchar kind "ck"
        text content
        boolean current
        varchar task_status "ck"
        text assignee_text
        text due_text
    }
    approved_knowledge_relations {
        varchar id PK
        varchar project_id FK
        varchar approval_id FK
        varchar source_item_id FK "idx (project_id, source_item_id)"
        bigint source_revision
        varchar target_item_id FK "idx (project_id, target_item_id)"
        bigint target_revision
        text kind
        text label
        bigint definition_version
        text reason
        text conditions
        boolean current
    }
    approved_knowledge_evidence {
        varchar id PK
        varchar project_id FK
        varchar approval_id FK
        varchar note_id FK
        varchar segment_id FK
        text text
        varchar proposal_id FK "둘 다 NULL 또는 둘 다 채움"
        bigint proposal_revision
    }
    approved_knowledge_item_evidence {
        varchar item_id PK, FK
        varchar evidence_id PK, FK
    }
    approved_knowledge_relation_evidence {
        varchar relation_id PK, FK
        varchar evidence_id PK, FK
    }
    approved_knowledge_item_revision_evidence {
        varchar revision_id PK, FK
        varchar evidence_id PK, FK
    }
    meeting_approvals {
        varchar id PK "요청 ID"
        varchar project_id FK
        varchar note_id FK "uk"
        varchar approved_by FK
        bigint approval_version
        text request_body
    }
    meeting_approval_items {
        varchar approval_id PK, FK
        varchar review_item_id PK, FK
        bigint review_item_revision
        varchar item_id FK
        bigint item_revision
    }
```

## 검토본

```mermaid
erDiagram
    notes ||--o| meeting_reviews : "CASCADE, uk note_id"
    meeting_reviews ||--o{ meeting_review_items : "CASCADE"
    meeting_review_items ||--o{ meeting_review_item_citations : "CASCADE"
    transcript_segments ||--o{ meeting_review_item_citations : "RESTRICT"
    proposals |o--o{ meeting_review_items : "proposal_id + proposal_revision"

    meeting_reviews {
        varchar id PK
        varchar note_id FK
        bigint revision
        varchar approval_id FK
    }
    meeting_review_items {
        varchar item_id PK
        varchar review_id FK
        bigint revision
        varchar kind "ck"
        text content
        boolean included
        varchar proposal_id "둘 다 NULL 또는 둘 다 채움"
        bigint proposal_revision
        varchar authored_by_user_id
        boolean edited
        text assignee_text
        text due_text
    }
    meeting_review_item_citations {
        varchar item_id PK, FK
        varchar segment_id PK, FK
        varchar role PK "ck"
    }
```

## 요약과 분석 요청

```mermaid
erDiagram
    projects ||--o| project_concept_summaries : "CASCADE"
    projects ||--o{ project_analysis_requests : "CASCADE"
    notes |o--o{ project_analysis_requests : "CASCADE, COMPARISON 만"
    meeting_reviews |o--o{ project_analysis_requests : "CASCADE, COMPARISON 만"
    project_analysis_requests |o--o| project_concept_summaries : "generation_request_id"
    project_analysis_requests |o--o| project_concept_summaries : "success_request_id"
    project_analysis_requests ||--o{ project_summary_statements : "CASCADE"
    project_summary_statements ||--o{ project_summary_statement_sources : "CASCADE"
    project_summary_statement_sources ||--o{ project_summary_statement_source_evidence : "CASCADE"
    approved_knowledge_evidence ||--o{ project_summary_statement_source_evidence : "RESTRICT"
    approved_knowledge_items |o--o{ project_summary_statement_sources : "item_id, APPROVED 만"

    project_concept_summaries {
        varchar project_id PK, FK
        varchar status "ck"
        varchar generation_request_id FK
        text generation_error_code
        text generation_unavailable_reason
        varchar success_request_id FK
        text success_result_version
        text success_criteria
    }
    project_analysis_requests {
        varchar id PK
        varchar project_id FK
        varchar requested_by
        varchar purpose "ck"
        bigint description_revision
        bigint approval_version
        varchar note_id FK "ck: COMPARISON 일 때만 셋 채움"
        varchar review_id FK
        bigint review_revision
        varchar run_id "uk (NULL 제외)"
        text input_version
    }
    project_summary_statements {
        varchar id PK
        varchar request_id FK
        varchar section "ck"
        text title
        text explanation
    }
    project_summary_statement_sources {
        varchar id PK
        varchar statement_id FK
        varchar type "ck"
        bigint revision "DESCRIPTION 의 설명 판"
        varchar item_id FK
        bigint item_revision
    }
    project_summary_statement_source_evidence {
        varchar source_id PK, FK
        varchar evidence_id PK, FK
    }
```

## 화자 매핑과 회의 분석 요청

```mermaid
erDiagram
    diarization_jobs ||--o{ diarization_segment_mappings : "CASCADE"
    transcript_segments ||--o{ diarization_segment_mappings : "CASCADE"
    notes ||--o{ meeting_analysis_requests : "CASCADE"

    diarization_jobs {
        varchar id PK
        timestamp mapped_at "NULL 이면 처리 출처 부재"
    }
    diarization_segment_mappings {
        varchar job_id PK, FK
        varchar segment_id PK, FK
        text speaker_label "NULL 허용"
    }
    meeting_analysis_requests {
        varchar id PK
        varchar note_id FK
        varchar requested_by
        varchar run_id "uk (NULL 제외)"
        text input_version
        timestamp created_at "TIMESTAMP(6)"
    }
```

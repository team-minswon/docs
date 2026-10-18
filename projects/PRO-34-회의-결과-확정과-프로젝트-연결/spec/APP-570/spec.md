# PRO-34 스키마의 관례 통일과 JSONB 참조 해체

> PRO-34 가 만든 열두 마이그레이션이 하나로 합쳐지고, 서버가 파싱하던 JSONB·배열이 전부 열과 표로 풀리며, 그 위의 엔티티·DAO·fixture 가 같이 바뀐다. 계약은 회의 삭제의 409 하나 외에 그대로다.

- 이슈: [APP-570](https://linear.app/minswon/issue/APP-570)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 `DELETE /v1/notes/{noteId}` 에 409 응답 하나 추가. 나머지 경로·스키마는 바이트 동일
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml` (요약·비교 callback 의 결과 모양은 AI 소유. 저장 구조를 바꿔도 수신 모양은 그대로다) · [APP-460 spec](../APP-460/spec.md) · [APP-462 spec](../APP-462/spec.md) (두 spec 이 정한 의미는 유지하고 저장 구조만 바꾼다)
- 읽은 문서: docs `origin/main @ a85a469`, `origin/docs/pro-34/specs @ d62753f`, server `pro-34/회의-결과-확정과-프로젝트-연결 @ ccabe215`, Linear APP-570 본문과 `/moa:decide spec` 세션의 결정

## 문제

server `pro-34` 브랜치의 V46~V57 열두 파일은 아직 `dev` 에 없고, `dev` 의 V1~V45 가 지켜 온 관례와 어긋난다. `ccabe215` 의 열두 파일을 합쳐 셌다.

| 어긋남 | 실측 |
|---|---|
| 이름 없는 제약 | `REFERENCES`·`CHECK` 26곳 중 `CONSTRAINT` 이름이 있는 것 7곳. V1~V45 는 `pk_`·`fk_`·`uk_`·`ck_` 를 전부 붙인다 |
| 시각 정밀도 | `meeting_analysis_requests`·`meeting_reviews` 의 created/updated 4열이 `TIMESTAMP(3)`. 나머지 표와 V1~V45 는 `TIMESTAMP(6)` |
| CHECK 없는 enum 열 | `approved_knowledge_items.kind`, `project_concept_summaries.status`, `project_analysis_requests.purpose`, `approved_knowledge_item_revisions.kind` |
| 서버가 파싱하는 JSONB | 8열 — `diarization_jobs.mapping_result`, `meeting_reviews.items`, `approved_knowledge_relations.source`·`target`, `approved_knowledge_evidence.original_proposal_ref`, `project_concept_summaries.generation`·`last_success`, `approved_knowledge_item_revisions.snapshot`, `meeting_approvals.result` |
| 배열 열 | `approved_knowledge_items.evidence_ids`, `approved_knowledge_relations.evidence_ids` (`TEXT[]`). 근거 표로 FK 를 걸 수 없다 |
| 뒤 파일이 앞 파일을 고침 | V50 이 V48 의 인덱스를, V54 가 V52·V53 의 FK 를, V55 가 V53 에 열을 더한다. 미배포 표를 세 번 고친 흔적이다 |

JSONB 안의 참조는 FK 가 없어서 DB 가 지켜 주지 않는다. 그래서 `ReadProjectKnowledgeHandler` 가 조회할 때마다 프로젝트의 항목·관계·근거를 전부 읽어 근거 ID 존재, 관계 끝점 존재, 노트 소속, 전사 원문 일치, 원본 명제 판 존재를 메모리에서 대조한다. 항목이 늘수록 조회 한 번의 비용이 프로젝트 크기에 비례해 커진다. 짐작이 아니라 코드 그대로다.

`project/infra/ai/ProjectApprovalEffectsReader` 는 main 에서 부르는 곳이 없고 자기 테스트만 있다.

`DeleteNoteService` 는 노트 삭제를 FK 에 맡긴다. 승인 근거와 승인 기록의 `note_id` 는 CASCADE 없이 참조하므로 승인이 난 회의를 지우면 FK 오류가 500 으로 나간다.

## 설계

### 마이그레이션 하나

V46~V57 을 지우고 `V46__pro_34_meeting_results_and_project_knowledge.sql` 하나로 대체한다. 번호는 `origin/dev` 최댓값 V45 다음이고, 파일 안에서 표는 처음부터 최종 모양으로 만든다. 뒤에서 고치는 `ALTER` 는 두지 않는다.

관례는 V1~V45 그대로다. 제약은 전부 `pk_`·`fk_`·`uk_`·`ck_` 이름을 붙이고 인덱스는 `idx_`, 시각은 `TIMESTAMP(6) WITH TIME ZONE`, TSID 는 `VARCHAR(13)`, enum 열은 `VARCHAR(n)` 과 값 집합 `ck_` CHECK, 자식 표의 FK 는 `ON DELETE CASCADE`. 파일 머리에 결정과 이유를 적고 되돌리기 절을 둔다. 되돌리기는 표 전체 DROP 이다 — 기존 행을 덮는 문장이 없다.

`transcript_analysis_runs.completion_order` (V47) 와 `projects.description_revision`·`approval_version` (V51) 처럼 기존 표에 열을 더하는 것도 같은 파일에 들어간다. V1~V45 파일은 손대지 않는다.

### 표 구조

바뀌는 표와 관계는 [`docs/domain-erd.md`](docs/domain-erd.md) 에 그렸다. 글로는 결정만 적는다.

**관계 끝점.** `approved_knowledge_relations` 의 `source`·`target` JSONB 는 `source_item_id`·`source_revision`·`target_item_id`·`target_revision` 네 열이 된다. 두 `item_id` 는 `approved_knowledge_items` 로 FK 를 걸고, `(project_id, source_item_id)`·`(project_id, target_item_id)` 인덱스를 둔다. APP-568 의 끝점 확장 조회가 이 인덱스를 탄다. `KnowledgeReference` 는 `@Embeddable` 이 되어 두 자리에 열 이름만 바꿔 얹힌다.

**근거 출처.** `approved_knowledge_evidence.original_proposal_ref` JSONB 는 `proposal_id`·`proposal_revision` 두 열이 된다. 둘 다 NULL 이거나 둘 다 채워진다는 CHECK 를 두고, `(proposal_id, proposal_revision)` 은 `proposals` 의 UNIQUE 로 FK 를 건다. 원장 판이 사라지면 근거가 남을 수 없으니 이 FK 는 RESTRICT 다. 엔티티는 `proposal/domain/ProposalKey` 를 열 이름만 바꿔 재사용한다.

**목록 참조는 조인 표.** `TEXT[]` 두 열은 `approved_knowledge_item_evidence`·`approved_knowledge_relation_evidence` 로, 검토 항목의 인용은 `meeting_review_item_citations` 로 간다. 조인 표는 부모로 CASCADE, 근거·전사로 RESTRICT 다. 순서 열은 두지 않는다 — 목록의 순서는 사실이 아니고, 응답과 재전송 대조는 ID 오름차순으로 항상 같게 낸다. TSID 는 시간순이라 저장 순서와 실질적으로 같다. 엔티티는 `@ElementCollection` 에 순서 열 없이 얹는다. 변경 시 Hibernate 가 조인 행을 지우고 다시 넣는 비용은 목록이 짧아(승인 한 번의 근거 수) 받는다.

**검토 항목.** `meeting_reviews.items` JSONB 는 `meeting_review_items` 표가 된다. PK 는 서버가 발급한 `item_id` 그대로이고 `review_id` 로 CASCADE 다. 열은 `MeetingReviewItem` 의 필드 그대로 — revision, kind, content, included, `proposal_id`·`proposal_revision`(원본 명제, 둘 다 NULL 이거나 둘 다 채움), authored_by_user_id, edited, assignee_text, due_text. 인용은 위 조인 표다. 행은 `MeetingReviewItemRecord` 엔티티이고 `MeetingReview` 가 소유한다. 밖으로는 값 `MeetingReviewItem` 이 그대로 나가므로 서비스·응답·승인 핸들러는 바뀌지 않는다. `add`·`replace`·`approve` 의 의미와 판 규칙은 APP-460 spec 그대로다. `MeetingReviewSnapshot` 은 지금처럼 항목을 복사해 들고 나가며 트랜잭션 밖에서 읽어도 인용까지 채워져 있어야 한다.

**항목 이력.** `approved_knowledge_item_revisions.snapshot` JSONB 는 `approved_knowledge_items` 와 같은 값 열(content, current, task_status, assignee_text, due_text)이 되고 근거는 `approved_knowledge_item_revision_evidence` 조인 표다. 지금은 변경 직전 값만 잡지만 이제는 **모든 판을 쓴다** — 생성 때 1판, 갱신 때마다 새 판. `(item_id, revision)` UNIQUE 는 그대로다. 최신 판의 값이 항목 표와 이력 표에 둘 다 있게 되는데, 항목 표는 현재 값의 조회 자리이고 이력 표는 판의 기록 자리라 역할이 다르다. APP-568 의 형제인 판 이력 조회가 이력 표만 읽으면 된다.

**승인 계보.** `meeting_approvals.result` JSONB 는 없어진다. `approval_version` 은 열이 되고, 검토 항목 → 승인 항목 대응은 `meeting_approval_items(approval_id, review_item_id, review_item_revision, item_id, item_revision)` 표가 된다. 관계·근거·항목 판은 자기를 만든 승인을 `approval_id` NOT NULL 로 가리킨다. 항목 표 자체에는 `approval_id` 를 두지 않는다 — 1판의 `approval_id` 가 그 사실이고 두 곳에 쓰면 두 벌이다. 관계·근거·항목 판이 승인 행을 FK 로 가리키므로 승인 행을 먼저 만든다. `RecordMeetingApprovalHandler` 가 행을 만들고 쓰기 람다에 그 ID 를 넘긴 뒤 돌아온 대응을 적고 검토본을 얼린다 — 호출 하나라 대응 없는 승인 행이 남을 수 없다. 재전송 응답(`MeetingApprovalResult`)은 승인 행 + 승인 항목 표 + `approval_id` 로 고른 관계·근거를 ID 오름차순으로 모아 만든다(`MeetingApprovalResultQueryDao`). 최초 응답도 같은 조립을 쓴다. 두 경로가 같은 모양을 내야 재전송 대조가 맞는다.

**요약.** `project_concept_summaries.generation`·`last_success` JSONB 는 스칼라 열이 된다. 진행 중 요청은 `generation_request_id`(FK `project_analysis_requests`)·`generation_error_code`·`generation_unavailable_reason`, 마지막 성공은 `success_request_id`(FK)·`success_result_version`·`success_criteria`. 요청의 설명 판·승인 판·run·input version 은 요청 행에 이미 있어 다시 쓰지 않는다. 문장은 `project_summary_statements(id, request_id, section, title, explanation)`, 문장의 출처는 `project_summary_statement_sources(id, statement_id, type, revision, item_id, item_revision)`, 출처의 근거는 `project_summary_statement_source_evidence(source_id, evidence_id)` 다. 문장이 **요청**에 매달리므로 새 성공이 와도 이전 문장을 지우지 않는다 — 그 요청의 결과라는 사실은 그대로다. 요약 행의 `success_request_id` 가 어느 요청의 문장이 현재인지 가리킨다. `ProjectConceptSummary` 의 `begin`·`succeed`·`fail`·`unavailable` 의 상태 규칙은 그대로이고, 요청 판을 요청 행이 가지므로 판 대조는 요청 ID 대조로 준다. 읽기는 `ProjectConceptSummaryQueryDao` 가 요약 행·요청 행·문장 표를 합쳐 값으로 낸다.

**화자 매핑.** `diarization_jobs.mapping_result` JSONB 는 `diarization_segment_mappings(job_id, segment_id, speaker_label)` 표가 된다. PK `(job_id, segment_id)`, 잡으로 CASCADE, 전사로 CASCADE(전사가 지워지면 매핑도 의미가 없다). 지금 코드가 "null 은 처리 출처 부재, 빈 목록은 검사한 전사가 없음" 을 가르는데 표는 빈 것과 없는 것을 못 가르므로 `diarization_jobs.mapped_at TIMESTAMP(6)` 열을 더한다. `completeMapping` 이 찍고 `awaitReview` 가 지운다. `MeetingAnalysisSourceQueryDaoImpl` 은 `mapped_at` 이 있고 결과가 SUCCEEDED 일 때만 매핑을 읽는다.

**나머지 열.** `meeting_reviews.approval_request_id` 는 `approval_id` 로 이름을 바꾸고 FK 를 붙인다. `project_analysis_requests` 의 `note_id`·`review_id` 는 각각 `notes`·`meeting_reviews` 로 CASCADE FK 를 걸고, purpose 가 COMPARISON 일 때만 셋이 채워진다는 도메인 `init` 규칙을 CHECK 로도 둔다. enum 열 넷과 새 enum 열(citation role, summary section, source type)에 값 집합 CHECK 를 건다. 값 집합은 각 Kotlin enum 이 정본이다.

**남는 JSONB.** 서버가 해석하지 않는 값만 남는다. 이 범위에서는 없다. `*_requests.request_body`·`callback_body`, `meeting_approvals.request_body` 는 교환 원문이라 TEXT 그대로다.

**DB 제약은 참조와 유일성까지.** PK·FK·UNIQUE 만 둔다. enum 값 집합, 판 > 0, 종류별 필수 열 같은 값 규칙은 도메인이 지키고 CHECK 로 다시 걸지 않는다 — 쓰기마다 붙는 연산이고 규칙이 바뀌면 마이그레이션이 하나 더 생긴다.

승인 항목의 값(`ApprovedKnowledgeItemValues`)에서 근거는 `Set` 이다. 순서가 사실이 아니므로 판이 실제로 바뀌었는지 비교할 때 정렬을 맞출 일이 없다.

### 읽기 전략

컬렉션은 JPA 기본대로 LAZY 다. 화면·AI 조회는 엔티티를 올리지 않고 Querydsl 로 열을 읽어 값으로 조립한다 — 조인 표는 컬렉션 조인 한 번으로 묶어 읽는다(`ProjectKnowledgeQueryDaoImpl`·`MeetingApprovalResultQueryDaoImpl`·`ProjectConceptSummaryQueryDaoImpl`·`MeetingAnalysisSourceQueryDaoImpl`). 엔티티 컬렉션을 함께 읽는 자리는 그 애그리게이트를 통째로 바꾸거나 판을 보는 자리뿐이다.

| 컬렉션 | 전략 | 이유 |
|---|---|---|
| `MeetingReview.records`, `MeetingReviewItemRecord.citations` | EAGER (인용은 SUBSELECT) | 검토본은 항상 통째로 편집·스냅숏·승인된다. 항목 없이 읽는 경로가 없다 |
| `ApprovedKnowledgeItem.evidence` | LAZY, 항목 하나를 집는 finder 만 그래프 | 항목을 하나 집는 자리는 판을 바꾸는 자리라 근거를 늘 쓴다. 목록·상세는 Querydsl |
| `ApprovedKnowledgeRelation.evidence` | LAZY | 관계 엔티티를 읽는 자리는 끝점 판을 물리는 것뿐이라 근거가 필요 없다 |
| `ApprovedKnowledgeItemRevision.evidence` | LAZY, 판 목록 finder 만 그래프 | 판은 근거를 포함한 값이라 그 finder 로 읽으면 늘 쓴다 |
| `MeetingApproval.approved` | LAZY | 재전송 대조는 스칼라만 본다. 응답은 Querydsl 이 조립한다 |
| `ProjectSummaryStatement.sourceRows`, `…Source.evidenceRows` | LAZY | 쓰기 전용 엔티티. 읽기는 Querydsl |
| `DiarizationJob.mappings` | LAZY, 노트로 잡을 집는 finder 만 그래프 | 노트로 잡을 집는 경로는 결과를 쓰거나 검사하는 경로다. lease·워치독 스캔은 다른 finder 라 안 읽는다 |

### 삭제 정책

`approved_knowledge_evidence.note_id`·`meeting_approvals.note_id` 는 자식 표 CASCADE 관례의 예외로 **명시적 RESTRICT** 다. 승인 근거가 된 회의는 지금은 삭제를 막고, 나중에 관계 공백을 재연결하는 구조로 삭제를 구현한다. 마이그레이션 머리 주석에 이 방향을 적는다.

`DeleteNoteService` 는 잠근 노트를 `NoteDeletionGuard` 에 물어보고, `project` 의 구현이 승인 기록을 보고 새 `BaseException` 을 던진다. 핸들러가 새 `AppErrorType` 409 로 옮긴다. 삭제를 막을 이유는 승인을 아는 쪽에 두고 `note` 는 그것을 모른다. 이름은 이미 있는 `PROJECT_HAS_NOTES`·`MEETING_IN_PROGRESS` 와 같은 결로 짓는다. `NoteControllerDocsTest` 에 케이스 하나가 늘어 계약에 409 응답이 생긴다. 이것이 이 이슈의 유일한 계약 변경이다.

### 코드에서 빠지는 것

- `ReadProjectKnowledgeHandler` 의 전수 대조. 근거 존재·끝점 존재·원본 명제 판 존재는 FK 가, 노트 소속과 전사 원문 일치는 승인 트랜잭션이 잠근 원본에서 쓴 사실이라 조회 때 다시 보지 않는다. 남는 것은 권한·프로젝트 존재·승인 판 CAS 뿐이다
- `ProjectApprovalEffectsReader` 와 그 테스트. 부르는 곳이 없다
- `MeetingApprovalResult` 를 저장하던 자리. 값은 조회로 조립한다
- 조회가 어긋난 저장을 잡던 테스트. 없는 근거·다른 프로젝트 끝점·판 불일치를 조회에서 잡던 IT 셋은 FK 가 거절하는 테스트 하나로, 원본 조회 실패의 롤백을 보던 요약 접수 IT 는 그 경로가 없어져 지운다

### 전파

엔티티가 바뀌면 그 엔티티를 만드는 fixture, 그 fixture 를 쓰는 IT·ApiTest·인수 테스트, JSON 모양을 단언하던 단위 테스트가 같이 바뀐다. 실측으로 승인 지식·요약·화자 매핑 엔티티 API 를 건드리는 테스트 파일 29개, 검토 항목 7개다. 실제 교환 fixture(`src/test/resources/fixtures/project-*-exchange/`)는 HTTP 본문이라 바뀌지 않아야 한다 — 저장 구조가 바뀌어도 수신·응답 모양은 같다는 것을 그 테스트가 잡는다.

`support/fixture/Fixtures` 에 승인 기록 조각이 생긴다. 항목 판·관계·근거가 `approval_id` NOT NULL 이라 승인 없이는 만들 수 없다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| V49·V51·V56·V57 만 제자리 수정 (이슈 첫 본문) | 나머지 파일의 무명 제약·`TIMESTAMP(3)`·CHECK 누락이 그대로 남고, 미배포 표를 세 번 고친 `ALTER` 도 남는다. 어차피 전부 다시 만드는 DB 라 하나로 합치는 비용이 더 싸다 |
| JSONB 를 두고 GIN 인덱스·JSON path 로 조회 | FK 가 없어 무결성을 코드가 계속 대조해야 하고, 그 코드가 지금의 전수 대조다. 서버가 파싱하는 값이라 스키마가 바뀌면 파서도 바뀌므로 JSONB 가 사 주는 유연성이 없다 |
| 조인 표에 `ordinal` 순서 열 | 순서는 사실이 아니다. AI 가 소비 쪽에서 정하고, 서버는 ID 오름차순으로 항상 같게 내면 재전송 대조가 맞는다 |
| 항목 이력을 변경 직전 값만 (지금 코드) | 현재 판을 보려면 항목 표와 이력 표를 합쳐야 해서 판 이력 조회가 두 표를 읽는다. 모든 판을 쓰면 이력 표 하나로 끝난다 |
| 항목 표에도 `approval_id` | 1판의 `approval_id` 와 같은 값이 두 곳에 생긴다 |
| 요약 문장을 프로젝트에 매달고 새 성공 때 지우고 다시 넣기 | 이전 요청의 결과라는 사실을 지운다. 요청에 매달면 지울 것이 없고 어느 요청의 문장이 현재인지는 요약 행이 가리킨다 |
| `mapping_result` 는 서버가 그대로 흘려보내는 값이라 JSONB 유지 | `MeetingAnalysisSourceQueryDaoImpl` 이 segmentId 별로 열어 전사와 대조한다. 파싱하는 값이다 |
| 회의 삭제 409 를 별도 이슈로 | 스키마와 같은 결정(RESTRICT)에서 나온 한 줄이고, 이슈를 늘리지 않기로 했다 |
| 관계의 `source_item_id <> target_item_id` CHECK | 승인 핸들러가 같은 끝점을 거절하지만 판이 다른 같은 항목은 지금도 막지 않는다. 지금 동작보다 강한 제약을 스키마에 넣지 않는다 |

## 범위 밖

- 목록·상세 조회의 DB 측 페이징과 일괄 확장 조회, 판 이력 조회 — [APP-568](https://linear.app/minswon/issue/APP-568) 과 그 형제. 이 spec 은 인덱스만 미리 둔다
- 승인 근거가 된 회의의 실제 삭제(관계 공백 재연결) — 이슈 없음. 지금은 RESTRICT + 409 로 막는다
- `dev` 의 V1~V45 수정. `proposals` 의 UNIQUE 처럼 이미 있는 제약만 참조한다
- AI 계약(`openapi3-ai.yml`)의 요약·비교 결과 모양. 저장 구조가 바뀌어도 수신 파서와 fixture 는 그대로다
- 남는 `ProjectKnowledgeUnavailableException` 사용처 정리. 전수 대조가 빠져도 dispatch·callback 수신에서 계속 쓴다

## 실패와 되돌리기

**감지.** `./gradlew spotlessCheck clean build openapi3` 가 컴파일·테스트·계약을 한 번에 본다. 생성 계약을 `ccabe215` 의 생성물과 diff 해 회의 삭제 409 외 차이가 없어야 한다. 빈 DB 에서 서버를 기동해 V1~V46 이 한 번에 적용되는지 본다 — Flyway 가 실패하면 기동이 실패하므로 조용히 넘어갈 수 없다.

**되돌리기.** 미배포다. 코드는 `pro-34` 의 `ccabe215` 로 되돌리면 끝이고, 표는 되돌리기 절의 DROP 으로 지운다. 기존 행을 덮는 문장이 없어 데이터 손실 지점이 없다.

**못 되돌리는 지점.** `pro-34` 를 로컬에 적용해 둔 DB 는 V46~V57 의 체크섬과 표가 남아 있어 새 V46 과 충돌한다. 그 DB 는 비우고 다시 만든다. `pro-34` 서버를 로컬에서 돌린 사람에게 알린다. 배포된 환경에는 V46 이 없어 해당 없다.

**받는 위험.** 조회 때 전수 대조를 빼면 승인 트랜잭션 밖에서 근거·전사가 어긋난 행이 생겨도 조회가 503 으로 알리지 않는다. FK 가 존재는 지키지만 전사 원문 일치는 못 지킨다. 승인 트랜잭션이 잠근 원본에서 쓰고 전사는 승인 뒤 바뀌지 않으므로 받는다 — 사용자 결정.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] `src/main/resources/db/migration` 에 PRO-34 마이그레이션이 V46 하나이고, 그 안에 이름 없는 `REFERENCES`·`CHECK`, `TIMESTAMP(3)`, 서버가 파싱하는 JSONB, `TEXT[]` 가 없다
- [ ] `./gradlew spotlessCheck clean build openapi3` 가 통과하고, 생성 계약이 `ccabe215` 의 생성물과 `DELETE /v1/notes/{noteId}` 의 409 응답 외에 바이트 동일하다
- [ ] 실제 교환 fixture 테스트(`project-*-exchange`)가 fixture 수정 없이 통과한다
- [ ] 승인이 난 회의를 지우면 409 로 답하고 노트가 남아 있다
- [ ] 빈 로컬 DB 에서 기동해 V1~V46 이 한 번에 적용된다
- [ ] `ProjectApprovalEffectsReader` 가 없다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-570/pro-34-스키마마이그레이션-통일-jsonb-참조-해체-옛-관례-적용-v46v57-을-하나로)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="2376395e-a132-4f3f-b71b-61d9d75282fe" href="https://linear.app/minswon/issue/APP-460/명제-기반-analysis회의-평가-저장과-연결-검토">APP-460</issue>·462 가 만든 마이그레이션 열둘(V46\~V57)은 아직 `dev` 에 없는데, V1\~V45 의 관례와 여러 곳에서 어긋납니다. 제약·인덱스에 이름이 없고(`pk_`·`fk_`·`uk_`·`ck_`·`idx_` 관례 무시), 서버가 파싱하는 참조·이력·계보·검토 항목·요약 결과를 JSONB 에 넣었으며, 시각이 `TIMESTAMP(3)` 로 섞이고, enum 열에 CHECK 가 없고, 자식 표 FK 의 CASCADE 가 일관되지 않습니다. 그 위에 세운 코드도 JSONB 를 통째로 읽어 메모리에서 거르고 무결성을 매 조회마다 전수 대조합니다. 미배포라 제자리에서 고칠 수 있고 지금이 가장 쌉니다. 이 이슈가 끝나면 PRO-34 의 스키마가 마이그레이션 하나에, 옛 관례 그대로, 참조는 FK 열·표로 들어가고 그 위의 엔티티·DAO·fixture 가 그에 맞게 바뀝니다. 내부·public 계약은 그대로입니다.

## 하는 것

마이그레이션

- [ ] V46\~V57 열둘을 **마이그레이션 하나**로 합칩니다(번호 V46). 뒤 파일이 앞 파일을 고치던 것(V50 인덱스, V54 FK 교체, V55 열 추가)은 표 정의에 처음부터 들어갑니다
- [ ] V1\~V45 관례를 그대로 씁니다 — 모든 제약 `pk_`·`fk_`·`uk_`·`ck_` 명명, 인덱스 `idx_`, enum 열 `VARCHAR(n)` + `ck_` CHECK, `TIMESTAMP(6) WITH TIME ZONE`, `VARCHAR(13)` TSID, 자식 표 FK 는 `ON DELETE CASCADE`, 파일 머리에 결정과 이유 주석
- [ ] 서버가 파싱하는 값은 JSONB 에서 뺍니다. 관계 끝점 → 열 넷 + 인덱스, 근거 출처 → nullable 열 둘 + CHECK, 항목 이력 → 원 표와 같은 열의 표, 승인 계보 → 항목·관계·근거의 `approval_id`(NOT NULL) + `meeting_approval_items`, 검토 항목 → `meeting_review_items`, 요약 → 스칼라 열 + `project_summary_statements`·`project_summary_statement_sources`. `meeting_approvals.result` 삭제
- [ ] 목록 참조(검토 인용, 항목·관계 근거 ID)는 `TEXT[]` 대신 조인 표(`meeting_review_item_citations`, `approved_knowledge_item_evidence`, `approved_knowledge_relation_evidence`)로 FK 를 겁니다. 순서는 사실이 아니라 열이 없고, 내보낼 때는 ID 오름차순으로 항상 같게 냅니다(보관 요청 본문 대조가 배열 순서를 보므로)
- [ ] 남는 JSONB 는 서버가 해석하지 않는 값뿐입니다. `diarization_jobs.mapping_result` 도 서버가 파싱하므로 `diarization_segment_mappings` 표로 뺍니다
- [ ] 교환 원문(`*_requests.request_body/callback_body`, `meeting_approvals.request_body`)은 TEXT 그대로

코드

- [ ] 엔티티·값 객체·Repository·Querydsl DAO·fixture 를 새 스키마에 맞춥니다. `@JdbcTypeCode(JSON)` 은 남는 JSONB 에만
- [ ] 무결성은 DB 제약(FK·CHECK·UNIQUE)이 지키고, 조회마다 프로젝트 전체를 읽어 전수 대조하던 `ReadProjectKnowledgeHandler` 검사는 제약이 대신하는 만큼 뺍니다
- [ ] 승인 재전송 응답은 `meeting_approval_items`·`approval_id` 조인으로 다시 만듭니다
- [ ] 바꾼 구조가 전파되는 오류(테스트·fixture·문서화 테스트·교환 fixture)를 전부 잡습니다
- [ ] 승인 근거가 된 회의의 삭제 시도는 FK 오류(500) 대신 409 로 답합니다. `DeleteNoteService` 가 승인 존재를 먼저 보고 거절하며, 오류 코드 하나와 DocsTest 케이스 하나가 늘어납니다

덮는 범위(pro-34 `ccabe215` 실측)

* 표 9개(`meeting_analysis_requests`·`meeting_reviews`·`approved_knowledge_items`·`_relations`·`_evidence`·`_item_revisions`·`project_concept_summaries`·`project_analysis_requests`·`meeting_approvals`) + `diarization_jobs` 열 추가
* 무명 제약: REFERENCES·CHECK 26곳 중 이름 있는 것 7곳 → 전부 명명
* `TIMESTAMP(3)`: 4열(`meeting_analysis_requests`·`meeting_reviews` 의 created/updated) → `TIMESTAMP(6)`
* CHECK 없는 enum 열: `approved_knowledge_items.kind`·`project_concept_summaries.status`·`project_analysis_requests.purpose`·`approved_knowledge_item_revisions.kind`
* JSONB 8열 전부 해체(`mapping_result`·`items`·`source`·`target`·`original_proposal_ref`·`generation`·`last_success`·`snapshot`·`result`), `TEXT[]` 2열(`evidence_ids`) → 조인 표
* 코드 관례(Service→Service, companion logger, 문자열 보간 로그, domain 밖 `require`, `Projections.constructor`, 예외 매핑 누락)는 실측 0건이라 손댈 것이 없습니다

## 안 하는 것

* 계약·응답 모양을 바꾸지 않습니다. 생성 계약(`clean openapi3`)은 회의 삭제의 409 응답 추가 외에 바이트 동일해야 합니다
* 새 조회(일괄 확장, 이력 GET)는 <issue id="45346916-cda4-4c79-ad23-8a0d2beb1cfd" href="https://linear.app/minswon/issue/APP-568/%EC%8A%B9%EC%9D%B8-%EC%A7%80%EC%8B%9D-%EC%9D%BC%EA%B4%84-%ED%99%95%EC%9E%A5-%EC%A1%B0%ED%9A%8C-api-frontier-%EB%AC%B6%EC%9D%8C%EC%9D%98-%EC%A7%81%EC%A0%91-%EA%B4%80%EA%B3%84%EB%81%9D%EC%A0%90-%EC%8A%B9%EC%9D%B8-%ED%8C%90-cas-%EC%9D%B4%EC%96%B4-%EC%9D%BD%EA%B8%B0">APP-568</issue> 과 그 형제가 맡습니다. 기존 목록·상세의 DB 측 페이징도 568 에서 같이 봅니다
* `dev` 에 이미 있는 V1\~V45 는 손대지 않습니다

## 완료 기준

- [ ] `src/main/resources/db/migration` 에 PRO-34 마이그레이션이 V46 하나이고, 그 안에 무명 제약·`TIMESTAMP(3)`·파싱 대상 JSONB 가 없습니다
- [ ] `./gradlew spotlessCheck clean build openapi3` 통과, 생성 계약이 이 이슈 전(pro-34 `ccabe215`)과 회의 삭제 409 외 바이트 동일
- [ ] 검토본 편집·회의 승인·지식 조회·요약·비교 IT 와 실제 교환 fixture 테스트가 그대로 통과합니다
- [ ] 로컬 DB 를 빈 상태에서 기동해 V1\~V46 이 한 번에 적용됩니다

## 위험과 열린 질문

* pro-34 를 로컬에 적용한 DB 는 전부 새로 만들어야 합니다(체크섬이 아니라 표가 다름). pro-34 서버를 로컬에서 돌린 사람에게 알립니다
* `meeting_reviews.items` 해체가 가장 큰 덩어리입니다 — 460 의 검토본 편집 서비스·스냅숏·AI 입력 조립·462 의 승인·문맥 조회를 함께 고칩니다
* 승인 근거·승인 기록의 `note_id` FK 에 CASCADE 를 걸지는 옛 관례(자식 표 CASCADE)를 따르지 않고 **명시적 RESTRICT** 로 둡니다 (2026-09-10 결정). 승인 근거가 된 회의는 지금은 삭제를 막고, 나중에 관계 공백을 재연결하는 구조로 삭제를 구현합니다. 관례의 예외이며 마이그레이션 머리 주석에 이 방향을 적습니다. 삭제 시도는 이 이슈에서 함께 409 로 답합니다(아래 코드 항목)

---

* 선행: 없음
* 후속: <issue id="45346916-cda4-4c79-ad23-8a0d2beb1cfd" href="https://linear.app/minswon/issue/APP-568/승인-지식-일괄-확장-조회-api-frontier-묶음의-직접-관계끝점-승인-판-cas-이어-읽기">APP-568</issue> (이 스키마 위에서 만듦)
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md`
* APP 브랜치 base: `pro-34/회의-결과-확정과-프로젝트-연결` (APP → PRO squash)
```

### Linear 댓글 원문

#### 댓글 e401f857-c254-48a3-a467-c6fa359ddda6

```json
{
  "id": "e401f857-c254-48a3-a467-c6fa359ddda6",
  "attachments": [],
  "createdAt": "2026-09-09T17:43:10.213Z",
  "updatedAt": "2026-09-09T17:43:10.167Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
③ 리뷰 지적 일곱 자리 정리

반영: server `pro-34 @ f6e12d80` (squash) · docs `docs/pro-34/specs @ a2a839a` (spec 세 문장 정정)

구현을 펼쳐 보다 나온 일곱 자리를 고쳤습니다.

1. `ProjectSummaryStatementSource` 만 `AuditableEntity` 를 안 쓰고 있었습니다. 상속시키고 표에 `created_at`·`updated_at` 을 더했습니다
2. `MeetingApproval.replay` 는 대조만 하고 값을 안 돌려주므로 `requireSameRequest` 로 바꿨습니다. 결과를 돌려주는 핸들러 쪽 `replay` 는 이름을 유지합니다
3. `ApprovedKnowledgeItemValues.evidenceIds` 를 `Set` 으로 바꿨습니다. 순서가 사실이 아니므로 판 비교에서 정렬을 맞출 일도, 중복 검사도 없어집니다
4. 승인 fixture 가 기본으로 그 회의를 승인합니다. 그 회의를 직접 승인하는 테스트만 이전 회의를 명시적으로 넘깁니다 — 근거와 승인이 다른 회의를 가리키던 것이 없어졌습니다
5. `DeleteNoteService` 가 `MeetingApprovalRepository` 대신 `NoteDeletionGuard` 에 묻고, `project` 가 그 구현을 답니다. 삭제를 막을 이유는 승인을 아는 쪽에 둡니다
6. `completeMapping` 의 시각 기본값을 없애고 `ReceiveDiarizationResultService` 가 `Clock` 에서 넣습니다
7. `RecordMeetingApprovalHandler` 의 `open`·`close` 짝을 쓰기 람다를 받는 호출 하나로 합쳤습니다. 대응 없는 승인 행이 남을 수 없고 `noteId` 인자도 검토본에서 옵니다

**정정합니다.** 5번을 보고할 때 "note → project 는 이번에 처음 생긴 방향"이라고 했는데 틀렸습니다. `NoteAccessHandler` 가 이미 `ProjectRepository` 를, `NoteTopicSubscriptionInterceptor` 가 `ProjectNotFoundException` 을 참조하고 있어 그 방향은 전부터 있었습니다. 이번 수정은 새 결합을 더하지 않은 것이지 순환을 없앤 것이 아닙니다.

검증: `./gradlew spotlessCheck build` 1,591 테스트 실패 0. 생성 계약은 여전히 기준본과 `NOTE_APPROVED` 409 예시 8줄만 다릅니다.
```

#### 댓글 63cabfe7-44fb-4e74-ba34-be8cb7c5815f

```json
{
  "id": "63cabfe7-44fb-4e74-ba34-be8cb7c5815f",
  "attachments": [],
  "createdAt": "2026-09-09T17:08:00.117Z",
  "updatedAt": "2026-09-09T17:08:00.085Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료

반영: server `pro-34/회의-결과-확정과-프로젝트-연결 @ 7e55db76` (squash) · docs `docs/pro-34/specs @ de81d77` (spec + `contracts/specs/openapi3-server.yml` 미러)

**된 것**
- PRO-34 마이그레이션이 `V46__pro_34_meeting_results_and_project_knowledge.sql` 하나입니다. 표 19개, 제약은 PK·FK·UNIQUE 만이고 JSONB·`TEXT[]`·`TIMESTAMP(3)`·이름 없는 제약이 없습니다 (파일 grep 으로 확인)
- 서버가 파싱하던 JSONB 8열과 `TEXT[]` 2열이 전부 열·표로 풀렸습니다 — 관계 끝점 열 넷, 근거 출처 열 둘, 조인 표 셋(순서 열 없음), `meeting_review_items`·인용 표, 항목 판 표(모든 판), `meeting_approvals.approval_version` + `meeting_approval_items`, 요약 스칼라 열 + 요청에 매단 문장·출처·근거 표, `diarization_segment_mappings` + `mapped_at`
- 조회는 Querydsl 이 열을 읽어 값으로 조립하고(지식·승인 결과·요약·회의 원본), 컬렉션은 LAZY 가 기본이며 검토본만 EAGER 입니다. 조회 때 프로젝트 전체를 대조하던 검사는 뺐습니다
- 승인 근거가 된 회의의 삭제는 409 `NOTE_APPROVED` 입니다. 계약 diff 는 이 응답 예시 8줄뿐이고 나머지는 `ccabe215` 생성물과 동일합니다 (63 경로)
- `./gradlew spotlessCheck build` 1,591 테스트 실패 0. 빈 Postgres 에 기동해 `Successfully applied 46 migrations` 와 `Started Application` 확인. 실제 교환 fixture 는 손대지 않고 통과
- `ProjectApprovalEffectsReader` 와 그 테스트를 지웠습니다

**안 된 것**
- 목록·상세의 DB 측 페이징, 끝점 일괄 확장, 판 이력 조회 — APP-568 과 형제. 인덱스만 두었습니다
- 승인 근거 회의의 실제 삭제(관계 공백 재연결) — 지금은 막기만 합니다
- web 사본(`heymoa-web/openapi3.yml`)은 public 오류 예시가 하나 늘어 갱신이 필요합니다 — web 담당

**설계와 달라진 것**
- ③ 댓글 둘에 적은 대로입니다 — 검토 항목 행 엔티티 분리, 승인 행 선생성(`RecordMeetingApprovalHandler` open/close), 요약 판 대조의 요청 ID 대조화, 무결성 테스트 정리, CHECK 제약 전면 제거, 읽기 전략(LAZY 기본·Querydsl 조회). spec 에 전부 반영했습니다
```

#### 댓글 809c8dc5-02c6-4bb9-9646-ddb699141123

```json
{
  "id": "809c8dc5-02c6-4bb9-9646-ddb699141123",
  "attachments": [],
  "createdAt": "2026-09-09T16:55:49.438Z",
  "updatedAt": "2026-09-09T16:55:49.415Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
③ 추가 — 제약 범위와 읽기 전략

- **DB 제약은 PK·FK·UNIQUE 까지입니다.** enum 값 집합·판 > 0·종류별 필수 열 같은 CHECK 는 전부 뺐습니다. 값 규칙은 도메인이 지킵니다. 이슈 본문의 "enum 열 + `ck_` CHECK" 관례 항목은 이 결정으로 대체됩니다.
- **컬렉션은 LAZY 가 기본**이고, 통째로 편집·승인되는 검토본(항목·인용)만 EAGER 입니다. 항목 하나를 집는 finder, 판 목록 finder, 노트로 잡을 집는 finder 셋만 엔티티 그래프로 컬렉션을 같이 읽습니다 — 그 자리가 늘 컬렉션을 쓰는 자리라서입니다.
- **조회는 Querydsl 로 열을 읽어 값으로 조립**합니다. 지식 목록·상세, 승인 결과, 요약 뷰, 회의 원본의 화자 매핑이 그렇고 엔티티를 올리지 않습니다.
- 마이그레이션의 이슈 번호·열 단위 주석과 코드에 넣었던 설명 주석을 걷어냈습니다.

spec 의 설계 절에 "DB 제약은 참조와 유일성까지"와 "읽기 전략" 표로 적었습니다.
```

#### 댓글 b94b28c0-a54b-4eda-8136-d90e92548785

```json
{
  "id": "b94b28c0-a54b-4eda-8136-d90e92548785",
  "attachments": [],
  "createdAt": "2026-09-09T16:36:08.723Z",
  "updatedAt": "2026-09-09T16:36:08.704Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
③ 설계와 다르게 간 것

구현하면서 spec 에 없던 결정 넷을 했고 spec 본문에 반영했습니다(`docs/app-570/schema-unification`, 다음 checkpoint 에 올라갑니다).

- **검토 항목 행은 별도 엔티티**입니다. spec 은 `MeetingReviewItem` 을 엔티티로 바꾼다고 했는데, 인용 집합이 딸린 행을 값 클래스로 두면 JPA 가 중첩 컬렉션을 못 얹습니다. 행은 `MeetingReviewItemRecord` 가 되고 검토본이 소유하며, 밖으로는 값 `MeetingReviewItem` 이 그대로 나가 서비스·응답·승인 핸들러가 바뀌지 않았습니다.
- **승인 행을 먼저 만듭니다.** 관계·근거·항목 판이 `approval_id` FK 로 승인 행을 가리키므로 승인 기록을 끝에 쓰던 `CompleteMeetingApprovalHandler` 를 `RecordMeetingApprovalHandler` 의 `open`(판 올리고 행 생성) · `close`(대응 기록·검토본 동결·결과 조립)로 갈랐습니다.
- **요약 도메인의 판 대조는 요청 ID 대조로 줄었습니다.** 설명 판·승인 판이 요청 행에만 있어 같은 요청이면 같은 판입니다. 읽기는 `ProjectConceptSummaryQueryDao` 가 요약 행·요청 행·문장 표를 합쳐 이전과 같은 값(`ProjectSummaryGeneration`·`ProjectSummarySuccess`)으로 냅니다.
- **조회가 어긋난 저장을 잡던 테스트 넷을 정리했습니다.** 없는 근거·다른 프로젝트 끝점·판 불일치를 조회에서 잡던 IT 셋은 FK 가 거절하는 IT 하나로 바꿨고, "원본 조회 실패의 롤백" 요약 접수 IT 는 그 경로가 사라져 지웠습니다. 임의 전사를 인용하던 액션 문맥 IT 는 다른 회의의 전사를 인용하는 케이스로 바꿨습니다(FK 가 임의 ID 를 막습니다).

작은 것: `completeMapping` 이 `mapped_at` 을 찍도록 시각 인자를 받고, 승인 fixture 는 회의당 승인 하나라 프로젝트에 "이전 회의" 노트를 하나 더 만들어 그 회의의 승인으로 둡니다.
```

#### 댓글 170d2684-554e-4c8d-85c5-f0557851b2ee

```json
{
  "id": "170d2684-554e-4c8d-85c5-f0557851b2ee",
  "attachments": [],
  "createdAt": "2026-09-09T16:00:15.157Z",
  "updatedAt": "2026-09-09T16:00:14.869Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수

브랜치 `refactor/app-570/schema-unification` ← `pro-34/회의-결과-확정과-프로젝트-연결 @ ccabe215`. plan 은 `docs/issues/APP-570-schema-unification/plan.md` 입니다.

`application.yml` 이 `ddl-auto: validate` 라 마이그레이션과 엔티티가 같은 커밋에서 움직여야 합니다. 그래서 표 묶음 단위로 갑니다.

1. V46~V57 을 V46 하나로 — 관례만 맞추고 구조는 그대로. 전체 테스트가 그대로 초록이어야 합니다
2. 화자 매핑 표 → 3. 검토 항목 표 → 4. 승인 지식 참조·계보(fixture 먼저) → 5. 요약 표 → 6. 회의 삭제 409 와 죽은 코드 제거
7. 빈 DB 기동과 `ccabe215` 생성 계약 diff. 그 뒤 `./gradlew spotlessCheck build` 한 번.

교환 fixture(`project-*-exchange`)는 손대지 않습니다. 바뀌면 계약이 바뀐 것입니다.
```

#### 댓글 dd1f0ee4-a982-4d77-be1f-7e9bf4888393

```json
{
  "id": "dd1f0ee4-a982-4d77-be1f-7e9bf4888393",
  "attachments": [],
  "createdAt": "2026-09-09T15:54:57.847Z",
  "updatedAt": "2026-09-09T15:54:57.816Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정

spec: docs `docs/app-570/schema-unification @ c8a59b1` — `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-570/spec.md` (표 그림은 같은 폴더 `docs/domain-erd.md`)

**정한 것**
- V46~V57 열둘을 `V46__pro_34_meeting_results_and_project_knowledge.sql` 하나로 대체합니다. V1~V45 관례(명명 제약·`idx_`·`TIMESTAMP(6)`·enum CHECK·자식 CASCADE·머리 주석) 그대로이고, 뒤에서 고치는 `ALTER` 는 없습니다
- 서버가 파싱하는 JSONB 8열과 `TEXT[]` 2열을 전부 열·표로 풉니다. 관계 끝점은 열 넷 + 인덱스, 근거 출처는 `proposal_id`·`proposal_revision`(원장 UNIQUE 로 FK), 목록 참조는 순서 열 없는 조인 표, 검토 항목은 `meeting_review_items`, 승인 계보는 `meeting_approvals.approval_version` + `meeting_approval_items` + 관계·근거·항목 판의 `approval_id` NOT NULL, 요약은 스칼라 열 + 요청에 매단 문장·출처·근거 표, 화자 매핑은 `diarization_segment_mappings` + `mapped_at`
- 항목 이력은 직전 값만이 아니라 **모든 판**을 씁니다. 항목 표 자체에는 `approval_id` 를 두지 않습니다(1판의 것과 두 벌이 됨) — 이슈 본문의 "항목·관계·근거의 approval_id" 를 이렇게 다듬었습니다
- 승인 근거·승인 기록의 `note_id` 는 관례의 예외로 명시적 RESTRICT 이고, `DeleteNoteService` 가 승인 존재를 보고 409 로 거절합니다. 계약 변경은 이 409 응답 하나뿐입니다
- `ReadProjectKnowledgeHandler` 의 전수 대조를 뺍니다(FK 가 대신). 부르는 곳이 없는 `ProjectApprovalEffectsReader` 를 지웁니다

**일부러 안 하는 것**
- DB 측 페이징·일괄 확장·판 이력 조회(APP-568 과 형제). 인덱스만 미리 둡니다
- 승인 근거 회의의 실제 삭제(관계 공백 재연결). 지금은 막기만 합니다
- V1~V45 수정, AI 계약 수정

다음은 새 세션에서 `/moa:plan APP-570` 입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-570",
  "uuid": "bbfc0bdb-cc36-4061-a94c-7e6438db880d",
  "title": "PRO-34 스키마·마이그레이션 통일 — JSONB 참조 해체, 옛 관례 적용, V46~V57 을 하나로",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-570/pro-34-스키마마이그레이션-통일-jsonb-참조-해체-옛-관례-적용-v46v57-을-하나로",
  "gitBranchName": "feature/app-570-pro-34-스키마마이그레이션-통일-jsonb-참조-해체-옛-관례",
  "createdAt": "2026-09-09T15:31:37.882Z",
  "updatedAt": "2026-09-14T16:42:36.242Z",
  "archivedAt": null,
  "completedAt": "2026-09-09T17:07:42.952Z",
  "startedAt": "2026-09-09T15:57:49.238Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-09T15:31:37.882Z",
      "endedAt": "2026-09-09T15:57:49.257Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T15:57:49.257Z",
      "endedAt": "2026-09-09T17:07:42.952Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T17:07:42.952Z",
      "endedAt": "2026-09-09T17:17:38.544Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T17:17:38.544Z",
      "endedAt": "2026-09-09T17:43:17.004Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-09T17:43:17.004Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [
      {
        "id": "APP-568",
        "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-460",
        "title": "명제 기반 analysis·회의 평가 저장과 연결 검토"
      },
      {
        "id": "APP-592",
        "title": "검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한"
      }
    ],
    "duplicateOf": null
  }
}
```

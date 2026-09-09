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

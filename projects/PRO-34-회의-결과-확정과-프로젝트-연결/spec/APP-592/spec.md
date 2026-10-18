# 검토 화면 서버 계약 보강 — 회의 요약 · 분석 제안 선택 · 이슈·질문 담당·기한

> web 검토 화면이 공개 계약만으로 회의 요약과 주제 그래프를 그리고, 항목에 붙은 대체·할 일 변경 제안의 대상을 보고 고른 선택을 검토본에 남기며, 이슈·질문에 담당·기한을 정한다. 확정은 본문의 노드 목록 대신 저장된 선택으로 옛 노드를 끝낸다.

- 이슈: [APP-592](https://linear.app/minswon/issue/APP-592) — 후속 [APP-464](https://linear.app/minswon/issue/APP-464)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web (소비자) · heymoa-ai (SUMMARY 콜백을 보내는 쪽, 코드 변경 없음)
- 계약 변경: `contracts/specs/openapi3-server.yml` — `GET /v1/notes/{noteId}/meeting-review/summary` 추가, `GET /v1/notes/{noteId}/meeting-review` 의 `replacements[]`·`taskChanges[]` 확장, `PATCH /v1/notes/{noteId}/meeting-review/items/{itemId}` 에 `decisions` 추가, 검토 항목 추가·수정의 담당·기한 허용 kind 확대, `POST /v1/notes/{noteId}/approval` 본문에서 `endNodeIds` 제거. 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml)
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml` 의 회의 분석 callback SUMMARY·RELATIONS 결과 (heymoa-ai 원본) · [APP-577 spec](../APP-577/spec.md) (SUMMARY 영역) · [APP-563 spec](../APP-563/spec.md) (표시 규칙, 분석 제안, 확정 본문, 할 일 반영) · [APP-570 spec](../APP-570/spec.md) (V46 하나, DB 제약 관례) · [ADR-0001](../../../../adr/0001-tsid-external-id.md)
- 읽은 문서: docs `origin/docs/pro-34/specs @ 6e7e7ff`, server `pro-34/회의-결과-확정과-프로젝트-연결 @ 079e8a82`, ai `pro-34/meeting-results-project-links` 의 `ApprovedItem`, Linear APP-592 본문, `/moa:decide spec APP-592` 세션의 결정

## 문제

회의 뒤 검토 화면(APP-464)은 항목을 결정 · 할 일 · 이슈·질문 · 참고 섹션으로 관리하고 요약 보기와 그래프 보기로 본다. 지금 공개 계약으로는 세 군데를 그릴 수 없다.

**요약과 회의 안 관계를 읽을 곳이 없다.** heymoa-ai 는 회의 분석 callback 의 SUMMARY 영역으로 주제 클러스터·헤드라인·리드·주제별 문단을 낸다(APP-577). 서버는 callback 원문을 `meeting_analysis_requests.callback_body` 에 보관하지만 SUMMARY 모양은 검사하지 않는다 — `MeetingAnalysisCallbackReader.read` 가 SUMMARY 를 걸러 내고 RELATIONS·EVALUATION 만 결과 DTO 로 읽는다. SUMMARY 를 읽는 곳은 챗봇 노트 맥락(`GetInternalNoteContextService` → `MeetingSummaryReader.overview`)이 헤드라인·리드 글을 꺼내는 것 하나다. RELATIONS 결과의 회의 안 관계도 공개 응답에 없어서 그래프의 엣지 재료가 없다. APP-563 표시 규칙은 검토 가능부터 확정 뒤까지 포함 항목과 SUMMARY 를 보인다고 정했다.

**분석 제안을 처리한 결과가 남지 않는다.** 검토 조회의 대체 제안은 대상을 노드 ID 와 판으로만 가리킨다(`MeetingReviewItemResponse.TargetResponse`). 지식 조회 네 경로는 모두 `/internal/v1/**` 라 web 이 그 노드의 내용과 출처 회의를 읽을 수 없다. 사람이 고른 끝내기는 확정 본문 `endNodeIds` 로만 전달되고 저장되지 않아, 확정 전에 새로고침하거나 다른 멤버가 열면 처음 상태로 보인다. 할 일 변경 제안에서 유지를 골랐다는 사실도 남지 않는다.

**이슈·질문에 담당·기한을 둘 수 없다.** `AddMeetingReviewItemService` 와 `UpdateMeetingReviewItemService` 가 할 일이 아닌 항목의 담당·기한을 `ASSIGNEE_ON_NON_TASK` 로 거절한다. 저장 칸은 이미 있다. `meeting_review_items` 는 kind 와 무관하게 `assignee_*`·`due_date` 를 갖고, 확정된 검토본의 이슈·질문 항목 행이 곧 지식 노드다.

설계를 정하는 사실이 셋 더 있다.

- 재요청은 흐름 상태가 분석 실패·요청 전일 때만 받는다(`RequestMeetingAnalysisService`). 검토본은 최신 요청의 RELATIONS 성공 callback 이 만든다(`ReceiveMeetingAnalysisCallbackService`, `CreateMeetingReviewHandler.ensure`). 그래서 검토 가능해진 뒤와 확정 뒤에는 **최신 요청이 곧 검토본을 만든 요청**이다.
- heymoa-ai 의 `ApprovedItem`(`application/dto/project_analysis/input.py`)은 할 일이 아닌 승인 항목에 담당·기한이 있으면 거절한다. 서버의 내부 지식 조회와 개념 요약 입력은 이 모양으로 읽힌다.
- AI 계약은 도착이 할 일인 프로젝트 관계에 `endsTarget` 을 붙이지 않는다고 적었지만, 서버는 callback 을 받을 때 도착이 노드나 할 일인지만 본다(`ReceiveMeetingAnalysisCallbackService.targetsInProject`).

## 설계

### 모듈과 실패 경계

결과마다 모듈을 나누고, 한 모듈의 실패가 다른 응답의 실패로 번지지 않게 한다. 원칙은 **불변식을 받는 경계에서 검사하는 것**이다. callback 수신이 SUMMARY·RELATIONS 의 모양과 참조를 거절하면, 공개 조회는 저장된 원문이 그 검사를 통과했다고 믿고 불변식 위반만 `check` 로 막는다. 사용자의 요청으로 날 수 있는 실패는 전부 `BaseException` 이고, 새 예외를 만들면 `GlobalExceptionHandler` 분기를 확인한다.

| 모듈 | 하는 일 | 실패 | 응답 |
|---|---|---|---|
| SUMMARY 수신 검증 | SUMMARY 결과를 RELATIONS·EVALUATION 과 같은 결과 DTO·validator 로 읽고 참조와 짝을 검사한다 | 모양 위반, 요청 범위 밖 명제 참조, RELATIONS 결과에 없는 관계 키, RELATIONS 없는 SUMMARY 성공, 클러스터·문단 `ordinal` 짝 불일치 | callback 400 (AI 결과 거절 공통 예외) |
| 대체 도착 검증 | `endsTarget` 인 프로젝트 관계의 도착이 노드인지 본다 | 도착이 할 일 | callback 400 (같은 공통 예외, 기존 `TARGET_OUT_OF_SCOPE`) |
| 요약 읽기 | 보관 원문을 한 번 읽어 영역 상태와 형식 있는 SUMMARY 결과를 꺼내고, SUMMARY 가 성공이면 조립에 쓸 같은 callback 의 RELATIONS 결과도 함께 꺼낸다 | 수신이 검사한 원문을 못 읽음 (불변식 위반) | 500 |
| 요약 조립 | 명제 참조를 검토 항목으로 풀고 관계에 RELATIONS 정보를 붙여 화면 모양으로 만든다 | 풀리지 않는 참조 (불변식 위반) | 500. 검토 조회와 무관 |
| 대체 대상 조회 | 대상 노드의 내용과 출처를 한 질의로 읽는 읽기 전용 DAO | 대상 없음 (불변식 위반) | 500 |
| 선택 검증·저장 | 대상이 그 항목의 현재 제안인지, 값이 제안 종류와 맞는지 보고 항목에 저장한다 | 없는 대상, 맞지 않는 값 | 400 (`MeetingReviewInvalidException` 새 사유) |
| 검토본 CAS | 기존 판 대조 | 오래된 판, 확정된 검토본 | 409 |
| 확정의 종료 적용 | 포함 항목에 저장된 `END` 대상을 끝낸다. 이미 끝난 노드는 건너뛴다 | 저장된 `END` 가 현재 대체 제안에 없거나 대상 노드가 이 프로젝트에 없음 (불변식 위반) | 500. 확정 트랜잭션 전체가 되돌려진다 |
| 담당 허용 kind 규칙 | 추가·수정이 같이 부르는 규칙 하나 | 허용하지 않는 kind | 400 |

`MeetingReviewRejectReason` 의 새 값 이름은 코드가 정한다. `MeetingReviewInvalidException` 은 `BAD_REQUEST` 하나로 나가고 사유는 응답에 실리지 않으므로 이름을 바꿔도 계약이 바뀌지 않는다.

### AI 결과 거절과 관측

AI 가 보낸 결과(회의·프로젝트 분석의 접수 응답과 callback)를 거절하는 예외를 하나로 둔다. 지금은 회의 쪽 `MeetingAnalysisResultInvalidException` 과 프로젝트 쪽 `ProjectAnalysisResultInvalidException` 이 따로 있고, 두 사유 enum 이 DTO 필드마다 코드를 붙여 수십 개씩이다. 사유는 응답에 실리지 않고 로그에만 쓰이는데, 그 로그 줄에는 어느 분석 요청이 거절됐는지가 없고 Jackson 형식 오류는 어느 필드인지도 남지 않는다. SUMMARY 를 엄격하게 받으면 거절이 늘 수 있는 자리라 이 빈칸을 같이 메운다.

- **공통 예외는 분석 요청 ID, 깨진 불변식, 깨진 필드 경로를 갖는다.** 메시지가 이 셋이라 `GlobalExceptionHandler` 가 남기는 WARN 한 줄로 어느 요청이 왜 거절됐는지 찾는다. 응답은 지금처럼 400 이다
- **사유 enum 에는 서버가 기대는 불변식만 남긴다** — 영수증의 종결·결과 존재, 요청 범위, 대상 존재, SUMMARY 와 RELATIONS 의 관계. DTO 의 형식·조합 규칙은 코드를 붙이지 않고 깨진 필드 경로로 남긴다. 경로는 Bean Validation 의 속성 경로와 Jackson 의 필드 경로이고, 필드 값과 Jackson 원래 메시지(본문 일부를 담는다)는 남기지 않는다
- **AI 결과 리더(`heymoaAiReader`)는 모르는 필드, 형 변환, 목록의 null 원소를 Jackson 오류로 거절한다.** 코틀린 모듈은 `[null]` 원소를 통과시켜 두면 validator 나 결과 변환에서 NPE(500)가 나므로, 모양 위반은 전부 필드 경로(`SUMMARY.lead[1]` 같은)를 든 400 이 된다
- **서버가 쓴 것을 다시 읽다 실패하면 AI 문제가 아니다.** 보관한 요청 본문(회의 분석 `MeetingAnalysisRequestReader`, 개념 요약 `ProjectSummaryRequestReader` — 개념 요약 쪽은 지금 503 을 내고 이번에 같이 바꾼다)과, 수신이 검사해 저장한 callback 원문을 조회에서 다시 읽는 경우다. 모두 불변식 위반으로 500 을 낸다
- 회의 분석 접수 응답이 거절되면 전송 실패 WARN(`RequestMeetingAnalysisHandler`)이 예외 이름만이 아니라 예외 메시지를 남긴다. 프로젝트 쪽(`DispatchProjectAnalysisRequestHandler`)은 이미 요청 ID 와 사유를 남긴다
- 지표는 더하지 않는다. 거절 로그가 예외 이름과 요청 ID 를 가진 한 줄이라 LogQL 로 세어 알람을 걸 수 있다

### 회의 요약 조회

`GET /v1/notes/{noteId}/meeting-review/summary` 를 검토 조회의 형제로 둔다. 노트 멤버가 읽는다.

원천은 그 노트의 최신 분석 요청(`MeetingAnalysisRequestRepository.findLatestByNoteId`)의 보관 callback 이다. 제안 조회(`MeetingReviewSuggestionHandler`)와 확정 근거(`ReadMeetingApprovalBasisHandler`)가 읽는 요청과 같다. 위 사실대로 이 요청이 검토 중에는 검토본의 요청이고 확정 뒤에는 동결 검토본의 요청이다.

상태는 세 값이다. SUMMARY 영역이 성공이면 `SUCCEEDED`, 실패면 `FAILED`, 요청이 없거나 callback 전이거나 요청 영역에 SUMMARY 가 없으면 `NOT_AVAILABLE` 이다. RELATIONS 만 성공하고 SUMMARY 가 실패한 노트가 있으므로 404 로 뭉개지 않는다. `FAILED` 의 오류 코드는 싣지 않는다. 검토 가능해진 뒤에는 재요청할 수 없어 화면이 오류 코드에 따라 다르게 할 일이 없다.

**수신 검증을 SUMMARY 로 넓힌다.** `MeetingAnalysisCallbackReader.read` 가 SUMMARY 도 결과 DTO 로 읽는다. 기존 `REFERENCE_OUT_OF_SCOPE` 가 SUMMARY 의 명제 참조까지 보고, SUMMARY 가 가리키는 관계 키 `{source, target, kind}` 가 같은 callback 의 RELATIONS 결과에 있는지 새 규칙으로 본다. 규칙 둘을 더 둔다.

- **SUMMARY 가 성공이면 같은 callback 의 RELATIONS 도 성공이어야 한다.** APP-577 은 RELATIONS 가 실패하면 SUMMARY 도 실패로 끝낸다고 정했지만 서버는 확인하지 않는다. RELATIONS 가 실패한 callback 에는 검토본이 생기지 않으므로, 이 규칙이 없으면 요약은 성공인데 참조를 풀 검토 항목이 없다
- **클러스터와 문단의 `ordinal` 집합이 같고, 헤드라인·리드 문장이 가리키는 번호가 그 안에 있으며, 클러스터가 없으면 헤드라인이 null 이어야 한다.** AI 계약은 이 짝을 스키마 설명으로만 적었고 스키마가 강제하지 않는다. 이 규칙이 없으면 `topics[]` 로 합칠 때 짝이 없는 원소가 생긴다

모양은 `openapi3-ai.yml` 의 SUMMARY 결과 스키마가 정하고 이 spec 에 다시 적지 않는다. `MeetingSummaryReader.overview` 도 같은 형식 있는 결과에서 헤드라인·리드를 꺼낸다.

**응답은 AI 모양을 옮기지 않고 화면 어휘로 다시 조립한다. 정보는 빼지 않는다.**

- 클러스터와 문단을 `ordinal` 로 짝지어 `topics[]` 하나로 합친다. 문단의 주제 문장은 `title` 이다
- 모든 명제 참조를 검토 항목 `itemId` 로 푼다. 판 없이 `proposalId` 로 맞춘다 — 제안 조회와 같은 기준이다
- 문단 골격 `slots` 는 `outline`(결정·할 일·이슈와 어느 관계에도 안 붙은 항목)이다
- 클러스터의 관계마다 같은 callback RELATIONS 결과의 `label`·`reason`·판정·근거 발화를 붙인다. 문장이 가리키는 관계는 키만 싣는다
- 헤드라인·리드의 클러스터 번호는 주제 `ordinal` 이고, 클러스터 신호는 개수 이름으로 옮긴다
- 성공일 때만 AI 결과 판(`resultVersion`)을 싣는다
- 항목 내용·포함 여부·담당은 싣지 않는다. 그 정본은 검토 조회이고, 검토본은 저장마다 판이 오르지만 요약은 분석 요청마다 한 번 정해지므로 한 응답에 두면 어긋난다

필드와 null 규칙은 [docs/openapi.yaml](docs/openapi.yaml) 의 `MeetingReviewSummaryResponse` 다.

**풀리지 않는 참조는 불변식 위반이다.** 검토본은 callback 시점 원장의 명제 전부로 만들어지고(`CreateMeetingReviewHandler.ensure`), SUMMARY 는 그보다 앞선 요청 입력의 명제만 가리키며, 명제는 지워지지 않는다. SUMMARY 가 성공이면 수신 규칙상 RELATIONS 도 성공이라 검토본이 있다. 그래서 정상 흐름에서는 생기지 않고, 생기면 조용히 빼지 않고 500 으로 드러낸다.

### 분석 제안 대상과 선택

**대상 내용.** `replacements[].target` 에 대상 노드의 `kind`·`content`, 그 노드를 확정한 노트의 `noteId`·`noteTitle`, 확정 시각 `approvedAt`, 그사이 다른 확정이 끝냈으면 `endedAt` 을 싣는다. 노드 범위는 `ProjectKnowledgeRepository.findNode` 와 같다 — 이 노트 프로젝트의 확정된 검토본의 포함 항목 중 할 일이 아닌 것. 한 검토 조회의 대상 전부를 Querydsl 읽기 전용 DAO 질의 하나로 읽는다. 대상이 없으면 불변식 위반이다. callback 수신이 도착을 확인했고, 확정된 회의는 지워지지 않으며(`meeting_approvals.note_id` RESTRICT), 노트의 프로젝트는 바뀌지 않는다(`Note.projectId`).

**선택 저장 자리.** 검토 항목이 소유하는 자식 표 `meeting_review_item_decisions` 를 둔다. 열은 항목 ID·대상 ID·선택이고, 기본키는 (항목, 대상), 항목 FK 는 CASCADE 다. 인용(`meeting_review_item_citations`)과 같은 방식이다. 값 규칙은 DB CHECK 가 아니라 코드가 지킨다(APP-570 관례). pro-34 는 아직 `dev` 에 없고 APP-563 도 V46 을 제자리에서 고쳤으므로 **V46 을 제자리에서 고친다.**

제안은 callback 원문에만 있고 표로 풀지 않는다(APP-563). 선택은 제안 행이 아니라 **대상 ID** 로 가리킨다. 대체는 대상 노드 `itemId`, 할 일 변경은 대상 할 일 ID 다. 둘 다 TSID 라 한 열에서 겹치지 않는다.

**요청.** `PATCH /v1/notes/{noteId}/meeting-review/items/{itemId}` 본문에 `decisions: [{targetId, decision}]` 를 더한다. 생략하면 모든 선택을 유지하고, 준 대상만 바꾸며, `decision` 이 null 이면 그 선택을 지운다. 같은 대상을 두 번 주면 형식 위반이다.

- 대체 제안의 대상에는 `END`·`KEEP`, 할 일 변경 제안의 대상에는 `APPLIED`·`KEEP` 만 받는다
- 대상이 그 항목의 현재 제안(최신 callback 의 RELATIONS 결과)에 없거나 제안 종류와 맞지 않는 값이면 400 이다. 현재 제안은 `MeetingReviewSuggestionHandler` 가 계산하는 것을 그대로 쓴다
- 선택이 바뀌면 항목 판과 검토본 판이 오르고 `edited` 는 바뀌지 않는다. `edited` 는 사람이 내용·포함·담당·기한을 고쳤다는 뜻이다. 같은 값이면 판이 오르지 않는다
- CAS 는 항목 수정과 같은 `expectedReviewVersion`·`expectedItemRevision` 이다
- `APPLIED` 는 기록일 뿐이다. 할 일은 web 이 할 일 API 로 바꾸고 바꾼 사람·값은 할 일 이력이 남긴다(APP-563)

**조회.** 검토 조회의 `replacements[]`·`taskChanges[]` 에 `decision` 을 싣는다. 안 골랐으면 null 이다. 선택은 저장할 때 그 항목의 현재 제안만 받고, 검토본이 생긴 뒤에는 분석을 다시 요청할 수 없어(`RequestMeetingAnalysisService` 는 흐름 상태가 분석 실패·요청 전일 때만 재요청을 받는다) 제안이 바뀌지 않는다. 그래서 현재 제안에 없는 대상의 선택은 정상 흐름에서 생기지 않는다.

### 확정

확정 본문에서 `endNodeIds` 를 뺀다. **끝낼 노드는 포함된 검토 항목의 현재 대체 제안 중 `END` 로 저장된 대상**이다. 현재 제안은 확정 근거(`ReadMeetingApprovalBasisHandler`)가 읽은 최신 RELATIONS 결과로 계산한다. 제외된 항목의 선택은 쓰지 않는다 — 그 항목은 노드가 되지 않으므로 대체할 것이 없다.

포함 항목에 저장된 `END` 가 현재 대체 제안에 없거나 그 노드가 이 프로젝트에 없으면 조용히 빼지 않고 불변식 위반(500)으로 멈춘다. 앞의 조회 절대로 정상 흐름에서는 생기지 않고, 생겼다면 사람이 끝내기로 고른 결정이 확정에서 사라지는 것이라 드러내야 한다.

다른 확정이 이미 끝낸 노드는 건너뛰고 처음 끝낸 확정을 유지한다(`MeetingReviewItemRecord.end` 의 규칙). 그래서 `ApproveMeetingReviewHandler.end` 가 내던 `NODE_NOT_CURRENT` 는 쓰는 곳이 없어지고 지운다. 이 사유는 `PROJECT_KNOWLEDGE_CONFLICT` 하나로 나가 응답에 실리지 않는다.

같은 요청 재전송의 본문 대조(`MeetingApproval.requireSameRequest`)는 그대로다.

### 이슈·질문의 담당·기한

담당·기한을 받는 kind 는 `ACTION_ITEM`·`ISSUE`·`QUESTION` 이다. 규칙은 한 곳에 두고 추가·수정이 같이 부른다. 그 밖의 kind 는 지금처럼 400 이고, 거절 사유 `ASSIGNEE_ON_NON_TASK` 는 뜻에 맞게 이름을 바꾼다. 담당 후보 규칙(`AssigneeHandler.assignableOnNote`)과 조회 때 회의 라벨을 푸는 규칙은 할 일과 같다.

확정은 이슈·질문을 할 일로 승격하지 않는다. 담당·기한은 노드가 된 검토 항목 행에 그대로 남고, web 은 확정 뒤에도 동결 검토본 조회에서 본다.

**서버 내부 지식 조회와 개념 요약 입력에는 노드의 담당·기한을 싣지 않는다.** `ProjectKnowledgeQueryDaoImpl` 은 노드의 담당·기한을 계속 null 로 내고, `ProjectAnalysisProjectInput` 도 그 값을 쓴다. heymoa-ai 의 `ApprovedItem` 이 할 일이 아닌 항목의 담당을 거절하기 때문이다.

분석은 이슈·질문 담당을 매핑하지 않는다. `CreateMeetingReviewHandler.ensure` 가 할 일 항목에만 분석 담당을 싣는 것은 그대로다.

### 권한

새 권한 규칙을 만들지 않는다. 노트 멤버는 그 노트가 속한 워크스페이스의 멤버다(`NoteAccessHandler.requireNoteMember`). 검토 쓰기는 노트 멤버이면서 회의 시작자이고 회의가 끝났어야 한다(`MeetingReviewAccessHandler.lockReview`).

| 경로 | 권한 | 거부 |
|---|---|---|
| 요약 조회 | 노트 멤버 | 비멤버 404 `WORKSPACE_NOT_FOUND` |
| 검토 조회 (대상 내용·선택 포함) | 노트 멤버 | 비멤버 404 |
| 선택 저장, 이슈·질문 담당·기한 저장 | 회의 시작자 · 회의 종료 · 확정 전 | 비멤버 404, 비시작자 403 `NOT_MEETING_STARTER`, 확정된 검토본 409 |
| 확정 | 워크스페이스 멤버 · 회의 시작자 · 회의 종료 | 기존 그대로 |

`END` 를 저장하는 사람과 확정하는 사람이 같은 회의 시작자라 선택과 확정의 주체가 어긋나지 않는다.

대상 내용은 **다른 노트**의 내용과 제목이다. 대상은 callback 수신에서 같은 프로젝트의 노드로 확인되고 권한 단위가 워크스페이스라, 조회자는 그 노트를 원래 읽을 수 있다. 새로 드러나는 정보는 없다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 요약을 검토 조회의 필드로 싣기 | 검토본은 저장마다 판이 오르고 요약은 분석 요청마다 한 번 정해진다. 한 응답에 두면 판마다 요약이 다시 실리고, 요약 조립 실패가 검토 조회를 깨뜨린다 |
| SUMMARY 원문을 그대로 넘기기 | `openapi3-ai.yml` 의 변경이 공개 계약으로 번지고, web 이 명제 참조를 검토 항목과 직접 맞춰야 한다 |
| AI 모양을 필드 이름 그대로 서버 DTO 로 옮기기 | 클러스터와 문단 두 배열을 web 이 `ordinal` 로 짝지어야 하고 참조가 원장 명제라 검토 항목과 따로 논다. 사용자가 화면 어휘로 다시 조립하는 안을 골랐다 |
| 화면이 쓰는 필드만 추려 내기 | 그래프 보기가 무엇을 쓸지 web 이 정하기 전에 서버가 잘라 낸다. 사용자가 제공할 수 있는 정보 전부를 싣기로 했다 |
| 요약에 항목 내용·kind·포함 여부를 펼쳐 싣기 | 검토본을 고쳤는데 문장은 옛 내용을 말하는 어긋남이 한 응답 안에 생기고, 검토본 판이 오를 때마다 요약 응답도 바뀐다 |
| 풀리지 않는 참조를 빼고 WARN 로그 | 문장이나 구성원이 조용히 빠진다 |
| 참조마다 `itemId`(nullable)와 원장 명제 참조를 함께 싣기 | 정상 흐름에서 생기지 않는 경우를 위해 계약이 두 배가 되고 web 이 두 모양을 다뤄야 한다 |
| SUMMARY 를 조회 때 검증 | 계약 위반이 조회 500 으로만 드러나고 AI 는 모른다. 받는 경계에서 거절해야 보낸 쪽이 안다 |
| 선택을 검토본 자식 표에 두고 검토본 판만 CAS | 항목 수정과 CAS 가 달라지고 전용 경로가 하나 더 필요하다 |
| 선택을 제안마다 행으로 풀어 제안 ID 로 가리키기 | 제안은 callback 원문에만 두고 표로 풀지 않는다(APP-563). 대상 ID 로 가리키면 풀지 않고 맞출 수 있다 |
| `endNodeIds` 를 남기고 저장된 `END` 와 어긋나면 409 | 같은 사실이 두 경로로 전달되고 어긋날 자리가 생긴다 |
| 이미 끝난 노드를 409 로 막기 | 사람이 할 수 있는 일은 `KEEP` 으로 바꾸는 것뿐이고, 노드는 이미 끝나 잃는 것이 없다 |
| 이슈·질문 담당·기한을 AI 지식 조회에도 싣기 | heymoa-ai `ApprovedItem` 불변식을 같은 시점에 고쳐야 하고, 한쪽만 먼저 나가면 지식 읽기와 개념 요약이 실패한다. 지금 AI 에 이 값을 쓸 곳이 없다 |
| SUMMARY 에도 필드마다 거절 사유 코드를 두는 지금 방식 적용 | 코드는 로그에만 쓰이는데 필드가 늘 때마다 enum 이 는다. 서버가 해석하지 않는 AI 출력 품질까지 서버가 코드로 관리하게 되고, AI 검증으로 규칙을 넘긴 APP-547 과 방향이 반대다 |
| SUMMARY 만 새 방식으로 두고 기존 사유 정리는 별도 이슈 | 한 경계 안에 두 방식이 섞인다. 사용자가 이 이슈에서 함께 정리하기로 했다 |
| 거절을 catch 해 요청 ID 를 로그로 남기고 다시 던지기 | 같은 거절이 두 줄 남고 예외 흐름이 갈라진다. 예외가 식별자를 들고 한 번만 로그에 남는 쪽이 단순하다 |
| 거절 수를 지표로 세기 | 구조화된 로그 한 줄로 셀 수 있다. 예외를 만드는 자리마다 계측을 붙이면 예외 처리가 흩어진다 |
| 이슈에서 「할 일로 만들기」로 대신하기 | 서버 변경은 없지만 이슈와 새 할 일의 연결이 남지 않아 이슈가 풀렸는지 따라갈 수 없다 |
| 담당·기한용 노드 칼럼 추가 | 칸이 이미 `meeting_review_items` 에 있다 |

## 범위 밖

- 사람이 항목을 고쳐도 요약 글을 다시 만들지 않는다. 요약 재생성 요청, 그래프 좌표 계산, 프로젝트 개념 요약의 공개 경로는 넣지 않는다
- 할 일 변경을 확정 트랜잭션에서 반영하지 않는다(APP-563). 여기서는 선택만 남긴다
- 검토 항목·선택의 수정 이력 표를 두지 않는다. 현재 선택만 남긴다(APP-563 에서 검토 항목 이력 표를 기각한 이유와 같다)
- 분석이 이슈·질문의 담당·기한을 매핑하지 않고, 확정 뒤 이슈·질문 담당·기한을 고치는 API 를 넣지 않는다
- 노드의 담당·기한을 heymoa-ai 로 보내는 경로(내부 지식 조회, 개념 요약 입력)는 바꾸지 않는다. AI 가 쓸 곳이 생기면 AI 불변식과 함께 따로 낸다
- SUMMARY `FAILED` 의 오류 코드를 공개하지 않는다
- 챗봇 노트 맥락이 SUMMARY 를 더 읽게 바꾸지 않는다. `overview` 가 같은 형식 있는 결과를 읽게만 한다
- 회의 시작자가 워크스페이스를 떠나면 아무도 선택을 저장하거나 확정하지 못한다. APP-563 부터의 제약이고 이번에 바꾸지 않는다

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| AI 의 SUMMARY 출력이 `openapi3-ai.yml` 과 다르거나(목록의 null 원소 포함) 참조·`ordinal` 짝이 어긋나거나 RELATIONS 없이 성공 | callback 400 과 WARN 한 줄(공통 예외 이름, 분석 요청 ID, 깨진 불변식, 깨진 필드 경로) | callback 전체가 거절되어 분석 상한 뒤 흐름 상태가 분석 실패. RELATIONS 도 저장되지 않는다 | 어긋난 쪽을 고친 뒤 회의 시작자가 재요청한다. 서버 AI 응답 읽기는 모르는 필드와 목록의 null 원소를 거절하므로 server·ai pro-34 는 같은 시점에 병합한다 |
| 이 변경 전에 저장된 callback (로컬·개발 DB) | 요약 조회 500 | 그 노트의 요약 | V46 제자리 수정이라 어차피 빈 DB 에서 다시 기동한다. 운영에는 pro-34 가 나간 적이 없다 |
| 요약 조립 불변식 위반 | 500 과 ERROR 로그 | 그 노트의 요약만. 검토 조회는 영향 없음 | 코드 수정 |
| 대체 대상 조회 불변식 위반 | 검토 조회 500 | 그 노트의 검토 조회 | 코드 수정 |
| 확정의 종료 적용 불변식 위반 | 확정 500 과 ERROR 로그 | 그 노트의 확정. 트랜잭션이 되돌려져 할 일·관계·종료가 하나도 쓰이지 않는다 | 코드 수정 |
| 할 일 API 반영은 성공했는데 `APPLIED` 저장이 409·5xx | web 이 저장 응답으로 안다 | 제안이 열린 채 남는다 | web 이 다시 읽고 저장한다. 할 일의 현재 판이 제안 대상 판보다 올랐는지로 보조 표시할 수 있다 |
| 옛 web 이 확정 본문에 `endNodeIds` 를 보냄 | 감지되지 않는다 — 공개 REST 요청은 모르는 필드를 무시한다 | 저장된 `END` 가 없으면 노드가 끝나지 않고 확정은 성공한다 | 확정 뒤 끝난 노드는 되돌리는 API 가 없으므로 web 이 이 계약으로 먼저 옮겨야 한다. APP-464 가 아직 착수 전이라 옛 클라이언트는 없다 |
| 같은 항목을 두 사람이 동시에 고르거나 고침 | 409 | 한쪽 저장이 거절된다 | 다시 읽고 저장한다. 저장 권한이 회의 시작자 한 명이라 드물다 |

되돌릴 수 없는 지점은 확정이다. 저장된 `END` 로 끝낸 노드의 `ended_at` 은 되돌리는 경로가 없다 — 지금의 `endNodeIds` 와 같은 성질이다. 스키마 변경은 운영 배포 전 V46 제자리 수정이라 되돌릴 데이터가 없다.

## 열린 질문

- 없습니다

## 성공 기준

- [ ] SUMMARY 가 성공한 노트의 요약을 조회하면 `SUCCEEDED` 이고, 주제 수가 callback 의 클러스터 수와 같으며, callback 의 리드 문장·문단 문장·구성원·골격 참조가 빠짐없이 검토 항목 `itemId` 로 나온다
- [ ] 요약 주제의 관계마다 같은 callback RELATIONS 결과의 이름·이유·판정·근거가 붙어 나온다
- [ ] RELATIONS 만 성공하고 SUMMARY 가 실패한 노트는 `FAILED`, 분석 요청이 없거나 callback 전이거나 SUMMARY 를 요청하지 않은 노트는 `NOT_AVAILABLE` 이다
- [ ] 확정한 노트를 조회하면 확정 때의 최신 요청의 요약이 나온다
- [ ] SUMMARY 모양이 틀렸거나, 요청 범위 밖 명제를 가리키거나, RELATIONS 결과에 없는 관계 키를 가리키거나, RELATIONS 가 실패했는데 SUMMARY 가 성공이거나, 클러스터와 문단의 `ordinal` 이 짝이 맞지 않거나 헤드라인·리드가 없는 번호를 가리키는 callback 은 400 으로 거절되고 요청 행에 저장되지 않는다
- [ ] `endsTarget` 인 관계가 할 일을 가리키는 callback 은 400 으로 거절된다
- [ ] 회의·프로젝트 분석의 접수 응답이나 callback 을 거절하면 WARN 한 줄에 분석 요청 ID·깨진 불변식·깨진 필드 경로가 남고, 필드 값과 본문은 남지 않는다
- [ ] 보관한 요청 본문이나 저장된 callback 원문을 서버가 다시 읽다 실패하면 400 이 아니라 500 이다
- [ ] 대체 제안이 붙은 항목을 조회하면 대상 노드의 kind·내용·출처 노트 ID·제목·확정 시각이 나오고, 다른 확정이 끝낸 노드는 종료 시각이 나온다
- [ ] 회의 시작자가 선택을 저장한 뒤 다른 노트 멤버로 조회해도 같은 `decision` 이 나오고, 오래된 판으로 저장하면 409 다
- [ ] 항목의 현재 제안에 없는 대상이나 제안 종류에 맞지 않는 값을 저장하면 400 이다
- [ ] 선택을 저장하면 항목 판과 검토본 판이 오르고 `edited` 는 그대로다. `APPLIED` 를 저장해도 할 일의 판은 그대로다
- [ ] 대체 대상에 `END` 를 저장하고 `endNodeIds` 없는 본문으로 확정하면 그 노드가 끝난다. 제외된 항목의 `END`, `KEEP`, 고르지 않은 제안의 대상은 끝나지 않는다
- [ ] 다른 확정이 먼저 끝낸 노드에 `END` 가 저장돼 있어도 확정은 성공하고, 그 노드는 처음 끝낸 확정을 유지한다
- [ ] 이슈·질문 항목에 담당·기한을 넣어 추가·수정하면 검토 조회와 확정 뒤 동결 검토본 조회에 나오고, 결정·안건·현황·인사이트에 넣으면 400 이다
- [ ] 이슈·질문을 확정해도 할 일이 생기지 않고, 내부 지식 조회에서 그 노드의 담당·기한은 null 이다
- [ ] 노트 멤버가 아니면 요약·검토 조회가 404, 회의 시작자가 아니면 선택·담당 저장이 403, 확정된 검토본에 선택을 저장하면 409 다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 뒤 검토 화면(<issue id="76c576d3-e0c7-4a6b-ad62-81865c1c4334" href="https://linear.app/minswon/issue/APP-464/회의-뒤-분석-검토-화면-흐름-상태-충돌-표시-담당기한-사람-수정-revision-저장-반영">APP-464</issue>)은 항목을 결정 · 할 일 · 이슈·질문 · 참고 섹션으로 관리하고, 요약 보기와 그래프 보기 둘로 봅니다. 지금 공개 계약으로 그리려면 `meeting-review` 계약에 세 군데가 비어 있습니다. 셋 다 같은 계약을 고치므로 한 이슈로 묶어 web 이 계약 미러를 한 번만 갱신하게 합니다.

**1. 요약을 읽을 곳이 없습니다.** AI 의 회의 분석은 SUMMARY 영역(<issue id="d5438acd-2503-4c4b-ac02-e6c2f05a97e7" href="https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역">APP-577</issue>)으로 주제 묶음(`clusters`)과 주제별 문단(`paragraphs`)을 내고, 서버는 그 결과를 콜백 원문(`meeting_analysis_requests.callback_body`)으로 보관합니다. 그런데 공개 경로가 없습니다. `MeetingAnalysisCallbackReader` 는 챗봇 맥락에 쓰려고 `headline` · `lead` 만 꺼냅니다. <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> spec 의 표시 규칙은 검토 가능부터 확정 뒤까지 「포함 항목과 SUMMARY」를 보인다고 정했지만 web 이 읽을 곳이 없습니다. 요약 보기(개요 · 주제별 항목 묶음 · 연결된 항목)와 그래프 보기(주제별로 뭉친 항목과 관계)가 모두 이 응답으로 그려집니다.

**2. 분석 제안을 처리할 수 없습니다.** 검토 조회는 항목마다 대체 제안(`replacements`, 이전 결정을 끝낼지)과 기존 할 일 변경 제안(`taskChanges`, 기존 할 일을 바꿀지)을 싣습니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue>). 두 가지가 비어 있습니다.

* 끝낼 이전 결정이 무엇인지 모릅니다. `ReplacementResponse` 는 `target{itemId, revision}` · `kind` · `label` · `reason` 뿐입니다. 사람이 끝낼지 고르려면 그 결정의 내용과 어느 회의에서 확정됐는지가 보여야 합니다. 할 일 변경은 `taskId` 로 할 일 목록에서 찾을 수 있지만, 지식 노드는 공개 조회로 id 하나를 읽을 방법이 없습니다.
* 고른 결과가 남지 않습니다. 대체 선택은 확정 본문 `endNodeIds` 로만 전달되어, 확정 전에 새로고침하거나 다른 참석자가 열면 처음 상태로 돌아갑니다. 할 일 변경은 할 일 API 로 반영하면 할 일 이력에 남지만, 「유지」를 골랐다는 사실은 남지 않아 같은 제안이 계속 열린 채로 보입니다.

**3. 이슈·질문에 담당 · 기한을 둘 수 없습니다.** 할 일처럼 이슈·질문도 누가 언제까지 풀지를 검토에서 정해야 확정 뒤 주인 없는 미해결 이슈가 남지 않습니다. 지금 서버는 할 일이 아닌 항목의 담당 · 기한을 거절합니다. 검토 항목 표에는 담당 · 기한 칸이 이미 있지만, 확정 뒤 담당 · 기한은 `project_tasks` 에만 있어 이슈 노드에는 둘 곳이 없습니다.

이 이슈가 끝나면 web 이 노트 하나의 회의 요약을 주제 묶음과 항목 참조까지 읽고, 사람이 항목 옆에서 이전 결정의 내용을 보고 끝내기 · 유지, 반영 · 유지를 골라 그 선택이 누가 열어도 같게 보이며, 이슈·질문에 담당과 기한을 정해 확정 뒤 지식 조회에서도 볼 수 있습니다.

## 하는 것

### 1. 회의 요약 조회

- [ ] `GET /v1/notes/{noteId}/meeting-review/summary` 를 둡니다. 노트 멤버가 읽습니다
- [ ] 검토본을 만든 분석 요청의 SUMMARY 영역을 읽어 내립니다. 확정 뒤에는 동결 검토본의 요청을 읽습니다
  * `headline`
  * `lead[{ text, clusters: [ordinal] }]`
  * `paragraphs[{ ordinal, topic, sentences: [{ text, proposals: [ref], relations: [rel] }], slots, open: [ref] }]`
  * `clusters[{ ordinal, agenda, center, members: [{ proposal: ref, kind, uncertain }], relations: [rel], also: [ref], signals }]`
  * `ref = { proposalId, revision }`, `rel = { source: ref, target: ref, kind }`
- [ ] 영역 상태를 함께 내립니다: `SUCCEEDED` · `FAILED` · `NOT_AVAILABLE`(검토본이 없거나 SUMMARY 를 요청하지 않은 노트). RELATIONS 만 성공하고 SUMMARY 가 실패한 노트가 있으므로, 실패를 404 로 뭉개지 않습니다
- [ ] 참조 모양은 검토 항목의 `originalProposalRef` 와 맞춥니다. web 이 요약 참조와 검토 항목을 이것으로 잇습니다

### 2. 분석 제안의 내용과 선택

- [ ] `replacements[].target` 에 이전 노드의 `kind` · `content`, 그 노드를 확정한 노트(`noteId` · `noteTitle`), 확정 시각을 싣습니다. 콜백 수신 검증이 쓰는 `ProjectKnowledgeRepository.findNode` 와 같은 조회로 채웁니다
- [ ] 이전 노드가 그사이 다른 확정으로 끝났으면 종료 시각을 함께 내립니다
- [ ] 제안마다 사람의 선택을 검토본에 저장합니다
  * 대체: `END` · `KEEP` · 아직 안 고름(`null`)
  * 할 일 변경: `APPLIED` · `KEEP` · 아직 안 고름(`null`)
- [ ] 선택은 `PATCH /v1/notes/{noteId}/meeting-review/items/{itemId}` 로 받고, 항목 수정과 같은 CAS(`expectedReviewVersion` · `expectedItemRevision`)를 씁니다. 제안은 대상 id(대체는 `itemId`, 할 일 변경은 `taskId`)로 가리킵니다
- [ ] 검토 조회의 `replacements[]` · `taskChanges[]` 에 `decision` 을 싣습니다
- [ ] 확정 때 `endNodeIds` 와 저장된 `END` 선택을 맞춥니다(방식은 열린 질문)

### 3. 이슈·질문의 담당 · 기한

- [ ] kind 가 `ACTION_ITEM` · `ISSUE` · `QUESTION` 이면 검토 항목 추가 · 수정에서 담당 · 기한을 받습니다. 그 밖의 kind 는 지금처럼 거절합니다
- [ ] 확정할 때 이슈·질문 노드에 담당 · 기한을 저장합니다. 할 일로 승격하지 않습니다
- [ ] 지식 조회(목록 · 이력 · 관계 확장 끝점)에 이슈·질문의 담당 · 기한을 싣습니다. 화자 참조 담당은 할 일과 같은 규칙으로 풉니다

### 공통

- [ ] `openapi3-server.yml` 에 한 번에 반영합니다
- [ ] 셋은 서로 의존하지 않으므로 커밋은 나눠도 됩니다. 요약 조회가 web 요약 · 그래프 보기를 가장 크게 막으니 먼저 합니다

## 안 하는 것

### 1. 회의 요약 조회

* 사람이 검토에서 항목을 고쳐도 요약 글을 다시 만들지 않습니다. 요약은 분석 때의 글입니다
* 그래프 좌표를 계산하지 않습니다. 배치는 web 이 합니다
* 요약 재생성 요청과 프로젝트 개념 요약 공개 경로는 넣지 않습니다

### 2. 분석 제안의 내용과 선택

* 할 일 변경을 확정 트랜잭션에서 반영하지 않습니다. <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> 결정대로 web 이 할 일 API 로 반영하고, 여기서는 반영했다는 선택만 남깁니다
* 사람이 제안과 다르게 고친 담당 · 기한 · 상태를 검토본에 따로 저장하지 않습니다. 실제 값과 바꾼 사람은 할 일 이력이 남깁니다
* 선택 이력 표를 두지 않습니다. 현재 선택만 남깁니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> 에서 검토 항목 수정 이력 표를 기각한 것과 같은 이유)

### 3. 이슈·질문의 담당 · 기한

* AI 가 이슈·질문의 담당 · 기한을 매핑하지 않습니다. 사람이 검토에서 정합니다
* 확정 뒤 이슈·질문의 담당 · 기한을 고치는 API 는 넣지 않습니다. 필요해지면 따로 냅니다
* 결정 · 현황 · 인사이트 · 안건에는 받지 않습니다

## 완료 기준

### 1. 회의 요약 조회

- [ ] SUMMARY 성공 콜백을 받은 노트를 조회하면 콜백의 `clusters` · `paragraphs` · `lead` 가 빠짐없이 나옵니다
- [ ] SUMMARY 만 실패한 노트는 `FAILED`, 분석 전 노트와 구형 결과만 있는 노트는 `NOT_AVAILABLE` 입니다
- [ ] 분석을 다시 요청해 검토본이 새 요청을 가리키면 새 요약이, 확정 뒤에는 동결 검토본의 요약이 나옵니다
- [ ] 노트 멤버가 아니면 거부됩니다

### 2. 분석 제안의 내용과 선택

- [ ] 대체 제안이 붙은 항목을 조회하면 이전 결정의 내용 · 출처 노트 · 확정 시각이 나옵니다
- [ ] 선택을 저장한 뒤 다른 사용자로 조회해도 같은 선택이 나오고, 오래된 판으로 저장하면 409 입니다
- [ ] 할 일 변경을 `APPLIED` 로 저장해도 할 일은 바뀌지 않습니다(반영은 할 일 API 만 합니다)
- [ ] 확정 본문의 종료 노드와 저장된 `END` 선택이 어긋나는 경우가 정한 방식대로 처리됩니다

### 3. 이슈·질문의 담당 · 기한

- [ ] 이슈·질문 항목에 담당 · 기한을 넣어 추가 · 수정하면 거절되지 않고 검토 조회에 나옵니다. 결정에 넣으면 지금처럼 거절됩니다
- [ ] 확정 뒤 지식 조회에서 그 이슈의 담당 · 기한이 나오고, 화자에 이름을 붙이면 담당 표시가 그 이름으로 나옵니다
- [ ] 이슈·질문을 확정해도 할 일이 생기지 않습니다

## 위험과 열린 질문

### 1. 회의 요약 조회

* 검토 조회(`getMeetingReview`)에 필드로 싣는 방법도 있습니다. 검토본은 저장마다 판이 오르고 참석자가 다시 읽지만 요약은 분석 요청마다 한 번 정해지므로, 경로를 따로 두는 쪽을 제안합니다
* 콜백 원문을 그대로 공개 계약으로 굳히면 AI 계약(`openapi3-ai.yml`)의 SUMMARY 가 바뀔 때 공개 계약도 같이 바뀝니다. 그대로 넘길지 서버 DTO 로 한 번 옮길지 정합니다

### 2. 분석 제안의 내용과 선택

* **확정 본문** `endNodeIds` **를 남길지.** 남기면 저장된 선택과 대조해 어긋나면 거절하고, 빼면 확정이 저장된 `END` 를 그대로 씁니다. 빼는 쪽이 이중 전달이 없지만 확정 계약이 한 번 더 바뀝니다
* 제안은 콜백 원문에만 있고 표로 풀지 않습니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue>). 선택을 제안 id 를 키로 한 별도 행에 둘지 항목 행에 둘지는 이 원칙과 맞춰 정합니다
* 할 일 API 반영은 성공했는데 `APPLIED` 저장이 실패하면 제안이 열린 채 남습니다. web 은 할 일의 현재 판이 제안 대상 판보다 올랐는지로 보조 표시할 수 있습니다

### 3. 이슈·질문의 담당 · 기한

* 서버를 바꾸지 않는 대안은 이슈에서 「할 일로 만들기」입니다. 지금 계약으로 이슈 내용의 할 일 항목을 추가하면 되지만, 원래 이슈와 새 할 일의 연결이 남지 않아 이슈가 풀렸는지 따라갈 수 없습니다
* 노드 표에 칼럼을 더합니다. <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> · <issue id="bbfc0bdb-cc36-4061-a94c-7e6438db880d" href="https://linear.app/minswon/issue/APP-570/pro-34-스키마마이그레이션-통일-jsonb-참조-해체-옛-관례-적용-v46v57-을-하나로">APP-570</issue> 관례대로 운영 전 마이그레이션에 합칠지 새 버전으로 낼지 정합니다

---

* 선행: 없음
* 후속: <issue id="76c576d3-e0c7-4a6b-ad62-81865c1c4334" href="https://linear.app/minswon/issue/APP-464/회의-뒤-분석-검토-화면-흐름-상태-충돌-표시-담당기한-사람-수정-revision-저장-반영">APP-464</issue> (요약 · 그래프 보기, 항목에 붙은 제안, 이슈·질문 섹션)
* 관련: <issue id="d5438acd-2503-4c4b-ac02-e6c2f05a97e7" href="https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역">APP-577</issue> (SUMMARY 영역 생성), <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> (표시 규칙 · 콜백 원문 정본 · 분석 제안 · 할 일 반영 결정), <issue id="bbfc0bdb-cc36-4061-a94c-7e6438db880d" href="https://linear.app/minswon/issue/APP-570/pro-34-스키마마이그레이션-통일-jsonb-참조-해체-옛-관례-적용-v46v57-을-하나로">APP-570</issue> (마이그레이션 관례)
* 합친 이슈: <issue id="2c4af952-c7aa-4287-abe8-97cb4e37782d" href="https://linear.app/minswon/issue/APP-593/검토-조회의-분석-제안-대체-대상-내용-끝내기반영-선택-저장">APP-593</issue> (분석 제안), <issue id="7754f7a7-6fee-4143-99ca-2efb75170504" href="https://linear.app/minswon/issue/APP-594/이슈질문-검토-항목의-담당기한">APP-594</issue> (이슈·질문 담당 · 기한) — 취소
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md` — docs `docs/pro-34/specs` @ `6e7e7ff`
* 근거: server `pro-34/회의-결과-확정과-프로젝트-연결` @ `079e8a82`
  * 요약: `MeetingAnalysisCallbackReader.kt:45`, `MeetingReviewController.kt:28`
  * 분석 제안: `MeetingReviewResponse.kt:53-65`
  * 담당 · 기한 거절: `AddMeetingReviewItemService.kt:39`, `UpdateMeetingReviewItemService.kt:29`
* APP 브랜치 base: `pro-34/회의-결과-확정과-프로젝트-연결`
```

### Linear 댓글 원문

#### 댓글 ccb529ff-6a8f-450b-9f2b-5180c9486071

```json
{
  "id": "ccb529ff-6a8f-450b-9f2b-5180c9486071",
  "attachments": [],
  "createdAt": "2026-09-14T12:15:31.778Z",
  "updatedAt": "2026-09-14T12:24:30.431Z",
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
반영: server `pro-34/회의-결과-확정과-프로젝트-연결` @ `c6132752` ([PR #208](https://github.com/team-minswon/heymoa-server/pull/208)) · docs `docs/pro-34/specs` @ `18be01a`(spec·계약 미러), `043fe3a`(코드리뷰 뒤 spec 보완)

**된 것**
- `GET /v1/notes/{noteId}/meeting-review/summary` — 보관한 SUMMARY 를 주제·검토 항목 ID·관계 이름과 근거로 다시 조립해 노트 멤버에게 냅니다. 상태는 `SUCCEEDED`·`FAILED`·`NOT_AVAILABLE`, 멤버가 아니면 404 입니다 (`MeetingReviewControllerApiTest`·`MeetingReviewSummaryFactoryTest`)
- 분석 제안의 선택 — 검토 항목 `PATCH` 의 `decisions` 로 대체 `END`·`KEEP`, 할 일 변경 `APPLIED`·`KEEP` 을 저장합니다. 다른 멤버의 조회에도 같은 `decision` 과 대체 대상의 내용·출처 회의·확정 시각·종료 시각이 나옵니다. 오래된 판은 409, 제안에 없는 대상·종류에 안 맞는 값은 400 입니다 (`MeetingReviewServiceIT`·`MeetingReviewControllerApiTest`)
- 확정 본문에서 `endNodeIds` 를 뺐습니다. 포함 항목에 저장된 `END` 노드를 끝내고, 다른 확정이 먼저 끝낸 노드는 건너뛰어 첫 확정을 유지합니다. 제외 항목의 `END`·`KEEP`·고르지 않은 대체는 끝내지 않습니다 (`ApproveMeetingReviewServiceIT`)
- 이슈·질문 검토 항목이 담당·기한을 받습니다. 결정에 주면 400 이고, 이슈를 확정해도 할 일이 생기지 않습니다
- AI 결과(접수 응답·callback) 거절이 공통 예외 하나로 모였습니다. WARN 한 줄에 분석 요청 ID·깨진 불변식·깨진 필드 경로가 남고 필드 값·본문은 남지 않습니다. SUMMARY 도 수신 때 참조·`ordinal` 짝·관계 키·RELATIONS 성공을 검사하고, 목록의 null 원소도 필드 경로로 거절합니다 (`MeetingAnalysisCallbackReaderTest`)
- 검증: `./gradlew clean openapi3` 243 클래스 · 1559 건 실패 0, 계약 69경로(`/summary` +1, 삭제 0) · `./gradlew spotlessCheck build` 통과 · PR CI(Build and format) 통과. 코드리뷰 1회차 P2 2건 반영(PR 코멘트)

**안 된 것**
- 이슈 본문의 「확정 뒤 지식 조회에 이슈·질문 담당·기한」은 하지 않았습니다. 지식 조회 네 경로가 모두 `/internal/v1/**` 이고 heymoa-ai `ApprovedItem` 이 할 일이 아닌 항목의 담당을 거절해, 담당·기한은 확정된 노드에만 저장하고 AI 로 보내지 않습니다(spec 결정). AI 가 쓸 곳이 생기면 AI 불변식과 함께 따로 냅니다
- web 계약 사본 갱신과 `pnpm orval` 은 APP-464 가 합니다
- server·ai pro-34 를 같은 시점에 병합해야 합니다. 서버의 AI 결과 읽기가 모르는 필드와 목록의 null 원소를 거절합니다
- 코드리뷰 P3 중 확정이 끝낼 노드를 대상마다 읽는 질의는 두었습니다(확정 한 번의 대상이 몇 개)
- docs `contracts/README.md` 의 `openapi3-server.yml` 상태 행이 「68경로 · APP-563」에 머물러 있습니다. 마감 스크립트의 쓰기 범위 밖이라 고치지 않았습니다
- spec 성공 기준 체크박스는 채우지 않았습니다

**설계와 달라진 것**
- 포함 항목에 저장된 `END` 가 현재 대체 제안에 없거나 노드가 없으면, 확정이 교집합으로 조용히 거르지 않고 500 으로 멈춥니다(③ 댓글, spec 반영)
- 코드리뷰 뒤 AI 결과 리더가 목록의 null 원소를 거절하고, 개념 요약 요청 본문 재읽기 실패가 503 에서 500 이 됐습니다(③ 댓글, spec `043fe3a` 반영)
```

#### 댓글 2122b807-46d7-45b5-becd-3fcbc0781f8d

```json
{
  "id": "2122b807-46d7-45b5-becd-3fcbc0781f8d",
  "attachments": [],
  "createdAt": "2026-09-14T12:22:53.377Z",
  "updatedAt": "2026-09-14T12:22:53.343Z",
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
**③ 설계와 다르게 간 것 — 코드리뷰 뒤 반영이 spec 에 빠짐**

PR #208 코드리뷰 1회차 수정(`f3b4bd69`)에서 spec 에 없던 동작 둘이 생겼습니다. docs 체크포인트를 그 커밋보다 먼저 올려서 병합된 spec(`18be01a`)에 빠졌습니다.

- **AI 결과 리더가 목록의 null 원소도 거절합니다.** `lead:[null]`·`members:[null]` 은 NPE 로 500 이 났습니다. 이제 `heymoaAiReader` 가 Jackson 오류로 거절해 필드 경로를 든 400 이 됩니다(예: `SUMMARY.lead[1]`). heymoa-ai 출력에 걸리는 제약이 하나 늘었고, 모르는 필드 거절과 같은 성질이라 server·ai 동시 병합 조건도 같습니다.
- **보관한 개념 요약 요청 본문을 다시 읽다 실패하면 503 이 아니라 불변식 위반 500 입니다**(`ProjectSummaryRequestReader`). spec 은 이 규칙이 걸리는 곳으로 `MeetingAnalysisRequestReader` 만 적었습니다.

spec 은 `docs/pro-34/specs` 를 base 로 새 docs 브랜치에서 고쳐 넣습니다.
```

#### 댓글 fdd02578-6f88-478d-a492-3fdacad12696

```json
{
  "id": "fdd02578-6f88-478d-a492-3fdacad12696",
  "attachments": [],
  "createdAt": "2026-09-14T11:44:25.122Z",
  "updatedAt": "2026-09-14T11:44:25.103Z",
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
**③ 설계와 다르게 간 것 — 확정의 종료 적용**

spec 의 모듈·실패 표는 「확정의 종료 적용」을 *저장된 `END` 와 현재 제안의 교집합을 끝낸다, 실패 없음* 으로 적었습니다. 구현은 교집합으로 조용히 거르지 않습니다. 포함 항목에 저장된 `END` 가 현재 대체 제안에 없거나 그 노드가 이 프로젝트에 없으면 불변식 위반(`check`, 500)으로 멈춥니다. 이미 끝난 노드를 건너뛰는 것은 그대로입니다.

**이유**
- 선택은 저장할 때 그 항목의 현재 제안만 받습니다(`DECISION_TARGET_UNKNOWN` 400).
- 검토본이 생긴 뒤에는 재분석이 막혀 제안이 바뀌지 않습니다. 재요청은 흐름 상태가 `ANALYSIS_FAILED`·`NOT_REQUESTED` 일 때만 받습니다(`RequestMeetingAnalysisService`).
- 그래서 어긋남은 정상 흐름에서 생기지 않습니다. 생기면 조용히 빼기보다 드러내는 편이 spec 원칙(불변식은 받는 경계에서 검사하고, 그 뒤는 `check`)과 맞습니다.

반영 커밋 `184c58db`. spec 은 마감에서 고칩니다.
```

#### 댓글 4af05378-a502-4948-bb27-bde07d206bff

```json
{
  "id": "4af05378-a502-4948-bb27-bde07d206bff",
  "attachments": [],
  "createdAt": "2026-09-14T10:45:21.221Z",
  "updatedAt": "2026-09-14T10:45:21.193Z",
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
③ 설계 변경: AI 결과 거절을 공통 예외로 모으고 관측성을 보완합니다. spec `docs/app-592/review-contract` @ `fb7cadd`

1단계를 구현하다가 AI 결과 거절에서 두 가지 문제를 찾아, 이 이슈에서 함께 정리하기로 했습니다.
- **사유 코드가 필드마다 붙어 있었습니다.** 회의 분석 55개, 프로젝트 분석 37개입니다. 이 코드는 로그에만 쓰이는데, 필드가 늘 때마다 enum도 늘었습니다.
- **거절 로그 한 줄에 어느 분석 요청인지가 없었습니다.** Jackson 형식 오류는 어느 필드가 깨졌는지도 남지 않았습니다.

**바뀐 것**
- AI 결과(접수 응답·콜백) 거절을 `AiResultInvalidException` 하나로 모읍니다. 이 예외는 분석 요청 ID, 깨진 불변식, 깨진 필드 경로를 들고, 기존 핸들러가 WARN 한 줄로 남깁니다. 응답은 지금처럼 400이고, 필드 값과 Jackson 원래 메시지는 남기지 않습니다.
- 사유 enum에는 서버가 기대는 불변식만 남깁니다. 회의 쪽은 9개, 프로젝트 쪽은 3개입니다. DTO의 모양 규칙은 코드 없이 필드 경로로 남습니다.
- SUMMARY DTO는 서버가 기대지 않는 품질 규칙(공백, 최솟값, 빈 목록)을 두지 않고 `ordinal` 짝만 봅니다. AI 계약은 `minLength: 1`인데 서버가 `@NotBlank`로 받으면, 공백 문장 하나로 콜백 전체가 거절되던 문제가 함께 사라집니다.
- 서버가 쓴 요청 본문이나 수신이 검사해 저장한 콜백 원문을 다시 읽다 실패하면, AI 거절(400)이 아니라 불변식 위반(500)입니다.
- 회의 분석 접수 응답이 거절되면 전송 실패 WARN이 규칙과 경로를 남깁니다. 지표는 더하지 않고, 로그 한 줄을 LogQL로 셉니다.

plan 1단계도 같이 넓혔습니다.
```

#### 댓글 269d799e-e50a-4ca2-9ef5-c3fa76bf85e1

```json
{
  "id": "269d799e-e50a-4ca2-9ef5-c3fa76bf85e1",
  "attachments": [],
  "createdAt": "2026-09-14T10:12:28.690Z",
  "updatedAt": "2026-09-14T10:12:28.594Z",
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

plan: server `feat/app-592/review-contract` @ `f36cb88b` — `docs/issues/APP-592-review-contract/plan.md` (spec `docs/app-592/review-contract` @ `ce36060`, base `pro-34/회의-결과-확정과-프로젝트-연결` @ `079e8a82`)

순서는 수신에서 표면 쪽으로 갑니다. ① SUMMARY 수신 검증과 `endsTarget` 도착 규칙 → ② 요약 조회 → ③ 이슈·질문 담당·기한 → ④ 제안 선택 저장(V46 제자리 수정) → ⑤ 대체 대상 내용 → ⑥ 확정이 저장된 `END`로 끝냄(`endNodeIds` 제거) → ⑦ 문서화와 `clean openapi3` 대조.

한 단계씩 코드를 확인받고 넘어갑니다. 마지막 관문은 `./gradlew spotlessCheck build`이고, 계약 미러는 `/moa:finalize`에서 옮깁니다.
```

#### 댓글 7345e89e-eaa4-4b4c-8f16-83697ca4b316

```json
{
  "id": "7345e89e-eaa4-4b4c-8f16-83697ca4b316",
  "attachments": [],
  "createdAt": "2026-09-14T10:07:32.175Z",
  "updatedAt": "2026-09-14T10:07:32.138Z",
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
③ 설계 보완 — spec `docs/app-592/review-contract` @ `ce36060` (앞 커밋 `842417c`)

plan을 쓰려고 spec을 코드와 대조하다가, SUMMARY 수신 검증에서 빠진 불변식 둘을 찾아 spec에 넣었습니다. 방향은 그대로이고 "불변식은 받는 경계에서 400, 조회는 `check`만" 원칙을 채운 것입니다.

- **SUMMARY가 성공이면 같은 콜백의 RELATIONS도 성공이어야 합니다.** RELATIONS가 실패한 콜백에는 검토본이 만들어지지 않습니다. 이 규칙이 없으면 요약은 `SUCCEEDED`인데 참조를 풀 검토 항목이 없어 조립이 500이 됩니다. APP-577은 AI 쪽에서 이를 보장한다고 정했지만 서버는 확인하지 않고 있었습니다.
- **클러스터와 문단의 `ordinal`이 짝이 맞아야 합니다.** 조건은 세 가지입니다. 두 ordinal 집합이 같아야 하고, 헤드라인·리드가 가리키는 번호가 그 안에 있어야 하며, 클러스터가 없으면 헤드라인은 null이어야 합니다. AI 계약은 이 짝을 스키마 설명으로만 적었고 스키마가 강제하지 않습니다. 기존 테스트 fixture(`GetInternalNoteContextServiceIT.SUMMARY`)가 클러스터 없이 `headline.clusters:[1]`을 갖고 있어, 구현 때 함께 고칩니다.

검토용 `docs/openapi.yaml`의 문장 관계 설명도 서버가 보장하는 범위("같은 콜백 RELATIONS 결과의 키")로 바로잡았습니다.
```

#### 댓글 063d4452-1e9d-460c-b001-daaf4cb1cecd

```json
{
  "id": "063d4452-1e9d-460c-b001-daaf4cb1cecd",
  "attachments": [],
  "createdAt": "2026-09-14T09:56:10.931Z",
  "updatedAt": "2026-09-14T09:56:10.897Z",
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

spec: docs `docs/app-592/review-contract` @ `842417c` — [spec.md](https://github.com/team-minswon/docs/blob/docs/app-592/review-contract/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-592/spec.md) · 검토용 계약 제안 [docs/openapi.yaml](https://github.com/team-minswon/docs/blob/docs/app-592/review-contract/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-592/docs/openapi.yaml) (base `docs/pro-34/specs` @ `6e7e7ff`)

**정한 것**
- **회의 요약 조회**: `GET /v1/notes/{noteId}/meeting-review/summary`, 노트 멤버가 읽습니다. 최신 분석 요청의 SUMMARY를 읽습니다. 재요청은 분석 실패·요청 전에만 받으므로, 검토 가능해진 뒤와 확정 뒤에는 최신 요청이 곧 검토본의 요청입니다. 상태는 `SUCCEEDED`·`FAILED`·`NOT_AVAILABLE`이고, FAILED의 오류 코드는 싣지 않습니다.
- **응답은 화면 어휘로 다시 조립합니다.** 클러스터와 문단을 `topics[]` 하나로 합치고, 명제 참조를 모두 검토 항목 `itemId`로 풉니다. `slots`는 `outline`이 되고, 관계에는 RELATIONS의 이름·이유·판정·근거를 붙입니다. 정보는 빼지 않고, 항목 내용은 싣지 않습니다. 풀리지 않는 참조는 불변식 위반으로 500입니다.
- **SUMMARY는 콜백을 받을 때 엄격하게 검증합니다.** 모양, 명제 참조 범위, 관계 키가 RELATIONS에 있는지를 봅니다. 공개 조회에는 불변식 `check`만 남깁니다. `endsTarget` 도착이 할 일이면 콜백에서 거절하는 규칙도 더합니다.
- **대체 대상 내용**: `target`에 `kind`·`content`·`noteId`·`noteTitle`·`approvedAt`·`endedAt`을 싣습니다. 읽기 전용 DAO 질의 하나로 읽습니다.
- **선택 저장**: 항목 자식 표 `meeting_review_item_decisions`에 저장하고 V46을 제자리에서 고칩니다. `PATCH …/items/{itemId}`의 `decisions:[{targetId, decision|null}]`로 받습니다. 대체는 `END`·`KEEP`, 할 일 변경은 `APPLIED`·`KEEP`입니다. 저장하면 항목 판과 검토본 판이 오르고 `edited`는 그대로입니다.
- **확정 본문에서 `endNodeIds`를 뺍니다.** 포함 항목의 현재 대체 제안 중 `END`로 저장된 대상만 끝내고, 이미 끝난 노드는 건너뜁니다. 그래서 `NODE_NOT_CURRENT`는 지웁니다.
- **이슈·질문 담당·기한**: `ACTION_ITEM`·`ISSUE`·`QUESTION`에서 받고, 규칙은 한 곳에 둡니다. 저장 칸이 이미 있어 **마이그레이션이 필요 없습니다.**
- **모듈과 실패 경계**를 나눴습니다. 수신 검증(400) / 요약 조립(불변식 500, 검토 조회와 무관) / 대체 대상 조회(불변식 500) / 선택 검증(400) / CAS(409).
- **권한**은 새로 만들지 않습니다. 요약·검토 조회는 노트 멤버(비멤버 404), 선택·담당 저장은 기존 검토 쓰기 권한(비시작자 403, 확정 뒤 409)입니다.

**일부러 안 하는 것**
- 이슈·질문 담당·기한을 AI 쪽 지식 조회와 개념 요약 입력에는 싣지 않습니다. heymoa-ai `ApprovedItem`이 할 일이 아닌 항목의 담당을 거절하기 때문입니다. web은 확정 뒤에도 동결 검토본에서 봅니다.
- 요약 재생성, 그래프 좌표, 할 일 변경의 확정 트랜잭션 반영, 선택 이력 표, SUMMARY 오류 코드 공개는 넣지 않습니다.

**이슈 본문과 달라진 것**
- 하는 것의 「지식 조회(목록·이력·관계 확장 끝점)에 싣습니다」를 뺐습니다. 지식 조회 네 경로가 모두 internal(AI 전용)이고 AI가 그 값을 거절하기 때문입니다.
- 「노드 표 칼럼이 늘어납니다」는 사실이 아니었습니다. `meeting_review_items`에 칸이 이미 있습니다.
- 열린 질문 `endNodeIds`는 제거로 닫았습니다.
- 완료 기준 「노트 멤버가 아니면 세 경로 모두 거부」는 경로별로 나눴습니다(조회 404 / 쓰기 403·409).

**남은 위험**
- AI의 SUMMARY 출력이 `openapi3-ai.yml`과 다르면 콜백 전체가 거절됩니다. server·ai pro-34는 같은 시점에 병합해야 합니다.
- 옛 web이 확정 본문에 `endNodeIds`를 보내면 조용히 무시됩니다(공개 요청은 모르는 필드를 무시합니다). APP-464가 착수 전이라 web은 새 계약으로 바로 구현하면 됩니다.

다음은 `/moa:plan APP-592`입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-592",
  "uuid": "eac30d77-6217-400e-9b0d-d54e3c8f34f4",
  "title": "검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한",
  "gitBranchName": "feature/app-592-검토-화면-서버-계약-보강-회의-요약-조회-분석-제안",
  "createdAt": "2026-09-14T09:27:05.764Z",
  "updatedAt": "2026-09-14T13:46:02.419Z",
  "archivedAt": null,
  "completedAt": "2026-09-14T12:14:56.696Z",
  "startedAt": "2026-09-14T10:08:40.715Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "42145bb7-b5e0-44b2-b7ef-2a432f8f80ae",
      "title": "[APP-592] 검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/208"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-14T09:27:05.764Z",
      "endedAt": "2026-09-14T10:08:40.733Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-14T10:08:40.733Z",
      "endedAt": "2026-09-14T12:14:56.723Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-14T12:14:56.723Z",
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
  "cycleId": "3c8f74f4-c44c-4494-9c40-707df374c0e7",
  "relations": {
    "blocks": [
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-570",
        "title": "PRO-34 스키마·마이그레이션 통일 — JSONB 참조 해체, 옛 관례 적용, V46~V57 을 하나로"
      },
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      },
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      }
    ],
    "duplicateOf": null
  }
}
```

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

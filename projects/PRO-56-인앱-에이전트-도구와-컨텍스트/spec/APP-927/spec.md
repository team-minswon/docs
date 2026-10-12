# 에이전트용 내부 읽기·쓰기 경로와 턴 노트 상태

> 사용자가 화면에서 하는 일 대부분을 앱 안 에이전트가 승인을 받아 할 수 있도록 server가 `/internal/v1` 아래에 읽기·쓰기 경로를 연다. 판정은 화면과 같은 서비스가 하고, 턴 요청에는 턴 시작 때 찍은 노트 상태와 시각이 실린다.

- 이슈: [APP-927](https://linear.app/minswon/issue/APP-927)
- 프로젝트: [PRO-56 인앱 에이전트 도구와 컨텍스트](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: `contracts/specs/openapi3-server.yml`에 내부 경로 추가(server 생성물, 미러 docs `main` `aaccda3`) · `contracts/specs/openapi3-ai.yml`의 턴·재개 요청에 `noteStates`·`requestedAt`(ai 원본, [APP-928 spec](../APP-928/spec.md)이 정한다) · `contracts/agent-chat-flow.md` §3 경계 규칙
- 근거 계약·ADR: `contracts/README.md` owner·source 표 · `contracts/specs/openapi3-ai.yml`(ai 소유, 지켜야 할 제약) · [ADR-0001](../../../../adr/0001-tsid-external-id.md)
- 읽은 문서: docs `origin/main @ 4644b60` · `origin/docs/pro-56/specs @ 001d160` · APP-928 spec `docs/app-928/state-context-layers @ 251b450`

## 문제

앱 안 에이전트는 heymoa 데이터를 읽기만 하고 바꾸지 못한다. 사용자가 대화에서 "담당이 빈 할 일은 나에게 줘"라고 해도 에이전트는 무엇을 고쳐야 하는지 설명만 하고, 사람이 화면을 찾아가 직접 고친다.

server 쪽에서 확인한 사실은 다음과 같다(heymoa-server `dev`).

- **쓰기 서비스는 이미 있고, 사용자 id를 인자로 받는다.** `UpdateMeetingReviewItemService`, `CreateProjectTaskService`, `UpdateProjectTaskService`, `AssignNoteSpeakerService`, `AssignSegmentSpeakerService`, `CreateNoteService` 등 모든 쓰기 서비스가 `userId`를 command나 인자로 받고 SecurityContext를 읽지 않는다. 공개 컨트롤러는 `principal.userId`를 넣어 부르는 얇은 층이다.
- **내부 경로에는 쓰기가 거의 없다.** `/internal/v1`의 쓰기는 분석 결과 적용과 callback뿐이다. 사용자 이름으로 하는 내부 접근은 `ProjectKnowledgeController`의 읽기(`requestedBy` 쿼리 파라미터)가 유일하다.
- **내부 인증은 토큰 하나다.** `InternalTokenAuthenticationFilter`가 `X-Internal-Token`만 보고 principal을 상수 `heymoa-ai`로 둔다. 토큰을 가진 쪽은 어떤 사용자 이름이든 실을 수 있다.
- **에이전트가 읽을 수 없는 것이 많다.** 지금 내부 읽기는 노트 목록·노트 컨텍스트·전사·제안 변경·프로젝트 지식뿐이다. 할 일의 기한·담당·상태, 워크스페이스 멤버, 회의 참석자, 안건, 검토 항목을 구조화된 값으로 읽는 내부 경로가 없다. 공개 할 일 목록(`GET /v1/workspaces/{workspaceId}/tasks`)에는 필터가 없어 전체를 내준다.
- **중복 실행을 막는 장치가 없다.** 멱등 키 표나 헤더가 없다. 노트 생성·할 일 생성은 같은 요청을 두 번 받으면 두 번 만든다.
- **승인 행은 재개 중에 아직 APPROVED가 아니다.** `ToolApproval.status`는 `PENDING → RESOLVING → APPROVED|REJECTED`로 가는데, `RESOLVING`은 web의 승인 요청이 claim한 순간(`ToolApprovalRepository.claimForResolution`)이고, `APPROVED`·`REJECTED` 확정은 ai 스트림의 `tool_approval_resolved`를 턴 정산이 읽을 때(`SettleAgentChatTurnHandler` → `ToolApprovals.resolve`) 한다. 사람이 무엇을 골랐는지(decision)는 claim 때 저장되지 않고 ai 재개 요청에만 실린다. ai가 재개 중에 쓰기를 부르는 시점에 server는 그 승인이 승인인지 거절인지 모른다.
- **노트 상태를 턴에 싣지 않는다.** 턴 요청에는 `noteIds`만 실리고, USER 행(`agent_chat_messages`)의 `scope`는 `ScopeRef` 목록(종류·id)뿐이다. `ScopeRef`는 공개 메시지 응답에도 나간다.
- **메일은 초대 전용이다.** `SendInvitationEmailHandler`(SES 구현 `SesInvitationEmailSender`)와 `InvitationEmailConsumer`가 outbox → `heymoa-outbound` 큐로 초대 메일만 보낸다. 재발송은 `email_sent_at` 칸으로 막는다. 게스트(`WorkspaceGuest`)에는 이메일이 없다.
- **시간대 설정이 없다.** 사용자·워크스페이스 시간대가 없고 `Asia/Seoul`이 `MeetingAnalysisPayloadFactory`와 `InvitationEmailContent`에 하드코딩돼 있다.
- **변경 이력은 할 일에만 있다.** `ProjectTaskRevision`(`byMember`·`byApproval`)이 할 일 변경을 행으로 남긴다. 검토 항목은 revision 숫자만 오르고 이력 행이 없다.

## 설계

### 전체 흐름

```mermaid
sequenceDiagram
    participant W as heymoa-web
    participant S as heymoa-server
    participant A as heymoa-ai
    W->>S: 질문 (noteIds · projectIds)
    S->>S: USER 행에 note_states 저장 (created_at = 턴 시각)
    S->>A: 턴 시작 (+ noteStates · requestedAt)
    A->>S: 내부 읽기 (requestedBy · turnId)
    A-->>W: 승인 카드 (approvalId)
    W->>S: 승인 (decision)
    S->>S: claim → RESOLVING, decision 저장
    S->>A: 재개 (같은 noteStates · requestedAt)
    A->>S: 내부 쓰기 (approvalId · requestedBy · 버전)
    S->>S: 쓰기 가드 → 실행 기록 → 기존 서비스
    S-->>A: 결과 + target / ErrorResponse
```

### 1. 내부 경로의 공통 규칙

**경로와 인증.** 에이전트용 경로는 `/internal/v1/...`에 공개 경로를 거울처럼 옮겨 둔다. 별도 prefix를 두지 않는다. 인증은 지금 내부 체인 그대로(`X-Internal-Token`)다.

**컨트롤러만 새로 만든다.** 내부 컨트롤러는 공개 컨트롤러와 같은 Response DTO를 쓰고, `principal.userId` 자리에 `requestedBy`를 넣는다. 서비스·판정 로직은 새로 쓰지 않는다. 요청 DTO는 생성·지정 쓰기는 공개 것을 그대로 쓰고, 수정 쓰기는 4절의 바꾼 필드만 담는 patch DTO를 쓴다. 공개 응답이 바뀌면 내부 경로도 컴파일 단계에서 같이 바뀐다. 내부 컨트롤러는 각 도메인의 `presentation/api/`에 `Internal*Controller`로 둔다.

**읽기.** `requestedBy`(userId)와 `turnId`를 싣는다. server는 그 턴이 살아 있고 대화 소유자가 `requestedBy`이며 지금도 워크스페이스 멤버인지 확인한 뒤 서비스를 부른다. 승인은 필요 없다. 내부 토큰만으로는 임의 사용자 이름으로 읽을 수 없게 하는 장치다. 이 검사는 **새로 여는 경로에만** 건다. 기존 내부 읽기(`/notes/{id}/context`, `/workspaces/{id}/notes`, `/notes/{id}/transcript`, `/notes/{id}/proposal-changes`, `/projects/{id}/knowledge/*`)는 바꾸지 않는다.

> 이름 주의: 채팅 DTO(`AgentChatMessageApiRequest`)의 `requestedBy`는 표시 이름이고 id는 `requestedByUserId`다. 내부 경로의 `requestedBy`는 기존 내부 읽기 관례대로 userId다.

**쓰기 가드.** 모든 내부 쓰기는 쿼리 파라미터 `approvalId`와 `requestedBy`를 싣는다(읽기는 `requestedBy`·`turnId`). 본문은 공개 DTO를 그대로 쓰고 쓰기가 본문 없는 경우도 있어, 가드가 읽는 값은 쿼리에 둔다. 쓰기 메서드에 `@ApprovedAgentWrite(operation = …)`, 읽기에 `@AgentRead`, 컨트롤러 클래스에 `@AgentApi`를 달고, `@Around` aspect(`AgentApiAspect`) 한 곳이 아래를 순서대로 본다. `HandlerInterceptor`가 아니라 aspect인 것은 인터셉터로는 컨트롤러가 돌려준 응답을 실행 기록에 저장하거나 저장된 응답을 그대로 돌려줄 수 없어서다.

1. 승인 행이 있고, 상태가 `RESOLVING`이면서 저장된 decision이 승인이거나, 상태가 `APPROVED`다. 아니면 거절한다
2. 승인 행의 `requestedByUserId`가 `requestedBy`와 같고, 그 사용자가 지금도 워크스페이스 멤버다
3. 승인 행의 `turnId`가 그 대화의 지금 살아 있는 턴이다. 끝난 턴의 승인은 실행하지 않는다
4. 승인 행의 `tool`이 이 경로의 `operation`과 짝이다. 짝 표의 정본은 server의 `AgentWriteOperation`(값마다 ai 도구 이름 `toolName`)이고 ai(APP-929)가 그 이름을 따른다. 인자가 승인된 인자와 같은지는 비교하지 않는다
5. **승인을 요청 하나에 묶는다.** 작업·메서드·경로·컨트롤러 인자로 만든 해시를 승인 행의 `request_hash`에 조건부 UPDATE로 처음 한 번 기록한다. 같은 approvalId로 해시가 다른 요청(항목 추가·변경, 다른 대상·경로)이 오면 아무것도 실행하지 않고 거절한다. 승인 하나로 여러 요청을 실행하는 구멍(일괄 쓰기에서 항목을 붙여 다시 보내기, 단건 승인을 다른 대상에 쓰기)을 막는다
6. 실행 기록에 `(approval_id, item_key)`가 이미 있으면 서비스를 부르지 않고 저장된 첫 응답을 돌려준다
7. 서비스를 부르고 응답을 실행 기록에 저장한다. 성공과 4xx 업무 오류는 저장하고, 5xx는 일시적 실패로 보고 저장하지 않는다 — 같은 요청을 다시 보내면 다시 실행된다

워크스페이스는 승인 행 → 대화에서 찾는다. 본문에 따로 받지 않는다.

1번 때문에 **승인 claim 때 decision을 저장한다.** `claimForResolution`이 `RESOLVING`으로 바꾸는 같은 조건부 UPDATE에서 사람이 고른 decision을 승인 행의 새 칸에 쓴다. 정산이 `APPROVED`·`REJECTED`로 확정하는 지금 흐름은 그대로 둔다.

**누락 검사.** `AgentApiCoverageTest`가 `@AgentApi` 클래스의 GET이 아닌 매핑은 전부 `@ApprovedAgentWrite`와 `@RequestParam approvalId`·`requestedBy`를, GET은 `@AgentRead`와 `requestedBy`·`turnId`를 가졌는지 본다. 빠지면 빌드가 실패한다. prefix 필터 대신 이 테스트가 "승인 없는 쓰기 경로"를 막고, 컨트롤러가 가드가 확인한 사용자로 서비스를 부르게 한다.

**응답.** 성공은 `{ data, target { kind, id }, overwritten? }`이다. `data`는 공개 경로와 같은 응답 DTO이되, 이메일 주소를 담는 공개 DTO(노트 상세, 멤버 목록)는 이메일을 뺀 내부 DTO로 바꾼다 — 에이전트는 어떤 경로로도 주소를 알 수 없다. `overwritten`은 수정 쓰기에만 있다(4절). `target`은 무엇이 바뀌었는지를 server가 정한 값으로 알리고 ai(APP-929)와 web(APP-930)이 쓴다. 종류는 `AgentWriteTargetKind`가 정본이고, 검토 항목 생성의 `target`은 새로 만든 항목, 결과 메일은 `RESULT_MAIL`(id = mailId)이다. 실패는 공개 경로와 같은 `ErrorResponse`와 `AppErrorType`이다. 새 코드는 둘이다: 쓰기 가드의 거절(`AGENT_APPROVAL_INVALID`)과 결과 메일 하루 한도(`NOTE_RESULT_MAIL_RATE_LIMITED`, 6절). 둘 다 클라이언트가 다른 오류와 다르게 다뤄야 한다(`exception-handling` 규칙의 기준) — 한도는 "잠시 후 재시도"가 아니라 "오늘은 더 보낼 수 없음"이다. 새 읽기 경로의 턴·소유자 거절은 기존 `AGENT_CHAT_TURN_NOT_FOUND`, 멤버가 아니면 `WORKSPACE_NOT_FOUND`를 쓴다.

### 2. 실행 기록

새 표 `agent_chat_approval_executions`를 둔다. 열은 `approval_id`, `item_key`, 상태, 응답(jsonb), 시각이고 `(approval_id, item_key)`가 unique다. 쓰기 키는 `approvalId`이고 별도 키를 받지 않는다. 승인 하나가 쓰기 요청 하나이므로 단건 쓰기는 `item_key`가 하나뿐이고, 일괄 쓰기는 항목 인덱스를 `item_key`로 쓴다.

같은 approvalId로 다시 오면(ai 재시도, 재재개) 서비스를 부르지 않는다. 그래서 버전 검사가 없는 생성 쓰기(노트·할 일 생성)도 두 번 반영되지 않는다.

승인 행에는 이미 도구·인자·결정이 남으므로, 감사는 승인 행과 실행 기록, 할 일 이력을 맞대어 한다.

### 3. 새로 여는 읽기 경로

| 무엇 | 거울로 옮기는 공개 경로 |
|---|---|
| 할 일 목록(워크스페이스·프로젝트) | `GET /v1/workspaces/{workspaceId}/tasks` · `…/projects/{projectId}/tasks` |
| 할 일 이력 | `…/tasks/{taskId}/revisions` |
| 워크스페이스 멤버 | `GET /v1/workspaces/{workspaceId}/members` — **`email`을 뺀다** |
| 워크스페이스 게스트 | `GET /v1/workspaces/{workspaceId}/guests` |
| 노트 상세(참석자 포함) | `GET /v1/notes/{noteId}` — **이메일을 뺀 내부 DTO**(시작자·참석자 이메일 제외) |
| 안건 | `GET /v1/notes/{noteId}/agendas` |
| 검토 · 검토 요약 | `GET /v1/notes/{noteId}/meeting-review` · `…/summary` |
| 분석 흐름 | `GET /v1/notes/{noteId}/analyses/flow` |
| 제안 · 제안 이력 | `GET /v1/notes/{noteId}/proposals` · `…/{proposalId}/revisions` |
| 프로젝트 목록 · 상세 | `GET /v1/workspaces/{workspaceId}/projects` · `…/{projectId}` |

멤버 읽기와 노트 상세에서 이메일을 빼는 것은 에이전트가 주소를 알 필요가 없기 때문이다. 메일은 userId로만 보낸다(6절). 내부 읽기 응답 전체를 점검해 이메일이 담긴 것은 이 둘뿐임을 확인했다. 할 일 경로는 공개 경로 그대로 `/internal/v1/workspaces/{workspaceId}/projects/{projectId}/tasks…`다.

**일괄 읽기 — 확정한 유스케이스 둘.**

| # | 유스케이스 | 경로 |
|---|---|---|
| R1 | "담당이 빈 할 일", "이번 주 마감", "기한 지난 내 할 일" | `GET /internal/v1/workspaces/{workspaceId}/tasks/search`: 담당(`none`·`me`·특정 사용자), 기한 이전, 기한 없음, 기한 지남(열린 할 일 중 `Asia/Seoul` 오늘 이전), 상태, 프로젝트. 조건은 AND이고 DAO 조회로 한다 |
| R2 | "이 회의에서 남은 게 뭐야" — APP-928 검토 보조 블록의 자료 | `GET /internal/v1/notes/{noteId}/tidy-status`: 이름이 지정되지 않은 화자 수, 담당·기한이 빈 검토 항목(담당을 받는 종류만), 남은 검토 항목 수. 검토가 없으면 `hasReview=false`, 확정된 검토면 남은 항목 0 |

R1이 없으면 ai가 할 일 전체를 받아 모델이 거르게 되어 토큰이 들고 누락이 생긴다.

**기존 노트 컨텍스트에 필드 하나.** `/internal/v1/notes/{noteId}/context`의 전사 줄(`TranscriptLineResponse`)에 `speakerAssigned`를 더한다. `GetInternalNoteContextService`가 화자 이름을 정할 때 이미 하는 판정(참가자 배정이 있는가)을 그대로 내보낸다. APP-928이 이 필드로 이름 없는 화자를 센다.

### 4. 쓰기 경로

| 무엇 | 거울로 옮기는 공개 경로 | 승인 뒤 충돌 |
|---|---|---|
| 노트(회의) 생성 | `POST /v1/projects/{projectId}/notes` | 없음. 실행 기록이 중복을 막는다 |
| 노트 수정 | `PATCH /v1/notes/{noteId}` | 바꾼 필드만 덮어쓴다 |
| 안건 생성·수정·삭제 | `POST /v1/notes/{noteId}/agendas` · `PUT·DELETE …/{agendaId}` | 수정은 바꾼 필드만 덮어쓴다 |
| 참석자 지정 · 게스트 참석자 추가·수정 | `PUT /v1/notes/{noteId}/participants` · `POST·PUT …/participants/guests` | 지정 결과로 덮어쓴다(기존 동작). 에이전트는 `expectedUserIds`·`expectedGuestIds`를 보내지 않는다 — 보내면 덮어쓰기 대신 충돌 검사가 돈다 |
| 검토 항목 생성·수정 | `POST /v1/notes/{noteId}/meeting-review/items` · `PATCH …/{itemId}` | 생성도 버전을 받지 않고 잠근 시점의 검토 버전으로 더한다. 수정은 바꾼 필드만 덮어쓴다 |
| 할 일 생성·수정(기한·담당·상태) | `POST /v1/workspaces/{workspaceId}/projects/{projectId}/tasks` · `PUT …/{taskId}` | 수정은 바꾼 필드만 덮어쓴다 |
| 화자 지정(전체·라벨·구간) | `PUT /v1/notes/{noteId}/speakers` · `…/speakers/{label}` · `…/segments/{segmentId}/speaker` | 지정 결과로 덮어쓴다(기존 동작) |
| 알림 읽음 | `PUT /v1/notifications/{notificationId}/read` | 없음 |
| 회의 결과 메일 | 새 경로(6절) | — |

**승인 뒤 충돌은 바꾼 필드만 덮어써서 푼다.** 승인 카드가 떠 있는 동안 사람이 화면에서 같은 대상을 고칠 수 있다. 에이전트의 수정 쓰기는 버전(`expectedRevision`·`expectedReviewVersion`·`expectedItemRevision`)을 받지 않는다. 대신 승인 카드에 담긴 필드만, 카드에 보인 바뀌기 전 값(`before`)과 함께 보낸다.

- server는 대상을 잠근 같은 트랜잭션 안에서 최신 값을 읽고, 보낸 필드만 바꾼 값을 만들어 그 시점의 버전으로 저장한다. 최신 값 읽기와 필드 합치기는 도메인마다 Handler 하나가 한다(`PatchProjectTaskHandler`·`PatchMeetingReviewItemHandler`·`PatchNoteHandler`·`PatchNoteAgendaHandler`, 검토 항목 생성은 `AddMeetingReviewItemHandler`). 공개 수정 서비스도 같은 Handler를 불러 판정·이력·이벤트가 한 곳에 있다
- 할 일 수정 서비스(`UpdateProjectTaskService`)는 값을 통째로 바꾸는 구조라, 통째로 덮어쓰면 그사이 사람이 고친 **다른 필드**가 승인 전 값으로 되돌아간다. 바꾼 필드만 얹으면 다른 필드는 사람의 편집이 남는다
- 같은 필드를 사람도 고쳤으면 에이전트 값이 이긴다. 승인한 사람의 의도를 따른다
- 그 필드의 현재 값이 `before`와 다르면 응답의 `overwritten`에 필드 이름을 싣는다. 에이전트는 "승인 뒤에 누군가 바꾼 값을 덮어썼다"고 알린다. 덮어쓰되 조용히 덮지 않는다

덮어쓰기는 버전 충돌에만 적용한다. **상태 규칙은 그대로 거절한다**: 검토 확정됨, 회의가 안 끝남, 권한 없음, 대상이 삭제됨, 담당으로 지정할 수 없는 사용자. 이것들은 서비스가 공개 경로와 같은 코드로 거절한다.

**막는 것.** 검토 확정, 녹음 시작, 회의 종료, 노트·프로젝트·게스트·멤버 삭제, 워크스페이스 설정·멤버 권한·초대·연동·에이전트 위임 관리는 내부 경로를 만들지 않는다. 확정은 사람이 화면에서 하고, 삭제는 되돌릴 수 없고, 관리 기능은 권한을 올리는 길이다.

### 5. 일괄 쓰기

확정한 유스케이스만 만든다. 일괄 요청 한 번이 승인 카드 한 장이다. 한 요청의 항목 수에 상한을 두고(0건이나 상한 초과는 400), 상한 값은 server 설정 한 곳(`AgentBatchWriteProperties`)에 둔다. 같은 대상이 두 번 들어오면(W1의 `(projectId, taskId)`, W3의 `itemId`) 400으로 거절하고 아무것도 반영하지 않는다. 응답은 항상 200이고 항목마다 결과(`status`·`target`·`overwritten` 또는 오류 코드)를 싣는다.

경로: W1 `PATCH /internal/v1/workspaces/{workspaceId}/tasks/batch`, W2 `POST` 같은 경로, W3 `PATCH /internal/v1/notes/{noteId}/meeting-review/items/batch`. W4·W5는 4절의 단건 경로가 그대로 일괄이다.

| # | 유스케이스 | 경로 | 일부 실패 |
|---|---|---|---|
| W1 | "담당이 빈 할 일은 나에게", "이 할 일들 기한을 금요일로" | 할 일 일괄 수정. 항목마다 `taskId`·바꿀 필드·`before` | 항목별로 처리하고 항목별 결과를 돌려준다 |
| W2 | "말한 세 가지를 할 일로 등록해" | 할 일 일괄 생성 | 항목별 |
| W3 | "이 회의 검토 항목 담당을 다 나로" | 한 노트의 검토 항목 일괄 수정 | 전부 반영하거나 전부 안 한다 |
| W4 | 화자 여러 명 지정 | 기존 `PUT /v1/notes/{noteId}/speakers`의 거울 | 기존 동작 |
| W5 | 참석자 여러 명 지정 | 기존 `PUT /v1/notes/{noteId}/participants`의 거울 | 기존 동작 |

W1·W2는 항목마다 기존 서비스를 따로 부르고(항목마다 새 트랜잭션), 각 결과를 `item_key = 항목 인덱스`로 실행 기록에 남긴다. 가드는 승인을 한 번만 검사하고 요청 해시로 묶는다. 항목별 실행기(`AgentWriteRunner`)를 거치지 않은 쓰기는 기록 없이 남지 않도록 바깥 트랜잭션을 항상 롤백하고 500으로 끝낸다. 할 일은 여러 프로젝트에 걸칠 수 있고, 한 건의 실패로 나머지를 막으면 사용자가 다시 승인해야 하기 때문이다. 수정은 4절의 규칙대로 바꾼 필드만 덮어쓰므로 버전 충돌로는 실패하지 않고, 항목 실패는 권한·상태·삭제 때문에만 생긴다.

W3은 한 트랜잭션에서 검토를 한 번 잠그고, 각 항목의 최신 값 위에 바꾼 필드만 얹어 차례로 바꾼다. 한 노트의 검토는 버전 하나와 잠금 하나(`MeetingReviewAccessHandler.lockReview`)로 묶여 있어 부분 반영이 의미를 깨기 때문이다. 이 조율은 Handler로 내려 단건 수정 서비스와 같은 검사를 공유한다.

안건 일괄 생성은 만들지 않는다.

### 6. 회의 결과 메일

`POST /internal/v1/notes/{noteId}/result-mails` 하나에 받는 사람 지정 방식 둘을 둔다.

| 방식 | 받는 사람 | 요청 |
|---|---|---|
| 회의 전체 발송 | 그 노트 참석자 중 워크스페이스 멤버 전원 | `audience`의 종류 `NOTE_PARTICIPANTS`와, 승인 카드에 보인 명단 `expectedUserIds` |
| 개인 발송 | 지정한 멤버 | `audience`의 종류 `USERS`와 `userIds` |

- **이메일 주소로 보내는 길이 없다.** 요청에 주소 필드가 없고, 주소는 server가 userId로 찾는다. 내부 멤버 읽기도 `email`을 내주지 않으므로 에이전트는 주소를 알 수 없다
- 회의 전체 발송은 실행 시점의 참석자(멤버만)를 다시 구해 `expectedUserIds`와 비교하고, **다르면 보내지 않고 거절한다.** 사람이 승인한 명단에만 나간다. 게스트 참석자는 이메일이 없어 빠진다
- 개인 발송은 `userIds`가 전부 워크스페이스 멤버여야 하고, 하나라도 아니면 전부 거절한다
- 제목과 본문(평문)은 모델이 쓰고, server가 고정 틀에 넣는다: 발신 `no-reply@heymoa.app`, 회신 주소는 요청자, 노트 링크
- 202로 `mailId`와 `QUEUED`를 돌려준다. 에이전트는 "보냈습니다"가 아니라 "발송을 요청했습니다"라고 말한다
- 발송은 outbox → `heymoa-outbound` 큐 → 소비자 → SES다. 초대 전용 발송기(`SendInvitationEmailHandler`)를 메일 종류를 받는 발송기로 일반화한다. 큐 봉투에는 id만 싣고 소비자가 본문을 다시 읽는다(초대 메일의 claim-check와 같다)
- 수신자마다 발송 시각을 남겨, DLQ를 다시 흘려도 이미 나간 메일은 다시 나가지 않는다
- 한도는 요청자당 하루 발송 횟수다(한 번 발송 = 1회, 수신자 수와 무관). 값은 `NoteResultMailRateLimitProperties`에 둔다. 넘으면 429 `NOTE_RESULT_MAIL_RATE_LIMITED`(하루 한도라 같은 날 재시도해도 결과가 같다)
- 소비자는 보내는 시점에 수신자가 아직 워크스페이스 멤버인지 다시 본다. 아니면 그 수신자는 건너뛴다(보내지 않고 발송 시각도 남기지 않음, 로그에는 개수만). DLQ 재처리가 며칠 뒤일 수 있고 메일은 회수할 수 없어서다
- 발송 인터페이스는 `common/application/email/`의 `SendEmailHandler`로 일반화했고 초대 메일은 그 한 종류다. 설정 키는 `invitation.email.*`를 그대로 쓴다

### 7. 턴 노트 상태와 턴 시각

- 턴을 만들 때(`SendAgentChatMessageService` → `AgentChatTurnCreationHandler`) 범위 노트마다 `meetingStatus`(`Note.meetingStatus`)와 분석 흐름 상태(`ReadMeetingAnalysisFlowHandler.invoke`)를 찍어 USER 행의 **새 칸 `note_states`**(jsonb, nullable)에 저장한다. `ScopeRef`와 공개 메시지 응답은 바꾸지 않는다
- 시작 요청(`DispatchAgentChatHandler.start`)과 재개 요청(`ToolApprovalResolutionHandler` → `DispatchAgentChatHandler.resume`) 모두 이 저장값을 `noteStates`로 싣는다. 재개 때 다시 판정하지 않는다. 승인을 기다리는 동안 상태가 바뀌면, 바뀐 상태는 쓰기 서비스의 거절로 드러난다
- `requestedAt`은 USER 행의 `created_at`을 `Asia/Seoul` 오프셋이 붙은 ISO-8601로 바꿔 시작·재개 모두 싣는다. 같은 행에서 읽으므로 재개 때도 값이 같다. 새 칸은 없다. 시간대는 server의 기존 하드코딩과 같은 값이고, 사용자 시간대가 생기면 변환에 쓰는 시간대만 바꾼다
- `note_states`가 null인 옛 행은 `noteStates`를 빼고 보낸다
- 두 필드 전송은 `agent-chat.turn-context.enabled`(기본 꺼짐)로 켠다. 꺼져 있어도 스냅샷은 저장한다 — 켠 직후 재개되는 턴도 같은 값을 보내게 하려는 것이다
- 필드 이름과 값의 의미는 ai 원본 계약([APP-928 spec](../APP-928/spec.md), `openapi3-ai.yml`)을 따른다. `NOT_APPLICABLE`은 옛 방식 분석 결과가 있는 노트이고, 끝나지 않은 회의는 분석 흐름 상태가 `DIARIZING`으로 나온다는 점을 ai와 확인했다

### 8. 변경 이력

`ProjectTaskRevision`에 변경 경로(`MEMBER` · `AGENT_CHAT`)를 남기는 칸을 더한다. 기록만 하고 화면 표시는 하지 않는다. 기존 행은 `MEMBER`로 본다. 검토 항목은 이력 행이 없으므로 새 이력 표를 만들지 않고, 에이전트가 바꾼 검토 항목은 실행 기록과 승인 행으로 추적한다.

### 9. 배포 순서

| 무엇 | 먼저 | 이유 |
|---|---|---|
| 내부 읽기·쓰기 경로, 메일 | server | 옛 ai는 새 경로를 부르지 않는다 |
| `noteStates`·`requestedAt` 전송 | **ai** | ai 요청 스키마가 모르는 필드를 거절한다(extra=forbid). server가 먼저 보내면 모든 채팅 턴이 422로 실패한다 |

그래서 server는 경로를 먼저 배포하고, 두 필드는 ai 배포가 확인된 뒤에 보내기 시작한다. 두 필드를 보낼지는 server 설정 하나로 켠다. 이 설정은 배포 순서를 맞추는 용도이고, 쓰기를 끄는 스위치는 server에 두지 않는다. 쓰기를 끄는 것은 ai 스위치(APP-929)다.

계약 미러는 구현 PR보다 먼저 docs `main`에 들어간다.

- `contracts/agent-chat-flow.md` §3: 「ai → server HTTP는 없다」를 「ai는 읽기와, 승인한 쓰기에 한해 server 내부 경로를 부른다」로 바꾸고 시퀀스에 내부 쓰기를 더한다
- `contracts/specs/openapi3-server.yml`: 새 내부 경로. DocsTest에서 `./gradlew clean openapi3`로 만든다
- `contracts/specs/openapi3-ai.yml`: `noteStates`·`requestedAt`. ai가 원본이며 APP-928이 고친다

### 10. 커밋 순서

이슈와 PR은 하나다. 리뷰를 커밋 단위로 할 수 있게 커밋을 이 순서로 나눈다: 기반(노트 상태·턴 시각·decision 저장·쓰기 가드·실행 기록·이력 경로) → 읽기 경로 → 쓰기 경로 → 일괄 → 메일.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 공개 API(`/v1`)를 사용자 대신 부르는 위임 호출. ai가 `X-Acting-User`·`X-Approval-Id`를 싣고 보안 필터가 그 사용자로 인증 | 경로를 만들지 않아도 모든 기능이 열리지만, 필터 하나가 유일한 방어선이 되고 열린 기능이 명시되지 않는다. 사용자가 보안을 이유로 내부 로직을 골랐다 |
| 에이전트 경로를 `/internal/v1/agent/**`에 모으고 prefix 필터로 승인 검사 | 가드 누락을 구조로 막지만 경로 체계가 둘로 갈린다. 사용자가 prefix 없이 기존 내부 경로와 같은 모양을 골랐다. 누락은 애너테이션 + 검사 테스트로 막는다 |
| 명령 하나를 받는 단일 경로(`POST /internal/v1/actions`, 명령 종류로 분기) | 가드가 한 곳이지만 REST 문서와 모듈별 소유가 흐려지고 공개 DTO를 그대로 쓸 수 없다 |
| 승인 뒤 충돌을 거절(낙관적 버전 그대로) | 승인 카드가 떠 있는 동안 화면 편집이 하나만 있어도 사용자가 같은 승인을 다시 해야 한다. 사용자가 덮어쓰기를 골랐다 |
| 승인된 값 전체로 통째로 덮어쓰기 | 할 일 수정이 전체 교체라, 그사이 사람이 고친 다른 필드가 승인 전 값으로 되돌아간다 |
| 승인과 무관하게 ai가 만든 쓰기 키만 받는다 | 내부 토큰이 새면 아무 사용자 이름으로나 쓸 수 있다 |
| 승인된 인자와 쓰기 요청 본문이 같은지 비교 | 도구 인자와 서비스 요청 모양이 달라 변환 규칙을 server에 하나 더 둬야 한다. 인자를 바꿔치려면 ai를 장악해야 하므로 내부 토큰의 위험 범위와 같다 |
| 실행 결과를 승인 행의 칸에 저장 | 승인 하나에 항목 여러 개인 일괄 쓰기를 받지 못한다 |
| 승인 카드 여러 건을 하나로 묶는 일반 장치 | 확정한 유스케이스(W1~W5)에 일괄 경로를 두면 일괄 요청 한 번이 카드 한 장이 되어 일반 장치가 필요 없다 |
| 노트 상태를 `ScopeRef`에 붙인다 | `ScopeRef`가 공개 메시지 응답에도 나가 공개 계약이 바뀐다 |
| 재개 때 노트 상태를 다시 판정 | 재개 때 profile이 바뀌어 ai 그래프와 checkpoint가 어긋난다(APP-928) |
| 메일 수신자를 이메일 주소로 받는다 | 모델이 주소를 지어내거나 바깥 주소로 보낼 수 있다 |
| 메일을 SES로 동기 발송 | outbox의 재시도·DLQ를 잃는다 |
| 메일을 서버 템플릿으로만 만든다 | 상황에 맞는 내용이 못 나간다. 모델이 쓴 전문은 승인 카드에 보인다 |
| server에도 쓰기 끄기 스위치 | 쓰기 가드 때문에 ai를 거치지 않은 쓰기는 이미 막힌다. 스위치가 둘이면 순서를 두 곳에서 맞춰야 한다 |
| 기존 내부 읽기에도 `turnId` 필수 | 그 경로들은 채팅 턴 밖에서도 불릴 수 있고, ai에 배포 순서가 하나 더 생긴다 |
| 이슈를 기반·읽기·쓰기·메일로 쪼갠다 | 사용자가 하나로 두기로 했다. 커밋 순서로 리뷰 단위를 나눈다 |
| 쓰기 가드를 `HandlerInterceptor`로 | 컨트롤러가 돌려준 응답 본문을 실행 기록에 저장하거나 저장된 응답을 그대로 돌려줄 수 없다. 같은 "한 곳"을 `@Around` aspect로 둔다 |
| 승인은 실행 기록의 키만으로 한 번 쓰게 한다 | 일괄 쓰기는 항목마다 키가 따로라, 같은 승인으로 항목을 붙여 다시 보내면 새 항목이 실행된다. 단건 승인을 다른 대상에 쓰면 첫 응답이 조용히 돌아온다. 요청 해시로 승인을 요청 하나에 묶는다 |
| 결과 메일 하루 한도에 기존 `AGENT_REQUEST_RATE_LIMITED`를 재사용 | 그 코드의 약속은 "Retry-After 뒤 재시도"인데 하루 한도는 같은 날 재시도해도 같다. 클라이언트가 다르게 행동해야 하므로 나눈다 |

## 범위 밖

- 에이전트의 쓰기 도구, heymoa provider, ai 쓰기 스위치 — APP-929
- 노트 상태로 profile과 컨텍스트를 고르는 일 — APP-928
- 승인한 변경의 화면 반영과 승인 카드 표시 — APP-930
- 검토 확정·녹음 시작·회의 종료·삭제·관리 기능의 내부 경로 — 4절의 이유
- 안건 일괄 생성, "내가 검토할 회의" 일괄 읽기(R3) — 유스케이스가 확정되지 않았다
- 기존 내부 읽기에 `turnId` 필수화 — 필요해지면 별도 이슈로 연다
- 변경 이력의 경로 값을 화면에 보여 주기
- 사용자·워크스페이스 시간대 설정
- 외부 에이전트(MCP) 쓰기 — PRO-54 후속. 판정을 서비스에 두었으므로 같은 서비스를 재사용할 수 있다
- `product/` 개인 문답 정의 수정 — PRD의 "하는 것"은 이 spec에 맞춰 고쳤다. `product/`는 하네스가 쓰지 않는 정본이라 담당이 별도 PR로 고친다(PRD 열린 결정과 같다)

## 실패와 되돌리기

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| `noteStates`·`requestedAt`를 ai 배포 전에 보냄 | 채팅 턴 422, 채팅 실패 지표 급증 | 전송 설정을 끈다. 데이터 변화 없음 |
| 쓰기 가드 누락 | 누락 검사 테스트가 빌드를 막는다 | — |
| 쓰기 가드가 정상 승인을 거절(decision 저장 누락 등) | 내부 쓰기 결과 지표의 거절 코드 비율, 짝 검사 | server 되돌림. 쓰기가 일어나지 않았으므로 데이터 변화 없음 |
| 에이전트가 잘못된 변경을 반영 | 사용자 신고, 할 일 이력의 `AGENT_CHAT`, 실행 기록 | ai 쓰기 스위치를 끈다. 이미 반영된 변경은 사람이 화면에서 되돌린다. 할 일은 이력이 있어 이전 값을 알 수 있고, 검토 항목은 이력이 없어 실행 기록의 응답과 승인 인자로 확인한다 |
| 메일이 잘못 나감 | 메일 발송 지표, outbox 기록 | **되돌릴 수 없다.** 받은 사람과 시각을 outbox와 발송 기록으로 찾아 알린다. 그래서 승인 카드에 받는 사람과 본문 전문을 보이고, 회의 전체 발송은 명단이 다르면 거절한다 |
| 메일 발송 실패 | 메일 종류별 실패 지표, DLQ | DLQ를 다시 흘린다. 발송 시각이 있는 수신자에게는 다시 나가지 않는다 |
| 마이그레이션(새 표·새 칸) | 기동 실패 | 새 표와 nullable 칸만 더하므로 기존 데이터를 덮지 않는다. 되돌릴 때는 코드만 되돌리고 칸은 남겨도 된다 |
| 같은 승인으로 다른 요청을 보냄 | `AGENT_APPROVAL_INVALID` 거절 비율 | 아무것도 실행되지 않는다. 처음 요청이 500으로 끝났으면 그 승인은 같은 요청으로만 재시도할 수 있다 |
| 일괄 쓰기 동시 다발 | DB 연결 대기 시간, 항목 500 | 일괄 요청 하나가 연결 2개(롤백 전용 바깥 + 항목 트랜잭션)를 잡는다. 연결 풀 10개 기준 동시 5건이 넘으면 다른 요청이 기다린다. 일괄마다 사람 승인이 필요해 지금은 드물다. 실패 항목은 기록되지 않아 재시도가 안전하다 |
| 결과 메일을 요청한 사람이 그사이 워크스페이스를 떠남 | — | 메일은 그 사람 이름(회신 주소)으로 나간다. 수신자 쪽만 발송 시점에 다시 확인한다. 후속 과제 |

지표는 내부 쓰기 결과(경로·성공·거절 코드별)와 메일 종류별 발송 성공·실패를 둔다. 프로젝트 `docs/observability.md`의 이름 규칙을 따른다.

사용자가 받은 위험: 승인 뒤 같은 필드를 사람이 고쳤으면 에이전트 값이 그것을 덮는다(`overwritten`으로 알리고, 할 일은 이력에 남는다). 일괄 할 일 쓰기는 권한·상태 때문에 일부만 반영될 수 있다(항목별 결과로 알린다). 화자·참석자 지정은 지정 결과로 덮어쓴다. 화면과 같은 동작이다.

## 열린 질문

- [x] 짝 표의 도구 이름 — server가 정한다(사용자 결정). `AgentWriteOperation.toolName`이 정본이고 APP-929가 따른다
- [x] 일괄 쓰기 상한과 메일 하루 한도 — 사용자 결정. 값은 `AgentBatchWriteProperties`·`NoteResultMailRateLimitProperties`의 기본값이 정본이다
- [ ] R1 필터 조회의 성능 — 운영 표본을 열지 못했다. 조회는 워크스페이스의 프로젝트 범위로 좁힌 뒤 거르고 담당·기한 인덱스는 없다. 프로젝트 PR(PRO-56 → `dev`) 때 dev DB `EXPLAIN`을 남기고, 필요하면 인덱스를 별도 이슈로 연다
- [ ] 개인 문답의 제품 정의 문장 수정 — `product/` 담당 확인. PRD 열린 결정과 같다

## 성공 기준

- [x] 계약 미러 커밋이 구현 병합보다 먼저 docs `main`에 있다(`aaccda3`). APP → PRO는 PR이 없어 SHA는 이슈 완료 댓글과 프로젝트 PR 본문에 남긴다
- [x] API 테스트: 새 읽기 경로가 살아 있는 턴의 소유자가 아닌 `requestedBy`나 끝난 턴을 거절한다
- [x] API 테스트: 쓰기 경로가 승인 없음·거절된 승인·다른 사용자의 승인·끝난 턴의 승인·도구와 짝이 맞지 않는 승인을 각각 거절하고, 서비스를 부르지 않는다
- [x] API 테스트: 같은 approvalId로 두 번 보내면 두 번째는 서비스를 부르지 않고 첫 응답과 같은 응답을 받는다. 노트·할 일 생성이 한 건만 생긴다
- [x] API 테스트: 멤버가 아닌 요청자, 확정된 검토, 끝나지 않은 회의가 공개 경로와 같은 오류 코드로 거절된다
- [x] API 테스트: 승인 뒤 사람이 할 일의 내용을 고친 상태에서 에이전트가 담당만 바꾸면, 담당은 바뀌고 사람이 고친 내용은 남는다
- [x] API 테스트: 승인 뒤 사람이 같은 필드(담당)를 고쳤으면 에이전트 값으로 덮이고 응답의 `overwritten`에 그 필드가 있다. 다른 사람이 고치지 않았으면 `overwritten`이 비어 있다
- [x] API 테스트: W1에서 한 항목이 권한·상태로 실패하면 나머지는 반영되고 항목별 결과가 돌아온다. W3에서 한 항목이 실패하면 아무 항목도 바뀌지 않는다
- [x] API 테스트: 메일 개인 발송에 멤버가 아닌 userId가 섞이면 전부 거절된다. 회의 전체 발송은 참석자 명단이 `expectedUserIds`와 다르면 거절된다
- [x] 메일 DLQ를 다시 흘려도 발송 시각이 있는 수신자에게는 다시 나가지 않는다
- [x] 누락 검사 테스트: `@ApprovedAgentWrite` 없는 에이전트용 쓰기 매핑을 하나 더하면 테스트가 실패한다
- [x] 승인 대기 중에 노트 상태가 바뀌어도 재개 요청의 `noteStates`·`requestedAt`은 턴 시작 때 값과 같다
- [x] 두 필드 전송 설정이 꺼진 상태에서 지금의 ai와 함께 채팅 턴과 승인 재개가 지금처럼 끝난다
- [x] 내부 멤버 읽기 응답에 `email`이 없다
- [x] `./gradlew spotlessCheck build`가 통과한다

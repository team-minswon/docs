# 통신 계약 (contracts)

> 갱신 **2026-10-28** (APP-1464 할 일 변경 이력·목록의 외부 에이전트 연결)

heymoa-web · heymoa-server · heymoa-ai가 분리 작업하기 위한 **스키마의 단일 출처**다.
`specs/`의 yml이 계약이고, 나머지 `.md`는 그 계약을 **어떻게 쓰고 어떻게 갱신하는가**를 적는다.

APP-1298·APP-1299의 요청 언어 계약은 [AI REST 계약](specs/openapi3-ai.yml)과 [server 설계](../projects/PRO-66-웹-국제화/spec/APP-1299/spec.md)에 반영한다. 채팅은 첫 메시지에서 고정한 대화 언어를 시작·승인 재개 본문에 싣고, 회의 분석·실시간 snapshot은 회의 언어를 사용한다. 언어를 생략하면 AI는 한국어로 처리한다. 영어 프롬프트 이름은 `en:`으로 구분하고 회의 분석의 `inputVersion`에는 언어를 넣지 않는다. 배포 순서는 AI → server이며 배포 여부는 각 구현 PR의 기록으로 확인한다.

**계약 문서를 단계 폴더(`develop/MVP{n}/`)에 두던 방식은 폐기했다.** 단계가 끝나면 문서도 같이
얼어붙어 같은 문서를 두 번(MVP1·MVP2) 다시 썼다. 계약은 단계가 아니라 계약 파일 옆에 산다.

## 무엇을 찾나

| 찾는 것 | 어디 |
|---|---|
| 스키마·필드·enum 값 | **`specs/` 의 yml** (§1) |
| 인증·오류·식별자·멱등성·시간·SSE 종료 규약 | [common-conventions.md](common-conventions.md) |
| 경계별 사용법 | [server-web.md](server-web.md) · [server-ai.md](server-ai.md) · [server-agent.md](server-agent.md)(외부 에이전트 MCP) |
| 채팅 루프 시퀀스 | [agent-chat-flow.md](agent-chat-flow.md) |
| **계약을 고치기 전에** | §2 동기화 방향 · §3 무엇이 바뀌면 무엇을 하나 |

```
contracts/
├── README.md              ← 여기. 파일 지도 · 동기화 · 검증
├── common-conventions.md  세 서비스 공통 규약
├── server-web.md          web ↔ server 경계
├── server-ai.md           server ↔ ai 경계
├── server-agent.md        외부 에이전트 ↔ server MCP 경계 (원본은 server 코드의 도구 정의)
├── agent-chat-flow.md     채팅 루프 시퀀스 (계약 아님, 흐름 서술)
└── specs/                 ← 기계 판독 계약. 코드가 읽는 것은 여기뿐이다
    ├── openapi3-server.yml
    ├── openapi3-ai.yml
    ├── asyncapi-web-server.yml
    └── asyncapi-server-ai.yml
```

`asyncapi-server-ai.yml`은 같은 폴더의 `asyncapi-web-server.yml`을 **파일명으로 `$ref`한다.**
둘을 떼어 놓으면 해석이 깨진다.

---

## 1. 파일 — owner · source · status

| 파일 | 경계 | owner | source (원본이 어디) | status | 규모 |
|---|---|---|---|---|---|
| [specs/openapi3-server.yml](specs/openapi3-server.yml) | web → server public REST + ai → server internal REST | heymoa-server | **빌드 생성물** — `restdocs-api-spec`이 `XxxControllerDocsTest`에서 생성 | 🟢 구현 반영됨 (2026-09-16, APP-639 · server `feature/app-639-서버-코드-개선`). 2026-09-24 APP-691 `knowledge/items` 에 `kind` 쿼리. 2026-09-26 APP-694 meeting-end 409 `MEETING_RECORDING`. 2026-09-29 APP-752 ai 가 큐에서 받은 요청 ID 로 본문을 되받는 `GET /internal/v1/meeting-analyses/{requestId}`. 2026-10-01 APP-776 초대 생성 429 `INVITATION_RATE_LIMITED`. 2026-10-01 APP-801 외부 에이전트 위임 `GET·POST /v1/agent-delegations` · `DELETE /v1/agent-delegations/{delegationId}`. 2026-10-02 APP-825 연결의 도구 호출 내역 `GET /v1/agent-delegations/{delegationId}/usages`. 2026-10-06 APP-886 외부 에이전트 OAuth 동의 `GET /v1/agent-oauth/consent` · `POST /v1/agent-oauth/consent/approve` · `POST /v1/agent-oauth/consent/deny`, 연결 목록·생성 응답에 `credentialKind`, 오류 `AGENT_OAUTH_REQUEST_NOT_FOUND` (server 프로젝트 브랜치, OAuth 를 켠 환경에만 있다). 2026-10-06 APP-887 연결의 회수 사유 `revokeReason` 에 `REFRESH_TOKEN_REUSED`. 2026-10-07 APP-927 에이전트 내부 경로 — 읽기(`requestedBy`·`turnId`)·승인한 쓰기(`approvalId`·`requestedBy`)·일괄 쓰기·회의 결과 메일 30경로 신설, 노트 컨텍스트 전사 줄에 `speakerAssigned`, 오류 `AGENT_APPROVAL_INVALID`·`NOTE_RESULT_MAIL_RATE_LIMITED`. 2026-10-09 APP-938 턴 카드 범위 밖이면 403 `AGENT_SCOPE_DENIED`, 목록·검색은 범위로 좁힘. 2026-10-10 APP-1049 모듈 구조 재구현 — 내부 손님 목록 응답에 화면과 같은 페이지 필드(`totalCount`·`hasMore`·`next*`, 한도 없이 전부), 노트 컨텍스트 전사 줄 `speakerAssigned` 다시 반영 (**⚠️ 미배포** — server 코드는 `feat/app-1049/agent-internal-modules`(→ `pro-56/인앱-에이전트-도구와-컨텍스트`)에만 있고 `dev`·운영에는 없다. PRO-56 → `dev` 병합 전까지 PRO-56 밖의 작업은 이 경로를 쓰지 않는다). 2026-10-12 APP-925 노트 안건 정본 — 내부 `GET·PUT /internal/v1/notes/{noteId}/agendas`(회의 중 확정, 끝난 회의 409 `MEETING_ALREADY_ENDED`, 규칙 위반 400), 공개 `GET /v1/notes/{noteId}/agendas`, 회의 간 연결 `GET /v1/projects/{projectId}/meeting-links`·에이전트용 `GET /internal/v1/projects/{projectId}/meeting-links`(`requestedBy`·`turnId`), 검토 요약 주제의 `agendaId`·`completed`·`description`·`conclusions`·`openItems`, 검토 카드 대상의 `originalProposalRef`(server `feat/app-925/agendas-and-meeting-links` 95db528f, heymoa-server#453). 같은 경로의 옛 에이전트 사전 안건 읽기(`turnId` 가 있는 GET)는 operation 이 정본 읽기와 하나로 합쳐져 문서에서 빠졌지만 server ② 까지 동작한다. 2026-10-12 APP-1074 검토 요약 주제 `summary`(안건 한 줄 요약, 없으면 null), 회의 분석 callback 요청을 판 2 모양으로 정정(`schemaVersion` 필수 · `status` RUNNING/TERMINAL · 영역 `SUMMARY`·`RELATIONS`·`ITEM_ENRICHMENT`, 옛 요청 식별 칸 제거 — 코드는 이미 판 2 였다)(heymoa-server#456). 2026-10-16 APP-1116 내부 `PUT /internal/v1/notes/{noteId}/agendas` 가 끝난 노트도 회의 뒤 분석 callback 이 안건을 쓰기 전까지 받고, 쓴 뒤에는 0개로 확정했어도 409 `MEETING_ALREADY_ENDED`(설명만 바뀌고 스키마는 그대로). 2026-10-18 APP-1187 전사 용어 사전 — `GET·POST /v1/workspaces/{workspaceId}/terms`·`DELETE …/terms/{termId}` 와 프로젝트 `…/projects/{projectId}/terms` 같은 모양(POST 201/200 멱등, 409 `TERM_LIMIT_EXCEEDED`·`TERM_IN_WORKSPACE`, 프로젝트 응답 `inWorkspace`). 2026-10-18 APP-1188 회의 맥락 `PUT /v1/notes/{noteId}/context`, 노트 응답 `contextTopic`·`contextBackground`(server `pro-61/전사-인식-맥락과-용어-사전`, heymoa-server#474·#475). 2026-10-16 APP-1113 회의록 메일 공유 `POST /v1/notes/{noteId}/share-mails`(multipart `file`·`recipients`·`message`·`include`, `202 { mailId }`, 요청자별 시간당 30건 초과 시 429 `SHARE_MAIL_RATE_LIMITED`), 발송 상태 조회 `GET …/share-mails/{mailId}`(받는 사람별 `status` PENDING·SENT·FAILED — SES 발송 응답만으로 정함, `completed`, 보낸 사람 본인만, 없으면 404 `SHARE_MAIL_NOT_FOUND`) 2026-10-19 APP-1159 준비 사본은 내부 v2 조건·연결 조회를 추가하고 폐기 사전 안건 CRUD를 제거한다(미병합·미배포). 2026-10-21 APP-1276 로그인 동의 기록 `POST /v1/users/me/consents`(204, 현재 버전이 아니면 409 `CONSENT_VERSION_OUTDATED`), 내 정보 `consentRequired`·`consents[]`. APP-1283 `PATCH /v1/users/me`(`language`), 내 정보·세션 `user.language`(`ko`·`en`·null), 데스크톱 로그인 시작 요청의 선택 필드 `language`. APP-1284 오류 문구가 `Accept-Language`를 따른다(스키마 변화 없음, common-conventions §5). 2026-10-22 PRO-67 트랙 A-1(server `feature/app-1306-pro-67-track-a1`, 미병합) APP-1303 알림 설정 `GET·PUT·DELETE /v1/notification-settings`·`PUT /v1/notification-settings/items`(필수 종류·제공하지 않는 채널 변경은 400 `BAD_REQUEST`), APP-1310 노트 목록 `meetingStatus` 쿼리와 목록 항목 `pausedAt`. 2026-10-22 PRO-67 트랙 B(server `feature/app-1332-notification-revamp`, 미병합) APP-1337 `GET /v1/notifications` 쿼리 `limit`·`filter`(`ALL`·`UNREAD`·`ACTION_REQUIRED`)·`schema`(2 이상이면 새 종류·원본 없는 초대 포함), 항목 `payload`, `invitation` nullable, 응답 `serverTime`, 신규 `GET /v1/notifications/unread-count`·`PUT /v1/notifications/read`(`upTo` 까지). APP-1342 `NotificationType`·`NotificationKind` 에 `ANALYSIS_READY`. 2026-10-22 PRO-67 트랙 C APP-1331 사용자 단위 이벤트 스트림 `GET /v1/events`(SSE, 사용자당 상한 429 `EVENT_STREAM_CONNECTION_LIMIT_EXCEEDED`, 인스턴스 상한 503 `EVENT_STREAM_CAPACITY_EXCEEDED` + `Retry-After`, 서버 설정이 꺼져 있으면 404. 이벤트 모양은 `asyncapi-web-server.yml` 몫이고 이 미러에는 아직 없다)(server `feature/app-1331-user-event-stream`, 미병합). 2026-10-22 APP-1398 운영자 문의 답변 등록 `PUT /v1/admin/feedbacks/{feedbackId}/answer`(`answer`·`renotify`, 운영자가 아니거나 문의가 없으면 404 `FEEDBACK_NOT_FOUND`), 알림 종류·알림 설정 종류 `INQUIRY_ANSWERED`, 알림 `payload.feedbackId`(server `feature/app-1398-inquiry-answer`, 미병합).  2026-10-23 PRO-69 삭제 기능(server `feature/app-1377-account-workspace-deletion`, APP-1377·1378·1380·1381) — 탈퇴 처리 목록 `GET /v1/users/me/deletion-plan`, 탈퇴 `DELETE /v1/users/me`(본문 `confirmation`·`workspaces[]`·`reason`, 쿠키 `reauth_proof`), 워크스페이스 삭제 `DELETE /v1/workspaces/{workspaceId}`(본문 `workspaceName`, 쿠키 `reauth_proof`), 나가기 `DELETE …/members/me` 본문 `workspaceName` 필수, 노트 삭제 ADMIN 아니면 403, 오류 `WORKSPACE_NAME_MISMATCH`·`WITHDRAWAL_CONFIRMATION_MISMATCH`·`DELETION_PLAN_CHANGED`·`RECORDING_IN_PROGRESS`·`REAUTH_REQUIRED`. 재로그인 흐름·동작은 `projects/PRO-69-…/docs/contract.md`. 2026-10-23 APP-1409 내 대화 삭제 `DELETE /v1/agent-chats/{chatId}`(204, 없거나 남의·이미 지운 대화 404 `AGENT_CHAT_NOT_FOUND`), 노트 삭제가 그 노트만 범위로 물은 대화를 함께 지운다(`server-ai.md` `CHAT_DELETED`). 2026-10-24 APP-1420(server #533) 나가기 `DELETE …/members/me` 409 `RECORDING_IN_PROGRESS`(이 사본은 손으로 옮겼다), 끊은 위임의 `tokenHint` 는 null(`credentialKind` 는 위임 행에서 읽어 응답 모양은 그대로), 프로젝트 삭제가 그 프로젝트만 범위로 물은 대화를 지운다(`CHAT_DELETED`). APP-1422(server #534) 도구 토큰 갱신을 provider 가 4xx 로 거절하면 대화 메시지 전송·승인 처리가 400 대신 409 `OAUTH_REAUTH_REQUIRED`(기존 코드, 문서 테스트가 없어 생성물에 예시 없음). 2026-10-24 APP-1432(server #535) 노트 `recordedDurationMs` 의미가 「종료 세션 길이 합」에서 「회의 축의 끝」(시작한 세션마다 원점 + 길이 중 가장 늦은 자리, 진행 중 세션은 원점까지)으로 바뀌고 전사 `recording.durationMs` 와 같은 규칙을 쓴다(응답 모양은 그대로, 설명만 손으로 옮겼다). 2026-10-25 APP-1431(server #536, dev 06cf9e60, 운영 배포) 대화 이름 변경 `PATCH /v1/agent-chats/{chatId}`(본문 `title` 1~100자, 빈 값·초과 400, 같은 이름이면 200 무변경, `updatedAt` 불변, 남의·없는 대화 404 `AGENT_CHAT_NOT_FOUND`), 대화 응답 `titleSource`(`DEFAULT`·`QUESTION`·`AI`·`USER`, 이름 변경 뒤로는 첫 질문·AI 제목이 덮지 않음), 나가기 409 예시 추가. 제목 변경 알림은 새 이벤트 없이 기존 사용자 스트림 `chats.changed` 로 나간다. 2026-10-25 APP-1392(server #538, dev f8f039da, 운영 배포) 광고성 정보 수신 동의 `PUT /v1/notification-settings/marketing-email`(본문 `agreed`, 알림 설정 전체를 돌려줌, 같은 값이면 무변경·메일 없음), 알림 설정 응답 `marketingEmail`(`agreed`·`changedAt`), `DELETE /v1/notification-settings` 는 동의를 건드리지 않는다. 이 판부터 APP-1420·1432 의 손으로 옮긴 설명이 생성물과 같아졌다. 2026-10-28 PRO-68(server `pro-68/에이전트-검색과-할-일-데스크톱-CLI` 004ce912 에 `dev` 51baf3c7 을 합친 생성물, `dev` 병합 전) APP-1459 ai 색인 따라잡기 `GET /internal/v1/projects/{projectId}/meeting-records/changes`(회의록에 포함했지만 프로젝트에 반영하지 않은 결정·할 일, 지식 변경분과 같은 매개변수·409), APP-1461 외부 에이전트 할 일 변경 허용 — 연결 만들기 요청 `allowTaskChanges`(안 보내면 거짓, 바뀌지 않음), 연결 목록·관리자 연결 목록 응답 `allowTaskChanges`, OAuth 동의 응답 `scopes` 에 `mcp:write`, 동의 허락 요청 `allowTaskChanges`(에이전트가 `mcp:write` 를 요청하지 않았는데 참이면 400), 할 일 판 이력 `changeSource` 에 `EXTERNAL_AGENT`. 2026-10-28 APP-1464(server `feature/app-1464-task-agent-connection` 45ae8304, 병합 전) 할 일 변경 이력 판 `connection{delegationId, name}`(외부 에이전트가 바꾼 판에만, 그 밖은 null), 할 일 응답 `externalAgentChange{connectionName, changedAt}`(지금 판을 외부 에이전트가 썼을 때만, 사람이 고치면 null) — 공개 할 일 목록·만들기·고치기와 같은 응답을 쓰는 앱 안 에이전트 내부 경로에도 실린다. 경로 수는 그대로. | 159경로 (public 94 / internal 65) · OpenAPI 3.0.1 |
| [specs/asyncapi-web-server.yml](specs/asyncapi-web-server.yml) | web ↔ server 비동기 (전사·노트 토픽 STOMP + 채팅 SSE) | **합본 — 구간마다 다름** | 전사·노트 토픽 STOMP = `heymoa-server/asyncapi.yml` 미러 / **채팅 SSE = 이 파일이 원본** | 🟢 구현 반영됨 (2026-09-03, APP-541 server · APP-551 web). 채팅 구간이 턴 스트림 `GET …/turns/{turnId}/events` · 11 메시지. 2026-09-26 PRO-51(APP-696·697·699) 전사 구간 미러 — 세션·부착·`epoch`·`durableThroughSeq`, reattach·superseded, connect 선택 header, error `reason` (server `asyncapi.yml` 3.3.1). 2026-10-12 APP-1057 `tool_approval_request.card`(승인 카드 구조 — 제목·대상·경고·줄·본문·일괄 항목·명단 증감, 이름만). 2026-10-12 APP-925 노트 토픽 `agendas.changed` 2026-10-24 APP-1432(server #535) 노트 토픽 `recordedDurationMs` 설명을 회의 축의 끝으로(모양은 그대로). | 6채널 · 6 operation (STOMP 5 / SSE 1) · noteTopic 메시지 9 · 2서버 · AsyncAPI 3.0.0 · `info.version 5.0.0` |
| [specs/asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) | ai → server 채팅 프레임 (**Valkey Stream** `heymoa:turn:{turnId}`) | heymoa-ai | **계획 문서** — 이벤트 스키마는 web-server 파일을 `$ref` | 🟢 구현 반영됨 (2026-09-03, APP-550 ai · APP-541 server). SSE 에서 Valkey Stream 으로 | 1채널 · 2 operation (send/receive) · 이벤트 **9종** 전부 `$ref` · AsyncAPI 3.0.0 · `info.version 3.0.0` |
| [specs/openapi3-ai.yml](specs/openapi3-ai.yml) | server → ai 내부 REST + 분석 결과 callback | heymoa-ai | **수기 기록** — 구현이 먼저, 계약이 따라온다 (2.1절) | 🟢 구현 반영됨 (2026-09-03, APP-550). 채팅 두 경로가 `202`. 2026-09-29 APP-751 회의 분석 HTTP 접수 `POST /internal/v1/meeting-analyses` 제거(큐로 옮김, [server-ai.md](server-ai.md) §7). 2026-10-01 APP-786 프로젝트 분석 HTTP 접수 `POST /internal/v1/project-analyses` 제거(큐로 옮김). 2026-10-12 APP-1054 회의 분석 callback `SUMMARY` 를 안건 확정 결과로 — 최상위 `asOfSequence`, 섹션 `agendaId`|`ref`(정확히 하나만 값)·`title`·`completed`·`proposalIds`·문장 셋, 「명제는 최대 한 안건」(ai `feat/app-1054/live-agenda-settle`, heymoa-ai#266). 승인 카드 예시에서 안건 쓰기 카드 셋 제거. 2026-10-24 APP-1430(ai #287) 채팅 제목 `POST /internal/v1/agent-chats/titles`(200 `{title}` · 400 · 422 `TITLE_UNAVAILABLE`). 2026-10-28 PRO-68(ai `pro-68/에이전트-검색과-할-일-데스크톱-CLI` 95671296, `dev` 병합 전) APP-1367·1462 대상별 검색 `POST /internal/v1/{transcripts,proposals,agendas,knowledge,meeting-records}/search`(`{query, noteIds|projectIds, limit}` → `{items[{rank, …}]}`, 400 · 401 · 424 `SEARCH_UNAVAILABLE`), 보안 스키마 `InternalToken`(`X-Internal-Token`, 검색 경로만 요구) — ai 앱이 내는 openapi 와 대조해 손으로 옮겼다 | 9경로 · 10 operation · OpenAPI 3.1.0 · `info.version 3.7.0` |
| [server-agent.md](server-agent.md) | 외부 에이전트 → server `/mcp` (MCP 도구) · OAuth 2.1 인가 서버(2단계, 설정으로 켬) | heymoa-server | **server 코드의 도구 정의가 원본** — 에이전트는 `tools/list` 를 읽고, 이 문서는 요약이다([ADR-0024](../adr/0024-mcp-stateless-servlet.md)). OAuth 는 [ADR-0025](../adr/0025-agent-oauth-spring-authorization-server.md) | 🟢 구현 반영됨 (2026-10-01, APP-803 · APP-805 · APP-806). 2026-10-02 server `dev` 병합(heymoa-server#326). 2026-10-02 APP-843 회의 목록·회의 전사. 🟡 2026-10-05 APP-885 OAuth 골격, 2026-10-06 APP-886 동의 API·access 토큰 발급, APP-887 refresh 토큰 교체·재사용 감지(프로젝트 브랜치, 기본 꺼짐). 2026-10-28 PRO-68(server `pro-68/…` 004ce912, `dev` 병합 전) APP-1460 읽기 도구 확장(`get_meeting`·`get_meeting_record`·`get_meeting_summary`·`list_meeting_agendas`·`list_meeting_links`, `list_open_tasks` 조건, 신뢰 등급 `AI_PROPOSAL`), APP-1461 할 일 쓰기(`create_tasks`·`update_tasks`, OAuth `mcp:write`, 연결별 할 일 변경 허용, `revisionBy` 넷), APP-1463 검색(`search`, 서버 지침) | 도구 17 · 쓰기 2(할 일만, 연결이 허용할 때) |
| [agent-chat-flow.md](agent-chat-flow.md) | web → server → ai 채팅 루프 | 공동 | **수기 서술** — 계약이 아니라 흐름·경계 규칙 요약 | 🟢 구현 반영됨 | 시퀀스 3종 + 경계 규칙 표 |
| `heymoa-web/openapi3.yml` (구현 레포) | web이 코드 생성에 쓰는 사본 | heymoa-web | **미러** — `openapi3-server.yml`에서 `/internal/**` 제거(`scripts/sync-openapi.mjs`) | 🟢 2026-10-09 APP-1030 이 server dev `917924e2e` 생성물과 경로·스키마 단위로 다시 맞췄다(`/internal/**` 제외). 노트 관계 조회 `GET /v1/notes/{noteId}/relations`, 분석 흐름 `regions`, 검토 항목 `suggestedAssignment` 가 들어왔고 server 에서 빠진 요약 필드(`outline`·`signals`·`uncertain`·관계 `reason` 등)는 걷혔다. 이전의 「PRO-48 미러는 server 구현 전이라 넣지 않았다」는 낡은 전제였다 | 74경로 · 96 schema (internal 경로 제외)|

**`asyncapi-web-server.yml`이 합본인 것이 여기서 가장 헷갈리는 지점이다.** 같은 파일 안에서
전사·노트 토픽 STOMP 구간은 **미러**(고치면 덮인다), 채팅 SSE 구간은 **원본**(여기서 고쳐야
한다)이다. 어느 구간을 만지는지 먼저 확인한다.

**`openapi3-server.yml`이 두 경계를 함께 담는 것은 생성 구조상 불가피하다.** server가 *받는*
모든 경로의 생성물이라 ai가 부르는 `/internal/v1/**` 14경로도 포함된다. web은 이 경로를 제거한
사본으로 클라이언트를 생성한다 — 제거 대상은 경로만이 아니다(§3).

**web은 어떤 계약도 원본으로 소유하지 않는다** — 전부 소비자다. web에서 계약을 고치고 싶으면
항상 상류(server 코드 또는 `asyncapi-web-server.yml`)로 올라간다.

---

## 2. 동기화 방향

```mermaid
flowchart TB
    SRC1["heymoa-server 코드<br/>ControllerDocsTest"] -->|"./gradlew clean openapi3<br/>+ OpenApi3Normalizer"| GEN1["build/api-spec/openapi3.yml"]
    GEN1 -->|"복사 (수동)"| C1["contracts/specs/openapi3-server.yml"]
    C1 -->|"복사 + /internal 39개소 수기 삭제"| W1["heymoa-web/openapi3.yml<br/>56경로 · 72 operation · 78 schema"]
    W1 -->|"pnpm orval"| W2["web 생성 클라이언트 · MSW"]

    SRC2["heymoa-server/asyncapi.yml<br/>WebSocketDocsTest가 검증"] -->|"STOMP 구간만 복사 (수동)"| C2["contracts/specs/asyncapi-web-server.yml"]
    C2 -.->|"채팅 SSE 구간은 여기가 원본"| C2
    C2 -->|"$ref"| C3["contracts/specs/asyncapi-server-ai.yml"]

    AI["heymoa-ai 구현"] -->|"내부 경계가 굳으면 수기 반영"| C4["contracts/specs/openapi3-ai.yml"]

    style C1 fill:#f5f5f5
    style W1 fill:#f5f5f5
    style C3 fill:#fff8e1
    style C4 fill:#fff8e1
```

한 줄로: **server 코드 → 생성 → contracts → web 사본 → web 생성 클라이언트.**
이 사슬 중간을 손으로 고치면 다음 생성에서 사라진다.

자동화된 구간은 gradle 안의 `openapi3 → normalizeOpenApi3` 하나다. 그 뒤 세 칸(docs 미러 복사 →
web 사본 복사 + `/internal` 삭제 → `pnpm orval`)은 사람이 한다.

⚠️ **생성은 `./gradlew clean openapi3`이다.** `clean`을 빼면 `build/generated-snippets/`의 옛
스니펫이 섞여 **삭제된 경로가 계약에 되살아난다** — APP-214 작업 중 실제로 `meeting-pause`·
`meeting-resume`가 부활한 산출물이 나왔다. 복사 전에 경로 수를 센다(현재 69).

---

## 2.1. 계약이 먼저인 경계와 구현이 먼저인 경계

**네 경계 중 셋은 이미 구현이 먼저다.** `openapi3-server.yml`은 빌드 생성물이고
`asyncapi-web-server.yml`의 STOMP 구간은 미러다. 둘 다 코드가 바뀐 뒤 계약이 따라온다.

`openapi3-ai.yml`만 오래 "계약이 먼저"로 선언돼 있었으나 실제로는 지켜지지 않았다. 2026-07 이후
`contracts/`를 건드린 커밋 50건이 전부 `구현 → 계약` 방향이고, 그중에는 「계약 문서가 PRO-40 을 못
따라간 자리 넷을 고칩니다」처럼 뒤처짐을 사후에 메운 것도 있다. ai 경계의 모양이 구현 도중 크게
바뀌는 것이 원인이다. 선언과 실제가 다르면 둘 다 신뢰를 잃으므로 **선언을 실제에 맞춘다.**

| 경계 | 방향 | 언제 계약을 고치나 |
|---|---|---|
| `openapi3-server.yml` | 구현 → 계약 | 병합 뒤 생성물을 복사 |
| `asyncapi-web-server.yml` STOMP 구간 | 구현 → 계약 | 병합 뒤 미러 갱신 |
| `asyncapi-web-server.yml` 채팅 SSE 구간 | 계약 → 구현 | 이 파일이 원본 |
| **`openapi3-ai.yml`** | **구현 → 계약** | **아래 「얼리는 시점」** |

### 얼리는 시점 — 두 번째 소비자

계약을 먼저 쓰지 않는 대신 **언제 얼리는지**를 정한다. 그러지 않으면 web처럼 순수 소비자인 쪽이
영원히 움직이는 표적을 본다. 그 비용은 이미 나타나 있다 — 1절 표의 `heymoa-web/openapi3.yml`이
**두 릴리스 뒤처짐**이다.

- ai ↔ server **내부 경계**는 구현 중 자유롭게 바꾼다. 이슈마다 계약을 미리 합의하지 않는다.
- 그 경계가 **web이 소비하는 public REST로 나가는 순간 얼린다.** 확정 시점은 두 번째 소비자가
  생기는 시점이다.
- 얼린 뒤의 변경은 계약을 먼저 고치고 소비자에게 알린다.

이슈 순서에도 같은 규칙이 걸린다. **AI 구현이 필요한 모양을 확정한 뒤 server 이슈의 spec을 쓴다.**
이슈마다 spec을 먼저 쓰는 규율은 그대로다. 바뀌는 것은 이슈 사이의 순서뿐이다.

---

## 3. 무엇이 바뀌면 무엇을 하나

| 바뀐 것 | 고칠 곳 | 그다음 | 잊으면 |
|---|---|---|---|
| server의 REST 시그니처·DTO | **server 코드** (계약 아님) | `./gradlew clean openapi3` → `specs/openapi3-server.yml` 복사 → web 사본 갱신 → `pnpm orval` | web 생성 훅이 낡은 채로 남는다 |
| **새 컨트롤러 매핑 추가** | server 코드 + **`XxxControllerDocsTest`** | 위와 같음 | **DocsTest를 안 붙이면 계약에서 조용히 빠진다** |
| 전사·노트 토픽 STOMP 메시지·목적지 | **`heymoa-server/asyncapi.yml`** (원본) | `*WebSocketDocsTest` 통과 → `specs/asyncapi-web-server.yml`의 STOMP 구간에 복사 | 미러가 갈라진다 |
| agent 채팅 SSE 이벤트 | **`specs/asyncapi-web-server.yml`** (원본) | 끝. `asyncapi-server-ai.yml`이 `$ref`하므로 자동 반영 | 두 구간 포맷이 갈라져 server 가 흘리는 `data` 가 깨진다 |
| ai 내부 REST 요청·응답 | **`specs/openapi3-ai.yml`** (수기 원본) | ai 구현이 따라간다 | 계약과 구현이 갈라진다 |
| **server가 ai에 주는 응답 필드** | server 코드 → `specs/openapi3-server.yml` | **ai의 `infrastructure/server/schemas/`도 같은 PR에서** | 필드가 조용히 유실된다 — pydantic이 extra를 허용한다 |
| 채팅 흐름의 경계 규칙 | **`agent-chat-flow.md`** | 필요하면 경계 문서도 | 규칙이 구두 전승으로 남는다 |
| 외부 에이전트 MCP 도구의 이름·입력·출력 | **server 코드** (도구 정의가 원본) | `server-agent.md` §2·§3 | 에이전트는 코드에서 바로 읽으므로 문서만 낡는다 |
| `/internal` 경로 추가 | server 코드 | `specs/openapi3-server.yml` 자동 반영 → **web 사본에서 아래 39개소를 전부 제거** | web 생성물에 내부 경로가 섞인다 |

**`/internal` 수기 제거 대상 39개소** — 경로만 지우면 나머지가 남는다.

⚠️ **이 목록은 개수를 손으로 세지 말고 다시 계산한다.** 한때 11개소로 적혀 있었는데 APP-451과
APP-453이 internal 경로 넷을 더하는 동안 따라오지 않았다. 경로가 늘면 그 경로만 참조하는 스키마도
함께 느는데, 그것을 눈으로 세면 반드시 어긋난다.

| 종류 | 개수 | 무엇 |
|---|---|---|
| path | 15 | `callbacks/meeting-analyses/{requestId}` · `callbacks/project-analyses/{requestId}` · `meeting-analyses/{requestId}` · `notes/transcript-cursors` · `notes/{noteId}/context` · `notes/{noteId}/proposal-changes` · `notes/{noteId}/transcript` · `notes/{noteId}/transcript-analysis-runs/{runId}` · `notes/{noteId}/transcript-analysis-snapshot` · `project-analyses/{requestId}` · `projects/{projectId}/knowledge/concept-summary` · `projects/{projectId}/knowledge/items` · `projects/{projectId}/knowledge/items/{itemId}` · `projects/{projectId}/knowledge/relations` · `workspaces/{workspaceId}/notes` |
| securityScheme | 1 | `internalToken` (`X-Internal-Token`) |
| schema | 27 | internal 경로에서만 참조되는 것 전부 — 아래 계산식으로 뽑는다 |

**세는 법.** public 경로와 `components`의 비-스키마 절(`responses` 등)에서 도달하는 스키마
집합을 `$ref`로 닫고, **전체에서 그것을 뺀다.** 계약이 바뀔 때마다 다시 돌린다.

⚠️ 「internal 도달 − public 도달」로 세지 않는다. 그러면 **어느 경로에서도 안 닿는 스키마**를
못 잡는다 — 지금 `DropReason`이 그렇다(`proposal-schemas.yml` 픽스처가 심는데 OpenAPI 경로
어디도 참조하지 않는다). 그 공식을 따르면 web 사본에 고아가 하나 실린다. 2026-09-16에 실제로
그렇게 틀렸고, web의 `openapi-contract.test.ts`가 잡았다.

```python
import yaml
d = yaml.safe_load(open("contracts/specs/openapi3-server.yml"))
sch = d["components"]["schemas"]

def refs(node, acc):
    if isinstance(node, dict):
        for k, v in node.items():
            if k == "$ref" and isinstance(v, str) and "/schemas/" in v:
                acc.add(v.rsplit("/", 1)[-1])
            else:
                refs(v, acc)
    elif isinstance(node, list):
        for x in node:
            refs(x, acc)

def closure(seed):
    seen, stack = set(), list(seed)
    while stack:
        n = stack.pop()
        if n in seen or n not in sch:
            continue
        seen.add(n)
        a = set(); refs(sch[n], a); stack += list(a)
    return seen

seed = set()
for p, v in d["paths"].items():
    if not p.startswith("/internal"):
        refs(v, seed)
refs({k: v for k, v in d["components"].items() if k != "schemas"}, seed)

print(sorted(set(sch) - closure(seed)))
```

**web 테스트는 이 중 일부만 잡는다.** 예전 표는 `AnalysisSection`·`MeetingItem`·
`InternalNoteContextResponse`·`InternalWorkspaceNotesResponse` 넷을 "잡지 않는다"로 표시했는데,
그 넷은 지금 34개 안에 들어 있고 **안 잡히는 것이 넷보다 많다.** `pnpm orval` 통과를 "다 지웠다"의
근거로 쓰지 않는다.

`OpenApi3Normalizer`는 `/internal`을 **지우지 않는다.** 오히려 `internalToken` 인증과 401 응답을
붙여 보존한다(`INTERNAL_PATH_PREFIX` 분기). 제거는 전적으로 수작업이다.

**계약을 바꿨으면 관련 repo PR과 Linear에 그 commit SHA를 남긴다.**

---

## 4. 검증

| 대상 | 검증 방법 | 자동인가 |
|---|---|---|
| `specs/openapi3-server.yml` | 생성 자체가 검증 — 코드에서 나오므로 코드와 어긋날 수 없다. `ExposedEnumContractTest`가 외부 노출 enum 값 집합을 고정. `OpenApi3Normalizer`가 같은 operation의 DocsTest 문구가 갈리면 생성을 멈춘다(아래) | 로컬 `build` |
| `specs/asyncapi-web-server.yml` 전사·노트 토픽 구간 | `heymoa-server`의 `*WebSocketDocsTest`가 **실제 DTO 직렬화**로 원본을 검증 | 로컬 `build` |
| `specs/asyncapi-web-server.yml` 채팅 SSE 구간 | **스펙 문법 검증만.** server가 passthrough라 자기 DTO가 없어 DocsTest로 검증할 수 없다 | ⚠️ 수동 |
| `specs/asyncapi-server-ai.yml` | 문법 검증 + `$ref` 해석 | ⚠️ 수동 |
| `specs/openapi3-ai.yml` | 문법 검증만. 수기 원본이라 구현과의 일치는 사람이 지킨다 | ⚠️ 수동 |
| `server-agent.md` ↔ server 도구 | server 의 `ProjectKnowledgeToolsApiTest`·`McpToolsIT` 가 도구를 실제 포트로 불러 결과 모양을 본다. 문서와의 일치는 사람이 지킨다 | ⚠️ 문서는 수동 |
| `heymoa-web/openapi3.yml` | `pnpm orval` 통과 + `lib/api/openapi-contract.test.ts` | 로컬 vitest |
| `specs/*` ↔ heymoa-ai 구현 | `heymoa-ai/tests/`의 계약 대조 | `REQUIRE_CONTRACT_TESTS=1`일 때만. 아니면 skip |

```bash
npx --yes @asyncapi/cli validate specs/asyncapi-web-server.yml
```

**검증 강도가 파일마다 다르다.** 생성물 둘(REST·전사 STOMP)은 코드가 곧 검증이고, 채팅 SSE
3파일은 문법 검증뿐이다. 이 구간이 계약과 구현이 갈라질 수 있는 지점이다.

**같은 operation의 DocsTest 문구가 갈리면 생성이 멈춘다.** `restdocs-api-spec`은 같은 path·method를
문서화하는 resource들을 병합할 때 어느 문구가 살아남는지를 snippet 열거 순서로 정한다. 그 순서에는
보장이 없어서, 테스트 집합이 바뀌면 계약이 안 바뀌어도 무관한 operation의 tag·summary·description이
뒤집혀 재생성마다 미러 diff가 수천 줄씩 출렁였다(APP-497 미러 작업에서 발견). 트리거는 테스트 추가·개명·
환경 차이로 열거 순서가 바뀌는 순간이라는 **추정**이고 재현으로 못박지 않았다 — 같은 머신·같은 테스트
집합에서는 `clean openapi3` 연속 두 번이 byte 동일(10,630줄)이었다. 그래서 `OpenApi3Normalizer`가
같은 operation의 resource끼리 tag·summary·description이 다르면 위반 operation과 identifier를 짚어
`IllegalStateException`으로 생성을 끊는다(`requireConsistentOperationDocs`). 성공 테스트를 우선하는 식으로
조용히 고르지 않았다 — 문구가 갈렸다는 것 자체가 server의 「같은 operation의 모든 테스트에서
tag·summary·description을 동일하게 유지한다」 규칙 위반이고, 골라 주면 그 위반이 계속 쌓인다. 맞추는
법은 문구를 테스트 파일의 공유 `private val`로 두고 성공·오류 테스트가 같이 쓰는 것이다(heymoa-server
`support/docs/AGENTS.md`).

갈려 있던 것은 60개 중 7개 operation이었다(2026-08-31 snippet 전수 재실측) — agentchat 4
(`POST /v1/agent-chats/{chatId}/messages` · `POST /v1/agent-chats/{chatId}/turns/{turnId}/cancel` ·
`POST /v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` ·
`POST /v1/workspaces/{workspaceId}/agent-chats`)와 internal 분류 3(run 조회·apply와 스냅샷 조회.
당시 경로 `GET·PUT /internal/v1/notes/{noteId}/classification-runs/{runKey}`·
`GET /internal/v1/notes/{noteId}/classification-snapshot`, 지금은 `…/transcript-analysis-runs/{runId}`·
`…/transcript-analysis-snapshot`). 오류 테스트에만 있던 계약 정보(409 재진입 신호, 상태 코드별 의미)는
operation description에 병합해 보존했고, 미러는 PRO-41이 선반영한 계약을 지키려고 전체 재생성 복사 대신
그 7개 operation의 description 27줄만 옮겼다(docs `55512a7`). 구현은 APP-515, heymoa-server#179
(dev `6df19f6`).

계약 게이트를 도는 CI는 세 레포 어디에도 없다 — `heymoa-server`는 2026-08-01부터
`workflow_dispatch`로 잠정 중단, `heymoa-web`은 `.github`가 없고, `heymoa-ai`는 `cd.yml`만 있다.

---

## 5. 소비자 — 누가 이 파일을 읽나

| 파일 | heymoa-web | heymoa-server | heymoa-ai |
|---|---|---|---|
| `specs/openapi3-server.yml` | **코드 생성**(사본 경유) — 훅·모델·MSW | 생성 주체 | 내부 조회 API 시그니처 (`InternalAgentContext`) |
| `specs/asyncapi-web-server.yml` | 수기 zod 프로토콜·MSW 시나리오 | 전사 구간 원본 소유 · SSE 구간 passthrough | 이벤트 스키마의 실질 정본 (`$ref` 대상) |
| `specs/asyncapi-server-ai.yml` | — | 스트림 소비 규약 | **SSE 생산 규약** |
| `specs/openapi3-ai.yml` | — | 호출 시그니처·타임아웃 | **구현 대상** |
| `agent-chat-flow.md` | 승인 UX·게이트 판정 | tee·락·재검증 규칙 | profile 선택·interrupt 규칙 |

---

## 미결

1. **`server → ai` 인증이 비어 있다.** 코드와 계약이 일치하지만(양쪽 다 "헤더 없음") 계약 파일
   스스로 미결로 등재했다. 대칭으로 갈지 네트워크 격리로 남길지 정하고 **양쪽을 같은 변경으로**
   맞춰야 한다. 서버만 먼저 고치면 모든 호출이 401이 된다 → [server-ai.md](server-ai.md) §4.
2. **`agent-chat-flow.md` 안에 표기가 엇갈리는 곳이 둘 있다.** ① tee 개수 — §1 시퀀스는
   `tee 1/2`·`tee 2/2`인데 §3 경계 규칙 표는 **셋**(USER·ASSISTANT·TOOL)이다. ② keepalive 간격 —
   "스트림 수명" 행은 `30초 이하`인데 "heartbeat" 행과 `specs/asyncapi-server-ai.yml`은
   **15초 이하**다. 다른 문서들은 각각 **셋**과 **15초**를 따랐다. `agent-chat-flow.md` 쪽
   정정이 필요하다.
3. **채팅 SSE 구간에 계약↔구현 자동 검증이 없다.** passthrough 구조상 server에 DTO가 없어
   생성·검증 모두 불가능하다. 세 서비스 중 어느 쪽이 이 구간의 회귀를 막을지 정해져 있지 않다.
4. **`/internal` 제거가 수작업 39개소다** (§3). `OpenApi3Normalizer`가 이미 모든 operation을
   순회하며 `/internal`을 식별하므로 거기서 public 판본을 하나 더 뱉으면 사라진다. 3개 레포가
   움직이는 변경이라 미뤄져 있다 (APP-305에서 `/internal 태그 정리 — 판단을 미루기로 하고 취소`).
5. ~~`chatKind`~~ **닫혔다 (PRO-40).** 공유 챗봇을 걷어내면서 `chatKind`가 계약 셋과 server
   코드 어디에도 없어졌다. 남은 같은 종류는 `CreateAnalysisRequest`의 `language`·`participants`
   둘이다 — heymoa-ai 확인 결과 `participants`는 그쪽에서도 선언만 되고 아무도 안 쓴다.
   `TranscriptSegment.speaker`는 PRO-32에서 닫혔다(server가 실제로 보낸다).
6. **오류 봉투가 두 종류인 것이 의도인지 미확인.** web↔server는 `AppResponse`, server↔ai는
   `{code, message}`다. 내부 경계를 단순하게 둔 선택으로 보이나 근거가 문서화돼 있지 않다.
7. **`ANALYSIS_WORKERS`와 provider rate limit의 관계가 미측정이다.** 동시 LLM 요청이 이 값의
   3배까지 간다는 것만 코드로 확인됐다.

필요한게 뭘까?

- 실시간 전사

- 회의 전
(구현 된 기능)
    - 워크스페이스 생성
    - 프로젝트 생성
    - 워크스페이스 팀원 초대
    - 회의록 생성
    - 회의록에 팀원 초대

(구현 예정 기능)
    - 워크스페이스 첨부파일 넣기
    - 회의록에 첨부파일 넣기
    - 회의록 템플릿 만들기

- 회의 중
    - 실시간 전사

- 회의 후리
    - 회의 요약
        - 개요
        - 액션 아이템
        - 결정 사항
    - 



--- 



  docs/features/
  └─ meeting/
     ├─ create.md
     ├─ realtime/
     │  ├─ README.md
     │  └─ flows/
     │     ├─ 01-join.md
     │     ├─ 02-stream-caption.md
     │     ├─ 03-reconnect.md
     │     └─ 04-end.md
     ├─ record.md
     └─ summary.md



코드에서 직접 읽은 현재 기능 명세입니다 (docs/ 미참조).

## 전체 구조
- **heymoa-web** — Next.js App Router. 라우트는 `/`(랜딩), `/w/[workspaceId]`, `/w/[workspaceId]/notes/[noteId]`, `/settings/integrations`, `/invite`, `/auth/callback`, `/privacy`·`/terms`. MSW 목킹 레이어 내장.
- **heymoa-server** — Kotlin/Spring, 도메인 12개(`auth, user, workspace, project, note, transcription, analysis, agentchat, agentcontext, integration, notification, common`). 진실의 원천 DB.
- **heymoa-ai** — Python/FastAPI + LangGraph. 엔드포인트 3개뿐(`/health`, agent_chats 2, analyses 1). 파생 데이터만 소유(pgvector 임베딩, 분석 보관분, LangGraph checkpoint).

---

## 1. 인증 / 계정
Google OAuth2 단일 provider(`AccountProvider.GOOGLE`). 서버가 OAuth 성공 핸들러에서 세션 발급 → `/v1/auth/refresh`, `/v1/auth/logout`, `/v1/users/me`. 웹은 쿠키 기반 세션 게이트(`lib/auth/session-gate.ts`)와 refresh 실패 처리 보유. 개발용 `/mock-oauth` 페이지 있음.

## 2. 워크스페이스 / 멤버 / 초대
- 워크스페이스 CRUD, 역할은 `ADMIN | MEMBER`, 멤버 역할 변경·추방·셀프 탈퇴.
- 초대: 생성/목록/취소 + **토큰 기반 수락**(`/v1/invitations/accept-by-token`)과 ID 기반 수락/거절. 초대 메일 발송 핸들러 존재.
- 알림은 현재 `NotificationType.WORKSPACE_INVITATION` 한 종류. 웹 `notification-bell`.
- 프로젝트: 워크스페이스 하위 CRUD. 노트는 프로젝트에 속함.

## 3. 노트 / 회의
- 노트 CRUD(`/v1/projects/{id}/notes` 생성·목록, 단건 조회/수정/삭제), 참석자 지정(`PUT /v1/notes/{id}/participants`).
- 회의 생명주기는 **서버 권위**: `MeetingStatus = NOT_STARTED | IN_PROGRESS | PAUSED | ENDED`. 단 PAUSED는 APP-218에서 폐기됨(레거시 값만 유지).
- 웹: `note-view`, `note-panel`, `meeting-controls`, `meeting-end-dialog`, `note-realtime-provider`(노트 토픽 실시간 구독), `transcript-view`, `note-summary`, `note-agent-rail`.

## 4. 실시간 전사 (STT)
- provider는 **ElevenLabs 실시간**(`transcription/infra/elevenlabs`).
- 세션: `POST /v1/notes/{id}/transcription-sessions`, 조회, `.../current`. 전사 조회 `GET /v1/notes/{id}/transcript`.
- STOMP WebSocket 4채널: `connect`, `audio`, `commit`, `stop`.
- 상태 `READY|ACTIVE|COMPLETED|INTERRUPTED`, 종료 사유 6종(`READY_TIMEOUT, CLIENT_DISCONNECTED, CLIENT_PROTOCOL_ERROR, STT_PROVIDER_ERROR, INTERNAL_ERROR, MEETING_ENDED`). READY 타임아웃 정리·세션 복구 스케줄러 있음.
- 웹: `recording-provider`, `recording-dock`, `global-recording-indicator`(라우트 이동해도 녹음 유지), 에러 토스트, 오디오 인코딩·VAD.

## 5. 회의 분석
- 트리거: `POST /v1/notes/{id}/meeting-end` 또는 `POST /v1/notes/{id}/analyses`. 결과 `GET .../analyses/latest`.
- 서버 → AI 비동기 디스패치, AI → 서버 콜백 `POST /internal/v1/callbacks/analyses/{analysisId}`. Job 상태 `PENDING|RUNNING|SUCCEEDED|FAILED` + stale job 회수 스케줄러.
- 산출 단위 `MeetingItemKind = OVERVIEW → ACTION_ITEM → DECISION` (선언 순서 = 화면 섹션 순서), 각 항목에 **근거(evidence)** 첨부.
- AI 쪽 정책은 `sections.yml` 데이터: 3섹션 전부 `gpt-5.6-luna/low`, 섹션별 독립 재시도(기본 retry 1, timeout 12s), 의존 없이 병렬.

## 6. AI 챗봇 (2종)
- **개인 챗**: `POST /v1/agent-chats`, `GET /v1/agent-chats/active`, `POST .../messages`(SSE), `GET .../messages`. scope는 `WORKSPACE | NOTE`.
- **노트 공유 챗**: `GET|POST /v1/notes/{id}/chat/messages`(SSE). 동시 편집 방지용 락 핸들러 존재.
- 둘이 **같은 SSE 이벤트 8종**을 공유(`lib/chat/stream-protocol.ts`). phase: `idle|streaming|awaiting_approval|failed|stalled|aborted`.
- **도구 승인 게이트**: `POST /v1/agent-chats/{chatId}/approvals/{approvalId}`. 상태 `PENDING → RESOLVING → APPROVED|REJECTED|EXPIRED`, RESOLVING이 원자적 claim이라 더블클릭·중계 중 만료를 배제. 만료 스케줄러 있음.

## 7. AI 에이전트 내부
- 프로필 3종(`profiles.yml`): `meeting`(노트+공유챗, whole_note 컨텍스트, 전사 검색 직결), `note`(노트 단일, 검색 없음), `workspace`(기본값, note_index 컨텍스트).
- 오케스트레이터 → provider 서브그래프 handoff 구조. provider는 **linear, github** 각각 `issues` intent. 읽기 전용 도구(`notes.read`, `transcripts.search`)는 승인 없이 직결.
- 도구 카탈로그가 read/write를 구분하고 write만 승인 게이트를 탐. 연동 안 된 provider의 도구는 모델에게 아예 노출 안 됨.
- 라우팅: 한 턴의 tool_call이 여러 갈래에 섞이면 통째로 refusal 갈래.
- 검색은 pgvector 임베딩(`transcript_embeddings`), 분석 때마다 reindex.
- 관측: Langfuse tracing + metrics + prompt caching.

## 8. 외부 연동
`ToolProvider = LINEAR | GITHUB`. 워크스페이스 단위 OAuth: authorize → callback → 목록/해제. AI가 도구 실행 시 서버에서 토큰을 받아감(`GetToolAccessTokenHandler`). 웹 `/settings/integrations` + 복귀 리다이렉트 처리.

## 9. 내부 계약
서버가 AI 전용으로 `/internal/v1/workspaces/{id}/notes`, `/internal/v1/notes/{id}/context` 제공. `X-Internal-Token` 공유 시크릿 필터로 경로 단위 검증.

---

**빈 자리(코드상 미구현)**: 알림 타입이 초대 1종뿐, AI provider가 linear/github issues만(projects·cycles·PR은 주석에 예약만 됨), AccountProvider가 Google 단독, `MeetingStatus.PAUSED`는 실질 폐기 상태.
# PRO-4 회의 노트 챗봇 도입

> **무엇을 바꾸는가**: 회의 내용을 다시 읽어야 안다 → 챗봇에게 물으면 근거를 찾아 답한다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 (`/v1/agent-chats`·`/v1/agent-chats/active`·`/v1/agent-chats/{chatId}/messages`, `/v1/notes/{noteId}/chat/messages`, AI 내부 조회 `/internal/v1/workspaces/{workspaceId}/notes`·`/internal/v1/notes/{noteId}/context`, agent-chat AsyncAPI 이벤트. 채팅 경로 접두사를 `/api`에서 `/v1`로 통일)
- 관련 ADR: transcription-session-has-paused-state · ai-db-holds-derived-data-only · checkpoint-tables-outside-alembic · defer-embedding-mvp · no-distributed-lock · tee-chat-messages · v1-path-prefix · server-only-oauth-credentials · three-state-meeting-status · workspace-scoped-integrations · chunk-500-delete-by-note-id · embedding-in-mvp · pgvector-over-vector-db · profile-scoped-tools · meeting-active-requires-started-by · shared-chat-spectators-poll-lock · internal-filter-chain · no-sse-cache-control · private-ip-callback-url · sse-buffering-two-layers · checkpoint-connection-stability · indexing-runs-beside-analysis

## 왜 지금

회의 내용을 알려면 전사를 처음부터 다시 읽어야 한다. 노트에 무엇이 있는지 물어볼 자리가 없다.
채팅 세션도, SSE 중계도, heymoa-ai가 대화 컨텍스트를 당겨갈 내부 조회 API도 없다.
붙인 뒤에도 답변이 토큰 단위로 흐르지 않고 한참 뒤에 통째로 도착했다. 프로덕션 nginx의 `location /`에 `proxy_buffering off`가 없어 기본값 `on`이 걸렸다 (APP-229).

## 시나리오

사용자가 워크스페이스나 노트에서 개인 챗봇 패널을 열고 질문하면 답이 토큰 단위로 흘러 들어온다.
새로고침하면 활성 세션이 복원되어 대화가 그대로 남고 "새로운 대화 시작"으로 세션을 새로 연다.
회의가 진행 중인 노트에서는 공유 챗봇에 멤버 전원이 접근하되 한 번에 한 명만 입력한다. 남이 입력 중이면 "OO님이 입력 중"이 뜨고 입력이 잠긴다.
회의가 끝나면 공유 대화가 노트 아카이브에 남아 좌측 전사 옆에서 같이 읽힌다.

## 흐름

web이 유저 메시지를 server로 보낸다.
server는 유일한 public edge로서 유저의 연동 도구 단기 토큰을 `toolCredentials`로 동봉해 heymoa-ai에 넘기고 돌아오는 SSE를 변환 없이 web으로 흘린다. 히스토리로는 유저 메시지와 최종 assistant 메시지만 자기 DB에 tee한다.
heymoa-ai는 컨텍스트를 메시지 payload로 받지 않고 server의 `/internal/v1` 조회 API로 직접 당겨간다.
heymoa-ai의 LangGraph 그래프가 도구 루프를 돌며 전사 임베딩 검색을 호출하고 멀티턴 상태는 자기 DB의 checkpointer가 소유한다.

## 하는 것

- server — agent 채팅 세션과 SSE passthrough 중계, 히스토리 tee (APP-74)
- server — 개인 챗봇의 스코프 대상별 활성 세션 1개(워크스페이스 1 + 노트당 1)와 활성 세션 조회 (APP-106)
- server — 노트당 공유 챗봇 하나: 회의 `ACTIVE`에만 쓰기, 입력 잠금 한 명(타임아웃 포함), 멤버 전원 히스토리·잠금 상태 폴링 (APP-105)
- server — heymoa-ai가 채팅 컨텍스트를 당겨갈 내부 조회 2경로 (APP-121)
- ai — 채팅 루프: SSE 이벤트 4종 매핑, checkpointer 멀티턴, `note`·`workspace` profile (APP-76). 전사 임베딩 적재(pgvector)와 도구 레지스트리·노트 검색 도구 3종 (APP-78, APP-108)
- web — 개인 챗봇 글로벌 플로팅 패널에서 SSE 클라이언트를 만들고 공유 챗봇 트레이가 그 레이어를 그대로 재사용 (APP-113, APP-112)
- 스트림 유지 — 승인 대기 중 keepalive comment 발행(APP-170), nginx `proxy_buffering off`와 코드의 `X-Accel-Buffering: no` 두 겹(APP-229), 중계 타임아웃 값 관계 정리(APP-127)

## 안 하는 것

- agent 채팅 UI 초안(APP-71)과 채팅 요청에 `chatKind` 싣기(APP-172)는 Canceled됐다.
- SSE keepalive가 유휴 타이머를 리셋하지 않아 40초 침묵이면 끊기는 문제는 Backlog로 남겼다 (APP-235).
- 세션 목록과 삭제·제목 수정, 멀티턴 히스토리 재전송 — 전체 대화 상태는 AI checkpointer가 소유한다 (APP-74)
- `meeting` profile과 도구·승인 이벤트 4종 — 발행할 곳도 부를 상대도 없어 만들면 죽은 코드가 된다 (APP-76)
- 도구 승인 UX의 상태 심화(관전자 pending row, 204 잠금 표현, 만료·409 카드 무효화)는 APP-114로 분리했다 (APP-112, APP-113)

## 다 됐다고 판단하는 기준

- 개인 챗봇에서 토큰이 실시간으로 붙고 `message_end` 뒤 텍스트가 `content`와 일치하며 새로고침 후 활성 세션으로 대화가 복원된다.
- 공유 챗봇이 회의 상태별로 컴포저를 바꾸고 남의 잠금이 있으면 입력이 비활성되며 해제 후 폴링이 완성 메시지를 올린다.
- 스트림의 세 종료 경로가 각각 다른 화면을 만든다.
- 두 SSE 엔드포인트가 `X-Accel-Buffering: no`를 응답에 담고 Spring Security의 `Cache-Control` 기본값(`no-store` 포함)이 그대로 살아 있다.

## 이슈

- APP-74
- APP-76
- APP-78
- APP-105
- APP-106
- APP-108
- APP-112
- APP-113
- APP-121
- APP-127
- APP-128
- APP-170
- APP-229

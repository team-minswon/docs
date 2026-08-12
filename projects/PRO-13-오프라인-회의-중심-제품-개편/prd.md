# PRO-13 오프라인 회의 중심 제품 개편

> **무엇을 바꾸는가**: 온라인 회의 전제로 짜인 화면과 계약 → 오프라인 회의 중심으로 갈아엎는다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 — web 미러가 13경로에서 34경로로(`/internal/**` 3경로 제외), `asyncapi.yml`은 채팅 SSE 합본으로 교체, `openapi3-ai.yml`에 `chatKind`와 `X-Internal-Token` 추가
- 관련 ADR: contract-first-drop-client-only-features · contract-first-docs · defer-embedding-mvp · embedding-in-mvp · pgvector-over-vector-db · absence-is-not-an-error · approval-204-is-relay-not-confirmation · meeting-active-requires-started-by · shared-chat-spectators-poll-lock · tool-approval-and-execution-are-two-records · analysis-sections-as-markdown-strings · approval-expires-in-300s-as-rejection · internal-filter-chain · orval-generated-api-only · deploy-order-over-shims

## 왜 지금

기획 v2가 온라인 회의 전제를 버리고 오프라인 회의로 방향을 틀었는데 화면과 계약은 옛 전제 위에 서 있다.
2026-07-23 기준 server `dev`의 계약 미러는 37경로인데 web의 `openapi3.yml`은 13경로다. 24경로를 web이 부를 수 없다.
챗봇은 개인 하나뿐이고 공유 챗봇, 도구 승인, 워크스페이스 연동, 알림, 멤버는 계약에도 화면에도 없다.
`POST /internal/v1/callbacks/analyses/{analysisId}`는 토큰 검증이 빠져 있어 분석 결과를 위조할 수 있다.

## 시나리오

사용자가 오프라인 회의를 열고 녹음하는 동안, 같은 노트를 보는 멤버들이 공유 챗봇에 묻는다.
챗봇이 Linear 이슈를 만들려 하면 승인 카드가 뜨고 승인 권한이 있는 사람이 눌러야 실행된다. 관전자는 대기 표시만 본다.
회의 밖에서는 화면 어디서나 개인 챗봇을 띄워 워크스페이스나 특정 노트를 범위로 물어본다.
워크스페이스 설정에서 연동을 붙이고 멤버를 초대하면 알림 벨에서 수락·거절한다.

## 흐름

web은 `POST /v1/agent-chats/{chatId}/messages`와 `POST /v1/notes/{noteId}/chat/messages` 두 SSE 경로로 토큰을 받는다.
server는 요청에 `scope`·`chatKind`와 워크스페이스 토큰(`toolCredentials`)을 실어 ai로 중계한다.
ai는 profile을 골라 그래프를 돌리고 노트 목록이나 노트 컨텍스트가 필요하면 `/internal/**`로 server에 되묻는다.
쓰기 도구를 만나면 interrupt로 멈추고 승인 이벤트를 SSE에 흘린다. server가 승인 응답 API를 받아 ai를 재개시킨다.

## 하는 것

- IA — 노트 허브와 워크스페이스 셸을 오프라인 회의 중심으로 다시 배치하고 챗봇 2종, 승인, 연동, 알림의 자리를 정한다 (APP-102 · APP-109)
- 계약 — server 미러를 web으로 반영해 34경로를 열고 orval로 훅과 MSW 목을 재생성한다. `chatKind`를 optional로 더하고 `/internal/**` 전 경로를 필터 하나로 강제한다 (APP-103 · APP-110 · APP-122)
- 화면 — 회의 종료 탭과 분석 탭, 공유 챗봇 ACTIVE 게이트와 입력 잠금, 개인 챗봇 플로팅, 승인 카드, 연동 설정, 알림 벨, 멤버 탭을 구현한다
- 경로마다 훅, 화면, 상태, 프레임을 적은 API 맥락 맵과 shadcn 매핑표를 여섯 디자인 에이전트의 공통 입력으로 둔다. 행 단위로 계약 정합성을 감사한다 (APP-144 · APP-145)
- SSE 두 경로는 orval 생성 훅을 쓰지 않고 `lib/api/sse.ts` 유틸 위에 손으로 클라이언트를 만든다 (APP-118)

## 안 하는 것

- `/internal/**` 3경로를 web 계약에 넣지 않는다. heymoa-ai만 부르는 경로라 남기면 orval이 브라우저가 절대 부르지 않는 훅과 MSW 핸들러까지 만든다
- 승인 레지스트리를 프로세스 밖으로 빼지 않는다. 단일 인스턴스 전제이고, 인스턴스를 둘 이상 띄울 때 Redis pub/sub으로 바꾼다
- 도구를 MCP 어댑터로 감싸지 않는다. 도구가 15개를 넘거나 provider가 셋을 넘을 때 다시 본다
- `meeting` profile·승인·외부 도구의 구현을 1단에 넣지 않는다. 붙일 상대(APP-105·APP-107)가 아직 없어 발행할 곳 없는 이벤트 스키마는 빈 껍데기다. 설계만 1단에서 확정한다
- `api-surface.md`의 `없음`을 전부 0으로 미는 것을 목표로 삼지 않는다. 기존 화면(v1)으로 이미 서는 행이 있어 숫자를 0으로 만드는 것 자체가 틀린 목표다 (APP-145)

## 다 됐다고 판단하는 기준

- `openapi3.yml`이 34경로이고 그중 21개가 web이 새로 부를 수 있게 된 경로다
- MSW 목에서 초대 수락, 알림 읽음, 회의 종료 후 분석 완료, 승인 후 도구 결과, 연동 연결이 상태 전이로 실제로 돈다
- 목이 409 입력 잠금, 409 비ACTIVE, 403 관전자 승인, 404 만료 승인, 종료 이벤트 없는 SSE 끊김을 표현한다
- `/internal/**`은 새 경로를 추가해도 토큰 검증이 자동으로 걸린다. 등록을 잊어도 열리지 않는다
- `docs/api-surface.md`의 `v4 프레임` 칸이 프레임 ID 또는 `기존 화면(v1)`으로 채워져 `없음`이 0건이다

## 이슈

- APP-102
- APP-103
- APP-109
- APP-110
- APP-118
- APP-122
- APP-144
- APP-145

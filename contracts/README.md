# 통신 계약 (contracts)

heymoa-web / heymoa-server / heymoa-ai가 분리 작업하기 위한 계약의 단일 출처.
설계 근거: [3-서비스 아키텍처 설계 스펙](../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)

| 파일 | 구간 | 성격 |
|---|---|---|
| [heymoa-server.openapi.yml](heymoa-server.openapi.yml) | web → server public REST | **생성물 미러** — heymoa-server 빌드(restdocs-api-spec)가 생성. 손으로 수정 금지 |
| [transcription.asyncapi.yml](transcription.asyncapi.yml) | web ↔ server STOMP (실시간 전사) | 미러 — 원본은 heymoa-server/asyncapi.yml |
| [heymoa-ai.openapi.yml](heymoa-ai.openapi.yml) | server → ai 내부 REST (분석·채팅) + 분석 결과 callback | **수기 작성** — 계약이 먼저, 구현이 따라온다 |
| [agent-chat.components.asyncapi.yml](agent-chat.components.asyncapi.yml) | 채팅 SSE 이벤트 정의 (단일 출처) | 수기 작성 |
| [agent-chat.web-server.asyncapi.yml](agent-chat.web-server.asyncapi.yml) | web ↔ server 채팅 SSE 구간 | 수기 작성 — 이벤트는 components를 $ref |
| [agent-chat.server-ai.asyncapi.yml](agent-chat.server-ai.asyncapi.yml) | server ↔ ai 채팅 SSE 구간 | 수기 작성 — 이벤트는 components를 $ref |
| [agent-chat-flow.md](agent-chat-flow.md) | agent 채팅 web→server→ai 전체 흐름 (mermaid 시퀀스) | 수기 작성 |

분석 결과 callback(`POST /internal/v1/callbacks/analyses/{analysisId}`)은
heymoa-ai가 보내는 요청이므로 `heymoa-ai.openapi.yml`의 OpenAPI `callbacks`로 정의한다.
heymoa-server의 생성 스펙에는 구현(APP-72) 후 자동 포함된다.

## 기획 v2 (2026-07-22, 오프라인 회의 중심)

기획: `docs/superpowers/specs/2026-07-22-offline-meeting-product-design.md` · 이슈: APP-102 에픽

- **챗봇 2종**: 개인(스코프 workspace|note, 활성 세션 1개) + 공유(노트 소속, ACTIVE에만 쓰기, 입력 잠금)
- **도구 연동은 워크스페이스 단위**: `/v1/workspaces/{workspaceId}/integrations/*` (미러에 있음)
- **쓰기 도구 승인**: `tool_approval_request`/`tool_approval_resolved` 이벤트(components) + 승인 API(미러·heymoa-ai)
- **v2 서버 구현 완료(2026-07-23, APP-102 체인)**: 모든 v2 경로가 미러(heymoa-server.openapi.yml)에 흡수돼 수기 초안 `heymoa-server.v2-draft.openapi.yml`은 삭제했다. 이제 web→server REST의 단일 출처는 미러다.

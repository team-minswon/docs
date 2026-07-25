# 통신 계약 (contracts)

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

heymoa-web / heymoa-server / heymoa-ai가 분리 작업하기 위한 계약의 단일 출처.
설계 근거: [3-서비스 아키텍처 설계 스펙](../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)

파일은 **경계 하나에 하나**다. 이름은 `{프로토콜}-{경계}` 규칙을 따른다.

| 파일 | 경계 | 성격 |
|---|---|---|
| [openapi3-server.yml](openapi3-server.yml) | web → server public REST | **생성물 미러** — heymoa-server 빌드(restdocs-api-spec)가 생성. 손으로 수정 금지 |
| [asyncapi-web-server.yml](asyncapi-web-server.yml) | web ↔ server 비동기 (전사 STOMP + agent 채팅 SSE) | **합본** — 전사 구간은 `heymoa-server/asyncapi.yml` 미러, SSE 구간은 이 파일이 원본 |
| [asyncapi-server-ai.yml](asyncapi-server-ai.yml) | server ↔ ai 채팅 SSE | **계획 문서** — 이벤트는 web-server 파일을 `$ref` |
| [openapi3-ai.yml](openapi3-ai.yml) | server → ai 내부 REST (분석·채팅) + 분석 결과 callback | **계획 문서** — 계약이 먼저, 구현이 따라온다 |
| [agent-chat-flow.md](agent-chat-flow.md) | web → server → ai 전체 흐름 | 시퀀스 다이어그램 + 경계 규칙 요약 (계약 아님) |

## 갱신 방법

| 무엇이 바뀌면 | 무엇을 한다 |
|---|---|
| server의 REST 계약 | heymoa-server에서 `./gradlew openapi3` → `build/api-spec/openapi3.yml`을 `openapi3-server.yml`로 복사 |
| 전사 STOMP 계약 | `heymoa-server/asyncapi.yml`(원본)을 고치고 `*WebSocketDocsTest`로 검증한 뒤 이 저장소로 복사 |
| agent 채팅 SSE 이벤트 | `asyncapi-web-server.yml`만 고친다 (server-ai가 `$ref`하므로 자동 반영) |
| ai 쪽 계약 | `openapi3-ai.yml` / `asyncapi-server-ai.yml`을 먼저 고치고 구현이 따라간다 |

검증: `npx --yes @asyncapi/cli validate <파일>` (asyncapi 3종)

## SSE 이벤트가 한 곳에만 있는 이유

server는 heymoa-ai의 채팅 SSE를 **변환 없이 통과(passthrough)**시킨다. 그래서 web 구간과 ai 구간의
이벤트 포맷은 같을 수밖에 없고, 사본을 두면 갈라진다. 단일 출처는 `asyncapi-web-server.yml`이다 —
실제 코드로 검증되는 쪽이 web 구간이기 때문이다. `asyncapi-server-ai.yml`은 이를 `$ref`한다.

## 경계별 인증

| 구간 | 방식 |
|---|---|
| web → server (REST·SSE·STOMP) | `access_token` cookie |
| ai → server `/internal/**` | `X-Internal-Token` 공유 시크릿 (APP-122) |
| server → ai | **없음** — 네트워크 격리에 의존. 비대칭이며 미결 (openapi3-ai.yml `info.description` 참조) |

분석 결과 callback(`POST /internal/v1/callbacks/analyses/{analysisId}`)은
heymoa-ai가 보내는 요청이므로 `openapi3-ai.yml`의 OpenAPI `callbacks`로 정의한다.
heymoa-server의 생성 스펙에도 수신 측 경로로 포함돼 있다.

## 기획 v2 (2026-07-22, 오프라인 회의 중심)

기획: `docs/superpowers/specs/2026-07-22-offline-meeting-product-design.md` · 이슈: APP-102 에픽

- **챗봇 2종**: 개인(스코프 workspace|note, 활성 세션 1개) + 공유(노트 소속, ACTIVE에만 쓰기, 입력 잠금)
- **도구 연동은 워크스페이스 단위**: `/v1/workspaces/{workspaceId}/integrations/*`
- **쓰기 도구 승인**: `tool_approval_request`/`tool_approval_resolved` 이벤트 + 승인 API
- **v2 서버 구현 완료(2026-07-23, APP-102 체인)**: 모든 v2 경로가 미러에 흡수돼
  수기 초안 `heymoa-server.v2-draft.openapi.yml`은 삭제했다. web→server REST의 단일 출처는 미러다.

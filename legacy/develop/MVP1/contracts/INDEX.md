# INDEX — develop/MVP1/contracts/

heymoa-web / heymoa-server / heymoa-ai가 분리 작업하기 위한 통신 계약의 **스키마 파일**. 파일은 **경계 하나에 하나**이고 이름은 `{프로토콜}-{경계}` 규칙을 따른다.

> ⛔ **이 폴더는 2026-08-02에 동결됐다.** 지금 정본은 [MVP2/contracts/](../../MVP2/contracts/INDEX.md)다.
> 여기 파일들은 이관 직전 상태의 스냅숏이고 **소급 수정하지 않는다** — 계약을 고치러 왔다면 MVP2로 간다.

**수정 전 반드시 [MVP2/interfaces/api-registry.md](../../MVP2/interfaces/api-registry.md)의 owner·source·갱신 방향을 확인한다.** 미러를 직접 고치면 다음 생성에서 덮인다.

| 파일 | 경계 | 성격 | 이럴 때 읽는다 |
|---|---|---|---|
| [README.md](README.md) | — | 이 폴더의 성격·경계 요약 (registry 정본은 interfaces) | 폴더에 처음 왔을 때 |
| [openapi3-server.yml](openapi3-server.yml) | web → server public REST (`/v1/**` 33경로) + ai → server internal REST (`/internal/v1/**` 3경로) | **생성물 미러** (heymoa-server 빌드가 생성) — 손으로 수정 금지 | web의 API 시그니처·DTO, ai가 부르는 내부 조회 경로 확인 |
| [openapi3-ai.yml](openapi3-ai.yml) | server → ai 내부 REST + 분석 결과 callback | **수기 원본** — 계약이 먼저, 구현이 따라온다 | ai 내부 엔드포인트 설계·변경, 호출자 타임아웃 확인 |
| [asyncapi-web-server.yml](asyncapi-web-server.yml) | web ↔ server 실시간 | 합본 — 전사 STOMP·노트 토픽은 server 미러, agent 채팅 SSE는 이 파일이 원본 | SSE 이벤트 스키마·STOMP·노트 토픽 목적지 |
| [asyncapi-server-ai.yml](asyncapi-server-ai.yml) | server ↔ ai 실시간 | **계획 문서** — 이벤트 스키마는 web 구간을 `$ref` | ai가 내보낼 SSE 이벤트·스트림 생산 규약 확인 |
| [agent-chat-flow.md](agent-chat-flow.md) | 3-서비스 채팅 루프 | 흐름 서술 — server는 유일한 public edge이자 SSE passthrough | 채팅 요청이 어디를 어떻게 지나는지 |

## 스키마가 아닌 것은 여기 없다

| 찾는 것 | 어디로 |
|---|---|
| owner·source·mirror·status·검증·소비자, 갱신 절차 | [interfaces/api-registry.md](../interfaces/api-registry.md) |
| 인증·오류·식별자·멱등성·시간·SSE 종료 규약 | [interfaces/common-conventions.md](../interfaces/common-conventions.md) |
| 경계별 사용법 | [interfaces/server-web.md](../interfaces/server-web.md) · [interfaces/server-ai.md](../interfaces/server-ai.md) |
| 3-서비스 전체 그림 | [../README.md](../README.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)

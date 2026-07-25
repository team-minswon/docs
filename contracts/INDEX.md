# INDEX — contracts/

heymoa-web / heymoa-server / heymoa-ai가 분리 작업하기 위한 통신 계약. 파일은 **경계 하나에 하나**이고 이름은 `{프로토콜}-{경계}` 규칙을 따른다.

**수정 전 반드시 [README.md](README.md)의 원본·미러 방향을 확인한다.** 미러를 직접 고치면 다음 생성에서 덮인다.

| 파일 | 경계 | 성격 | 이럴 때 읽는다 |
|---|---|---|---|
| [README.md](README.md) | — | 계약 registry — 파일별 owner·sync 방향 | **계약을 만지기 전에 항상** |
| [openapi3-server.yml](openapi3-server.yml) | web → server public REST | **생성물 미러** (heymoa-server 빌드가 생성) — 손으로 수정 금지 | web의 API 시그니처·DTO 확인 |
| [openapi3-ai.yml](openapi3-ai.yml) | server → ai 내부 REST | **수기 원본** — 계약이 먼저, 구현이 따라온다 | ai 내부 엔드포인트 설계·변경 |
| [asyncapi-web-server.yml](asyncapi-web-server.yml) | web ↔ server 실시간 | 합본 — 전사 STOMP는 server 미러, agent 채팅 SSE는 이 파일이 원본 | SSE 이벤트 스키마·STOMP 목적지 |
| [asyncapi-server-ai.yml](asyncapi-server-ai.yml) | server ↔ ai 실시간 | **계획 문서** — 이벤트 스키마는 web 구간을 `$ref` | ai가 내보낼 SSE 이벤트 확인 |
| [agent-chat-flow.md](agent-chat-flow.md) | 3-서비스 채팅 루프 | 흐름 서술 — server는 유일한 public edge이자 SSE passthrough | 채팅 요청이 어디를 어떻게 지나는지 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../AGENTS.md)

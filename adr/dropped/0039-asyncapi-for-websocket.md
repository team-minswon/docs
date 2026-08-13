- 날짜: 2026-07-16 (근거: APP-39 완료일)
- 상태: 유효
- 영역: contract
- 관련 이슈: APP-39, APP-282

## 요약

실시간 전사는 STOMP/WebSocket으로 오가는데 OpenAPI가 이 구간을 표현하지 못해 계약이 코드에만 있었다. 루트 `asyncapi.yml`을 생성물이 아닌 **원본**으로 두고 presentation DTO 직렬화와 함께 검증한다. 생성기 성숙도 대비 이득이 없어 코드 생성에는 쓰지 않고 검증에만 쓴다.

## 맥락
실시간 전사는 REST가 아니라 STOMP/WebSocket으로 오간다. OpenAPI는 이 구간을 표현할 수 없어서 계약이 코드에만 있었다.

## 결정
WebSocket 계약은 루트 `asyncapi.yml`이 **원본**이고(생성물이 아니다), 실제 presentation DTO 직렬화와 함께 검증한다. web은 `pnpm asyncapi:validate`로 계약을 검사하되 코드 생성에는 쓰지 않는다. `lib/transcription/**`의 Zod 프로토콜·브라우저 클라이언트와 `lib/mocks/**`의 MSW WebSocket 시나리오가 계약을 손으로 구현한다.

## 대안
- WebSocket 메시지를 OpenAPI에 억지로 얹기: 표현이 안 된다.
- 계약 없이 코드만: server·web·목 셋이 조용히 갈라진다.
- AsyncAPI로 코드 생성까지: 생성기 성숙도 대비 이득이 없어 검증에만 쓴다.

## 감수한 것
- 코드 생성을 안 하므로 web의 Zod 프로토콜·브라우저 클라이언트와 MSW 시나리오를 손으로 계약에 맞춰야 한다. 계약과 구현이 갈라질 여지가 사람 손에 남는다.
- REST와 WebSocket의 계약 소유 방식이 다르다(하나는 생성물, 하나는 원본)라서 "무엇이 원본인가"를 구간별로 기억해야 한다.
- `asyncapi-web-server.yml`은 합본이 됐다. 전사 STOMP 구간은 heymoa-server가 원본이라 복사해 넣고, agent 채팅 SSE 구간은 docs가 원본이라 덮어쓰지 않는다.

## 이후
APP-282의 `/topic/notes/{noteId}` 개방도 AsyncAPI와 WebSocket DocsTest로 함께 나갔다.

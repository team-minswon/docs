- 날짜: 2026-07-27 (근거: APP-217 생성일 = 완료일. spec 파일명 `2026-07-27-app-217-...`과 일치)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-217

## 요약
분석 디스패치가 10시간 동안 100% 실패한 원인은 JDK `HttpClient`의 기본 HTTP/2였다. 평문 상대에 h2c 업그레이드를 시도하면서 첫 요청을 본문 없이 보내고, uvicorn은 업그레이드를 무시한 채 그 빈 요청을 처리했다. heymoa-ai 호출에만 전용 request factory를 두고 HTTP/1.1로 고정하고, ALPN으로 h2를 정상 협상하는 외부 HTTPS 상대까지 같이 내리지 않도록 전역 `spring.http.client`는 유지한다.

## 맥락
프로덕션에서 분석 디스패치가 10시간 동안 100% 실패했다(고유 잡 10건, 성공 0건).
`POST /internal/v1/analyses`가 전부 `400 INVALID_REQUEST: body: Field required`로 튕겼다.
원인은 `spring.http.client` auto-config가 고르는 `JdkClientHttpRequestFactory`이고,
JDK `HttpClient`의 기본 버전이 HTTP/2다. 평문 대상에는 h2c 업그레이드를 시도하면서
**첫 요청을 본문 없이** 보내는데, uvicorn(h11)은 HTTP/2를 지원하지 않아 업그레이드를 무시하고
그 본문 없는 요청을 그대로 처리한다. 같은 시각 uvicorn에 `Unsupported upgrade request` 경고가 남았다.

## 결정
heymoa-ai 호출 전용 request factory를 두고 `HttpClient.Version.HTTP_1_1`로 고정한다.
전역 `spring.http.client`는 그대로 유지한다 — HTTPS 상대(Linear·GitHub)는 ALPN으로 h2를
정상 협상하므로 같이 내릴 이유가 없다.
`AgentChatSseClient`가 무사했던 것은 설계가 아니라 부작용(read timeout 때문에 고른
`SimpleClientHttpRequestFactory`가 마침 HTTP/1.1 전용)이라는 사실을 코드 주석에 남긴다.

## 대안
- 전역 HTTP/1.1 다운그레이드 — 외부 HTTPS 상대의 h2를 이유 없이 잃는다.
- 계약 drift, `segments` 빈 배열, chunked 인코딩, `@RequestBody` 누락 — 프로덕션 curl 실측으로 전부 배제.

## 감수한 것
HTTP 클라이언트 설정이 전역 하나에서 "전역 + heymoa-ai 전용" 둘로 갈렸다. 상대별로 다른 factory를 쓰게 되어, 다음에 새 외부 상대가 붙을 때 어느 쪽을 써야 하는지 판단이 매번 생긴다. heymoa-ai 호출은 h2의 이점을 포기하고 HTTP/1.1에 묶였다. 그리고 `AgentChatSseClient`가 무사한 이유는 여전히 부작용이라 주석으로만 지켜진다.

## 이후
외부 HTTP 회귀 테스트를 `MockRestServiceServer`에서 `MockWebServer`(실제 소켓)로 바꿨다.
소켓이 없으면 프로토콜 협상 자체가 일어나지 않아 기존 목 테스트는 계약 필드를 전부 검증하며
**통과하고 있었다.** 이 사고는 heymoa-docs 블로그 「요청 본문이 통째로 사라졌다 — h2c 업그레이드와
목(mock)이 못 잡는 층」으로도 기록됐다.

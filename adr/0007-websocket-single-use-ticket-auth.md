- 날짜: 2026-07-11 (근거: 문서 파일명 날짜)
- 상태: 뒤집힘
- 영역: contract
- 관련 이슈: 「번호 이전 시기」

## 요약

전사 WebSocket 인증을 access token이 아니라 인증된 REST가 발급한 짧은 수명의 단일 사용 ticket 쿼리로
한다. 브라우저 native WebSocket은 커스텀 헤더를 붙일 수 없어 인증을 URL에 실어야 하는데, 장기
크리덴셜인 access token을 URL에 넣으면 로그와 리퍼러에 그대로 남는다.

## 맥락

브라우저 native WebSocket을 쓰기로 이미 정해져 있어서 커스텀 헤더를 붙일 수 없다. 인증을 실을 자리가
URL 하나뿐인데 URL은 로그·리퍼러에 남는 자리다. 다만 세션 생성이 어차피 인증된 REST를 거치므로, 그
응답에 무언가를 실어 보낼 수는 있었다.

## 결정

`WS /v1/transcription-sessions/{sessionId}/stream?ticket={singleUseTicket}` 형태로, 인증된 REST가 발급한
짧은 수명의 단일 사용 ticket을 query에 싣는다. **access token 자체는 URL에 넣지 않는다.** ticket은
user와 session에 귀속되고, 새로고침·짧은 단절 뒤에는 REST로 새 ticket을 받는다.

## 대안

- access token을 query에 싣는다 — 로그·리퍼러에 장기 크리덴셜이 남는다.

## 감수한 것

- 계약에 인증 전용 리소스가 하나 늘었다. `POST /v1/transcription-sessions/{sessionId}/connection-ticket`
  와 `ticketExpiresAt` 만료 규칙이 계약에 들어오고, 클라이언트는 WebSocket을 열 때마다 REST 왕복을 먼저
  해야 한다.
- ticket에 수명이 있으니 만료·재발급·재시도 횟수 제한이 복구 로직에 붙는다. 새로고침이나 짧은 단절마다
  이 경로를 다시 탄다.
- 서버가 발급한 ticket의 단일 사용 여부를 어딘가에 들고 있어야 한다.
- 짧을 뿐 여전히 크리덴셜이 URL에 남는다. 노출 창을 줄였을 뿐 없애지는 못했다.

## 이후

**2026-07-15 계약 개정이 이 결정을 뒤집었다.** ticket을 걷고 `access_token` HttpOnly 쿠키와 허용된
`Origin`으로 upgrade를 인증한다(「전사 WebSocket upgrade를 단일 사용 ticket이 아니라 `access_token`
쿠키와 허용 `Origin`으로 인증한다」). ticket 발급 엔드포인트
(`POST .../connection-ticket`)도 계약에서 사라졌다.

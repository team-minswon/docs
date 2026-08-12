# PRO-23 로그인 세션 끊김 해소

> **무엇을 바꾸는가**: 쓰는 도중에 로그인이 풀린다 → 토큰 회전 경쟁에서도 세션이 살아남는다

- 닿는 곳: server · web
- 계약 변경: 있음. `POST /v1/auth/refresh` 실패가 fallback 400이 아니라 `AppErrorType.INVALID_REFRESH_TOKEN`이라는 명시 코드로 나간다. 저장 쪽은 V20이 `sessions`에 `previous_token`·`previous_token_expires_at`을 더한다.
- 관련 ADR: deploy-order-over-shims · opaque-hashed-refresh-token · refresh-rotation-grace · contract-code-session-death · defer-server-session-cookie · speculative-requests-readonly

## 왜 지금

같은 클래스의 인증 사고가 세 번 났다. APP-286은 `<Link>` prefetch가 proxy를 통과해 회전을 경쟁시켰다.
APP-344는 무효 쿠키가 Domain 누락으로 안 지워져 24시간 재발급 요청의 74%(73/98)가 실패했다.
APP-347은 경쟁에서 진 요청이 막 발급된 쿠키까지 지워 로그인이 풀렸다.
refresh token TTL은 30일인데 access token은 30분이라, 브라우저를 완전히 닫았다 30분 뒤 돌아오면
복원된 탭이 일제히 재발급을 치고 하나만 이긴다. 갱신을 모는 주체가 둘인데 서로를 모른다.
`proxy.ts`는 단일 비행이 없고 `fetcher.ts`의 `refreshAuthOnce()`는 탭 하나 안에서만 묶는다.
`InvalidRefreshTokenException`은 `GlobalExceptionHandler`에 매핑이 없어 400으로 떨어진다.
web은 400·401을 전부 "토큰이 죽었다"로 읽는다. 만료 뒤에는 폴링 5곳이 오류를 모르고 계속 돌고
전역 재시도 정책이 없어(호출부 31곳 중 `retry` 지정 2곳) 토스트가 최대 29개 뜬다.

## 시나리오

탭 세 개를 열어 둔 채 브라우저를 완전히 닫고 30분이 지난 뒤 다시 열어도 세 탭 모두 로그인이 유지된다.
주소창 prerender나 `<Link>` prefetch가 문서를 미리 당겨도 토큰이 회전하지 않는다.
세션이 정말 만료되면 토스트가 한 개 뜨고 홈으로 이동하며 지하철에서 잠깐 끊긴 네트워크 오류로는 튕기지 않는다.

## 흐름

web은 두 경로에서 재발급을 친다. SSR의 `proxy.ts`와 브라우저의 `lib/api/fetcher.ts`다.
두 경로가 `lib/auth/refresh-failure.ts` 한 모듈로 실패를 판정하고 서버가 봉투에서
`INVALID_REFRESH_TOKEN`이라고 말할 때만 쿠키를 지운다. server는 `sessions`에 직전 토큰 해시를 남겨
유예 안의 재발급은 회전 없이 access token만 새로 준다. 투기적 요청은 proxy matcher의 `missing` 헤더
5종과 클라이언트의 `document.prerendering` 대기로 서버·클라이언트 두 곳에서 막는다.

## 하는 것

- 서버 회전에 60초 유예를 둔다. `sessions`에 `previous_token`·`previous_token_expires_at`을 더하고(V20), 유예 안 요청은 회전하지 않고 access token만 새로 준다. 유예 밖의 재사용만 침해로 본다 (APP-347).
- `AppErrorType`에 `INVALID_REFRESH_TOKEN`을 붙여 400을 fallback 매핑이 아니라 명시 계약으로 만든다 (APP-205·347).
- 실패 판정을 `lib/auth/refresh-failure.ts` 한 곳에 두고 봉투를 못 읽으면 `false`로 기운다. 네트워크 실패·5xx도 쿠키를 건드리지 않는다 (APP-347).
- 투기적 요청을 두 곳에서 막는다. proxy matcher `missing`에 헤더 5종(브라우저가 보내는 `sec-purpose` 포함), 그리고 `document.prerendering`이 끝날 때까지 대기 (APP-286·347).
- 쿠키 삭제를 실제 쿠키와 같은 `domain`·`path`로 하고 이름과 도메인, 삭제를 `lib/auth/cookies.ts` 한 곳으로 모은다 (APP-344·347).
- 세션 게이트(`lib/auth/session-gate.ts`)를 신설해 만료가 확인되면 폴링·재시도를 멈추고 로그아웃과 토스트 1개, 홈 이동을 한 번만 한다. 전역 retry 정책과 에러 타입 보존이 그 선행 조건이다 (APP-205·223).

## 안 하는 것

- 회전 자체를 없애지 않는다. 유예는 경쟁을 흡수하는 것이지 탈취 탐지를 포기하는 것이 아니다.
- 탭 간 갱신 조율(BroadcastChannel·Web Lock)을 하지 않는다. 서버가 멱등해지면 필요 없고, SSR 미들웨어는 애초에 그 채널에 끼지 못한다. `<Link prefetch={false}>`로 끄지도 않는다. 막아야 하는 것은 prefetch가 아니라 투기적 요청이 상태를 바꾸는 것이다.
- 회전 토큰을 브라우저 쿠키에서 빼는 3층(암호화 서버 세션 쿠키)은 마이그레이션 비용 때문에 미검토로 보류한다. 재검토 조건은 "네 번째 사고가 나면"이다.
- `returnTo` 복귀 경로와 로그인 전용 페이지를 만들지 않는다. 목적지는 `/`다. 갱신 백오프·다중 재시도도 안 한다. 1회로 충분하고 이미 그렇다.
- 유예·재사용 감지를 미리 넣자던 APP-212는 실측으로 반증돼 Canceled였고, 서버가 코드를 안 보낸다던 APP-371도 Canceled다.

## 다 됐다고 판단하는 기준

- 탭 세 개를 연 채 브라우저를 닫고 access token TTL 30분이 지난 뒤 다시 열어도 세 탭 모두 로그인이 유지된다.
- 같은 refresh token으로 동시에 두 번 재발급하면 둘 다 200이고 같은 토큰이다. 유예를 넘긴 재사용은 401 `INVALID_REFRESH_TOKEN`이다.
- `proxy.test.ts`에서 400이지만 코드가 `INVALID_REFRESH_TOKEN`이 아니면 쿠키를 지우지 않고 삭제 시 Set-Cookie에 `Domain`이 붙는다.
- `/v1/auth/refresh`의 실패 비율이 APP-344 시점의 74%(24시간 73/98)에서 내려간다.
- 만료 시 갱신 요청이 정확히 1회, 토스트가 정확히 1개이고 네트워크 오류(`status === null`)로는 세션 게이트가 열리지 않는다.
- 성공한 재발급이 로그에 남아 유예가 실제로 몇 번 쓰였는지 관측된다. 지금은 `log.debug`라 안 남는다 (APP-348).

## 이슈

- APP-205
- APP-223
- APP-286
- APP-344
- APP-347

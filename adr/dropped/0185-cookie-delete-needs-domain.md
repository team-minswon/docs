- 날짜: 2026-08-03 (근거: APP-344 완료일)
- 상태: 유효
- 영역: web
- 관련 이슈: APP-344

## 요약

인증 쿠키를 지울 때는 Domain을 반드시 명시하고, 심을 때는 서버의 `Set-Cookie`를 그대로
흘려보낸다. Domain 없는 삭제가 host-only 쿠키만 지우고 `.heymoa.app` 도메인 쿠키를 남겨서, 죽은 refresh
token이 브라우저에 영구히 박혀 재발급 요청의 74%가 실패하고 있었다.

## 맥락

프로덕션에서 `/v1/auth/refresh`가 24시간 동안 성공 25건 대 400 실패 73건이었다. `sessions` row는 삭제되지
않으므로 "세션을 찾을 수 없습니다"는 오직 그 토큰이 이미 rotate로 덮인 경우뿐이다. 원인은
`proxy.ts`의 `clearAuthCookies()`가 부르는 `cookies.delete(name)`인데, Domain 속성 없는 `Set-Cookie`를
낸다. RFC 6265에서 쿠키는 `(name, domain, path)`로 구분되므로 이 삭제는 `heymoa.app` host-only 쿠키만
지우고, 실제로 심긴 `Domain=.heymoa.app` 쿠키는 그대로 남는다. 그러면 이후 모든 내비게이션이 재발급을
다시 시도한다.

경합이 아니라는 증거도 있었다. 20분 창의 refresh 트레이스 6건이 전부 400에 성공 0건이었다. rotation
경합이면 성공 1 + 실패 N이어야 한다.

## 결정

- **삭제**: `AUTH_COOKIE_DOMAIN = ".heymoa.app"`을 명시해 지운다. 이 상수의 원본은 heymoa-server의
  `application-prod.yml`(`auth.*.cookie.domain`)이고, 거기가 바뀌면 여기도 고쳐야 한다는 사실을 주석에 남긴다.
- **생성**: web이 쿠키를 다시 조립하지 않는다. 갱신 응답의 `Set-Cookie` 줄을 그대로
  `response.headers.append`한다. Domain, Secure, SameSite, Max-Age의 원본은 서버 하나다.
- Domain 속성이 붙은 `Set-Cookie`가 나가는지를 `proxy.test.ts`가 검증한다.

## 대안

- **web이 쿠키를 재조립해서 심기** — 속성이 두 벌이 되어 서버가 바꿀 때마다 갈라진다.
- **삭제를 서버 엔드포인트로만 하기** — 서버 응답 없이 web이 혼자 지워야 하는 경로(SSR proxy)가 실제로 있다.
- **proxy와 fetcher의 재발급 중복 호출 억제를 같이 하기** — 이번에 안 했다. 74%를 만드는 것은 최초 경합이
  아니라 삭제 실패이고, 이것을 고치면 반복이 멈춰 남은 실패율로 경합의 실체를 볼 수 있다.

## 감수한 것

- `AUTH_COOKIE_DOMAIN`이 서버 설정의 사본이다. 원본은 heymoa-server `application-prod.yml`인데, 서버가
  도메인을 바꾸면 web은 조용히 어긋난다. 방어가 주석 한 줄뿐이고, 어긋난 결과는 다시 "쿠키가 안 지워진다"다.
  삭제 경로만은 "서버 하나가 원본"이라는 이 카드의 원칙을 못 지켰다.
- 로컬은 서버가 쿠키를 host-only로 심어 이 Domain이 안 맞는다. 로컬 기본값이 MSW라 proxy가 곧바로
  반환해 이 경로를 안 지날 뿐이다. 환경별 분기는 실제로 밟을 때 넣기로 하고 지금은 두지 않았다. MSW를
  끄고 로컬에서 실서버를 붙이는 순간 드러난다.
- 중복 재발급 호출이 그대로 남았다. 400 실패 73건의 user_agent 분해가 `node` 38 / Chrome 24 /
  HeadlessChrome 10으로, proxy와 fetcher 두 경로가 각각 한 번씩 부르고 있다.
- 최초로 토큰이 무효해지는 순간을 확정하지 못한 채 고쳤다. 성공 재발급이 DEBUG라 로그에 안 남기
  때문이다. 반복은 멈추지만 원인은 다음 측정으로 넘겼다.

## 이후

같은 이슈에서 refresh 500 10건은 별건으로 갈랐다. 전부 정확히 30,005ms이고
`FATAL: password authentication failed for user "heymoa_admin"`, `HikariPool-1 - Pool is empty`가 같이
찍혔다. DB 자격증명으로 커넥션 풀이 비었던 사고라 재발급 로직과 무관하고, 전 엔드포인트가 같이
영향받았을 것이라 따로 봐야 한다.

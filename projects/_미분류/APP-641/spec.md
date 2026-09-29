# 인증 쿠키 삭제 Domain 을 환경변수로 가른다

> web 이 리프레시 토큰이 죽었을 때 혼자 쿠키를 지우는 경로가 `Domain=.heymoa.app` 을 박아 두어, heymoa.app 밖(랩 `env-00N.realillust.com`)에서는 만료된 쿠키가 안 지워졌다.

- 이슈: [APP-641](https://linear.app/minswon/issue/APP-641)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 원인: `lib/auth/cookies.ts` 의 `AUTH_COOKIE_DOMAIN = ".heymoa.app"` 을 `proxy.ts` 의 `response.cookies.delete` 가 썼다. 서버가 심는 쪽은 랩에서 host-only(`LAB_COOKIE_DOMAIN=`)인데 지우는 쪽만 `.heymoa.app` 을 봐 브라우저가 삭제를 무시했다.
- 고친 방식: `process.env.AUTH_COOKIE_DOMAIN ?? ".heymoa.app"`, `proxy.ts` 는 빈 값이면 `domain` 을 안 넘긴다. `??` 여야 한다 — `||` 면 빈 문자열이 다시 `.heymoa.app` 으로 튄다. 빈 값이 곧 host-only 다. 기본값이 남아 운영 동작은 그대로다.
- 이슈 본문의 「proxy 라 빌드 시점에 인라인된다」는 틀렸다. 센티널 값을 넣고 빌드해 산출물을 뒤졌더니 `process.env.AUTH_COOKIE_DOMAIN` 조회로 그대로 남았다 — 실행 시점에 읽는다. 그래서 `NEXT_PUBLIC_` 접두사를 일부러 안 붙였다. 붙이면 빌드 시점 고정이 되어 값을 바꿀 때마다 다시 구워야 한다.
- `.env.example` 을 web 이 읽는 키의 정본으로 다시 썼다. 랩 compose 에 web 이 안 읽는 키 다섯(`NEXT_PUBLIC_API_SAME_ORIGIN`·`API_ORIGIN`·쿠키 이름 둘·쿠키 도메인)을 넣었다 지운 기록이 있었다 — Next 는 `process.env.KEY` 가 소스에 리터럴로 있어야 읽으므로 없는 이름을 주면 아무 일도 안 일어난다. 빠져 있던 `NEXT_PUBLIC_API_MOCKING` 도 채웠다.
- 검증: `proxy.test.ts` 에 빈 도메인 케이스 1건, 고치기 전 코드로 빨강을 봤다. 기존 「deletes auth cookies with the domain the server set them on」이 환경변수 없이 통과하는 것이 운영 무변경의 증거다. vitest 1,638·e2e 69·lint·typecheck·build 통과. heymoa-web `57967b8`(dev squash).
- 남은 것: 랩 compose 의 web 서비스에 `AUTH_COOKIE_DOMAIN=`(빈 값)을 주는 것과 실제로 리프레시 토큰을 죽여 쿠키가 사라지는지 보는 것은 이슈 종료 때 안 했다.
- 범위 밖으로 둔 것: 랩이 쿠키 **이름**도 `access_token_env-001` 처럼 가르는데 web 의 `AUTH_COOKIE_NAMES` 는 리터럴이라 못 알아봐 `proxy.ts` 의 SSR 직전 갱신이 안 돈다(클라이언트 401→재발급은 정상). 이름을 가르는 이유가 `localhost:PORT` 모드뿐이라 web 이 아니라 랩 쪽이 서브도메인 모드에서 이름을 안 가르는 것으로 고치기로 했다.

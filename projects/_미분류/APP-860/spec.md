# 토큰 갱신 호출에 요청 시한

> web 의 토큰 갱신 호출(`POST /v1/auth/refresh`)에 15초 시한을 걸어, 갱신 응답이 안 오면 모든 401 경로가 같이 멈추는 일을 막는다.

- 갱신: 2026-10-08
- 이슈: [APP-860](https://linear.app/minswon/issue/APP-860)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: 통합 `시간-제약/감사-2026-10-03.md` 의 web 시한 없음 항목

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 이슈에는 PR·병합 기록이 없다.

- 문제: `refreshAuthOnce`(`lib/api/fetcher.ts`)는 모든 401 재시도와 채팅 SSE 연결 전 갱신이 같은 `refreshPromise` 를 공유하고 `.finally` 에서만 풀린다. 갱신 `fetch` 가 안 끝나면 이후 모든 401 경로가 같이 멈추는데, 에러가 나지 않아 react-query 재시도도 에러 UI 도 없다. 채팅 SSE 의 40초 유휴 타이머도 abort 신호가 갱신 대기에 전달되지 않아 이 대기를 풀지 못한다. `proxy.ts` 의 SSR 선행 갱신도 시한이 없어 응답이 안 오면 문서 요청이 묶인다. 근거는 코드 읽기이고 실제로 난 적이 있다는 근거와 운영의 갱신 응답 지연 분포는 없다(priority Medium).
- server 는 갱신을 외부 호출 없는 트랜잭션 하나로 처리하고 최대 지연은 Hikari 풀 대기 5초(`connection-timeout: 5000`)라, 정상일 때 15초 시한이 발동할 일은 없다고 본다.
- 하기로 한 것: 갱신 `fetch` 직전(안쪽, `whenActivated()` 의 prerender 대기가 시한에 먹히지 않게)에 `AbortSignal.timeout` 15초를 만든다. `TimeoutError`·`AbortError` 는 기존 `.catch` 로 `AuthRefreshError(false)`(일시 실패)로 접히고 `.finally` 가 `refreshPromise` 를 풀어 다음 호출이 새 갱신을 시작한다. `proxy.ts` 선행 갱신에도 같은 시한을 걸고, 실패는 기존 `catch` 가 쿠키를 건드리지 않고 `NextResponse.next()` 로 넘기는 경로를 쓴다. 서버 파일이 클라이언트 모듈을 import 하지 않는다.
- 하지 않기로 한 것: 일반 `apiFetch` 기본 시한, SSE 연결(`sse.ts`)의 갱신 대기 signal 연동, `lib/auth/server.ts` 의 `/users/me` 시한(값과 파급이 달라 별도 판단), `AuthRefreshError` 영어 문구 정리, server 변경.
- 시험 기준: `lib/api/fetcher.test.ts` 에서 시한/abort reject 시 `expired: false`·세션 게이트 닫힘(두 에러 모두), 동시 두 호출은 `fetch` 한 번이고 시한 뒤 둘 다 reject 되며 세 번째가 새 `fetch` 를 만든다, prerender 문서에서 `prerenderingchange` 뒤에 시한이 시작된다, 비-ok 본문을 읽다 abort 돼도 `expired` 는 `false`. `proxy.test.ts` 에서 갱신 `fetch` 가 `AbortError` 면 쿠키를 건드리지 않고 `next()` 를 돌려준다. 이슈 안에서 구현·검증 결과는 기록되지 않았다.
- 위험: 시한 뒤 일시 실패한 쿼리는 최대 2번 더 재시도되어 서버가 느릴 때 부하가 쌓일 수 있다. 영어 토스트 「Authentication refresh failed.」 빈도가 늘 수 있고, `initialUser` 가 `null` 이면 시한 뒤 UI 가 잠깐 비로그인으로 보일 수 있다(게이트·로그아웃 요청은 안 나간다). 시한이 너무 짧으면 서버가 새 access 쿠키를 만든 뒤 응답이 버려질 수 있으나 refresh 토큰이 고정이라(APP-624, 운영 배포 여부는 server dev 코드로만 확인) 재시도는 안전하다. `AbortSignal.timeout` 은 Safari 16 미만에 없다(지원 하한 미확인). vitest 가짜 타이머와의 상호작용이 불확실해 결정적 시험이 필요하면 `AbortController` + `setTimeout`(`finally` 해제)을 쓴다.

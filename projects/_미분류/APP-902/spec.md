# 첫 방문 로그인 탐침의 불필요한 갱신 제거

> 브라우저는 서버가 갱신 후보라고 답했을 때만 갱신하고 일시 장애에 기존 사용자를 잃지 않는다.

- 이슈: [APP-902](https://linear.app/minswon/issue/APP-902)
- 프로젝트: 없음. 관련 APP-893·PRO-55
- 영향받는 서비스: heymoa-web
- 계약 변경: APP-901 owner가 생성한 서버 세션 읽기 계약 소비
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`, APP-901 spec
- 읽은 문서: 설계 당시 docs origin/main @ da1e401, 생성 계약 반영 후 origin/main @ 232f8f0
- 생성 계약: APP-901 checkpoint 31e2fb9의 owner OpenAPI → `scripts/sync-openapi.mjs` public mirror → Orval

## 문제

getMe는 `/me` 401에 항상 refresh를 호출한다. AuthProvider는 SSR initialUser가 없으면 이 탐침을 시작한다. refreshUser는 모든 예외에 setUser(null)을 실행하므로 네트워크 실패도 현재 사용자를 비운다. 로그인 callback은 사용자 존재를 확인하지 않고 제품 API를 이어 호출한다.

## 설계

getMe를 세션 읽기 응답을 소비하는 AuthUser 또는 null 함수로 바꾼다. 상태와 사용자 구조는 서버 생성 타입을 사용하고 런타임에서도 상태-사용자 불변조건을 검증한다. authenticated는 사용자, anonymous는 null이다. refresh_required에서만 기존 refreshAuthOnce를 재사용하고 성공 뒤 한 번 재조회한다. 재조회가 계속 candidate면 루프 없이 실패한다. invalid refresh처럼 기존 dead-token 분류가 확정한 경우는 null이며 network·5xx·잘못된 봉투는 예외로 남긴다.

AuthProvider의 query 및 refreshUser는 확정된 null만 캐시에 반영한다. 오류 때 이전 user cache를 지우지 않으며 최초 미확인 사용자도 로그인이 성공한 것으로 표시하지 않는다. callback은 null을 로그인 실패로 처리하고 workspace 조회나 returnTo 이동을 하지 않는다. 데스크톱 refreshUser 소비자의 성공 판정도 사용자 존재를 확인한다.

SSR initialUser 부재는 브라우저 탐침을 금지하는 권위가 아니다. SSR은 전달받은 쿠키로 읽기만 수행하고 refresh_required를 클라이언트가 복구한다. API 도메인의 HttpOnly 쿠키는 [MDN 쿠키 문서](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)처럼 credentials 요청에는 전송되므로 기존 include와 CORS를 유지한다. login marker cookie를 추가하지 않는다.

## 검토한 다른 안

- 첫 방문 탐침 자체를 생략: SSR이 못 보는 API 도메인 쿠키와 preview 세션 복구를 막는다.
- localStorage·JS cookie로 로그인 표시: 서버 세션의 권한과 별개이며 logout·다중 탭에서 낡는다.
- 기존 401 모든 갱신 유지: 익명 요청을 줄이지 못한다.
- 모든 refresh 실패를 null 처리: 일시 네트워크 실패를 로그아웃으로 바꾼다.

## 범위 밖

제품 API·SSE의 보호 401 갱신, session gate, MCP, OAuth·쿠키 설정은 유지한다. 서버 구현·OpenAPI 미러는 APP-901 owner가 맡는다. 배포는 부모 작업자가 조율한다.

## 실패와 되돌리기

APP-901 계약을 먼저 생성·반영하고 web 생성 모델을 갱신한다. 서버가 제공되지 않은 환경의 404를 익명으로 삼키거나 옛 401 탐침으로 fallback하지 않는다. 서버를 먼저 배포하고 web을 배포한다. 되돌림은 web 소비자 커밋부터 수행한다. unit 테스트의 상태 전이와 callback/provider 실패, 실제 브라우저의 익명 요청에서 refresh 미호출을 확인한다. query mocking은 서버 응답 상태를 일관되게 제공한다. 고정 authenticated MSW 사용자와 별개로 `playwright.auth.config.ts`의 mock-disabled Next 서버를 실행하여 SSR initialUser 없이 브라우저 탐침하는 경로를 검증한다. API fixture는 합성 응답이며 실제 Google·운영 native 로그인 증거와 구분한다.

## 열린 질문

운영 실패 감소 폭은 배포 후 확인한다. 현재 Grafana 요청 모두를 첫 방문 원인으로 분류하지 않는다.

## 성공 기준

- 쿠키 없는 첫 방문은 refresh 요청 없이 anonymous다.
- 만료 access·유효 refresh는 복구하고 invalid refresh는 한 번만 시도한다.
- network·5xx·잘못된 응답은 이전 사용자 캐시를 보존한다.
- SSR initialUser가 없어도 브라우저 쿠키 세션을 복구한다.
- callback과 desktop 소비자는 익명을 로그인 성공으로 처리하지 않는다.
- 생성 타입·단위·lint·typecheck·build·브라우저 회귀를 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-web 은 원격 PR 없이 로컬 squash 로 통합했다. 구현 커밋 `455ba312`, 웹 PRO 통합 squash `69931a4`, dev·main 에 같은 SHA `232ec5c` 를 fast-forward 로 올렸다(이력만 연결해 최종 tree `9164980c` 는 검증한 후보와 같다). plan 은 web 저장소 `docs/issues/APP-902-anonymous-session-probe/plan.md`.
- 배포 순서: 서버(APP-901)를 먼저 배포하고 web 을 올렸다. 서버 Deploy #75(actions run 37290569536)가 SUCCESS, ECS revision 77 COMPLETED 였고, 운영 세션 읽기가 익명에 200·`no-store`·Set-Cookie 없음, 보호 `/me` 는 401 인 것을 확인한 뒤 web 을 올렸다. 이어 Vercel Git Production(`5sfFPBEYm`)·Preview(`FZoBppeF`) 자동 배포가 시작됐다. 운영 API URL `https://api.heymoa.app`, mock `disabled` 를 실제 설정으로 확인했다.
- 검증: 155개 파일 2,071개 단위 시험, lint·typecheck·production build, 기존 E2E 84개와 별도 mock-disabled 인증 hydration 3개, 독립 Codex 리뷰(새로 명확한 결함 없음)를 통과했다. 쿠키 없는 첫 방문의 refresh 0회, `refresh_required` 의 1회 복구, invalid refresh 1회 뒤 익명, 네트워크 실패 때 사용자 캐시 유지를 이 시험들이 확인했다. provider 의 직접 `refreshUser` 오류와 Query 캐시 재조회 실패 모두 기존 사용자·제품 캐시를 보존하는 회귀 시험도 통과했다.
- 한계: 인증 시험의 API fixture 는 합성 응답이라 운영 Google·native 로그인 성공의 증거가 아니다. 기존 SSR mocking 은 항상 초기 사용자를 줘서 익명 hydration 을 가리므로, 제품에 시험 어댑터를 넣지 않고 별도 mock-disabled Next 서버·Playwright 설정(`playwright.auth.config.ts`)으로 검증했다.
- 미확인: 이슈에는 운영 첫 방문 refresh 0회의 직접 관측이 없다(Done 은 위 시험에 근거한다). Vercel 배포는 시작까지만 기록됐다. 실제 Google 사용자와 OS별 데스크톱 종합 로그인 검증은 APP-893·APP-896 에서 관리한다. 이슈는 그 후속 QA 때문에 In Progress 로 남아 있다가 2026-10-05 에 Done 으로 정정했다.
- 관련: APP-860(토큰 갱신 호출에 요청 시한), APP-888(외부 에이전트 연결 동의 화면).

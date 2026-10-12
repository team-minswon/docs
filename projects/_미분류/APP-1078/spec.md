# 데스크톱 앱에서 브라우저 로그인을 취소한 뒤 다시 로그인하지 못하는 문제

> 데스크톱 앱에서 Google 로그인을 시작했다가 브라우저에서 그만두면, 앱 main 프로세스가 그 로그인을 5분 동안 붙잡고 있어 로그인 창을 닫고 다시 눌러도 「로그인하지 못했습니다」만 뜬다. 웹의 로그인 버튼이 로그인 창이 닫힐 때 앱에 취소를 알리지 않은 것이 원인이다. 버튼이 사라질 때 이미 있던 취소 통로 `cancelAuth()` 를 부르게 고친다.

- 이슈: [APP-1078](https://linear.app/minswon/issue/APP-1078)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-web(웹 `components/auth/`, 데스크톱 앱 `apps/desktop` 은 테스트만)
- 계약 변경: 없음 — 서버 `/v1/auth/desktop/*` 와 데스크톱 bridge 타입(`@heymoa/desktop-contracts`)은 그대로다
- 관련: APP-893(데스크톱 로그인 웹), APP-891(서버)
- 구현: heymoa-web 워크트리 `.worktrees/app-1078` — dev 머지 전

## 문제

재현 순서는 이렇다.

1. 데스크톱 앱(Mac)에서 「Google 로그인」을 누르면 크롬에 Google 계정 선택 화면이 열린다.
2. 원하는 계정이 아니어서 크롬 탭을 닫거나, 「HeyMoa을(를) 여시겠습니까?」 대화상자에서 「취소」를 누른다.
3. 앱의 로그인 버튼이 계속 돈다.
4. 로그인 창을 X 로 닫고 다시 「Google 로그인」을 누르면 「로그인하지 못했습니다. 다시 시도해 주세요.」 토스트가 뜨고 브라우저가 열리지 않는다.
5. 앱을 껐다 켜면 된다. 첫 시도 뒤 5분이 지나도 풀린다.

원인은 두 자리가 맞물린 것이다.

- 앱 main 프로세스의 `DesktopAuthBroker`(`apps/desktop/src/auth.ts`)는 진행 중인 로그인을 한 번에 하나만 든다. 브라우저에서 그만두면 앱으로 돌아오는 콜백이 없으므로 그 건은 `AUTH_TIMEOUT_MS`(5분)까지 남는다. 그동안 새 `begin()` 은 `{ status: "error", reason: "busy" }` 를 돌려준다.
- 웹 `GoogleLoginButton`(`components/auth/google-login-button.tsx`)은 `beginLogin()` 결과만 기다리고, 로그인 창(`AuthModal`)이 닫혀 버튼이 언마운트돼도 아무것도 하지 않았다. preload 의 `cancelAuth` 와 IPC `heymoa:auth-cancel` 은 있었지만 렌더러에서 부르는 곳이 없었다. `busy` 는 버튼에서 일반 실패 토스트로 보였다.

앱 재시작으로 풀리는 이유는 broker 가 메모리에만 있기 때문이다. 창이 닫히거나 문서가 바뀌는 경우(`closed`·`onDocumentReplacement`)에는 main 이 이미 `cancel()` 을 부르지만, 모달을 닫는 것은 SPA 안의 일이라 그 경로에 걸리지 않는다.

## 고친 방식

- `GoogleLoginButton` 에 `pending` 이 참인 동안만 걸리는 effect 를 두고, 그 cleanup 에서 `desktopAuthBridge()?.cancelAuth?.()` 를 부른다. 모달을 닫으면 버튼이 언마운트되면서 앱의 로그인 자리가 풀리고, 다음 클릭은 새 로그인을 연다.
- `components/ui/dialog.tsx` 의 Portal 은 `keepMounted` 가 없어 닫히면 내용을 언마운트한다. 그래서 닫기와 언마운트가 같은 순간이다.
- 로그인이 끝난 뒤(`pending` 참→거짓)에도 cleanup 이 한 번 불리지만 broker 가 비어 있으면 `cancel()` 은 아무것도 하지 않는다.
- 웹만 바꾼다. 데스크톱 앱은 화면을 heymoa.app 에서 불러오므로 웹 배포만으로 설치된 앱에 적용된다. `cancelAuth` 는 `beginLogin` 과 같은 커밋(`a5f355e`, PRO-55)에 들어갔으므로 데스크톱 로그인이 되는 앱은 모두 갖고 있다. 없는 옛 앱에서는 optional chaining 으로 아무 일도 하지 않는다. 앱 재설치는 필요 없다.

## 검토한 다른 안

- broker 의 `begin()` 이 진행 중인 건을 취소하고 새로 시작하는 안: 로그인과 연동 흐름을 한 번에 고치지만 앱 새 버전 배포와 재설치가 필요하다. 웹 수정만으로 이 이슈의 재현이 풀리므로 하지 않았다.

## 안 한 것

- 모달을 연 채 기다리는 동안 버튼이 계속 도는 것: 그만두는 방법은 X 로 닫는 것이다. 브라우저 탭이 닫힌 것은 웹 페이지 밖의 일이라 앱이 알 수 없다.
- 설정 화면의 Linear·GitHub 연동(`workspace-integrations-settings.tsx` 의 `beginConnection`): 같은 broker 라 브라우저에서 그만두면 연결 버튼이 최대 5분 돈다. 이 이슈 범위 밖이다.
- 서버 계약: 앱에서 버린 state 는 서버에서 쓰이지 않고 만료된다.

## 성공 기준

- 재현 2단계 뒤 X 로 닫고 다시 「Google 로그인」을 누르면 브라우저 로그인이 새로 열리고, 끝까지 진행하면 앱 재시작 없이 로그인된다.
- 첫 시도의 늦은 콜백이 도착해도 새 시도의 결과를 덮어쓰지 않는다.

## 구현 기록

- 바뀐 파일: `components/auth/google-login-button.tsx`(effect 7줄), `components/auth/google-login-button.test.tsx`, `apps/desktop/test/auth.test.cjs`.
- 시험: 버튼 — 대기 중 언마운트하면 `cancelAuth` 를 한 번 부르고, 대기가 없으면 부르지 않는다(고치기 전 코드에서 첫 시험이 실패하는 것을 먼저 확인). broker — 대기 중 `cancel()` 뒤 다시 `begin()` 하면 브라우저가 다시 열리고, 옛 state 콜백은 `false`, 새 state 콜백은 `success` 다.
- 로컬 검증(2026-10-12): `pnpm test:run` 2,288개 통과, `pnpm verify`(lint·typecheck·build) 통과, `apps/desktop` `pnpm test` 118개 통과.
- 남은 것: 실제 데스크톱 앱에서 재현 순서를 눌러 보는 확인, codex 리뷰, dev 머지.

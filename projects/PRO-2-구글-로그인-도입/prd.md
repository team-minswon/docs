# PRO-2 구글 로그인 도입

> **무엇을 바꾸는가**: 로그인 수단이 없다 → Google 계정으로 로그인하고 원래 보던 화면으로 돌아온다

- 닿는 곳: server · web
- 계약 변경: 있음 (Google OAuth 인증 요청·콜백, 토큰 재발급, 로그아웃 경로 추가. 실패 리다이렉트 대상이 `/oauth2/failure`에서 `/auth/callback?error=access_denied`로 바뀐다)
- 관련 ADR: 없음

## 왜 지금

로그인 수단이 없어 사용자를 식별할 자리도, 보호 API의 인증 경계도 없다.
로그인이 붙은 뒤에도 복귀 경로가 두 군데서 끊겨 있다. server는 `?returnTo=`로 리다이렉트하는데 web은 `query.return_to`를 읽어 로그인 후 무조건 기본 워크스페이스로 떨어진다. 초대 링크를 받은 사람이 초대 페이지로 돌아가지 못한다.
`auth.google.failure-redirect-uri`가 가리키는 `/oauth2/failure` 라우트가 heymoa-web에 없어 Google 동의를 취소하면 404 페이지를 본다.

## 시나리오

사용자가 Google 계정으로 로그인하면 최초 로그인 시 계정이 만들어지고 access·refresh 쿠키를 받는다.
access token이 만료되면 재발급으로 이어 쓰고 이때 refresh token이 회전한다. 로그아웃하면 refresh token이 폐기되고 인증 쿠키가 지워진다.
초대 링크로 들어와 로그인한 사용자는 원래 보던 초대 페이지로 돌아온다.
Google 동의를 취소하면 404 대신 이미 있던 로그인 거부 화면을 본다.

## 하는 것

- Google OAuth 인증 요청과 콜백 처리, 최초 로그인 시 User 생성
- access token(JWT 30분)과 refresh token(opaque 30일) 발급, refresh token 원문 대신 해시 저장
- 토큰 재발급과 refresh token 회전, 로그아웃 시 폐기와 인증 쿠키 삭제, HttpOnly·Secure 쿠키
- Spring Security 관련 테스트 코드 (APP-32)
- 복귀 경로 복구 — web의 쿼리 이름을 `returnTo`로 맞추고 이름이 또 갈리면 실패하는 테스트를 둔다. server의 실패 리다이렉트는 이미 있는 화면으로 돌린다 (APP-400)

## 안 하는 것

- 유예 밖 refresh token 재사용을 탐지했을 때 세션을 폐기하는 것 — 같은 조사에서 나왔지만 별도 이슈로 뺐다 (APP-400)
- `LogoutService`가 `previousToken`을 보지 않아 회전 직후 로그아웃이 세션 행을 못 지우는 문제 (APP-400)
- 세션 목록과 원격 로그아웃 표면 — `ip`·`user_agent`는 이미 저장 중이다 (APP-400)

## 다 됐다고 판단하는 기준

- Google 로그인이 동작하고 최초 로그인 시 사용자가 생성되며 access·refresh 쿠키가 발급된다.
- 만료된 access token을 재발급할 수 있고 그때 refresh token이 회전하며, 로그아웃 시 폐기된다.
- 인증되지 않은 사용자는 보호 API에 접근할 수 없다.
- 초대 링크에서 로그인한 사용자가 초대 페이지로 돌아오고, 동의 취소가 404로 끝나지 않는다.

## 이슈

- APP-32
- APP-400

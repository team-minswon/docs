# 데스크톱 브라우저 인증 교환

> 시스템 브라우저에서 인증한 사용자가 Electron의 독립 HTTP 세션으로 로그인하고, 같은 계정의 워크스페이스에 도구를 연결한다.

- 이슈: [APP-891](https://linear.app/minswon/issue/APP-891)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: 서버 Desktop 로그인과 integration 시작 ticket REST 경로 신설
- 근거 계약·ADR: `contracts/README.md` · `contracts/server-web.md` · 프로젝트 `docs/contract.md` · `docs/security.md`
- 읽은 문서: docs `origin/main @ ef538da`

## 문제

현재 Google OAuth 성공은 호출한 브라우저에 세션 쿠키를 설정한다. 외부 브라우저와 Electron은 쿠키를 공유하지 않는다. 기존 returnTo는 웹 상대경로만 허용한다. 연결 OAuth는 인증된 사용자와 ADMIN 권한을 확인하지만 Electron에서 발급한 쿠키를 외부 브라우저로 옮길 수 없다.

## 설계

Desktop 로그인 시작은 랜덤 state와 PKCE challenge를 받아 만료되는 DB flow를 생성한다. 외부 브라우저는 일회용 시작 ticket으로 Google OAuth를 시작한다. OAuth callback은 flow에 인증된 userId를 연결하고 일회용 exchange code를 소유 도메인 역순 private-use scheme인 `app.heymoa:/auth/callback`으로 전달한다. 연결 결과는 `app.heymoa:/integrations/callback`을 사용한다. Google에 등록하는 redirect는 기존 HTTPS 서버 callback을 유지한다. scheme 명명은 [RFC 8252 §7.1](https://www.rfc-editor.org/rfc/rfc8252#section-7.1)의 소유 도메인 역순 기준과 naming authority 없이 single slash를 사용하는 규칙을 따른다. 앱은 state와 verifier를 HTTP로 교환하며, 서버는 DB 행을 잠그고 state·challenge·만료를 검증한 뒤 한 번만 소비한다. 성공 응답은 기존 HttpOnly 쿠키 writer를 사용한다. code와 ticket은 원문을 DB에 저장하지 않는다. TTL은 DesktopAuthProperties가 정하고, PKCE 검증은 DesktopAuthHandler가 소유한다.

연결 ticket은 인증된 앱 사용자의 workspace·provider·state에 결합한다. 외부 브라우저에서 Google 인증을 다시 수행해 원래 사용자와 같은지를 검증하므로 브라우저의 기존 HeyMoa 쿠키에 의존하지 않는다. 일치한 경우 기존 연결 OAuth 시작을 사용하되 provider nonce 쿠키는 웹과 Desktop 채널로 분리한다. `DesktopBrowserAuthHandler.PROVIDER_NONCE_COOKIE_PREFIX`가 Desktop 쿠키 이름을 정한다. callback은 서명을 검증한 state의 Desktop namespace로 채널을 선택한 뒤 그 채널의 nonce만 검증·삭제한다. nonce가 없거나 다르면 다른 채널 쿠키로 대체하지 않고, Desktop DB flow를 소비하거나 일반 웹 연결을 완료하지 않는다. 같은 provider의 웹·Desktop 연동도 시작 및 callback 순서와 무관하게 각자 완료된다. 같은 채널에서 같은 provider를 반복 시작할 때는 기존대로 최신 nonce 하나가 유효하다. provider callback은 기존 token 교환·ADMIN 재검증·workspace lock을 유지하고 결과만 고정된 앱 callback으로 돌려준다. 서로 다른 사용자, ticket 재사용, 만료는 연결을 만들지 않는다.

OAuth request의 직렬화 attributes에 Desktop ticket을 저장하고 Google state가 일치할 때만 context를 읽는다. Spring이 요청 쿠키를 제거한 뒤에도 같은 요청 attribute로 context를 보존한다. 별도의 전역 Desktop ticket 쿠키는 사용하지 않는다. 웹과 Desktop OAuth authorization request는 각각 기존 `oauth2_auth_request`와 신규 `oauth2_desktop_auth_request` HttpOnly 쿠키에 저장해 서로 덮어쓰지 않는다. callback state와 일치하는 요청만 선택·제거하며, 위조·이전 state는 활성 요청을 지우지 않는다. 웹 returnTo 쿠키는 웹 OAuth 시작·완료에서만 다룬다. 따라서 웹과 Desktop 인증이 겹쳐도 각 callback이 독립적으로 완료된다. 웹↔웹 또는 Desktop↔Desktop의 같은 채널 안에서는 기존대로 최신 요청 하나가 유효하다. provider signed nonce에 Desktop namespace를 넣어 DB flow가 만료·소비·cleanup으로 사라져도 일반 웹 연결로 넘어가지 않는다. DB cleanup은 만료 인덱스를 사용하며 한 번에 500행을 처리한다. OAuth success handler가 기존 웹 flow와 Desktop flow를 구분한다. Desktop 인증은 session 발급 Handler를 공유하고 기존 웹 로그인·refresh 정책을 유지한다. 임의 redirect 입력은 받지 않는다. 사용자 입력 오류는 BaseException으로 매핑하고 code·verifier·ticket·token은 로그에 남기지 않는다. 서버 배포 뒤 앱이 경로를 사용한다.

공개 provider callback은 브라우저의 access 쿠키를 인증 근거로 삼지 않는다. CookieBearerTokenResolver는 실제로 지원하는 provider의 정확한 GET callback만 우회하며, controller가 서명 state·채널 nonce·code와 ADMIN 권한을 계속 검증한다. 다른 메서드·알 수 없는 provider·제품 보호 API·MCP Bearer 경계는 늘리지 않는다. 깨지거나 서명이 유효하지 않은 웹 access 쿠키가 남았을 때도 별도로 인증한 Desktop 연동이 JWT 필터의 선행 401로 막히지 않는다. 정상 브라우저가 만료 쿠키를 지우는 경우까지 같은 원인으로 단정하지 않는다.

Desktop provider flow를 조회·소비하는 단계에서 예상하지 못한 DB·인프라 실패는 고정 operation, 알려진 provider와 예외 클래스만 WARN으로 기록한다. 예상된 state·nonce·flow 거절은 WARN을 늘리지 않는다. 실패 응답은 계속 연결을 저장하지 않으며 원문 state·code·nonce·provider error·예외 메시지와 stack을 로그에 남기지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 내장 Google 로그인 또는 UA 변경 | 공급자 정책에 기대고 인증 경계를 흐린다 |
| 브라우저 쿠키 복사 또는 URL JWT 전달 | 장기 인증 정보를 노출하고 서로 다른 HTTP 세션을 결합한다 |
| 메모리 ticket 저장 | 서버 재시작과 다중 인스턴스에서 일회성 보장이 없다 |
| 기존 서명 state만 재사용 | 기존 구현은 TTL·nonce만 검증해 서버 원자적 소비가 없다 |
| provider callback에서 access 쿠키까지 검증 | 외부 브라우저 쿠키가 독립적인 Desktop 인증 결과를 선행 차단한다. callback은 이미 서명·nonce를 검증한다 |

## 범위 밖

Electron callback 수신·bridge 로그인 진입·실제 운영 로그인 UI 검증은 APP-893이 담당한다. provider OAuth 토큰·세션을 renderer로 반환하지 않는다. 기존 refresh 회전 정책은 변경하지 않는다.

## 실패와 되돌리기

입력·만료·계정 불일치·재사용은 교환 또는 연결을 거부한다. 검증 실패가 정상 교환 code를 소비하지 않게 검증과 소비를 같은 DB transaction에서 처리한다. provider 교환 중 실패한 flow는 새 ticket으로 재시도한다. 발급한 로그인 session과 저장한 연결은 기존 logout·disconnect로 폐기할 수 있다. 앱 사용 전에 서버를 되돌리면 기존 웹 인증은 유지되고 Desktop 진입만 실패한다. 사용자 전체 구현 지시는 이러한 분리와 재시도 범위 내 진행을 승인했다.

## 열린 질문

없습니다.

## 성공 기준

- [ ] 실제 HTTP callback은 불량 access 쿠키와 무관하게 서명·nonce 검증을 수행하며, 불량 state·nonce는 연결을 저장하지 않는다.
- [ ] 다른 메서드·provider·보호 API·MCP 경계가 유지되고 예상하지 못한 preclaim 실패는 비밀 없는 로그로 감지된다.
- [ ] 기존 웹 로그인과 refresh·logout 회귀 테스트가 통과한다.
- [ ] 동시 교환·재사용·잘못된 verifier/state·만료·임의 redirect가 세션을 발급하지 않는다.
- [ ] 같은 계정의 연결만 기존 ADMIN 검증 경로로 저장되고 브라우저 계정 불일치를 거부한다.
- [ ] Desktop HTTP 교환은 HttpOnly 쿠키를 설정하고 URL·응답 body·로그에 장기 token을 남기지 않는다.

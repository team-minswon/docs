# APP-891 서버 테스트 품질 검토

2026-10-05. 서버 구현 브랜치를 `origin/pro-55/desktop-audio`와 비교해 새로 작성되거나 수정된 테스트 전체를 검토했습니다. 데스크톱 인증의 PKCE 검증, 일회용 코드, 동시 교환, 웹 인증 쿠키와의 독립성, 만료 및 연결 callback의 계정 경계를 확인하는 검토입니다. 기존 refresh/logout/MCP 테스트는 영향을 받는 회귀 범위에서 읽고 실행하며, 해당 운영 로직과 테스트는 변경하지 않았습니다.

## 수정한 검증

- `DesktopAuthHandlerIT`: PKCE 성공값을 운영 해시 함수로 만들던 구조를 RFC 7636 Appendix B의 독립 검증 벡터로 바꿨습니다. 같은 구현의 잘못된 해시를 양쪽에서 사용해도 성공하던 검증을 제거했습니다. 동시 교환은 두 worker의 준비를 barrier로 맞춘 뒤 출발시킵니다. 성공 하나, 실패의 인증 예외 종류, 실제 DB 세션 한 개 증가를 함께 확인합니다. 시간 제한은 교착 시 실패시키는 안전장치이며 sleep은 사용하지 않습니다.
- `DesktopAuthExpiryTest`: 주입된 고정 Clock으로 만료 바로 직전에는 발급하고 만료 시각과 같으면 발급하지 않는 경계를 확인합니다. 운영 시간이나 전역 시간을 변경하지 않습니다. 기존 IT의 이미 만료된 DB fixture도 고정된 과거 시각으로 바꿨습니다.
- `ConcurrentOAuthFlowTest`: 시작 순서와 callback 순서의 네 조합을 검증합니다. 첫 응답의 만료 쿠키를 실제 브라우저처럼 jar에서 제거하고 두 번째 callback에 반영합니다. Spring filter의 선행 remove와 failure handler의 두 번째 remove 순서는 유지합니다. 취소 테스트의 빈 목록에서도 성공할 수 있던 `all` assertion은 정확한 쿠키 이름 집합으로 바꿨습니다.
- `DesktopAuthControllerDocsTest`: HttpOnly assertion 전에 access/refresh 쿠키 두 개가 실제로 존재하는지 확인합니다. 본문 토큰 미노출과 오류 시 쿠키 미발급 검증은 유지했습니다.
- `DesktopIntegrationCallbackTest`: 동일한 mocked exception을 만료/소비로 이름만 바꾸어 반복하던 테스트를 repository 결과가 없는 경우와 claim이 거부되는 경우로 합쳤습니다. 실제 만료·cleanup은 DB IT, 재사용 거부는 provider claim IT가 담당합니다.
- `DesktopBrowserAuthHandlerTest`: 테스트 간 mock 호출을 초기화하고 호출 검증의 desktop 인자를 포함했습니다. 내부 인증/provider 실패의 민감한 메시지가 callback에 노출되지 않고 provider 실패 시 nonce 쿠키를 만들지 않는 동작을 확인합니다.

PKCE 근거: [RFC 7636 Appendix B](https://www.rfc-editor.org/rfc/rfc7636.html#appendix-B).

## 변경된 테스트 전체 판단

| 파일 | 판단과 검증 책임 |
| --- | --- |
| auth/application/DesktopAuthHandlerIT.kt | DB 잠금, 일회용 교환·ticket, PKCE 실패 후 정상 교환, 계정 불일치, provider 재사용, bounded cleanup, 실제 signed callback 만료/삭제를 유지하고 동시성 증거를 보강했습니다. |
| auth/application/DesktopAuthExpiryTest.kt | 이번 audit에서 추가했습니다. 고정 Clock의 실제 만료 경계를 확인하며 sleep이나 새로운 Spring context가 없습니다. |
| auth/application/OAuth2LoginServiceTest.kt | 기존 사용자/계정/개인 workspace 생성과 공통 세션 발급 결과를 확인합니다. 생성자 변경에 따른 갱신은 필요한 회귀이며 그대로 유지했습니다. |
| auth/presentation/api/DesktopAuthControllerDocsTest.kt | 실제 MVC validation, 고정 브라우저 URL, 오류 응답과 쿠키 반환 계약을 유지했습니다. mock 기반 DocsTest가 DB PKCE 검증을 증명한다고 간주하지 않습니다. |
| auth/presentation/api/security/DesktopBrowserAuthHandlerTest.kt | 실제 cookie 저장/제거 뒤 state에 결합된 context, 고정 native URI, provider nonce/state 연결을 확인하며 실패 동작을 보강했습니다. |
| common/presentation/api/security/oauth2/ConcurrentOAuthFlowTest.kt | 실제 cookie repository와 success/failure handler 순서로 웹·desktop 독립성을 검증하며 jar를 현실화했습니다. |
| common/presentation/api/security/oauth2/HttpCookieOAuth2AuthorizationRequestRepositoryTest.kt | 직렬화, state 선택, 선택된 cookie 제거, 원래 returnTo 보존을 직접 확인하는 경계 테스트로 유지했습니다. callback 흐름 테스트와 검증 단위가 다릅니다. |
| common/presentation/api/security/oauth2/OAuth2AuthenticationFailureHandlerLogTest.kt | 생성자 변경만 있으며 기존 민감정보 로그 미노출 검증을 유지했습니다. |
| common/presentation/api/security/oauth2/OAuth2AuthenticationSuccessHandlerTest.kt | desktop 성공이 일반 웹 로그인 세션 발급을 호출하지 않는 경계를 유지했습니다. |
| integration/presentation/api/DesktopIntegrationCallbackTest.kt | nonce 불일치 미소비, missing/rejected claim의 웹 fallback 금지, ordinary state의 기존 연결 서비스 호출을 유지했습니다. 동일 mock 반복은 합쳤습니다. |
| integration/presentation/api/IntegrationControllerDocsTest.kt | 인증된 workspace ticket의 실제 HTTP 계약을 유지했습니다. 세부 ADMIN/계정 경계는 handler IT가 담당합니다. |
| integration/presentation/api/IntegrationControllerLogTest.kt | 생성자 변경만 있으며 기존 callback 로그 미노출 검증을 유지했습니다. |
| support/docs/AbstractWebTest.kt | 공용 relaxed mock 등록을 유지했습니다. 새 Spring context를 만들거나 공용 mock을 재정의하지 않았습니다. |
| support/docs/OperationNormalizer.kt | 명시적인 desktop public endpoint 계약 표기를 유지했습니다. 일반 refresh/logout/MCP security contract는 바꾸지 않습니다. |

## 구조와 운영 동작

공통 `ResolveOAuthUserHandler`와 `IssueSessionHandler`는 웹·desktop의 사용자 생성과 세션 발급 정책이 갈라지지 않도록 유지합니다. DB 행 잠금과 거래 안의 소비/세션 발급, 주입된 Clock, 웹과 desktop 전용 OAuth cookie, signed desktop provider namespace도 유지합니다. 테스트 편의를 위한 production 분기나 전역 시간 조작은 추가하지 않았습니다.

`DesktopBrowserAuthHandler.success`는 내부 DB/provider 예외도 안전한 callback 오류로 처리하지만 관찰 로그가 없었습니다. 인증 거부와 장애를 구분할 수 있도록 고정 operation과 예외 클래스 이름만 기록합니다. 기존 BaseException의 업무 예외 정책에 따라 예상 거부는 info, 외부 의존 또는 예상하지 못한 예외는 warn으로 기록합니다. 예외 메시지·stack·ticket·state·code·token·URL은 기록하지 않습니다. HTTP/native callback 계약과 fail-closed 동작은 유지합니다.

## 검증 증거

관련 scope: `./gradlew spotlessApply test --tests '*Desktop*' --tests '*ConcurrentOAuthFlowTest' --tests '*OAuth2LoginServiceTest' --tests '*RefreshTokensServiceTest' --tests '*LogoutServiceTest' --tests '*OAuth2Authentication*' --tests '*HttpCookieOAuth2AuthorizationRequestRepositoryTest' --tests '*IntegrationController*' --tests '*Mcp*'` — 87개, 실패·오류·skip 없이 통과했습니다.

전체 gate: `./gradlew clean spotlessCheck build openapi3` — 4분 40초에 성공했습니다. XML 집계로 2,709개 테스트, 실패·오류·skip 없이 통과했습니다. Spotless, Kover, bootJar 및 normalized OpenAPI 생성이 통과했습니다. 재생성한 OpenAPI는 docs 정본 mirror와 byte 단위로 같아 계약 파일 변경은 없습니다. `git diff --check`도 통과했습니다.

## 남은 실제 환경 검증

Google 시스템 브라우저 동의 후 실제 Electron session에 쿠키가 저장되는지, macOS/Windows custom scheme 전달 및 연결 provider consent를 완료하는 end-to-end 검증은 배포 가능한 서버와 OS 앱에서 확인해야 합니다. 이번 서버 unit/DB/MVC 테스트만으로 해당 OS·브라우저 동작을 확인했다고 간주하지 않습니다. 운영 웹에서 관찰된 refresh 401 로그는 원인 정보가 없고 이 변경은 배포되지 않았으므로 desktop 변경의 영향이나 만료 원인으로 해석하지 않습니다.

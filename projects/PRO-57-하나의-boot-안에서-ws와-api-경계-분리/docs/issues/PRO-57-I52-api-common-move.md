---
draftId: PRO-57-I52
title: api 모듈 이전 — 응답 봉투 · 전역 예외 핸들러 · 보안 체인 · 인증 컨트롤러
repository: heymoa-server
dependsOn: [PRO-57-I26, PRO-57-I23, PRO-57-I28]
---

# PRO-57-I52 — api 모듈 이전 — 응답 봉투 · 전역 예외 핸들러 · 보안 체인 · 인증 컨트롤러

## 배경

모든 컨트롤러가 `common/presentation/api`(응답 봉투, 전역 예외 핸들러, 보안 체인과 OAuth2 로그인, 검증 애너테이션, 요청 로그 필터)를 import 하고 이 보안 설정은 `auth/presentation/api` 를 import 한다. 컨트롤러를 옮기기 전에 이것들이 api 모듈에 있어야 api 가 조립 모듈을 import 하지 않는다.

## 하는 것

- [ ] I20 이 정한 api 공용(`common/presentation/api`)을 api 모듈로 옮긴다
- [ ] 보안 설정이 import 하는 인증 컨트롤러·쿠키·보안 필터(`auth/presentation/api`)를 함께 옮긴다
- [ ] 옮기는 클래스가 import 하는 다른 도메인의 `presentation` 타입이 아직 조립 모듈에 남아 있으면 api 모듈이 조립 모듈을 import 하게 되어 컴파일되지 않는다. 현재 `auth/presentation/api/dto/AuthSessionResponse` 가 `user/presentation/api/dto/CurrentUserInfoResponse` 를 import 하므로 이 타입을 함께 옮긴다. 이동 묶음의 `presentation` 간 import 를 `rg` 로 먼저 훑어 닫힘을 확인한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 다른 도메인 컨트롤러 이동(I32, I33)
- MCP·OAuth 인가 서버 보안 체인 이동(I53)
- 보안 규칙·공개 경로·계약 변경

## 완료 기준

- [ ] `./gradlew :api:build` 가 공용 계층만으로 통과한다
- [ ] 체인별 인증 요구를 검증하는 기존 API·인수 테스트가 기준선과 같다
- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물을 비교하면 차이가 없다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

보안 체인은 `@Order` 로 조립 모듈에 남은 MCP·OAuth 체인과 함께 동작한다(SecurityConfig.kt @Order 0·1·4, McpSecurityConfig.kt:41 @Order 2, AgentOAuthSecurityConfig.kt:86 @Order 3). 모듈이 달라져도 체인 선택 순서가 같아야 하며 체인별 보안 테스트로 확인한다. realtime 의 STOMP 핸드셰이크 인증은 이 보안 체인(경로를 가리지 않는 마지막 체인)이 만든 `Principal` 에 기대므로 순서·매처·경로 규칙을 바꾸지 않으며, 소켓 인증을 검증하는 전체 컨텍스트 시험이 이동 전후 같은 결과여야 한다(컴파일이 이 결합을 못 막는다). 병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-982

- 병합: heymoa-server PR #399(프로젝트 브랜치에 squash `375cb2c6`). 계획 기록은 heymoa-server `docs/issues/APP-982-api-envelope-security-auth-to-api-module/plan.md`.
- 한 일: 32개 파일을 `git mv` 로 `api/src/main/kotlin/<같은 경로>` 에 옮겼다(분할 없이 한 커밋). `common/presentation/api` 26개(응답 봉투, 전역 예외 핸들러, 검증 애너테이션, `MdcRequestFilter`, `SecurityConfig`(`@Order` 0·1·4)와 OAuth2 로그인), `auth/presentation/api` 6개(컨트롤러 2개, `AuthCookieWriter`, DTO 4개, `DesktopBrowserAuthHandler`), `user/presentation/api/dto/CurrentUserInfoResponse` 1개(`AuthSessionResponse` 가 import). 파일 내용은 바뀌지 않았고 `api/build.gradle.kts` 의존 3줄(oauth2-client·oauth2-resource-server·webmvc, 컴파일러가 요구한 것만)과 `harness/rules/architecture.md`·`AGENTS.md` 가 바뀌었다. `api` 가 의존하는 모듈은 `core` 하나다.
- import 닫힘: 옮긴 묶음의 `com.heymoa` import 123개 중 조립 모듈에 남은 파일을 가리키는 것은 0건이라 포트 우회나 공용 계층 이동이 필요 없었다. `core`·`realtime` 등이 이 묶음을 import 하는 곳도 0건.
- 체인 순서(컴파일이 못 막는 결합): `FilterChainProxy` 의 체인 순서를 출력하는 임시 시험(커밋하지 않음)을 이동 전·후에 돌렸다. 순서는 0 actuator · 1 `/internal/**` · 2 `/mcp` · 3 에이전트 OAuth · 4 any request 로 같고 차이는 람다 해시 한 토큰뿐이다. 체인별 인증 시험도 같은 결과이고 무인증 `/v1/users/me`·`/internal/x` 는 401.
- 검증: `:api:build` 가 core 만으로 통과. 전체 `spotlessCheck build`(`kspCaches` 삭제 후) 3분 16초, 3025건 중 실패 0. 계약 해시 이동 전(같은 커밋을 별도 워크트리에서 빌드)·후 동일. 테스트 3025건 = 3025건, 감소·개명 0. 리스너 66줄 동일, `inventory.sh compare` 차이 없음. `ModuleBoundaryRuleTest`·`CommonOwnershipRuleTest`·`BoundaryRuleTest`·`PackageLayoutTest` 통과. kover 에 `SecurityConfig`·`AuthController` 포함. 실행 jar 에 `api.jar`(313KB). `docker build` 통과. 단일 jar 를 `local` 프로필로 기동해 `/actuator/health` UP, 로그 ERROR/Exception 0줄. 허용 목록 삭제·추가 0줄.
- 초안과 달라진 점: 없다. 로거를 선언한 클래스도 패키지가 그대로라 `logging.md` 의 대시보드 의존 로그에 영향이 없다.
- 남은 일: STOMP 핸드셰이크 인증은 이동 전후 같은 결과로 통과했지만 이전·이후 이미지 교차 기동은 하지 않았다. `AbstractWebTest` 의 `@Import(SecurityConfig)` 같은 슬라이스 시험은 조립 test 에 남아 있고 모듈로 옮기는 것은 후속이다. `DesktopAuthCleanupScheduler` 는 이 묶음이 import 하지 않아 옮기지 않았다(I55 몫). `architecture.md` 모듈 절 한 문단과 `AGENTS.md` 경로 표 한 줄은 I32·I33·I53 이 같은 줄을 고친다.

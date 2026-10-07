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

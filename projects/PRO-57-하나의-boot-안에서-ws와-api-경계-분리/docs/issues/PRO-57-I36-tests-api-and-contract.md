---
draftId: PRO-57-I36
title: 테스트 이동 2 — api 모듈 · 계약 생성 집계
repository: heymoa-server
dependsOn: [PRO-57-I34, PRO-57-I33]
---

# PRO-57-I36 — 테스트 이동 2 — api 모듈 · 계약 생성 집계

## 배경

REST 문서화·MVC 슬라이스 테스트는 `AbstractWebTest` 한 곳의 `@WebMvcTest` 컨텍스트 한 벌을 나눠 쓰고, 계약 산출물을 만드는 스니펫·정규화·집계는 한 흐름이다. 이 슬라이스는 realtime 컨트롤러를 제외 대상으로 직접 이름 짓고 서비스 다수와 infra 구현을 목으로 채워, api 모듈로 옮기면 보이지 않는 타입이 생긴다.

## 하는 것

- [ ] 문서화·MVC 슬라이스 테스트(`AbstractWebTest`·`AbstractDocsTest` 와 이를 쓰는 `*DocsTest`·슬라이스 `IT`)를 api 로 옮긴다. realtime·infra 클래스를 이름으로 가리키는 제외·목 항목은 api 가 볼 수 있는 타입(공용 포트)으로 바꾸거나 제거한다
- [ ] api 모듈 테스트에 슬라이스용 Boot 설정 클래스를 둔다(`Application` 은 조립 모듈에 있어 api 에서 보이지 않는다). 슬라이스 컨텍스트는 한 벌을 유지한다
- [ ] 스니펫(`build/generated-snippets`)·정규화(`OpenApi3Normalizer`)·`openapi3` 태스크를 api 에서 한 집계 태스크로 이어 `./gradlew clean openapi3` 가 기존 위치 `build/api-spec/openapi3.yml`(AGENTS.md 가 가리키는 경로)에 산출물을 만들게 한다
- [ ] `harness/rules/testing.md`·`api-contract.md` 의 해당 문장을 같은 PR 에서 고친다

## 안 하는 것

- 계약 변경

## 완료 기준

- [ ] 같은 `dev` 커밋에서 이동 전·후 각각 `./gradlew clean openapi3` 한 산출물이 바이트 단위로 같다
- [ ] 문서화 테스트 하나를 일부러 지우고 `./gradlew clean openapi3` 를 돌리면 산출물에 그 경로가 없다(되돌린 뒤 통과)
- [ ] 슬라이스 컨텍스트 기동 수가 기준선과 같다(`Started … in … seconds` 줄)
- [ ] api 테스트 소스가 realtime·외부 어댑터 모듈 클래스를 import 하지 않는다(컴파일로 확인)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

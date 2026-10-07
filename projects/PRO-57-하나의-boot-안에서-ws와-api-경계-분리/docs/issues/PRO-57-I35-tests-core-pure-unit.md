---
draftId: PRO-57-I35
title: 테스트 이동 1 — 공용 모듈 순수 단위 테스트
repository: heymoa-server
dependsOn: [PRO-57-I34]
---

# PRO-57-I35 — 테스트 이동 1 — 공용 모듈 순수 단위 테스트

## 배경

Spring 을 띄우지 않는 단위 테스트는 대상 코드와 같은 모듈에 있어야 빠르게 돈다. 반면 통합 테스트는 `AbstractIntegrationTest`(전체 `@SpringBootTest`, RANDOM_PORT)를 상속해 api·realtime 까지 필요하고, 영속 계층 통합 테스트(`infra/persistence` 아래 전부)도 예외가 아니다. 영속 모듈은 api·realtime 을 볼 수 없어 이것들은 영속 모듈로 옮길 수 없고, 영속 전용 컨텍스트를 새로 두는 것은 컨텍스트를 늘리지 않는 규칙에 어긋난다.

## 하는 것

- [ ] Spring 컨텍스트를 쓰지 않는 단위 테스트(도메인·서비스·값 객체)를 대상 코드가 있는 모듈로 옮긴다
- [ ] `AbstractIntegrationTest`·`AbstractApiTest` 를 쓰는 통합·API·인수 테스트는 영속 계층 통합 테스트를 포함해 조립 모듈에 남긴다. 영속 전용 컨텍스트는 이 프로젝트에서 두지 않는다
- [ ] 여러 모듈의 소스·설정 파일을 읽는 테스트(`PackageLayoutTest`·`ApplicationYamlTest`·`BaseExceptionMappingTest` 와 I04·I23 의 경계 규칙 테스트)는 조립 모듈에 둔다. 계약 파일을 읽는 테스트의 이동은 I36·I37 이 맡는다
- [ ] I22 의 되돌릴 목록에서 이 모듈로 옮긴 테스트만 쓰는 `internal` 선언(공개로 연 것)을 `internal` 로 되돌린다. 모듈 사이 main 코드가 쓰는 선언은 공개로 둔다
- [ ] `harness/rules/testing.md` 의 테스트 배치 문장을 같은 PR 에서 고친다

## 안 하는 것

- 새 Spring 컨텍스트 늘리기
- 테스트 내용 변경
- 경계 규칙 테스트·경로를 읽는 테스트의 이동

## 완료 기준

- [ ] 테스트 수와 통과·실패 목록이 기준선과 같다
- [ ] 컨텍스트 기동 수(`harness/rules/testing.md` 가 정한 세는 법)가 기준선과 같다
- [ ] 옮긴 모듈의 test 소스에서 `@SpringBootTest`·`AbstractIntegrationTest` 검색 결과가 없다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

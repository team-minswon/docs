---
draftId: PRO-57-I34
title: 테스트 지원 코드 분리 — 문서 응답 빌더 · 엔티티 저장 준비 · 컨테이너 초기화 · STOMP · 목 서버
repository: heymoa-server
dependsOn: [PRO-57-I27, PRO-57-I31, PRO-57-I33]
---

# PRO-57-I34 — 테스트 지원 코드 분리 — 문서 응답 빌더 · 엔티티 저장 준비 · 컨테이너 초기화 · STOMP · 목 서버

## 배경

공용 테스트 지원 코드(fixture, 컨테이너 초기화, STOMP 클라이언트, 목 서버)가 전 도메인을 알아야 쓸 수 있어 모듈 사이 순환이 된다.

## 하는 것

- [ ] 여러 모듈이 함께 쓰는 지원을 모듈별 `java-test-fixtures` 로 나눈다. `support/docs/DocsFixtures` 와 둘 이상 모듈이 읽는 테스트 리소스(`openapi/proposal-schemas.yml`, `contracts/`, `fixtures/`)는 공용 모듈로, 엔티티 저장 fixture(`support/fixture/Fixtures.kt`)는 `*JpaRepository` 를 직접 쓰므로 영속 모듈로 둔다
- [ ] 컨테이너 초기화·데이터 정리 확장 중 모듈 클래스를 import 하지 않는 것(`support/postgres`·`support/valkey`)은 영속 모듈로, STOMP 클라이언트·Soniox 목은 realtime 으로 둔다. api 쪽 설정을 import 하는 드레인 확장(`TranscriptAnalysisPublishDrainExtension`·`AnalysisDispatchDrainExtension`)은 조립 모듈 테스트에 둔다
- [ ] 서버 전체 컨텍스트 기반 클래스(`AbstractIntegrationTest`·`AbstractApiTest`)와 그 `@Import`·초기화 순서는 조립 모듈 테스트에 그대로 두고 모듈 fixtures 를 의존하게만 한다
- [ ] 컨테이너는 JVM 안에서 한 번 뜨는 구조(`PostgresContainerInitializer` 의 동반 객체)를 유지하고, DB 를 쓰는 테스트가 조립 모듈에만 남으므로 전체 빌드에서 한 번만 뜨는지 확인해 센 방법을 기록한다
- [ ] 상대 경로 파일로 읽던 `AsyncApiMessageCoverageTest` 의 `proposal-schemas.yml` 은 `ProposalSchemaNormalizer` 처럼 클래스패스 리소스로 읽게 한다
- [ ] `harness/rules/testing.md`·`AGENTS.md` 의 지원 코드 위치 문장을 같은 PR 에서 고친다

## 안 하는 것

- 테스트 이동(다음 초안들)
- Spring 컨텍스트 구성 변경(`@Import`·초기화 순서·확장 목록)

## 완료 기준

- [ ] 전체 `./gradlew build` 에서 PostgreSQL·Valkey 컨테이너가 각각 한 번만 기동한다(센 방법과 숫자가 이슈 계획 폴더에 있다)
- [ ] 컨텍스트 기동 수(각 모듈의 `build/test-results/test/*.xml` 에서 `Started … in … seconds` 줄을 `harness/rules/testing.md` 의 방법으로 센 값)가 기준선과 같다
- [ ] 테스트 수와 통과·실패 목록이 기준선과 같다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

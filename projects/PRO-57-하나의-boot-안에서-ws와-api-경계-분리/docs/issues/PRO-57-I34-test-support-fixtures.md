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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-955

- 병합: heymoa-server PR #404(프로젝트 브랜치에 squash `e34b9a60`). 계획 기록은 heymoa-server `docs/issues/APP-955-test-support-code-split/plan.md`.
- 한 일: `core`·`persistence`·`realtime` 에 `java-test-fixtures` 를 붙였다. 새 라이브러리 없이 루트에 `testImplementation(testFixtures(project(":…")))` 셋만 더했다. `git mv` 로 옮겼고 내용 변경 0줄, 패키지 이름(`com.heymoa.support.…`)을 그대로 둬 import 변경 0건이다.
  - core: `DocsFixtures` 와 리소스 `openapi/`·`contracts/`·`fixtures/`
  - persistence: `Fixtures`, `support/postgres`(3개), `support/valkey`(2개)
  - realtime: `support/stomp`, `support/soniox`
- 서버 전체 컨텍스트 기반 클래스 넷(`AbstractIntegrationTest`·`AbstractApiTest`·`AbstractAcceptanceTest`·`AbstractWebTest`)과 두 드레인 확장(`TranscriptAnalysisPublishDrainExtension`·`AnalysisDispatchDrainExtension`)은 조립 모듈 `src/test` 에 그대로 두었다. `@Import`·초기화 순서·확장 목록은 바꾸지 않았다. `AsyncApiMessageCoverageTest` 는 `proposal-schemas.yml` 을 클래스패스 리소스로 읽는다. `harness/rules/testing.md`(testFixtures 절 신설)와 `AGENTS.md` 경로 표 세 줄을 갱신했다.
- 완료 기준 대조(이동 직전 HEAD `450b100e` 를 별도 워크트리에서 같은 방법으로 빌드해 맞댐): 컨테이너 기동 수는 `docker events`(create)로 빌드 내내 센 값과 테스트 XML 의 `Creating container for image` 줄이 같고 postgres:18.4·valkey/valkey:9.1·ministack·ryuk 이 각각 1회이며 기준선도 같다. 컨텍스트 기동(`Started … in … seconds`)은 기준선 4 · 이 브랜치 4, 클래스 이름도 같다. 테스트 3024건 전부 통과, 기준선과 `diff` 0줄. 계약 해시 동일(openapi3 `2f7b0792…a7f276`·asyncapi `56b8892c…b0a53`), 리스너 66줄·인벤토리 1473줄 `diff` 0. `docker build` 통과, 실행 jar 의 `BOOT-INF/lib` 에는 testFixtures jar 없이 다섯 모듈 jar 만 있다. kover 클래스 1750개로 기준선과 이름 목록까지 같다(필터 추가 전에는 지원 코드 27개가 섞여 1777).
- 초안과 달라진 점: 초안에 없던 kover 제외 필터 `com.heymoa.support.**` 를 `heymoa.kotlin-conventions` 에 더했다. `fixture/` 의 `AgentChatFrames`·`MeetingAnalysisResponses`·`TestTsid`·`TurnStreams` 와 `mockserver`·`log`·`metrics`·`outbox`·`sqs`·`sse`·`mcp`·`oauth`·`ws` 는 초안이 이름을 붙이지 않아 루트 test 에 남겼고 이후 테스트 이동 이슈(I35 이후)가 옮긴다. `note-topic/messages.jsonl` 과 `application-test.yml` 의 최종 위치는 정하지 않았다(`messages.jsonl` 은 I37 에서 realtime test 리소스로 갔다).
- 남은 위험: 테스트가 모듈로 흩어지면 모듈마다 테스트 JVM 이 따로 떠서 컨테이너가 모듈 수만큼 뜬다. 그때 다시 세야 한다. 기준선 대조 스크립트 `test-results.sh` 는 루트의 `build/test-results/test` 만 읽으므로 테스트 이동 때 모듈별 결과로 넓혀야 한다(I37 에서 넓혔다).

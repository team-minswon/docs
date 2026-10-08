---
draftId: PRO-57-I37
title: 테스트 이동 3 — realtime 모듈
repository: heymoa-server
dependsOn: [PRO-57-I34, PRO-57-I31]
---

# PRO-57-I37 — 테스트 이동 3 — realtime 모듈

## 배경

WebSocket·STOMP·전사 단위 테스트는 realtime 에서 폐쇄된다.

## 하는 것

- [ ] realtime 단위·STOMP 테스트와 `AsyncApi*` 계약 테스트를 realtime 모듈로 옮긴다
- [ ] `asyncapi.yml` 을 realtime 모듈의 test 태스크 입력으로 선언한다(루트 `build.gradle.kts` 의 `inputs.file` 선언이 모듈로 간다)
- [ ] 공유 리소스(`openapi/proposal-schemas.yml`)는 I34 가 둔 위치에서 읽는다
- [ ] I22 의 되돌릴 목록에서 이 모듈로 옮긴 테스트만 쓰는 `internal` 선언(공개로 연 것)을 `internal` 로 되돌린다. 모듈 사이 main 코드가 쓰는 선언은 공개로 둔다
- [ ] `harness/rules/testing.md`·`api-contract.md` 의 해당 문장을 같은 PR 에서 고친다

## 안 하는 것

- 테스트 내용 변경
- realtime 모듈만 올린 Spring 컨텍스트 시험(포트 구현이 영속·외부 어댑터 모듈에 있어 기동하지 않는다. 통합 시험은 조립 모듈 컨텍스트를 쓴다)
- api 소유 보안 체인에 기대는 소켓 인증 시험의 이동(전체 컨텍스트 시험이라 조립 모듈에 남긴다)

## 완료 기준

- [ ] 테스트 수와 통과·실패 목록이 기준선과 같다
- [ ] `asyncapi.yml` 만 고친 뒤 realtime 모듈의 test 태스크가 UP-TO-DATE 가 아니라 다시 실행된다
- [ ] `npx --yes @asyncapi/cli validate asyncapi.yml` 가 통과하고 `asyncapi.yml` 이 기준선과 같다
- [ ] realtime 테스트 소스가 api 모듈 클래스를 import 하지 않는다(컴파일로 확인). `NoteTopicWebSocketDocsTest`·`NoteTopicEventListenerTest` 가 쓰던 api 응답 DTO 는 I17 에서 이미 바뀌어 있어야 한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-968

- 병합: heymoa-server PR #405(프로젝트 브랜치에 squash `ff76c51e`). 분류 근거 표는 heymoa-server `docs/issues/APP-968-tests-move-3-realtime/plan.md`.
- 한 일: realtime 소스를 대상으로 하고 Spring 전체 컨텍스트를 쓰지 않는 33개 파일(397건)을 `git mv` 로 `realtime/src/test` 에 옮겼다(패키지·클래스 이름 그대로): 전사 스트림·STOMP·스케줄러 단위, Soniox·ECS, 노트 토픽 단위, `AsyncApi*` 셋과 `JsonSchemaAssertion`, `NoteTopicWebSocketDocsTest`, `TranscriptionWebSocketDocsTest`.
- 조립 모듈에 남긴 것: `AbstractIntegrationTest`·`AbstractApiTest` 를 상속하는 시험, `TranscriptionAcceptanceTest`(STOMP 인증·ACK 불변식 Q13 포함), `ShutdownListenerOrderTest`. `SonioxConfigMessageSnapshotTest` 는 루트 `ApplicationYamlTest` 의 `documents()` 를 써서 남겼고, `TranscriptionWaitsTest` 는 대상이 core 소스라 I35 몫으로 남겼다.
- `asyncapi.yml` 입력 선언: `heymoa.kotlin-conventions` 가 모든 모듈 test 에 걸던 선언을 지우고 `realtime/build.gradle.kts` 의 `tasks.test` 로 옮겼다. 루트 test 에는 `asyncapi.yml` 을 읽는 시험이 남지 않아 루트 선언은 유지하지 않았다. 다른 모듈로 WebSocket 계약 시험이 가면 그 모듈 build 에서 다시 선언해야 한다.
- 공용 지원 코드: `RepoLayout`·`MeterCapture`·`LogCapture`·`StackLogCapture` 를 core testFixtures 로 올렸다(realtime 과 조립 모듈 시험이 같이 씀). `note-topic/messages.jsonl` 은 쓰는 시험과 함께 realtime test 리소스로, `openapi/proposal-schemas.yml` 은 I34 가 core testFixtures 에 둔 위치에서 클래스패스로 읽는다. `test-results.sh` 가 `*/build/test-results/test` 도 읽도록 넓혔다. `testing.md`·`api-contract.md`·`AGENTS.md`·`support/docs/AGENTS.md`·`asyncapi/AGENTS.md` 를 갱신했다.
- `internal` 복원: `ChunkRouter`·`Arrival`·`arrivedAtNanos`, `HandoverReceiver`·`HoldVerdict`·`holdVerdict`·`forceRelease`, `HandoverSender`·`CutFacts`·`decideCut`·`CutDeadlines`·`cutDeadlines`·`successorHeard`·`EndpointScan`·`scanForCut`, `AttachmentContext`·`TranscriptionAttachment`, `UtteranceWriter`, `NoteTopicMetrics.classify` 를 다시 `internal` 로 되돌렸고 전체 `compileTestKotlin` 으로 같은 모듈 test 에서만 쓰임을 확인했다.
- 완료 기준 대조(이동 직전 HEAD `e34b9a60` 을 별도 워크트리에서 `clean spotlessCheck build`): 테스트 3024건, 실패 0, 기준선과 `diff` 0줄(모듈별 결과를 합쳐 다시 센 값도 3024건). 컨텍스트 기동 4개, 컨테이너 postgres·valkey·ministack·ryuk 각 1개로 같고 realtime XML 에 `Creating container` 0건. 계약 해시 동일, `asyncapi.yml` sha256 동일, `npx --yes @asyncapi/cli validate asyncapi.yml` 0 errors. `:realtime:test` 는 변경 없이는 UP-TO-DATE 이고 `asyncapi.yml` 1행에 공백을 넣으면 다시 실행된다(공백이 YAML 을 깨서 FAILED 였고 원복 뒤 통과). `realtime/src/test` 의 api import 0건. 리스너 66줄 `diff` 0, 인벤토리 `cmp` 동일, kover 1750 클래스 이름 목록 동일, `docker build` 통과. 병합 직전 `clean spotlessCheck build` 한 번 더 통과(4분 17초). 허용 목록 삭제 0줄.
- 초안과 달라진 점(완료 기준 정정): `NoteTopicEventListenerTest` 는 옮기지 못했다. `ProposalRevisionResponse`(api)를 아직 쓰기 때문이다(변경 event 한 케이스가 REST 응답과 JSON 을 맞댄다). I17 은 `NoteTopicMessage` 만 분리했고 이 단언은 남겼다. 내용을 바꾸지 않는 이슈라 파일째 조립 모듈에 두었고, 그 케이스를 api 쪽으로 떼면 옮길 수 있다(와이어 형태는 이동한 `NoteTopicMessageWireFixtureTest` 가 지킨다). 따라서 「realtime 테스트 소스가 api 클래스를 import 하지 않는다」는 realtime 이 api 모듈에 의존하지 않아 컴파일이 막는 것으로 충족했다.
- 남은 위험: 충돌 가능 파일은 `realtime/build.gradle.kts`·`core/build.gradle.kts`·`harness/rules/testing.md`·`AGENTS.md`·`test-results.sh`. I35 도 `MeterCapture`·`LogCapture` 를 core testFixtures 의 같은 경로로 옮기고 있어 먼저 병합된 쪽 rename 을 채택하면 된다.

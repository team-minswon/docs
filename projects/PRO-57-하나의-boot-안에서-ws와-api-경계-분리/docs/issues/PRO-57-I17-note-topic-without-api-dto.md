---
draftId: PRO-57-I17
title: 노트 토픽 메시지의 api 응답 DTO 의존 제거 — 신구 버전 메시지 호환 유지
repository: heymoa-server
dependsOn: [PRO-57-I09, PRO-57-I05]
---

# PRO-57-I17 — 노트 토픽 메시지의 api 응답 DTO 의존 제거 — 신구 버전 메시지 호환 유지

## 배경

노트 토픽 메시지가 REST 응답 DTO(명제 개정, 전사 분석 구간, 분석 흐름의 영역)를 필드로 가지고, 변환이 응답 DTO 패키지의 `internal` 시각 서식 함수를 쓴다. realtime 은 api 를 의존할 수 없고 `internal` 은 모듈 경계에서 보이지 않으므로 남아 있으면 모듈을 나눌 수 없다. 이 메시지는 Valkey 를 거쳐 다른 인스턴스가 되읽으므로 롤링 배포 중 신구 버전이 같은 메시지를 주고받는다.

## 하는 것

- [ ] 메시지가 가진 응답 DTO(와 중첩 타입)를 메시지 전용 타입으로 바꾸고 이벤트가 담는 도메인 값에서 바로 만든다. 같은 와이어 형태를 공유해야 하면 중립 위치로 옮긴다(이벤트별 선택은 spec)
- [ ] 응답 DTO 패키지에 있는 시각 서식 도우미는 두 쪽이 쓰므로 중립 위치로 옮기고 REST 쪽도 같은 함수를 부른다. 모듈이 갈리면 `internal` 은 다른 모듈에서 보이지 않으므로 옮기면서 공개로 연다
- [ ] 모든 메시지 종류의 직렬화 JSON 을 이동 전 코드가 만든 값으로 고정 파일에 두고, 신 코드의 직렬화와 역직렬화가 모두 그 파일과 같음을 시험한다
- [ ] 노트 토픽 이벤트 구현체 전수 시험을 둔다. 노트 토픽 이벤트 인터페이스는 sealed 가 아니고 구현체가 노트·분석·제안에 흩어져 있으며 변환부의 마지막 분기가 `error` 라서, 구현체를 더해도 컴파일은 통과하고 발행하는 순간 터진다. 모든 모듈의 소스를 읽어 구현체가 변환부에 모두 있음을 판정하는 소스 스캔 시험(예외 매핑 소스 스캔 시험과 같은 방식)을 둔다
- [ ] 필드를 추가하거나 바꾸지 않는다. 메시지 형태는 `asyncapi.yml` 과 같게 유지한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 메시지 형태 변경
- web 구독 코드 변경

## 완료 기준

- [ ] `rg -l 'import com[.]heymoa[.][a-z]+[.]presentation[.]api' src/main/kotlin/com/heymoa/note/presentation/ws` 결과가 없다
- [ ] 이동 전 코드가 만든 메시지 JSON 고정 파일을 신 코드가 읽어 같은 객체가 되고, 신 코드가 직렬화한 JSON 이 그 파일과 같다
- [ ] 노트 토픽 WebSocket 문서화 테스트와 메시지 직렬화 테스트가 통과하고 `asyncapi.yml`·REST 계약 산출물이 같은 `dev` 커밋의 이동 전 빌드와 차이가 없다
- [ ] 구현체 전수 시험이 구현체 하나를 일부러 변환부에서 빼면 그 이름을 출력하며 실패한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-970

- PR: heymoa-server#379(프로젝트 브랜치 커밋 `ce527638`, 원래 커밋 둘 — 이동 전 JSON 고정 → 리팩터링 — 을 병합 때 하나로 합침).
- 고정 파일을 코드 변경 전에 먼저 만들었다: 이벤트 12건(메시지 10종, 명제 변경·분석 적용은 변형 2건씩)의 직렬화 JSON 을 이동 전 코드로 만들어 `src/test/resources/note-topic/messages.jsonl` 에 뒀다. `NoteTopicMessageWireFixtureTest` 가 신 코드의 직렬화가 고정 파일과 글자까지 같은지, 고정 파일을 읽으면 같은 객체가 되는지를 확인한다(이동 전 코드에서 통과했고 이동 후에도 통과 → 롤링 배포의 신구 호환).
- 메시지 전용 타입: `NoteTopicMessage` 안에 `ProposalChanged.Proposal`(안에 `Citation`)·`TranscriptAnalysisRunApplied.Range`·`MeetingAnalysisChanged.Region` 을 두고 이벤트의 도메인 값에서 바로 만든다. 필드 이름·순서·타입은 응답 DTO 와 같다.
- shared 로 내린 것: `formatContextTimestamp`(공개로 열어 `shared/application/ContextTimestamp.kt`)를 REST 의 `TranscriptAnalysisRunRangeResponse` 도 같이 쓴다. `TranscriptAnalysisApplyStatus` 열거형을 `shared/domain` 으로 옮기고 `from(TranscriptAnalysisRunStatus)` 를 둬 REST 와 메시지가 같은 변환을 쓴다.
- 전수 시험: `NoteTopicEventCoverageTest` 가 소스를 훑어 노트 토픽 이벤트 구현체(간접 구현 포함)가 변환부에 모두 있는지 본다. 빠지면 `변환부에 없는 노트 토픽 이벤트: [...]` 를 출력하며 실패한다(합성 소스로 빠진 `BEvent` 가 이름으로 잡힘을 확인).
- 검증: `rg -l 'import com[.]heymoa[.][a-z]+[.]presentation[.]api' src/main/kotlin/com/heymoa/note/presentation/ws` 결과 없음. 허용 목록(`realtime-violations.txt`·`backward-imports.txt`)에서 I17 7줄을 지웠고(추가 0) `RealtimeOwnershipRuleTest` 통과. 계약 해시는 이동 전 커밋과 `contract.sh compare` 차이 없음, 기준선(`openapi3.yml 2f7b0792…`, `asyncapi.yml 56b8892c…`)과도 동일. 테스트 목록 감소·개명 0. rebase 후 `./gradlew spotlessCheck build` 통과(5분 52초). `architecture.md` 에 한 문단을 더했고 plan 은 heymoa-server `docs/issues/APP-970-note-topic-message-without-api-dto/plan.md`.
- 설계와 달라진 것: 초안의 「같은 와이어 형태를 공유하면 중립 위치」 선택지는 쓰지 않았다. 응답 형태를 공유하는 타입을 만들지 않고 메시지 안에 전용 타입을 뒀으며, 형태가 어긋나면 고정 파일 시험이 깨진다. `NoteTopicEventListenerTest` 에서는 메시지의 `proposal` 과 REST `ProposalRevisionResponse` 의 JSON 문자열을 맞대어 두 형태가 같은지 계속 확인한다. 기존 시험은 타입 이름만 바뀌고 단언 값은 그대로이며, `NoteTopicEventListenerTest` 의 `ProposalChanged` 검증 한 건만 비교 방식을 JSON 맞대기로 바꿨다.
- 남은 위험: 전수 시험은 선언 머리를 정규식으로 읽어 구현체를 `typealias` 나 익명 객체로 만들면 못 본다(지금은 그런 구현체가 없다). 실제 소스에서 변환부 분기를 일부러 빼는 시험은 컴파일 오류로 못 했고(`error` 분기가 있는 `when` 이라 컴파일은 통과하나 테스트 소스를 따로 둘 수 없었다) 빠진 이름을 내는 로직은 합성 소스로만 확인했다. 리스너 대조 차이는 I16 의 `@Order` 두 줄이며 노트 토픽과 무관하다.

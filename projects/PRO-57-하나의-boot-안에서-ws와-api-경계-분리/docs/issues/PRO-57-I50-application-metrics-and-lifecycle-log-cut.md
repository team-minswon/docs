---
draftId: PRO-57-I50
title: application 의 지표·수명주기 로그 보조 직접 의존 끊기
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I50 — application 의 지표·수명주기 로그 보조 직접 의존 끊기

## 배경

application 이 `<도메인>.infra` 의 지표 클래스(`*Metrics`)와 수명주기 로그 보조(`*LifecycleLog`)를 직접 import 한다(`rg -P -l '^import com[.]heymoa[.](?!common)[a-z]+[.]infra[.][A-Za-z0-9_.]*(Metrics|LifecycleLog)' src/main/kotlin/com/heymoa/*/application`). application 을 공용 계층으로 옮기려면 이 타입들을 공용 계층에서 쓸 수 있어야 한다. `*LifecycleLog` 는 로거를 선언한 클래스라 패키지를 옮기면 로거 이름(`scope_name`)이 바뀌고, 로거 이름은 운영 대시보드·알림이 읽는 값이라 프로젝트는 로거를 선언한 클래스의 패키지 이동을 금지한다(`harness/rules/logging.md`).

## 하는 것

- [ ] 로거를 선언하지 않은 지표 클래스를 공용 위치로 옮긴다. 지표 이름·태그·등록 방식은 그대로다
- [ ] 로거를 선언한 수명주기 로그 클래스는 옮기지 않고, application 의 호출을 공용 계층이 소유하는 포트 뒤로 돌린다. 구현 클래스의 패키지와 로그 문구·레벨은 그대로다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 지표 이름·태그·로그 문구·레벨 변경
- 전사 지표의 프로젝트 저장소 의존 해소(I12)와 분석 → 프로젝트 만료 정리 호출의 해소(I14)
- 설정 타입(I18)·외부 클라이언트(I51)·`com.heymoa.common` 아래 타입(I20)

## 완료 기준

- [ ] 위 `rg` 명령의 결과가 없다
- [ ] 이동 diff 에 package·import 줄 외 변경이 없다(`git diff -M` 으로 확인). 지표 이름·태그·로그 문구를 정의한 줄이 바뀌지 않는다
- [ ] 로거를 선언한 클래스의 패키지가 바뀌지 않았다(`harness/rules/logging.md` 의 의존 목록과 대조)
- [ ] 지표 이름을 단언하는 기존 시험이 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

프로젝트 수명주기 로그는 분석 쪽 만료 정리도 import 하는데 그 호출을 I14 가 프로젝트 쪽으로 옮기고, 전사 지표는 I12 가 의존을 바꾼다. 같은 파일을 둘이 바꾸므로 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-972

- 병합: 프로젝트 브랜치 커밋 `362ece60`(heymoa-server PR #385). 계획 기록은 heymoa-server `docs/issues/APP-972-application-metrics-lifecycle-log-deps/plan.md`.
- 한 일: 도메인 타입을 받지 않는 지표 `OutboxMetrics`·`AnalysisRequestMetrics` 를 `shared/infra` 로 옮겼다(이름·태그·등록 방식 그대로). 로거를 선언한 수명주기 로그 3개(`MeetingAnalysisLifecycleLog`·`MeetingReviewLifecycleLog`·`ProjectAnalysisLifecycleLog`)는 `harness/rules/logging.md` 의 대시보드 로거 이름 의존 때문에 옮기지 않고, application 의 호출을 포트 뒤로 돌렸다: `MeetingAnalysisLifecycle`·`MeetingReviewLifecycle`(`shared/application`), `ProjectAnalysisLifecycle`(`project/application`). 구현 클래스의 패키지·로그 문구·레벨은 그대로이고 `override` 만 붙었다.
- 이슈 원문의 `rg`(`(?!common)`)는 목적지인 `shared.infra` 도 잡아 4개가 나오고, `(?!common|shared)` 로 넓힌 명령은 결과가 없다.
- 검증: git 이 rename 으로 잡은 8건에서 package·import 외 변경은 KDoc 의 클래스 경로 3줄뿐이다. 로거 선언 클래스 3개의 패키지 불변을 `logging.md` 의존 목록과 대조했다(이 셋은 목록에 없음). 지표 이름을 단언하는 `*MetricsTest` 3개는 패키지만 옮겨 통과한다. 프로젝트 브랜치 head(`0a5be9b6`) 위 rebase 후 `./gradlew spotlessCheck build` 전체 통과(4분 2초), 계약 해시 동일. 허용 목록 `presentation-infra-imports.txt` 에서 `AgentChatTurnEventsController … AgentChatTurnMetrics` 1줄 삭제, `backward-imports.txt` 는 줄 수 변화 없이 import 이름만 포트로 교체, 새 줄 0. `architecture.md`·`AGENTS.md` 의 `shared` 구조 문장을 갱신했다.
- 기준선 대조 차이: 기준에서 빠진 19건은 `*MetricsTest` 3개(`AgentChatMetricsTest` 4·`AgentChatTurnMetricsTest` 5·`TranscriptionMetricsTest` 10)가 `application` 패키지로 옮겨 간 것이며 케이스 이름은 같다(스크립트가 클래스 이름이 든 경로로 세서 빠진 것으로 본다). 리스너 대조의 `afterCommit` 3줄 차이는 `override` 가 붙어 ktlint 가 줄을 접자 `listeners.sh` 가 한 줄짜리 선언을 건너뛰는 알려진 한계 때문이며 `afterCommit` 블록은 한 줄도 바뀌지 않았다.
- 초안과 달라진 점: (1) 지표 3개(`AgentChatMetrics`·`AgentChatTurnMetrics`·`TranscriptionMetrics`)는 도메인 타입을 받아 `shared` 로 가면 `shared` 가 도메인을 거꾸로 import 하게 되므로 같은 도메인의 `application/` 으로 옮겼다(선례 `proposal/application/TranscriptAnalysisMetrics`). (2) 프로젝트 로그 포트는 프로젝트 도메인 열거형을 받아 `project/application` 이 소유한다.
- 남은 일: 분석 만료 정리가 프로젝트 포트를 import 하는 후방 간선은 남았고 I14 가 지운다. 충돌 가능 파일은 `RecordExpiredAnalysisRequestsHandler.kt`·`backward-imports.txt`(I14), `presentation-infra-imports.txt`(I19), `AbstractWebTest.kt`, `architecture.md` 의 `shared` 구조 줄.

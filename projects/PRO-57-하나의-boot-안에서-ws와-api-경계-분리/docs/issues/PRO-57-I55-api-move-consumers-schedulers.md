---
draftId: PRO-57-I55
title: api 모듈 이전 — 큐 소비자 · 스케줄러(realtime 소속 제외)
repository: heymoa-server
dependsOn: [PRO-57-I52, PRO-57-I31]
---

# PRO-57-I55 — api 모듈 이전 — 큐 소비자 · 스케줄러(realtime 소속 제외)

## 배경

큐 소비자와 `@Scheduled` 어댑터가 도메인별 `presentation/scheduler`·`consumer` 에 흩어져 있고 일부는 전용 스케줄러 풀(`scheduler = ...` 빈 이름)에 묶여 있다. 풀 배선이 풀려도 오류가 나지 않고 조용히 늦어지므로(`PackageLayoutTest` 주석) 컨트롤러 이동과 따로 본다.

## 하는 것

- [ ] realtime 소속(리스·드레인 스케줄러. I29 의 판정 목록이 정본)을 제외한 `@Scheduled` 어댑터와 큐 소비자를 api 모듈로 옮긴다
- [ ] 전용 풀을 만드는 스케줄링 설정(`OutboxSchedulerConfig` 등)이 스케줄러가 풀 이름 상수를 import 하는 쪽 모듈에서 보이게 한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 스케줄 주기·풀 크기·빈 이름 변경
- realtime 소속 이동
- 기본 스케줄러 풀·`@EnableScheduling`·시계 빈의 이동(I20 이 조립 모듈 소속으로 분류한다. realtime 이 런타임에 기댄다)

## 완료 기준

- [ ] 풀 이름이 실제 빈을 가리키고 한 풀을 둘이 쓰지 않는 기존 규칙 테스트(`PackageLayoutTest`)가 모든 모듈 소스를 읽고 통과한다
- [ ] `ApplicationYamlTest` 의 스케줄러 placeholder 키 점검이 모든 모듈 소스를 읽고 통과한다
- [ ] `@Scheduled`·`@SqsListener` 선언(`rg -n '^ *@(Scheduled|SqsListener)[(]' <모듈>/src/main`)이 조립 모듈에 없고 realtime 소속 스케줄러만 realtime 에 있다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

I23 의 스캔 루트 일반화가 선행돼 있어야 규칙 테스트가 오탐·누락 없이 돈다(I52 경유). 병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-998 (heymoa-server#400, 프로젝트 브랜치 squash `698390ba`)

- 조립 모듈(루트 `src/main`)에 있던 `@Scheduled`·`@SqsListener` 선언 파일 10개를 `git mv` 로 `api/src/main/kotlin/<같은 경로>` 에 옮겼다(100% rename, 내용 변경 없음): `AgentChatTurnWatchdogScheduler`·`AgentOAuthCleanupScheduler`·`AnalysisRequestExpiryScheduler`·`DesktopAuthCleanupScheduler`·`DiarizationScheduler`·`OutboxPublishScheduler`·`SqsMessageListener`·`TranscriptAnalysisPublishScheduler`·`SettleTimedOutMeetingAudioScheduler`·`TranscriptionWatchdogScheduler`. `DesktopAuthCleanupScheduler` 는 APP-982 가 import 하지 않아 남아 있던 것이라 함께 옮겼다.
- realtime 에는 `TranscriptionDrainScheduler`·`TranscriptionLeaseScheduler`·`NoteTopicSubscriptionInterceptor`(`@Scheduled` 1개)만 남았다.
- 전용 풀 설정(`OutboxSchedulerConfig`·`SummaryRedispatchSchedulerConfig`)은 APP-990 이 이미 api 로 옮겨 풀 이름 상수를 import 하는 스케줄러와 같은 모듈이 됐고, 컴파일러가 조립 클래스 import 를 요구하지 않아 포트 우회는 없다. `SchedulingConfig`·`ClockConfig`·스케줄 주기·풀 크기·빈 이름은 그대로다.
- `harness/rules/architecture.md` 모듈 절에 한 문장 추가, 계획·`rg` 결과는 heymoa-server 의 `docs/issues/APP-998-api-queue-consumers-schedulers/plan.md`. 빌드 설정·규칙 테스트·허용 목록은 건드리지 않았다.
- 완료 기준 확인: `rg -n '^ *@(Scheduled|SqsListener)[(]'` 결과 루트 `src/main` 0건·api 9개 파일·realtime 3개 파일. `PackageLayoutTest` 와 `ApplicationYamlTest` 가 모든 모듈 소스를 읽고(`RepoLayout.kotlinSources()` 가 전 모듈의 `src/main/kotlin` 을 읽음) 통과. `EventListenerTimingBaselineTest` 통과. 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`). 인벤토리가 이동 전 커밋(`375cb2c6`)의 `ContextInventoryIT` 인벤토리와 `diff` 동일. 프로젝트 브랜치 head(`375cb2c6`) 위 `clean spotlessCheck build` 통과(4분 20초, kover 포함).
- 안 한 것: `:api:build` core 단독 확인·jar·docker·단일 jar 기동 health UP·SQS 리스너 자동 시작 확인(`ContextInventoryIT` 가 전체 컨텍스트 기동을 덮는다). 기준선 파일과 직접 맞대면 보이는 테스트 19줄 감소는 앞선 이동 이슈들의 테스트 패키지 이동 흔적이고 이 이슈는 테스트 파일을 건드리지 않았다. 리스너·인벤토리 기준선 차이도 이 이슈 이전부터 있었다(대표적으로 `TranscriptAnalysisRunCompletedEvent` 의 같은 order 리스너 둘의 순서 — APP-963 에서 기록).
- 초안과 달라진 점: 없다. 남은 위험: `architecture.md` 모듈 절은 APP-1002·APP-987 과 같은 줄을 고쳐 충돌할 수 있다.

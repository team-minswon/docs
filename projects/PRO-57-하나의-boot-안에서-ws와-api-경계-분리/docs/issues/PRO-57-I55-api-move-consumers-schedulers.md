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

---
draftId: PRO-57-I26
title: 공용 계층 이동 3 — analysis · project · agentchat · agentcontext · agentdelegation
repository: heymoa-server
dependsOn: [PRO-57-I25, PRO-57-I14]
---

# PRO-57-I26 — 공용 계층 이동 3 — analysis · project · agentchat · agentcontext · agentdelegation

## 배경

분석·프로젝트·에이전트 도메인은 층 순서의 위쪽이다. 검토본 확정 경계가 정해진 뒤 옮긴다.

## 하는 것

- [ ] 남은 도메인을 같은 방식으로 공용 계층으로 옮긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 영속 구현 이동

## 완료 기준

- [ ] 조립 모듈에 `domain/` 이 남지 않고 `application/` 에는 realtime 소속 파일(I31 이 이미 옮겼으면 없다)만 남는다
- [ ] I04 의 허용 목록에서 도메인 간 항목이 모두 빠진 상태로 규칙 테스트가 통과한다
- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

대상 도메인의 `domain`·`application` 파일 수(`find src/main/kotlin/com/heymoa/{analysis,project,agentchat,agentcontext,agentdelegation}/{domain,application} -name '*.kt' | wc -l`)가 `docs/architecture.md` 가 정한 한 회차 100~250파일 목표를 넘으면 도메인 묶음으로 나눠 여러 PR 로 올린다. 병행 브랜치가 건드리는 도메인이 있으면 그 도메인을 따로 떼어, 그 브랜치가 병합된 뒤에 올리는 묶음으로 둔다(착수 직전에 squash 를 아는 점검으로 센다). 나누는 순서는 아래 도메인이 위 도메인을 import 하지 않게 한다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

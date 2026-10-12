---
draftId: PRO-57-I24
title: 공용 계층 이동 1 — workspace · user · outbox · notification · auth · integration
repository: heymoa-server
dependsOn: [PRO-57-I22, PRO-57-I18, PRO-57-I15, PRO-57-I20, PRO-57-I49, PRO-57-I50, PRO-57-I51, PRO-57-I60]
---

# PRO-57-I24 — 공용 계층 이동 1 — workspace · user · outbox · notification · auth · integration

## 배경

도메인 모델과 유스케이스(application)가 아직 조립 모듈에 있어 api 와 realtime 이 공용 계층만 의존할 수 없다. 도메인 층 순서의 아래부터 옮긴다. realtime 이 import 하는 공용 파일(커널)은 I60 이 먼저 옮겼으므로 여기서는 나머지를 옮긴다.

## 하는 것

- [ ] `common` 중 I60 이 옮기지 않은 공용 계층 소속(I10·I20 이 정한 예외 기반 타입·불변식·정규화, `DbConstraint`·`afterCommit`, 엔티티가 상속하는 감사 필드 기반 타입, 공용 설정 타입)을 먼저 옮긴다. 아래 도메인의 엔티티·유스케이스가 이것을 import 한다
- [ ] 아래 도메인(workspace · user · outbox · notification · auth · integration)의 `domain`·`application` 아래 도메인 모델·유스케이스·포트·이벤트 타입·예외를 공용 계층으로 옮긴다(I60 이 옮긴 워크스페이스 멤버십 파일은 이미 공용 계층에 있다). 엔티티는 JPA 어노테이션을 가진 채 임시로 함께 간다. `presentation`·`infra` 는 조립 모듈에 남긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 영속 구현 이동(영속 컷)

## 완료 기준

- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 새 JPA 엔티티를 공용 계층에 추가하면 I04 의 임시 규칙 테스트가 실패한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

대량 이름 변경이다. 파일 내용이 바뀌지 않으므로 리뷰는 `git diff -M --stat` 으로 한다. 한 PR 이 감당 안 되면 도메인 묶음으로 나누되 아래 도메인이 위 도메인을 import 하지 않는 순서를 따른다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

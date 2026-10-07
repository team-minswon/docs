---
draftId: PRO-57-I42
title: 영속 분리 5 — 프로젝트 지식 · 할 일 · 개념 요약
repository: heymoa-server
dependsOn: [PRO-57-I40, PRO-57-I41]
---

# PRO-57-I42 — 영속 분리 5 — 프로젝트 지식 · 할 일 · 개념 요약

## 배경

프로젝트 지식은 검토본 확정 경계와 제안에 걸쳐 있다.

## 하는 것

- [ ] 프로젝트 도메인의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/project/**'`)와 `@Embeddable` 값 타입을 분리한다. 지식·할 일·개념 요약 외에 프로젝트, 검토본 확정 기록, 분석 요청이 포함된다
- [ ] 요약 진술의 자식 컬렉션(`ProjectSummaryStatement` 의 cascade·고아 제거·정렬)은 I40 의 검토본과 같은 방식으로 다룬다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 확정 규칙 변경

## 완료 기준

- [ ] 확정 동작 인수 테스트가 단언을 바꾸지 않고 기준선과 같다
- [ ] 공용 계층에 이 묶음(project)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/project` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

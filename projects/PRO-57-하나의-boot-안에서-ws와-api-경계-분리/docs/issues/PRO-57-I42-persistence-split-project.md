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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-991 (heymoa-server#419, 프로젝트 브랜치 squash `eadd1e18`)

- `Project`·`ProjectTask`·`ProjectTaskRevision`·`KnowledgeRelation`·`MeetingApproval`·`ProjectAnalysisRequest`·`ProjectConceptSummary` 일곱 개를 core 도메인 모델과 persistence `XxxEntity` 로 갈랐다. 요약 진술·소스는 `ProjectSummaryContent.Statement`/`Source` 값이 이미 있어 도메인 모델을 따로 만들지 않았고 포트는 `saveAll(requestId, statements)` 가 됐다. 자식 컬렉션의 cascade·고아 제거·정렬은 엔티티에 그대로다(대응표는 heymoa-server 의 plan.md).
- 앞선 이슈가 남긴 것을 정리했다: `AssigneeEmbeddable`·`KnowledgeEndpointEmbeddable`·`KnowledgeReferenceEmbeddable` 을 persistence 에 두고 core 의 `Assignee`·`KnowledgeEndpoint`·`KnowledgeReference` 는 일반 data class 로 바꿨다. `KnowledgeNodeOrigin`·`ProjectProjection` 의 `@QueryProjection` 은 persistence Row 로 옮겼다(나머지 네 Row 는 `git mv`).
- 변경 감지 의존 지점을 모두 명시 `save` 로 바꿨다: `UpdateProjectService`(이벤트 발행 앞), `CreateProjectTaskService`, `UpdateProjectTaskService`(바뀐 경우만), `RecordMeetingApprovalHandler`, `ApplyLateMeetingRelationsHandler`(이벤트 발행 앞), `ReceiveProjectSummaryCallbackService`. `save` 반환값은 `UpdateProjectService`·`CreateProjectTaskService`·`ApproveMeetingReviewHandler.promote`(`saveTask` 의 id·revision)·`RecordMeetingApprovalHandler` 가 읽는다.
- `saveNode`(APP-983, 검토 항목의 노드 종료 열만 저장)와 이 이슈의 모델 저장은 서로 덮지 않는다. `ProjectKnowledgeRepositoryImplIT` 가 두 저장을 같이 부른 뒤 양쪽 값이 남는지 확인한다.
- 초안과 달라진 점: 요약 진술·소스 도메인 모델을 만들지 않았다. `KnowledgeRelationEntity` 의 근거 컬렉션을 `EAGER` + `SUBSELECT` 로 했다(트랜잭션 밖에서도 모델로 옮겨야 해서; 원장 관계는 근거가 없어도 컬렉션 select 가 한 번 더 나간다). `ProjectTask`·`KnowledgeRelation` 에는 감사 시각을 싣지 않았다. `CoreEntityOpenTest` 는 core 엔티티가 `AuditableEntity` 하나뿐이라 `contains("AuditableEntity")` 로 맞췄다.
- 검증: `clean spotlessCheck build` 3분 29초 통과(3072건). 계약 해시 동일, 리스너 66줄 동일, 테스트 감소 0(사라진 3줄은 앞 이슈의 개명), 새 시험 8건(`ProjectRepositoryIT` 2·`ProjectAnalysisRequestRepositoryImplIT` 3·`ProjectKnowledgeRepositoryImplIT` 3). 마이그레이션 변경 0. `entity-declarations.txt` 12줄과 `core-infra-imports.txt` 1줄(`AuditableEntity`) 삭제, 추가 0.
- I46 입력: `rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin` 결과는 `core/.../common/infra/persistence/AuditableEntity.kt` 하나뿐이다. I46 이 지울 것: 클래스 파일, `entity-declarations.txt` 마지막 줄, `common-ownership.txt` 의 해당 줄, `CoreEntityOpenTest` 의 `contains("AuditableEntity")`, core 의 KSP/Querydsl 설정.
- 남은 위험: `save` 누락은 컴파일이 못 잡고 조용히 반영되지 않는다. 같은 행의 모델을 한 트랜잭션에서 둘 들고 둘 다 저장하면 나중 `save` 가 앞의 변경을 되돌린다(지금 호출 흐름에는 없음). `saveNode` 는 트랜잭션 안에서만 의미가 있다.

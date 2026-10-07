---
draftId: PRO-57-I44
title: 영속 분리 7 — agentchat · agentdelegation · agentcontext
repository: heymoa-server
dependsOn: [PRO-57-I39, PRO-57-I07]
---

# PRO-57-I44 — 영속 분리 7 — agentchat · agentdelegation · agentcontext

## 배경

채팅 턴은 조건부 갱신으로 상태를 정하고 승인은 네이티브 삽입을 쓴다.

## 하는 것

- [ ] agentchat·agentdelegation 의 엔티티 전부(목록: `rg -l '^@(Entity|Converter)([(]|$)' -g '**/com/heymoa/agentchat/**' -g '**/com/heymoa/agentdelegation/**'`)를 같은 패턴으로 분리한다. 조건부 갱신 동작은 영속 모듈에 그대로 둔다. `agentcontext` 는 엔티티가 없어 투영 타입(`@QueryProjection`)만 대상이다
- [ ] JSON 열(`@JdbcTypeCode`)과 `TurnFailureCodeConverter` 는 영속 모듈의 매핑으로 옮긴다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 규칙 변경

## 완료 기준

- [ ] I07 의 채팅 턴 동작 테스트가 단언을 바꾸지 않고 이전 전후 통과한다
- [ ] 공용 계층에 이 묶음(agentchat, agentdelegation)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/agentchat core/src/main/kotlin/com/heymoa/agentdelegation` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

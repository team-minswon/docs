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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-999

- 병합: heymoa-server 프로젝트 브랜치 squash(제목 `[APP-999] 영속 분리 7 — agentchat·agentdelegation·agentcontext`, heymoa-server PR #417). APP-997 위로 rebase 후 빌드했다.
- 한 일: 엔티티 8개를 core 의 순수 도메인 모델과 persistence 의 `…Entity` 로 갈랐다: agentchat `AgentChat`·`AgentChatMessage`·`AgentChatTurn`·`ToolApproval`, agentdelegation `AgentDelegation`·`AgentCredential`·`AgentDelegationUsage`·`AgentOAuthRegistrationAttempt`. `TurnFailureCodeConverter` 는 persistence 로 `git mv`. `@QueryProjection` 투영은 persistence 의 `…Row` 로(agentchat 2·agentdelegation 3·agentcontext 4) 옮기고 포트는 어노테이션 없는 DTO 를 돌려준다. 조건부 UPDATE·네이티브 `insertIfAbsent`·`clearAutomatically`/`flushAutomatically` 는 한 글자도 안 바꾸고 persistence 에 뒀다.
- 변경 감지 의존 6곳을 명시 `save` 로 바꿨다: `AgentChatTurnCreationHandler.create`(`touch` 앞에서 제목 저장, flush 순서 유지), `ToolApprovals.resolve`, `ResolveAgentDelegationHandler.markUsed`, `RevokeAgentDelegationService`, `RevokeAgentDelegationsOnMembershipEnded`(동기 리스너, 처리 시점 그대로), `AgentOAuthRefreshHandler.onStaleRefreshToken`. `save` 반환값은 `CreateAgentChatService`·`AgentChatTurnCreationHandler`·`CreateAgentDelegationService`·`ApproveAgentOAuthConsentService` 가 id·createdAt 등을 읽는다.
- 검증: `clean spotlessCheck build` 3분 44초 통과(3054건). 계약 해시 동일, 리스너 66줄 동일, 테스트 감소 0, 추가 12건(`AgentChatRepositoryIT` 6, `AgentDelegationRepositoryIT` 6). 채팅 턴 동작 테스트(`AgentChatPersistenceBehaviorIT` 5, `AgentChatTurnRepositoryIT` 11)는 단언 변경 없이 통과. 공용 계층의 agentchat/agentdelegation/agentcontext JPA 매핑 선언 0건, 마이그레이션 변경 0. `entity-declarations.txt` 8줄 삭제, 추가 0.
- 초안과 달라진 점: 저장 전 감사 시각은 null 이 아니라 `Instant.EPOCH` 다(APP-983 분석 요청과 같은 예외. 워치독 등이 널 처리 없이 전과 같은 코드로 읽게 하려는 것). `ToolApprovalRepository` 에 `save` 를 신설했다(확정이 변경 감지로 반영되던 것을 명시 저장으로). `AgentMeeting`(agentdelegation 포트 반환 투영)도 `AgentMeetingRow` 로 가렸다. core 단위 시험 `ToolApprovalsTest` 한 케이스는 `AuditableEntity.createdAt` 을 리플렉션으로 밀던 준비 코드를 `ToolApproval.restore(...)` 로 바꾸고 `repository.save` 를 스텁했다(단언 그대로).
- 남은 위험: `restore` 가 `init` 검증을 다시 지난다. 운영 DB 에 옛 코드가 넣은 위반 행이 있으면 읽을 때 터질 수 있다. 이 레포에는 그런 행을 만드는 경로가 없지만 운영 데이터는 확인하지 않았다. `save` 누락은 컴파일이 못 잡는다(바꾼 뒤 `save`, 조건부 UPDATE 나 동기 리스너가 읽으면 그 앞).

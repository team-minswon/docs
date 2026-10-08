---
draftId: PRO-57-I40
title: 영속 분리 3 — 분석 요청 · 검토본
repository: heymoa-server
dependsOn: [PRO-57-I39, PRO-57-I14, PRO-57-I48]
---

# PRO-57-I40 — 영속 분리 3 — 분석 요청 · 검토본

## 배경

검토본은 자식 컬렉션 매핑(조기 로딩, cascade, 고아 제거, 정렬)과 수제 버전 확인을 가진다.

## 하는 것

- [ ] 분석 도메인의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/analysis/**'`)와 `@Embeddable` 값 타입을 I14 에서 정한 경계 단위로 분리한다
- [ ] 검토본의 자식 컬렉션 매핑(조기 로딩·cascade·고아 제거·정렬, `MeetingReview` 의 `records`)과 수제 버전 확인(`revision` 증가, `requireVersion`)은 영속 모듈에 두고, 도메인 모델의 항목 추가·삭제·교체가 저장 때 같은 자식 삽입·삭제·순서로 반영되게 한다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 확정 규칙 변경

## 완료 기준

- [ ] I48 의 검토본 동작 테스트가 단언을 바꾸지 않고 이전 전후 통과한다
- [ ] 항목 추가·삭제·교체 뒤 저장된 검토본과 자식 행을 조회해 이전과 같다는 통합 테스트가 있다
- [ ] 공용 계층에 이 묶음(analysis)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/analysis` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-983, heymoa-server PR #413(프로젝트 브랜치에 squash `4a6f4831`).

- `MeetingAnalysisRequest`·`MeetingReview`·`MeetingReviewItemRecord` 를 JPA 를 모르는 core 모델로, persistence 에 `MeetingAnalysisRequestEntity`·`MeetingReviewEntity`·`MeetingReviewItemEntity` 를 뒀다. `ReviewCitation`·`ReviewDecision`·`ReviewOriginalProposalRef` 는 평범한 data class 가 되고 JPA 매핑은 persistence 의 `…Embeddable` 셋이 가진다.
- 검토본 자식 컬렉션의 cascade·고아 제거·`@OrderBy`·EAGER 매핑은 바꾸지 않고 persistence 로 옮겼다. 판 확인(`requireVersion`, `revision` 증가)은 규칙이라 도메인 모델에 남겼다.
- 구형 분석 셋(`AnalysisJob`·`MeetingItem`·`MeetingItemEvidence`)은 쓰는 코드가 없어 도메인 모델 없이 엔티티만 persistence 로 `git mv` 했다(죽은 코드가 되므로 모델을 만들지 않음). 다른 도메인 Dao 네 곳의 Q 타입을 고쳤다.
- 변경 감지 의존 지점을 모두 명시 `save` 로 바꿨다: `AddMeetingReviewItemService`·`UpdateMeetingReviewItemService`, `ReceiveMeetingAnalysisCallbackService`(늦게 온 콜백의 조기 `return` 앞에서도 저장), `RecordMeetingAnalysisRejectionHandler`, `RecordMeetingApprovalHandler`(`results.find` 앞), `ApproveMeetingReviewHandler`(새 포트 `ProjectKnowledgeRepository.saveNode` 로 종료 열만 저장해 검토본 `save` 와 서로 덮지 않음). 테스트 준비 6곳은 `Fixtures.endNode` 로 바꿨다.
- 초안과 달라진 점: `MeetingAnalysisRequest` 의 저장 전 `createdAt`/`updatedAt` 은 `Instant?` 가 아니라 `Instant.EPOCH` 다(옛 감사 기반 클래스의 기본값을 이어받음. `ReadMeetingAnalysisFlowHandlerTest` 가 저장 없이 만든 요청의 `createdAt` 을 읽는다). `architecture.md` 에 「자식 컬렉션이 있는 애그리거트」 단락을 더했다.
- 검증: 병합 직전 `clean spotlessCheck build` 3분 51초 통과. 계약 해시 동일, 리스너 66줄 동일, 테스트 감소 0, 인벤토리는 `MeetingReviewItemJpaRepository` 관련 3줄뿐, 마이그레이션 변경 0. 검토본 동작 테스트 10건은 단언 변경 없이 통과(변경 감지에 기대던 3건은 준비 코드에 `save` 만 추가). 새 시험: 검토본 항목 한 번에 추가·교체·삭제(`MeetingReviewPersistenceBehaviorIT`), `MeetingAnalysisRequestRepositoryImplIT` 3건. 시험 이름 1건 변경(단언 그대로). 허용 목록 `entity-declarations.txt` 7줄 삭제, 추가 0.
- 남은 일: `Assignee` 의 `@Embeddable` 이 core 에 남았다(`ProjectTask`·`ProjectTaskRevision` 이 같이 쓰는데 이 둘은 I42 몫). I46 해소 목록에 `analysis/domain/Assignee.kt` 를 올려야 하며, I42 가 정리하면 `AssigneeEmbeddable` 로 옮긴다. `KnowledgeNodeOrigin`(`@QueryProjection`)은 프로젝트 지식 쿼리 포트의 반환 타입이라 I42 몫이다.
- 위험: `save` 누락은 컴파일이 못 잡고, 같은 행의 모델을 한 트랜잭션에서 둘 들고 둘 다 저장하면 나중 `save` 가 앞의 변경을 되돌린다(지금 호출 흐름에는 없음).

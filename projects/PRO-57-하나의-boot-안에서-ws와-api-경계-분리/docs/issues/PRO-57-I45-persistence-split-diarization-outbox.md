---
draftId: PRO-57-I45
title: 영속 분리 8 — diarization · outbox
repository: heymoa-server
dependsOn: [PRO-57-I39, PRO-57-I07]
---

# PRO-57-I45 — 영속 분리 8 — diarization · outbox

## 배경

화자 분리 잡은 임대와 잠금 건너뛰기, 아웃박스는 일련 식별자와 잠금 건너뛰기에 의존한다.

## 하는 것

- [ ] diarization·outbox 의 엔티티 전부(목록: `rg -l '^@(Entity|Embeddable)([(]|$)' -g '**/com/heymoa/diarization/**' -g '**/com/heymoa/outbox/**'`)와 `@Embeddable`(`DiarizationSegmentMapping`)을 같은 패턴으로 분리한다
- [ ] 아웃박스의 일련 식별자(`OutboxEvent` 의 IDENTITY)는 저장 뒤 생긴 id 가 도메인 모델에 채워지는 흐름을 확인한다. 잠금 건너뛰기·임대 쿼리는 영속 모듈에 그대로 둔다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 규칙 변경

## 완료 기준

- [ ] I07 의 임대·아웃박스 동작 테스트가 단언을 바꾸지 않고 이전 전후 통과한다
- [ ] 공용 계층에 이 묶음(diarization, outbox)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/diarization core/src/main/kotlin/com/heymoa/outbox` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-948

- 병합: heymoa-server PR #418(프로젝트 브랜치에 squash `a30a45c8`). APP-999 위로 rebase한 뒤 다시 빌드했다(`architecture.md` 충돌 2곳은 양쪽 문단 보존).
- 한 일: `DiarizationJob`·`DiarizationTurn`·`SpeakerAssignment`·`SegmentSpeakerAssignment`·`OutboxEvent` 를 JPA를 모르는 core 모델과 persistence 의 `…Entity` 로 갈랐다. `DiarizationSegmentMapping`(`@Embeddable`)은 일반 data class 가 되고 짝은 `DiarizationSegmentMappingEmbeddable` 이다. `@QueryProjection` 4개는 `SpeakerSegmentRow`·`SpeakerTurnRow`·`DiarizationJobStatusRow`·`AssignedSpeakerRow` 로 옮기고 포트가 돌려주던 투영 4개는 일반 data class 로 바꿨다. 잠금 건너뛰기·임대 쿼리·조건부 UPDATE 는 persistence 에 그대로다.
- 변경 감지 의존 지점을 명시 `save` 로 바꾼 곳: `PublishOutboxHandler.publish`(미룸·발행·실패 세 경로), `DiarizationJobStateHandler`(`releaseLease`·`interrupted`·`finish`), `ReceiveDiarizationResultHandler.receive`(종결 3경로, `DiarizationCompletedEvent` 발행 앞), `AssignSpeakerLabelHandler`·`AssignSegmentSpeakerService`, `DiarizationJobRepositoryImpl.claimNext`(포트는 그대로, 저장소 안에서 모델로 옮겨 `startAssembling` 한 뒤 반영). `save` 반환값은 `CreateDiarizationJobOnMeetingEnd` 가 `job.id` 로 로그·이벤트에 쓴다.
- 검증: `clean spotlessCheck build` 3분 24초 통과(3052건). 계약 해시 동일, 리스너 동일, 테스트 감소 0, 추가 10건(`DiarizationRepositoryIT` 7, `OutboxEventSaveIT` 3). 임대·아웃박스 동작 테스트는 단언 변경 없이 통과했다(준비 코드의 `save` 추가와 Hibernate 통계 클래스 이름 변경만). `OutboxEvent` IDENTITY id 는 `save` 반환값에만 채워진다(`OutboxEventSaveIT`). 공용 계층의 diarization/outbox JPA 매핑 선언 0건, 마이그레이션 변경 0. `entity-declarations.txt` 6줄 삭제, 추가 0.
- 초안과 달라진 점: `DiarizationJob.mappings` 를 `Lazy` 로 든다(평범한 리스트면 수천 줄을 매번 싣는 APP-744 문제가 되살아난다. `DiarizationJobJpaRepositoryIT` 의 SQL 문장 수 단언이 그대로 통과). 아웃박스 `save` 는 id 가 없는 새 행에만 `OutboxEventSaved` 를 낸다(집은 행의 발행·실패 표시는 전에도 알림이 없었다). 화자 분리 모델에는 감사 시각을 싣지 않았고(읽는 곳 없음) 아웃박스 모델에는 실었다(`OutboxEventRepositoryIT` 가 `createdAt` 을 읽음).
- 남은 위험: `save` 누락은 컴파일이 못 잡는다. `PublishOutboxHandler` 에 분기를 더할 때 그 경로의 `save` 를 확인해야 한다. `mappingResult` 는 트랜잭션 안에서 처음 읽어야 한다(전과 같은 제약). `AuditableEntity` 와 `AuditableJpaEntity` 는 I46 까지 공존한다.

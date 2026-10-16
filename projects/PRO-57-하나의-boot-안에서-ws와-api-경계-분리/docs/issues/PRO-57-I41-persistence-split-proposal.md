---
draftId: PRO-57-I41
title: 영속 분리 4 — 제안 · 관계 이벤트
repository: heymoa-server
dependsOn: [PRO-57-I39]
---

# PRO-57-I41 — 영속 분리 4 — 제안 · 관계 이벤트

## 배경

제안과 관계 이벤트는 여러 도메인이 조회하고 일련번호 기반 식별자를 쓴다.

## 하는 것

- [ ] 제안 도메인의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/proposal/**'`)와 `@Embeddable` 값 타입을 분리한다
- [ ] 일련 식별자(`RelationEvent`, `ProposalChange` 의 IDENTITY)는 저장 뒤 생긴 id 가 도메인 모델에 채워지는 흐름을 확인한다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 확정 규칙 변경

## 완료 기준

- [ ] 제안 관련 단위·통합·인수 테스트가 단언을 바꾸지 않고 기준선과 같다
- [ ] 공용 계층에 이 묶음(proposal)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/proposal` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-985 (heymoa-server#414, 프로젝트 브랜치 squash `d1d88888`)

- `Proposal`·`ProposalChange`·`ProposalCitation`·`RelationEvent`·`RelationEventCycle`·`TranscriptAnalysisRun` 여섯 개를 JPA 를 모르는 core 모델로, 매핑은 persistence 의 `…Entity` 로 갈랐다. `@Embeddable` 이던 `ProposalKey`·`ProposalCitationKey`·`RelationOrigin`·`RelationEventCycle.Id` 는 도메인에서 일반 data class, persistence 에는 `…Columns` 와 `RelationEventCycleEntity.Key` 를 따로 뒀다(대응표 엔티티 6·값 타입 4는 heymoa-server 의 plan.md).
- Q 타입은 proposal Dao 여섯 개와 `MeetingAnalysisSourceQueryDaoImpl` 에서 바꿨고, `@QueryProjection` 8개를 정리했다(포트가 돌려주던 4개는 core 일반 DTO + persistence `…Row.toProjection()`, Dao 안에서만 쓰던 4개는 persistence 로 `git mv`).
- 변경 감지 의존은 `TranscriptAnalysisRun` 하나, 세 곳 모두 명시 `save`: `ApplyTranscriptAnalysisRunHandler`(완료 이벤트 발행 앞), `RejectTranscriptAnalysisRunHandler`, `PublishTranscriptAnalysisRunService`(이벤트는 기존 순서대로 먼저 발행 — 동기 리스너가 `publishedAt` 을 읽지 않음). 테스트 준비 2곳에 `save` 추가, 단언 변경 0.
- `save` 반환값 사용: `saveChange` 가 돌려준 `ProposalChange.id`(IDENTITY)를 판·인용의 `originChangeId` 로, `runRepository.save(run)` 반환값으로 완료 이벤트와 `findResult` 를 만든다.
- 초안과 달라진 점: 도메인 모델에 `createdAt`/`updatedAt` 을 싣지 않았다(이 묶음에서 읽는 곳 없음). `restore` 는 저장된 내용을 다시 정규화하지 않으며 `init` 검증(`Proposal` 의 상태 조합, `RelationEvent` 의 순번·끝점)은 다시 지난다. `architecture.md` 에 덧붙이기 전용 애그리거트·임베디드 값 타입·IDENTITY id 규약을 더했다. 새 시험 작성 중 실패 2건(`saveIfAbsent` 트랜잭션 누락, 인용용 전사 발화 FK)은 시험만 고쳤다.
- 검증: APP-983 위로 rebase 후 `clean spotlessCheck build` 3분 19초 통과(3038건). 계약 해시·리스너 동일, 테스트 감소 0, 새 `ProposalRepositoryIT` 5건. 마이그레이션 변경 0. 공용 계층 proposal 패키지의 JPA 매핑 선언 0건. `entity-declarations.txt` proposal 9줄 삭제, 추가 0. 이 이슈 범위의 proposal 엔티티는 모두 분리했다.
- 남은 위험: `save` 누락은 컴파일이 못 잡는다. run 을 바꾸는 서비스는 바꾼 뒤 `save`, 동기 리스너가 읽으면 발행 앞에 저장해야 한다. `TranscriptAnalysisRunRepository.save` 는 행이 없으면 실패하고 최초 INSERT 는 `saveIfAbsent` 가 맡는다. `AuditableEntity` 와 `AuditableJpaEntity` 는 I46 까지 공존한다.

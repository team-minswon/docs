---
draftId: PRO-57-I38
title: 영속 분리 1 — 녹음 세션 (펜싱 · 핸드오버 · 조회 투영)
repository: heymoa-server
dependsOn: [PRO-57-I06, PRO-57-I13, PRO-57-I27, PRO-57-I35, PRO-57-I56]
---

# PRO-57-I38 — 영속 분리 1 — 녹음 세션 (펜싱 · 핸드오버 · 조회 투영)

## 배경

녹음 세션은 소유권 펜싱과 핸드오버 규칙이 엔티티, Kotlin 코드, SQL 에 나뉘어 있고 변경 감지와 네이티브 갱신에 의존해 영속 분리에서 가장 위험하다. 공통 규약은 I56 이 정했고 이 초안은 그 규약을 이 애그리거트에 적용한다.

## 하는 것

- [ ] 순수 규칙(임대·펜싱·핸드오버 판정)을 도메인 모델과 도메인 서비스로 옮기고 JPA 엔티티는 영속 모듈에 둔다. 읽기 전용 열(`insertable=false`)은 도메인 모델이 읽기만 하고 저장 매핑이 쓰지 않는다
- [ ] 조건부 갱신·네이티브 갱신(`@Modifying(clearAutomatically = true)` 포함)처럼 영속성 컨텍스트를 비우거나 건너뛰는 갱신 뒤에도 도메인 모델의 변경이 저장되는 흐름을 목록으로 만들고 명시 저장 또는 같은 의미의 흐름으로 바꾼다. 영속 의미(조건부 갱신, 읽기 전용 컬럼)는 영속 모듈에 그대로 둔다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다
- [ ] `harness/rules/architecture.md` 에는 I56 규약에서 녹음 세션이 더한 점만 반영한다

## 안 하는 것

- 다른 애그리거트 분리
- 규칙 변경

## 완료 기준

- [ ] I06 의 동작·동치성 테스트가 단언 줄을 바꾸지 않고 이전 전후 통과한다(테스트 diff 에 단언 변경이 없다)
- [ ] `build` 의 통합 테스트 컨텍스트가 기동한다(Spring Data 가 `@Query` JPQL 을 기동 시 검증한다)
- [ ] 변경 감지에 기대던 지점 목록과 각 처리 결과가 이슈에 기록돼 있다
- [ ] 마이그레이션 파일 변경이 0개다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-976 (heymoa-server#410, 프로젝트 브랜치 squash `8b585035`)

- `TranscriptionSession` 을 core 의 순수 도메인 모델(JPA 모름, 임대·펜싱·핸드오버 판정 메서드 유지, `restore(...)` 복원)로, persistence 에 `TranscriptionSessionEntity`(`AuditableJpaEntity` 상속, `from`/`toDomain`/`reflect`)를 두었다. 쓰기 전용 열(`insertable=false, updatable=false`)은 `reflect` 가 쓰지 않고, 조건부 UPDATE(`renewLease` 등)와 `@Modifying(clearAutomatically)` 는 persistence 에 그대로다. JPQL 엔티티 이름과 Q 클래스 참조를 고쳤다.
- 변경 감지에 기대던 지점을 모두 명시 `save` 로 바꿨다: `attach` 의 `activate`(예전 자동 flush 순서를 지키려 `findEarliestStartedAt` 앞에서 저장)·본체(넘겨받기 UPDATE 앞)·만료된 READY(`noRollbackFor` 라 예외 전에 저장), `sealAudio`·`resealClosed`·`complete`·`interrupt`, `InterruptOpenTranscriptionSessionHandler.interrupt`(봉인+중단 한 번에), `SettleTimedOutMeetingAudioHandler`. 프로덕션에서 `save` 반환값을 쓰는 곳은 `StartTranscriptionSessionService` 뿐이다. 테스트 준비 코드는 persistence testFixtures 의 `TranscriptionSessionStore` 한 곳으로 모았다.
- 초안과 달라진 점: 「순수 규칙을 도메인 서비스로 옮긴다」는 하지 않았다. 규칙이 이미 모델 메서드와 `OpenSessionTakeover`·`MeetingAxis` 에 있어 새 서비스는 이름만 바꾸는 이동이 되기 때문이다.
- 테스트 변경: 개명 1건 — `TranscriptionPersistenceBehaviorIT` 의 `save 없이 변경 감지로 세션과 회의의 변경이 커밋에 실린다` → `세션은 명시 저장하고 회의는 변경 감지로 두 변경이 커밋에 실린다`(세션이 명시 저장이라 제목이 거짓이 되어서이며 단언은 그대로). `CoreEntityOpenTest` 의 core 엔티티 목록에서 `TranscriptionSession` 을 뺐고, core 단위 테스트 2개(`TranscriptionSessionLifecycleHandlerTest`·`SettleTimedOutMeetingAudioHandlerTest`)에는 목 저장소에 `save` 스텁만 더했다.
- `harness/rules/architecture.md` 에 녹음 세션이 더한 세 점을 반영했다(쓰기 전용 열은 모델이 읽기만, 조건부 UPDATE 는 영속 모듈에 유지, 모델 변경 뒤 UPDATE 를 부를 때는 `save` 를 UPDATE 앞에).
- 검증: APP-959 위로 rebase 후 `clean spotlessCheck build` 3분 28초 통과. 계약 해시·리스너 처리 시점 동일, 테스트 감소 0·개명 1·추가 합계는 APP-949 2건 + 이 이슈 2건(`TranscriptionSessionRepositoryIT`). 마이그레이션 변경 0. `entity-declarations.txt` 1줄 삭제, 추가 0.
- 남은 위험: 낡은 스냅샷을 오래 들고 `save` 하면 그 사이 조건부 UPDATE 가 민 `leaseUntil`/`lastChunkAt` 을 되돌릴 수 있다(변경 감지 때도 같은 노출이었고, 서비스는 잠근 뒤 읽은 모델만 저장한다). `AuditableJpaEntity` 와 `AuditableEntity` 두 벌은 I46 까지 공존한다.

---
draftId: PRO-57-I39
title: 영속 분리 2 — 회의 · 노트 · 참여자 · 안건
repository: heymoa-server
dependsOn: [PRO-57-I38]
---

# PRO-57-I39 — 영속 분리 2 — 회의 · 노트 · 참여자 · 안건

## 배경

노트는 여러 도메인이 조회하는 중심 엔티티이고 잠금 순서 계약이 걸려 있다. 증명한 패턴을 노트·참여자·안건으로 확장한다.

## 하는 것

- [ ] 도메인 모델과 영속 매핑을 분리한다. 노트 잠금 변종(`NoteJpaRepository` 의 비관적 락)과 정렬 순서는 영속 모듈에 그대로 둔다
- [ ] `flush`·`refresh` 를 요구하는 포트(`NoteRepository`)와 그 호출(`EndMeetingService`, 감사 시각을 마이크로초로 되읽어 응답과 직후 GET 을 맞추는 목적)을, 도메인 모델과 엔티티가 분리된 뒤에도 같은 응답 값이 나오는 흐름으로 바꾼다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 다른 애그리거트 분리

## 완료 기준

- [ ] I06 의 노트 잠금 순서 테스트가 단언을 바꾸지 않고 통과한다
- [ ] 회의 종료 응답의 `updatedAt` 이 이어서 조회한 노트의 `updatedAt` 과 같다는 통합 테스트가 있고 통과한다
- [ ] 변경 감지에 기대던 지점 목록과 처리 결과가 이슈에 기록돼 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-978, heymoa-server PR #412(프로젝트 브랜치에 squash `410627e9`).

- `Note`·`NoteAgenda`·`NoteParticipant` 를 JPA 를 모르는 core 모델로, persistence 에 `NoteEntity`·`NoteAgendaEntity`·`NoteParticipantEntity` 를 뒀다(회의는 별도 엔티티가 아니라 `Note` 의 열이라 이 셋이 전부). 비관적 락과 `order by n.id` 는 persistence 에 그대로이고, JPQL 엔티티 이름과 다른 도메인 Dao 아홉 곳의 Q 타입을 고쳤다. `@QueryProjection` 은 persistence 의 `NoteParticipantRow`·`NoteRow`·`NoteRecordingMetricRow` 로 옮겼다.
- 변경 감지 의존 지점을 모두 명시 `save` 로 바꿨다(잠근 한 인스턴스를 바꾼 뒤 그것을 저장): `UpdateNoteService`·`UpdateNoteAgendaService`·`GuestLinkNoteAdapter`(`saveAll`)·`StartTranscriptionSessionService`·`InterruptOpenTranscriptionSessionHandler`(이벤트 발행 앞 한 번)·`SettleTimedOutMeetingAudioHandler`·`TranscriptionSessionLifecycleHandler`(만료된 READY 는 예외 전에 저장)·`EndMeetingService`(`saveAndRefresh`). 동기 리스너 `CreateDiarizationJobOnMeetingEnd` 가 읽는 값은 이벤트 발행 앞에서 저장하도록 순서를 지켰다.
- 초안과 달라진 점: 포트의 `flush()`/`refresh()` 를 지우고 `NoteRepository.saveAndRefresh` 하나로 합쳤다(저장·flush·DB 가 저장한 값 그대로 되읽은 모델 반환, 회의 종료만 사용, 트랜잭션 안에서만 호출 가능). 모델이 엔티티를 쥐지 않아 둘을 따로 부를 방법이 없어서다. 별도 「회의」 애그리거트는 만들지 않았다.
- 새 시험: `EndMeetingServiceIT` 「종료 응답의 갱신 시각은 직후 조회한 노트의 갱신 시각과 같다」, `NoteRepositoryIT` 3건(저장 시 id·감사 시각, 바꾼 모델은 저장해야 반영, 되읽은 감사 시각의 마이크로초 정밀도). `TranscriptionPersistenceBehaviorIT` 시험 이름 2개를 바꿨다(단언 그대로; 후자는 `save` 가 없으면 아무것도 검증하지 못해 저장을 더했다).
- 검증: 병합 직전 `clean spotlessCheck build` 3분 24초 통과. 계약 해시 동일, 리스너 동일, 인벤토리는 테스트 지원 빈 `noteStore` 한 줄만 증가, 테스트 감소 0, 마이그레이션 변경 0. 노트 잠금 순서 시험은 단언 변경 없이 통과. 허용 목록 `entity-declarations.txt` 3줄 삭제, 추가 0.
- 규칙 문서: `architecture.md` 에 「명시 저장에서 지켜야 하는 것 셋」을 더했고 `NoteSessionLock` KDoc 에 노트·세션 모두 명시 저장이라는 점과 이벤트 발행 앞에 저장한다는 점을 적었다.
- 위험: `save` 누락은 컴파일이 못 잡는다(새로 노트를 바꾸는 서비스는 바꾼 뒤 `save`, 동기 리스너가 읽는 값이면 발행 앞에 저장). 같은 행의 모델을 둘 들고 둘 다 저장하면 나중 `save` 가 앞의 변경을 되돌린다(지금 호출 흐름에는 없음). `AuditableJpaEntity` 와 `AuditableEntity` 두 벌은 I46 까지 공존한다.

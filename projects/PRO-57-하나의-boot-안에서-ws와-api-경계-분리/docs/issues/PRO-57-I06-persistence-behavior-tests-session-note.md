---
draftId: PRO-57-I06
title: 영속 동작 고정 테스트 — 전사 세션 · 전사 발화 · 노트
repository: heymoa-server
dependsOn: [PRO-57-I01]
---

# PRO-57-I06 — 영속 동작 고정 테스트 — 전사 세션 · 전사 발화 · 노트

## 배경

이 저장소는 낙관적 락 어노테이션을 쓰지 않고 조건부 갱신, 비관적 락, 읽기 전용 컬럼, 부분 갱신, 변경 감지에 의존한다. 전사 세션과 노트는 `save` 없이 변경 감지로 반영되는 경로, 네이티브 갱신 뒤 같은 트랜잭션의 상태, 노트 → 세션 잠금 순서에 의존하는데 이를 고정하는 테스트가 부족하다.

## 하는 것

- [ ] 먼저 이미 있는 영속 통합 테스트가 아래 동작을 어디까지 고정하는지 동작×테스트 표를 계획 폴더에 만들고 빈 칸만 새 테스트로 채운다
- [ ] 전사 세션의 소유권 펜싱(소유 에포크 조건 갱신), 핸드오버 기록(읽기 전용 컬럼을 네이티브 UPDATE 로만 쓰는 경로), 조건부 갱신, 네이티브 갱신 뒤 같은 트랜잭션 재조회(영속성 컨텍스트를 비우는 갱신과 비우지 않는 갱신을 구분)를 통합 테스트로 고정한다
- [ ] 노트와 세션을 노트 → 세션 순서로 잠그는 동작과 `save` 없이 커밋으로 반영되는 변경을 고정한다
- [ ] 전사 발화의 화자 갱신이 본문 컬럼을 다시 쓰지 않음을 고정한다
- [ ] SQL 과 Kotlin 에 복제된 규칙(리스 판정, 회의 축 길이)을 같은 입력으로 비교하는 기준 테스트를 둔다. 대응하는 SQL 쪽 위치를 먼저 찾아 표에 적는다

## 안 하는 것

- 엔티티 분리
- 규칙 이동

## 완료 기준

- [ ] 동작×테스트 표의 모든 칸이 기존 또는 신규 테스트 이름으로 채워져 있다
- [ ] 신규 테스트마다 대응 조건(소유권 조건, 읽기 전용 컬럼, 잠금 순서 등)을 일부러 지우면 실패함을 확인한 결과가 계획 폴더에 있다
- [ ] 동치성 기준 테스트가 두 구현을 같은 입력으로 비교한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-971 (heymoa-server#374, 프로젝트 브랜치 `48b1cf04`, 프로덕션 코드 변경 없음)

- 동작×테스트 표는 `docs/issues/APP-971-persistence-behavior-tests/plan.md`(heymoa-server)에 있다. 빈 칸만 새 테스트로 채웠고 새 파일은 2개다.
- 새 `TranscriptionPersistenceBehaviorIT` 10건(새 Spring 컨텍스트 없음)이 채운 칸: `renewLease` 의 `clearAutomatically` 유무에 따른 같은 트랜잭션 재조회 값 / `recordCaptureOriginIfAbsent` 가 컨텍스트를 비우지 않음 / 읽기 전용 넘기기 컬럼(`handover_*`)이 낡은 엔티티 저장에 덮이지 않음 / 조건부 UPDATE 조건별 0행 반환(`openHandover`·`closeHandover`·`acceptHandover`·`recordHandoverHeard`·`abandonHandover`·`recordCaptureOriginIfAbsent`) / 운영 `lockNoteThenSession` 이 노트 행을 먼저 잠그는 순서 / `save` 없는 변경 감지 반영과 롤백 시 미반영 / `@DynamicUpdate` 로 화자 갱신이 본문·토큰 열을 다시 쓰지 않음 / 회의 축 길이 SQL(`sumEndedDurationMs`)과 `MeetingAxis` 를 12개 입력으로 맞댄 동치성.
- 새로 쓰지 않은 것: 소유권 펜싱과 SQL/Kotlin 리스 판정(`isAbandoned` ↔ `findActiveAbandoned`)은 기존 테스트가 충분히 지킨다. 노트용 별도 파일은 두지 않았다(노트 쪽 잠금은 기존 `ReplaceNoteParticipantsServiceIT` 등이 동시성으로 지키고 노트 변경 감지만 새로 채움). `leaseHeld`·`isRecording`·`isReadyExpired` 는 SQL 사본이 없어 동치성 대상이 아니다.
- 일부러 지워 보기: `src/main` 의 조건 14개(`clearAutomatically` 유무 2, `insertable/updatable = false`, 조건부 UPDATE 조건 6, SQL 기본 레이트와 끊김 비교, `Note.meetingStatus` 읽기 전용화, `@DynamicUpdate`, 잠금 순서 뒤집기)를 하나씩 가해 돌렸고 의도한 테스트가 전부 실패했다. 롤백 테스트 1건은 지울 선언이 없어 빨개지지 않는다(`save` 없이 실리는 쪽의 대조군). 결과는 위 plan 문서에 있다.
- 검증: 프로젝트 브랜치 head(`bb032f73`) 위 rebase 후 `./gradlew spotlessCheck build` 통과(4분 3초). 계약 해시·리스너 처리 시점 동일, 테스트 감소 0, 허용 목록 변화 없음.
- 남은 위험: 잠금 순서 테스트는 `for update nowait` 프로브를 쓰고 55P03 을 `UncategorizedSQLException` 의 SQL 상태로 단언한다. 아주 느린 DB 에서는 막힌 쪽이 노트 행을 잡기 전에 프로브가 돌아 거짓 실패가 날 수 있다(반복 실행에서는 안 났다).

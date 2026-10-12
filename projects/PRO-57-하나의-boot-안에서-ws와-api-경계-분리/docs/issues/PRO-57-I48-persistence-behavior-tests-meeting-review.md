---
draftId: PRO-57-I48
title: 영속 동작 고정 테스트 — 회의 검토본
repository: heymoa-server
dependsOn: [PRO-57-I01]
---

# PRO-57-I48 — 영속 동작 고정 테스트 — 회의 검토본

## 배경

회의 검토본은 자식 컬렉션(cascade 저장, 고아 제거, 정렬, 조기 로딩)과, 낙관적 락 어노테이션이 아니라 손으로 쓴 버전 확인에 영속 의미를 둔다. JPA 매핑을 도메인 모델에서 떼는 I40 에서 가장 먼저 어긋날 수 있는 지점이다.

## 하는 것

- [ ] 먼저 이미 있는 검토본 영속 통합 테스트가 고정한 동작을 동작×테스트 표로 계획 폴더에 남기고 빈 칸만 새 테스트로 채운다
- [ ] 자식 컬렉션의 추가·삭제(고아 제거)·정렬·조기 로딩과 cascade 저장, 버전 불일치 거절을 통합 테스트로 고정한다

## 안 하는 것

- 엔티티 분리
- 규칙 이동

## 완료 기준

- [ ] 동작×테스트 표의 모든 칸이 기존 또는 신규 테스트 이름으로 채워져 있다
- [ ] 신규 테스트마다 고아 제거·정렬·버전 확인 조건을 일부러 지우면 실패함을 확인한 결과가 계획 폴더에 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-961

- 병합: 프로젝트 브랜치 커밋 `985f44ae`(프로덕션 코드·기존 테스트 변경 없음, 새 파일 2개). 동작×테스트 표는 heymoa-server `docs/issues/APP-961-persistence-behavior-tests-meeting-review/plan.md`.
- 한 일: 모든 칸을 기존 또는 신규 테스트 이름으로 채웠다(기존 테스트가 충분히 덮는 확정 뒤 동결·재전송·락 경합은 「없음(충분)」). 새 `MeetingReviewPersistenceBehaviorIT` 10건(`AbstractIntegrationTest` 한 벌, 새 컨텍스트 없음)이 고정한 동작: cascade 저장, 항목·인용·선택의 정렬, 트랜잭션 밖에서도 읽히는 조기 로딩, 항목 추가가 `save` 없이 커밋에 실림, 고아 제거, 수정 시 인용·선택 행 삭제와 판 증가, 검토본 삭제 시 하위 행 동반 삭제, 검토본 판 불일치 거절, 항목 판 불일치 거절, 확정 쪽(`ReadMeetingApprovalBasisHandler`) 판 불일치 거절.
- 일부러 지워 보기: 조건 12개(`orphanRemoval`, `@OrderBy`, EAGER→LAZY(검토본 항목·인용), `cascade`, `requireVersion`, 항목 판 비교, 확정 쪽 `requireVersion`, 인용·선택 정렬, `citations.clear()`, `revision++`)를 하나씩 지워 돌렸고 매번 의도한 테스트가 실패했다. 결과 표는 plan 에 있다.
- 검증: 프로젝트 브랜치 head(`ce527638`) 위 rebase 후 `./gradlew spotlessCheck build` 전체 통과(4분 21초). 계약 해시 동일, 테스트 목록 감소·FAILED 0건, 허용 목록 변화 없음. rebase 전 첫 전체 빌드에서 부하로 `TranscriptionDrainSchedulerTest`·`TranscriptionStreamHandlerMeetingAxisTest` 가 한 번씩 실패했으나 단독 3회와 전체 재실행은 통과했다(기존 불안정 테스트).
- 초안과 달라진 점: 없다.
- 남은 위험: 고아 제거 테스트는 리플렉션으로 `records` 필드를 이름으로 접근한다(도메인에 항목 삭제 메서드가 없고 만들면 프로덕션 변경이 되기 때문). 필드 이름이 바뀌면 깨지며 영속 분리(I40) 때 매핑 이동의 경보 역할을 한다. 검토본 삭제 테스트는 DB 의 `ON DELETE CASCADE` 가 JPA cascade 를 가려 JPA cascade REMOVE 자체가 아니라 결과(하위 행이 함께 사라짐)만 고정한다. `@Version` 이 없다는 사실 자체는 이후 낙관적 락 도입을 막지 않으려고 일부러 고정하지 않았다.

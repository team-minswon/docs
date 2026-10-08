---
draftId: PRO-57-I11
title: 노트 접근 확인의 프로젝트 의존 끊기 — 프로젝트 조회 포트
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I11 — 노트 접근 확인의 프로젝트 의존 끊기 — 프로젝트 조회 포트

## 배경

노트 접근 확인이 프로젝트 저장소·엔티티·예외를 직접 import 해 노트가 프로젝트를 거꾸로 의존한다. 같은 프로젝트 조회가 전사 지표(I12)와 분석 입력 조립(I14)에도 있어 이 포트가 둘의 공통 선행이다. 노트·워크스페이스 접근 확인을 부르는 쪽은 모두 위쪽 도메인이거나 순서 밖 도메인이라 허용 방향이고, 호출 측이 프로젝트에서 읽는 것은 엔티티 전체가 아니라 소수의 값이다.

## 하는 것

- [ ] 프로젝트 조회를 읽기 전용 포트로 올린다. 포트는 호출 측(노트 응답 조립, 전사 지표, 분석 입력 조립)이 읽는 값만 담은 값 객체를 반환하고 프로젝트 엔티티를 반환하지 않는다. 구현은 `project` 쪽에 둔다
- [ ] 노트 접근 확인의 읽기·잠금 변종이 반환하는 프로젝트 값을 포트 값으로 바꾼다. 노트를 먼저 잠그고 그다음 프로젝트를 읽는 순서는 그대로다
- [ ] 노트 응답 조립이 프로젝트 엔티티 대신 포트 값을 받게 한다
- [ ] `harness/rules/architecture.md` 가 인터페이스를 구현이 둘 이상일 때만 만들라고 적고 있으므로, 도메인 사이 후방 의존을 끊는 포트는 구현이 하나여도 둔다는 예외를 같은 PR 에서 적는다. 이 초안이 어긋나게 만드는 다른 규칙 문서 문장도 고친다

## 안 하는 것

- 노트·워크스페이스 접근 확인을 부르는 쪽의 변경(허용 방향이라 포트를 두지 않는다)
- 잠금 변종을 포트로 올리는 일(부르는 쪽이 모두 노트보다 위쪽 도메인이라 허용 방향이다)
- 전사 지표·분석 입력 조립의 전환(I12·I14 가 같은 포트를 쓴다)
- Querydsl 조인의 Q 클래스 import 해소와 영속 구현 위치 이동(영속 구현의 이전에서 다룬다)

## 완료 기준

- [ ] `rg -l 'import com[.]heymoa[.]project' src/main/kotlin/com/heymoa/note/application` 결과가 없다
- [ ] 경계 규칙 테스트(I04)의 허용 목록에서 노트 → 프로젝트의 application·dto 항목이 빠지고 영속 조회의 Q 클래스 항목만 남는다
- [ ] 노트 접근 확인을 쓰는 기존 단위·통합 테스트가 이동 전후 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

노트 접근 확인을 스텁하는 테스트가 반환 타입(프로젝트 엔티티)에 기대고 있어 스텁 값을 고쳐야 한다. 포트 값에 담을 항목은 착수 때 세 호출 측의 사용처를 다시 확인해 정한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-994, heymoa-server PR #369, 프로젝트 브랜치 squash `7f3c9992`(APP-984 위로 rebase 해 `architecture.md` 충돌을 풀고 전체 `./gradlew spotlessCheck build` 3분 44초 통과).

- 읽기 포트 `shared/application/ProjectReader.findById(id): ProjectView?` 와 값 객체 `shared/domain/ProjectView(id, workspaceId, name, approvalVersion)` 를 만들었다. 구현 `project/infra/persistence/ProjectReaderImpl` 은 엔티티를 읽어 값으로 옮기며 빈은 하나다. 값에 담은 항목은 세 호출 측 사용처를 확인해 정했다: 노트 응답 조립은 `workspaceId`·`name`, 전사 지표는 `workspaceId`, 분석 입력 조립은 `workspaceId`·`approvalVersion`.
- `NoteAccessHandler` 가 `ProjectReader` 를 쓰고 읽기·잠금 변종이 `ProjectView` 를 돌려주며(노트를 먼저 잠그고 그다음 프로젝트를 읽는 순서 불변), `NoteResult.from` 이 `ProjectView` 를 받는다. 스텁하던 테스트 5개는 스텁 값만 고쳤고 단언은 그대로다.
- `harness/rules/architecture.md` 에 「도메인 사이 후방 의존을 끊는 포트는 구현이 하나여도 둔다」 예외를 적었다.
- 완료 기준 `rg` 결과 없음. 후방 import 허용 목록 3줄 삭제(새 줄 0, 노트 → 프로젝트는 `q-join` 하나만 남음). 계약 해시·리스너 동일, 인벤토리는 새 빈 `projectReaderImpl` 한 줄만 추가(의도), 테스트는 늘어난 것만.
- 초안과 달라진 점은 없다. 잠금 변종 포트화·호출 측·전사 지표·분석 입력 조립 전환은 범위 밖이며 뒤의 I12(APP-943)·I14(APP-952)가 같은 포트로 옮겼다.
- 간헐 실패 2건이 계약 해시 생성용 전체 test 에서 한 번씩 났다(`TranscriptionDrainSchedulerTest` 는 단독 3회 통과, `AudioIngestHandlerTest` 는 이 이슈가 건드리지 않은 시간 의존 테스트이고 부하 중 한 번 실패). 전체 `build` 는 모두 통과했다.

---
draftId: PRO-57-I49
title: 후방 의존 해소 — 전사 조회의 화자 분리 합성 · 임시 참여자 연동
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I49 — 후방 의존 해소 — 전사 조회의 화자 분리 합성 · 임시 참여자 연동

## 배경

전사 조회가 화자 분리 조회 합성을 직접 호출하고(전사 → 화자 분리), 워크스페이스 임시 참여자 연동이 노트 참여 기록과 화자 지정 저장소를 직접 쓴다(워크스페이스 → 노트·화자 분리). 연동은 되돌릴 수 없고 회의 → 임시 참여자 잠금 순서와 옮기기 → 지우기 순서가 주석으로만 박혀 있다. 컨트롤러는 쪼개지 않고 유스케이스·포트 쪽에서 푼다.

## 하는 것

- [ ] 전사 조회가 화자 분리 값을 얻는 방식을 후방 호출 없이 푼다(전사 쪽이 소유하는 포트를 화자 분리가 구현하거나 합성을 위 도메인으로 올린다 — 방식은 spec)
- [ ] 임시 참여자 연동이 노트 참여 기록·화자 지정을 바꾸는 부분을 후방 호출 없이 푼다(워크스페이스 쪽 포트를 노트·화자 분리가 구현하거나 유스케이스를 위 도메인으로 올린다 — 방식은 spec). 한 트랜잭션, 옮기기 → 지우기 순서, 회의 → 임시 참여자 잠금 순서는 그대로 유지한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 연동 규칙·잠금 순서·트랜잭션 범위 변경
- 컨트롤러 클래스 분할과 엔드포인트·응답 계약 변경
- Querydsl 조인의 Q 클래스 import 해소(허용 목록에 별도 구분으로 남긴다)

## 완료 기준

- [ ] `rg -l 'import com[.]heymoa[.](note|diarization)' src/main/kotlin/com/heymoa/workspace/application` 와 `rg -l 'import com[.]heymoa[.]diarization' src/main/kotlin/com/heymoa/transcription/application` 결과가 없다
- [ ] 임시 참여자 연동·삭제의 기존 통합 테스트와 전사 조회 문서화 테스트가 이동 전후 같은 결과를 낸다
- [ ] 경계 규칙 테스트(I04)의 허용 목록에서 워크스페이스 → 노트·화자 분리, 전사 → 화자 분리의 application 항목이 빠지고 Q 클래스 항목만 남는다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

I04 가 정한 presentation 분류에 따라 완료 판정이 달라진다. 연동은 되돌릴 수 없어 잠금 순서·트랜잭션 범위가 바뀌면 사후에 고칠 방법이 없다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-967 (heymoa-server#383, 프로젝트 브랜치 `54e4cc1f`)

- 방식: A안 — 소유하는 쪽이 포트를 갖고 반대쪽이 구현한다. 연동은 되돌릴 수 없어 순서와 트랜잭션이 담긴 서비스 본문을 한 줄도 옮기지 않는 쪽이 안전하다고 판단했다(합성을 위 도메인으로 올리는 안은 본문 이동이 필요하다). 두 안 비교는 plan(`docs/issues/APP-967-transcript-read-and-guest-link-ports/plan.md`, heymoa-server)에 있다.
- 전사 쪽: `transcription/application/TranscriptDiarizationReader` 를 전사가 소유하고 `DiarizationViewHandler` 가 구현한다(생성자 그대로). `GetNoteTranscriptService` 가 이 포트를 받는다.
- 워크스페이스 쪽: `GuestLinkNotePort`·`GuestLinkSpeakerPort` 를 워크스페이스가 소유하고 구현은 `note/application/GuestLinkNoteAdapter`·`diarization/application/GuestLinkSpeakerAdapter` 다. `LinkWorkspaceGuestService`·`WorkspaceGuestLinkHandler` 가 포트를 받는다.
- 한 트랜잭션과 순서는 그대로다: 회의 잠금 → 임시 참여자 잠금 → 재판정 → 화자 옮기기 → 참여 기록 삭제와 flush → 주인 변경 → 임시 참여자 삭제. 어댑터는 트랜잭션을 열지 않는다. `WorkspaceGuestLinkHandlerTest` 는 목 대상만 바꿨고(`NoteRepository.findAllByIdInForUpdate` → `GuestLinkNotePort.lockNotes`) 횟수·순서 단언은 그대로다.
- 검증: 완료 기준의 두 `rg -l` 결과 없음. `backward-imports.txt` 5줄 삭제(연동 서비스 3·핸들러 1·전사 조회 1), 추가 0(남은 것은 Q 클래스 `q-join` 과 다른 이슈 몫). `LinkWorkspaceGuestServiceIT`·`WorkspaceGuestControllerDocsTest` 포함 전체 통과, 계약 해시 동일, 테스트 감소·개명 0. APP-957 위로 쌓아 `./gradlew spotlessCheck build` 통과(4분 22초). rebase 충돌 둘(`backward-imports.txt` 서로 다른 줄 삭제 → 둘 다 삭제, `architecture.md` 같은 줄 → 문장 합침)은 수동 해소했다.
- 인벤토리 차이: 새 빈 `guestLinkNoteAdapter`·`guestLinkSpeakerAdapter`(의도한 변경). 리스너 목록의 `@Order` 표기 차이는 APP-966 몫이다.
- 남은 일: `agentdelegation` 은 `DiarizationViewHandler` 구체 타입을 그대로 쓴다(동작 영향 없음, 포트 전환은 후속 이슈 몫). 초안과 달라진 점은 없다.

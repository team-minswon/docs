---
draftId: PRO-57-I12
title: 노트·전사의 후방 의존 해소 — 삭제 기여자 · 오디오 저장소 · 트래픽 분류
repository: heymoa-server
dependsOn: [PRO-57-I11]
---

# PRO-57-I12 — 노트·전사의 후방 의존 해소 — 삭제 기여자 · 오디오 저장소 · 트래픽 분류

## 배경

노트와 전사에 후방 호출이 남아 있다. 노트 삭제가 분석 요청 저장소로 요청 식별자를 모아 아웃박스 페이로드에 싣고(노트 → 분석), 노트 오디오 정리가 전사 패키지의 오디오 저장소 인터페이스를 쓰고(노트 → 전사), 전사 지표가 프로젝트 저장소로 워크스페이스를 찾는다(전사 → 프로젝트). 노트 삭제에는 같은 방향을 이미 푼 삭제 가드가 있다.

## 하는 것

- [ ] 노트 삭제가 분석 요청 식별자를 모으는 일을 삭제 가드와 같은 방식의 포트(노트 쪽이 소유, 분석 쪽이 구현)로 바꾼다. 같은 트랜잭션에서 부르고 가드 순서와 아웃박스 세 건의 페이로드(요청 식별자 예산·잘림 표시 포함)는 그대로다
- [ ] 여러 도메인이 쓰는 오디오 저장소 인터페이스를 공용 위치로 옮긴다. 이미 인터페이스이므로 새 포트를 만들지 않고 S3 구현의 위치와 동작은 그대로다
- [ ] 전사 지표가 프로젝트 저장소 대신 I11 의 프로젝트 조회 포트를 쓰게 한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 전사 조회의 화자 분리 합성과 임시 참여자 연동(I49)
- 노트의 화자 분리 설정 타입·예외 import 해소(타입 이동이라 I08)
- 노트가 전사 세션 값을 읽는 곳(I13)
- Querydsl 조인의 Q 클래스 import 해소
- 삭제 가드 순서와 아웃박스 이벤트 종류 변경

## 완료 기준

- [ ] `rg -l 'import com[.]heymoa[.](analysis|transcription)' src/main/kotlin/com/heymoa/note/application/DeleteNoteService.kt src/main/kotlin/com/heymoa/note/application/NoteAudioPurgeDispatcher.kt` 결과가 없다
- [ ] `rg -l 'import com[.]heymoa[.]project' src/main/kotlin/com/heymoa/transcription` 결과가 없다
- [ ] 노트 삭제의 단위·통합 테스트가 이동 전후 통과하고 삭제 가드 순서·아웃박스 세 건 페이로드 단언이 그대로다
- [ ] 경계 규칙 테스트(I04)의 허용 목록에서 노트 → 분석, 노트 → 전사(오디오 저장소), 전사 → 프로젝트 항목이 빠진다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-943, heymoa-server PR #371, 프로젝트 브랜치 `35689d73`.

- 노트 삭제가 분석 요청 식별자를 모으는 일을 `NoteDeletionContributor` 포트(노트 소유, 분석 구현)로 바꿨다. 가드 다음·삭제 전, 같은 트랜잭션에서 부른다. 가드 순서와 아웃박스 세 건 페이로드(예산·잘림 포함)는 그대로이고 `DeleteNoteServiceTest`·`DeleteNoteServiceIT` 단언도 무변경으로 통과했다.
- `AudioObjectStore` 를 `shared/application` 으로 `git mv` 했다. package·import 줄만 바뀌었고 S3 구현의 위치·동작은 그대로다.
- `TranscriptionMetrics` 가 `ProjectReader`(APP-994 의 포트)를 쓴다.
- 허용 목록 `backward-imports.txt` 에서 3줄 삭제, 추가 0. 완료 기준의 `rg` 두 건은 결과가 없다. `architecture.md` 의 포트 예외 문장과 `shared/application` 구조 줄을 고쳤다.
- `./gradlew spotlessCheck build` 통과(4분 34초). 계약 해시(openapi3 `2f7b0792…`, asyncapi `56b8892c…`)와 리스너 처리 시점 기준선은 같다. 인벤토리 beans 1268→1270(새 빈 `analysisRequestNoteDeletionContributor` 와 APP-994 의 `projectReaderImpl`)은 의도한 증가다.
- 초안과 달라진 점은 없다. 예산·잘림 계산은 노트 쪽 규칙이라 `DeleteNoteService` 에 남겼고 포트 반환형은 `List<String>` 하나다.
- 남은 일: `DeleteNoteService → diarization.DiarizationProperties` 는 I08 몫이라 허용 목록에 남았다가 I18(APP-974)에서 지웠다.
- 위험: `NoteDeletionContributor` 구현이 없는 조립이면 요청 식별자가 빈 목록이 되어 ai 가 느린 길로 찾는다. 지금은 분석이 항상 있어 문제가 없다.

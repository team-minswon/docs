# 분석이 끝난 노트는 삭제를 409 로 막기

> 검토본(`meeting_reviews`)이 있는 노트의 삭제를 `409 NOTE_ANALYZED` 「분석이 끝난 회의는 삭제할 수 없습니다.」로 거절한다. 지금은 FK 위반 500 이다. FK 를 고쳐 지우게 하는 것은 이번 범위가 아니다.

- 이슈: [APP-759](https://linear.app/minswon/issue/APP-759) (관련: [APP-711](../APP-711/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: `DELETE /v1/notes/{noteId}` 에 409 `NOTE_ANALYZED` 예시 추가(`contracts/specs/openapi3-server.yml`)
- 근거: heymoa-server PR #302 본문 · 이슈 본문
- 읽은 문서: docs `origin/main @ 744605a`, server `origin/dev @ 12027ce6`
- 구현: heymoa-server PR #302 (머지 `12027ce6`)

## 문제

노트 삭제는 두 갈래 CASCADE 로 번진다.

| 갈래 | 끝 |
|---|---|
| `notes → transcription_sessions → transcript_segments` | 발화 |
| `notes → meeting_reviews → meeting_review_items → meeting_review_item_citations` | 인용 |

`meeting_review_item_citations.segment_id → transcript_segments` FK 에만 `ON DELETE` 가 없다(`V20260910_0207__pro_34_meeting_results_and_project_knowledge.sql`). 발화 갈래가 먼저 돌면 인용이 남은 채 NO ACTION 검사에 걸려 `fk_meeting_review_item_citations_segment` 위반 500 이 난다. 09-10 부터 있던 결함이고 APP-711 이 만든 것은 아니다. 09-29 lab 시험에서 드러났고, 운영 7일 로그는 0건이다.

## 결정 (사용자 09-29)

- **일단 막는다.** 분석이 끝난 노트는 지우지 않는다.
- **판정은 검토본 존재 기준이다.** 인용 존재 기준을 고르지 않았다.
  - 검토본은 분석 성공 콜백(RELATIONS 성공 + 최신 요청)에서만 `CreateMeetingReviewHandler.ensure` 가 만든다. 인용은 검토 항목에만, 항목은 검토본에서만 나오므로 「인용 있음」⊂「검토본 있음」이다.
  - 인용 기준이면 사람이 항목을 더해 인용이 생기는 순간 같은 노트의 삭제 가능 여부가 바뀐다. 사용자에게 보이는 개념도 「분석이 끝난 회의」다.
  - 그 대가로 인용 없는 검토본만 가진 노트도 이제 409 다(이전엔 지워졌다).
- 분석을 요청만 했거나 실패한 노트(검토본 없음)는 지금처럼 204 로 지운다(APP-711 번짐 그대로).

## 설계

- 기존 포트 `NoteDeletionGuard` 의 새 구현 `AnalyzedNoteDeletionGuard`(analysis 모듈). note 모듈은 analysis 저장소를 새로 부르지 않는다.
- `DeleteNoteService` 가 가드 목록을 받는다. 순서:

| 순서 | 검사 | 오류 |
|---|---|---|
| — | 권한·잠금 → 기록 중 | 기존 |
| 1 | 승인 `ApprovedNoteDeletionGuard` `@Order(1)` | 409 `NOTE_APPROVED` |
| 2 | 분석 `AnalyzedNoteDeletionGuard` `@Order(2)` | 409 `NOTE_ANALYZED` |
| — | 아웃박스 → 삭제 | 204 |

승인된 회의는 검토본도 있으므로 더 구체적인 `NOTE_APPROVED` 가 먼저 나간다. 오류 코드 이름은 `NOTE_APPROVED` 관례를 따랐다.

## 남긴 것

- **FK `ON DELETE CASCADE` 는 삭제를 다시 열 때 고친다.** 분석 결과만 지우는 기능도 없다.
- `knowledge_relation_evidence` · `project_summary_statement_source_evidence` 도 발화 FK 에 `ON DELETE` 가 없다. 둘 다 승인에서 나오므로 승인 가드가 먼저 막는다고 본다 — **추정, 시험하지 않았다.**
- web 삭제 확인 창 문구(「스크립트와 요약, 챗봇 대화가 함께 사라집니다」)는 그대로 둔다. 409 는 전역 오류 토스트로 서버 문구를 보인다.

## 시험

| 단 | 무엇 |
|---|---|
| 빨강 먼저 | 진짜 DB ApiTest(인용 달린 검토본이 있는 노트 삭제)가 고치기 전 `Expected status code <409> but was <500>`, 로그에 FK 위반. `MeetingReviewServiceIT` 삭제 기대 시험 빨강. 고친 뒤 둘 다 초록 |
| 빌드 | `./gradlew spotlessCheck build` 2,292건 실패 0 |
| 계약 | `./gradlew clean openapi3` — docs 미러 대비 차이는 deleteNote 409 예시 `NOTE_ANALYZED` 8줄뿐 |

## 성공 기준

- [x] 분석 끝난 노트 삭제 → 409 · 행 그대로, 분석 전 노트 → 204
- [x] `./gradlew spotlessCheck build` 통과
- [x] 계약 미러(docs · web) 반영
- [x] 운영: 시험 워크스페이스의 분석 끝난 노트 삭제 → 409, 분석 전 노트 → 204

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 운영 반영: heymoa-server PR #302 `12027ce6` 가 td:62 로 나갔다(2026-09-29 20:48~20:57 KST). codex 검토에서 결함은 없었다.
- 운영 확인: 시험 워크스페이스에서 분석 끝난 노트 `0RRWR56SB5RXS` 삭제는 `409 NOTE_ANALYZED`, 분석 전 노트 `0RRWW8F8K5RZF` 는 204 였다. 배포 뒤 10분 server ERROR 는 0 이었다.
- 계약 미러: docs PR #126, web `04cf594`(dev·main).
- 남은 것: FK CASCADE(삭제를 다시 열 때), web 확인 창 문구, 승인 경로의 다른 FK 둘(미시험) — 위 「남긴 것」 그대로다.

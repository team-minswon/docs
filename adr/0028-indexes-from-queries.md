- 날짜: 2026-07-15 (근거: 문서 파일명 날짜)
- 상태: 유효
- 영역: server
- 관련 이슈: (번호 이전 시기)

## 요약

일반 인덱스는 실제 조회 코드의 필터·정렬을 근거로만 두고, 제약이 이미 만드는 인덱스는 중복으로 지운다. 운영 데이터가 없어 실행 계획으로 판단할 근거가 없으니, 남는 근거는 코드에 적힌 조회 조건뿐이다.

## 맥락

초기 스키마의 일반 인덱스가 실제 조회 조건·정렬과 어긋나 있었고, 유니크 제약과 컬럼 순서가 같은 중복 인덱스도 있었다. 아직 운영 데이터가 없어 실행 계획으로 무엇이 실제로 쓰이는지 판단할 근거가 없다. 인덱스를 놓고 판단할 재료는 조회 코드에 적힌 필터와 정렬뿐이다.

## 결정

인덱스를 조회 코드에 맞춘다.

- Project 목록은 `workspace_id` 필터 + `created_at DESC, id DESC` 정렬이므로 `idx_projects_workspace_created(workspace_id, created_at DESC, id DESC)`.
- Note 목록은 `project_id` 필터 + 같은 정렬이므로 기존 `idx_notes_project_created`를 유지.
- Note transcript는 세션의 `note_id` 필터 + `started_at ASC NULLS FIRST, id ASC` 순서이므로 `idx_transcription_sessions_note_started(note_id, started_at ASC NULLS FIRST, id ASC)`로 변경.
- `idx_transcript_segments_session_sequence`는 동일 컬럼 순서의 유니크 제약 `uk_transcript_segments_session_sequence`가 이미 조회와 유일성을 지원하므로 제거.
- 유니크 제약·기본 키가 만드는 인덱스와 동시성 불변식용 partial unique index는 유지.

그리고 제외 범위로 못박는다 — 「쿼리 실행 계획을 근거로 하지 않은 추가 인덱스 도입」은 하지 않는다.

## 대안

- 조회에 쓸 법한 컬럼에 미리 인덱스 걸기: 근거 없는 인덱스는 두지 않는다는 제외 범위로 배제.
- 중복 인덱스 방치: 유니크 제약이 이미 같은 일을 하므로 제거.

## 감수한 것

- 인덱스가 조회 코드에 묶였다. 목록의 정렬 정책을 바꾸면 인덱스도 같이 바꿔야 하고, 그 짝을 지키는 것은 Project/Note/Transcript QueryDao 통합 테스트뿐이다(「변경한 인덱스가 지원하는 조회 순서를 고정한다」).
- 지금 코드에 없는 조회는 전부 인덱스 없이 시작한다. 새 조회 경로가 생기면 느린 쿼리로 먼저 드러난다.
- 근거를 실행 계획이 아니라 코드로 삼았으므로, 실제 데이터 분포가 코드가 시사하는 것과 다르면 이 인덱스 선택은 틀릴 수 있다. 운영 데이터가 쌓인 뒤 재검토할 자리다.

# Web 삭제와 검토 응답 처리 경계

회의 삭제는 공용 NoteDeleteDialog에서 처리한다. 목록과 상세는 같은 확인창을 사용한다. 분석 진행 여부는 기존 생성 useGetAnalysisFlow로 확인하며 지역 다이얼로그 상태와 TanStack Query만 사용한다.

## 삭제 성공과 실패

Server의 DELETE 성공 뒤 대상 녹음을 해제하고 진행 중 목록 조회를 취소한다. 프로젝트·워크스페이스 목록의 대상 행과 대상 상세 쿼리를 제거하고, 목록과 프로젝트 연결 조회를 갱신한 뒤 화면을 닫는다. 삭제 실패에는 이 성공 처리를 실행하지 않는다.

RecordingProvider는 삭제한 noteId와 녹음 중 noteId가 같은 경우만 세션을 정리한다. 다른 회의 녹음은 유지한다. 회의가 이미 사라진 세션 조회 응답은 기존 없음 처리에서 대상 녹음을 해제한다.

독립 프로젝트 결정·할 일 상태는 변경하지 않는다. 관계 조회는 Server 응답을 표시하며 Web에서 대체 연결이나 AI 호출을 만들지 않는다.

## 공개 계약 호환

openapi3.yml과 Orval 생성물은 Server 공개 계약의 사본이다. Server 담당이 공개 경로와 도달 가능한 스키마를 대조했으며 전용 내부 재연결 API는 Web 생성 범위에 포함되지 않는다.

프로젝트 연결 selector는 meetingLinks와 conflicts에서 기존 표시 종류를 읽고 중복을 제거한다. 출처가 없는 프로젝트 결정은 텍스트로 표시하며 삭제된 회의로 이동하지 않는다.

기존 즉시 할 일 수정 후 APPLIED 저장 경로는 Server가 허용한다. 저장된 APPLY를 읽을 때는 확정 대기로 표시하고 확정된 포함 항목만 반영 완료로 표시한다. 저장 초안은 표시만 하며 새 편집 UX를 만들지 않는다.

## 검증 위치와 재현

Web 레포의 다음 검사를 실행한다.

- pnpm test:run
- pnpm verify
- pnpm test:e2e
- codex exec review --base origin/dev

삭제 상태·조회 실패·늦은 목록 응답은 components/notes/note-delete-dialog.test.tsx, 대상 녹음과 다른 녹음의 분리는 components/transcription/recording-provider.test.tsx, 관계 응답은 lib/notes/review/meeting-links.test.ts에서 확인한다. 검토 초안과 반영 이력은 components/notes/review/review-parts.test.tsx와 lib/notes/review/review-logic.test.ts에서 확인한다. 브라우저 삭제·승인 경로는 e2e/smoke.spec.ts와 e2e/meeting-review.spec.ts에 있다.

이 검사의 브라우저 API는 MSW다. 실제 Server DB 삭제·AI 의미판정 성공으로 세지 않는다. 기존 mock이 제공하지 않는 nullable 표본은 lib/mocks/nullable-coverage.test.ts의 미관측 사유로 남겼다. 컴포넌트의 저장 초안 표시는 검사했지만 실제 Server 승인으로 적용되는 전체 왕복을 대신하지 않는다.

최종 실행 결과와 Codex 리뷰 회차는 APP-1252 Linear 검증 댓글과 dev 대상 구현 PR에서 확인한다. 검증 중 help/content-style.test.tsx 종료 뒤 발생한 window 오류는 해당 파일 수정 없이 개별 검사와 전체 재실행으로 확인했으며 원인은 확정하지 않았다.

## 통합 경로

사용자의 최신 PR·마감 요청에 따라 기존 dev 기반 APP 브랜치에서 dev 대상으로 PR을 만들고 squash 병합한다. registry의 과거 PRO·PR 기본값과 다른 이번 승인 경로를 구현 plan에 기록했다. 새 PRO 경로를 만들지 않는다. 공동 docs main PR·병합은 AI 담당이 소유하며 Web는 이 APP-1252 prefix만 별도 ref로 전달한다. docs 병합 확인 뒤 구현 병합·이슈 종료·WT 정리를 수행하며 운영 배포는 포함하지 않는다.

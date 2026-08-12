# PRO-9 회의 삭제 기능 추가

> **무엇을 바꾸는가**: 만든 회의를 지울 수 없다 → 지우면 전사·요약·채팅·승인이 함께 사라진다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 (`DELETE /v1/notes/{noteId}`)
- 관련 ADR: note-delete-cascade

## 왜 지금

만든 회의를 지울 수 없다. 삭제 API도 회의 목록·상세의 진입점도 없다.
노트에 매달린 테이블이 전사 세션, 세그먼트, 분석 잡, 챗, 승인으로 여럿이다. 삭제 순서를 앱이 관리하면 새 테이블이 생길 때마다 빠뜨린다.
`agent_chat_approvals`는 `chat_id`가 개인·공유 두 챗 테이블을 가리키는 다형 참조라 FK 사슬로 닿지도 않는다.

## 시나리오

멤버가 회의 목록이나 상세에서 삭제를 고르면 확인 모달이 뜬다. 확인하면 그 회의와 전사, 요약, 채팅, 도구 승인이 함께 사라진다.
기록 중(`IN_PROGRESS`)인 회의는 409 `MEETING_IN_PROGRESS`로 막힌다. 중지(`PAUSED`)는 지울 수 있다. 여기서 막으면 중지한 채 잊힌 회의를 영영 못 지운다.
삭제는 되돌릴 수 없다. 휴지통이 없다.

## 흐름

web이 `DELETE /v1/notes/{noteId}`를 부르고, server가 `requireNoteMemberForUpdate`로 노트 행 락을 잡아 전사 세션 시작과 직렬화한다.
자식 정리는 서비스가 아니라 FK가 한다. V18이 노트 참조 FK 7개를 CASCADE로 바꾸고 `agent_chat_approvals`에 `note_id` FK와 `idx_agent_chats_note_id`를 새로 단다.
heymoa-ai에는 아무것도 보내지 않는다. 별도 Postgres의 임베딩, 분석 결과, LangGraph checkpoint는 server의 `notes`로 향하는 FK가 없어 CASCADE가 닿지 않는다.

## 하는 것

- `DELETE /v1/notes/{noteId}` — 워크스페이스 멤버 권한, `IN_PROGRESS`면 409, 성공은 204 (APP-335)
- V18: 노트 참조 FK 7개를 `ON DELETE CASCADE`로 전환하고 `agent_chat_approvals.note_id` FK를 신설
- 승인 등록을 두 챗 테이블 `UNION`에서 `SELECT`하는 `insertIfAbsent`로 바꿔 삭제와 경합하는 고아 등록을 FK가 거부하게 함
- 2단 깊이까지 실제로 내려가는지 보는 `NoteDeleteCascadeIT`
- 회의 목록·상세의 삭제 진입점과 확인 모달 (APP-336)

## 안 하는 것

- 소프트 삭제·휴지통 — 복구 UI 없는 논리 삭제는 조회 필터를 여섯 곳에 붙여야 하고 하나만 빠뜨려도 유출이다. 레포에 선례도 0건이다. 복구 요구가 실제로 들어오면 휴지통으로 승격한다.
- heymoa-ai의 전사·요약·대화 원문 삭제 — 지금 이벤트를 발행해도 받는 쪽이 없어 리스너 없는 이벤트만 남는다. 전달 수단과 수신 경로, 소급 sweep은 APP-334가 함께 정한다.
- 삭제된 회의의 승인 카드가 화면에 남는 문제 — APP-338로 남겼다.
- `DeleteProjectService`의 `ProjectHasNotesException` 완화 — 프로젝트를 지우며 회의를 통째로 날리는 것은 별개 결정이다.
- 워크스페이스 삭제 — `workspaces`를 참조하는 FK 6개에 CASCADE가 하나도 없다.

## 다 됐다고 판단하는 기준

노트 하나를 지우면 전사 세션, 세그먼트, 분석 잡, 챗, 챗 메시지, 승인까지 2단 깊이가 남지 않는다.
기록 중 삭제가 409로 막히고 중지 상태는 지워진다.
삭제가 도는 중 도착한 승인 등록이 FK 위반으로 거부되어 고아 행이 남지 않는다.
계약 미러(server 코드 → `openapi3-server.yml` → web `openapi3.yml` → orval)가 server 병합보다 먼저 갱신된다.

## 이슈

- APP-335
- APP-336

# 회의 참여자를 동시에 고치면 한쪽 변경과 화자 연결이 사라지는 문제 (server)

> 참여자 저장 두 API 가 「요청을 만든 화면이 본 목록」(`expectedUserIds` · `expectedGuestIds`)을 받고, 노트 잠금 안에서 지금 목록과 다르면 `409 NOTE_PARTICIPANTS_CONFLICT` 「참여자 목록이 그 사이 바뀌었습니다. 다시 읽은 뒤 저장해 주세요.」로 거절한다. 필드를 안 보내면 지금과 같다.

- 이슈: [APP-777](https://linear.app/minswon/issue/APP-777) (후속 web: [APP-778](https://linear.app/minswon/issue/APP-778), 관련: APP-490 · APP-493)
- 프로젝트: 없음(미분류). 원래 범위인 PRO-41 은 완료 상태라 다시 열지 않았다
- 영향받는 서비스: heymoa-server (web 은 APP-778)
- 계약 변경: `PUT /v1/notes/{noteId}/participants` 요청에 선택 필드 `expectedUserIds`, `PUT /v1/notes/{noteId}/participants/guests` 요청에 선택 필드 `expectedGuestIds`, 두 경로에 409 `NOTE_PARTICIPANTS_CONFLICT` 예시 (`contracts/specs/openapi3-server.yml`)
- 근거: APP-493 web 계획서 §2 「창은 완전히 안 닫힌다 … 서버가 부분 갱신이나 버전 토큰을 받아야」, server `ReplaceNoteParticipantsService` · `ReplaceNoteGuestParticipantsService`
- 읽은 문서: docs `origin/main @ 9439695`, server `origin/dev @ 198f5868`, web `origin/dev @ 04cf594`

## 문제

참여자 저장 API 둘은 받은 목록으로 **통째로 바꾼다**(저장은 차집합 — APP-480). 노트 행을 잠가 요청끼리 순서는 세우지만, 요청이 **어느 목록을 보고 만들어졌는지**는 확인하지 않는다. 그래서 이 순서로 값이 사라진다.

1. A 가 참여자 메뉴를 열고 y 를 끈다
2. 그 사이 B 가 z 를 추가해 저장한다
3. A 가 저장하면 A 의 목록에는 z 가 없으므로 z 가 지워진다
4. z 에 걸린 화자 연결도 `speaker_assignments.participant_id` 의 `ON DELETE CASCADE` 로 함께 지워진다

web 은 저장 직전 캐시 기준 3자 병합(`mergeDraft`)으로 창을 좁혀 두었지만, 캐시가 낡으면 그대로 덮는다. 원래 넣었던 동시성 IT 는 순서를 바꿔도 통과해서(「실패할 수 없는 시험」) APP-490 때 지웠다.

## 결정

- **값 자체를 비교한다(CAS).** 버전 열을 새로 두지 않는다.
  - `Note` 에 `@Version` 을 달지 않는다 — 제목·회의 상태·봉인 변경에도 버전이 올라 회의 중 가짜 409 가 나고, 정작 참여자(자식 행) 변경으로는 안 올라간다.
  - 저장하는 카운터도 두지 않는다 — 참여자를 바꾸는 경로가 여럿이고, 임시 참여자 삭제(`DeleteWorkspaceGuestService`)의 CASCADE 는 카운터를 올릴 수 없다. 값 비교는 어느 경로가 바꿨든 잡는다.
  - 선례: 검토본 `expectedReviewVersion` → 409 `MEETING_REVIEW_CONFLICT`. 계약을 헤더(`If-Match`)가 아니라 본문에 싣는 것도 이 선례를 따랐다.
- **목록을 둘로 나눈다** — web 이 두 PUT 을 병렬로 보내므로 토큰이 하나면 자기 요청끼리 409 가 난다.
- **비교는 노트 잠금 뒤에 한다.** 잠그기 전에 비교하면 줄 선 두 요청이 같은 옛 목록을 보고 둘 다 통과한다. 임시 참여자 경로는 참여자 행을 잠근 뒤 다시 읽은 값과 견주므로, 연동·삭제가 그 사이 바꾼 것도 잡힌다.
- **필드가 없으면 비교하지 않는다** — server 를 먼저 배포해도 지금 web 이 안 깨진다. web 이 값을 싣는 것은 APP-778.
- 오류 코드는 하나(`NOTE_PARTICIPANTS_CONFLICT`)다. 두 경로 모두 화면이 할 일이 같다(다시 읽고 내 변경만 얹어 한 번 더).
- **결과가 지금과 같은 요청은 통과시킨다** — 응답을 잃고 같은 본문을 다시 보낸 경우다. 덮을 것이 없으므로 409 를 낼 이유가 없다.
- **임시 참여자는 비교를 「모르는 임시 참여자」 404 검사보다 먼저 한다** — 낡은 화면이 그 사이 삭제된 사람을 실어 보내면 404 가 아니라 409 를 받아야 다시 읽고 맞출 수 있다.
- 문구는 원인을 「다른 사람」으로 단정하지 않는다 — 화자를 지정하면 본인 동작으로도 참여자가 자동으로 붙는다(`NoteParticipantJoinHandler`).

## 설계

| 자리 | 바뀐 것 |
|---|---|
| `NoteParticipantsRequest` · `NoteGuestParticipantsRequest` | 선택 필드 `expectedUserIds` · `expectedGuestIds` (`@Size(max = 200)`) |
| `ReplaceNoteParticipantsCommand` · `ReplaceNoteGuestParticipantsCommand` | 같은 필드, 기본 `null` |
| `ReplaceNoteParticipantsService` | `requireNoteProjectForUpdate` 로 노트를 잠그고 읽은 현재 계정 참여자 집합과 비교 |
| `ReplaceNoteGuestParticipantsService` | 임시 참여자 행을 잠근 뒤 다시 읽은 현재 집합과 비교 |
| `NoteParticipantsConflictException` → `AppErrorType.NOTE_PARTICIPANTS_CONFLICT` (409) | `GlobalExceptionHandler` 매핑 |

## 남긴 것

- **web 재시도 흐름은 [APP-778](../APP-778/spec.md)** — 409 면 노트를 다시 읽고 내가 켜고 끈 것만 최신 목록 위에 얹어(`mergeDraft(next, saved, fresh)`) 한 번만 재시도, 두 번째도 409 면 서버 문구로 알리고 멈춘다.
- 화자 「덮어쓰기 건수」 확인(web `note-archive.tsx`)에도 같은 종류의 틈이 있다 — 확인 창을 누르기 전에 남이 발화 단위 지정을 더하면 모른 채 지워진다. 다른 파일과 계약이라 이번 범위에서 뺐다.
- 노트 토픽(`/topic/notes/{id}`)에 참여자 변경 이벤트가 없다. 푸시를 더하면 창이 좁아질 뿐 닫히지는 않아 하지 않았다.

## 시험

| 단 | 무엇 |
|---|---|
| 잠금 경합 | `commitBehind` 로 A 가 노트 잠금을 쥔 동안 B 를 옛 `expected*` 로 줄 세우면, A 커밋 뒤 B 가 409 를 받고 A 의 변경이 남는다 — 계정·임시 참여자 둘 다 |
| 순차 | 남이 바꾼 뒤 옛 목록으로 저장하면 409 이고 남의 변경·화자 연결이 그대로다 / 본 목록이 지금과 같으면 그대로 바뀐다 / 같은 교체를 다시 보내도 409 가 아니다 / 삭제된 임시 참여자를 실어 보내면 404 가 아니라 409 다 |
| 빨강 확인 | 두 서비스의 비교를 일부러 끄면 위 충돌 시험 4건이 정확히 빨개지고 나머지 18건은 초록이다 |
| 계약 | DocsTest 두 개에 409 예시와 선택 필드 |
| 빌드 | `./gradlew spotlessCheck build` 2,334건 중 실패 1 — `DeleteNoteServiceIT` 의 시각 비교(기대 나노초 `…023035175Z`, 실제 마이크로초 `…023035Z`). 수정 전 dev `198f5868` 에서도 같은 컨테이너(eclipse-temurin:25, Linux)로 똑같이 실패해 이번 변경과 무관하다 — Linux JVM 시계가 나노초를 주고 DB 가 마이크로초로 자르기 때문으로 보인다(Mac 로컬에선 안 드러남) |
| 계약 | `./gradlew clean test --tests '*DocsTest' openapi3` — 위 무관한 실패를 피해 스니펫을 만드는 DocsTest 만 돌렸다. 미러 대비 이번 변경분 9덩어리만 옮겼고, dev 에는 있지만 미러에 아직 없는 APP-770(채팅 503 `AGENT_CHAT_AI_BUSY`) 6덩어리는 남의 몫이라 뺐다 |

## 성공 기준

- [x] 잠금 경합 시험이 비교를 빼면 실패하고, 넣으면 통과한다
- [x] `expected*` 를 안 보내는 기존 시험이 그대로 통과한다
- [x] `./gradlew spotlessCheck build` — 무관한 기존 실패 1건 외 통과(위 「빌드」)
- [x] 계약 미러(docs) 반영 — web 미러는 APP-778

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- PR: heymoa-server #309(dev `c5c64dea`), 계약 미러·spec docs #133(main `31650b2`) — docs 를 먼저 병합했다. 병합 순서는 docs #133 → server #309 → web [APP-778](../APP-778/spec.md). 미러에는 이 변경분만 옮겼고 경로 수는 74 그대로다.
- 리뷰: 레포 `code-review` skill 의 subagent 로 P1·P2 0건, P3 6건 중 5건 반영. `codex exec review` 는 기본 모델 `gpt-6.1-sol` 을 이 계정이 거절해 돌지 못했고, `-m gpt-6-sol review --base origin/dev` 로 다시 돌려 결함 0건이었다.
- 배포 뒤 확인할 것(운영 배포는 이 기록 시점에 아직): 참여자 저장이 평소처럼 200 이고, web 이 `expected*` 를 보내기 전에는 409 `NOTE_PARTICIPANTS_CONFLICT` 가 0건이어야 한다.
- 무관한 기존 결함 `DeleteNoteServiceIT`(Linux JVM 나노초 시계 vs DB 마이크로초 절삭)는 이슈로 다룰지 정하지 않았다.

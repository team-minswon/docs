# 변경 요청 표가 요청 내용을 보고 이벤트를 고르게 하고, 핵심 행동 일곱 개를 더한다

- 이슈: [APP-1072](https://linear.app/minswon/issue/APP-1072) — 관련 [APP-1034](https://linear.app/minswon/issue/APP-1034)(web 분석 이벤트 처음 도입) · [APP-1070](https://linear.app/minswon/issue/APP-1070)(이벤트 문서) · [APP-1071](https://linear.app/minswon/issue/APP-1071)(서버 이벤트)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md) — 이벤트 전체 목록과 속성은 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md) 3절
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. 이벤트 이름의 정본은 `lib/analytics/track.ts`다
- 읽은 코드: heymoa-web `4e83bb3` · `origin/dev @ 3934e2f`

## 무엇이 문제인가

- web은 서버 변경 요청이 성공하면 `MutationCache.onSuccess`(`lib/query/query-client.ts`) 한 곳에서 orval operationId를 이벤트로 바꾼다(APP-1034). 그 표 `MUTATION_EVENTS`는 API 계약(`openapi3.yml`)의 변경 요청 53개 가운데 12개만 담았다. web 이벤트는 모두 21개였다.
- [제품 지표](../../../../product/definition/metrics.md)가 다루는 사람의 행동 일곱 가지에 이벤트가 없었다. 관련 지표도 함께 적는다.
  - 화자 지정 — 「화자·텍스트 정정률」
  - 회의 정리 결과에 항목 추가 · 수정 — 「사람 수정률」
  - 챗봇 외부 실행 제안의 승인 · 거절 — 「승인 취소·수정률」
  - 할 일 완료
  - 「다시 분석」
  - AI 앱(MCP) 연결 회수 — 「위임 회수율」
  - Linear · GitHub 연동 끊기
- **표 모양으로는 일부를 담을 수 없었다.** 값이 operationId마다 이벤트 이름 하나뿐이고, 속성은 경로에 `workspaceId`가 있을 때의 `workspace_id`만 붙었다.
  - 화자 연결 요청은 「사람에게 잇기」와 「연결 지우기」가 같은 operationId다.
  - 할 일 수정은 상태를 완료로 바꾸는 것과 내용만 고치는 것이 같은 operationId다.
  - 승인인지 거절인지는 요청 본문에만 있다.

## 이렇게 만든다

### 표의 값을 넓힌다

- `MUTATION_EVENTS`는 operationId를 키로 두는 한 곳 그대로다. 값의 타입은 `MutationEvent`로 넓혔다. 값은 둘 중 하나다.
  - 이벤트 이름
  - 요청 변수를 받아 `[이벤트, 속성?]`을 돌려주는 함수. 함수가 `null`을 돌려주면 보내지 않는다.
- 요청 변수는 orval mutation 변수 그대로다. 경로 값(`workspaceId` · `noteId` 등)과 요청 본문(`data`)이 들어 있다. `bodyOf`가 본문을 꺼내고, 본문이 없으면 빈 객체를 준다.
- `trackMutation`이 값을 풀어 이벤트를 고른다. 변수에 `workspaceId`가 있으면 `workspace_id`를 함수가 준 속성과 합쳐 보낸다. 합친 속성이 비면 속성 없이 보낸다.
- `onTrack`의 듣는 쪽 시그니처를 `(event, properties?)`로 넓혔다. 이렇게 해야 단위 테스트가 속성까지 볼 수 있다. 지금 듣는 쪽은 온보딩 체크리스트(`use-onboarding-progress.ts`) 하나이고, 이벤트 이름만 쓴다.

### 더한 이벤트

이름은 `speaker_assigned` · `review_item_edited` · `tool_call_resolved` · `task_completed` · `analysis_requested` · `agent_disconnected` · `integration_disconnected`다. 이벤트마다 묶인 operationId와 속성은 분석 문서 3절 표에 있다. 거르는 규칙과 속성을 정하는 규칙은 아래와 같다.

- `speaker_assigned`: 본문의 `participantId` · `guestId` · `userId` 가운데 하나라도 있을 때만 센다. 셋 다 비어 있으면 세지 않는다. 연결 지우기와 「참석자 중에 없다」 확정이 이 경우다.
- `task_completed`: `updateProjectTask` 본문의 `taskStatus`가 `COMPLETED`일 때만 센다.
- `review_item_edited`: 항목 추가면 `action = created`, 수정이면 `action = updated`.
- `tool_call_resolved`: 본문의 `decision`(`APPROVED` · `REJECTED`)을 그대로 싣는다.
- `integration_disconnected`: 경로의 `provider`(`LINEAR` · `GITHUB`)를 싣는다. 연결 이벤트 `integration_connected`의 `provider`와 같은 대문자 값이다.
- `workspace_id`가 붙는 것은 경로에 `workspaceId`가 있는 `task_completed`와 `integration_disconnected`뿐이다. 나머지 요청의 경로에는 회의 · 채팅 · 위임 id만 있다.

일곱 개 모두 PostHog로만 보낸다. GA로 가는 이벤트(`login_started` · `desktop_download_clicked`)는 그대로다. 운영에서만 수집하고 「이용 통계 보내기」 거부를 따르는 것은 기존 `track()` 규칙과 같다.

### 속성의 기준

속성은 enum만 싣는다. `note_id` · `chat_id` · 승인 id · 위임 id 같은 새 식별자는 보내지 않는다. 개인정보 처리방침 7조가 적은 범위는 회원 · 워크스페이스 식별자와 사용한 기능이다. 이 범위를 넘지 않기 위해서다.

### 시험

`lib/analytics/track.test.ts`의 「요청 내용을 보고 보낼지와 속성을 정한다」가 요청 일곱 개를 넣고 이벤트 다섯 개가 나오는지 본다.

- 거르는 조건 두 가지를 본다. 화자 연결 지우기와 완료가 아닌 할 일 수정은 이벤트가 나오지 않아야 한다.
- 속성 세 가지를 본다. `workspace_id` 합치기, `decision`, `provider`다.
- `review_item_edited`와 `agent_disconnected`는 이 테스트가 직접 넣어 보지 않는다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 호출하는 화면마다 성공 콜백에서 `track()`을 부른다 | 이벤트를 내는 자리가 화면 수만큼 흩어진다. 같은 요청을 부르는 화면이 늘면 빠뜨리기 쉽다. APP-1034가 한 곳(`MutationCache.onSuccess`)으로 모은 구조를 깨지 않고, 표의 값만 함수까지 받게 넓혔다 |
| `note_id` · `chat_id`를 속성에 싣는다 | 회의 · 채팅 단위로 묶어 볼 수 있다. 그러나 처리방침 7조가 적지 않은 식별자다 |
| 화자 연결 지우기도 센다(`action` 속성으로 가른다) | 지우기와 「참석자 중에 없다」 확정은 요청 모양이 같아 가를 수 없다. 둘 다 세지 않는다 |

## 범위 밖

- 서버만 아는 사건. APP-1071이 맡는다.
- 화자 일괄 지정(`assignNoteSpeakers`). web이 아직 부르지 않는다.
- 나머지 변경 요청(회의 · 프로젝트 삭제, 멤버 내보내기 · 나가기, 참석자 편집, 알림 읽음 등). 지표에 새 사건이 필요해지면 표에 더한다. 목록은 분석 문서 3절 「이벤트로 바꾸지 않은 요청」에 있다.
- 지표 계산 자체. 이벤트는 사건 횟수만 준다. 정정률 · 수정률의 분모(확정 세그먼트, 검토한 결과)는 이벤트로 보내지 않는다.

## 어떻게 실패하나

- **`task_completed`가 더 많이 센다.** 이미 완료된 할 일의 내용만 고쳐도 다시 센다. 이 판단은 요청 본문을 보고 하는데, 요청 변수에는 바뀌기 전 상태가 없다. 상태가 실제로 바뀌었는지는 알 수 없다. 코드에 `ponytail` 주석으로 한계를 남겼다.
- **operationId가 바뀌면 조용히 끊긴다.** 계약에서 operationId 이름이 바뀌면 표의 키가 맞지 않아 이벤트가 나지 않는다. 타입 검사도 테스트도 잡지 못한다. PostHog에서 그 이벤트가 0으로 떨어지는 것으로만 보인다.
- **본문 필드 이름이 바뀌면 거르는 조건이 틀어진다.** `taskStatus` · `decision`이나 화자 id 필드가 해당한다. 테스트가 고정한 모양이 실제 요청과 달라도 테스트는 통과한다.
- 되돌리기: 브라우저 코드뿐이고 서버 데이터는 바뀌지 않는다. 이미 PostHog에 들어간 이벤트는 남는다.

## 열린 질문

- [ ] 운영 PostHog 「Activity」에 일곱 이벤트가 들어오는가. 아직 확인하지 않았다. 누군가 운영에서 그 행동을 해야 처음 나타난다. PostHog는 한 번 들어온 이벤트만 insight에서 고르게 해 준다.
- [ ] 일곱 이벤트를 어느 지표의 어떤 식에 쓸지. 아직 정하지 않았다. 「위임 회수율」은 `agent_disconnected`와 `agent_connected`로 셀 수 있어 보인다. 다만 `agent_connected`는 인가 동의와 위임 생성을 함께 센다.

## 다 됐다고 판단하는 기준

- [x] `AnalyticsEvent`에 이름이 28개 있다. `MUTATION_EVENTS`가 operationId 21개를 이벤트로 바꾼다.
- [x] 「요청 내용을 보고 보낼지와 속성을 정한다」가 통과한다. 화자 연결 지우기와 완료가 아닌 할 일 수정에는 이벤트가 나지 않는다.
- [x] 속성에 enum과 `workspace_id` 말고는 실리지 않는다.
- [ ] 운영 PostHog 「Activity」에서 일곱 가운데 하나 이상을 확인했다.

## 구현 기록

- 커밋: heymoa-web `4e83bb3`. dev에서 딴 브랜치의 커밋 `773c6cd`가 이 해시로 dev · main에 들어갔다. 바뀐 파일은 `lib/analytics/track.ts`와 `track.test.ts` 둘이다.
- 검증: 게이트 다섯 가지(단위 · lint · 타입 · 빌드 · e2e)를 통과했다. codex 리뷰는 1회였고 지적이 없었다.
- 이슈 본문과 달라진 것: 없다. 다만 이슈 완료 기준 「일곱 이벤트가 표대로 나가는 것을 단위 테스트가 지킨다」에 비해, 테스트가 직접 확인하는 것은 다섯이다.
- 문서: 이벤트 표를 docs#209(분석 문서 3절)에 옮겼다.
- 이후 바뀐 것: APP-1073(`d7b8b08`)이 계약에서 안건 편집 요청 셋(`createNoteAgenda` · `updateNoteAgenda` · `deleteNoteAgenda`)을 뺐다. 그래서 `origin/dev` 기준 변경 요청은 50개다. 표의 operationId 21개는 모두 그대로 있다.

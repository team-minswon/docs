# 서버가 돌려주기 시작하면 web 이 대신 하던 일을 걷는다

> [APP-685](../APP-685/spec.md) 가 응답과 이벤트에 값을 실으면, web 이 그 값을 얻으려 돌던 왕복·팬아웃·폴링·지어낸 값이 근거를 잃는다. 이 문서는 무엇이 죽고 무엇이 남는지를 가른다.

- 이슈: [APP-686](https://linear.app/minswon/issue/APP-686) · server 짝 [APP-685](https://linear.app/minswon/issue/APP-685)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 미러 갱신 + `pnpm orval` (정본은 server)
- 읽은 코드: web `25d658a` · server `4924b38b` · docs `origin/main @ 10e0b5d`
- 검증 기록: [2026-09-23 lab 검증과 배포 전 판단](../APP-685/docs/lab-verification-2026-09-23.md)

## 문제

설계와 근거는 [APP-685 spec](../APP-685/spec.md) 에 있다. 여기서는 web 쪽 파급만 적는다.

web 이 대신 하고 있는 일은 네 모양이다.

**왕복을 더 산다.** `useGetNote` → `projectId` → `useGetProject` 2단 폭포수가 화면 오른쪽 전부를 잠그고 회의 시작 버튼까지 잠근다. 담당 얼굴 하나 때문에 멤버·게스트 목록 둘을 더 구독한다.

**서버가 안 주는 단위를 조립한다.** 워크스페이스 화면이 프로젝트마다 팬아웃하고, 결과를 `flatMap` 한 뒤 **서버와 같은 규칙으로 다시 정렬**한다. 할 일은 `useQueries` 결과 배열의 **인덱스로 프로젝트를 대조해** 이름을 붙인다.

**값을 지어낸다.** 회의 길이를 브라우저 `Date.now()` 로 계산하고, 분석 재요청 뒤 다음 흐름 상태를 스스로 정해 캐시에 쓴다. 녹음 경과 시간은 `setElapsedMs(p => p + 1000)` 누적기라 백그라운드에서 뒤처진다.

**조용한 것을 폴링으로 메운다.** STOMP 구독 거절이 무음이라 30초 안전 폴링 셋, 추방이 무음이라 30초 하나, 전사 세션 종료 사유가 안 와서 3초 하나(`refetchIntervalInBackground: true`).

## 설계

### PR-W0 — 실시간 스키마를 forward-compatible 하게 (맨 처음)

`lib/notes/note-topic-protocol.ts` 와 `lib/transcription/protocol.ts` 의 zod 가 **전부 `strictObject`** 다. 서버가 이벤트에 필드를 더하면 옛 탭이 거부하는데, 거부의 결과가 두 채널에서 정반대다.

| 채널 | 실패 경로 | 결과 |
|---|---|---|
| 노트 토픽 | `try{}catch{}` 무음 삼킴 | 이벤트만 사라지고 안전 폴링으로 버틴다 |
| 전사 private queue | `onClose(1008)` + `close()` | **녹음 중인 세션이 끊긴다** |

알 수 없는 키를 거부하지 않게 바꾼다. **이것이 APP-685 의 S6·S7 을 배포 가능하게 만드는 선행 조건**이고, 없으면 전사 이벤트 필드 추가가 배포 창 동안 실제 녹음을 끊는다.

드리프트 탐지를 잃지만 server 의 `AsyncApiContractTest`·`AsyncApiMessageCoverageTest`(계약 선언 ↔ DocsTest 전수 대조)가 그쪽을 이미 강하게 지킨다. 지금 web 에는 `asyncapi.yml` 의 example 을 zod 로 파싱하는 테스트가 **없으므로**(`protocol.examples.test.ts` 는 손으로 쓴 example 을 본다) 잃는 것이 생각보다 적다.

### 죽는 것과 남는 것 — 경계가 헷갈리는 자리

| 자리 | 판정 |
|---|---|
| `assigneeImageOf` + 호출 3곳 | **죽는다.** `describeAssignee` 가 이미 `value.image` 를 읽고 null 이면 생성 얼굴로 떨어뜨린다 |
| `useAssigneeChoices` | **남는다.** 담당을 **고르는** 드롭다운의 후보 목록이고 사진과 무관하다 |
| `sortNotesByRecency` | **죽는다.** 팬아웃이 사라지면 근거를 잃는다. 타이브레이크가 `noteId` 내림차순이고 서버 `LIST_ORDER` 와 일치함을 확인했다 |
| `groupNotesByRecency` | **남는다.** 앱 시간대 날짜 키 그룹이라 서버가 못 정한다 |
| `finishedHere` | **남는다. 오히려 더 중요해진다** — 시작자 게이트가 사라지면 두 번째 멤버의 가로채기를 막는 유일한 앞단이다 |
| `resolvingOverrides` | **남는다.** 게스트 생성 잠금이 아니라 `overrideCountOf` 의 refetch 창을 막는 잠금이다 |
| 기한 그룹·`byDueThenContent` | **남는다.** `today` 가 클라이언트 시간대 날짜 키이고 정렬이 한국어 collation 이다 |
| 상태 탭 개수 | **남는다.** UI 가 셋을 **동시에** 보여줘 `?status=` 로 거르면 요청이 셋이 되거나 어차피 클라에서 센다 |
| `meeting-end` 뒤 프로젝트 노트 목록 무효화 | **남는다.** 응답은 노트 하나뿐인데 목록 항목이 상태·시간을 보여준다 |
| 낙관적 말풍선·`restoreComposer` | **남는다.** 세션 유무가 아니라 왕복 지연 때문이다 |
| `notification-bell` 단건 `markRead` | **남는다.** 초대 수락·거절이 그 알림을 읽음 처리하는 경로다 |

### 🔴 조용히 깨지는 것

`lib/tasks/task-groups.ts` 의 `isProjectTaskQueryKey` 가 **URL 정규식**(`/\/projects\/[^/]+\/tasks(\/|$)/`)이다. 새 키 `/v1/workspaces/{id}/tasks` 가 안 걸려 **회의 확정 후 할 일 목록 무효화가 에러도 경고도 없이 멈춘다.** 증상은 낡은 목록이 남는 것뿐이라 사람이 눈으로 봐야 잡힌다. **집계 조회를 쓰는 커밋과 같은 커밋에서 고친다.**

### 상태 코드는 안 깨지지만, 요청 스키마는 깨진다

orval 생성 클라이언트는 상태 코드로 분기하지 않는다 — `parseResponse` 가 `204` 만 「본문 없음」으로 특수 처리하고 나머지는 `response.ok` 로만 가른다. 생성 타입의 `status: 204` 는 컴파일 타임 전용이다.

→ **204 → 200 은 옛 web 을 안 깬다.** 단 범위 밖 셋(`note-delete-dialog`, `members-settings` 의 내보내기·나가기, `workspace-sidebar`)은 `status === 204` 를 직접 본다 — **헷갈려 같이 바꾸면 조용히 멈춘다.**

진짜 위험은 참여자 교체다. 요청 스키마가 바뀌므로 server 쪽이 `guestIds` 를 nullable 로 받는 것이 전제다.

### 함께 고칠 것 (같은 파일을 만지는 김에)

- `getInterruptedMessage(endReason: string)` 을 생성 타입으로 좁힌다. 지금 `string` 이라 exhaustive 가 죽었고 **남이 회의를 종료하면 `MEETING_ENDED` 가 오류 문구로 떨어진다** — 이건 APP-685 의 권한 변경으로 **더 자주 보이게 된다**.
- 화자 지정 뒤 무효화 목록에 검토본 키를 더한다. 지금 요약이 사용자를 스크립트로 보내 놓고 돌아오면 그대로다(한 줄).
- 확정 뒤 「할 일 N개 보기」 링크. 확정 다이얼로그가 개수를 예고까지 하는데 그 결과물로 안 데려간다.
- 권한이 열리면 참관 칩 조건을 `active || paused` 로 넓히고 삭제 버튼을 `ENDED`·`NOT_STARTED` 로 좁힌다 — 지금 PAUSED 에서 **멤버 누구나 안 끝난 회의를 영구 삭제**할 수 있다.
- 확정 확인창에 「되돌릴 수 없고 이 회의는 삭제도 막힌다」를 더한다. 권한이 열리면 확정이 선착순이 된다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| zod 를 그대로 두고 server 가 필드를 안 더한다 | 이벤트 payload 를 못 채우면 폴링 셋이 영구히 남는다 |
| private queue 만 loose 로 | 노트 토픽도 새 이벤트 타입이 오면 같은 경로를 탄다. 한 번에 바꾸는 편이 짧다 |
| `useAssigneeChoices` 까지 지운다 | 담당을 고르는 드롭다운이 후보 목록 없이 못 선다 |
| `?status=` 를 web 이 쓴다 | 세 탭 개수를 동시에 그려서 요청이 셋이 된다 |
| 무효화를 전부 `setQueryData` 로 | 할 일 수정은 `taskStatus` 로 묶음이 다시 갈리고 revisions 는 다른 리소스다. 응답 하나로 못 대체한다 |

## 테스트가 못 잡는 것

**목이 계약을 안 잡는다.** `meeting-end-dialog.test.tsx` 의 목은 `{mutate, isPending}` 만 흉내 내 상태 코드도 본문도 안 본다. 값만 흉내 내고 성질을 지운 목의 전형이라, 서버가 204 를 200 으로 바꿔도 초록이다.

**`isProjectTaskQueryKey` 회귀를 잡는 테스트가 필요하다.** 지금 `task-query-keys.test.ts` 가 옛 경로만 본다.

**구독 직후 catch-up 에는 수신 확인이 없다.** SUBSCRIBE 프레임을 보낸 뒤 broker 등록보다 REST 조회가 먼저 끝나면 그 사이 이벤트를 놓친다. 30초 안전 재조회 세 벌은 걷되, 성공 확인 또는 이벤트 replay 계약이 생기기 전까지 연결 중 60초마다 한 번 같은 catch-up 을 수행한다. 거절·연결 해제 때 타이머를 정리하고 재연결 시 중복 생성하지 않는다.

**orval 재생성은 348개 파일 diff 다.** `clean: ["./lib/api/generated"]` 라 통째로 재생성된다. operation 의 **tag 가 파일 위치를 결정**하므로(`Workspaces` 면 `workspaces/`, `Notes` 면 `notes/`) server 쪽에서 의도적으로 골라야 import 경로가 안 흔들린다.

## 미결

- `meeting-end` 뒤 `getLatestAnalysis` 무효화가 필요한지. 종료가 구형 분석 결과를 동기적으로 바꾸지 않아 지울 근거가 있지만 이번 소관이 아니다.
- ENDED 노트에 소켓을 여는 결정 — 지난 노트 탭마다 연결이 서고 2대 배포 때 전부 재연결한다는 **기존 판단을 뒤집는 것**이다. 100 상한(노트당)과는 안 부딪치지만 서버 전체 WS 연결 수로 다시 재야 한다.

## 앞선 web 수정 (APP-678 · APP-679)

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- [APP-679](https://linear.app/minswon/issue/APP-679) — 노트를 누르면 server prefetch(`getNote`·`getNoteTranscript`·`getProject`)가 끝날 때까지 이전 화면에 머물렀다. 노트 라우트에 `loading.tsx` 가 없어 Next App Router 가 내비게이션을 server 에서 막았다. heymoa-web `25d658a`(main, 2026-09-22)가 `lib/workspace/prefetch.ts` 에서 전사를 기다리지 않게 했다 — 노트 본체만 기다리고 전사는 클라이언트가 스켈레톤을 보이며 받는다. `loading.tsx` 는 일부러 안 넣었다: `searchParams` 를 못 읽어 탭에 따라 사이드/전체 스켈레톤을 못 가른다. 탭 전환은 원래 `window.history.replaceState` 로 즉시였고 막힌 것은 라우트 진입뿐이었다. `getProject` 순차 조회는 그때 안 건드렸다.
- [APP-678](https://linear.app/minswon/issue/APP-678) — 담당 칸이 계정 사진 대신 생성된 얼굴을 그렸다. `useAssigneeChoices` 가 `member.image` 를 버리고 `assignee-cell` 이 `PersonAvatar` 에 `image` 를 안 넘겼다. heymoa-web `62578b4`(main, 2026-09-22)가 `AssigneeValue`·`AssigneeChoice`·`AssigneeView` 에 `image` 를 싣고 사진 찾기를 `assigneeImageOf()` 하나로 모아 `assignee-cell`·`suggestion-row`·`task-history-sheet` 세 자리가 쓰게 했다. 뒤의 둘이 빠진 것은 codex P2 가 잡았다. 이 `assigneeImageOf` 가 위 「죽는 것과 남는 것」 표에서 지우는 대상이다.
- 두 커밋 모두 단위 1,650·e2e 69·lint·typecheck·build 초록, codex 지적 0.

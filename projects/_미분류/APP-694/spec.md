# 녹음 중 회의 종료 거절

> 녹음 중인 회의는 아무도 종료하지 못하고, 녹음자가 중지한 뒤(또는 녹음이 끊겨 중지된 뒤)에만 멤버 누구나 종료한다. 녹음자 브라우저에 남은 마지막 조각이 남의 종료로 잘리지 않는다.

- 이슈: [APP-694](https://linear.app/minswon/issue/APP-694)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (후속 web 버튼 비활성은 APP-695)
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 `POST /v1/notes/{noteId}/meeting-end` 에 409 `MEETING_RECORDING` 이 는다
- 근거 계약·ADR: 없음
- 앞선 설계: [APP-685 spec](../APP-685/spec.md) (종료 409 를 봉인으로 바꾼 결정, `docs/app-685/계약-정비` 브랜치)
- 읽은 문서: docs `origin/main @ d88756e` · server `origin/dev @ 3eed21b6`

## 문제

- `EndMeetingService` 는 `IN_PROGRESS` 회의도 종료한다. 녹음자가 아닌 멤버가 끝내면 `OpenTranscriptionSessionCleanupHandler.interruptOpenSession` 이 ACTIVE 세션을 닫고 `InterruptOpenTranscriptionSessionHandler` 가 노트를 `RecordingSeal.TRUNCATED` 로 봉인한다. 녹음자 브라우저가 아직 보내지 못한 마지막 조각이 사라지고 회의록에 「기록이 끝까지 저장되지 못했습니다」가 뜬다. lab QA S1 에서 재현됐다.
- 중지(STOMP `stop`)는 세션 주인만 한다(`NotSessionOwnerException`). 종료만 누구나 되어서 「녹음 중에는 녹음자 외 아무도 멈추지 못한다」가 성립하지 않는다.
- 시작·재개(`StartTranscriptionSessionService`)는 READY 세션을 만드는 순간 노트를 `IN_PROGRESS` 로 올린다. 그래서 「`PAUSED` 인데 READY 세션이 있다」는 정상 흐름에 없다. 대신 **시작을 누르고 소켓을 못 붙인 채 떠난 회의**는 만료된 READY 세션을 둔 채 `IN_PROGRESS` 로 남는다. 워치독(`CloseStaleTranscriptionSessionsService`)은 ACTIVE 만 걷는다. `InternalTranscriptSyncQueryDao` 주석이 같은 사실을 적고 있다.

## 설계

`EndMeetingService` 가 노트를 잠근 뒤, 기존 `NOT_STARTED`·`ENDED` 거절 다음에 **녹음 중인지** 본다. 녹음 중이면 `MeetingRecordingException` 을 던지고 아무것도 바꾸지 않는다.

녹음 중의 정의는 `meetingStatus == IN_PROGRESS` 이면서 **살아 있는 열린 세션**이 있는 것이다.

| 노트 | 열린 세션 | 판정 |
|---|---|---|
| `IN_PROGRESS` | ACTIVE (조각이 끊긴 stale 포함) | 거절 — stale 은 워치독이 `PAUSED` 로 돌린다 |
| `IN_PROGRESS` | READY, 만료 전 | 거절 — 소켓이 붙는 중이다 |
| `IN_PROGRESS` | READY, 만료(`TranscriptionSession.isReadyExpired`) | 종료 — 아무것도 녹음하지 않는다. 세션은 종료 경로가 닫는다 |
| `IN_PROGRESS` | 없음 | 종료 — 녹음하는 것이 없다 |
| `PAUSED` | — | 종료. 멤버 누구나, 시작자 검사 없음 |

- 오류는 `AppErrorType.MEETING_RECORDING` (409, 「기록 중인 회의는 중지한 뒤 종료할 수 있습니다.」). `GlobalExceptionHandler` 가 삭제의 `MEETING_IN_PROGRESS` 와 같은 방식으로 매핑한다. 코드 이름을 따로 두는 이유는 삭제와 종료가 화면에서 다른 안내를 내기 때문이다.
- 판정은 열린 세션을 조회하는 `OpenTranscriptionSessionCleanupHandler` 에 둔다. 잠금 순서(노트 → 세션)는 종료 경로와 같다.
- 종료 경로의 열린 세션 정리(`interruptOpenSession`)는 남긴다. 이제 거기 도달하는 세션은 만료된 READY 뿐이고, 봉인이나 정지 이벤트를 남기지 않는다.
- 녹음자가 중지하면 `TranscriptionSessionLifecycleHandler.complete` 가, 소켓이 끊기면 `TranscriptionStreamHandler.disconnect` → `interrupt` 가, 조각이 끊기면 워치독이 노트를 `PAUSED` 로 돌린다. 세 경로 모두 봉인은 스트림(`sealAudio`)이나 워치독이 이미 남긴다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 종료 요청 때 서버가 녹음자에게 중지를 시키고 마지막 조각을 기다린다 | server·web·WebSocket 계약을 모두 바꿔야 한다. 녹음자 브라우저가 죽었으면 기다림이 끝나지 않는다 |
| 세션 주인(녹음자)만 녹음 중 종료를 허용한다 | 녹음자도 `stop` 없이 끝내면 같은 이유로 `TRUNCATED` 다. 녹음자 화면은 중지 뒤 종료를 이미 한다 |
| `IN_PROGRESS` 면 무조건 거절한다 | 만료된 READY 를 둔 회의가 아무도 끝내지 못하는 채로 남는다. 워치독은 READY 를 걷지 않고 삭제도 `IN_PROGRESS` 를 막는다 |
| APP-685 이전처럼 ACTIVE 세션 유무로 거절한다 | READY(연결 중)를 놓친다. 연결되는 순간 녹음이 시작되는데 종료가 먼저 지나간다 |

## 범위 밖

- web 종료 버튼 비활성·안내 문구 — APP-695.
- 워치독·기동 복구·정산 경로(`CloseStaleTranscriptionSessionsService`, `SettleTimedOutMeetingAudioHandler`)의 `TRUNCATED` 봉인 — 브라우저가 죽은 경우라 그대로 맞다.
- 종료 뒤 봉인 정산(`MEETING_ENDED` 로 닫힌 미봉인 세션)은 이제 새로 생기지 않지만, 배포 전에 닫힌 행을 처리해야 하므로 지우지 않는다.
- 만료된 READY 를 워치독이 걷게 하는 일 — 종료가 그 회의를 끝낼 수 있으면 갇히지 않는다.

## 실패와 되돌리기

- 감지: 거절은 409 `MEETING_RECORDING` 응답과 `GlobalExceptionHandler` 의 경고 로그로 보인다. web 이 아직 APP-695 전이면 녹음 중 종료 버튼이 오류 토스트를 낸다 — 의도한 동작이다.
- 위험: 녹음자가 사라졌는데 노트가 `IN_PROGRESS` 로 남는 다른 경로가 있으면 그 회의는 워치독이 돌 때까지 종료되지 않는다. ACTIVE 는 `transcription.watchdog.stale-after` 안에 풀린다.
- 되돌리기: 판정 한 줄을 지우면 이전 동작으로 돌아간다. 데이터 스키마 변경이 없어 못 되돌리는 지점이 없다.

## 열린 질문

없습니다.

## 성공 기준

- [x] ACTIVE 세션이 있는 `IN_PROGRESS` 노트에 `meeting-end` 를 부르면 시작자·다른 멤버 모두 409 `MEETING_RECORDING` 이고 노트 상태·종료 시각·세션 상태가 그대로다.
- [x] 녹음자가 중지(`complete`)한 뒤 다른 멤버가 종료하면 200 이고 `recordingSeal` 이 `COMPLETE` 다.
- [x] 녹음자 소켓이 끊겨(`CLIENT_DISCONNECTED`) 노트가 `PAUSED` 가 된 뒤 다른 멤버가 종료할 수 있다.
- [x] 만료된 READY 세션만 둔 `IN_PROGRESS` 노트는 종료되고 그 세션이 닫힌다.
- [x] `./gradlew spotlessCheck build` 가 통과하고 REST Docs 에 `endMeeting_MeetingRecordingException` 409 가 찍힌다.

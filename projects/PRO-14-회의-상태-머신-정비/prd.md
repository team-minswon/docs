# PRO-14 회의 상태 머신 정비

> **무엇을 바꾸는가**: 회의 상태가 화면·계약·서버에서 서로 어긋난다 → 하나의 상태 흐름으로 맞춘다

- 닿는 곳: server · web
- 계약 변경: 있음 — `meeting-pause`·`meeting-resume`를 더했다가 지우고(34경로 → 32경로), `MeetingStatus` enum과 노트 응답의 시간 필드가 바뀐다
- 관련 ADR: note-list-computed-fields-and-cursor · transcription-session-has-paused-state · recorded-duration-computed-by-server · contract-first-drop-client-only-features · three-state-meeting-status · drop-meeting-paused · deploy-order-over-shims · session-driven-meeting-state · measured-session-limits · expose-domain-enums

## 왜 지금

회의에 멈춤이 둘이다 — 레코더 독의 녹음 중지와 회의 `PAUSED`. 실질 차이는 공유 챗봇이 닫히느냐 하나뿐인데,
그 하나가 쉬는 시간의 "방금 나온 얘기 정리해 줘"를 막는다. 사용자가 "겹치는 기능이 생긴 건가? 심지어 따로 노는 것 같다"고 제보했다.
종료된 회의에서 녹음이 다시 시작되고, side 뷰에는 회의 조작이 없어 녹음을 시작만 하고 종료를 못 한다.
목록과 상세는 `meetingStartedAt`부터 현재까지를 계속 세어 중지 뒤에도 수백~수천 분을 `진행 중`으로 표시한다.

## 시나리오

노트를 만들면 `시작 전`이고 녹음이 저절로 돌지 않는다. 레코더 독에서 시작하면 `기록 중`, 중지하면 `중지됨`이 되고 경과 시간이 그 자리에 멈춘다.
다시 시작하면 이어서 세고, 쉬는 시간은 기록 시간에 더해지지 않는다.
상단바에는 `회의 종료` 하나만 남고, 종료하면 상태와 시간이 고정된 뒤 요약 분석이 돈다.
같은 상태와 같은 시간을 목록·full·side에서, 시작자와 뷰어가, 새 탭과 새로고침에서 똑같이 본다.

## 흐름

web의 레코더 독이 전사 세션을 열고 닫으면 server가 그 전이로 회의 상태를 함께 바꾼다. 별도 pause/resume 명령을 두지 않는다.
server는 기존 `recording.started`·`recording.stopped` 실시간 이벤트를 REST 재조회 신호로 재사용한다. web은 서버가 준 상태만 그린다.
직접 종료는 web이 현재 전사 세션을 먼저 안전하게 닫고 서버의 중지 상태를 확인한 뒤 종료를 이어 부른다. 사용자 확인은 한 번이다.
배포는 server가 먼저다. web을 먼저 올리면 기존 `PAUSED` 노트가 배포 창 내내 교착된다.

## 하는 것

- `MeetingStatus`를 IN_PROGRESS/PAUSED/ENDED 3-상태로 넓히고 중지, 재개, 종료를 회의 시작자 단독 조작으로 둔다. ACTIVE 판정은 `Note.isMeetingActive()` 하나에 캡슐화한다 (APP-120)
- 그 축을 다시 걷어낸다. `PAUSED` enum과 `meeting-pause`·`meeting-resume`를 계약, API, 도메인에서 지우고 갇힌 노트를 V16 백필로 되돌린다 (APP-218)
- web에서 중지·재개 UI와 `paused` 파생 상태를 없애고 상단바를 `회의 종료` 하나로 줄인다 (APP-219)
- 종료된 회의에서 녹음이 다시 시작되는 것을 막고(APP-214), 녹음 조작을 full·side 공통 `RecordingDock` 한 곳에 모은다(APP-220)
- 상태를 전사 세션에서 유도해 `NOT_STARTED → IN_PROGRESS ↔ PAUSED → ENDED`로 다시 세우고 기록 시간을 활성 구간의 합으로만 센다 (APP-288)

## 안 하는 것

- 전사 REST 2경로와 `end-meeting`은 지우지 않는다. 전사 REST는 WebSocket만으로 대체할 수 없다. `end-meeting`은 요약 분석의 유일한 트리거다 (APP-218)
- `TranscriptionSessionEndReason.MEETING_PAUSED`는 남긴다. 과거 세션 조회에 여전히 나오므로 새로 생산되지 않는 legacy 값으로 계약에 둔다
- 계약 호환 shim을 만들지 않는다. `deriveMeetingPhase`에 관용 분기를 넣는 대신 server-first 배포 순서로 푼다 (APP-219)
- 브라우저 로컬 추론으로 만든 가짜 `PAUSED`와 전사 세션과 중복되는 pause/resume REST를 다시 만들지 않는다. 제거한 이중 상태축이 되살아난다 (APP-288)
- 노트 목록 응답에 `meetingStatus`를 더해 상태 배지를 다는 일(APP-159)은 Canceled로 닫혔다

## 다 됐다고 판단하는 기준

- 상단바에 `회의 종료`만 있고 `중지`·`재개`가 0개다. `openapi3.yml`이 32경로로 줄고 `lib/api/generated/meeting/`이 사라진다
- `PAUSED` 행이 남지 않고 경로가 404라 새로 생기지도 않는다
- 중지한 회의가 `진행 중`으로 표시되지 않고 쉬는 시간이 기록 시간에 더해지지 않는다
- 목록·full·side에서, 시작자와 뷰어가, 새 탭과 새로고침에서 같은 상태와 같은 시간을 본다
- side에서도 녹음을 시작·재개·중지할 수 있고 레코더 독이 항상 보인다

## 이슈

- APP-120
- APP-214
- APP-218
- APP-219
- APP-220
- APP-288

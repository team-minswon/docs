- 날짜: 2026-07-29 (근거: APP-288 완료일 · 판단 기록 D-02~D-04)
- 상태: 유효
- 영역: contract · server · web
- 관련 이슈: APP-218, APP-220, APP-288

## 요약
PAUSED를 없앤 뒤 노트의 시작·중지·재개·종료를 전사 세션과 정합화해야 했다. 동시에 side 뷰에서는 게이트 때문에 녹음을 중지할 방법이 없는 조작 불가 화면이 확인됐다. PAUSED 전용 REST·실시간 이벤트를 새로 만들지 않고 기존 전사 세션 start/stop이 회의 상태도 바꾸게 한다. 별도 명령은 제거한 이중 상태축을 되살린다. 녹음 조작은 full·side 공통 `RecordingDock` 한 곳에만 둔다.

## 맥락
PAUSED를 없앤 뒤(APP-218) "노트의 시작·중지·재개·종료"를 전사 세션과 정합화해야 했다. 동시에 side 뷰에서는 `view === "full"` 게이트 때문에 로컬 녹음을 중지할 방법이 없는 조작 불가 화면이 실제로 확인됐다(APP-220).

## 결정
- PAUSED 전용 REST·실시간 이벤트를 추가하지 않는다. 기존 전사 세션 start/stop이 회의 상태도 바꾸고, 기존 `recording.started`/`recording.stopped`를 REST 재조회 신호로 재사용한다. 별도 명령은 APP-218에서 제거한 이중 상태축을 되살린다.
- 녹음 start/stop/resume은 full·side 공통 `RecordingDock` **한 곳**에 두고, 상단 바는 서버 상태·누적 시간·최종 「회의 종료」만 맡는다.
- `activeSessionStartedAt`은 실제 ACTIVE 전환 시각만 뜻한다. READY 연결 대기(권한·연결 지연)는 기록 시간에서 뺀다.

## 대안
- `meeting.paused` topic 이벤트 / pause·resume REST 신설: 상태축이 다시 둘이 된다.
- side에서 dock 숨김 또는 상단과 dock에 같은 명령 중복: 하나는 조작 불가를 남기고 하나는 진실이 둘이 된다.
- 세션 생성 시각부터 타이머 시작: 연결 지연까지 회의 시간에 섞인다.

## 감수한 것
전사 세션 start/stop이 회의 상태 변경까지 겸해 하나의 명령이 두 가지 일을 하게 됐다 — 회의 상태만 바꾸고 싶은 경우가 생기면 표현할 방법이 없다. 실시간 알림은 기존 `recording.started`/`recording.stopped`를 재조회 신호로 재사용하므로 그 이벤트가 사라지거나 이름이 바뀌면 회의 상태 갱신까지 같이 끊긴다. `RecordingDock` 한 곳에 몰아넣은 대가로 상단 바와 dock의 책임 경계를 사람이 지켜야 하고, READY 대기 구간을 뺀 만큼 표시 시간과 실제 세션 수명이 어긋난다.

## 이후
되돌릴 조건도 함께 적혔다 — 기존 recording 이벤트가 사라지거나 safety poll로 감당 못 할 READY 타임아웃 지연이 측정되면 **payload 없는 invalidate 이벤트만** 추가한다.

- 날짜: 2026-07-22 (근거: APP-120 완료일 · 설계 문서 본문 날짜)
- 상태: 뒤집힘 (2026-07-27 APP-218이 PAUSED를 폐기, V16)
- 영역: contract · server
- 관련 이슈: APP-105, APP-120

## 요약
공유 챗봇이 "회의가 ACTIVE일 때만 쓰기 가능"이라는 게이트를 요구했고 기획 상태도에는 쉬는 시간용
PAUSED가 있었다. `MeetingStatus`를 IN_PROGRESS/PAUSED/ENDED 3-상태로 넓히고, 중지·재개·종료를
회의 시작자 단독 조작으로 두었다. ACTIVE 판정은 `Note.isMeetingActive()` 하나에 캡슐화한다.
노트는 생성 시부터 IN_PROGRESS라 상태만 보면 녹음을 한 번도 안 한 노트에서 챗봇이 열리기 때문이다.

## 맥락
공유 챗봇(APP-105)이 "회의가 ACTIVE일 때만 쓰기 가능"이라는 게이트를 필요로 했다. 기획 상태도에는 쉬는 시간용 `ACTIVE --> PAUSED: 중지`가 있었다.

## 결정
- `MeetingStatus`를 `IN_PROGRESS`/`PAUSED`/`ENDED` 3-상태로 확장한다.
- 회의 시작자(최초 녹음 시작 유저)를 `notes.meeting_started_by_user_id`에 기록한다(V11).
- 중지(`meeting-pause`)와 재개(`meeting-resume`), 종료, 녹음 재시작은 **시작자만** 한다(403 `NOT_MEETING_STARTER`).
- ACTIVE 판정은 `meetingStatus == IN_PROGRESS && meetingStartedBy != null`로 정정하고 도메인 메서드 `Note.isMeetingActive()` 하나에 캡슐화한다 — 검토 중 발견: 노트는 생성 시부터 IN_PROGRESS라 원안대로면 녹음을 한 번도 안 한 노트에서 공유 챗봇이 열린다.

## 대안
- 상태 축 없이 전사 세션만으로 판정: 이때는 "쉬는 시간"을 표현할 수 없다고 봤다.
- 조작 권한을 멤버 전체에: 남의 회의를 끊을 수 있다.

## 감수한 것
"멈춤"이 둘이 됐다. 녹음 중지(전사 세션)와 회의 중지(PAUSED)다. 실질 차이는 공유 챗봇이 닫히느냐 하나뿐이라 사용자에게는 겹치는 기능으로 보인다. 조작을 시작자 단독으로 묶은 대가로, 시작자가 아닌 참석자는 회의를 중지·종료할 수 없다.

## 이후
사용자 제보("겹치는 기능이 생긴 건가")를 근거로 닷새 뒤 APP-218이 PAUSED를 폐기했다. 시작자 기록(V11)과 `isMeetingActive()`는 살아남았다.

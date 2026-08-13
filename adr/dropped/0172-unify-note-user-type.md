- 날짜: 2026-08-02 (근거: APP-343 완료일 · 설계 문서)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: APP-340, APP-342, APP-343

## 요약
노트 응답에서 `participants[]`와 `meetingStartedBy`의 모양이 달라, web이 진행자 아바타를 참여자 목록에서 빌려 오다 실패하는 버그가 있었다. 이것을 필드 두 개를 더하는 대신 타입을 합쳐서 푼다. `MeetingStartedBy*`를 삭제하고 `NoteParticipant*`를 `NoteUserInfo`/`NoteUserResponse`로 중립화해 두 자리가 같은 타입을 쓴다. 이름을 `NoteUser*`로 바꾼 이유는 시작자가 참여자가 아닐 수 있어서다.

## 맥락
노트 응답에 사람이 두 번 나오는데 모양이 달랐다. `participants[]`는 `userId·name·email·image`, `meetingStartedBy`는 `userId·name`. web은 진행자 아바타를 그리려고 같은 `userId`를 참여자 목록에서 찾아 이미지를 빌려 왔고, 진행자가 참여자로 등록되지 않은 회의에서는 빌릴 데가 없어 글자 fallback으로 떨어졌다. 서버는 `email`·`image`를 이미 조회해 놓고 버리고 있었다 — 없어서 못 준 게 아니라 담을 자리가 없었다.

## 결정
필드 두 개를 더하는 대신 **타입을 합친다**. `MeetingStartedBy`·`MeetingStartedByResponse`를 삭제하고 `NoteParticipantInfo`/`NoteParticipantResponse`를 `NoteUserInfo`/`NoteUserResponse`로 중립화해 `meetingStartedBy`와 `participants[]`가 같은 타입을 쓴다. 이름을 `NoteUser*`로 바꾼 이유는 시작자가 참여자가 아닐 수 있어서다. `NoteParticipantResponse`를 시작자에 쓰면 타입 이름이 거짓말을 한다.

## 대안
- `meetingStartedBy`에 `email`·`image` 두 필드만 추가: 같은 사람의 모양이 여전히 둘이라 다음 필드에서 또 갈라진다.
- web에서 조인 유지: 그 조인의 실패가 이번 버그였다.
- `users` 조회를 공용 컴포넌트로 추출: 지금 두 경로 다 짧고 각자 쿼리 안에서 자연스러워 일부러 안 했다.

## 감수한 것
- 타입 이름이 바뀌는 계약 변경이라 `MeetingStartedBy`·`MeetingStartedByResponse`를 쓰던 자리를 전부 따라 고쳐야 했다.
- 두 자리가 한 타입을 공유하므로 이제 한쪽에만 필요한 필드가 생겨도 다른 쪽에 같이 노출된다. 갈라야 할 날이 오면 이번 통합을 되돌리는 작업이 된다.
- `users` 조회를 공용 컴포넌트로 빼지 않아 같은 조회가 두 경로에 남아 있다(일부러 안 했다).

## 이후
응답에 필드가 느는 변경이라 기존 클라이언트는 깨지지 않고, web은 빌려오기 우회를 걷어냈다. 회귀 테스트가 시작자를 참여자로 등록하지 않은 노트를 만들어 단언한다 — 버그가 보이던 바로 그 조건이다.

- 날짜: 2026-07-23 (근거: 문서 본문 날짜 — design-decisions-v4.md 헤더 2026-07-23)
- 상태: 유효
- 영역: contract
- 관련 이슈: APP-111 , APP-112 , APP-145

## 요약

회의가 열렸는지는 상태 enum이 아니라 `meetingStartedBy`가 판정한다. ACTIVE는 `meetingStatus === IN_PROGRESS` AND `meetingStartedBy !== null` 두 조건이다. 새 노트는 생성 시점부터 IN_PROGRESS이므로 상태만 보면 "진행 중인데 아무도 녹음을 시작하지 않은" 노트를 거짓으로 그리게 된다. NOT_STARTED를 enum에 더하는 대신 이미 있는 필드로 판정한다.

## 맥락

새 노트는 생성 시점부터 `meetingStatus = IN_PROGRESS`다. 이건 서버 계약이라 화면이 바꿀 수 없다. 그래서 상태 하나만 보면 "회의가 진행 중"인데 실제로는 아무도 녹음을 시작하지 않은 노트가 존재한다. 이 상태의 화면은 full 뷰·공유 챗봇 두 곳에 아예 없었다. "중지 중"이라는 기존 문구를 그대로 쓰면 거짓말이 된다.

## 결정

- 회의 ACTIVE 판정은 `meetingStatus === IN_PROGRESS` AND `meetingStartedBy !== null` 두 조건이다.
- `meetingStartedBy = null`은 "IN_PROGRESS라도 회의가 열린 게 아님"을 뜻하고, 이 상태의 화면을 따로 그린다(종료·중지 없음, "녹음 시작"만, 공유 챗봇은 잠금).
- 시작자 판정(조작 버튼 노출)의 유일한 근거는 `meetingStartedBy.userId === 내 userId`다.
- 전사 세션 `POST`의 **첫 성공이 시작자를 정한다.**

## 대안

- NOT_STARTED 상태를 enum에 추가한다 — 상태 축이 하나 더 늘고 전이 규칙이 함께 는다.
- 화면이 전사 존재 여부로 추론한다 — 전사 로딩 중과 미시작을 구분할 수 없다.

## 감수한 것

상태 enum을 늘리지 않는 대신 **판정이 화면 쪽으로 흩어졌다.** "두 필드를 함께 봐야 한다"는 규칙이 계약 문서와 화면 양쪽에 반복해서 적히게 됐고, 한쪽만 보고 그린 화면은 조용히 틀린다. 실제로 감사에서 이 구멍이 두 자리(note-hub full·공유 챗봇)에서 나왔다.

프레임도 늘었다. `meetingStartedBy = null` 하나 때문에 full·side·공유 챗봇에 「시작 전」 화면(`NsGqf`·`X3vCNH`·`DZu5q`)을 각각 두고, 같은 409 응답을 "중지 중"과 "시작 전" 두 문구로 갈라 써야 한다.

## 이후

같은 계보의 이후 결정이 「노트에 딸린 전사 세션 중 `startedAt`이 가장 이른 값으로 회의 시작 시각을 계산한다」다. 회의의 사실을 노트 컬럼이 아니라 전사 세션에서 읽는다는 축이 같다.

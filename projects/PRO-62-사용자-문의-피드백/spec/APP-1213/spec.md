# 문의 답변 읽음을 서버가 기억한다

- 이슈: [APP-1213](https://linear.app/minswon/issue/APP-1213) (web 짝: [APP-1214](https://linear.app/minswon/issue/APP-1214))
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: 있음 — `GET /v1/feedbacks` 항목에 `answerSeen`, `POST /v1/feedbacks/answers/seen`(204) 신설

## 무엇이 문제인가

「새 답변」 숫자(사이드바 「문의·피드백 1」, 창의 「내 문의 1」)를 web 이 브라우저 localStorage 의 「본 답변 시각」으로 셌다. 운영 사이트·미리보기 주소·데스크톱 앱·다른 브라우저마다 저장소가 달라, 한 곳에서 읽은 답변이 다른 곳에서 다시 1 로 떴다.

## 이렇게 만들었다

- **저장**: `feedbacks.answer_seen_at`(nullable timestamptz). 기존 행은 null(= 안 읽음) 그대로 둔다 — 아직 실제 사용자가 없어 옛 브라우저 기록을 옮기지 않는다. 운영자가 DB 로 `answer`·`answered_at` 을 넣는 방식과 `ck_feedbacks_answer` 제약은 그대로다.
- **판정**: `answerSeen = answered_at 이 있고 answer_seen_at >= answered_at`. 운영자가 답을 고치며 `answered_at` 을 늦추면 다시 새 답변이 된다. 답이 없으면 false.
- **조회**: `GET /v1/feedbacks` 항목에 `answerSeen: boolean`(필수, null 아님). 새 답변 수 = `answer` 가 있고 `answerSeen` 이 false 인 항목 수.
- **읽음 처리**: `POST /v1/feedbacks/answers/seen`, 본문 없음, 204. 내 문의 중 답변이 있고 안 읽은 것을 한 번에 읽음으로 한다. 이미 읽은 것은 건드리지 않아 멱등이고, 남의 문의는 `user_id` 조건으로 바뀌지 않는다.
  - 경로: 대상이 문의 하나가 아니라 내 답변 전체라 `{feedbackId}` 를 두지 않았고, 상태 전이를 마지막 세그먼트에 적는 기존 관례(`…/cancel`·`…/resolve`)를 따라 `answers/seen` 이다.
  - 읽음 시각은 **DB 시계**(`now()`)로 적는다. 운영자도 DB 에서 `answered_at` 을 넣으니 같은 시계끼리 비교된다 — 앱 시계가 앞서 미래 시각이 적히면 그 사이 고친 답변이 읽음으로 남는다.
- **로그**: 바뀐 행이 있을 때만 `문의 답변 읽음 처리: userId, count`. 문의 본문·이름은 싣지 않는다.

## 일부러 안 한 것

- 「이 시각까지 답변된 것만」(`until`)·문의 id 목록 인자. 사용자가 단순한 「전부 읽음」으로 정했다. 그래서 「내 문의」 탭이 받아 둔 목록(최대 60초 묵음)보다 늦게 도착한 답변이 탭을 연 순간 함께 읽음이 될 수 있다. 최신 50건 밖의 옛 문의도 같이 읽음이 된다.
- 옛 localStorage 값의 서버 이전. 지금까지 쓴 사람이 요청자뿐이라 web 은 옛 키를 지우기만 한다.

## 시험

- 도메인 단위: 답 없음·안 읽음·읽음·읽은 뒤 고침.
- 영속 통합(실제 DB): 내 것만·답 있는 것만 바뀜, 다시 불러도 0건, `now()` 로 답을 고치면 다시 안 읽음 → 다시 읽음, 미래 `answered_at` 을 읽음 시각으로 끌어오지 않음.
- 문서화 시험: 조회 응답의 `answerSeen` true/false, 읽음 처리 204.

## 배포 순서

server 를 먼저 배포한다. web(APP-1214)은 `answerSeen` 이 없는 옛 응답이면 숫자를 그리지 않으므로, server 배포 전까지 운영에서는 새 답변 숫자가 보이지 않는다.

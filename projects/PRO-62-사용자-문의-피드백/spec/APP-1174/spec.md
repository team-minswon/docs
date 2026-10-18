# 서버가 문의를 접수·저장하고 내 문의 조회와 Slack 알림을 제공한다

- 이슈: [APP-1174](https://linear.app/minswon/issue/APP-1174)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-server · 운영(Grafana)
- 계약 변경: 있음 — `POST /v1/feedbacks`(201), `GET /v1/feedbacks`

## 무엇이 문제인가

메일 방식은 데스크톱에서 못 열고 접수 · 답 추적이 안 된다. 운영자가 알림을 받고 답을 사용자에게 돌려줄 자리가 없다.

## 이렇게 만들었다

- **저장**: 표 `feedbacks`(id · user_id · kind · message(1,500자) · answer(3,000자) · answered_at). `answer` 와 `answered_at` 은 둘 다 있거나 둘 다 없어야 한다(제약). 답은 운영자가 DB 에서 채우고 API 는 읽기만 한다.
- **접수**: 분류 네 값과 내용을 받는다. 앞뒤 공백을 지운다. 사용자당 시간당 5건(Valkey `INCR` 시간 칸, 공유 메일 제한과 같은 방식)을 넘으면 429 `FEEDBACK_RATE_LIMITED`.
- **조회**: 내 문의 최신 50건. 응답에 `answer` · `answeredAt`(없으면 null).
- **알림**: 접수 로그 한 줄 `문의 접수 완료: feedbackId · userId · kind · userName · message`. Grafana 규칙 「heymoa 문의 접수」(로그 알림 그룹 `heymoa-log-alerts`)가 이 줄을 읽어 기존 연락 지점으로 보낸다. 이 줄만 로그 규칙의 예외로 이름과 본문을 싣는다(PRD 「정한 것」).
- 새 도메인 `feedback` 은 층 순서에서 알림 뒤에 둔다(user 를 읽기 때문).

## 시험

- 접수 · 한도 초과 · 공백 정리 단위 시험, 문서화 시험(성공 · 429 · 빈 내용 400 · 조회), 분류 값 계약 시험, 층 순서 시험.

## 완료 기준

- 접수한 문의가 DB 에 저장되고 조회에 나온다. Slack 도착의 운영 확인은 PRD 에 적은 대로 남아 있다.

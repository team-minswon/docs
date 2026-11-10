# 데이터 관계 변경 제안

## 다루는 데이터

`heymoa-server`가 소유하는 `onboarding_mail_schedules` 테이블 하나가 새로 생긴다. 사용자 한 명당 한 행이며, 기준 시각 이후 가입자마다 만들어지고 발송·건너뜀·실패로 끝난다. 행은 지우지 않고 남겨 운영자가 누가 언제 받았는지 확인하는 기록으로 쓴다. 기존 테이블은 바꾸지 않는다.

## 관계

```mermaid
erDiagram
    users ||--o| onboarding_mail_schedules : "가입당 한 행"
    users {
        string id PK
        timestamptz created_at
        string language
    }
    onboarding_mail_schedules {
        string user_id PK
        timestamptz send_at
        string status
        timestamptz queued_at
        timestamptz attempted_at
        timestamptz sent_at
        string skipped_reason
        timestamptz created_at
    }
```

`users.language`는 이 프로젝트에서 읽기만 한다. 보내는 순간의 값을 읽으므로 예약 행에는 언어를 저장하지 않는다. `queued_at`은 아웃박스에 넣은 시각(접수 표식)이고, `attempted_at`은 메일 서버를 부르기 직전 시각(시도 표식)이다.

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 사용자당 예약 한 행 | DB 제약: `user_id`가 기본 키 | 중복 삽입이 무시된다(`on conflict do nothing`) |
| 상태는 정해진 7개 중 하나 | DB 제약(`ck_onboarding_mail_schedules_status`) | 다른 값의 쓰기가 실패 |
| `SENT`이면 `sent_at`이 있다 | DB 제약 | 쓰기가 실패 |
| `SKIPPED`·`CANCELLED`·`FAILED`이면 `skipped_reason`이 있다 | DB 제약 | 쓰기가 실패 |
| 기준 시각 이전 가입자는 행이 없다 | 행을 만드는 쿼리가 `users.created_at > 기준 시각`만 읽는다 | 기준 시각 이전 `created_at`의 행 수가 0이어야 한다 |

## 생성·변경·삭제

- **생성**: 1분 주기 작업이 기준 시각 이후 가입했는데 행이 없는 사용자를 찾아 `PENDING` 행을 만든다. 발송 시각은 작업 시각이 아니라 `users.created_at`에서 계산하므로 작업이 늦어도 같은 값이다. 가입 처리 트랜잭션은 건드리지 않는다. 자동 발송이 꺼져 있어도 행은 만든다.
- **변경**: 주기 작업이 `QUEUED`로, 큐 소비자가 `SENDING`·`SENT`·`SKIPPED`·`FAILED`로 바꾼다. 상태 전이는 [`state.md`](state.md)에 있다. 운영자는 보내기 전에 `CANCELLED`로 바꿀 수 있다.
- **삭제**: 하지 않는다. 기능을 되돌릴 때도 표를 지우지 않는다 — 발송 기록이 사라지면 다시 켰을 때 이미 받은 사람에게 또 간다. 탈퇴한 사용자의 행 처리는 개인정보 보관 기간과 함께 정한다(미결).

## 기존 데이터

마이그레이션 문서는 만들지 않는다. 기존 사용자 행을 따로 보충하지 않고, 위의 주기 작업이 같은 길로 채운다. 기준 시각을 마지막 수동 발송 대상 뒤로 잡아 수동으로 받은 사람은 대상이 아니다.

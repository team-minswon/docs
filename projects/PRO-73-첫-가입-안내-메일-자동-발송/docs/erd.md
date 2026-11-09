# 데이터 관계 변경 제안

## 다루는 데이터

`heymoa-server`가 소유하는 `onboarding_mail_schedules` 테이블 하나가 새로 생긴다. 사용자 한 명당 한 행이며, 가입 때 만들어지고 발송이나 건너뜀으로 끝난다. 행은 지우지 않고 남겨 운영자가 누가 언제 받았는지 확인하는 기록으로 쓴다. 기존 테이블은 바꾸지 않는다.

## 관계

```mermaid
erDiagram
    users ||--o| onboarding_mail_schedules : "가입당 한 행"
    users {
        string id PK
        string language
    }
    onboarding_mail_schedules {
        string user_id PK
        timestamptz send_at
        string status
        timestamptz sent_at
        string skipped_reason
        timestamptz created_at
    }
```

`users.language`는 이 프로젝트에서 읽기만 한다. 발송 순간의 값을 읽으므로 예약 행에는 언어를 저장하지 않는다.

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 사용자당 예약 한 행 | DB 제약: `user_id`가 기본 키 | 중복 삽입이 제약 위반으로 실패 |
| `SENT`이면 `sent_at`이 있다 | 애플리케이션: 한 트랜잭션에서 함께 기록 | `status = 'SENT' and sent_at is null` 조회가 0건이어야 한다 |
| `SKIPPED`·`CANCELLED`이면 `skipped_reason`이 있다 | 애플리케이션 | 같은 방식의 조회 |
| 기준일 이전 가입자는 행이 없다 | 가입 시점에 행을 만드는 코드와 배포 시 보충 작업이 같은 기준일을 쓴다 | 기준일 이전 `users.created_at`의 행 수가 0이어야 한다 |

## 생성·변경·삭제

- **생성**: 가입 처리(`ResolveOAuthUserHandler`가 사용자를 만드는 경로)가 같은 트랜잭션에서 한 행을 만든다. `send_at`은 가입 시각과 설정(간격·발송 시각)으로 계산한다.
- **변경**: 주기 작업이 `send_at`이 지난 `PENDING` 행을 한 번에 N건씩 집어 `SENT` 또는 `SKIPPED`로 바꾼다. 운영자가 발송 전에 `CANCELLED`로 바꿀 수 있다.
- **삭제**: 하지 않는다. 사용자가 탈퇴하면 행의 처리는 spec에서 정한다(개인정보 보관 기간과 함께 확인).

## 기존 데이터

마이그레이션 문서는 만들지 않는다. 기준일 이후 가입했지만 아직 메일을 받지 못한 사용자의 행은 배포 때 한 번 보충해서 만든다. 절차는 [`rollout.md`](rollout.md)에 있다.

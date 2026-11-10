# 상태와 전이

## 상태 정의

| 상태 | 뜻 | 진입 조건 | 종료 조건 |
|---|---|---|---|
| `PENDING` | 아직 보내지 않았다 | 주기 작업이 행을 만듦, 또는 발송 창 밖이라 접수를 거둠 | 발송 창 안에서 시각이 지나면 접수 |
| `QUEUED` | 아웃박스에 넣었다 | 주기 작업이 `QUEUED`와 아웃박스 행을 한 트랜잭션에서 기록 | 소비자가 받거나, 기한이 지나 마감 |
| `SENDING` | 메일 서버를 부르기 직전이다 | 소비자가 재확인을 통과하고 이 상태를 먼저 커밋 | 메일 서버 응답, 또는 기한이 지나 마감 |
| `SENT` | 보냈다 | 메일 서버가 받음 | 최종 상태 |
| `SKIPPED` | 보내면 안 되는 사람이라 보내지 않았다 | 탈퇴, 메일 알림 끔, 받는 주소 탓 거절 | 최종 상태 |
| `CANCELLED` | 운영자가 보내기 전에 취소했다 | 운영자 조작 | 최종 상태 |
| `FAILED` | 보내지 못했거나 결과를 모른다 | 메일 서버 오류, 접수 뒤 메시지 유실, 보내는 중 중단 | 최종 상태. 운영자가 확인 뒤 `PENDING`으로 되돌릴 수 있다 |

## 전이

```mermaid
stateDiagram-v2
    [*] --> PENDING: 기준 시각 이후 가입
    PENDING --> QUEUED: 평일 08:30~11:30 이고 send_at 지남
    PENDING --> CANCELLED: 운영자가 취소
    QUEUED --> PENDING: 소비 시각이 발송 창 밖
    QUEUED --> SKIPPED: 탈퇴 또는 메일 알림 끔
    QUEUED --> SENDING: 재확인 통과, 먼저 커밋
    QUEUED --> FAILED: 15분 넘게 소비 안 됨
    SENDING --> SENT: 메일 서버가 받음
    SENDING --> SKIPPED: 받는 주소 탓 거절
    SENDING --> FAILED: 그 밖의 오류, 또는 15분 넘게 응답 기록 없음
```

## 금지된 전이와 동시성

- 최종 상태(`SENT`·`SKIPPED`·`CANCELLED`·`FAILED`)에서는 자동으로 나가지 않는다.
- **최대 한 번**: 소비자는 메시지의 접수 표식과 행의 `queued_at`이 같고 상태가 `QUEUED`일 때만 처리한다. 재배달이 `SENDING`을 만나면 보내지 않는다. 메일 서버를 부른 뒤 결과를 모르면 `FAILED`로 끝내고 다시 보내지 않는다. 그래서 드물게 아무것도 안 갈 수 있다.
- 서버가 여러 대여도 주기 작업은 행을 `skip locked`로 잡아 같은 행을 두 번 접수하지 않는다. 소비자는 행을 잠근 트랜잭션에서 재확인하고, 메일 서버 호출은 트랜잭션 밖에서 한다.
- 실제 구현 위치: `heymoa-server`의 `DispatchOnboardingMailsService`(주기 작업), `SendOnboardingMailService`(소비자). 간격·발송 시각·발송 창·기한의 기본값은 `OnboardingMailProperties`가 정본이다.

## 관측

- 각 단계는 사용자 id와 아웃박스 행 id(`eventId`)로 로그를 남긴다(예약·접수·발송 완료·건너뜀·마감).
- `FAILED`의 사유(`send_failed`·`send_unknown`·`delivery_failed`·`request_rejected`)는 운영자가 표에서 확인한다. 실패 건수 지표나 알람은 아직 없다(미결).
- 메일 발송 성공·실패 건수는 공용 메일 지표(`FIRST_MEETING_GUIDE` 종류)로 본다.

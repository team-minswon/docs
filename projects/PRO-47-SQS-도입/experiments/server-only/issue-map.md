# PRO-47 이슈 지도 — server 단독

갱신: 2026-09-14

> **임시 초안이다.** ai 가 끼는 셋(채팅 턴 결과 · 회의 분석 · 나머지 `kind`)은 여기 없다.
> 상태·담당·일정은 Linear 에서만 관리한다.

## 구현 순서

~~~mermaid
flowchart LR
    I01["I01 아웃박스와<br/>초대 메일"] --> I04["I04 초대 메일을<br/>SQS 로"]
    I03["I03 SQS 큐와<br/>배선"] --> I04
    I03 --> I05["I05 화자 분리를<br/>큐로"]
    I02["I02 스케줄러<br/>풀 분리"]
~~~

**I01 · I02 · I03 은 서로 안 막는다** — 코드 · 설정 · 인프라로 갈린다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 | Linear |
|---|---|---|---|---|
| [PRO-47-I01](issues/PRO-47-I01-invitation-email-outbox.md) | 재배포·SES 실패에도 초대 메일이 결국 나간다 | heymoa-server | 없음 | 미발행 |
| [PRO-47-I02](issues/PRO-47-I02-scheduler-thread-pools.md) | 조립이 남의 회의 녹음을 안 끊는다 | heymoa-server | 없음 | 미발행 |
| [PRO-47-I03](issues/PRO-47-I03-sqs-queues-and-wiring.md) | 큐로 옮길 일들이 올라탈 바닥이 선다 | heymoa-server | 없음 | 미발행 |
| [PRO-47-I04](issues/PRO-47-I04-invitation-email-to-sqs.md) | 발송 경로가 큐가 된다 (동작 변화 없음) | heymoa-server | I01, I03 | 미발행 |
| [PRO-47-I05](issues/PRO-47-I05-diarization-to-queue.md) | 회의 종료 뒤 화자 분리가 즉시 시작된다 | heymoa-server | I03 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정 |
|---|---|
| PRO-47-I01 | 초대 토큰 발급을 발송 직전으로 옮기는 것의 부작용 — 재시도 때 앞 링크가 죽는다 |
| PRO-47-I03 | **통합 테스트 방식** (지금 보류) · 큐 이름에 환경 접두어를 안 붙이는 것 |
| PRO-47-I05 | 리스너가 lease 를 걸고 메시지를 먼저 지우는 순서가 맞는지 |

## 여기 없는 것

ai 저장소가 걸리는 셋은 이 판 밖이다 — 에이전트 채팅 턴 결과(ai 발행) · 회의 분석 요청(ai 소비) · 개념 요약·승인 재개·재점검. 배포 순서가 두 저장소에 얽혀 따로 세운다.

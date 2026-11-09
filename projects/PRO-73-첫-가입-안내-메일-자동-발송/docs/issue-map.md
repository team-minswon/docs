# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께 갱신합니다.

```mermaid
flowchart LR
    I01["PRO-73-I01 · 가입 시 예약 생성"] --> I03["PRO-73-I03 · 시각 도래 시 자동 발송"]
    I02["PRO-73-I02 · 두 언어 본문"] --> I03
    I03 --> I04["PRO-73-I04 · 기존 가입자 보충과 켜기"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-73-I01`](issues/PRO-73-I01-signup-schedule.md) | 가입하면 발송 시각이 저장된다 | heymoa-server | 없음 | [APP-1526](https://linear.app/minswon/issue/APP-1526) |
| [`PRO-73-I02`](issues/PRO-73-I02-mail-content.md) | 서버가 한국어·영어 안내 본문을 가진다 | heymoa-server | 없음 | [APP-1527](https://linear.app/minswon/issue/APP-1527) |
| [`PRO-73-I03`](issues/PRO-73-I03-scheduled-dispatch.md) | 시각이 되면 언어에 맞는 안내 메일이 자동으로 나간다 | heymoa-server | I01, I02 | [APP-1528](https://linear.app/minswon/issue/APP-1528) |
| [`PRO-73-I04`](issues/PRO-73-I04-backfill-and-rollout.md) | 이미 가입한 대상이 중복 없이 처리되고 자동 발송이 켜진다 | heymoa-server | I03 | [APP-1529](https://linear.app/minswon/issue/APP-1529) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | 기존 영업일 계산이 공휴일까지 거르는지 코드로 확인 |
| I03 | 접수 후 상태 기록 전 중단 시 중복 방지 방식 |
| I04 | 수동 발송 기록을 서버가 알 방법 |

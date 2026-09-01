# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께 갱신합니다.

```mermaid
flowchart LR
    I01["APP-517 · 전환 전 기준선"] --> I04["APP-520 · 게이트웨이 경유 전환"]
    I02["APP-518 · 실패 분류와 잔액 경보"] --> I04
    I03["APP-519 · provider 선택 책임 재배치"] --> I04
    I04 --> I05["APP-521 · 비용과 토큰 관측 재연결"]
```

앞의 셋은 서로 독립이라 함께 진행할 수 있고, 전환은 셋이 다 끝난 뒤에만 한다. 순서에 이유가 각각 있다.

- **APP-517이 먼저인 이유**: 비교 대상인 전환 전 값은 전환한 뒤에 다시 잴 수 없다
- **APP-518이 먼저인 이유**: 라우팅 조건을 만족하는 provider가 없다는 응답을 지금 코드가 재시도한다. 전환 뒤에 첫 설정 실수를 하면 유료 재시도가 반복된다
- **APP-519가 먼저인 이유**: 모든 모델 호출의 입구를 바꾸는 변경이라 전환과 되돌림 단위를 나눈다
- **APP-521이 나중인 이유**: 게이트웨이가 실제로 실어 주는 usage 모양을 봐야 매핑할 수 있다

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-42-I01`](issues/PRO-42-I01-transition-baseline.md) | 전환 전 품질·검색·지연·비용을 이후 비교가 대조할 수 있는 기록으로 남긴다 | `heymoa-ai` | 없음 | [APP-517](https://linear.app/minswon/issue/APP-517) |
| [`PRO-42-I02`](issues/PRO-42-I02-gateway-failure-classification.md) | 잔액 소진과 라우팅 설정 실패가 모델 실패와 갈리고, 잔액이 마르기 전에 사람이 안다 | `heymoa-ai` | 없음 | [APP-518](https://linear.app/minswon/issue/APP-518) |
| [`PRO-42-I03`](issues/PRO-42-I03-provider-selection.md) | 어느 클라이언트로 나갈지가 이름의 우연이 아니라 명시적 표시로 정해지고, 허용 provider가 설정값이 된다 | `heymoa-ai` | 없음 | [APP-519](https://linear.app/minswon/issue/APP-519) |
| [`PRO-42-I04`](issues/PRO-42-I04-gateway-cutover.md) | 기존 제공자 키 없이 분석·채팅·전사 검색이 전부 완료된다 | `heymoa-ai` | APP-517 · APP-518 · APP-519 | [APP-520](https://linear.app/minswon/issue/APP-520) |
| [`PRO-42-I05`](issues/PRO-42-I05-cost-observability.md) | 전환 뒤에도 어느 자리가 얼마를 쓰는지 보인다 | `heymoa-ai` | APP-520 | [APP-521](https://linear.app/minswon/issue/APP-521) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| `PRO-42-I01` (APP-517) | 골든셋 실행은 과금이다. 남은 잔액으로 이 실행이 가능한지 확인한다. 불가능하면 기준선 없이 전환하는 위험을 받아들일지 다시 정한다 |
| `PRO-42-I02` (APP-518) | 잔액 경보 임계는 하루 소비량을 관측한 뒤 정한다. 착수 시점에는 설정값으로 열어 두고 값은 나중에 넣는다 |
| `PRO-42-I04` (APP-520) | 게이트웨이 계정에 크레딧이 충전돼 있어야 한다. 충전 수수료 요율은 **미확인**이다 |
| `PRO-42-I04` (APP-520) | **되돌릴 계정에 잔액이 남아 있는지 확인한다.** 남아 있지 않으면 롤백이 성립하지 않는다 |

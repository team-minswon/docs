# PRO-42 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

이 프로젝트는 사용자에게 보이는 기능을 늘리지 않고, 모델 호출이 나가는 경로와 그 비용을 지불하는 곳을 바꾼다. 그래서 여러 이슈가 함께 지켜야 하는 것이 외부 계약, 책임 경계, 데이터가 지나는 범위, 실패를 보는 방법, 전후 비교 기준 다섯 가지다.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`integration.md`](integration.md) | 게이트웨이와 무엇을 어떻게 주고받고 실패를 어떻게 가르는가 |
| [`architecture.md`](architecture.md) | provider를 고르는 책임이 어디로 가는가 |
| [`security.md`](security.md) | 회의 전사가 어디까지 나가고 무엇으로 막는가 |
| [`observability.md`](observability.md) | 비용과 잔액 소진을 무엇으로 보는가 |
| [`qa.md`](qa.md) | 전환 전후가 같다는 것을 무엇으로 판정하는가 |
| [`issue-map.md`](issue-map.md) | 초안을 어떤 순서로 하고 무엇을 먼저 닫아야 하는가 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture · provider 선택 책임"]
    PRD --> SEC["security · 전사가 나가는 범위"]
    ARCH --> INTEG["integration · 게이트웨이 계약과 실패"]
    SEC --> INTEG
    INTEG --> OBS["observability · 비용과 잔액"]
    INTEG --> QA["qa · 전후 비교 기준"]
    OBS --> ISSUES["이슈 지도 · 구현 순서"]
    QA --> ISSUES
```

`architecture`가 라우팅 설정을 어디에 둘지 정하고, `security`가 그 설정이 반드시 지켜야 할 범위를 준다. `integration`이 둘을 실제 호출 파라미터와 실패 판정으로 옮긴다.

## 아직 정하지 않은 것

라우팅 설정의 단위는 닫혔다 — 전역 기본값 하나다. 근거는 `architecture.md`의 「선택한 이유」에 있다.

- **게이트웨이 결제 방식과 충전 수수료 요율.** 요율은 **미확인**이다. 벤더의 가격 문서에서 확인한 뒤 `integration.md`의 「운영 준비」에 넣는다
- **`LIVE_SERVICE_TIER`의 존치.** 게이트웨이가 이 값을 upstream까지 전달하는지 실측이 없다. `qa.md`의 Q5가 그 실측이고, 결과에 따라 live 경로의 8초 예산 설계가 바뀐다
- **403의 의미 분기.** 게이트웨이의 403은 자격 증명만이 아니라 moderation 차단도 포함한다. 회의 전사가 moderation에 걸리는 일이 실제로 있는지 확인되지 않았고, 있다면 사용자에게 무엇을 보여줄지 정해야 한다

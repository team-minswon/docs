# 이슈 지도

> 초안 ID 와 Linear APP 번호의 대응만 관리한다. 상태·담당·일정은 Linear.

```mermaid
flowchart LR
    I01["PRO-52-I01 · server 재시도와 가상 스레드"] --> I02["PRO-52-I02 · ai 자리 상한과 프레임 경로"]
```

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-52-I01`](issues/PRO-52-I01-server-capacity-retry.md) | 자리 없음을 받아 재시도하고 못 받으면 202 전에 503, 스레드 고갈 방지 | heymoa-server | 없음 | [APP-770](https://linear.app/minswon/issue/APP-770) |
| [`PRO-52-I02`](issues/PRO-52-I02-ai-capacity-admission.md) | ai 가 자리를 관리하고 프레임 경로가 가벼워진다 | heymoa-ai | PRO-52-I01 | [APP-771](https://linear.app/minswon/issue/APP-771) |

web 은 코드 변경이 없어 이슈를 두지 않는다. docs 계약(429)은 PR 없이 main 에 직접 반영한다.

# PRO-34 이슈 지도

갱신: 2026-08-19

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · Agent 입력·원장"] --> I02["I02 · 충돌 판정"]
    I01 --> I03["I03 · 판정 event"]
    I02 --> I03
    I03 --> I05["I05 · 검토 조회·처리"]
    I05 --> I04["I04 · 사용자 검토"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-34-I01](issues/PRO-34-I01-agent-lane-input.md) | Agent 입력 revision과 실행 원장 | heymoa-server | PRO-33-I03, PRO-33-I04 | [APP-432](https://linear.app/minswon/issue/APP-432) |
| [PRO-34-I02](issues/PRO-34-I02-conflict-judgment-workflow.md) | 후보 간 충돌·보완·철회 판정 | heymoa-ai | I01 | [APP-434](https://linear.app/minswon/issue/APP-434) |
| [PRO-34-I03](issues/PRO-34-I03-judgment-event-store.md) | 판정 event의 멱등 저장·발행 | heymoa-server | I01, I02 | [APP-435](https://linear.app/minswon/issue/APP-435) |
| [PRO-34-I04](issues/PRO-34-I04-judgment-review-ui.md) | 판정 근거 확인·수정·기각·보류 | heymoa-web | I05 | [APP-436](https://linear.app/minswon/issue/APP-436) |
| [PRO-34-I05](issues/PRO-34-I05-judgment-review-contract.md) | 판정 검토 조회와 처리 결과 저장 | heymoa-server | I03 | [APP-448](https://linear.app/minswon/issue/APP-448) |

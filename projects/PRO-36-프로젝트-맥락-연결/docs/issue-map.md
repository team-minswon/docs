# PRO-36 이슈 지도

갱신: 2026-08-19

> 이 표가 초안 의존 관계의 정본이다. 상태·담당·일정은 Linear에서 관리한다.

## 구현 순서

```mermaid
flowchart LR
    I01["I01 · 연결 계약·승인"] --> I02["I02 · 제한된 hop 질의"]
    I01 --> I03["I03 · 연결 후보 판정"]
    I02 --> I04["I04 · 챗봇 근거 응답"]
    I03 --> I04
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-36-I01](issues/PRO-36-I01-project-link-contract.md) | 승인된 프로젝트 기억 연결과 수명주기 | heymoa-server | PRO-34-I04 | [APP-441](https://linear.app/minswon/issue/APP-441) |
| [PRO-36-I02](issues/PRO-36-I02-bounded-hop-query.md) | 권한·깊이를 강제한 CTE 기반 hop 질의 | heymoa-server | I01 | [APP-442](https://linear.app/minswon/issue/APP-442) |
| [PRO-36-I03](issues/PRO-36-I03-link-candidate-workflow.md) | 프로젝트 간 연결 후보와 근거 판정 | heymoa-ai | I01 | [APP-443](https://linear.app/minswon/issue/APP-443) |
| [PRO-36-I04](issues/PRO-36-I04-chatbot-context-answer.md) | 연결 경로와 원문 근거가 있는 챗봇 답변 | heymoa-web | I02, I03 | [APP-444](https://linear.app/minswon/issue/APP-444) |

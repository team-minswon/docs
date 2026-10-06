# PRO-56 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | heymoa 데이터를 바꿀 때 어느 서비스가 무엇을 책임지나. ai 안에서 도구 · 컨텍스트 · 지시문을 누가 정하나 |
| [`contract.md`](contract.md) | server · ai · web 사이의 어떤 약속이 바뀌고, 어떤 순서로 배포하나 |
| [`security.md`](security.md) | 누가 변경을 허락하고, 무엇이 변경을 꾀어낼 수 있나 |
| [`observability.md`](observability.md) | 완료 기준을 무엇으로 재고, 이상하면 누가 무엇을 하나 |
| [`issue-map.md`](issue-map.md) | 이슈 초안 셋과 구현 순서 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture<br/>책임과 세 층"]
    ARCH --> CON["contract<br/>바뀌는 약속 · 배포 순서"]
    ARCH --> SEC["security<br/>승인 · 주입 · 메일"]
    CON --> SEC
    CON --> OBS["observability<br/>지표 · 식별자 · 대응"]
    SEC --> OBS
    CON --> ISSUES["issue-map<br/>초안 셋 · 구현 순서"]
    SEC --> ISSUES
    OBS --> ISSUES
```

## 아직 정하지 않은 것

| 질문 | 결정 시점 |
|---|---|
| 개인 문답 제품 정의의 수정 문장, 앱 안 변경을 바로 반영할지 후보 경로로 보낼지 | docs 검토 PR 병합 전, `product/` 담당 확인 |
| 여러 건의 쓰기를 승인 카드 하나로 묶을지 | spec. 묶으면 `tool_approval_request` 모양이 바뀐다 |
| 성공한 쓰기를 web에 알리는 방식(도구 대상 정보로 할지, 새 이벤트로 할지) | spec |
| server가 쓰기 키를 어디에 기록할지 | spec |
| heymoa 쓰기 스위치를 외부 쓰기 스위치와 나눌지 | spec |
| 메일 본문을 모델이 쓸지 템플릿에 채울지, 게스트 참석자에게 보낼 범위 | spec |
| 회의 중 profile의 모델 | spec, 실측 |

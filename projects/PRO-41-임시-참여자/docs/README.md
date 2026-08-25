# PRO-41 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

여러 이슈가 함께 참고할 내용만 둔다. 한 이슈의 구현 설계는 `spec/APP-N/`에 쓴다.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`userflow.md`](userflow.md) | 세 화면이 같은 것을 만들고 고치는데, 어디서 무엇을 보장하는가 |
| [`erd.md`](erd.md) | 참여 기록의 주인이 둘 중 하나가 되면 어떤 불변식이 남는가 |
| [`contract.md`](contract.md) | 깨는 변경을 레포 둘이 어떤 순서로 넘어가는가 |
| [`security.md`](security.md) | 계정 없는 사람의 이름을 누가 보고, 어디까지 나가는가 |
| [`issue-map.md`](issue-map.md) | 초안 일곱을 어떤 순서로 하고, 무엇을 먼저 닫아야 하는가 |

만들지 않은 것과 이유는 PRD의 [관련 문서](../prd.md#관련-문서)에 있다. 초안 본문은 [`issues/`](issues/)에 있다.

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> UF["userflow · 화면 책임"]
    PRD --> ERD["erd · 참여 기록의 주인"]
    PRD --> CT["contract · 계약과 배포 순서"]
    PRD --> SEC["security · 이름의 노출 범위"]
    ERD --> CT
    SEC --> CT
    UF --> ISSUES["issue-map · 초안 일곱과 순서"]
    ERD --> ISSUES
    CT --> ISSUES
    SEC --> ISSUES
    ISSUES --> DRAFTS["issues/ · 초안 본문"]
```

`erd`가 정한 불변식과 `security`가 정한 권한이 `contract`의 요청·응답 모양을 정한다. 그래서 계약 문서를 먼저 읽으면 왜 그 모양인지 알 수 없다.

## 아직 정하지 않은 것

| 무엇 | 어디에 | 결정 시점 |
|---|---|---|
| 임시 참여자 이름을 워크스페이스 전원이 보는가 | [`security.md`](security.md#열린-결정-1--이름을-누가-보는가) | 설계(spec) 전 |
| 사용자가 친 이름이 모델 프롬프트로 나갈 때의 처리 | [`security.md`](security.md#열린-결정-2--사용자가-친-이름이-프롬프트로-나간다) | 설계(spec) 전 |
| 이름 말고 이메일도 받는가 | [`security.md`](security.md#열린-결정-4--이메일을-받는가) · [`erd.md`](erd.md#기존-데이터) | 설계(spec) 전 |
| 겸용 필드를 언제 떼는가 | [`contract.md`](contract.md#배포-순서와-정본-반영) | web 전환 배포 뒤 |

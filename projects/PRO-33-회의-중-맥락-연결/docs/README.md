# PRO-33 프로젝트 문서

갱신: 2026-08-19

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | 회의 맥락의 정본과 자동 분석의 책임을 server·ai가 어떻게 나누나 |
| [`erd.md`](erd.md) | 맥락·잠정 사건·근거·사람 수정·실패 범위가 어떻게 연결되나 |
| [`contract.md`](contract.md) | 회의 시작·발화 누적·정정·종료 인계에서 서비스가 무엇을 보장하나 |
| [`state.md`](state.md) | 맥락의 수명주기와 사건의 신뢰 단계를 어떻게 구분하나 |
| [`data-flow.md`](data-flow.md) | 데이터가 어디서 생기고 어떻게 복구·정정·삭제되나 |
| [`security.md`](security.md) | 시작 시점 기록과 현재 권한, 역할별 수정·삭제 경계를 어떻게 지키나 |
| [`qa.md`](qa.md) | 여러 구현 이슈가 함께 지켜야 할 통합 시나리오는 무엇인가 |
| [`ai-rubric.md`](ai-rubric.md) | ai의 사건 제안을 어떤 단위와 판정 기준으로 검증하나 |
| [`issue-map.md`](issue-map.md) | 레포별 구현 초안을 어떤 순서로 진행하나 |

## 관계

```mermaid
flowchart LR
    PRD["PRD<br/>범위·완료 기준"] --> ARCH["아키텍처<br/>책임·장애 경계"]
    ARCH --> ERD["ERD<br/>소유·관계"]
    ERD --> CONTRACT["계약<br/>식별·순서·멱등성"]
    CONTRACT --> SECURITY["보안<br/>현재 권한·삭제"]
    CONTRACT --> STATE["상태<br/>허용·금지 전이"]
    CONTRACT --> FLOW["데이터 흐름<br/>정상·실패·종료"]
    SECURITY --> QA["QA<br/>통합 판정"]
    STATE --> QA
    FLOW --> QA
    ERD --> RUBRIC["AI 루브릭<br/>근거·경계·역할 판정"]
    RUBRIC --> QA
    QA --> ISSUES["이슈 지도<br/>PRO-33-Ixx"]
```

## 아직 정하지 않은 것

- 사람이 수정한 필드를 문장 전체로 고정할지, 필드별로 고정할지는 구현 spec 전에 정한다.
- 잠정 사건을 더 이상 누적하지 않는 조건은 실제 회의의 과병합·누락 검토 뒤 정한다.
- 사용자가 기다릴 수 있는 지연 상한과 보존 기간은 실제 통합 경로를 계측한 뒤 정한다.

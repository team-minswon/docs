# PRO-34 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

갱신: 2026-09-11

회의가 끝나고 화자 분리가 끝나면 회의 분석이 자동으로 준비되고, 사용자는 산출물과 요약을 확인·수정해 확정한다.
확정하면 바뀐 내용을 기준으로 관계와 충돌을 다시 점검해 프로젝트 그래프에 편입하고 이전 회의와 잇는다.
아래 문서는 이 흐름을 heymoa-server·heymoa-ai·heymoa-web 이 함께 만들 때 공통으로 따를 기준이다.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | 흐름 계기·재점검·승인 지식 색인·커뮤니티를 어느 서비스가 맡는가 |
| [`state.md`](state.md) | 노트 하나의 분석 흐름이 어떤 상태를 거치고, 어디서 멈춤을 감지하는가 |
| [`contract.md`](contract.md) | 세 서비스 사이 어떤 약속이 바뀌고, 어떤 순서로 배포하는가 |
| [`erd.md`](erd.md) | 사람 수정·관계 이력·담당·기한·충돌·파생 데이터를 누가 어떤 모양으로 갖는가 |
| [`migration.md`](migration.md) | 운영에 쌓인 구형 분석 결과를 지난 노트에서 어떻게 읽기 전용으로 남기는가 |
| [`rollout.md`](rollout.md) | `pro-34` 를 dev 에 한 번에 들일 때 무엇으로 판정하고 어떻게 되돌리는가 |
| [`qa.md`](qa.md) | 세 서비스가 함께 통과해야 할 검증은 무엇인가 |
| [`issue-map.md`](issue-map.md) | 초안 ID와 기존 APP 번호의 대응, 구현 순서, 착수 조건. 새로 발행할 이슈는 없다 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture · 책임"]
    PRD --> STATE["state · 흐름 상태"]
    ARCH --> CONTRACT["contract · 바뀌는 약속"]
    STATE --> CONTRACT
    ARCH --> ERD["erd · 데이터 소유"]
    ERD --> MIG["migration · 구형 결과"]
    CONTRACT --> ROLLOUT["rollout · 병합과 되돌리기"]
    MIG --> ROLLOUT
    QA["qa · 공통 검증"] -->|"병합 관문"| ROLLOUT
    ROLLOUT --> ISSUES["이슈 지도 · 구현 순서"]
```

## 근거가 되는 제품 결정

- [회의 결과는 사람이 한 번에 검토하고 확정한다](../../../product/ledger/decisions.md#확정-최종-검토)
- [분석 후보는 승인 전 초안으로만 보존한다](../../../product/ledger/decisions.md#미검토-축적) — 이 원장은 사람이 요약과 **관계**를 검토한다고 적어 두었다. 이 프로젝트에서 사람은 최종 revision 된 명제와 요약을 검토하고 관계는 검토하지 않는다
- [사람이 고친 내용은 자동 갱신이 덮어쓰지 않는다](../../../product/ledger/decisions.md#수정-고정)
- [충돌 이벤트는 신뢰할 수 있을 때만 회의 중에 노출한다](../../../product/ledger/decisions.md#충돌-조건부-해제) — 이 프로젝트의 충돌 확인은 종료 후 검토다

## 아직 정하지 않은 것

- 확정 뒤 재점검 범위와 반영 신호의 형태 — PRD 열린 결정, 저장 흐름·서버 흐름 spec
- 세 서비스를 함께 띄우는 통합 테스트 공간을 어디에 어떻게 만들지 — PRO-34 밖의 작업이지만 병합 관문이 여기에 달려 있다. 기존 짝 검사는 없앤다
- 분석·재점검 단계의 멈춤 상한, 충돌 후보 수, 커뮤니티를 켜는 조건 — 실측 뒤
- 제품 모델·결정 원장의 "사람이 관계를 검토·확정한다" 문장을 "사람은 최종 revision 된 명제를 검토·확정하고 관계는 검토하지 않는다"로 고치는 일 — docs PR 병합 전

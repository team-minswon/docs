# PRO-52 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

| 문서 | 답하는 질문 |
|---|---|
| [`slo.md`](slo.md) | 사용자 기대를 어떤 SLI·SLO 로 지키나, SLA 는 왜 없나 |
| [`architecture.md`](architecture.md) | 자리 확인과 프레임 쓰기 경로가 어떻게 바뀌나 |
| [`qa.md`](qa.md) | pair 를 포함해 무엇으로 검증하나 |
| [`rollout.md`](rollout.md) | 어떤 순서로 배포하나 |
| [`issue-map.md`](issue-map.md) | 이슈가 몇 개이고 어떤 순서인가 |

만들지 않은 문서: `erd.md`(엔터티 변화 없음), `security.md`(권한 경계 변화 없음), `migration.md`(데이터 이전 없음).

```mermaid
flowchart LR
    PRD["PRD"] --> SLO["slo"]
    PRD --> ARCH["architecture"]
    ARCH --> QA["qa"]
    ARCH --> ROLL["rollout"]
    ROLL --> ISSUES["이슈 지도"]
```

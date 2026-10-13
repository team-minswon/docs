# PRO-59 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | heymoa-ai 안에서 배치 실행 지휘, 메모리 서버 어댑터, 프롬프트 원천이 어떤 책임을 갖나 |
| [`contract.md`](contract.md) | lab과 배포 파이프라인이 ai의 어떤 내부 경로를 부르고, 무엇을 약속받나 |
| [`security.md`](security.md) | 운영 회의를 lab 데이터셋으로 옮길 때와 운영 프롬프트를 쓸 때 무엇을 막나 |
| [`observability.md`](observability.md) | Langfuse 대신 Grafana에서 프롬프트 버전과 실패를 어떻게 보나 |
| [`rollout.md`](rollout.md) | 프롬프트 원천 전환과 Langfuse 제거를 어떤 순서로 내보내고 어떻게 되돌리나 |
| [`issue-map.md`](issue-map.md) | 구현 이슈 초안 여섯 개와 선행 관계 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture.md"]
    ARCH --> CONTRACT["contract.md"]
    ARCH --> SEC["security.md"]
    ARCH --> OBS["observability.md"]
    CONTRACT --> ROLL["rollout.md"]
    OBS --> ROLL
    CONTRACT & SEC & ROLL --> ISSUES["issue-map.md · 구현 순서"]
```

## 아직 정하지 않은 것

| 질문 | 결정 시점 |
|---|---|
| 고정 모델 소요의 기본값을 정책 값으로 둘지, 실행할 때 Grafana에서 읽을지 | spec |
| 배치에서 프로젝트 분석의 프로젝트 문맥을 무엇으로 채우나 | spec |
| 배치 실행 결과의 보관 기간과 동시 실행 상한 | spec |
| DB 원천을 끄는 설정 스위치를 둘지 | spec |
| 내부 회의를 가르는 기준, 운영 회의 데이터셋만의 보존 기간 | 데이터셋 반출 전 |
| lab 인스턴스 안에 무엇이 있나(SSM 읽기가 막혀 미확인) | lab 저장소 이관 전 |

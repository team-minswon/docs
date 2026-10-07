# PRO-57 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | 모듈이 어떻게 나뉘고, api·realtime 의 소속과 도메인 의존을 어떻게 푸는가 |
| [`risks.md`](risks.md) | 무엇이 조용히 깨질 수 있고, 아직 정하지 않은 것은 무엇인가 |
| [`qa.md`](qa.md) | 여러 이슈가 공유하는 기준선과 검증 시나리오는 무엇인가 |

만들지 않은 문서와 이유: 계약(계약 산출물이 변하지 않는 것이 목표), ERD·마이그레이션(테이블·관계·스키마가 바뀌지 않음), 출시(배포 절차 불변), 관측(로그·지표 이름 불변), 상태·데이터 흐름(바뀌는 상태·흐름 없음), 보안·연동(권한·외부 연동 경계 불변), 사용자 흐름(화면 흐름 불변).

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture · 모듈과 의존 규칙"]
    PRD --> RISKS["risks · 위험과 열린 결정"]
    PRD --> QA["qa · 기준선과 검증"]
    ARCH --> ISSUES["이슈 지도 · 구현 순서"]
    RISKS --> ISSUES
    QA --> ISSUES
```

## 아직 정하지 않은 것

[`risks.md`](risks.md) 의 「열린 결정」에 있다. 이슈별 설계는 `spec/APP-N/` 에서 정한다.

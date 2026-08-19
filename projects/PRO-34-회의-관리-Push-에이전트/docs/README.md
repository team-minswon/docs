# PRO-34 프로젝트 문서

갱신: 2026-08-19

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`erd.md`](erd.md) | 공동 Viewer와 Notifier의 상태·이력·사용자 처리를 누가 소유하는가 |
| [`contract.md`](contract.md) | server·ai·web이 어떤 순서·멱등성·복구 약속을 지키는가 |
| [`asyncapi.yml`](asyncapi.yml) | 기존 노트 STOMP 토픽에 어떤 Push 이벤트를 추가하는가 |
| [`openapi3.yml`](openapi3.yml) | 스냅숏 조회와 Notifier 설정·닫기를 어떤 HTTP 계약으로 제공하는가 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ERD["ERD · 상태 소유권"]
    ERD --> CONTRACT["계약 · 순서와 복구"]
    CONTRACT --> ASYNC["AsyncAPI · 실시간 변화"]
    CONTRACT --> HTTP["OpenAPI · 스냅숏과 명령"]
    ASYNC --> ISSUES["이슈 지도 · 구현 순서"]
    HTTP --> ISSUES
```

## 아직 정하지 않은 것

- `결정 충돌`과 `종료 임박`을 실제 Notifier로 여는 품질 게이트와 임계값은 미확인이다. 계약은 이벤트 형태만 고정하고 게이트를 통과하기 전에는 발행하지 않는다.
- 기존 노트 토픽의 구독 상한과 outbound queue가 공동 Viewer 갱신량을 감당하는지는 미확인이다. 구현 전 부하 대조가 필요하다.

# PRO-33 프로젝트 문서

갱신: 2026-08-19

> 정본: [PRD](../prd.md)

| 문서 | 내용 |
|---|---|
| [architecture.md](architecture.md) | server·ai·web·PRO-34의 책임과 DB 경계 |
| [agent-workflow.md](agent-workflow.md) | 실시간 S3, 후처리, 사람 확인, 검색 workflow |
| [erd.md](erd.md) | 후보·전이·근거·발행·승인 항목·검색 투영 |
| [contract.md](contract.md) | 서비스 간 의미 계약과 멱등·오류 규칙 |
| [openapi3.yml](openapi3.yml) | 동기 API 초안 |
| [asyncapi.yml](asyncapi.yml) | 발행·검색 투영 event 초안 |
| [state.md](state.md) | run·줄·사람 행동·검색 투영 상태 |
| [data-flow.md](data-flow.md) | 실시간·후처리·확인·삭제 흐름 |
| [security.md](security.md) | 권한·원문·로그·삭제 경계 |
| [qa.md](qa.md) | 프로젝트 통합 검증 |
| [ai-rubric.md](ai-rubric.md) | AI workflow 평가 루브릭 |
| [issue-map.md](issue-map.md) | 레포별 구현 이슈와 의존성 |

## 문서 읽는 순서

~~~mermaid
flowchart LR
    PRD["PRD"] --> ARCH["architecture"]
    ARCH --> FLOW["agent workflow"]
    FLOW --> DATA["ERD·state·data flow"]
    DATA --> CONTRACT["contract·OpenAPI·AsyncAPI"]
    CONTRACT --> QA["QA·AI rubric"]
    QA --> ISSUE["issue map"]
~~~

## 확정한 경계

- heymoa와 heymoa_ai는 같은 PostgreSQL 인스턴스의 별도 논리 DB다.
- server는 원본·후보·전이·근거·발행·사람 행동·승인 항목·권한·삭제를 소유한다.
- ai는 실시간·후처리 계산과 재구축 가능한 검색 투영을 소유한다.
- 두 DB 사이에 FK, view, cross-database join, 분산 transaction을 만들지 않는다.
- PRO-34는 PRO-33의 발행 event를 소비해 projection과 알림을 만든다. 후보와 지식은 소유하지 않는다.
- 자동 회의 간 링크, 실시간 검색 주입, 검증되지 않은 관계 자동 생성은 범위 밖이다.

## 구현 전에 닫을 것

- 기존 meeting_items와 승인 항목의 단일 정본 통합 위치
- 실제 사용자 자료로 정할 사람 화면 줄 예산
- 원문 회귀와 이름 보정 후처리의 활성화 조건
- 사람이 쓴 질의에서 pg_trgm보다 나은 경우에만 추가할 pgvector·RRF
- 실제 제품 질의와 사람 관계 자료로 검증한 관계 종류

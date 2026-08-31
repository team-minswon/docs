# PRO-34 프로젝트 문서

갱신: 2026-08-19

> 정본: [PRD](../superseded-agent-lane/prd.md)

| 문서 | 내용 |
|---|---|
| [erd.md](erd.md) | PRO-33 정본과 PRO-34 projection·전달 상태의 소유 경계 |
| [contract.md](contract.md) | event 소비, snapshot 복구, Notifier·receipt 규칙 |
| [openapi3.yml](openapi3.yml) | projection snapshot과 설정·receipt API |
| [asyncapi.yml](asyncapi.yml) | PRO-33 입력 event와 web 출력 event |
| [issue-map.md](issue-map.md) | 레포별 구현 초안과 선행 관계 |

## 고정한 경계

- PRO-34는 PRO-33의 커밋된 발행만 소비한다.
- 원 후보·전이·근거·사람 확인·승인 지식을 복제하지 않는다.
- projection은 PRO-33 snapshot과 ordered event log에서 재구축할 수 있다.
- consumer checkpoint·재구축 가능한 projection·delivery feed·outbox·Notifier 설정·receipt·전달 결과는 PRO-34가 소유한다.
- 검색·임베딩·지식 그래프·recursive CTE는 PRO-34 범위가 아니다.
- 기존 WebSocket 경로를 우선 재사용하며 새 broker는 만들지 않는다.

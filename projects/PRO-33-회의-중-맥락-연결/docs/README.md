# PRO-33 프로젝트 문서

갱신: 2026-08-19

> 정본: [PRD](../prd.md)

## 읽는 순서

1. [PRD](../prd.md): 사용자 문제와 전체 결과
2. [context-delta.md](context-delta.md): final 전사가 후보 줄·전이·근거가 되는 과정
3. [knowledge-graph-retrieval.md](knowledge-graph-retrieval.md): 사람 승인, 이전 결정 연결, RRF, 챗봇 인용
4. [architecture.md](architecture.md): 서비스·DB 소유 경계
5. [data-flow.md](data-flow.md), [agent-workflow.md](agent-workflow.md), [state.md](state.md): 실시간·후처리·승인·조회 흐름
6. [erd.md](erd.md): 모든 엔터티와 전체 컬럼·키·제약·인덱스
7. [contract.md](contract.md), [openapi3.yml](openapi3.yml), [asyncapi.yml](asyncapi.yml): 서비스 경계
8. [security.md](security.md), [qa.md](qa.md), [ai-rubric.md](ai-rubric.md): 보안·통합·AI 판정
9. [issue-map.md](issue-map.md): 구현 순서와 레포별 이슈

## 용어

| 용어 | 정의 |
|---|---|
| final segment | STT `<end>`로 확정된 한 발화 원본 |
| context line | 여러 발화에 걸쳐 갱신되는 승인 전 논의 줄 |
| delta | AI가 제안한 줄의 완전한 현재값 |
| transition | 코드가 before/after diff로 만든 줄 변경 |
| event log | server DB의 커밋된 불변 사건 원장 |
| service delivery feed | event log를 PRO-34에 순서대로 전달하는 파생 경계 |
| approval revision | 사람 행동을 승인 항목·관계·근거에 원자적으로 적용한 버전 |
| knowledge graph | server DB가 소유하는 승인 노드·관계·변경 사건·근거 |
| search projection | AI DB에 복제한 재구축 가능한 검색 행 |
| RRF | `pg_trgm`과 `pgvector`의 순위를 조합하는 reciprocal rank fusion |

## 확정한 경계

- `heymoa`와 `heymoa_ai`는 같은 PostgreSQL 18 인스턴스의 별도 논리 DB다.
- server는 원본·후보·사람 행동·승인 그래프·권한·삭제를 소유한다.
- ai는 분류·추출·후처리·embedding·RRF와 검색 projection을 소유한다.
- 두 DB 사이에 FK, view, cross-database join, 분산 transaction을 만들지 않는다.
- PRO-34는 PRO-33 event로 Viewer projection·알림을 만들며 후보·지식·검색을 소유하지 않는다.
- `pg_trgm + pgvector → RRF`는 채택한 검색 경로다. BM25는 포함하지 않는다.

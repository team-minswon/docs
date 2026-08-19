# 승인 지식 그래프와 RRF 검색

갱신: 2026-08-19

## 승인 경계

```mermaid
flowchart LR
    C["후보 줄·관계·근거"] --> H["사람 확인·수정·기각·미루기"]
    H --> R["승인 revision"]
    R --> N["지식 노드"]
    R --> E["변경 사건·관계"]
    R --> V["전사·passage 근거"]
```

후보는 승인 그래프에 직접 들어가지 않는다. 한 승인 revision은 사람 행동, 노드 버전, 관계·변경 사건, 근거, projection outbox를 하나의 server transaction으로 반영한다. 일부만 성공하면 기존 승인 현재 상태를 유지한다.

## 그래프 개체

| 개체 | identity·변경 규칙 |
|---|---|
| AgendaThread | 프로젝트에서 이어지는 논의 주제 |
| AgendaOccurrence | 특정 회의에서 다룬 안건. 실시간 상태와 회의 후 결론을 분리 |
| Decision | 불변 명제 버전. 내용 변경 시 새 버전 생성 |
| DecisionResolution | 새 결정이 이전 결정을 전체 대체·일부 대체·공존·철회하는 근거 있는 사건 |
| ActionItem | 안정 ID를 가진 지속 개체 |
| ActionItemChange | 생성·내용·담당·기한·상태 변경 사건 |
| Question / Answer | 질문은 지속 개체, 답은 별도 노드. 미답변을 정상 상태로 보존 |
| StatusReport / Insight | 사람이 승인한 상태 공유·통찰 |
| CanonicalTopic | 검색·탐색용 정규화 주제. 결정 충돌 identity를 대신하지 않음 |
| Evidence | 전사 segment 또는 첨부 passage와 항목·사건을 `SUPPORTS`, `CONDITIONS`, `REFUTES`, `RETRACTS`, `REFERENCES`로 연결 |

관계는 문장으로 읽히는 한 방향만 저장한다. 근거·상태·시간·승인이 필요한 변경은 직접 edge 한 개로 누르지 않고 `DecisionResolution`, `ActionItemChange`처럼 사건으로 만든다.

## 이전 결정 연결

```mermaid
flowchart LR
    D0["K-41<br/>전 플랫폼 8/21"]
    R["R-9<br/>PARTIALLY_SUPERSEDES"]
    D1["K-52<br/>웹 8/21"]
    D2["K-53<br/>모바일 9/4"]
    S2["S-102<br/>일정 변경 제안"]
    S3["S-103<br/>합의"]

    R -->|AFFECTS_PREVIOUS| D0
    R -->|NEW_DECISION| D1
    R -->|NEW_DECISION| D2
    D1 -->|EVIDENCED_BY| S2
    D2 -->|EVIDENCED_BY| S2
    R -->|EVIDENCED_BY| S3
```

이전 전사와 새 전사를 본문 유사도로 직접 붙이지 않는다. 사람이 확인한 결정·해소 사건을 통해 각 시점의 전사 근거가 연결된다.

## 두 DB의 동기화

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant DB as heymoa DB
    participant A as heymoa-ai
    participant IDX as heymoa_ai DB

    S->>DB: approval revision + graph + outbox commit
    S-->>A: self-contained UPSERT/DELETE revision
    A->>IDX: source_revision 단조 적용
    A->>A: search_text 정규화 + embedding 생성
    A->>IDX: projection + embedding commit
    A-->>S: applied source_revision
```

event payload는 DB 간 join 없이 투영할 수 있게 `source_id`, `source_revision`, scope, text, kind, citation IDs, deletion state를 가진다. AI DB는 재구축할 수 있으며 server DB와 FK·view·cross-database join을 만들지 않는다.

## RRF retrieval

```mermaid
sequenceDiagram
    participant C as 챗봇 orchestration
    participant S as heymoa-server
    participant A as heymoa-ai retriever
    participant IDX as heymoa_ai DB
    participant DB as heymoa DB

    C->>S: query + project scope
    S->>S: 사용자 권한 검사
    S->>A: query + 허용 scope + candidate budget
    par keyword lane
        A->>IDX: pg_trgm 순위
    and vector lane
        A->>IDX: pgvector 순위
    end
    A->>A: RRF score = Σ 1/(k + rank)
    A-->>S: source IDs + revisions + ranks + citations
    S->>DB: 현재 권한·삭제·승인 revision 일괄 재검사
    S-->>C: 허용된 맥락 + citation
```

- 키워드 경로는 `pg_trgm`, 의미 경로는 `pgvector`다. BM25는 사용하지 않는다.
- RRF는 두 경로의 점수 크기를 직접 비교하지 않고 순위만 합친다.
- 한 lane이 timeout/장애인 경우 나머지 lane 결과를 반환하되 degraded 상태를 남긴다.
- RRF는 관계를 확정하거나 현재 결정을 판정하지 않는다. 그 질문은 server의 구조화 조회가 답한다.
- 기본 챗봇 질의는 `APPROVED_KNOWLEDGE`만 검색하고 반환된 citation ID로 원 segment를 읽는다. `TRANSCRIPT` 전체 검색은 명시적 전사 검색 모드에서만 사용한다.
- PRO-33은 retrieval 요청 수락부터 권한 재검사를 마친 맥락·citation 반환까지 계측한다. 질문 계획, multi-hop 순회, 답변 생성, SSE 첫 token과 전체 TTFT는 챗봇 영역이 소유한다.

## 구조화 조회 경계

`heymoa-server`는 ID로 지식 항목·직접 관계·근거를 찾고, 프로젝트의 현재 결정·할 일·미답변 질문을 JPQL/direct repository 조회로 반환한다. 재귀 CTE, 가변 깊이 API, 질문별 hop 계획은 PRO-33에 두지 않는다. 챗봇이 multi-hop을 필요로 할 때는 챗봇 영역의 별도 spec에서 순회 예산·cycle guard·권한 필터를 함께 정한다.

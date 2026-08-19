# 아키텍처 변경 제안

갱신: 2026-08-19

- 제품 경계: [회의 결과 정리](../../../product/definition/domains/회의-결과-정리/README.md), [프로젝트 기억](../../../product/definition/domains/프로젝트-기억/README.md)
- 기술 결정: [프로젝트 기억의 관계를 PostgreSQL 안에 둔다](../../../adr/0021-graph-in-postgresql.md)
- 상세 workflow: [`agent-workflow.md`](agent-workflow.md)

## 결론

PRO-33은 회의 안에서 전사가 실시간 줄·전이·근거가 되고, 사람이 확인한 회의 항목으로 넘어가는 지식 층을 만든다. 실시간 화면과 회의 기록은 같은 산출물이 아니다. 실시간 화면은 진행 중인 줄을 보여 주고, 회의 기록은 별도 후처리와 사람 행동을 거친다.

승인 지식 그래프는 PRO-33의 필수 범위다. 다만 AI 유사도만으로 회의 간 관계를 확정하지 않는다. 현재 그래프에는 사람이 승인한 항목·관계·변경 사건·근거만 들어간다.

## 서비스와 DB 경계

```mermaid
flowchart LR
    subgraph SERVER["heymoa-server · heymoa DB"]
        direction TB
        SOURCE[("원본<br/>note·session·transcript segment")]
        LIVE[("실시간 후보<br/>line·transition·evidence")]
        PUB[("발행 원장<br/>emitted event")]
        PROPOSAL[("검토 제안<br/>typed graph effect")]
        HUMAN[("사람 행동<br/>confirmation")]
        ITEM[("승인 회의 항목·근거")]
        REL[("검증된 관계형 그래프")]
        SOURCE --> LIVE --> PUB
        LIVE --> PROPOSAL --> HUMAN --> ITEM
        ITEM --> REL
    end

    subgraph AI["heymoa-ai"]
        direction TB
        S3["상태 델타 추출<br/>S3는 연구 코드명"]
        POST["후처리<br/>추가·이름 보정"]
        PUT["분류·추출·지식 효과 제안"]
        SEARCH[("heymoa_ai DB<br/>검색 투영")]
    end

    WEB["heymoa-web<br/>Viewer·검토"]
    PUSH["PRO-34 Push Agent<br/>projection·Notifier"]

    SOURCE -->|"권한·확정 전사·현재 화면"| S3
    S3 -->|"delta ordinal·code diff·source ref"| LIVE
    PUB --> WEB
    PUB --> PUSH
    LIVE -->|"회의 종료 입력"| POST
    POST -->|"추가 줄·kind 보정·경고"| LIVE
    LIVE -->|"고정 review revision"| PUT
    PUT -->|"typed effect·근거"| PROPOSAL
    PROPOSAL -->|"검토 projection"| WEB
    WEB -->|"확인·부인·미룸·수정"| HUMAN
    ITEM -->|"source revision"| SEARCH

    classDef server fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#3b0764,stroke-width:2px
    classDef web fill:#f3f4f6,stroke:#6b7280,color:#111827,stroke-width:2px
    class SOURCE,LIVE,PUB,PROPOSAL,HUMAN,ITEM,REL server
    class S3,POST,PUT,SEARCH ai
    class WEB,PUSH web
    style SERVER fill:#eff6ff,stroke:#2563eb,stroke-width:2px
    style AI fill:#faf5ff,stroke:#9333ea,stroke-width:2px
```

### `heymoa` DB

server가 원본, 실시간 후보, 사람 행동, 승인 회의 항목과 검증된 관계를 소유한다.

- 실시간 정체는 `event_id`이며 `kind`가 아니다.
- 현재 줄은 전이 이력에서 다시 만들 수 있어야 한다.
- 후보는 `CANDIDATE` 제약을 유지한다. 사람 확정은 후보 row를 승인 상태로 바꾸지 않고 별도 행위로 남긴다.
- 승인 지식 그래프를 회의 항목·현재 프로젝트 상태의 단일 정본으로 삼고 기존 읽기 경로를 migration한다. 병렬 정본을 만들지 않는다.
- PostgreSQL에 노드·관계·변경 사건·근거를 관계형으로 저장한다. AI 제안은 사람 승인 revision 전에 현재 그래프가 되지 않는다.

### `heymoa_ai` DB

ai DB는 다시 만들 수 있는 검색 투영만 소유한다.

- 키워드 `pg_trgm`과 의미 `pgvector`를 병렬 실행하고 RRF로 순위를 합친다. BM25는 사용하지 않는다.
- RRF 결과는 후보일 뿐이며 server가 현재 권한·삭제·승인 revision을 재검사한다.
- 검색 row는 text, scope, 원본 ID, `source_revision`, 삭제 상태를 스스로 가져야 한다.
- 같은 PostgreSQL 인스턴스를 써도 DB 간 join·FK·분산 트랜잭션을 사용하지 않는다.

## 처리 레인

| 레인 | 주기 | 책임 | 정본 |
|---|---|---|---|
| 실시간 상태 델타 | 전사 묶음마다 | 화면 상태 delta를 한 번 호출로 만들고 코드 diff로 전이를 유도 | server에 커밋된 line·transition·evidence |
| 후처리 | 세션 종료 또는 별도 주기 | 놓친 줄 추가, 이름 보정, 파생 kind, 계약 검사 | 실시간과 독립 진입점. server가 검토 revision을 보존 |
| 사람 | 사용자 행동마다 | 확인·부인·미룸·수정 | server의 `human_confirmation` |
| 검색 | 질의마다 | 후보 검색과 근거 반환 | ai 검색 투영. 승인 현재 상태의 정본 아님 |

레인의 주기가 다르므로 한 LangGraph에 묶지 않는다. checkpointer는 실시간·후처리에 붙이지 않고, 복구는 server 원본 전사 재생과 멱등 적용으로 처리한다.

## PRO-33과 PRO-34 경계

| 책임 | PRO-33 | PRO-34 |
|---|---|---|
| 줄·전이·근거 생성과 저장 | 소유 | 읽기만 |
| 불변 event의 의미·revision·ordered log·snapshot | 소유 | 소유하지 않음 |
| log에서 파생한 내부 service delivery feed | 생성 계약 소유 | consumer checkpoint와 재생 소유 |
| Viewer 항목 projection과 접힘·강조 | 발행 가능한 정보를 제공 | 소유 |
| Notifier on/off·억제·전달 | 이벤트 의미만 제공 | 소유 |
| 사람의 내용·근거·상태 정정 | 정본 반영 | 입력을 PRO-33에 전달 |
| 승인 항목·지식 저장·검색 투영 | 소유 | 소유하지 않음 |

PRO-34가 `CONTEXT_LINE`이나 지식 그래프를 직접 조회하면 경계 위반이다. PRO-34는 service 권한으로 PRO-33 snapshot과 그 cutoff 다음 event를 전달하는 feed만 소비한다. event log는 DB 저장 원장이고 feed는 그 record를 전달하는 파생 경계다. broker·polling·내부 module 호출 중 전달 방식은 제품 통합 전에 확정한다.

## 실험에서 반영한 결정

| 결론 | 반영 |
|---|---|
| 모델은 줄 쓰기가 안정적이고 분류 판정은 흔들림 | 모델 출력은 delta, 정체는 event ID, 전이는 코드 diff |
| 조각 병합은 근거 recall에 필요 | 잘린 segment가 아니라 병합 묶음 전체를 근거로 보존 |
| persistent LangGraph state가 DB보다 비쌈 | checkpointer 없이 Postgres 지속 상태와 전사 재생 사용 |
| 실시간 화면과 회의 기록의 목적이 다름 | 후처리가 실시간 과거 줄을 조용히 수정하지 않음 |
| `kind` 재분류는 이름 품질을 높여도 고정 예산 화면 이득이 없음 | 후처리 rekind 채택을 소비 방식 결정까지 보류 |
| 회의 안 lane별 검색·관계 확장의 이득 미입증 | 매 발화 실시간 검색은 제거하고, 승인 후 retrieval에만 RRF 사용 |
| 키워드와 의미 질의의 장점이 다름 | `pg_trgm + pgvector → RRF`를 채택하고 lane별 품질·지연 계측 |
| 결과 run 사이 재현이 낮음 | run ID와 prompt hash를 1급 계보로 보존하고 사람 판정 자동 이식 금지 |
| 사람 확정 경로가 비어 있음 | `CONFIRMED·REJECTED·DEFERRED·EDITED` 행위를 별도 구현 과제로 둠 |

## 기각·보류를 되살리지 않는 규칙

- 실시간 이탈 알람은 만들지 않는다. 사후 표시 대안도 사람 검토 전 확정하지 않는다.
- 자동 회의 간 링크를 만들지 않는다.
- 모델에게 전역 관계·승인·변화 종류를 직접 판정시키지 않는다.
- 실시간 입력에 매 발화 검색 결과를 주입하지 않는다.
- `INSIGHT`를 지금 즉시 삭제하거나 `SPEC·REFERENCE·OPINION`으로 migration하지 않는다. 사람 검토 전에는 열린 가설이다.
- 관계형 저장소를 택했다는 이유로 `ABOUT`, `SHARES_EVIDENCE`, `SUPERSEDES`를 자동 생성하지 않는다.
- 실측 전 latency·정확도 목표를 새로 만들지 않는다. 연구 게이트의 미통과와 제품 수용 결정은 구분한다.

## 장애 격리

| 실패 | 계속되어야 하는 것 | 복구 |
|---|---|---|
| S3 호출·parse 실패 | 전사 저장·회의 진행·종료 | 원 입력 ID로 재시도, 실패 범위 표시 |
| 후보 저장 실패 | 원 전사·이전 커밋·사람 행동 | 같은 입력·run·prompt revision으로 원자 재적용 |
| 발행 실패 | 후보 전이와 근거 | 원자 snapshot cutoff 또는 마지막 적용 meeting event sequence 다음부터 재생 |
| 후처리 실패 | 실시간 화면과 기존 검토 행동 | 실패 node만 새 run으로 재시도하고 차이 보존 |
| 사람 반영 실패 | 기존 승인 항목 | 같은 confirmation ID로 전체 반영 재시도 |
| 검색 투영 지연 | server 현재 상태·권한 조회 | source revision catch-up, 삭제는 즉시 제외 |

## 구현 상태 표기

이 문서는 연구 설계와 제품 목표를 구분한다.

- 연구 구현·시험 있음: S3 4-node 위상, 후처리 graph 계약, 근거 보존·검색 비교 실험
- 제품 통합 미확인: server↔ai API, RDS schema, Viewer delivery feed, 사람 확인 쓰기 경로
- 채택: PostgreSQL 승인 지식 그래프, `pg_trgm + pgvector → RRF`, server 최종 재검사
- 보류: rekind 소비, 지식 축 세분화, 후보 예산·RRF k
- 금지 또는 범위 밖: 실시간 이탈 알람, AI 유사도만으로 회의 간 관계 확정

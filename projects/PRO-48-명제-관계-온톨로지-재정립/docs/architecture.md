# 아키텍처 변경 제안

갱신: 2026-09-18. 기존 기술 설계의 비교 후보와 영역 ID는 유지한다. 최신 실행 단위는 [8개 lane 이슈 지도](issue-proposals/README.md), 공통 평가·채택 규칙은 [요구사항 검토](research/requirements-review.md)를 따른다. 아래 “선택한 이유”는 기존 설계 근거이며 새로운 실험의 채택 결론을 대신하지 않는다.

- 관련 정본: docs [`architecture/`](../../../architecture/)의 서비스 경계, heymoa-ai `docs/design/agent-graphs.md`(채팅·분석 그래프), `docs/design/live-lane.md`(실시간 lane), PRO-44 [아키텍처](../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/docs/아키텍처.md)(턴 스트림)
- 영향받는 서비스: `heymoa-ai`(대부분), `heymoa-server`(명제 원장 전달, 온톨로지 저장·확정), `heymoa-web`(단계 표시 필드 해석, 검토 표시)
- 기준 코드: heymoa-ai `pro-34/meeting-results-project-links`(`caabd042`). 이 브랜치는 2026-09-14 기준 `dev`에 병합되지 않았다

## 현재 책임

### 문답 에이전트

```mermaid
flowchart LR
    WEB["heymoa-web 질문"] --> SERVER["heymoa-server<br/>턴 시작 · 범위 검증"]
    SERVER --> ORCH["orchestrate<br/>답 쓰기와 읽기 판단을 함께"]
    PRE["Corrective 리트리버<br/>붙인 회의록 요약 · 짧은 전사<br/>노트 목록 · 승인 항목 색인<br/>낱말 겹침이 모자라면 전사 선검색"] --> ORCH
    ORCH --> DIRECT["직결 읽기 도구<br/>notes.read · transcripts.search<br/>project.knowledge 네 개"]
    DIRECT --> ORCH
    ORCH --> HANDOFF["handoff_linear · handoff_github<br/>연동된 것만 보임"]
    HANDOFF --> ORCH
    SERVER -.->|"노트 컨텍스트에 candidateLedger"| DROP["NoteContextBody 에 필드 없음<br/>받은 뒤 버림"]

    classDef gap fill:#ffe3e3,stroke:#c92a2a,color:#000
    class DROP,DIRECT gap
```

`orchestrate`가 답을 쓰면서 직결 읽기 도구 여섯 개와 외부 연동 위임 둘을 함께 본다. 하위 에이전트 구조는 외부 연동에만 쓰이고, `ResolvedProfile.connected_providers`가 `integrations`에 이름이 있는 provider만 남기므로 자격 증명이 필요 없는 하위 에이전트는 모델에게 보이지 않는다. 하위 에이전트의 모델 노드는 `assemble(prompt.text, {})`로 프롬프트를 만들어 근거 블록 없이 `task` 문자열만 본다. 단계 카드(`ToolCards`)는 위임 호출을 `skips`로 빼고 안쪽 조회만 카드로 낸다.

### 검색과 관계 읽기

| 경로 | 질의 | 표면 축 | 의미 축 | 관계 확장 | 코드 |
|---|---|---|---|---|---|
| 문답 전사 검색 | 사용자 질문 문장 | `PgTrigramSearch`의 `similarity` | `PgVectorSearch`, 질의는 `aembed_query` | 없음 | `FusedSearch` 순위 융합, `search_scope_first` |
| 실시간 명제 선별 | 발화 배치(앞 맥락 포함 여부는 정책) | `similarity(candidate.content, :text)` | `candidate_index` 임베딩 | 없음 | `retrieve_proposals`, `ShortlistIndex.measure_axes` |
| 회의 뒤 충돌 판정 | 이번 회의 명제 본문 | `similarity(item.content, query)` + 문턱 | 질의도 `aembed_documents` | `GraphRetriever` | `ProjectCandidates` |
| 문답 승인 지식 | 모델이 앞 목록에서 고른 항목 번호 | 없음 | 없음 | `project_knowledge_graph` 도구 | `tools/knowledge_graph.py` |

임베딩은 질의와 문서를 구분하지 않는다. 설정은 `policies/heymoa.yml`의 `gateway.embedding`이고 차원은 `persistence/search/embeddings.py`의 `DIMENSIONS`와 마이그레이션에 함께 박혀 있다.

### 온톨로지 정의

```mermaid
flowchart LR
    ENUM["코드 enum<br/>proposal.py · meeting_relation.py<br/>project_relation.py"] --> SCHEMA["손으로 쓴 출력 스키마<br/>meeting_output.py 등"]
    PROMPT["Langfuse 프롬프트<br/>코드와 다르면 경고"] --> RUN["실시간 분류 · 회의 분석 · 프로젝트 분석"]
    SCHEMA --> RUN
    RUN --> STORE["heymoa-server 보존<br/>knowledge_relations.kind · label · definition_version"]
```

관계 종류에는 이름표·허용 끝점·버전만 있고, 정의문·반례·선택 규칙은 없다. 실시간 출력 스키마는 실행 중에 만들지만(`build_output_schema`) 회의 뒤 관계 출력 스키마는 종류별로 직접 작성한다.

## 바뀐 책임

### 1. 답 쓰기와 읽기를 나눈다

```mermaid
flowchart TD
    PRE["Corrective 리트리버<br/>매 턴 미리 싣기 · 그대로"] --> ORCH["orchestrate<br/>답만 쓴다 · 직결 읽기 도구 없음"]
    ORCH -->|"handoff_knowledge(intent, task)"| PREP["prep<br/>스코프 목록 · 승인 항목 색인만 싣기<br/>대화 이력은 비움"]
    PREP --> LOOP["읽기 하위 에이전트 루프<br/>parallel_tool_calls=False"]
    LOOP --> TOOLS["intent 별 도구 묶음"]
    TOOLS --> LOOP
    LOOP -->|"도구를 더 부르지 않음"| COLLECT["collect<br/>번호 붙은 근거 묶음"]
    LOOP -->|"같은 호출 반복 · 연속 실패 · 단계 상한"| STOP["stop<br/>읽은 것까지 + 멈춘 사유"]
    STOP --> COLLECT
    COLLECT --> ORCH
    ORCH --> EXT["handoff_linear · handoff_github<br/>그대로"]
```

| intent (제안) | 읽는 것 | 도구 묶음 (제안) | 보이는 조건 (제안) |
|---|---|---|---|
| `live` | 진행 중인 회의의 명제 원장, 그 회의 전사 | 명제 원장 읽기(새), `transcripts.search` | 턴 범위에 노트가 있다 |
| `meeting` | 끝난 회의의 요약·전사 | `notes.read`, `transcripts.search` | 항상 |
| `project` | 승인 항목, 진입점 → 관계 확장, 커뮤니티 | `project.knowledge`(목록·상세·요약), 관계 확장 검색(새), 커뮤니티 읽기(새) | 턴 범위에 프로젝트가 있다 |

- **위임 노출.** 자격 증명이 필요 없는 도구 묶음만 쓰는 provider는 연동 여부와 관계없이 보인다. 연동이 필요한 provider는 지금처럼 `integrations`로 거른다. 판정에 도구 카탈로그(`ToolCatalog.needs_credentials`)가 필요하므로 판정 자리는 application 정책이 아니라 `Binding`이다.
- **스코프 필터와 프롬프트 캐시.** intent를 턴 범위로 숨기면 위임 도구 스키마가 턴마다 달라진다. `binding.py`는 "연동은 대화 중에 안 바뀌어 캐시가 대화 단위로 유지된다"는 전제로 짜여 있다. 스코프 필터가 캐시 적중률을 떨어뜨리는지 계측하고, 떨어지면 모든 intent를 보이고 도구가 "범위에 프로젝트가 없음"으로 답하는 방식으로 되돌린다.
- **하위 에이전트의 입력.** 모델 노드가 오케스트레이터와 같은 리트리버 섹션 중 스코프 목록과 승인 항목 색인만 받는다. 대화 이력은 계속 보지 않는다. 오케스트레이터는 `task`에 대명사를 풀어 쓴 독립 문장을 넣는다.
- **근거 묶음.** 하위 에이전트가 읽은 조각은 `AgentContext.references` 번호표로 번호를 받는다. 오케스트레이터는 같은 번호표를 보므로 근거 묶음의 번호를 그대로 인용한다. 묶음에는 읽지 못한 범위와 멈춘 사유를 함께 싣는다. 크기는 `RenderingLimits.tool_result_chars`를 따른다.
- **쓰기 금지.** 읽기 하위 에이전트의 intent에는 쓰기 묶음을 둘 수 없다. 지금 `_validate_profile`이 직결 도구에만 거는 쓰기 금지를 이 provider에도 건다.
- **단계 표시.** 위임 호출도 카드로 낸다. 안쪽 조회 카드는 부모 위임 호출을 가리키는 필드를 싣는다([contract.md](contract.md)). 하위 에이전트 모델의 계획 문장은 지금처럼 `thinking_delta`로 흘린다.

### 2. 진입점을 찾고 승인 관계로 넓힌다

```mermaid
flowchart LR
    QUERY["질의<br/>문답 질문 · 회의 명제"] --> TERMS["낱말 추출<br/>문답 질의만"]
    TERMS --> AXES["색인 두 축 측정<br/>표면: E1 결과 · 의미: E2 결과"]
    AXES --> RANK["축별 문턱 + 순위 융합<br/>상위 N 이 진입점"]
    PICK["사용자가 지목한 항목"] --> GR["GraphRetriever<br/>한 승인 버전 · 방향 · 깊이 · 예산"]
    RANK --> GR
    GR --> OUT["항목 + 실제 관계<br/>답에 쓸 경로를 관계로 되짚음"]
    GR -->|"상한 도달"| PART["부분 결과 + 읽지 못한 frontier<br/>+ 종료 사유"]
```

`ProjectCandidates`의 `_candidates_of`(문턱과 순위 융합)와 `_expand_targets`(색인 읽기와 관계 확장)를 application 서비스 하나로 떼어 충돌 판정과 문답 `project` intent가 함께 쓴다. 다시 모으기(`max_recollections`)와 수집 보고(`TargetCollectionReport`)는 충돌 판정에 남긴다. 두 경로의 질의가 다르므로 질의를 만드는 일은 호출하는 쪽이 한다. 문답은 질문에서 낱말을 추출하고 의문사를 뺀다(`context_sufficiency.question_terms`를 기반으로 한다). 충돌 판정은 명제 본문을 그대로 쓴다. 표면 축 연산과 임베딩 질의 지시문은 실험 결과(`E1`·`E2`, [qa.md](qa.md))로 정한다.

회의 중 명제에는 관계 확장을 쓰지 않는다. 회의 중에는 명제 사이 관계가 확정되지 않아 `live` intent는 명제 원장과 검색으로만 읽는다.

### 3. 프로젝트 전반 질문에는 커뮤니티를 쓴다

```mermaid
flowchart LR
    SERVER["heymoa-server<br/>승인 항목 · 관계"] --> SYNC["색인 따라잡기<br/>ProjectIndexCatchUp"]
    SYNC --> CALC["hierarchical_leiden<br/>modularity · 고정 seed · 균일 가중"]
    CALC --> STORE[("heymoa-ai DB<br/>커뮤니티 · 구성원<br/>승인 버전 표시")]
    STORE --> READ["project intent 의<br/>커뮤니티 읽기"]
    FLAG{"프로젝트 플래그"} -->|"꺼짐"| NONE["계산도 조회도 안 함"]
    FLAG -->|"켜짐"| CALC
    CALC -->|"실패"| KEEP["이전 승인 버전 결과 유지 · 실패 기록"]
```

PRO-34 결정(`docs/pro-34/specs`의 `docs/architecture.md`·`docs/erd.md`)을 요약하면 다음과 같다. 커뮤니티는 heymoa-ai DB에 두는 파생 데이터이고, 서버 원본에서 언제든 다시 만들 수 있어야 하며, heymoa DB에 쓰지 않는다. 계산은 GPL인 `leidenalg`·`igraph` 대신 MIT인 `graspologic-native`를 쓰고, 플래그를 켠 프로젝트의 확정마다 다시 계산한다. PRO-48은 계산 결과를 문답이 읽는 경로와 재구축 절차를 더한다. 커뮤니티마다 요약문을 모델로 만들지는 정하지 않았다. 지금은 구성원 항목과 관계를 읽는다.

`hierarchical_leiden`의 `max_cluster_size`는 상한을 보장하지 않는다. 2026-09-14 로컬 실측에서 크기 상한 2를 줬을 때 크기 3인 삼각형이 더 나뉘지 않고 최종 묶음으로 남았다. 계산 결과의 묶음 번호는 실행마다 달라질 수 있으므로 이전 결과와 잇는 키로 쓰지 않는다.

### 4. 종류 정의가 출력 스키마와 프롬프트를 만든다

```mermaid
flowchart LR
    LABEL["사람 라벨<br/>R1"] --> VOCAB["어휘 후보<br/>정의문 · 반례 · 선택 기준"]
    VOCAB --> DEF[("종류 정의 데이터<br/>이름표 · 끝점 · 역할 · 효과<br/>후처리 항목 · 문장 형식 · 정의 버전")]
    DEF --> GEN_SCHEMA["출력 스키마 생성<br/>종류별 전용 칸 · 허용 방향만"]
    DEF --> GEN_PROMPT["프롬프트 종류 절 렌더<br/>공통 골격 + 정의"]
    GEN_SCHEMA --> RUN["실시간 분류 · 회의 분석 · 프로젝트 분석"]
    GEN_PROMPT --> RUN
    RUN --> SERVER["heymoa-server<br/>kind · label · definition_version 보존"]
    GEN_PROMPT -.->|"정본 선택 미확인"| LANGFUSE["Langfuse"]
```

라벨 근거 없이 정의를 늘리는 경로를 두지 않는다. 생성기가 먼저 생기면 근거 없는 어휘를 빠르게 늘리는 도구가 된다. 종류 정의 데이터의 저장 위치(heymoa-ai 정책 파일 또는 다른 곳)는 미확인이다. 운영자가 설정으로 바꾸는 범위만 연다는 PRD 결정에 따라 코드 배포 없이 사용자가 바꾸는 경로는 두지 않는다.

### 5. 검색 방식은 실험으로 고르고 정책으로 켠다

레인은 `TranscriptSearchPolicy.lanes`로 켜고 끈다. 새 표면 레인(bigram·형태소 토큰 등)과 term 가중 레인은 `RetrievalChannel`에 값을 더하고 `FusedSearch`의 융합 코드는 바꾸지 않는다. 임베딩 모델과 경로별 질의 지시문은 `gateway.embedding` 옆 정책 필드로 둔다(필드 이름 제안). 임베딩 모델이나 차원이 바뀌면 색인을 새로 만든다([migration.md](migration.md)).

### 6. 관계를 회의 중에 제안하고 변화를 따라 다시 판정한다

```mermaid
flowchart LR
    LIVE["heymoa-ai 실시간 H"] --> R["관계 호출 R<br/>후보 선별 · 제안"]
    R --> APPLY["실시간 반영 요청<br/>관계 사건"]
    APPLY --> SERVER[("heymoa-server<br/>관계 이력 정본")]
    CHANGE["명제 정정 · 수정 · 대체"] --> QUEUE["영향 관계 재판정 큐"]
    QUEUE --> R
    HUMAN["사람 승인 · 기각"] --> SERVER
    SERVER --> REVIEW["사람 판단과 AI 결과 차이<br/>검토"]
    SERVER -.-> FUTURE["감독 상태 · 알림<br/>PRO-50 예정"]
```

- **heymoa-ai.** 새 명제마다 관계를 제안하고, 같은 분석 묶음과 같은 안건 구간은 전부 보며 다른 안건·승인 기억은 검색 상위 후보만 본다. 끝점 종류 필터와 상한을 적용하고, 변화 때 직접 걸린 관계만 비동기 재판정한다. 회의 끝에는 전사 전체로 다시 판정한다.
- **설정 정본.** 운영 정책은 heymoa-ai `feat/app-600/live-proposition-retrieval`의 `src/heymoa/infrastructure/policies/relations.yml`(`RelationPolicy`)이다. 관계 종류·끝점·질문 문장·겹침 정책·끝점 변화 반응(`reactions`)·대체 신호(`supersession_kinds`)·읽는 상태(`readable_statuses`)·후보 상한을 담고, 이 문서는 키만 가리키며 값을 옮기지 않는다. 실험용 `benchmarks/retrieval/resources/relation-rules.yml`은 실험 코드가 운영 코드를 부르도록 바뀌면 지운다. 관계 종류가 서비스 계약 값과 다르면 CI가 막는다.
- **heymoa-server.** 관계 사건 이력과 사람 판단의 정본을 저장하고 현재 상태를 계산하며 이력을 조회로 낸다.
- **PRO-50 예정.** 안건 분할, 감독 상태·알림 계산과 web 전달은 후속 프로젝트가 맡는다. PRO-48은 재확인 필요 관계를 읽지 못하게 하는 경계까지만 만든다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 답 쓰기 | `orchestrate` | 읽기 도구를 직접 부르지 않는다. 답의 인용 번호는 근거 묶음이나 미리 실은 블록에 있는 번호뿐이다 |
| 읽기 위임 | 읽기 하위 에이전트 | 쓰기 도구가 없다. 워크스페이스 밖 노트를 읽지 않는다. 대화 이력을 보지 않는다. `toolCredentials`가 필요 없다 |
| 위임 노출 | `Binding` | 자격 증명이 필요 없는 provider는 항상 보이고, 필요한 provider는 연동된 경우에만 보인다 |
| 범위 | heymoa-server 검증 + heymoa-ai 도구 | 붙인 범위는 먼저 볼 곳이고 경계는 워크스페이스다. 범위 밖을 읽으면 `message_end.refs`에 선다 |
| 진입점 → 관계 확장 | application 서비스 | 한 승인 버전의 결과만 합친다. 부분 결과는 읽지 못한 frontier와 사유를 함께 돌려준다 |
| 커뮤니티 | heymoa-ai DB | 서버 원본에서 다시 만들 수 있다. 정본으로 쓰지 않는다. heymoa DB에 쓰지 않는다 |
| 종류 정의 | heymoa-ai | 정의가 허용하지 않는 끝점·방향은 출력 스키마에 칸이 없다 |
| 관계 보존 | heymoa-server | `kind`를 해석하지 않고 `label`·`definition_version`과 함께 보존한다 |
| 관계 생애주기 | server 이력 + AI 재판정 | 사람 판단을 AI가 덮지 않고 재확인 필요 관계를 감독 소비에서 제외한다 |
| 관계 후보 | heymoa-ai | 저장된 관계를 검색 후보로 되먹이지 않는다. 전건 판정은 검색 손실 상한선 측정에만 쓴다 |
| 명제 원장 | heymoa-server 정본 | heymoa-ai는 읽기만 한다. 답에서 승인 전 후보 등급을 드러낸다 |
| 턴 스트림 | heymoa-ai 발행, heymoa-server 통과 | 이벤트 이름을 늘리지 않는다. 새 필드는 모두 선택 필드다 |
| 검색 레인 | `FusedSearch` | 레인 하나가 실패해도 나머지 레인으로 답한다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 한 쌍에 관계 하나를 우선순위로 고른다 | 합성 재생에서 정답 `EXPLAINS`가 사라졌다. 겹침별 공존·우선·보류 정책을 쓴다 |
| 회의 안 모든 쌍을 운영에서 판정한다 | 명제 23개 이하 합성 노트에서 상위 후보 대비 재현율 이득은 없거나 3pt였지만 입력 token은 40~50% 늘고 호출당 간선은 늘지 않았다 |
| 오케스트레이터에 직결 읽기 도구를 더한다 | 한 모델이 답과 모든 읽기 판단을 함께 떠맡고 도구가 계속 는다. 사용자가 분리를 선택했다 |
| 소스마다 하위 에이전트를 둔다 | 오케스트레이터가 다시 여러 갈래를 고르게 된다. 소스별 분리의 실익을 보인 근거가 없다 |
| 스코프마다 하위 에이전트를 둔다 | 한 턴에 범위가 둘 붙으면 위임이 둘 필요한데 위임은 한 번에 하나다 |
| plan → retrieve → grade → rewrite를 고정 그래프로 둔다 | 모든 턴이 비용을 치른다. 단일홉 질문에 다단계 검색을 쓰면 시간만 늘고 정확도는 같았다는 보고가 있다(Adaptive-RAG, NAACL 2024) |
| 매 단계 별도 모델로 근거가 충분한지 판정한다 | 비용 대비 이득 근거가 없다. 기존 탈출 조건(`exits.is_repeating`·`max_failures`·`max_steps`)이 멈춤을 맡는다 |
| 하위 에이전트가 요약 문장만 돌려준다 | 인용 번호가 사라져 답의 근거를 코드로 대조할 수 없다 |
| 새 스트림 이벤트 이름을 만든다 | server가 모르는 이벤트를 정산에서 어떻게 다루는지 확인하지 않았다. 선택 필드 추가로 단계 묶음을 표현할 수 있다 |
| 회의 한 건의 명제 묶음도 Leiden으로 계산한다 | 지금 계산은 같은 입력에서 같은 출력을 낸다. 회의 한 건의 그래프는 작아 얻을 것이 불분명하다 |
| 진행 중인 회의 명제에도 관계 확장을 쓴다 | 회의 중에는 계약상 명제 사이 관계가 `resolves`뿐이다 |
| 모델이 목록에서만 시작 항목을 고른다 | 목록에 없는 항목은 출발점이 되지 못한다 |
| BM25 확장을 설치한다 | 운영 RDS의 `shared_preload_libraries` 허용 목록에 `pg_search`·VectorChord-BM25가 없다(APP-580) |
| term 가중 축을 게이트웨이 sparse 임베딩으로 만든다 | 2026-09-14 OpenRouter 임베딩 API는 dense 벡터만 돌려준다 |

## 병렬로 바꿀 수 있는 영역

실제 이슈·구현 브랜치는 [8개 lane](issue-proposals/README.md)마다 하나다. 아래 `R1`·`O1`·`A1`·`S1` 등은 기술 작업축으로 유지하며 독립 이슈·브랜치로 발행하지 않는다. 서로 다른 모듈과 고정 fixture를 쓰는 작업은 lane 안팎에서 병렬 실행하고, 실험 대안은 해당 lane의 config/run으로 구분한다.

| ID | 영역 | 바꾸는 곳 | 먼저 있어야 하는 것 | 완료 판정 |
|---|---|---|---|---|
| `R1` | 라벨·판정 셋 | heymoa-ai `datasets/`·`benchmarks/`, 비식별 export | export 승인과 라벨러 시간 | [qa.md](qa.md) 판정 셋 규격 |
| `O1` | 어휘와 종류 정의·생성 | heymoa-ai `domain/value_objects/`, 출력 스키마 생성, 프롬프트 | `R1` 라벨 | 정의와 생성 결과 대응 |
| `O2` | 온톨로지 저장·확정 | heymoa-server 검토·확정·기억, 마이그레이션 | `O1` 필드 합의 | 사건별 승인 결과 대조 |
| `O3` | 검토 표시 | heymoa-web 검토 화면 | `O2` 조회 계약 | 전이·상태 효과 표시 |
| `A1` | 읽기 하위 에이전트 | heymoa-ai `agent/chatbot/orchestrator`·`branches/handoff`·`providers`, `policies/profiles.yml` | pro-34 → dev 병합 | 인용 번호 대조, 지연 기준선 |
| `A2` | 명제 원장 읽기 | heymoa-ai `server/schemas/context.py`, `tools/`, `rendering/` | 없음 (계약에 이미 있음) | 진행 중 회의의 근거가 원장을 가리킴 |
| `A3` | 단계 표시 필드 발행 | heymoa-ai `agent/chatbot/stream/`, `presentation/schemas/events.py`, docs 계약 | `A1` 위임 카드 모양 | 필드가 스트림에 실림, 기존 web 무결 |
| `A4` | 단계 표시 해석 | heymoa-web | `A3` 계약 합의 | 위임 단위 묶음 표시 |
| `G1` | 진입점 → 관계 확장 공용화 | heymoa-ai `application/services/`, `tools/knowledge_graph.py` | pro-34 → dev 병합 | 경로가 실제 관계로 되짚어짐 |
| `G2` | 커뮤니티 | heymoa-ai 새 AI DB 테이블·계산·읽기 도구, `graspologic-native` | pro-34 → dev 병합 | 재계산 일치, 플래그 꺼짐 무계산 |
| `S1` | 표면 축 실험 (`E1`) | `benchmarks` 실험 정의, `persistence/search/` 후보 레인 | `R1` | 실험 기록 |
| `S2` | 임베딩 실험 (`E2`) | 실험 정의, 임베딩 정책 후보 | `R1` | 실험 기록 |
| `S3` | 검색 전환·색인 마이그레이션 | `migrations/`, `persistence/search/`, 정책 | `S1`·`S2` 결과, APP-522 | [migration.md](migration.md) 검산 |
| `S4` | 실시간 선별 표면 축 측정 (`E3`) | live eval | 없음 | 실험 기록 |

공통 benchmark·누적 replay는 APP-595를 재사용한다. 인수 후 부족한 공통 평가·검색 모듈은 AGENT(APP-605)가 소유하고 각 lane은 자기 criterion·fixture·회귀 결과를 맡는다. 명제 registry/compiler는 LIVE(APP-600), 관계 정의·assignment는 RELATIONS(APP-601)가 소유한다. 발화 군집·요약 손실 회수는 SUMMARY(APP-603), 프로젝트 변경·개념 요약은 PROJECT(APP-604)의 작업이다. `O2`는 SERVER(APP-606), `O3`·`A4`는 WEB(APP-607)에서 소비한다. EVALUATION(APP-602)은 담당·기한을 다시 추출하지 않고 결과물의 결손을 관찰한다.

다음 그래프는 기술 의존성이다. 최종 실행 순서는 APP-595 기반 위 AI 여섯 lane 병렬 → SERVER → WEB이며, 각 lane의 완료 조건에 통합 replay를 포함한다.

```mermaid
flowchart LR
    R1["R1 판정 셋"] --> O1["O1 종류 정의"] --> O2["O2 저장·확정"] --> O3["O3 검토 표시"]
    R1 --> S1["S1 표면 축 실험"] --> S3["S3 검색 전환"]
    R1 --> S2["S2 임베딩 실험"] --> S3
    M34["pro-34 → dev 병합"] --> A1["A1 읽기 위임"] --> A3["A3 필드 발행"] --> A4["A4 web 해석"]
    M34 --> G1["G1 관계 확장"]
    M34 --> G2["G2 커뮤니티"]
    A2["A2 명제 원장 읽기"]
    S4["S4 실시간 표면 축"]
```

같은 파일을 두 영역이 함께 고치는 자리는 셋이다. `A1`과 `A2`는 `tools/__init__.py`의 카탈로그 목록을, `A1`과 `G1`·`G2`는 `policies/profiles.yml`의 intent 묶음을, `S1`과 `S3`는 `persistence/search/`의 레인 구현을 함께 고친다. 이 자리는 공용 모듈 담당자가 한 번 수정하고 다른 lane은 adapter·fixture로 인수한다. 공용 검색·평가 잔여 모듈은 APP-605가 조정하며 실험마다 소유 브랜치를 추가하지 않는다.

## 영향과 정본 반영

- heymoa-ai: `policies/profiles.yml`(providers·tools), `orchestrator/binding.py`, `branches/handoff/tool.py`의 도구 설명("외부 작업을 조회하거나 변경합니다" 고정 문구), `builder._validate_profile`, `providers/nodes/model.py`의 섹션 조립, `stream/tool_cards.py`의 `skips`, `application/services/project_candidates.py`, `server/schemas/context.py`, `persistence/search/`, 새 커뮤니티 모듈과 마이그레이션.
- 테스트: 스트림 필드는 server 이미지와 함께 도는 짝 검사(`pytest -m "pair and not eval"`), 문답 품질은 `benchmarks`의 `chat` 자리, 검색은 `tests/evaluation/retrieval/test_quality.py`와 실험.
- 배포 단위: heymoa-ai 단독으로 `A1`·`A2`·`A3`·`G1`·`G2`·`S3`을 낼 수 있다. `O2`·`O3`·`A4`는 server·web 배포와 순서를 맞춘다([rollout.md](rollout.md)).
- [ ] heymoa-ai `docs/design/agent-graphs.md`의 채팅 그래프를 읽기 위임 구조로 고친다.
- [ ] docs `architecture/application-architecture/`에 읽기 하위 에이전트와 heymoa-ai DB 파생 데이터(색인·커뮤니티)를 반영한다.
- [ ] PRO-34 문서가 main에 병합되면 3절의 요약을 링크로 바꾼다.

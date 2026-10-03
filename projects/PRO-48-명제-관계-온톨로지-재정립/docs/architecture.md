# 아키텍처 변경 제안

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03). 채팅(APP-605 계열)만 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> | 바뀐 책임 | 구현 | 관련 이슈 |
> |---|---|---|
> | 1. 답 쓰기와 읽기를 나눈다 | **다르게 들어감.** intent 하나짜리 읽기 하위 에이전트 대신 탐색 agent 둘(`meetings`·`knowledge`)과 할 일 목록(`plan_write`) | APP-764 · APP-605 |
> | 2. 진입점 → 관계 확장 공용화 | **아직 구현 안 됨.** `ProjectCandidates`의 `_candidates_of`·`_expand_targets`가 그대로 비공개 메서드다 | — |
> | 3. 커뮤니티 | **아직 구현 안 됨** | — |
> | 4. 종류 정의가 스키마·프롬프트를 만든다 | **일부 들어감.** 관계 종류 정의가 `relations.yml`에 들어갔다. 정의에서 출력 스키마·프롬프트를 생성하는지는 미확인 | APP-601 |
> | 5. 검색 방식은 실험으로 고른다 | 미확인. `candidate_index` 인덱스 삭제만 확인했다 | APP-767 |
> | 6. 관계를 회의 중에 제안하고 다시 판정한다 | **다르게 들어감.** 관계 이력의 정본이 heymoa-server가 아니라 heymoa-ai DB 작업 원장 `relation_events`다. 재판정은 아직 안 돈다. 회의 끝은 회의 뒤 다듬기가 원장을 이어받는다 | APP-775 · APP-815 · APP-816(Backlog) |
>
> 처음 설계의 기준 코드는 heymoa-ai `pro-34/meeting-results-project-links`(`caabd042`)였다. `GraphRetriever`·`ProjectCandidates`·`project_knowledge_index`가 지금 dev에 있으므로 이 브랜치의 내용은 dev에 들어간 것으로 본다. 병합 시점은 미확인이다.

최신 실행 단위는 [이슈 지도](issue-map.md), 공통 평가·채택 규칙은 [요구사항 검토](research/requirements-review.md)를 따른다. 아래 「선택한 이유」는 처음 설계의 근거다. 새 실험의 채택 결론을 대신하지 않는다.

- 관련 정본: docs [`architecture/`](../../../architecture/)의 서비스 경계, heymoa-ai `docs/design/agent-graphs.md`(채팅·분석 그래프), `docs/design/live-lane.md`(실시간 lane), PRO-44 [아키텍처](../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/docs/아키텍처.md)(턴 스트림)
- 영향받는 서비스: `heymoa-ai`(대부분), `heymoa-server`(명제 원장, 회의 뒤 관계 저장·확정), `heymoa-web`(단계 표시, 검토 표시)

## 처음 설계 때의 책임 (2026-09-14)

이 절은 바꾸기 전 모습이다. 지금과 다른 곳은 「바뀐 책임」 각 절에 적었다.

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

- `orchestrate`가 답을 쓰면서 직결 읽기 도구 여섯 개와 외부 연동 위임 둘을 함께 봤다.
- 하위 에이전트 구조는 외부 연동에만 쓰였다. `ResolvedProfile.connected_providers`가 `integrations`에 이름이 있는 provider만 남겨, 자격 증명이 필요 없는 하위 에이전트는 모델에게 보이지 않았다.
- 하위 에이전트의 모델 노드는 `assemble(prompt.text, {})`로 프롬프트를 만들어 근거 블록 없이 `task` 문자열만 봤다.
- 단계 카드(`ToolCards`)는 위임 호출을 `skips`로 빼고 안쪽 조회만 카드로 냈다.

### 검색과 관계 읽기

| 경로 | 질의 | 표면 축 | 의미 축 | 관계 확장 | 코드 |
|---|---|---|---|---|---|
| 문답 전사 검색 | 사용자 질문 문장 | `PgTrigramSearch`의 `similarity` | `PgVectorSearch`, 질의는 `aembed_query` | 없음 | `FusedSearch` 순위 융합, `search_scope_first` |
| 실시간 명제 선별 | 발화 배치(앞 맥락 포함 여부는 정책) | `similarity(candidate.content, :text)` | `candidate_index` 임베딩 | 없음 | `retrieve_proposals`, `ShortlistIndex.measure_axes` |
| 회의 뒤 충돌 판정 | 이번 회의 명제 본문 | `similarity(item.content, query)` + 문턱 | 질의도 `aembed_documents` | `GraphRetriever` | `ProjectCandidates` |
| 문답 승인 지식 | 모델이 앞 목록에서 고른 항목 번호 | 없음 | 없음 | `project_knowledge_graph` 도구 | `tools/knowledge_graph.py` |

임베딩은 질의와 문서를 구분하지 않았다. 설정은 `policies/heymoa.yml`의 `gateway.embedding`이고 차원은 `persistence/search/embeddings.py`의 `DIMENSIONS`(1536)와 마이그레이션에 함께 박혀 있다.

### 온톨로지 정의

```mermaid
flowchart LR
    ENUM["코드 enum<br/>proposal.py · meeting_relation.py<br/>project_relation.py"] --> SCHEMA["손으로 쓴 출력 스키마<br/>meeting_output.py 등"]
    PROMPT["Langfuse 프롬프트<br/>코드와 다르면 경고"] --> RUN["실시간 분류 · 회의 분석 · 프로젝트 분석"]
    SCHEMA --> RUN
    RUN --> STORE["heymoa-server 보존<br/>knowledge_relations.kind · label · definition_version"]
```

관계 종류에는 이름표·허용 끝점·버전만 있었고 정의문·반례·선택 규칙은 없었다. 실시간 출력 스키마는 실행 중에 만들었지만(`build_output_schema`) 회의 뒤 관계 출력 스키마는 종류별로 직접 작성했다.

## 바뀐 책임

### 1. 답 쓰기와 읽기를 나눈다

> **다르게 들어감.** 나눈다는 방향은 그대로다. 모양이 다르다. 오케스트레이터는 턴 앞에 지도(범위 회의 번호·제목·요약 첫머리, 노트 목록, 승인 항목 색인)만 보고, 탐색 agent에 맡긴다(heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`). 아래 표가 처음 설계와 구현의 차이다.

| 항목 | 처음 설계 | 구현(`feat/app-605/agent-lane`) |
|---|---|---|
| 위임 도구 | `handoff_knowledge(intent, task)` 하나 | 탐색 agent `meetings`·`knowledge`(`profiles.yml`의 `explorers`) |
| 묶는 단위 | intent `live`·`meeting`·`project` | 탐색 agent마다 도구 묶음. `meetings`: `meeting.summary`·`transcripts.search`·`transcript.hop`·`proposals.search`·`proposal.open`. `knowledge`: `project.knowledge` |
| 보이는 조건 | 턴 범위로 intent를 숨김 | profile을 범위마다 고른다. `note`(meetings·knowledge), `project`(knowledge·meetings), `workspace`(meetings) |
| 여러 갈래 질문 | 다루지 않음 | 오케스트레이터가 할 일 목록(`plan_write`)을 만들고 코드가 의존 순서로 탐색에 나눠 보낸다(`plan: max_todos 8`) |
| 한 판단의 조회 | 하나(`parallel_tool_calls=False`) | 여럿(`parallel_tool_calls=True`, `explorers/model.py`) |
| 돌려주는 것 | 번호 붙은 근거 묶음 | 근거 번호가 붙은 발견. 원 도구 결과는 탐색 안에서만 산다. 결과 하나 상한 `explorer_result_chars` 12000 |
| 진행 중 회의 명제 | 명제 원장(`candidateLedger`) 읽기(새) | `proposals.search`·`proposal.open`. `candidateLedger`는 읽지 않는다 |
| 스위치 | 없음 | `delegation.enabled`. 끄면 탐색 도구를 오케스트레이터에 직결한다 |

처음 설계의 원칙 중 아래는 그대로 유효하다.

- **쓰기 금지.** 읽는 쪽에는 쓰기 묶음을 두지 않는다.
- **하위 쪽 입력.** 대화 이력을 보지 않는다. 지도 절 중 지시문이 부른 것만 싣는다(`explorers/model.py`의 `slot_names`).
- **번호표 공유.** 탐색 agent와 오케스트레이터가 같은 번호표를 써서 발견의 번호가 답의 표식으로 이어진다.

처음 설계의 아래 항목은 상태가 다르다.

- **스코프 필터와 프롬프트 캐시.** profile이 범위마다 다르다. 캐시 적중률 계측 결과는 미확인이다.
- **단계 표시.** 위임 카드의 부모 필드(`parentToolCallId`)는 아직 구현 안 됨([contract.md](contract.md)).

```mermaid
flowchart TD
    MAP["턴 앞 지도<br/>범위 회의 · 노트 목록 · 승인 항목 색인"] --> ORCH["오케스트레이터<br/>답을 쓴다"]
    ORCH -->|"여러 갈래"| PLAN["plan_write<br/>할 일 목록"]
    PLAN --> MEET
    PLAN --> KNOW
    ORCH -->|"위임"| MEET["탐색 agent meetings<br/>요약 · 전사 · 명제"]
    ORCH -->|"위임"| KNOW["탐색 agent knowledge<br/>승인 지식"]
    MEET --> REP["report<br/>근거 번호가 붙은 발견"]
    KNOW --> REP
    REP --> ORCH
    ORCH --> EXT["linear · github provider<br/>그대로"]
```

### 2. 진입점을 찾고 승인 관계로 넓힌다

> **아직 구현 안 됨.** `ProjectCandidates`의 `_candidates_of`(문턱과 순위 융합)와 `_expand_targets`(색인 읽기와 관계 확장)가 여전히 그 클래스의 비공개 메서드다(`src/heymoa/application/services/project_candidates.py`). 문답 쪽 `knowledge` 탐색은 `project.knowledge` 도구로 읽는다.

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

설계안:

- 두 메서드를 application 서비스 하나로 떼어 충돌 판정과 문답이 함께 쓴다.
- 다시 모으기(`max_recollections`)와 수집 보고(`TargetCollectionReport`)는 충돌 판정에 남긴다.
- 두 경로의 질의가 다르므로 질의는 부르는 쪽이 만든다. 문답은 질문에서 낱말을 추출하고 의문사를 뺀다(`context_sufficiency.question_terms` 기반). 충돌 판정은 명제 본문을 그대로 쓴다.
- 표면 축 연산과 임베딩 질의 지시문은 실험 결과(`E1`·`E2`, [qa.md](qa.md))로 정한다.

회의 중 명제에는 승인 관계 확장을 쓰지 않는다. 회의 중 관계는 heymoa-ai 작업 원장에만 있고 승인 관계가 아니다.

### 3. 프로젝트 전반 질문에는 커뮤니티를 쓴다

> **아직 구현 안 됨.** heymoa-ai dev에 커뮤니티 테이블·계산·`graspologic-native` 의존이 없다. 상태 설계는 [state.md](state.md#커뮤니티-계산)에 있다.

```mermaid
flowchart LR
    SERVER["heymoa-server<br/>승인 항목 · 관계"] --> SYNC["색인 따라잡기<br/>ProjectIndexCatchUp"]
    SYNC --> CALC["hierarchical_leiden<br/>modularity · 고정 seed · 균일 가중"]
    CALC --> STORE[("heymoa-ai DB<br/>커뮤니티 · 구성원<br/>승인 버전 표시")]
    STORE --> READ["knowledge 탐색의<br/>커뮤니티 읽기"]
    FLAG{"프로젝트 플래그"} -->|"꺼짐"| NONE["계산도 조회도 안 함"]
    FLAG -->|"켜짐"| CALC
    CALC -->|"실패"| KEEP["이전 승인 버전 결과 유지 · 실패 기록"]
```

PRO-34 결정(`docs/pro-34/specs`의 `docs/architecture.md`·`docs/erd.md`) 요약:

- 커뮤니티는 heymoa-ai DB에 두는 파생 데이터다. server 원본에서 언제든 다시 만들 수 있어야 하고 heymoa DB에 쓰지 않는다.
- 계산은 GPL인 `leidenalg`·`igraph` 대신 MIT인 `graspologic-native`를 쓴다. 플래그를 켠 프로젝트의 확정마다 다시 계산한다.
- PRO-48은 결과를 문답이 읽는 경로와 재구축 절차를 더한다. 커뮤니티마다 요약문을 모델로 만들지는 정하지 않았다.

`hierarchical_leiden`의 `max_cluster_size`는 상한을 보장하지 않는다. 2026-09-14 로컬 실측에서 크기 상한 2를 줬을 때 크기 3인 삼각형이 더 나뉘지 않고 남았다. 묶음 번호는 실행마다 달라질 수 있어 이전 결과와 잇는 키로 쓰지 않는다.

### 4. 종류 정의가 출력 스키마와 프롬프트를 만든다

> **일부 들어감.** 관계 종류 여덟 개의 정의 데이터가 정책 파일 `src/heymoa/infrastructure/policies/relations.yml`에 들어갔다(APP-601). 항목마다 이름표(`label`), 출력 칸(`field`), 판정 순서(`priority`), 허용 끝점(`sources`·`targets`), 상한(`max_targets`), 정의문(`definition`), 반례(`counter_example`), 질문 문장(`question`·`holds`·`not_holds`)을 갖는다. 처음 설계에서 미확인이던 「종류 정의 데이터의 저장 위치」는 이 파일로 정해졌다. 명제 종류 정의, 정의 버전, 정의에서 출력 스키마·프롬프트를 생성하는 단계는 미확인이다.

```mermaid
flowchart LR
    LABEL["사람 라벨<br/>R1"] --> VOCAB["어휘 후보<br/>정의문 · 반례 · 선택 기준"]
    VOCAB --> DEF[("relations.yml<br/>이름표 · 끝점 · 정의문 · 반례<br/>질문 문장 · 끝점 반응")]
    DEF --> GEN_SCHEMA["출력 스키마<br/>종류별 전용 칸 · 허용 방향만<br/>생성 여부 미확인"]
    DEF --> GEN_PROMPT["판정 질문 문장"]
    GEN_SCHEMA --> RUN["실시간 관계 판정 · 회의 뒤 분석"]
    GEN_PROMPT --> RUN
    RUN --> SERVER["heymoa-server<br/>kind · label · definition_version 보존"]
    GEN_PROMPT -.->|"정본 선택 미확인"| LANGFUSE["Langfuse"]
```

- 라벨 근거 없이 정의를 늘리는 경로를 두지 않는다. 생성기가 먼저 생기면 근거 없는 어휘를 빠르게 늘리는 도구가 된다.
- 관계 종류는 server 계약의 값이기도 하다. 정책 파일만 바꾸면 계약 대조 테스트가 막는다(`relations.yml` 머리 주석).
- 운영자가 설정으로 바꾸는 범위만 연다는 PRD 결정에 따라, 코드 배포 없이 사용자가 바꾸는 경로는 두지 않는다. 정책 파일은 이미지에 들어가므로 바꾸는 일도 배포다.

### 5. 검색 방식은 실험으로 고르고 정책으로 켠다

> **미확인.** 레인 실험(`E1`·`E2`)의 결과와 채택 여부는 이번에 확인하지 않았다. 확인한 사실은 하나다. `candidate_index`의 trgm GIN·HNSW 인덱스가 `0021`에서 지워졌다. 늘 `note_id`로 좁혀 회의 하나를 전수 계산해서 인덱스를 타지 않았기 때문이다(운영 `idx_scan` 0, APP-767).

- 레인은 `TranscriptSearchPolicy.lanes`로 켜고 끈다.
- 새 표면 레인(bigram·형태소 토큰 등)과 term 가중 레인은 `RetrievalChannel`(`application/policies/retrieval.py`)에 값을 더하고 `FusedSearch`의 융합 코드는 바꾸지 않는다.
- 임베딩 모델과 경로별 질의 지시문은 `gateway.embedding` 옆 정책 필드로 둔다(필드 이름 제안).
- 임베딩 모델이나 차원이 바뀌면 색인을 새로 만든다([migration.md](migration.md)).

### 6. 관계를 회의 중에 제안하고 변화를 따라 다시 판정한다

> **다르게 들어감.** 관계 이력의 정본을 heymoa-server에 두는 처음 설계 대신, heymoa-ai DB의 작업 원장 `relation_events`에 쌓는다(APP-775, `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`). 최종 관계는 회의 뒤 `RELATIONS` callback으로 server에 간다. PRD D11(간선 원장은 서버 소유)은 「최종 결과가 서버 본문에 저장된다」로 충족한다고 본 사용자 결정이다(2026-10-01). 사건·상태·반응 규칙은 [state.md](state.md#관계-한-건의-생애주기), 데이터 이동은 [data-flow.md](data-flow.md#명제-변화가-관계로-전파되는-경로)가 정본이다.

```mermaid
flowchart LR
    CYCLE["분류 cycle<br/>적용 성공"] -->|"프로세스 안 신호"| FLOW["관계 흐름 LangGraph<br/>모으기 → 도착마다 판정 → 반영"]
    POLL["5초 폴링<br/>판정 안 받은 명제"] --> FLOW
    FLOW --> LEDGER[("heymoa-ai DB<br/>relation_events")]
    LEDGER --> AFTER["회의 뒤 RELATIONS<br/>원장 이어받기 · 다듬기"]
    AFTER --> SERVER[("heymoa-server<br/>RELATIONS 결과")]
    LEDGER -.->|"APP-816 Backlog"| SRVLEDGER[("server relation-events<br/>APP-606 Backlog")]
    SRVLEDGER -.-> WEB["web 회의 중 표시 · 감독<br/>PRO-50 예정"]
```

| 책임 | 처음 설계 | 구현 |
|---|---|---|
| 관계 제안 | heymoa-ai. 같은 분석 묶음·같은 안건 구간 전부 + 검색 상위 후보 | 그대로. 후보 상한 `max_candidates` 30, 검색 몫 `retrieval_candidates` 8, 도착 상한 `max_arrivals` 8(`relations.yml`). 분류 cycle 밖 별도 흐름(APP-775 #206) |
| 변화 때 재판정 | 직접 걸린 관계만 비동기 재판정 | 표시(`FLAGGED`)까지만. 재판정은 아직 구현 안 됨(`RelationRejudge` 미조립) |
| 회의 끝 재판정 | 전사 전체로 다시 판정 | 회의 뒤 관계 다듬기가 원장을 초안으로 이어받는다(APP-815). 원장에 사건을 다시 쓰지 않는다 |
| 관계 이력 저장 | heymoa-server | heymoa-ai DB `relation_events`. `RELATION_LEDGER=server`로 server 시제품 API로 바꿀 수 있다 |
| 사람 판단 정본 | heymoa-server | server 회의 결과 검토. 원장으로 돌아오지 않는다 |
| 스위치 | — | `LIVE_RELATIONS_ENABLED` 기본 **켬**(APP-774 #222). `RELATION_LEDGER` 기본 `database` |
| 감독 상태·알림 | PRO-50 | 그대로 PRO-50. 회의 중 관계가 server에 없으므로 APP-816이 먼저다 |

- **설정 정본.** 운영 정책은 `src/heymoa/infrastructure/policies/relations.yml`(`RelationPolicy`, `application/policies/relations.py`)이다. 처음 설계 때는 `feat/app-600/live-proposition-retrieval` 브랜치에만 있었고 지금은 dev에 있다. 관계 종류·끝점·질문 문장·겹침 정책(`pair_policies`)·끝점 반응(`reactions`)·대체 신호(`supersession_kinds`)·읽는 상태(`readable_statuses`)·후보 상한을 담는다. 이 문서는 키만 가리키며 값을 옮기지 않는다.
- **배치 게이트.** 관계를 켠 배포용 게이트(`gate_with_relations`)는 지웠다. 관계 판정이 cycle 밖으로 나가 게이트 하나(300 토큰 / 20초 / 정적 6초)를 쓴다(heymoa-ai `docs/decisions/2026-09-29-live-batch-gate-without-relations.md` 2026-10-02 갱신).
- 실험용 `benchmarks/retrieval/resources/relation-rules.yml`을 지웠는지는 미확인이다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 | 상태 |
|---|---|---|---|
| 답 쓰기 | 오케스트레이터 | 답의 인용 번호는 탐색 발견이나 지도에 있는 번호뿐이다 | 다르게 들어감(탐색 agent) |
| 읽기 위임 | 탐색 agent | 쓰기 도구가 없다. 워크스페이스 밖 노트를 읽지 않는다. 대화 이력을 보지 않는다 | 다르게 들어감 |
| 위임 노출 | profile | 범위마다 profile 하나(`note`·`project`·`workspace`). 외부 연동 provider는 연동된 경우에만 보인다 | 다르게 들어감 |
| 범위 | heymoa-server 검증 + heymoa-ai 도구 | 붙인 범위는 먼저 볼 곳이고 경계는 워크스페이스다. 범위 밖을 읽으면 `message_end.refs`에 선다 | 미확인 |
| 진입점 → 관계 확장 | application 서비스 | 한 승인 버전의 결과만 합친다. 부분 결과는 읽지 못한 frontier와 사유를 함께 돌려준다 | 공용화는 아직 구현 안 됨 |
| 커뮤니티 | heymoa-ai DB | server 원본에서 다시 만들 수 있다. 정본으로 쓰지 않는다 | 아직 구현 안 됨 |
| 종류 정의 | heymoa-ai `relations.yml` | 정의가 허용하지 않는 끝점의 관계는 만들지 않는다(`RelationPolicy.accepts`) | 들어감 |
| 관계 보존 | heymoa-server | `kind`를 해석하지 않고 `label`·`definition_version`과 함께 보존한다 | 미확인 |
| 관계 생애주기 | heymoa-ai 작업 원장 + 회의 뒤 다듬기 | 사람 판단을 AI가 덮지 않는다. 재확인 표시 관계를 감독·요약이 읽지 않는다 | 다르게 들어감(server 이력 → AI 원장) |
| 관계 후보 | heymoa-ai | 저장된 관계를 판정 입력으로 되먹이지 않는다(`show_graph_path: false`). 전건 판정은 검색 손실 상한선 측정에만 쓴다 | 들어감 |
| 명제 원장 | heymoa-server 정본 | heymoa-ai는 읽기만 한다. 답에서 승인 전 등급을 드러낸다 | 미확인 |
| 턴 스트림 | heymoa-ai 발행, heymoa-server 통과 | 이벤트 이름을 늘리지 않는다. 새 필드는 모두 선택 필드다 | 들어감(`target`·`args`) |
| 검색 레인 | `FusedSearch` | 레인 하나가 실패해도 나머지 레인으로 답한다 | 미확인 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 한 쌍에 관계 하나를 우선순위로 고른다 | 합성 재생에서 정답 `EXPLAINS`가 사라졌다. 겹침별 공존·우선·보류 정책을 쓴다 |
| 회의 안 모든 쌍을 운영에서 판정한다 | 명제 23개 이하 합성 노트에서 상위 후보 대비 재현율 이득은 없거나 3pt였지만 입력 token은 40~50% 늘고 호출당 간선은 늘지 않았다(2026-09-18 문서의 기재. 측정 보고서 위치는 미확인) |
| 관계 이력을 heymoa-server에 둔다 (처음 설계) | server 관계 사건 API가 시제품(`5031a4b0`)에만 있었고, 그것 없이는 실시간 관계를 켤 수 없었다. 회의 중 중간 사건까지 server가 가질 이유가 지금은 없다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`). 웹 실시간 표시가 필요해지면 되돌린다(APP-816) |
| 관계 판정을 분류 cycle 안에서 돌린다 | 관계를 켜면 그 회의의 다음 분류가 관계 판정을 기다렸다. 게이트도 두 벌로 갈렸다(APP-775) |
| 오케스트레이터에 직결 읽기 도구를 더한다 | 한 모델이 답과 모든 읽기 판단을 함께 떠맡고 도구가 계속 는다. 사용자가 분리를 선택했다 |
| 소스마다 하위 에이전트를 둔다 | 처음 설계 근거: 오케스트레이터가 다시 여러 갈래를 고르게 된다. 구현은 회의·승인 지식 두 탐색으로 나눴다 |
| 스코프마다 하위 에이전트를 둔다 | 한 턴에 범위가 둘 붙으면 위임이 둘 필요하다. 구현은 범위마다 profile을 고르는 방식이다 |
| plan → retrieve → grade → rewrite를 고정 그래프로 둔다 | 모든 턴이 비용을 치른다. 단일홉 질문에 다단계 검색을 쓰면 시간만 늘고 정확도는 같았다는 보고가 있다(Adaptive-RAG, NAACL 2024) |
| 매 단계 별도 모델로 근거가 충분한지 판정한다 | 비용 대비 이득 근거가 없다. 기존 탈출 조건이 멈춤을 맡는다 |
| 하위 에이전트가 요약 문장만 돌려준다 | 인용 번호가 사라져 답의 근거를 코드로 대조할 수 없다 |
| 새 스트림 이벤트 이름을 만든다 | server가 모르는 이벤트를 정산에서 어떻게 다루는지 확인하지 않았다 |
| 회의 한 건의 명제 묶음도 Leiden으로 계산한다 | 회의 한 건의 그래프는 작아 얻을 것이 불분명하다 |
| 진행 중인 회의 명제에도 승인 관계 확장을 쓴다 | 회의 중 관계는 작업 원장에만 있고 승인 관계가 아니다 |
| 모델이 목록에서만 시작 항목을 고른다 | 목록에 없는 항목은 출발점이 되지 못한다 |
| BM25 확장을 설치한다 | 운영 RDS의 `shared_preload_libraries` 허용 목록에 `pg_search`·VectorChord-BM25가 없다(APP-580) |
| term 가중 축을 게이트웨이 sparse 임베딩으로 만든다 | 2026-09-14 OpenRouter 임베딩 API는 dense 벡터만 돌려줬다 |

## 병렬로 바꿀 수 있는 영역

실제 이슈·구현 브랜치는 [이슈 지도](issue-map.md)의 레인마다 하나다. 아래 `R1`·`O1`·`A1`·`S1` 등은 기술 작업축이며 독립 이슈·브랜치로 발행하지 않는다.

| ID | 영역 | 바꾸는 곳 | 먼저 있어야 하는 것 | 완료 판정 | 상태 (2026-10-03) |
|---|---|---|---|---|---|
| `R1` | 라벨·판정 셋 | heymoa-ai `datasets/`·`benchmarks/`, 비식별 export | export 승인과 라벨러 시간 | [qa.md](qa.md) 판정 셋 규격 | 미확인 |
| `O1` | 어휘와 종류 정의·생성 | heymoa-ai `relations.yml`, 출력 스키마, 프롬프트 | `R1` 라벨 | 정의와 생성 결과 대응 | 일부 들어감(APP-601) |
| `O2` | 온톨로지 저장·확정 | heymoa-server 검토·확정·기억, 마이그레이션 | `O1` 필드 합의 | 사건별 승인 결과 대조 | 미확인(APP-606 Backlog) |
| `O3` | 검토 표시 | heymoa-web 검토 화면 | `O2` 조회 계약 | 전이·상태 효과 표시 | 미확인 |
| `A1` | 읽기 위임 | heymoa-ai `agent/chatbot/explorers`·`orchestrator`, `policies/profiles.yml` | — | 인용 번호 대조, 지연 기준선 | 다르게 들어감(탐색 agent, APP-764) |
| `A2` | 명제 원장 읽기 | heymoa-ai `server/schemas/context.py`, `tools/`, `rendering/` | 없음 | 진행 중 회의의 근거가 원장을 가리킴 | 다르게 들어감(`proposals.search`로 대체, `candidateLedger` 미사용) |
| `A3` | 단계 표시 필드 발행 | heymoa-ai `agent/chatbot/stream/`, `presentation/schemas/events.py`, docs 계약 | `A1` 위임 카드 모양 | 필드가 스트림에 실림, 기존 web 무결 | 아직 구현 안 됨(부모 필드). `target`·`args`만 추가 |
| `A4` | 단계 표시 해석 | heymoa-web | `A3` 계약 합의 | 위임 단위 묶음 표시 | 미확인 |
| `G1` | 진입점 → 관계 확장 공용화 | heymoa-ai `application/services/`, `tools/knowledge_graph.py` | — | 경로가 실제 관계로 되짚어짐 | 아직 구현 안 됨 |
| `G2` | 커뮤니티 | heymoa-ai 새 AI DB 테이블·계산·읽기 도구, `graspologic-native` | — | 재계산 일치, 플래그 꺼짐 무계산 | 아직 구현 안 됨 |
| `S1` | 표면 축 실험 (`E1`) | `benchmarks` 실험 정의, `persistence/search/` 후보 레인 | `R1` | 실험 기록 | 미확인 |
| `S2` | 임베딩 실험 (`E2`) | 실험 정의, 임베딩 정책 후보 | `R1` | 실험 기록 | 미확인 |
| `S3` | 검색 전환·색인 마이그레이션 | `migrations/`, `persistence/search/`, 정책 | `S1`·`S2` 결과, APP-522 | [migration.md](migration.md) 검산 | 미확인. `0021` 인덱스 삭제만 확인 |
| `S4` | 실시간 선별 표면 축 측정 (`E3`) | live eval | 없음 | 실험 기록 | 미확인 |
| `L1` | 실시간 관계 흐름·작업 원장 | heymoa-ai `application/services/relations/`, `agent/live/relations/`, `0024`·`0025` | — | 겹침 판정 0, 폴링 이어받기 | **새로 생김. 들어감(APP-775)** |
| `L2` | 회의 뒤 관계 원장 이어받기 | heymoa-ai `agent/analysis/relation_refinement_graph.py` | `L1` | 원장 읽기 실패 시 기존과 같은 결과 | **새로 생김. 들어감(APP-815)** |
| `L3` | 서버 원장 이전 | heymoa-ai `HttpRelationLedger`, 이관 스크립트 | `O2`(APP-606) | 이관 두 번에 사건 수 같음 | **새로 생김. Backlog(APP-816)** |

`L1`~`L3`은 처음 설계에 없던 작업축이다. 구현에서 생겨 이 표에 더했다.

공통 benchmark·누적 replay는 APP-595를 재사용한다. 공통 평가·검색 모듈은 AGENT(APP-605)가 소유하고 각 lane은 자기 criterion·fixture·회귀 결과를 맡는다. 명제 registry/compiler는 LIVE(APP-600), 관계 정의·assignment는 RELATIONS(APP-601)가 소유한다. 발화 군집·요약 손실 회수는 SUMMARY(APP-603), 프로젝트 변경·개념 요약은 PROJECT(APP-604)의 작업이다. `O2`는 SERVER(APP-606), `O3`·`A4`는 WEB(APP-607)에서 소비한다. EVALUATION(APP-602)은 담당·기한을 다시 추출하지 않고 결과물의 결손을 관찰한다.

다음 그래프는 기술 의존성이다.

```mermaid
flowchart LR
    R1["R1 판정 셋"] --> O1["O1 종류 정의<br/>일부 들어감"] --> O2["O2 저장·확정"] --> O3["O3 검토 표시"]
    R1 --> S1["S1 표면 축 실험"] --> S3["S3 검색 전환"]
    R1 --> S2["S2 임베딩 실험"] --> S3
    A1["A1 탐색 agent<br/>다르게 들어감"] --> A3["A3 부모 필드 발행"] --> A4["A4 web 해석"]
    G1["G1 관계 확장 공용화"]
    G2["G2 커뮤니티"]
    A2["A2 명제 원장 읽기"]
    S4["S4 실시간 표면 축"]
    L1["L1 실시간 관계 원장<br/>들어감"] --> L2["L2 회의 뒤 이어받기<br/>들어감"]
    L1 --> L3["L3 서버 원장 이전<br/>Backlog"]
    O2 --> L3
```

처음 설계는 `pro-34 → dev 병합`을 `A1`·`G1`·`G2`의 선행 조건으로 뒀다. 관련 코드가 dev에 있으므로 이 선행 조건은 그래프에서 뺐다.

같은 파일을 두 영역이 함께 고치는 자리는 셋이다. `A1`과 `A2`는 도구 카탈로그를, `A1`과 `G1`·`G2`는 `policies/profiles.yml`의 탐색 도구 묶음을, `S1`과 `S3`는 `persistence/search/`의 레인 구현을 함께 고친다. 공용 모듈 담당자가 한 번 수정하고 다른 lane은 adapter·fixture로 인수한다.

## 영향과 정본 반영

- heymoa-ai: `policies/profiles.yml`(explorers·providers), `agent/chatbot/explorers/`, `stream/tool_cards.py`, `application/services/project_candidates.py`, `persistence/search/`, `policies/relations.yml`, `application/services/relations/`, `agent/live/relations/`, `agent/analysis/relation_refinement_graph.py`.
- 테스트: 스트림 필드는 server 이미지와 함께 도는 짝 검사(`pytest -m "pair and not eval"`), 관계 원장은 `tests/integration/test_relation_ledger.py`·`test_relation_flow_ledger.py`, 검색은 `tests/evaluation/retrieval/test_quality.py`와 실험.
- 배포 단위: heymoa-ai 단독으로 `A1`·`A3`·`G1`·`G2`·`S3`·`L1`·`L2`를 낼 수 있다. `O2`·`O3`·`A4`·`L3`은 server·web 배포와 순서를 맞춘다([rollout.md](rollout.md)).
- [ ] heymoa-ai `docs/design/agent-graphs.md`의 채팅 그래프가 탐색 agent 구조를 반영하는지 확인한다(미확인).
- [ ] docs `architecture/application-architecture/`에 탐색 agent와 heymoa-ai DB의 관계 작업 원장을 반영한다.
- [ ] PRO-34 문서가 main에 병합되면 3절의 요약을 링크로 바꾼다.
- [ ] PRD의 관계 생애주기 열린 결정 중 코드가 이미 정한 것(재확인 표시를 사건으로 남김, 승인 관계 끝점 철회 시 무효)을 사람이 확정할지 정한다.

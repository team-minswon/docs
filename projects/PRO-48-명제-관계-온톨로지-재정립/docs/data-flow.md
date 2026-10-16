# 데이터 흐름

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03). 채팅 근거 흐름만 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> - **명제 변화 → 관계 전파: 다르게 들어감.** 관계 이력은 heymoa-server가 아니라 heymoa-ai DB `relation_events`에 쌓인다(APP-775). 정정·철회 반응은 들어갔지만, 재확인 관계의 재판정·사람 수정·병합·삭제 반응은 아직 구현 안 됨. 회의 끝 재판정은 회의 뒤 관계 다듬기가 원장을 이어받는 모양으로 들어갔다(APP-815).
> - **라벨 → 분석 출력: 일부 들어감.** 관계 종류 정의가 `relations.yml`에 들어갔다(APP-601). 정의에서 출력 스키마·프롬프트를 생성하는 단계는 미확인.
> - **승인 지식 → 문답 근거: 다르게 들어감.** 읽기 하위 에이전트 대신 탐색 agent(APP-764). 커뮤니티는 아직 구현 안 됨.
> - **실제 회의 → 판정 셋:** 이번에 확인하지 않았다. 미확인.

## 데이터와 정본

| 데이터 | 생성 | 정본 | 파생·캐시 | 삭제 주체 |
|---|---|---|---|---|
| 확정 전사 | heymoa-server (STT) | `heymoa` DB | `transcript_units`(검색 색인) | heymoa-server 노트 삭제, heymoa-ai 색인 제거 |
| 명제 원장 | heymoa-ai 실시간 lane 적용 | `heymoa` DB | 실시간 스냅숏, `candidate_index` | heymoa-server 노트 삭제, heymoa-ai 색인 제거 |
| 검토 항목·사람 수정 | heymoa-server (회의 분석 결과·사람) | `heymoa` DB | 없음 | heymoa-server |
| 기억 항목·승인 관계 | heymoa-server (확정) | `heymoa` DB | `project_knowledge_index` | heymoa-server, heymoa-ai 파생 제거 |
| **실시간 관계 작업 원장** | heymoa-ai 실시간 관계 흐름 | **heymoa-ai `heymoa_ai` DB `relation_events`**. 처음 설계(heymoa-server)와 다르다 | 읽을 때 접은 현재 상태 | heymoa-ai 회의 삭제 정리(`PgDeletedNotes`) |
| 회의 뒤 최종 관계 | heymoa-ai 회의 뒤 분석 `RELATIONS` | `heymoa` DB | 없음 | heymoa-server |
| 관계 종류 정의 | 운영자 | heymoa-ai `src/heymoa/infrastructure/policies/relations.yml` | 판정 질문 문장, 회의 뒤 관계 출력 | 배포로 교체. 옛 버전 보존 방식 미확인 |
| 프롬프트 공통 골격 | 운영자 | Langfuse (생성 뒤 정본 미확인) | heymoa-ai 레포 사본 | Langfuse 버전 관리 |
| 사람 라벨·판정 셋 | 라벨러 | heymoa-ai 실험 기계의 `datasets/store/` (커밋 안 함) | 카드·색인(`datasets/cards`·`index`, 커밋) | 데이터셋 소유자 |
| 임베딩 | OpenRouter 임베딩 모델 | 없음 (계산 결과) | 각 색인의 `embedding` 칼럼 | 색인 행과 함께 |
| 커뮤니티 | 아직 구현 안 됨 | — | — | — |
| 턴 스트림 프레임 | heymoa-ai | Valkey Stream (TTL) | heymoa-server 정산 행(THINKING·TOOL·ASSISTANT) | Valkey TTL, heymoa-server 대화 삭제 |
| 실험 기록 | `benchmarks` 러너 | 레포 밖 결과 폴더 | 보고서 | 실험 실행자 |

실행 소유는 [이슈 지도](issue-map.md)를 따른다. 실험 대안은 구현 브랜치 안의 config와 run으로 구분한다. 구현 코드·config의 git revision, 입력 snapshot, 판정자·모델 버전, 레포 밖 run artifact를 manifest로 잇는다.

## 흐름

### 명제 변화가 관계로 전파되는 경로

관계 사건·상태·반응 규칙은 [state.md](state.md#관계-한-건의-생애주기)가 정본이다. 이 절은 데이터가 어디서 어디로 가는지만 그린다.

```mermaid
flowchart LR
    subgraph SRC["변화가 생기는 곳"]
        S1["발화 → 분류 cycle<br/>보강 · 재확인 · 해결"]
        S2["발화 → 분류 cycle<br/>정정"]
        S3["발화 → 분류 cycle<br/>철회"]
        S4["참석자 수정 · 종류 변경<br/>병합 · 삭제<br/>아직 구현 안 됨"]
        S8["회의 종료"]
    end
    subgraph FLOW["관계 흐름 · heymoa-ai"]
        SIG["적용 직후 신호<br/>또는 5초 폴링"]
        ARR["새 명제 관계 판정"]
        REACT["끝점 반응"]
    end
    subgraph LEDGER["작업 원장 · heymoa-ai DB relation_events"]
        KEEP["유지"]
        FLAG["FLAGGED 재확인 표시"]
        INV["INVALIDATED"]
    end
    subgraph AFTER["회의 뒤 분석 · heymoa-ai"]
        INH["원장 이어받기<br/>표시된 관계는 버림"]
        REF["관계 다듬기"]
    end
    SERVER[("heymoa-server<br/>RELATIONS 결과 저장")]
    S1 --> SIG
    S2 --> SIG
    S3 --> SIG
    SIG --> ARR
    SIG --> REACT
    ARR --> KEEP
    REACT -->|"보강 · 재확인 · 해결"| KEEP
    REACT -->|"정정"| FLAG
    REACT -->|"철회"| INV
    S4 -.->|"아직 구현 안 됨"| REACT
    FLAG -.->|"재판정 아직 구현 안 됨"| KEEP
    S8 --> INH
    KEEP --> INH
    INH --> REF --> SERVER
```

- 관계 흐름은 분류 cycle과 따로 도는 LangGraph 그래프다(`infrastructure/agent/live/relations/graph.py`, APP-775). 관계 판정 시간이 다음 분류 cycle을 막지 않는다.
- 시작은 두 자리다. 적용 직후 신호(`LiveRelationService.start_relations`)와 `relation_poll_seconds`(5초)마다의 폴링(`find_unjudged_notes`)이다(heymoa-ai `docs/design/live-lane.md` 「관계 흐름」).
- 진행 중인 회의만 돈다. 끝난 회의의 관계는 회의 뒤 `RELATIONS`가 맡는다.
- 회의 중 관계는 server와 web에 보이지 않는다. 서버 원장 이전(APP-816)이 이를 풀 자리다.

```mermaid
flowchart TB
    C["명제 P1 정정"] --> E1["P1에 직접 걸린 열린 관계만<br/>FLAGGED"]
    E1 --> OUT["감독 · 요약이 읽지 않음"]
    E1 --> END["회의 뒤 다듬기가 이어받지 않음"]
    E1 -.-> RJ["그 관계만 재판정<br/>아직 구현 안 됨"]
    E1 -.-> STOP1["P1의 이웃에 걸린 관계는<br/>건드리지 않음"]
    E1 -.-> STOP2["저장된 관계를 판정 입력으로<br/>되먹이지 않음 · show_graph_path false"]
    style STOP1 stroke-dasharray: 4 3
    style STOP2 stroke-dasharray: 4 3
    style RJ stroke-dasharray: 4 3
```

처음 설계는 재확인 표시를 명제 정정과 **같은 server 반영 요청**에 싣는 것이었다. **폐기 — 관계 이력이 server로 가지 않는다.** 표시는 heymoa-ai 원장의 `FLAGGED` 사건으로 남는다.

### 라벨에서 분석 출력까지

> **일부 들어감.** 관계 종류 여덟 개(`SUPPORTS`·`CHALLENGES`·`EXPLAINS`·`ADDRESSES`·`IMPLEMENTS`·`DETAILS`·`BELONGS_TO`·`UPDATES`)의 이름표·정의문·반례·끝점·질문 문장이 `relations.yml`에 있다(APP-601). 정의문과 반례는 APP-601 `meeting_relation_candidate.py` @ `8598507c`의 문장을 옮긴 것이다. 사람 라벨에서 어휘를 정한 과정과 생성기 단계는 미확인이다.

```mermaid
flowchart LR
    MEETING["실제 회의<br/>heymoa DB"] -->|"승인된 비식별 export"| STORE[("datasets/store<br/>본문 · 커밋 안 함")]
    STORE --> LABEL["사람 라벨<br/>자유 연결 · 안건 경계"]
    LABEL --> VOCAB["어휘 후보<br/>정의문 · 반례 · 선택 기준"]
    VOCAB --> DEF[("종류 정의<br/>relations.yml")]
    DEF --> SCHEMA["출력 스키마 생성<br/>미확인"]
    DEF --> PROMPT["판정 질문 문장"]
    SCHEMA --> RUN["실시간 관계 판정 · 회의 뒤 분석"]
    PROMPT --> RUN
    RUN --> SERVER[("heymoa DB<br/>명제 · 회의 뒤 관계")]
    LABEL -->|"같은 라벨"| EVAL["관계 정밀도 · 안건 경계 오차<br/>실험 기록"]
    RUN --> EVAL
```

라벨은 어휘를 정하는 근거와 평가 정답에 함께 쓰인다. 같은 라벨로 어휘를 정하고 그 어휘로 채점하면 순환이 생긴다. 그래서 어휘 도출에 쓴 회의와 판정에 쓴 회의를 나눠 기록한다. 나누는 비율과 규모는 미확인이다.

### 승인 지식에서 문답 근거까지

> **다르게 들어감.** 읽기 하위 에이전트 대신 탐색 agent `knowledge`가 `project.knowledge` 도구로 읽는다(`feat/app-605/agent-lane`의 `profiles.yml`). 커뮤니티 단계는 아직 구현 안 됨.

```mermaid
flowchart LR
    APPROVE["heymoa-server 확정"] --> SIGNAL["반영 신호"]
    SIGNAL --> CATCHUP["heymoa-ai 색인 따라잡기<br/>승인 버전 기록"]
    CATCHUP --> EMBED["바뀐 revision 만 임베딩"]
    EMBED --> INDEX[("project_knowledge_index")]
    INDEX --> ENTRY["진입점 선택"]
    ENTRY --> GRAPH["GraphRetriever<br/>server 관계 조회"]
    INDEX -.->|"아직 구현 안 됨"| COMM[("커뮤니티")]
    GRAPH --> READ["탐색 agent knowledge"]
    READ --> BUNDLE["근거 번호가 붙은 발견<br/>→ 오케스트레이터 → 답"]
    DELETE["삭제 · 권한 회수"] -->|"신호"| PURGE["색인에서 제거"]
    PURGE --> INDEX
```

관계 자체는 heymoa-ai에 사본을 두지 않는다. `GraphRetriever`가 매번 server의 승인 지식 조회로 읽는다(`/internal/v1/projects/{projectId}/knowledge/{suffix}`, `src/heymoa/infrastructure/server/knowledge_request.py`). heymoa-ai는 항목 본문과 임베딩만 색인에 둔다. 회의 중 실시간 관계 원장은 이 경로에 쓰이지 않는다.

### 실제 회의에서 한국어 판정 셋까지

> **미확인.** 이번 갱신에서 확인하지 않았다.

```mermaid
flowchart LR
    DB["운영 heymoa DB"] -->|"승인된 비식별 export"| RAW["raw 본문<br/>허용된 기계에만"]
    RAW --> MIGRATE["scripts.migrate_datasets<br/>parquet 변환 · 카드 생성"]
    MIGRATE --> STORE[("datasets/store/이름<br/>sessions · utterances")]
    STORE --> QREL["질문 작성 · 관련 발화 표시<br/>qrels.parquet"]
    QREL --> SPLIT["튜닝용 · 판정용 분리"]
    SPLIT --> EXP["E1 · E2 실험"]
    EXP --> RESULT["레포 밖 결과 폴더<br/>manifest.json · report"]
    RAW -->|"export 승인 철회"| REMOVE["store · 결과 폴더의 본문 삭제"]
```

비식별 export는 PRO-33 APP-452 spec의 private pilot 체계(`heymoa-ontology/datasets/meetings-sessions-88`의 승인된 비식별 export)를 따른다. 판정 셋은 `source_sequence`로 발화를 가리킨다. 그래서 본문이 없는 기계에서도 색인의 `content_sha`로 어느 표본을 썼는지 대조한다.

## 유실·중복·정정

| 상황 | 처리 | 근거 |
|---|---|---|
| 색인 누락 | 전사 검색 색인에는 실시간 lane이 `PROCESSED`로 끝낸 배치만 들어간다. 진행 중인 회의의 최근 발화는 명제와 노트 전사로 읽고 색인을 기다리지 않는다 | 처음 설계. 미확인 |
| 임베딩 결측 | 임베딩이 없는 행은 의미 축에 서지 않고 표면 축으로만 순위에 오른다 | 처음 설계. 미확인 |
| 색인 버전 경합 | 승인 항목 색인은 한 프로젝트에 교체 하나만 기록한다. 교체 중 다른 교체가 시작되면 앞 교체는 승인 버전을 기록하지 않는다 | `ProjectKnowledgeIndex.replace_items` |
| 사람 수정 우선 | 사람이 고친 설명·검토 항목은 AI가 다시 만든 값보다 우선한다 | server 쪽. 미확인 |
| 관계 판정 실패 | 그 도착은 관계 없음으로 닫는다. 재시도는 없다. 사유는 `relation_judge_failure`로 센다 | `live-lane.md`, APP-775 |
| 관계 원장 쓰기 실패 | 흐름이 실패하고 판정받은 것으로 적지 않는다. 다음 흐름이 다시 묻는다 | `stage.py` docstring |
| 겹친 관계 흐름 | 회의 임대로 막고, 그래도 겹치면 이력 길이 검사가 막는다 | `0025_relation_leases.py`, [state.md](state.md#금지된-전이와-동시성) |
| 합쳐 둔 신호 유실 | 프로세스가 죽으면 폴링이 도착만 잇고 끝점 변화는 잃는다. 알려진 최악의 경우다 | APP-775 plan 「남은 위험」 |
| 늦은 재판정 | 처음 설계는 판이 다르면 버린다. 재판정이 돌지 않아 지금은 해당 없음 | — |
| 회의 끝 충돌 | 처음 설계는 회의 끝 `REJUDGED`를 사건으로 남겼다. 지금은 회의 뒤 다듬기 결과가 `RELATIONS` 본문으로만 간다 | `relation_refinement_graph.py` |
| 판정 셋 오염 | 튜닝에 쓴 질의로 최종 판정을 하지 않는다. 판정용 질의를 본 뒤 레인이나 문턱을 바꾸면 그 판정은 버린다 | 실험 규칙 |

## 보존과 삭제

- 회의를 지우면 `PgDeletedNotes`가 `transcript_units`·`candidate_index`·`transcript_embeddings`·`relation_events` 등 실시간 표의 행을 지운다(`infrastructure/persistence/deleted_notes.py`). 신호 전달 방식은 PRO-34 반영 신호를 따른다.
- 턴 스트림 프레임의 보존은 Valkey TTL과 heymoa-server 정산 행 규칙을 따른다.
- `datasets/store/`의 실제 회의 본문 보존 기간은 미확인이다. export 승인이 철회되면 그 데이터셋의 store와 실험 결과 폴더의 본문을 지운다.
- 관계 작업 원장의 회의 삭제 외 보존 기간은 미확인이다.

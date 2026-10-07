# 회의 관계의 단일 어휘와 회의 뒤 다듬기

갱신: 2026-10-03

> **현재 상태** (heymoa-ai `origin/dev @ 7e88aa35`, 2026-10-03)
>
> - **대부분 그대로 들어갔다.** 단일 어휘, 원장 이어받기, 덩어리별 다듬기는 PR #229(`32af993a`)로 구현됐다. APP-815(원장 이어받기)는 이 이슈에 흡수됐고 Linear 에서 Done 이다.
> - **다르게 들어간 것:** 다듬기는 안건 경계를 입력으로 쓰지 않는다. 덩어리 대표에 질문도 들어가고, 혼자인 결정·현안·질문·안건은 한 명짜리 덩어리가 된다. 명제 30개를 넘는 덩어리는 다듬지 않는다. 부모 종류는 relations 정책이 아니라 domain 열거형이 정한다.
> - **아직 구현 안 됨:** "안건을 넘는 연결은 곁가지" 규칙, 최상위 묶음(안건 또는 종류)을 RELATIONS 결과에 싣는 일.
> - **사실이 바뀐 것:** 실시간 관계는 더 이상 기본 꺼짐이 아니다. 코드 기본값이 켬이다(`LIVE_RELATIONS_ENABLED=true`).
> - 관련: APP-601 · APP-815(흡수) · APP-774(부모) · APP-775(실시간 흐름·원장) · APP-784(끝점 반응) · APP-823(중복 관계, APP-922 에 흡수) · APP-824(소급 처리, Linear Done, 코드는 #227)
> - 구현 기록: heymoa-ai `docs/issues/APP-601-relation-vocabulary/plan.md` · `review.md`

회의 관계를 실시간 관계 어휘 하나로 맞춘다. 회의 뒤 RELATIONS(회의 뒤 분석의 관계 영역)는 실시간 초안을 이어받아 덩어리별로 다듬는 단계가 된다. 끝나면 회의 결과는 사용자가 접고 펼쳐 읽을 수 있는 나무(묶음 → 결정·현안 → 할 일·근거)의 뼈대를 갖는다.

- 이슈: [APP-601](https://linear.app/minswon/issue/APP-601) — 흡수 [APP-815](https://linear.app/minswon/issue/APP-815), 부모 [APP-774](https://linear.app/minswon/issue/APP-774)
- 프로젝트: [PRO-48 명제 관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. RELATIONS 결과의 관계 `kind` 는 열린 문자열이고 server 는 종류 이름을 해석하지 않는다
- 근거 계약·ADR: [`contracts/specs/openapi3-ai.yml`](../../../../contracts/specs/openapi3-ai.yml) · [ADR-0021](../../../../adr/0021-graph-in-postgresql.md) · heymoa-ai `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`
- 읽은 문서: docs `origin/main @ 0e99ce2` · PRO-48 checkpoint `origin/docs/pro-48/proposition-relation-ontology @ d0a55c0`

## 문제

> 아래는 구현 전(PR #229 이전) 상태다. 지금은 어휘가 하나이고 생산자도 하나다.

**관계 어휘가 두 벌이었다.**

| | 어휘 | 쓰던 곳 |
|---|---|---|
| 실시간 관계 흐름 | SUPPORTS·CHALLENGES·EXPLAINS·ADDRESSES·IMPLEMENTS·DETAILS·BELONGS_TO·UPDATES | heymoa-ai `infrastructure/policies/relations.yml`. 작업 원장(`relation_events`)에 쌓는다 |
| 회의 뒤 RELATIONS | EXECUTES·BACKGROUND·RESOLVES·RESPONDS_TO·EXPLAINS·BELONGS_TO·REPORTS_PROGRESS·SUPPORTS_DECISION | domain 열거형 `MeetingRelationKind`. 처음부터 다시 만든다 |

두 어휘는 일대일로 맞지 않았다. IMPLEMENTS 와 EXECUTES 는 방향이 반대다. ADDRESSES 는 RESOLVES·RESPONDS_TO 둘로 갈린다. CHALLENGES·DETAILS 는 옛 어휘에 짝이 없다. 그래서 실시간 관계를 회의 뒤 결과에 이을 수 없었고, 실시간 관계는 어디에도 쓰이지 않았다.

**같은 관계를 두 곳에서 만들었다.** 실시간이 도착 명제마다 관계를 판정하고, 회의 뒤 RELATIONS 가 회의 명제 전부를 한 호출에 넣어 다시 만들었다. 둘이 다르면 어느 쪽이 맞는지 정할 기준이 없었다.

**한 호출에 명제 전부를 넣었다.** 운영에는 명제 300개를 넘는 회의가 있다. 명제 쌍 수는 명제 수의 제곱으로 늘지만 출력은 차수 상한과 길이에 묶인다. 이 경로의 회의 길이별 누락은 구현 전에 재지 않았다(짐작). 같은 이유로 요약은 이미 안건을 조각으로 나눠 해석한다(APP-603). 구현 뒤 품질 확인에서 명제 356개 회의의 옛 경로는 관계 0개를 냈다. 한 호출이 빈 목록을 냈다(heymoa-ai `docs/issues/APP-601-relation-vocabulary/plan.md` 「품질 확인 결과」).

**관계가 화면에서 읽히지 않았다.** 관계는 명제 둘을 잇는 선(1계층)으로 나가고, 요약은 관계를 쓰지 않는다. `MEETING_SUMMARY_RELATIONS_ENABLED` 는 지금도 기본 꺼짐이다(`infrastructure/config/settings.py`). 사용자는 검토 영역의 정보량이 너무 많다고 판단했다.

실측 결과는 아래와 같다. 조건은 우리 회의 3개, gpt-6-luna 실시간 재생, 기록 `~/heymoa-experiments/meeting-modules/validate/gate-compare/` 다. 측정 일시는 미확인이다. 첫 줄은 APP-823 본문에도 같은 기록으로 인용돼 있다.

| 관찰 | 값 |
|---|---|
| 같은 명제 쌍에 붙은 관계(양방향·종류 중복) | 관계의 약 30% |
| 관계로 묶은 덩어리 중 가장 큰 것 | 명제의 12~23% |
| 어느 관계에도 안 붙은 명제 | 회의당 18~27개 |
| 관계만으로 만든 나무에서 부모를 얻은 명제 | 35%(29분 회의) |
| 명제 중 보고(STATUS_REPORT) | 63%(같은 회의) |

## 설계

### 대전제

사용자가 보기 좋은 구조가 대전제다. 관계·요약·묶음의 모양은 먼저 이 물음으로 판단한다. "검토 화면에서 처음 보이는 것이 줄고, 결정에서 할 일과 근거로 경위가 따라 읽히는가." 지표는 그 판단의 근거로 쓴다.

### 나무

회의 결과는 세 층의 나무다.

```mermaid
flowchart TB
    G["최상위 묶음<br/>안건 · 또는 종류"] --> D["결정 · 현안 (펼침)"]
    D --> C["할 일 · 근거 · 대응 · 세부 (부모 관계)"]
    G --> R["보고 · 통찰 (접힘)"]
    D -.->|"곁가지"| X["반론 · 다른 안건 · 이전 회의"]
```

- **최상위 묶음은 바꿔 끼운다.** 안건 경계가 모델로 정상 산출되고 안건이 둘 이상이면 안건으로 묶는다. 회의 중, 안건이 하나뿐인 회의, 경계 호출이 대체 결과로 떨어진 회의는 종류(결정·할 일·현안·그 밖)로 묶는다. 안건이 없어도 나무는 성립한다.
  - **아직 구현 안 됨.** 최상위 묶음은 RELATIONS 결과에 따로 싣지 않는다. 안건 소속은 BELONGS_TO 관계와 SUMMARY 의 안건 경계로만 나온다(heymoa-ai APP-601 plan 「남은 것」).
- **명제마다 부모는 하나다.** 부모 관계는 BELONGS_TO·IMPLEMENTS·SUPPORTS·EXPLAINS·DETAILS·ADDRESSES·UPDATES 다. 곧 CHALLENGES 를 뺀 전부다.
  - 어느 종류가 부모인지는 domain 의 `MeetingRelationKind.is_parent` 하나가 정한다(`domain/value_objects/meeting_relation.py`). 처음 설계는 relations 정책이 정한다고 했으나 다르게 들어갔다. 끝점 규칙·라벨은 `relations.yml` 이 갖는다.
  - 부모 후보가 둘 이상이면 먼저 들어온 것이 이긴다. 순서는 사람이 승인한 관계 → 덩어리 다듬기 → 혼자인 명제 잇기 → 대표끼리 잇기다(`application/services/meeting_relation_assembly.py`). 처음 설계의 "결정·현안 우선, 가까운 것 우선"은 코드 규칙이 아니라 다듬기 호출 안의 모델 판단에 맡겨졌다. 나머지는 곁가지로 남긴다. 노드를 복제하지 않는다.
- **곁가지**는 CHALLENGES, 다른 안건과의 연결, 프로젝트 관계(이전 회의)다. 나무에 넣지 않고 노드 옆에 붙인다. 곁가지는 부모 자리를 쓰지 않고 `relations.yml` 의 출발당 상한(`max_targets`)만 받는다.
- **접기는 종류로 정한다.** 결정·할 일·현안은 펼치고 보고·통찰은 접는다. 부모가 확실하지 않은 명제는 접지 않고 최상위 바로 아래 둔다. 판단 보류(UNCERTAIN) 부모는 부모 없음으로 친다.

화면은 이 이슈 밖이다. 이 이슈는 나무를 그릴 수 있는 결과(부모 관계, 곁가지)를 RELATIONS 결과로 낸다.

### 단일 어휘

**실시간 어휘가 정본이다.** 회의 뒤 RELATIONS 는 `relations.yml` 의 종류·끝점 규칙·라벨을 그대로 쓴다. `MeetingRelationKind` 는 지워지지 않고 실시간과 같은 여덟 이름으로 바뀌었다(`domain/value_objects/meeting_relation.py`). 끝점 규칙은 `relations.yml` 한 벌이다. wire 의 `label`·`definitionVersion` 은 정책 규칙의 `label`·`version`(기본 1, `application/policies/relations.py`)에서 채운다.

| 옛 종류 | 새 종류 | 방향 |
|---|---|---|
| SUPPORTS_DECISION | SUPPORTS | 같다. 받는 끝점이 넓어진다 |
| REPORTS_PROGRESS | UPDATES | 같다 |
| EXECUTES | IMPLEMENTS | 뒤집힌다(할 일 → 결정) |
| RESOLVES | ADDRESSES | 같다 |
| RESPONDS_TO | ADDRESSES | 뒤집힌다(대응 → 현안) |
| BACKGROUND | SUPPORTS | 결정 아래 근거로 둔다. 원인·근접 갈래는 버린다 |
| EXPLAINS · BELONGS_TO | 그대로 | 같다 |

- 옛 spec 이 제안한 ELABORATES·DEPENDS_ON 은 쓰지 않는다. 상세화는 실시간 어휘의 DETAILS 가 맡고, 선행 의존은 이번 범위가 아니다.
- 이미 저장된 옛 이름 결과는 다시 쓰지 않는다.
- 벤치마크 기록은 읽을 때 이 표로 옛 이름을 새 이름으로 바꿔 읽는다. 바꿔 읽기 표는 heymoa-ai `benchmarks/meeting/` 한 곳에만 있고 제품 코드에는 없다(APP-601 plan 칸 H).
- 차수 상한은 정책 하나로 합쳤다. 옛 회의 쪽 상한 코드(`meeting_relation_graph`)는 지워졌다(APP-601 plan 칸 C).

### 실시간 관계 흐름과 작업 원장 (APP-775)

실시간 관계 판정은 분류 cycle(배치마다 명제를 확정하는 실시간 분석 주기) 밖의 별도 LangGraph 흐름이다(`infrastructure/agent/live/relations/graph.py`, `application/services/relations/flow.py`). 결과는 heymoa-ai DB 의 작업 원장 `relation_events` 에 사건으로 덧붙인다(`migrations/versions/0024_relation_events.py`, 결정 `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`).

```mermaid
flowchart LR
    C["분류 cycle<br/>배치 적용"] -->|"신호"| F["실시간 관계 흐름<br/>진행 중 회의만"]
    T["폴링 tick<br/>판정 안 받은 명제"] --> F
    F --> L{"회의 임대<br/>잡았나"}
    L -->|"아니오"| H["다음 tick 으로 미룸"]
    L -->|"예"| J["도착마다 판정<br/>Send 병렬"]
    J --> W["작업 원장<br/>relation_events"]
    W -->|"회의 뒤 현재 관계"| R["회의 뒤 RELATIONS 다듬기"]
```

- **후보:** 같은 분석 묶음과 같은 안건 구간은 전부 넣고, 그 밖은 검색 상위를 RRF 순위(`rank_proposals`)로 고른다(`application/services/relations/candidates.py`, `stage.py`). 회의가 길어도 명제당 후보 수가 정책 상한에 묶인다.
- **원장 자리:** `RELATION_LEDGER` 기본값은 `database`(heymoa-ai DB)다. `server`(heymoa-server 관계 사건 API, APP-737)로 바꿔 끼울 수 있다(`infrastructure/config/settings.py`).
- **소급·겹침 막기 (APP-824):** 흐름은 진행 중인 회의만 집는다. 끝난 회의의 관계는 회의 뒤 RELATIONS 가 맡는다. ECS 태스크(운영 컨테이너) 둘이 같은 회의를 겹쳐 판정하지 않도록 판정 전에 회의 임대(`RelationLeases`, `migrations/versions/0025_relation_leases.py`)를 잡는다. 코드는 #227(`80aa56ed`)로 들어갔고, APP-824 는 10-06 운영 지표로 확인해 닫았다([APP-824 spec](../APP-824/spec.md)).
- **끝점 반응 (APP-784):** 명제가 바뀌면 그 명제에 걸린 열린 관계마다 사건을 쓴다. 다른 끝점이 닫혀 스냅숏(이번 cycle 의 열린 명제 목록)에 없으면 반응에서 뺀다. 전에는 `KeyError` 로 관계 단계 전체가 실패했다(`application/services/relations/lifecycle.py`, #202 `975c0527`).

### 생산자 하나: 실시간 초안과 회의 뒤 다듬기

관계를 새로 만드는 쪽은 실시간 하나다. 회의 뒤 RELATIONS 는 다듬기만 한다. 다듬기 전체가 LangGraph 그래프 하나이고(`infrastructure/agent/analysis/relation_refinement_graph.py`), 회의 뒤 분석 그래프의 RELATIONS 노드 안에서 돈다.

```mermaid
sequenceDiagram
    participant L as 실시간 관계 흐름
    participant W as 작업 원장
    participant R as 회의 뒤 RELATIONS
    participant S as server
    L->>W: 도착 명제마다 관계 초안
    R->>W: 회의별 현재 관계 읽기 (inherit)
    R->>R: 부모 관계로 덩어리 묶기 (plan, 코드)
    par 덩어리별
        R->>R: 덩어리 다듬기 (relation-refine)
    and 혼자인 명제 묶음별
        R->>R: 대표 중 부모 고르기 (relation-attach)
    and 대표 창별
        R->>R: 대표끼리 잇기 (relation-connect)
    end
    R->>R: 한 나무로 조립 (assemble, 코드)
    R->>S: 기존 RELATIONS callback 본문
```

- **입력:** 원장의 회의별 현재 관계(`RelationLedger.load_relation_states`)와 job 의 명제다. 처음 설계는 안건 경계도 입력에 넣었으나 **다르게 들어갔다.** 경계는 SUMMARY 의 안건 그래프가 만들고 RELATIONS 는 그것을 기다리지 않아 쓰지 않는다.
- **이어받기 (APP-815):** 원장 관계를 이번 job 의 명제 판(revision)으로 옮긴다(`application/services/meeting_relation_refinement.py` `inherit_relations`). 끝점이 없거나, 끝점 규칙에 어긋나거나, 재확인 표시가 있는 관계는 버린다. 이어받은 초안은 근거 발화가 없어 판단 보류(UNCERTAIN)로 둔다.
- **사람이 판단한 관계(D4)는 덮지 않는다.** 승인된 것은 두 끝점의 인용을 근거로 그대로 낸다. 기각된 쌍은 다시 만들지 않는다.

다듬기는 네 단계다. 가운데 세 갈래 호출은 서로의 결과를 읽지 않아 한 단계에서 함께 돈다.

1. **덩어리 묶기(코드).** 부모 관계만으로 union-find(서로소 집합 묶기) 덩어리를 만든다. 곁가지는 묶음에 쓰지 않는다. 잡음 관계 하나가 무관한 덩어리를 합치지 않게 하려는 것이다.
   - 대표는 부모 없는 결정 → 아무 결정 → 현안·질문 순으로 고르고, 없으면 가장 이른 명제다. 처음 설계에는 질문이 없었다. 질문을 넣어야 답(ADDRESSES)이 질문 아래 매달린다(품질 확인 1회차에서 찾은 손실).
   - 혼자인 결정·현안·질문·안건은 자기 자신이 대표인 한 명짜리 덩어리로 본다. 초안이 없어도 나무가 서게 하려는 것이다.
2. **덩어리 다듬기(모델).** 덩어리마다 관계별 유지·끊기·종류 수정, 부모가 둘 이상인 명제의 부모 하나 고르기, 빠진 부모 채우기를 판정한다. 명제가 `max_cluster_proposals`(현재 30, `policies/meeting-analysis.yml`)를 넘는 덩어리는 다듬지 않고 초안 그대로 둔다.
3. **혼자인 명제 잇기(모델).** 혼자인 명제는 대표들 중 부모를 고르거나 부모 없음으로 남는다. 후보는 실시간과 같은 `compose_candidates` 로 줄인다. 가까운 범위는 발화 거리 순 대표, 검색 상위는 실시간 명제 색인(`measure_related`)과 `rank_proposals` RRF 다(`application/services/meeting_relation_ranking.py`). 색인을 못 읽으면 가까운 범위만 쓴다.
4. **대표끼리 잇기(모델).** 대표를 창(window)으로 나눠 한 번 잇는다. "안건을 넘는 연결은 곁가지로 둔다"는 **아직 구현 안 됨**이다. 안건 경계를 입력으로 받지 않기 때문이다.

그 밖의 규칙:

- 병렬은 LangGraph `Send` 로 짰다. 동시 실행 상한은 run config 의 `max_concurrency` 다.
- 원장이 비었거나 읽기에 실패하면 같은 경로에 초안 없이 들어간다. 대체 경로는 없다.
- 옛 한 번 호출과 그 프롬프트(`meeting/relations`)는 지웠다. 새 프롬프트는 `meeting/relation-refine`·`relation-attach`·`relation-connect` 셋이다(`policies/prompts.yml`).
- 관계로 요약 클러스터를 만들던 옛 경로(`build_clusters`·`split_cluster`·`screen_summary`)도 지웠다. 안건 요약 경로가 기본이라 운영에서 돌지 않던 경로다.
- 맥락 설명(`contexts`)은 옛 한 번 호출이 내던 것이라 이제 빈 목록으로 나간다. wire 는 빈 목록을 받는다.
- 묶음 크기, 병렬 상한, 시간 상한은 정책이 소유한다(`policies/meeting-analysis.yml` 의 `relation_refine`·`relation_attach`·`relation_connect`·`relation_refinement`).

### 불변식

조립 단계(`assemble_relations`)가 지킨다.

- 같은 명제 쌍에 관계는 하나다. APP-823 의 중복은 회의 뒤 결과에서 여기서 사라진다. 실시간 원장 쪽 중복은 APP-823 이 APP-922 에 흡수돼 거기서 막는다([APP-823 spec](../APP-823/spec.md)).
- 명제마다 부모 관계는 하나다.
- 부모 관계에 cycle(순환)이 없다.
- 경로의 연속 관계를 새 관계로 합성하지 않는다.
- 판정이 실패한 덩어리는 그 덩어리의 초안을 그대로 내고 실패를 기록한다. 최악은 초안이다. 끝점 규칙에 어긋나 버려진 판정은 초안을 지우지 않는다(리뷰 P1, `8f5cdef9`).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 새 → 옛 대응표로 원장 관계를 옛 어휘에 싣기 | CHALLENGES·DETAILS 를 잃고, 어휘를 옮길 때 대응표를 버리게 된다 |
| 두 어휘를 한 결과에 섞어 내기 | 요약·클러스터가 새 종류를 못 읽어 관계를 무시한다. 같은 어휘라는 PRD 목표와 어긋난다 |
| 옛 spec 의 새 어휘(ELABORATES·DEPENDS_ON 포함 8종) | 실시간 어휘와 또 다른 세 번째 어휘가 된다. 실시간이 이미 운영 데이터를 쌓는 어휘를 정본으로 둔다 |
| 회의 뒤 RELATIONS 가 처음부터 다시 만들기(구현 전 동작) | 생산자가 둘이 되고, 명제 300개 이상 회의에서 한 호출이 쌍을 다 보지 못한다 |
| 원장이 비면 옛 한 번 호출로 대체 | 가끔만 도는 두 번째 생산자가 남아 품질이 둘로 갈린다 |
| 안건만으로 나누어 다듬기 | 안건 경계가 없거나 대체된 회의에서 나눌 단위가 없다. 관계로 묶은 덩어리는 경계 유무와 무관하다 |
| 덩어리를 모든 관계로 묶기 | 잡음 관계(예: 엉뚱한 CHALLENGES) 하나가 무관한 덩어리를 합친다 |
| 부모가 여럿인 명제를 복제해 나무에 두 번 두기 | 같은 명제가 두 번 보여 사용자가 두 번 말한 것으로 읽고, 검토 수정이 어느 쪽인지 헷갈린다 |
| 관계 덩어리를 최상위 묶음으로 쓰기 | 사람이 회의를 기억하는 단위가 아니고, 관계 품질이 흔들리면 묶음 모양도 흔들린다 |

## 범위 밖

- 검토 화면(heymoa-web)의 나무 표현: web 이슈가 맡는다. 이 이슈는 나무를 그릴 결과까지 낸다
- 요약이 나무 가지를 따라 쓰게 바꾸는 일: 이 이슈는 효과만 잰다(성공 기준). 바꾸는 일은 측정 뒤 별도로 한다
- 실시간 판정의 물음을 "이 명제의 부모는?" 하나로 바꾸는 일: 실시간 관계의 운영 결과를 보고 정한다
- 관계 의미 정의·반례 레지스트리, GraphRAG 탐색 의미, 담당·기한 판정, 결정·실행 관찰: 옛 spec 의 범위였으나 이 이슈에서 뺀다. 담당 매핑과 평가는 APP-781 이 맡고, 나머지는 필요해질 때 이슈를 연다
- 프로젝트 관계(이전 회의 대비)의 판정 방식: 그대로 둔다. 곁가지로 표시만 한다
- 저장된 옛 이름 결과와 승인 기억의 backfill(소급 재기록)·재분류
- server 계약 변경

## 실패와 되돌리기

- **감지:** 다듬기 지표를 남긴다. 이어받은 수, 끊은 수, 바꾼 수, 새로 채운 부모 수, 덩어리 수·크기, 호출 실패, 원장 읽기 실패다. 로그 한 줄과 OTel(`heymoa.meeting_analysis.relation_refinement`, `…cluster_size`)로 나간다(APP-601 plan). 판정이 실패한 덩어리는 초안 그대로 나가므로 RELATIONS 영역 실패로 번지지 않는다. 원장 읽기 실패는 초안 없는 다듬기로 이어지고 지표에 남는다.
- **되돌리기:** 결과 어휘가 바뀌므로 배포 뒤 문제가 있으면 직전 이미지로 되돌린다.
  - 저장된 결과는 server 가 보관한다. 옛 이름 결과와 새 이름 결과가 같은 화면에 섞일 수 있다.
  - 되돌려도 이미 저장된 새 이름 결과는 그대로 남는다. 이것이 되돌릴 수 없는 지점이다.
  - server 는 종류 이름을 해석하지 않아 동작은 깨지지 않는다(heymoa-server `origin/dev @ d62b4503` 기준, APP-601 plan 「server 영향」).
- **비용:** 다듬기 호출 수는 덩어리 수에 비례한다. 실시간이 부모를 이미 정한 명제를 다시 묻지 않아야 한 번 호출보다 비싸지 않다. 초안 없는 품질 확인에서 회의당 호출은 6~36번, 시간은 29~139초였다. 옛 경로는 2번, 11~112초였다(APP-601 plan 「품질 확인 결과」, 10-02).
- **실시간 관계의 운영 상태:** 처음 spec 은 "실시간 관계는 운영에서 꺼져 있고 이 이슈 배포 뒤 켠다"고 했다. **사실이 바뀌었다.** `LIVE_RELATIONS_ENABLED` 기본값은 켬이다(`infrastructure/config/settings.py`, `.env.example`). APP-824 본문에 따르면 #222(APP-774)로 기본 켬이 됐고 10-02 01:00 KST 배포(`9d792bfd`)에서 처음 켜졌다. 10-06 14:16 KST 기준 최근 48시간 운영 지표에 판정한 도착이 459건 있어 그때는 운영에서 돌고 있었다([APP-824 spec](../APP-824/spec.md)). 원장이 비어 있는 회의에서 다듬기는 초안 없이 돌아 부모를 얻는 명제가 적다.

## 열린 질문

- [x] 명제 300개 이상 회의에서 옛 한 번 호출이 관계를 얼마나 놓치는가 — 명제 356개 회의에서 옛 경로는 관계 0개, 새 경로는 41개(호출 36번, 139초)였다. 원문 대조 기록은 `~/heymoa-experiments/meeting-modules/validate/app-601-815/`(APP-601 plan)
- [x] 다듬기 출력을 요약 입력의 관계 칸에 실으면 요약 손실이 주는가 — 가르지 못했다. AMI 여섯 회의에서 실음 0.674 대 안 실음 0.701(1승 4패 1무, p=0.375)이다. 그래서 `MEETING_SUMMARY_RELATIONS_ENABLED` 는 기본 꺼짐으로 남았다(APP-601 plan, `settings.py`)
- [ ] heymoa-web 이 관계 종류 이름을 해석하는가. 해석한다면 옛 이름·새 이름 혼재가 화면에 미치는 영향을 web 쪽에서 확인한다. 미확인
- [ ] 실시간 원장이 쌓인 회의에서 다듬기가 초안을 얼마나 유지·끊기·수정하는가. 품질 확인은 초안 없이만 돌았다. 미확인
- [ ] 안건 경계를 다듬기에 넣어 "안건을 넘는 연결은 곁가지" 규칙을 세울지. 미확인

## 성공 기준

체크는 heymoa-ai APP-601 plan·review 에서 확인한 것만 했다.

- [x] 회의 뒤 RELATIONS 결과의 관계 종류가 `relations.yml` 어휘만 쓰고, 끝점 규칙이 한 벌이다(코드 검사)
- [x] 같은 명제 쌍에 관계가 둘 이상 나오지 않고, 명제마다 부모 관계가 하나 이하다(코드 검사. 품질 확인에서 중복 0·부모 둘 이상 0)
- [ ] 원장 초안이 있는 회의에서 결과가 초안 관계를 유지·끊기·수정한 기록을 남긴다 — 초안이 있는 실측은 미확인. 원장이 비거나 읽기에 실패해도 다듬기가 서는 것은 테스트가 있다(`tests/unit/infrastructure/agent/meeting_analysis/test_relation_refinement_graph.py`)
- [x] 판정이 실패한 덩어리는 초안 그대로 나가고 실패가 보고에 남는다(같은 테스트 파일, 리뷰 1회차 확인)
- [x] 같은 회의 묶음(명제 300개 이상 회의 포함)을 옛 경로와 새 경로로 돌린 비교가 남는다. AMI 셋(ES2011c·ES2002c·TS3006d)과 우리 회의 셋, 기록 `~/heymoa-experiments/meeting-modules/validate/app-601-815/`
- [ ] 같은 회의를 다듬기 결과로 나무로 펼쳤을 때 처음 화면에 보이는 수와 접힌 수가 기록된다 — plan 에 측정 계획은 있으나 결과 수치는 미확인
- [x] 다듬기 결과를 요약 입력의 관계 칸에 실은 것과 싣지 않은 것의 요약 손실 비교가 남는다(위 열린 질문)
- [ ] 검사 넷과 짝 검사가 통과한다 — 짝 검사 1회차는 1건 실패했고 `f4798abd` 로 고쳤다. 재실행 결과는 review 에 적혀 있지 않아 미확인이다. PR #229 는 dev 에 병합됐다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->

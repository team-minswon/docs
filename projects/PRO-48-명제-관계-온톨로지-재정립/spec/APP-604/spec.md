# 프로젝트 기억 검색·충돌 판정·설명 투영 설계

갱신: 2026-10-03

> **현재 상태** — 기준 heymoa-ai `origin/dev @ 7e88aa35` (2026-10-03)
>
> - **설계 본체는 아직 구현 안 됨.** 프로젝트 관계 registry(관계 정의를 한 곳에 모은 표), `ProjectStateProjection`(승인 기억으로 다시 계산한 현재 상태), community·Leiden, intent별 retriever, 근거 경로 요약 claim 모두 코드에 없다. APP-604는 Linear에서 Backlog다.
> - **주변 수리는 dev에 들어갔다.** Graph Retriever frontier 20개 분할([APP-817](https://linear.app/minswon/issue/APP-817))과 개념 요약의 틀린 인용만 버리기([APP-820](https://linear.app/minswon/issue/APP-820))는 설계와 다른 길로, 현재 구조 안에서 실패만 막았다.
> - **하위·관련 이슈는 아직 안 들어갔다.** 할 일 정리([APP-827](https://linear.app/minswon/issue/APP-827), APP-604 하위)와 개념 요약 재요청 묶기([APP-835](https://linear.app/minswon/issue/APP-835), heymoa-server)는 Backlog다.
> - 관련: APP-461 · APP-565 · APP-672 · APP-817 · APP-820 · APP-827 · APP-835 · APP-595 · APP-605 · APP-606 · APP-607 · APP-773

- 이슈: [APP-604](https://linear.app/minswon/issue/APP-604) — 하위 [APP-827](https://linear.app/minswon/issue/APP-827)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI 문답·검색 구조 재정립](../../prd.md)
- 영향받는 서비스: `heymoa-ai`. `heymoa-server`의 저장·승인·revision과 public REST는 APP-606, `heymoa-web`의 표시는 APP-607이 맡는다.
- 계약 변경: AI 내부 프로젝트 관계·상태 투영·community·요약 결과가 달라질 수 있다. `contracts/specs/openapi3-ai.yml`은 구현에서 형상이 확인된 뒤 미러를 갱신하고, server와 web이 소비할 공개 계약은 APP-606에서 얼린다.
- 근거 계약·결정: [계약 owner·source와 확정 순서](../../../../contracts/README.md), [프로젝트 기억은 근거와 변화의 관계망이다](../../../../product/ledger/decisions.md#지식그래프-정본), [현재 프로젝트 상태](../../../../product/definition/domains/프로젝트-기억/현재-프로젝트-상태.md), [변경 이력](../../../../product/definition/domains/프로젝트-기억/변경-이력.md)
- 읽은 문서: docs `origin/main @ a517091` · PRO-48 checkpoint `origin/docs/pro-48/proposition-relation-ontology @ aafab95` · APP-601 checkpoint `origin/docs/app-601/meeting-relation-ontology @ 92a5bce` · heymoa-ai `feat/app-595/merge-pro-34-and-evaluation @ de6c6a27` (작성 시점) · heymoa-ai `origin/dev @ 7e88aa35` (2026-10-03 대조)

## 지금 구현 (origin/dev @ 7e88aa35)

설계를 읽기 전에 지금 코드가 어떻게 도는지 먼저 적는다. 프로젝트 기억을 쓰는 경로는 둘이고, 서로 다른 lane(분석 흐름)에 있다.

| 경로 | 어디서 도나 | 무엇을 하나 | 근거 코드 |
|---|---|---|---|
| 프로젝트 대비 (회의↔승인 기억 관계) | 회의 뒤 분석의 `project_targets` → `project_relations` 단계 | 이번 회의 명제와 승인 항목 사이 관계·할 일 변경 제안 | `application/services/meeting_relations_generation.py`, `application/services/project_candidates.py`, prompt `meeting/project-relations` |
| 개념 요약 | 프로젝트 분석 (`ProjectPurpose.CONCEPT_SUMMARY` 하나뿐) | 현재 승인 항목 전체를 한 호출로 요약 | `infrastructure/agent/analysis/project.py`, prompt `project/concept-summary` |

```mermaid
flowchart TD
    subgraph POST["회의 뒤 분석"]
        M["이번 회의 현재 명제"] --> IDX["색인 따라잡기<br/>catch_up"]
        IDX --> AX["두 축 측정<br/>3-gram 표면 · 임베딩 의미"]
        AX --> RRF["문턱 통과 뒤 순위 합치기<br/>명제마다 상위 5"]
        RRF --> GR["GraphRetriever<br/>저장 관계 깊이 1 확장"]
        GR --> CHK{"모으는 동안<br/>승인 버전 그대로?"}
        CHK -->|"아니오, 최대 2회"| IDX
        CHK -->|"예"| LLM1["project_relations 호출<br/>meeting/project-relations"]
        LLM1 --> SCR["선별<br/>screen_project_relations"]
        SCR --> OUT1["관계·할 일 변경 제안"]
    end
    subgraph PROJ["프로젝트 분석"]
        SNAP["server가 보낸 승인 snapshot"] --> CUR["current 표시된 항목·관계·근거만"]
        CUR --> LLM2["concept-summary 호출 한 번"]
        LLM2 --> CITE["인용 하나씩 복원<br/>틀린 인용만 버림"]
        CITE --> OUT2["ProjectSummary"]
    end
```

핵심 사실은 다음과 같다.

- **관계 종류는 옛 일곱 개 그대로다.** `ProjectRelationKind`는 `REPLACES`·`COEXISTS`·`CONFLICTS_WITH`·`REFINES`·`COMPLETES`·`CANCELS`·`MENTIONS`이고, `REPLACES`·`REFINES`가 `ends_target=True`, 완료·취소가 할 일 상태를 직접 가진다 (`domain/value_objects/project_relation.py`).
- **후보 상한은 잰 적 없는 초기값이다.** `max_candidates: 5`, `trigram_threshold: 0.1`, `semantic_threshold: 0.3`, `expansion_depth: 1`, `max_recollections: 2` (`infrastructure/policies/meeting-analysis.yml` `project_candidates`). 파일 주석도 "잰 적이 없고 충돌 골든 셋으로 조입니다"라고 적는다.
- **프로젝트 대비는 선택 단계다.** 후보 모으기나 호출이 실패하면 그 영역만 비우고 회의 분석은 계속한다 (`meeting_relations_generation.py` `_generate_project_relations`).
- **프로젝트 간 연결(`CROSS_PROJECT_LINKS`) 목적은 코드에서 빠졌다.** `ProjectPurpose`에는 `CONCEPT_SUMMARY`만 남았다 (`application/dto/project_analysis/job.py`, 커밋 `e7c45379`). APP-604 Linear 본문은 아직 이 목적을 범위에 둔다 — 되살릴지는 미확인.
- **개념 요약 입력 상한은 500,000자, 호출 기한은 90초다** (`infrastructure/policies/project-analysis.yml`, APP-672). 같은 파일 주석에 따르면 2026-09-22 운영 실측에서 항목 700개·근거 963개 프로젝트의 렌더 입력이 약 204,500자였고, 옛 상한 200,000자를 넘어 09-18부터 `INPUT_TOO_LARGE`로 실패했다.

## 문제

> 이 절은 작성 시점 진단이다. 2026-10-03 대조에서 아래 진단은 대부분 그대로 참이다. 달라진 점은 각 문단 끝에 적는다.

**개념 요약은 current 표시를 그대로 믿는다.** 프로젝트 분석은 server가 `current`로 표시한 승인 항목과 양 끝이 모두 현재인 관계만 모델에 넣는다 (`application/dto/project_analysis/input.py` `current_items`·`current_relations`, `infrastructure/rendering/project.py`). 그리고 `project/concept-summary` 한 번으로 목적·범위, 핵심 개념, 현재 방향, 미해결 쟁점을 쓴다. 출력 검증은 문장이 현재 승인 항목과 그 원문 근거를 가리키는지 본다. 고정 `approval_version`, 항목 revision, `complete`·`consistent`, 결과 version과 stale 판정은 이미 있다.

이 구조는 근거 없는 문장은 막는다. 그러나 현재 상태가 왜 유효한지는 계산하지 않는다. `ApprovedItem.current`를 입력 사실로 믿고, 과거 항목과 현재 항목을 잇는 대체·정정·완료 관계는 입력에서 빠질 수 있다. 요약 문장은 승인 항목과 원문만 가리킬 수 있어 관계 경로, 상태 효과, 해결된 충돌, community, 읽지 못한 범위를 구조적으로 설명하지 못한다.

**관계 정의가 의미와 상태 변경을 섞는다.** `ProjectRelationKind`는 일곱 label과 함께 끝낼 표시(`ends_target`)·할 일 상태(`task_status`)를 가진다. `REFINES`(보강)가 도착 항목을 끝내고, 완료·취소 관계가 할 일 상태를 직접 정한다. 그래서 "의미 관계를 찾았다"는 판단과 "프로젝트 상태를 바꾸자"는 제안이 분리되지 않는다. 관계의 조건·시점·반례·역방향 읽기·community 역할도 정의 정본에 없다. (2026-10-03: 그대로다.)

**후보 검색이 요청 시점을 지키지 않는다.** `ProjectCandidates`는 이번 회의의 유효 명제마다 승인 항목을 표면·의미 두 축으로 찾고, 저장 관계를 정해진 깊이까지 넓힌다. 도중에 승인 version이 바뀌면 최신 version에서 다시 모은다(최대 2회). 그래서 한 실행이 처음 요청한 시점과 다른 프로젝트 상태를 판정할 수 있다 (`project_candidates.py` `collect_targets` docstring이 이 사실을 명시한다). 후보 검색 실패와 관계 의미 오판은 최종 결과에서 분리되지 않는다. 종료된 과거 항목, 다른 community의 충돌, 여러 회의에 걸친 충돌 해결 경로를 일부러 회수하는 모드도 없다. 확장 단계는 `item.current`인 이웃만 더한다.

**community 계산 코드가 없다.** `GraphRetriever`는 시작 항목에서 고정 승인 version의 frontier(다음에 읽을 항목 묶음)를 제한적으로 읽고 부분 결과와 종료 사유를 남긴다. community membership이나 계산 version은 만들지 않는다. (2026-10-03: 그대로다. APP-817로 frontier 분할만 추가됐다.) Leiden은 연결된 community를 보장하지만 의미상 올바른 주제를 보장하지 않는다. 원 논문 [From Louvain to Leiden](https://doi.org/10.1038/s41598-019-41695-z)의 연결성 보장을 이 프로젝트의 주제 정확성으로 볼 수 없다.

**평가가 단계별 손실을 가르지 못한다.** 현재 프로젝트 요약 평가는 필수·금지 항목, 일부 문자열, 출처와 revision의 포함 관계를 판정한다. 검색 recall, 관계별 혼동, 상태 재구성, community 과잉 병합·분할, 요약까지의 단계별 손실, 사용자의 현재 상태 이해는 같은 실행에서 판정하지 않는다. 의미 기대 일부는 LLM 판정자에게 넘어가지만, 사람 gold(정답 라벨)와 판정자 보정이 끝나지 않은 점수만으로 활성화를 정할 수 없다.

**회의 사이 연결의 오판이 확인됐다.** APP-604 Linear 본문의 2026-10-01 스모크(우리 팀 워크스페이스 끝난 회의 15개, 연결 128건을 근거 발화·Linear 상태 변화와 대조)에서 충돌·해결·승계 판정 29건 중 12건이 틀렸다. 세부는 아래 표다. 주입 13건 중 12건을 잡고 무관 오검출은 0건이었지만 합성 문장이라 낙관치다. 새 항목 561건 안의 놓친 연결은 재지 못했다.

| 종류 | 연결 | 쓸모 있음 | 잡음 | 틀림 | 틀린 이유 |
|---|---|---|---|---|---|
| 충돌(대체·취소) | 8 | 4 | 0 | 4 | 멘토 권고를 팀 결정으로 받음 |
| 선후: 해결 | 11 | 7 | 0 | 4 | 방안 제시를 닫힘으로 읽음 |
| 선후: 승계 | 10 | 5 | 1 | 4 | 증상만 같은 다른 사건을 이음 |
| 선후: 보강 | 82 | 55 | 27 | 0 | 잡음은 포괄 할 일에 붙은 것 |
| 연관(재언급) | 17 | 9 | 8 | 0 | 잡음은 발표 대본 반복 |

출처: APP-604 Linear 본문(2026-10-01). 실험 산출은 로컬 `~/heymoa-experiments/meeting-modules/validate/linking-smoke/expanded.md`이고 커밋되지 않았다.

**소유 경계.** APP-600은 명제 종류·생성·원장 전이를, APP-601은 회의 안 의미 관계·topic affinity(주제 친화도)·담당·기한·관찰을, APP-603은 회의 한 번의 사용자용 요약을 소유한다. APP-604가 이 정의를 다시 만들면 정본이 둘이 된다. 이 이슈의 빈 곳은 앞선 결과를 승인된 프로젝트 기억으로 해석할 관계, 검색 intent(목적), 충돌 수명주기, 현재 상태 계산, 전역 community와 프로젝트 설명이다.

## 설계

> 아래 설계는 2026-10-03 기준 **아직 구현 안 됨**이다. 절마다 지금 코드와의 차이를 표시한다.

### 목표와 의미 경계

APP-604는 특정 승인 snapshot(한 시점의 승인 기억)에서 다음 질문에 답하는 `ProjectStateProjection`을 먼저 만든다. 그 결과를 `ProjectSummary`로 표현한다.

- 프로젝트에서 지금 유효한 결정·실행·질문·위험은 무엇인가.
- 어느 항목이 어떤 조건·시점·범위에서 공존하거나 충돌하는가.
- 현재 상태는 어떤 보강·정정·대체·완료·취소 승인을 거쳐 만들어졌는가.
- 해결되지 않은 충돌과 판단할 수 없는 부분은 무엇인가.
- 어떤 주제 community를 함께 읽어야 전체 프로젝트를 이해할 수 있는가.
- 각 설명을 어느 승인 명제·관계·원문으로 역산할 수 있는가.
- 원문에서 명제, 관계, 상태, community, 요약까지 어느 단계에서 정보가 빠졌는가.

`ProjectStateProjection`은 승인 정본을 대체하지 않는 내부 파생 결과다. 같은 승인 snapshot과 정의·정책 version에서 다시 계산할 수 있어야 한다. LLM은 관계·community 설명·요약 후보를 만들 수 있지만 승인 사실과 상태 효과를 직접 적용하지 않는다.

```mermaid
flowchart TD
    SNAP["고정 approval snapshot"] --> RET["project retriever"]
    RET --> JUDGE["관계·충돌 후보 판정"]
    JUDGE --> CHECK["참조·방향·시점·근거 검사"]
    CHECK --> REDUCE["승인 상태 효과 reducer"]
    REDUCE --> STATE["ProjectStateProjection"]
    STATE --> GRAPH["community용 graph 투영"]
    GRAPH --> LEIDEN["Leiden 비교 후보"]
    LEIDEN --> COMMUNITY["CommunityProjection"]
    STATE --> CLAIM["프로젝트 설명 claim"]
    COMMUNITY --> CLAIM
    CLAIM --> VERIFY["근거·손실·사용자 이해 판정"]
    VERIFY --> RESULT["APP-606이 소비할 AI 내부 결과"]
```

이 흐름은 도구를 자유롭게 반복하는 Agent loop가 아니다. 순서와 실패 경계가 고정된 workflow다. project retriever만 정책 상한 안에서 여러 검색·graph 읽기를 조합한다. 각 단계는 입력과 결과를 보관해 검색 누락, 의미 오판, 상태 계산 오류, community 오류와 요약 손실을 분리한다.

지금 코드와 차이: 위 단계 중 retriever(부분)와 참조·방향 검사(`screen_project_relations`)만 있다. 관계 판정은 회의 뒤 분석에, 요약은 프로젝트 분석에 따로 있고 둘을 잇는 reducer·projection은 없다.

### 프로젝트 관계 registry

> 아직 구현 안 됨. 지금은 `ProjectRelationDefinition`(label·version·`ends_target`·`task_status`)과 `accepts()` 방향 규칙만 있다 (`domain/value_objects/project_relation.py`).

APP-600이 처음 구현하는 정의 compiler의 형식을 재사용한다. 프로젝트 기억 관계군은 APP-604가 소유한다. APP-601의 회의 관계를 이름만 바꿔 복사하지 않는다. 회의 관계는 한 회의 안의 의미 연결이다. 프로젝트 관계는 새 승인 기억이 기존 기억의 유효성·조건·이력을 어떻게 설명하는지 판정한다.

관계 정의는 자연어 label이 아니라 다음 판단을 한 곳에서 제공한다.

- 비즈니스 정의와 포함·제외 조건
- 허용 source·target 역할
- 저장 방향, 대칭 여부와 역방향 읽기
- 관계를 따라 검색할 수 있는 방향과 질의 intent
- 조건·범위·유효 시점의 필수 여부
- 상태 효과 제안 가능 여부와 필요한 승인
- community 결집 edge, bridge(주제 사이 다리) 또는 overlay(겹쳐 보이기만 하는 층) 중 역할
- 양성·음성·끝점 교환·조건 교환 대조쌍
- 정의 version과 옛 결과를 읽는 규칙

관계군은 다음 의미를 구분한다. 최종 코드 식별자는 registry와 판정 셋을 함께 검토한 뒤 정한다. 아래 뜻을 둘 이상의 이름으로 중복 구현하지 않는다. 오른쪽 열은 지금 코드의 가장 가까운 종류다.

| 의미 | 판정 | 상태 효과 | 지금 코드 (`ProjectRelationKind`) |
|---|---|---|---|
| 동일 | 같은 사실·선택을 중복 표현한다 | 중복 병합 후보일 뿐 자동 삭제하지 않는다 | `MENTIONS`(재언급, 같은 종류끼리) |
| 공존 | 대상·조건·범위·시점이 달라 함께 유효하다 | 없음 | `COEXISTS` (결정→결정) |
| 보강 | 기존 내용을 유지하며 조건·근거·세부를 더한다 | 없음. 기존 항목을 종료하지 않는다 | `REFINES` — **어긋남: 지금은 `ends_target=True`라 결정 도착 항목을 끝내자고 제안한다** |
| 정정 | 기존 사실이나 표현이 잘못됐음을 명시적으로 바로잡는다 | 사람에게 기존 항목 정정·종료를 별도로 제안한다 | 없음 |
| 충돌 | 같은 조건과 시점에서 동시에 참일 수 없다 | 없음. 해결 대상을 표시할 뿐 승자를 고르지 않는다 | `CONFLICTS_WITH` (결정→결정) |
| 대체 | 새 선택이 기존 선택을 더 이상 적용하지 않겠다는 의사를 가진다 | 사람에게 범위가 일치하는 기존 항목 종료를 별도로 제안한다 | `REPLACES` (`ends_target=True`, 결정→결정) |
| 완료 | 근거 사건이 기존 실행 항목의 완료 조건을 충족한다 | 사람에게 완료를 별도로 제안한다 | `COMPLETES` (`task_status=COMPLETED`를 관계가 직접 가짐) |
| 취소 | 기존 실행을 하지 않기로 명시적으로 결정한다 | 사람에게 취소를 별도로 제안한다 | `CANCELS` (`task_status=CANCELLED`를 관계가 직접 가짐) |
| 의존 | 다른 결정·실행·조건이 먼저 충족돼야 한다 | 없음 | 없음 |

단순 재언급과 의미 유사성은 의미 관계로 저장하지 않는다. 검색 trace나 topic affinity가 맡는다. 한 명제 쌍에 primary 변화 관계는 하나만 고른다. 의존·topic affinity는 별도 층으로 공존할 수 있다. `UNCERTAIN`과 관계 없음은 정상 결과다.

지금 코드와 차이: `MENTIONS`가 관계로 저장된다. 스모크에서 재언급 17건 중 8건이 잡음이었다(APP-604 Linear, 2026-10-01).

### Retriever의 intent와 단위

> 아직 구현 안 됨. 지금은 "변화 판정" 하나에 해당하는 `ProjectCandidates`만 있다.

APP-605는 lexical(표면어)·dense(임베딩)·fusion(순위 합치기)·graph traversal의 공통 구현과 예산·권한·중복 방지를 소유한다. APP-604는 프로젝트 분석이 요청할 intent, 검색 단위, 후보 provenance(어디서 왔는지 기록)와 판정 기준을 정의한다.

Retriever는 목적을 섞지 않고 다음 모드로 동작한다.

| intent | 시작점 | 반드시 찾을 범위 | 결과 사용처 | 지금 |
|---|---|---|---|---|
| 변화 판정 | 새 회의 명제 | 같은 대상·조건·시점의 현재 항목과 직접 선행 과거 항목 | 보강·정정·대체·완료·취소 판정 | 부분 구현 — 현재 항목만, 과거 항목 없음 (`ProjectCandidates`) |
| 충돌 판정 | 새 명제 또는 미해결 충돌 항목 | 동시에 유효할 가능성이 있는 항목, 다른 community의 같은 대상 | 충돌·공존·미확정 판정 | 변화 판정과 같은 후보를 씀 |
| 상태 재구성 | 현재 항목과 상태 효과 | 현재 상태까지 이어지는 승인 관계와 종료된 선행 항목 | `ProjectStateProjection` | 없음 |
| 전역 설명 | 프로젝트와 approval version | 활성 community, 미해결 충돌·질문, 진행 중 실행, 중요한 변경 | project summary coverage | 없음 — 현재 항목 전부를 입력에 넣음 |
| 교차 프로젝트 제안 | 승인된 현재 항목 | 사용자가 읽을 권한이 있는 workspace 안의 다른 프로젝트 | 근거가 있는 연결 제안 | 없음 — 목적 자체가 코드에서 빠짐(`e7c45379`) |

검색 대상은 승인 항목만이 아니다. 목적에 따라 승인 관계, relation path(관계 경로), 현재 항목을 설명하는 종료 항목, 명시 topic membership, community report를 읽는다. community report와 임베딩·색인 행은 후보를 찾는 파생 자료다. 판정 근거는 원 승인 항목·관계·원문으로 다시 수화(원본을 다시 읽어 채움)한다.

후보 수집 순서는 고정한다. 채널별 구현은 APP-605가 제공한다.

1. 요청의 workspace·project·권한·approval version·definition version을 hard filter로 고정한다.
2. 명제의 본문, 종류, 핵심 대상, 조건, 시점과 명시 topic을 query 표현으로 만든다.
3. lexical과 semantic 채널을 독립 실행하고 각 채널 순위와 탈락 사유를 보존한다.
4. 명시 topic·entity·community를 진입점으로 추가하되 community 밖 후보를 막지 않는다.
5. 중복 제거한 후보에서 관계 registry가 intent별로 허용한 정·역방향 edge만 확장한다.
6. 현재 관계 판정에는 현재 항목을 우선하고, 변화 설명에는 직접 선행한 종료 항목을 포함한다.
7. 모델 판정 전에 후보 항목·관계·원문을 같은 approval version에서 다시 읽는다.
8. 검색 상한에 닿으면 읽지 못한 frontier와 채널을 결과에 남긴다.

지금 코드의 수집 순서는 다음과 같다 (`project_candidates.py`).

| 단계 | 지금 | 설계와 차이 |
|---|---|---|
| 1 | 색인을 서버 승인 version까지 따라잡는다 (`catch_up`) | definition version 고정 없음 |
| 2 | 명제 본문만 query로 쓴다 (`measure_axes`) | 종류·대상·조건·시점·topic 미사용 |
| 3 | 3-gram 표면 축과 임베딩 의미 축 중 하나라도 문턱을 넘으면 순위에 올리고, 두 축 순위를 합쳐 상위 5를 고른다 (`_eligible_of`, `_candidates_of`, `rank_fusion`) | 채널별 탈락 사유는 남기지 않음 |
| 4 | 없음 | topic·community 진입점 없음 |
| 5 | `GraphRetriever`로 양방향 깊이 1까지 넓히고 current 이웃만 더한다 | registry 기반 edge 선택 없음 |
| 6 | 종료 항목을 넣지 않는다 | 변화 설명용 과거 항목 없음 |
| 7 | 다 읽은 뒤 색인 version이 그대로인지 보고, 바뀌었으면 서버 현재 version으로 다시 모은다 | **어긋남: 고정 snapshot이 아니라 최신 version으로 옮겨 간다** |
| 8 | 보고(`TargetCollectionReport`)에 측정·문턱 통과·후보·도착 수만 남긴다 | 읽지 못한 frontier는 `GraphRetriever` 결과에만 있음 |

후보 provenance에는 어느 채널·순위·community·relation path로 선택됐는지, 어느 상한에서 잘렸는지, 실제로 판정 입력에 쓰였는지를 남긴다. 점수·가중치·상한 값은 APP-595 판정 셋에서 기준선과 후보를 같은 예산으로 비교한 뒤 APP-605 코드 정책이 소유한다.

Retriever 평가는 oracle 후보(정답 후보를 다 준 조건)와 실제 후보를 나눈다. oracle은 gold target과 허용 relation path를 모두 준 상태에서 관계 판정기만 잰다. 실제 조건은 검색부터 끝까지 잰다. target recall, 최초 관련 후보 순위, 불필요한 후보, 관계 확장 기여, community 확장 기여, partial 비율, 지연과 비용을 intent별로 보고한다. [BEIR](https://arxiv.org/abs/2104.08663)은 서로 다른 검색 방식의 품질·비용이 과제마다 달랐음을 보였다. 이를 외부 benchmark 점수의 채택 근거로 쓰지 않는다. HeyMoa의 한국어 프로젝트 질의와 승인 그래프에서 lexical·dense·reranking을 독립 비교해야 한다는 근거로만 쓴다.

APP-604 Linear 본문은 후보 검색을 "3-gram 상위 5" 밖으로 넓혔을 때 놓친 연결이 얼마나 되는지 재는 일을 요구한다. 스모크 주입에서 놓친 1건이 이 후보 검색에서 빠졌다. 넓힌 결과는 미확인이다.

#### Graph Retriever frontier 분할 (APP-817, dev 반영)

> 설계와 다르게 들어감. 설계의 "검색 상한에 닿으면 읽지 못한 frontier를 남긴다"를 넘어서, 서버 요청 상한 때문에 실패하던 문제를 조각 읽기로 고쳤다.

결론: `GraphRetriever`는 한 단계 frontier를 **20개 이하 조각으로 나눠** 읽는다. 서버가 거절하면 조각을 반으로 갈라 다시 읽는다.

- 원인: 한 단계 frontier를 통째로 `GET /internal/v1/projects/{id}/knowledge/relations`에 보냈다. 서버는 `itemId`가 설정 상한 `max-frontier: 20`을 넘으면 400으로 거절했다. 그래서 회의 뒤 분석 `stage=project_targets`가 `KnowledgeReadError(INVALID_REQUEST)`로 실패했다(운영 23건, heymoa-ai `docs/issues/APP-817-knowledge-frontier-chunk/plan.md`).
- 고친 것: `MAX_FRONTIER = 20` (`application/dto/knowledge_graph.py`), 정책 `max_frontier: 20` — 넘게 적으면 기동이 막힌다 (`application/policies/knowledge_graph.py`, `infrastructure/policies/knowledge-graph.yml`). 조각 나누기는 `_plan_chunks`, 거절 시 반 갈라 다시 읽기는 `narrow_rejected` (`application/services/knowledge_graph.py`).
- 후속(커밋 `f909af12`): 거절된 조각의 항목이 전부 다시 읽힐 때까지 거절 기록을 유지한다. 앞쪽 반만 성공하고 조회 상한에 닿으면 형식 오류가 `READ_LIMIT` 부분 결과로 가려지던 문제를 막았다.
- 예산 초과 전용 실패 종류는 두지 않았다. 서버가 예산 초과를 다른 형식 오류와 같은 400으로 답하기 때문이다. 항목 하나짜리 조각이 거절되면 예산 탓이 아니므로 실패로 올린다.
- 같은 코어를 채팅 지식 탐색 도구도 쓰므로 함께 고쳐졌다.
- 되돌리는 조건: 서버가 frontier 상한을 없애거나 이어 읽기 커서를 주면 조각 나누기를 걷는다.

```mermaid
flowchart LR
    A["단계 frontier 45개"] --> B["20 · 20 · 5 조각"]
    B --> C["조각마다 읽기"]
    C -->|"400 거절"| D["반으로 갈라 다시 읽기"]
    D -->|"항목 하나도 400"| E["실패로 올림"]
    D -->|"성공"| C
    C -->|"성공"| F["다음 단계 frontier"]
```

현재 Graph Retriever 예산(`knowledge-graph.yml`, "합성 사례로 검증한 초기값이고 운영 최적값이 아닙니다"): `max_depth: 3`, `max_items: 60`, `max_relations: 120`, `max_reads: 12`, `page_limit: 50`, `max_frontier: 20`, `max_evidence_characters: 12000`, `timeout_seconds: 10.0`. 상한에 닿으면 읽은 것까지 부분 결과로 돌려주고 종료 사유에 상한 이름을 남긴다.

### 관계·충돌 판정 prompt

> 아직 구현 안 됨. 단, 전제가 바뀌었다 — 관계 판정은 이미 개념 요약과 분리된 별도 호출이다.

작성 시점 문장은 "`project/concept-summary`에 숨은 관계 해석을 별도 구조화 판정으로 분리한다"였다. 2026-10-03 코드에서 관계 판정은 회의 뒤 분석의 `project_relations` 호출(prompt `meeting/project-relations`, `infrastructure/policies/meeting-analysis.yml`)로 이미 따로 돈다. 남은 일은 그 prompt를 **registry에서 렌더한 정의·반례·끝점·방향**으로 바꾸고, 코드 enum·prompt·선별기가 같은 definition version을 읽게 하는 것이다. 지금 prompt는 일곱 종류를 한 문장씩 자연어로 설명한다.

판정 입력은 한 source와 한 target, 각 항목의 종류·본문·상태, 조건·시점·원문 근거, 두 항목 사이의 저장 관계와 검색 provenance다. 모델은 다음 순서로 답한다.

1. 두 항목이 같은 대상·범위와 겹치는 유효 시점을 가지는지 판정한다.
2. 동시에 참일 수 있는지, 한쪽이 다른 쪽을 유지한 채 보강하는지 판정한다.
3. 기존 내용이 틀렸다는 정정 근거와 기존 선택을 끝낸다는 대체 의사를 구분한다.
4. 완료·취소는 사건 언급이 아니라 상태 효과를 제안할 직접 근거가 있는지 판정한다.
5. 관계, 방향, 조건, 실제 evidence, `PROPOSED`·`UNCERTAIN`·관계 없음을 구조화해 반환한다.

지금 호출은 명제 전부와 후보 전부를 한 번에 넣고 `relations`·`task_changes`를 받는다. 쌍 하나씩 판정하지 않는다. `PROPOSED`·`UNCERTAIN` 판정, `reason`, `citations`, `conditions`는 이미 출력에 있다.

모델이 같은 쌍에 여러 primary 변화 관계를 내면 코드가 임의로 첫 결과를 고르지 않는다. 서로 배타적인 결과는 상충 후보로 묶고 미확정으로 보낸다. 정보 부족, 검색 partial, scope·시점 불명은 관계 없음으로 바꾸지 않는다.

지금 코드와 차이: **어긋남.** 선별기는 같은 출발·도착·종류에서 먼저 온 관계만, 같은 출발·도착의 완료·취소도 먼저 온 것만 받고 뒤의 것은 사유와 함께 버린다 (`application/services/meeting_project_relations.py` `_judge_relation`). 상충 후보 묶기는 아직 구현 안 됨.

APP-604 Linear 본문(2026-10-01 갱신)은 스모크 결과에 따라 종류마다 다음 조정을 요구한다. 모두 아직 구현 안 됨.

| 종류 | 조정 |
|---|---|
| 충돌(대체·취소) | 유지하되 팀 합의인지 멘토·외부 권고인지 확인한 뒤에만 낸다. 뿌리는 실시간 분류(APP-773)다 |
| 해결 | 근거 발화에 닫힘 표현(답·결정·종료)이 있을 때만 낸다. 방안 제시는 보강이나 재언급으로 본다 |
| 승계 | 증상만 같은 다른 사건을 구분한다 |
| 포괄 할 일 보강 | 자료 준비·보고서 작성 같은 포괄 할 일 대상 보강은 후보에서 빼거나 낮은 신뢰로 표시한다. 같은 내용의 중복 명제가 만드는 연결은 하나로 합친다 |
| 틀린 연결 | 그 연결만 버린다 — 이 부분은 이미 선별기가 판정 하나 단위로 버린다(APP-579) |

```mermaid
flowchart LR
    A1["뒤 회의의 결정·할 일·질문·이슈 명제"] --> A2["앞 회의 항목 후보 검색"]
    A2 --> A3["운명 판정<br/>충돌·선후·연관"]
    A3 --> A4{"종류별 조건 확인"}
    A4 -->|"충돌"| A5["팀 결정인지 확인한 뒤에만 냄"]
    A4 -->|"해결"| A6["닫힘 표현이 있을 때만 냄"]
    A4 -->|"포괄 할 일 보강"| A7["빼거나 낮은 신뢰로 표시"]
    A4 -->|"틀린 연결"| A8["그 연결만 버림"]
```

충돌 gold는 source·target과 label만 갖지 않는다. 대상·범위·조건·유효 시점, 동시에 참일 수 있는지, 대체 의사, 상태 효과 가능 여부, 실제 원문과 판단 불가 사유를 가진다. 같은 표면명·다른 프로젝트, 같은 행동·다른 시점, 과거 결정 인용, 질문·가정, 조건부 대체, 보강, 해결된 충돌, 완료·취소 동시 후보를 음성·경계 사례로 둔다.

검색 실패와 의미 판정 실패를 다른 분모로 잰다. 관계별 precision·recall과 confusion matrix, false·missed conflict, 근거 없는 관계, 방향·조건·시점 오류, 위험한 확정, 적절한 미확정, 부당한 상태 효과 제안을 각각 보고한다. 충돌·대체·보강의 오류를 하나의 총점으로 상쇄하지 않는다.

### 할 일 정리 (APP-827, 아직 구현 안 됨)

> APP-604 하위 이슈. Linear Backlog. 이 절은 APP-827 Linear 본문(2026-10-01)을 옮긴 것이고 코드 근거는 없다.

결론: 회의 뒤 한 번의 정리 호출로 할 일을 「누가 · 언제까지 · 무엇을」로 완성하고, 이전 회의의 같은 일과 이어서 검토 화면에 제안으로 낸다.

지금 할 일은 세 군데서 따로 다뤄진다.

| 지금 | 하는 일 | 문제 |
|---|---|---|
| 실시간 분류 | 할 일 명제를 만든다 | 화자를 몰라 「발화자가 ~한다」처럼 주어가 비거나 남는다 |
| 회의 뒤 `assignments` | 담당·기한을 정한다 (prompt `meeting/assignments`) | 이전 회의의 같은 할 일을 모른다 |
| 회의 뒤 `project_relations` | 이전 항목과 대체·완료·취소를 판정한다 | 담당 매핑 결과를 모르고, 명제 전부를 넣어 승인 지식을 넓게 탐색한다 |

그 결과 같은 일이 회의마다 새 할 일로 쌓이고, 담당과 이전 할 일 연결이 어긋날 수 있다.

```mermaid
flowchart LR
    A["이번 회의 할 일<br/>근거 발화 · 화자"] --> C["할 일 정리<br/>호출 한 번"]
    B["이전 회의의 열린 할 일<br/>할 일마다 검색 상위 몇 개"] --> C
    C --> D["할 일마다 제안<br/>담당·기한 · 문장 정정<br/>이전 할 일과의 관계"]
    D --> E["검토 화면<br/>받기 · 고치기 · 무시"]
```

하는 것:

- 담당·기한: 화자 매핑으로 정한다. 지금 `assignments` 호출의 일을 옮긴다.
- 문장 정정 제안: 자리표시 주어를 실제 담당 이름으로, 「다음 주까지」 같은 상대 표현을 날짜로 바꾼 문장을 제안한다.
- 이전 할 일과의 관계: 같은 일이면 갱신, 끝났다는 보고면 완료, 접었다면 취소, 처음이면 새 할 일.
- 후보 검색: 이전 회의의 열린 할 일을 실시간 관계와 같은 검색(표면·의미·최근 순위를 합친 RRF)으로 할 일마다 상위 몇 개만 가져온다. "몇 개"의 값은 미확인.
- 결정·현안의 회의 간 대체·충돌도 같은 방식(덩어리 대표 + 검색 상위)으로 올린다.
- 흐름은 LangGraph 그래프로 짜고 APP-601의 덩어리 다듬기와 병렬로 돈다.

안 하는 것: 명제 원본을 직접 고치지 않는다(모든 변경은 검토 화면 제안). 회의 간 연결 판정 품질의 본격 개선은 APP-604가 맡는다. 프로젝트 개념 요약은 범위가 아니다.

열린 질문: 할 일 문장 자체를 고치는 제안 칸은 계약에 없다. 담당·기한(`MeetingAssignmentBody`)과 이전 할 일 변경(`MeetingTaskChangeBody`)은 있다. 문장 정정을 넣으면 server·web 계약이 바뀌므로 착수 때 사용자가 정한다.

이 설계와의 관계: APP-827은 위 "변화 판정" intent의 할 일 부분을 먼저 구조로 세운다. 관계 registry·상태 효과 분리는 다루지 않는다.

### 상태 reducer와 충돌 수명주기

> 아직 구현 안 됨. 지금 상태 변경은 관계 종류의 `ends_target`·`task_status`로 제안되고, 승인 뒤 상태 계산은 server가 한다.

`ProjectStateProjection`은 LLM 출력이 아니다. 승인된 snapshot의 항목·관계·상태 효과를 결정론적으로 줄여(reduce) 만든다. 아직 승인되지 않은 이번 분석의 관계·변경은 별도 suggestion으로만 붙인다.

충돌은 발견과 해결을 구분한다.

```mermaid
stateDiagram-v2
    [*] --> 후보: 검색·관계 판정
    후보 --> 미확정: 근거·범위·시점 부족
    후보 --> 미해결: 충돌 근거 충분
    미확정 --> 미해결: 추가 근거 승인
    미해결 --> 해결제안: 정정·대체·범위분리 제안
    해결제안 --> 미해결: 제안 제외·revision 변경
    해결제안 --> 해결됨: 해결 관계와 상태 효과 승인
    해결됨 --> 재개방: 새 승인 사실이 같은 조건에서 충돌
    재개방 --> 미해결
```

충돌 관계만으로 항목을 종료하지 않는다. 보강은 양쪽을 유지한다. 정정·대체·완료·취소도 승인된 상태 효과가 있을 때만 current 상태를 바꾼다. 여러 과거 항목을 하나가 대체하거나 하나를 조건별로 나누면 각 범위와 효과를 따로 보존한다. 해결된 충돌의 과거 항목과 relation path는 현재 상태의 설명 근거다. summary 입력에서 빼지 않는다.

Reducer 결과는 다음을 구분한다: 현재 유효 항목, 조건부 항목, 진행·완료·취소 실행, 열린 질문, 미해결·해결 충돌, 중요한 변경 경로, 판단 불가, 사용한 approval·definition version.

server가 준 `current` 표시는 무결성 대조 입력으로 쓴다. 관계와 승인 효과로 재구성한 상태와 다르면 성공 요약을 만들지 않고 계약 불일치로 보고한다. 어느 쪽도 자동 수정하지 않는다.

### Community와 Leiden

> 아직 구현 안 됨. heymoa-ai `origin/dev`에 community·Leiden 코드가 없다.

Community는 프로젝트 정본이 아니다. 특정 graph snapshot의 검색·설명 projection이다. 명시 topic membership을 우선하고, Leiden은 승인 그래프가 커졌을 때 전역 구조를 찾는 비교 후보다. GraphRAG의 [community summary 기반 전역 질의 연구](https://arxiv.org/abs/2404.16130)는 큰 corpus의 global sensemaking(전체 맥락 파악) 가능성을 보였다. 그러나 HeyMoa의 승인·시간·상태 온톨로지나 한국어 프로젝트 기억에서 우월함을 입증하지 않는다.

Leiden 입력 graph는 registry가 `community affinity`로 선언한 승인 edge와 명시 membership으로 만든다. 충돌·대체·완료·취소 같은 상태·대립 edge, 미승인 관계, 표면 유사성만 있는 후보는 결집 edge로 쓰지 않고 overlay 또는 bridge로 보존한다. 방향 edge를 무방향·가중 graph로 투영하는 규칙도 registry가 소유한다. 알고리즘 objective, resolution, seed, 반복과 edge weight 값은 코드 정책에 두고, 잠근 판정 셋을 보기 전에 실험 정의에 고정한다.

비교군은 한 변화씩 더한다: 명시 topic만 사용 → 허용 edge의 connected component → Leiden projection. 사람은 원문과 승인 항목을 보고 topic membership, 분리해야 할 주제, 여러 주제를 잇는 bridge를 먼저 표시한다. 다음을 별도 축으로 본다.

- B-Cubed 계열의 membership precision·recall
- pairwise 과잉 병합·분할, 고립 항목
- 입력 순서·seed·작은 edge 변화에 대한 안정성
- 검색 recall 증가, 불필요한 후보와 비용

modularity·CPM 목적값이나 연결성만으로 채택하지 않는다.

Community는 검색의 hard filter가 아니다. 같은 community를 우선할 수 있지만 전역 충돌·의존과 cross-community bridge 탐색 예산을 남긴다. 한 명제가 여러 주제의 bridge가 될 수 있다. 비중복 Leiden partition은 표시용 primary membership으로만 쓴다. 보조 membership과 명시 topic을 잃지 않는다.

Community 계산은 승인 반영을 막지 않고 비동기로 돈다. 더 새 approval version이 오면 옛 계산 결과를 현재 결과로 저장하지 않는다. 실패하면 직전 projection을 현재인 것처럼 쓰지 않고 기준 version과 stale을 드러낸다. 같은 snapshot에서 baseline projection으로 설명 coverage를 만들 수 있을 때만 제한된 fallback을 허용하고, fallback 사실을 결과와 평가에 남긴다.

### 프로젝트 요약과 설명 가능성

> 아직 구현 안 됨. 지금 개념 요약은 current 항목 전체를 한 호출에 넣는다. 인용 처리만 APP-820으로 바뀌었다.

현재 승인 항목 전체를 바로 LLM에 넣지 않는다. `ProjectStateProjection`, 선택한 `CommunityProjection`, 미해결 충돌·열린 질문, 중요한 변경 경로와 검색 coverage를 먼저 만든다. project summary prompt는 이를 사용자 이해 순서로 표현한다.

요약은 다음을 구분한다: 목적·범위, 주제별 현재 상태, 주요 결정과 조건, 실행 항목, 미해결 충돌, 열린 질문, 최근의 중요한 변경, 다른 프로젝트와의 의존·연결 제안, 정보 부족·stale·partial. 모든 항목을 prose에 넣지 않는다. 현재 판단에 필요한 필수 정보와 상세 근거를 찾을 진입점을 준다.

각 사실 claim은 역할, 확정·미확정 상태, 승인 항목, 승인 관계·상태 효과의 경로, 원문 evidence, approval·definition·community version을 가리킨다. 관계 없이 항목 하나로 설명되는 문장은 빈 relation path가 정상이다. 관계나 변화가 있는 문장은 실제 승인 path 없이는 성공 결과가 될 수 없다. 같은 prose를 재현할 필요는 없다. 같은 snapshot에서 현재 상태와 근거 경로를 다시 구성할 수 있어야 한다.

Cross-project link는 같은 workspace에서 사용자가 양쪽 프로젝트를 읽을 수 있을 때만 만든다. Retriever는 각 프로젝트의 승인 version을 따로 고정한다. 결과는 연결 suggestion과 양쪽 근거·scope·partial 상태를 가진다. community 이름이나 summary 문장만으로 연결하지 않고 원 승인 항목까지 수화한다. APP-604는 연결 의미와 품질을 정의하고, APP-605는 전역 검색을, APP-606은 저장·승인을 맡는다. (2026-10-03: `CROSS_PROJECT_LINKS` 목적은 코드에서 제거됐다 — 커밋 `e7c45379`. 다시 넣을지는 미확인.)

#### 개념 요약 인용 단위 실패 (APP-820, dev 반영)

> 설계와 다르게 들어감. 설계의 "근거를 역산하지 못하면 성공 callback을 만들지 않는다"보다 느슨하다. 틀린 인용만 버리고 나머지 요약은 성공시킨다.

결론: 모델이 인용 하나를 틀리게 적어도 요약 전체가 실패하지 않는다. 그 인용만 버리고, 출처가 하나도 안 남은 문장만 버린다.

- 원인: 운영 로그(2026-09-28~10-01)에 `CONCEPT_SUMMARY`가 `ValueError: 승인항목 revision이 모델 입력과 다릅니다`로 3건 실패했다. 인용 하나가 입력에 없는 revision이면 요약 전체가 `INVALID_OUTPUT`이 됐다 (heymoa-ai `docs/issues/APP-820-project-summary-item-drop/plan.md`).
- 고친 것: 인용 하나를 출처로 되돌리는 `resolve_approved_citation`·`resolve_description_citation`, 인용마다 예외를 격리하는 `to_summary_reading` (`application/services/project_references.py`). 버린 수는 `metrics.count_dropped`와 경고 로그 한 줄로 남긴다 (`infrastructure/agent/analysis/project.py` `_report_dropped`).
- 프로젝트 설명이 비어 있으면 설명 인용 칸이 없는 출력 스키마(`ApprovedOnlySummaryOutput`)를 쓴다 (`project.py` `_schema_for`).
- 하지 않은 것: 게이트웨이 오류 재시도. 모델은 `max_retries=0`이고 재생성은 server가 새 requestId로 한다.

```mermaid
flowchart LR
    A["모델 출력 문장"] --> B{"인용 하나씩 되돌리기"}
    B -->|"입력과 맞음"| C["출처로 남김"]
    B -->|"번호·revision·근거가 입력에 없음"| D["그 인용만 버리고 사유를 셈"]
    C --> E{"문장에 출처가 남았나"}
    D --> E
    E -->|"예"| F["문장 유지"]
    E -->|"아니오"| G["문장 버림"]
    F --> H{"남은 문장이 있나"}
    G --> H
    H -->|"없고 버린 인용이 있음"| I["첫 사유로 실패"]
    H -->|"있음"| J["성공 + 버린 수를 지표·로그로"]
```

#### 개념 요약 재요청 묶기 (APP-835, 아직 구현 안 됨)

> heymoa-server 이슈. Linear Backlog. 이 절은 APP-835 Linear 본문(2026-10-02)을 옮겼다.

결론: 승인 지식이 한 건 바뀔 때마다 즉시 요약을 다시 만들지 말고, 잠깐 기다렸다가 마지막 version으로 한 번만 요청한다.

지금은 할 일 하나를 완료로 바꾸는 것처럼 승인 지식이 한 건만 바뀌어도 server가 커밋 직후 개념 요약을 다시 요청한다. 요청 본문에는 그 version의 승인 지식 전부가 실린다. heymoa-ai는 이전 요약 없이 받은 전부를 한 호출로 요약한다 (`application/services/project_generation.py` `ProjectGeneration`). 전부 다시 만드는 것 자체는 틀리지 않았다. 낭비는 바뀔 때마다 **즉시** 요청하는 데 있다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant S as heymoa-server
    participant A as heymoa-ai
    U->>S: 할 일 완료
    S->>S: 승인 버전 +1
    S->>A: 개념 요약 요청 (승인 지식 전부)
    U->>S: 다른 할 일 완료
    S->>S: 승인 버전 +1
    S->>A: 개념 요약 요청 (전부 다시)
    Note over S,A: 변경 한 건마다 요약 한 번
```

| server 자리 | 하는 일 |
|---|---|
| `RequestProjectSummaryOnKnowledgeChanged` | 커밋 직후 요청을 시도한다. 기다리는 시간이 없다 |
| `RequestProjectSummaryHandler` | 같은 version으로 이미 요청했을 때만 건너뛴다 |
| `CaptureProjectSummaryRequestHandler` | 그 version의 승인 지식 전부를 본문에 싣는다 |

짧은 사이에 요청이 몰리면, 처리되지 않은 옛 요청은 본문을 가져갈 때 "더 새 요청 있음"으로 버려진다. 이미 처리를 시작한 요청은 끝까지 돈다.

- 하는 것: 변경 뒤 잠깐(예: 수십 초) 더 들어오는 변경을 기다렸다가 마지막 version으로 한 번만 요청한다. 대기 값은 설정으로 둔다. 생성 중에 들어온 변경이 버려지지 않는 지금 규칙은 유지한다.
- 안 하는 것: 바뀐 항목만 넣어 이전 요약을 고치는 증분 방식. 계약이 바뀌므로, 묶어 보내기를 잰 뒤에도 비용이 문제일 때 따로 정한다.
- 완료 기준: 할 일 다섯 개를 연달아 완료해도 요약 요청이 한 번만 나간다. 마지막 변경 뒤 대기 시간 + 생성 시간 안에 요약이 최신 version을 가리킨다.

이 설계와의 관계: 설계의 "새 approval version이 오면 옛 결과를 현재로 저장하지 않는다"와 같은 방향이다. 묶기 자체는 APP-606·server 몫이고 APP-604 AI 결과 모양은 바꾸지 않는다.

### 평가와 채택

> 아직 구현 안 됨. 지금 프로젝트 대비 평가는 `tests/evaluation/meeting_analysis/test_project_relations.py`와 `cases/project_relations.json`의 합성 사례다. 경계별 손실 판정은 없다.

APP-595의 실행기·manifest·결과 보관과 APP-605의 공통 criterion·집계·판정자 교정을 쓴다. APP-604는 project lane의 gold, 오류 주입, 축별 지표와 채택 판단을 소유한다. 실제 회의와 프로젝트가 train·조정·holdout 사이에 섞이지 않도록 원본 project group으로 나눈다. holdout은 최종 후보까지 잠근다. 기존 합성 fixture는 계약·불변식·실패 주입에 쓰고, 제품 의미 채택의 주된 근거로 삼지 않는다.

APP-604 Linear 본문(2026-10-01)에 따르면 운영 DB 복원에는 회의 사이 연결의 정답이 없었다(검토 결정 END·KEEP·APPLIED 0건, 회의를 넘는 지식 관계 0건, 다음 회의가 할 일을 갱신한 이력 0건). 그래서 회의 사이 연결은 정답 라벨 대신 **비즈니스 적합성**으로 판정한다(사용자 결정). 연결마다 꼭 봐야 함·쓸모 있는 맥락·잡음·틀림 등급을 매기고, 모델 계열 둘이 두 회의 원문을 근거로 판정하며, 놓침은 주입으로 잰다. 우리 팀 회의는 Linear 상태 변화와 대조하고, W3C TAG 확정 연결은 보조 대조로만 쓴다(스모크에서 10쌍 중 8쌍 일치, 놓친 2쌍은 단서가 URL뿐).

평가 흐름은 다음 손실을 분리한다.

| 경계 | 판정 |
|---|---|
| 원문 → 명제 | 필요한 조건·부정·결정·질문이 APP-600 결과에 존재하는가 |
| 명제 → 검색 후보 | gold target과 허용 relation path를 찾았는가 |
| 후보 → 관계 | 관계·방향·조건·시점·근거를 맞게 판정했는가 |
| 관계 → 상태 | 승인 효과만 적용하고 현재·과거·미해결을 맞게 구성했는가 |
| 상태 → community | 주제를 과잉 병합·분할하거나 bridge를 잃지 않았는가 |
| community → summary | 현재 결정·실행·충돌·질문과 중요한 변경을 보존했는가 |
| summary → 사용자 | 비참여자가 현재 상태·변경 이유·미해결 문제를 맞게 답하는가 |

비교군은 한 단계씩 더한다: 현재 구현 → project intent별 hybrid retrieval → typed relation prompt → 상태 reducer → community baseline → Leiden → 근거 경로 summary. 모두 같은 원본·snapshot·모델 설정·예산으로 실행한다. 각 단계가 더한 품질·지연·비용과 손실 이동을 따로 보고한다.

코드가 판정할 수 있는 scope·권한·reference·revision·definition version·허용 끝점·방향·근거·상태 효과·부분 결과는 결정론적 gate가 먼저 검사한다. LLM 판정자는 관계 의미, 근거 충분성, community 설명과 사용자 이해처럼 코드가 알 수 없는 항목만 맡는다. 사람 판정과 교정되지 않은 판정자 점수는 활성화 근거로 쓰지 않는다.

활성화 관문은 retriever, 관계·충돌, reducer, community, summary를 독립적으로 둔다. Leiden이 실패해도 관계 판정 개선을 막지 않는다. summary 문장이 좋아도 unsafe 상태 효과나 missed conflict를 상쇄하지 않는다. 허용 임계는 표본과 기준선을 확인한 뒤, 결과를 보기 전에 정책 코드에서 정한다.

### 호환성과 배포 순서

> 아직 구현 안 됨. 아래 shadow·독립 gate 스위치는 코드에 없다.

APP-595가 병합된 code revision에서 기준선을 먼저 고정한다. APP-600·601의 정의 compiler와 회의 결과를 소비할 수 있게 한 뒤, APP-604의 새 관계 정의와 workflow를 비활성 정책으로 배포한다. project retriever의 공통 채널·graph 구현이 필요하면 APP-605가 제공한 port 뒤에서 쓰고, 그 구현을 APP-604에 복제하지 않는다.

새 결과는 shadow(결과를 만들되 반영하지 않는 모드)로 생성하고 승인 상태를 바꾸지 않는다. 관계·충돌과 state projection의 코드 gate, 사람 gold와 판정자 보정, 누적 replay를 통과한 기능만 독립 활성화한다. APP-604의 AI 내부 결과가 확정된 뒤 APP-606이 server 저장·승인·stale·재생성과 public REST를 정하고, APP-607이 그 public 계약을 소비한다.

옛 관계는 생성 당시 definition version과 label·근거로 계속 읽는다. 지금 관계 출력은 `definition_version`을 싣는다 (`infrastructure/rendering/project.py`, 기본값 `ProjectRelationDefinition.version = 1`). 새 정의로 backfill하거나 current 상태를 일괄 재계산해 덮어쓰지 않는다. 새 reader가 알 수 없는 옛 정의는 현재 정의로 대신 해석하지 않고 설명 불가로 표시한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 현재 `project/concept-summary` prompt만 길게 보강 | 검색·관계·상태·community·요약 오류가 한 호출에 남아 원인과 손실을 분리할 수 없다. |
| project 분석을 자유 도구 호출 Agent로 구현 | 같은 snapshot에서 재현해야 할 판정 순서와 실패 경계가 모델 행동에 따라 달라지고, 상태 변경 후보의 감사를 어렵게 한다. |
| APP-601의 회의 관계를 프로젝트 기억에도 그대로 사용 | 회의 안 의미 연결과 승인 기억의 시간·상태 효과가 다르며 한 registry의 변경이 두 lane을 동시에 바꾼다. |
| 관계 종류가 도착 항목 종료·할 일 상태를 직접 결정 | 관계 오판 하나가 승인 상태 변경으로 전파된다. 충돌 발견과 해결, 대체 의사와 실제 효과를 분리할 수 없다. (2026-10-03: 지금 코드가 이 방식이다.) |
| 최신 항목만 검색·요약 | 현재 항목의 근거가 된 대체·정정·충돌 해결 경로를 잃어 현재 상태를 설명할 수 없다. (2026-10-03: 지금 코드가 이 방식이다.) |
| 모든 과거 항목을 한 모델 입력에 넣기 | 프로젝트가 커지면 입력 상한에서 실패하고, 관련 없는 과거가 관계 판정과 요약을 오염시킨다. (현재 항목만 넣는 지금도 2026-09-18~22에 상한을 넘었다 — APP-672.) |
| dense 검색 하나로 후보 선택 | 한국어 표면어·고유명과 의미 변형의 실패를 한 채널이 모두 감당하고 검색 실패 원인을 분리하지 못한다. |
| community 안에서만 충돌 검색 | 다른 community를 가로지르는 일정·권한·의존 충돌을 구조적으로 놓친다. |
| conflict edge도 Leiden 결집 가중치로 사용 | 서로 대립해 함께 검토해야 하는 항목을 같은 주제라는 의미로 승격하고, 대립 edge가 많은 주제가 과도하게 뭉친다. |
| Leiden을 프로젝트 community의 확정 방식으로 채택 | 연결성 보장은 주제 정확성 보장이 아니며 resolution·작은 graph 변화와 non-overlap partition의 제품 적합성이 미검증이다. |
| community summary를 정본 기억으로 저장 | 파생 설명에 승인·정정 수명주기가 생기고 원 명제·관계와 두 정본의 정합성을 져야 한다. |
| unresolved conflict에서 최신 명제를 자동 선택 | 최신 발화가 질문·가정·미승인 제안일 수 있고 사람 승인 경계를 우회한다. |
| 새 정의로 기존 관계와 current 상태를 일괄 backfill | 이미 승인한 의미를 사후에 바꾸고 rollback 때 어떤 정의가 사용자 판단의 근거였는지 복원할 수 없다. |
| 프로젝트 요약의 단일 품질 점수로 채택 | 읽기 좋은 문장과 높은 coverage가 unsafe 상태 효과·근거 없는 충돌 해결·현재 상태 오판을 가릴 수 있다. |
| 바뀐 항목만 넣어 이전 요약을 증분 수정 (APP-835) | 계약이 바뀐다. 재요청 묶기를 잰 뒤에도 비용이 문제일 때 따로 정한다. |

## 범위 밖

- APP-600이 소유한 명제 종류·생성 prompt·원장 전이를 다시 정의하지 않는다.
- APP-601이 소유한 회의 안 의미 관계, topic membership·affinity, 담당·기한과 결정·실행 관찰을 다시 만들지 않는다.
- APP-603이 소유한 회의 한 번의 주제·headline·lead·사용자용 요약을 프로젝트 요약에 합치지 않는다.
- APP-605가 소유한 공통 lexical·dense·fusion·reranker, Graph Retriever, community 실행 기반, 권한·예산·중복 방지와 Agent orchestration을 복제하지 않는다. APP-604는 project intent와 의미·평가를 제공한다.
- APP-606이 소유한 server 저장 모양, 승인·CAS·revision·stale·재시도와 public REST를 미리 확정하지 않는다. 개념 요약 재요청 묶기(APP-835)도 server 몫이다.
- APP-607의 화면, 충돌 해결 UX, community 탐색·근거 표시 레이아웃을 구현하지 않는다.
- 미승인 관계·충돌·cross-project link를 자동 승인하거나 프로젝트 current 상태에 적용하지 않는다.
- 기존 승인 기억과 관계를 새 정의로 backfill·재분류·삭제하지 않는다.
- 범용 entity resolution, 범용 시간 추론과 범용 지식 그래프 추론기를 만들지 않는다.
- relation path를 새 추이 edge로 합성하거나 역방향 검색을 위해 같은 의미 edge를 중복 저장하지 않는다.
- 모든 프로젝트 정보를 summary prose에 넣거나 같은 문장을 재생성하는 것을 목표로 삼지 않는다.

## 실패와 되돌리기

> 대부분 아직 구현 안 됨. 지금 있는 실패 경계는 각 문단 끝에 적는다.

**실패 종류를 섞지 않는다.** 검색, 관계 판정, reducer, community와 summary는 다른 실패 코드와 trace를 남긴다. 검색 후보 0, 검색 partial, 관계 없음, 관계 판단 불가, 구조화 출력 거절, code gate drop, snapshot 충돌, state 불일치, community 실패, 필수 summary claim 누락과 provider 실패를 서로 바꾸지 않는다. (지금: 회의 뒤 분석은 `stage=project_targets`·`project_relations`로 실패 위치를 가르고 그 영역만 비운다. 개념 요약은 실패 사유 문자열을 로그에 남긴다 — `project.py` `_reason`.)

**버전이 섞이면 합치지 않는다.** approval version이 검색·수화·판정 사이에 바뀌면 다른 version의 결과를 합치지 않는다. 같은 실행의 고정 snapshot에서 제한적으로 다시 시작하고, 상한을 넘으면 종결 실패로 기록한다. partial retrieval에서 충돌을 찾지 못한 결과는 관계 없음이나 충돌 없음으로 판정하지 않고 미확인 범위를 남긴다. (지금: **어긋남.** `ProjectCandidates`는 고정 snapshot이 아니라 서버 현재 version으로 최대 2회 다시 모은다. `GraphRetriever` 안에서는 응답 version이 요청과 다르면 `CONFLICT`로 올린다.)

**후보 하나와 구조 불일치를 구분한다.** 관계 후보 하나가 잘못된 reference·끝점·근거를 가지면 그 후보만 사유와 함께 뺀다. registry·출력 schema·definition version이 갈리거나 reducer가 server의 current 표시와 다른 상태를 만들면 프로젝트 결과 전체를 실패시킨다. 구조 불일치를 유효 후보 몇 개로 덮지 않는다. (지금: 후보 하나 단위 제외는 구현됐다 — `screen_project_relations`, APP-579. 개념 요약도 APP-820으로 인용 단위 제외가 됐다.)

**Leiden 실패는 community만 끈다.** Leiden 실패나 불안정성 회귀는 community projection만 비활성화한다. 명시 topic 또는 채택된 baseline projection으로 전역 coverage를 판정할 수 있을 때만 summary를 만들고 fallback과 기준 version을 드러낸다. coverage를 판정할 수 없으면 옛 community를 현재인 것처럼 쓰지 않고 summary를 실패 또는 stale로 남긴다.

**근거를 역산하지 못하면 성공시키지 않는다.** Summary claim이 현재 상태·관계 경로·원문을 역산하지 못하거나 필수 결정·실행·미해결 충돌을 누락하면 성공 callback을 만들지 않는다. 생성 실패는 승인 명제·관계·사람 편집을 되돌리지 않는다. APP-606이 보존한 이전 summary가 있으면 새 snapshot의 정상 결과로 가장하지 않고 stale로 표시한다. (지금: **다르게 들어감.** APP-820 이후 틀린 인용은 버리고 남은 문장으로 성공한다. 남은 문장이 없을 때만 실패한다. 필수 항목 누락 판정은 없다.)

**gate를 독립으로 끈다.** 배포는 retriever 정책, project 관계 definition version, state projection, Leiden과 summary prompt를 독립 gate로 둔다. 회귀가 기준선을 벗어나면 해당 gate를 끄고 직전 정책·정의의 새 분석으로 돌아간다. 파생 community와 summary는 버릴 수 있다. 이미 승인된 명제·관계·상태 효과는 자동 삭제·재분류·승인 취소하지 않는다.

**되돌릴 수 없는 경계는 사람의 승인이다.** 사람이 새 정의의 상태 효과를 승인한 뒤에는 소프트웨어 rollback이 그 승인을 과거 의미로 바꿀 수 없다. 잘못 승인된 개별 상태는 APP-606의 정정·승인 revision으로 고치고, 원래 definition version과 근거를 이력에 남긴다. 사용자는 이 위험을 받아들이고 자동 backfill 대신 version별 공존과 명시적 정정을 골랐다.

## 열린 질문

- [ ] project intent별 lexical·semantic·community·graph 후보 상한과 fusion·reranking 정책은 APP-595 판정 셋에서 gold target이 있는 실제 표본 수를 확인하고, 기준선과 같은 예산으로 비교한 뒤 APP-605 코드 정책에서 정한다. 지금 값(`max_candidates: 5`, `trigram_threshold: 0.1`, `semantic_threshold: 0.3`, `expansion_depth: 1`)은 잰 적 없는 초기값이다 (`meeting-analysis.yml`).
- [ ] 후보 검색을 3-gram 상위 5 밖으로 넓혔을 때 놓친 연결 수 — 미확인 (APP-604 Linear 하는 것).
- [ ] project 관계의 최종 코드 식별자와 옛 일곱 종류의 읽기 대응은 실제 승인 관계 표본을 두 사람이 독립 라벨하고 primary 의미가 구분되는지 확인한 뒤 registry version으로 확정한다. 특히 `REFINES`의 `ends_target=True`를 원문 대조쌍으로 다시 본다 (APP-604 Linear 하는 것).
- [ ] Leiden objective·resolution·seed·edge role은 명시 topic gold와 project group holdout에서 baseline 대비 주제·검색 품질과 안정성을 확인한 뒤 코드 정책에서 정한다.
- [ ] 여러 topic membership을 가진 bridge를 non-overlap partition과 함께 표현할 내부 모양은 실제 bridge 표본과 APP-605 community 실행 인터페이스를 대조한 뒤 정한다.
- [ ] APP-604 AI 내부 결과의 정확한 직렬화 필드와 server 혼합 버전 수용 여부는 구현 결과와 APP-606 설계에서 확인하고 `contracts/specs/openapi3-ai.yml` 미러와 public 계약에 반영한다.
- [ ] cross-project retrieval gold와 권한 대조 표본이 없으면 연결 suggestion은 활성화하지 않는다. 사용 가능한 승인 표본과 양쪽 프로젝트 접근 검증 경로를 APP-605·606 착수 전에 확인한다. `CROSS_PROJECT_LINKS` 목적을 코드에서 뺀(`e7c45379`) 뒤 되살릴지 — 미확인.
- [ ] APP-827 할 일 정리에 문장 정정 제안을 넣을지(계약 변경 필요) — 착수 때 사용자가 정한다.
- [ ] APP-835 재요청 대기 시간 값 — 미확인. "수십 초"는 Linear 본문의 예시다.
- [ ] 개념 요약 입력이 다시 500,000자에 닿는 시점 — 미확인. `LangChainProjectGenerator`가 매 실행 렌더 크기를 로그로 남긴다.

## 성공 기준

> 2026-10-03 기준 아래 항목은 모두 미충족이다. APP-817·APP-820은 이 기준을 채우는 작업이 아니라 현재 구조의 실패 수리다.

- [ ] APP-604가 APP-600 명제 정의, APP-601 회의 관계·topic·관찰과 APP-603 회의 요약을 입력으로 소비하며 같은 정의를 다시 소유하지 않는다.
- [ ] 프로젝트 관계의 정의·반례·끝점·방향·역방향 읽기·조건·시점·상태 효과 가능성·검색·community 역할과 definition version을 registry 한 곳에서 확인할 수 있다.
- [ ] 보강·충돌은 승인 항목을 자동 종료하지 않고, 정정·대체·완료·취소도 관계 후보와 별도 상태 효과 승인 없이는 current 상태를 바꾸지 않는다.
- [ ] `ProjectStateProjection`이 한 approval·definition version에서 현재·조건부·과거 항목, 실행 상태, 열린 질문, 미해결·해결 충돌과 중요한 변경 경로를 재구성한다.
- [ ] reducer가 재구성한 current 상태와 입력 표시가 다르면 어느 쪽도 자동 수정하지 않고 계약 불일치로 관측된다.
- [ ] 변화·충돌·상태 재구성·전역 설명·교차 프로젝트 intent가 검색 시작점·범위·결과 사용처를 구분하고 APP-605의 공통 retriever 뒤에서 같은 project 의미를 사용한다.
- [ ] 모든 검색 후보에 채널·순위·community·relation path·approval version·partial과 실제 판정 사용 여부가 남아 검색 누락과 관계 오판을 분리할 수 있다.
- [ ] oracle 후보와 실제 retrieval 조건에서 관계 판정을 각각 실행해 target recall, 관계별 precision·recall, false·missed conflict와 검색이 만든 품질 차이를 설명할 수 있다.
- [ ] 같은 대상·다른 범위, 같은 행동·다른 시점, 과거 인용, 질문·가정, 보강, 조건부 대체, 완료·취소 상충에서 충돌·공존·미확정과 상태 효과를 구분한 결과가 남는다.
- [ ] partial retrieval과 판단 불가가 관계 없음·충돌 없음으로 집계되지 않고 읽지 못한 범위와 이유를 가진다.
- [ ] 회의 사이 연결을 종류마다 비즈니스 적합성 등급(꼭 봐야 함·쓸모 있는 맥락·잡음·틀림)으로 판정하고, 모델 계열 둘이 두 회의 원문을 근거로 판정하며, 놓침을 주입으로 잰다 (APP-604 Linear 완료 기준).
- [ ] Leiden 입력에서 상태·대립 edge와 미승인 후보가 결집 edge로 쓰이지 않고, 명시 topic·bridge·overlay가 community membership과 구분된다.
- [ ] 명시 topic, baseline graph projection과 Leiden을 같은 snapshot에서 비교한 주제 membership, 과잉 병합·분할, 안정성, 검색 recall·잡음·비용 결과가 남는다.
- [ ] Leiden 연결성이나 목적값만으로 채택하지 않고 사람 topic gold와 검색 효과를 함께 만족한 후보만 독립 gate로 활성화한다.
- [ ] Community가 검색 hard filter가 아니며 다른 community의 충돌·의존과 bridge를 제한된 전역 예산에서 찾을 수 있다.
- [ ] 프로젝트 요약은 `ProjectStateProjection`과 `CommunityProjection`을 입력으로 사용하고 LLM이 current 상태나 충돌의 승자를 새로 결정하지 않는다.
- [ ] 모든 사실 summary claim을 승인 항목·관계·상태 효과·원문 evidence와 사용한 version으로 역산할 수 있고, 관계가 필요한 claim에 실제 path가 없으면 실패한다.
- [ ] 현재 결정·조건·실행·미해결 충돌·열린 질문·중요한 변경과 stale·partial·정보 부족을 사용자가 구분할 수 있다.
- [ ] 원문→명제→검색→관계→상태→community→summary 경계별 손실이 다른 분모로 기록되고 누락 원인을 담당 lane으로 돌릴 수 있다.
- [ ] 사용자 이해 과제가 프로젝트의 현재 상태, 변경 이유와 미해결 문제를 따로 판정하며 문장 유사도나 단일 총점으로 대체되지 않는다.
- [ ] reference·revision·scope·권한·definition version·끝점·방향·근거·상태 효과 gate와 LLM 의미 판정이 별도 결과로 남고 코드 위반을 rubric 점수로 상쇄하지 않는다.
- [ ] 검색 상한, snapshot 변경, 구조화 출력 오류, 상충 관계, reducer 불일치, Leiden 실패·불안정, unsupported·누락 summary claim과 provider 실패 주입에서 정한 실패 경계가 관측된다.
- [ ] retriever·관계 definition·state projection·Leiden·summary gate를 각각 끌 수 있고 rollback이 승인 명제·관계·사람 편집과 과거 definition version을 삭제하거나 재해석하지 않는다.
- [ ] APP-604의 AI 내부 결과가 확정된 뒤 APP-606이 저장·승인·stale·public 계약을 설계하고 APP-607이 그 계약만 소비할 수 있도록 결과 의미와 미확정 항목이 명시돼 있다.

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

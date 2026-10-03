# 프로젝트 기억 검색·충돌 판정·설명 투영 설계

> 승인된 프로젝트 기억을 한 시점에서 검색하고 관계·충돌·상태를 판정한 뒤, 재계산 가능한 community와 근거로 역산되는 프로젝트 요약으로 투영한다.

- 이슈: [APP-604](https://linear.app/minswon/issue/APP-604)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI 문답·검색 구조 재정립](../../prd.md)
- 영향받는 서비스: `heymoa-ai`. `heymoa-server`의 저장·승인·revision과 public REST는 APP-606, `heymoa-web`의 표시는 APP-607이 맡는다.
- 계약 변경: AI 내부 프로젝트 관계·상태 투영·community·요약 결과가 달라질 수 있다. `contracts/specs/openapi3-ai.yml`은 구현에서 형상이 확인된 뒤 미러를 갱신하고, server와 web이 소비할 공개 계약은 APP-606에서 얼린다.
- 근거 계약·결정: [계약 owner·source와 확정 순서](../../../../contracts/README.md), [프로젝트 기억은 근거와 변화의 관계망이다](../../../../product/ledger/decisions.md#지식그래프-정본), [현재 프로젝트 상태](../../../../product/definition/domains/프로젝트-기억/현재-프로젝트-상태.md), [변경 이력](../../../../product/definition/domains/프로젝트-기억/변경-이력.md)
- 읽은 문서: docs `origin/main @ a517091` · PRO-48 checkpoint `origin/docs/pro-48/proposition-relation-ontology @ aafab95` · APP-601 checkpoint `origin/docs/app-601/meeting-relation-ontology @ 92a5bce` · heymoa-ai `feat/app-595/merge-pro-34-and-evaluation @ de6c6a27`

## 문제

현재 프로젝트 분석은 server가 `current`로 표시한 승인 항목과 그 양쪽 끝점이 모두 현재인 관계만 모델에 넣고, 한 번의 `project/concept-summary` 호출로 목적·범위, 핵심 개념, 현재 방향, 미해결 쟁점을 작성한다. 출력 검증은 문장이 현재 승인 항목과 그 항목의 원문 근거를 가리키는지 확인한다. 고정 `approval_version`, 항목 revision, `complete`·`consistent`, 결과 version과 stale 판정은 이미 있다.

이 구조는 근거가 없는 문장을 막지만 현재 상태가 왜 유효한지는 계산하지 않는다. `ApprovedItem.current`를 입력 사실로 신뢰하고, 과거 항목과 현재 항목을 잇는 대체·정정·완료 관계는 모델 입력에서 빠질 수 있다. 요약 문장은 승인 항목과 원문만 가리킬 수 있어 관계 경로, 상태 효과, 해결된 충돌, community, 읽지 못한 범위를 구조적으로 설명하지 못한다.

프로젝트 관계 정의도 상태 계산에 필요한 온톨로지가 아니다. 현재 `ProjectRelationKind`는 `REPLACES`, `COEXISTS`, `CONFLICTS_WITH`, `REFINES`, `COMPLETES`, `CANCELS`, `MENTIONS`의 label과 끝낼 표시·할 일 상태를 함께 가진다. `REFINES`가 도착 항목을 끝내고, 완료·취소 관계가 할 일 상태를 직접 정하는 구조라 의미 관계를 찾았다는 판단과 프로젝트 상태를 바꾸자는 제안이 분리되지 않는다. 관계의 조건·시점·반례·역방향 읽기·community 역할도 정의 정본에 없다.

현재 `ProjectCandidates`는 이번 회의의 유효 명제마다 승인 항목을 표면·의미 두 축으로 찾고 저장 관계를 정해진 깊이까지 확장한다. 검색 도중 승인 version이 바뀌면 최신 version에서 다시 모으므로 한 실행이 처음 요청한 시점과 다른 프로젝트 상태를 판정할 수 있다. 후보 검색 실패와 관계 의미 오판은 최종 결과에서 분리되지 않고, 종료된 과거 항목·다른 community의 충돌·여러 회의에 걸친 충돌 해결 경로를 의도적으로 회수하는 모드도 없다.

승인 그래프의 community 계산 코드는 현재 없다. `GraphRetriever`는 시작 항목에서 고정 승인 version의 frontier를 제한적으로 읽고 부분 결과와 unread frontier를 남기지만, community membership이나 계산 version을 만들지는 않는다. Leiden은 연결된 community를 보장하지만 의미상 올바른 주제를 보장하지 않는다. 원 논문인 [From Louvain to Leiden](https://doi.org/10.1038/s41598-019-41695-z)의 연결성 보장을 이 프로젝트의 주제 정확성으로 간주할 수 없다.

현재 프로젝트 요약 평가는 필수·금지 항목, 일부 문자열, 출처와 revision의 포함 관계를 판정한다. 검색 recall, 관계별 혼동, 상태 재구성, community 과잉 병합·분할, 요약까지의 단계별 손실과 사용자의 현재 상태 이해는 같은 실행에서 판정하지 않는다. 의미 기대 일부는 LLM 판정자에게 넘어가지만 사람 gold와 판정자 보정이 끝나지 않은 점수만으로 활성화 여부를 정할 수 없다.

APP-600은 명제 종류·생성·원장 전이를, APP-601은 회의 안 의미 관계·topic affinity·담당·기한·관찰을, APP-603은 회의 한 번의 사용자용 요약을 소유한다. APP-604가 이 정의를 다시 만들면 정본이 둘이 된다. 이 이슈의 빈 곳은 앞선 결과를 승인된 프로젝트 기억으로 해석할 관계, 검색 intent, 충돌 수명주기, 현재 상태 계산, 전역 community와 프로젝트 설명이다.

## 설계

### 목표와 의미 경계

APP-604는 특정 승인 snapshot에서 다음 질문에 답하는 `ProjectStateProjection`을 먼저 만들고, 그 결과를 `ProjectSummary`로 표현한다.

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

이 흐름은 도구를 자유롭게 반복하는 Agent loop가 아니라 순서와 실패 경계가 고정된 workflow다. project retriever만 정책 상한 안에서 여러 검색·graph 읽기를 조합한다. 각 단계는 입력과 결과를 보관해 검색 누락, 의미 오판, 상태 계산 오류, community 오류와 요약 손실을 분리한다.

### 프로젝트 관계 registry

APP-600이 처음 구현하는 정의 compiler의 형식을 재사용하되 프로젝트 기억 관계군은 APP-604가 소유한다. APP-601의 회의 관계를 이름만 바꿔 복사하지 않는다. 회의 관계는 한 회의 안의 의미 연결이고, 프로젝트 관계는 새 승인 기억이 기존 기억의 유효성·조건·이력을 어떻게 설명하는지 판정한다.

관계 정의는 자연어 label이 아니라 다음 판단을 한 곳에서 제공한다.

- 비즈니스 정의와 포함·제외 조건
- 허용 source·target 역할
- 저장 방향, 대칭 여부와 역방향 읽기
- 관계를 따라 검색할 수 있는 방향과 질의 intent
- 조건·범위·유효 시점의 필수 여부
- 상태 효과 제안 가능 여부와 필요한 승인
- community 결집 edge, bridge 또는 overlay 중 역할
- 양성·음성·끝점 교환·조건 교환 대조쌍
- 정의 version과 옛 결과를 읽는 규칙

관계군은 다음 의미를 구분한다. 최종 코드 식별자는 registry와 판정 셋을 함께 검토한 뒤 정하며, 아래 뜻을 둘 이상의 이름으로 중복 구현하지 않는다.

| 의미 | 판정 | 상태 효과 |
|---|---|---|
| 동일 | 같은 사실·선택을 중복 표현한다 | 중복 병합 후보일 뿐 자동 삭제하지 않는다 |
| 공존 | 대상·조건·범위·시점이 달라 함께 유효하다 | 없음 |
| 보강 | 기존 내용을 유지하며 조건·근거·세부를 더한다 | 없음. 기존 항목을 종료하지 않는다 |
| 정정 | 기존 사실이나 표현이 잘못됐음을 명시적으로 바로잡는다 | 사람에게 기존 항목 정정·종료를 별도로 제안한다 |
| 충돌 | 같은 조건과 시점에서 동시에 참일 수 없다 | 없음. 해결 대상을 표시할 뿐 승자를 고르지 않는다 |
| 대체 | 새 선택이 기존 선택을 더 이상 적용하지 않겠다는 의사를 가진다 | 사람에게 범위가 일치하는 기존 항목 종료를 별도로 제안한다 |
| 완료 | 근거 사건이 기존 실행 항목의 완료 조건을 충족한다 | 사람에게 완료를 별도로 제안한다 |
| 취소 | 기존 실행을 하지 않기로 명시적으로 결정한다 | 사람에게 취소를 별도로 제안한다 |
| 의존 | 다른 결정·실행·조건이 먼저 충족돼야 한다 | 없음 |

단순 재언급과 의미 유사성은 의미 관계로 저장하지 않는다. 검색 trace나 topic affinity가 맡는다. 한 명제 쌍에 primary 변화 관계는 하나만 선택하고, 의존·topic affinity는 별도 층으로 공존할 수 있다. `UNCERTAIN`과 관계 없음은 정상 결과다.

### Retriever의 intent와 단위

APP-605는 lexical·dense·fusion·graph traversal의 공통 구현과 예산·권한·중복 방지를 소유한다. APP-604는 프로젝트 분석이 요청할 intent, 검색 단위, 후보 provenance와 판정 기준을 정의한다.

Retriever는 목적을 섞지 않고 다음 모드로 동작한다.

| intent | 시작점 | 반드시 찾을 범위 | 결과 사용처 |
|---|---|---|---|
| 변화 판정 | 새 회의 명제 | 같은 대상·조건·시점의 현재 항목과 직접 선행 과거 항목 | 보강·정정·대체·완료·취소 판정 |
| 충돌 판정 | 새 명제 또는 미해결 충돌 항목 | 동시에 유효할 가능성이 있는 항목, 다른 community의 같은 대상 | 충돌·공존·미확정 판정 |
| 상태 재구성 | 현재 항목과 상태 효과 | 현재 상태까지 이어지는 승인 관계와 종료된 선행 항목 | `ProjectStateProjection` |
| 전역 설명 | 프로젝트와 approval version | 활성 community, 미해결 충돌·질문, 진행 중 실행, 중요한 변경 | project summary coverage |
| 교차 프로젝트 제안 | 승인된 현재 항목 | 사용자가 읽을 권한이 있는 workspace 안의 다른 프로젝트 | 근거가 있는 연결 제안 |

검색 대상은 승인 항목만이 아니다. 목적에 따라 승인 관계, relation path, 현재 항목을 설명하는 종료 항목, 명시 topic membership, community report를 읽는다. community report와 임베딩·색인 행은 후보를 찾는 파생 자료이고 판정 근거는 원 승인 항목·관계·원문으로 다시 수화한다.

후보 수집 순서는 고정하되 채널별 구현은 APP-605가 제공한다.

1. 요청의 workspace·project·권한·approval version·definition version을 hard filter로 고정한다.
2. 명제의 본문, 종류, 핵심 대상, 조건, 시점과 명시 topic을 query 표현으로 만든다.
3. lexical과 semantic 채널을 독립 실행하고 각 채널 순위와 탈락 사유를 보존한다.
4. 명시 topic·entity·community를 진입점으로 추가하되 community 밖 후보를 막지 않는다.
5. 중복 제거한 후보에서 관계 registry가 intent별로 허용한 정·역방향 edge만 확장한다.
6. 현재 관계 판정에는 현재 항목을 우선하고, 변화 설명에는 직접 선행한 종료 항목을 포함한다.
7. 모델 판정 전에 후보 항목·관계·원문을 같은 approval version에서 다시 읽는다.
8. 검색 상한에 닿으면 읽지 못한 frontier와 채널을 결과에 남긴다.

후보 provenance에는 어느 채널·순위·community·relation path로 선택됐는지, 어느 상한에서 잘렸는지, 실제로 판정 입력에 쓰였는지를 남긴다. 점수·가중치·상한 값은 APP-595 판정 셋에서 기준선과 후보를 같은 예산으로 비교한 뒤 APP-605 코드 정책이 소유한다.

Retriever 평가는 oracle 후보와 실제 후보를 나눈다. oracle은 gold target과 허용 relation path를 모두 제공한 상태에서 관계 판정기만 재고, 실제 조건은 검색부터 끝까지 잰다. target recall, 최초 관련 후보 순위, 불필요한 후보, 관계 확장 기여, community 확장 기여, partial 비율, 지연과 비용을 intent별로 보고한다. [BEIR](https://arxiv.org/abs/2104.08663)이 서로 다른 검색 방식의 품질·비용이 과제마다 달랐음을 보였다는 사실은 외부 benchmark 점수를 채택 근거로 쓰라는 뜻이 아니라, HeyMoa의 한국어 프로젝트 질의와 승인 그래프에서 lexical·dense·reranking을 독립 비교해야 한다는 근거로만 사용한다.

### 관계·충돌 판정 prompt

현재 `project/concept-summary`에 숨은 관계 해석을 별도 구조화 판정으로 분리한다. APP-604 관계 registry에서 정의·반례·끝점·방향을 렌더한 prompt를 사용하고, 코드 enum·prompt·선별기가 같은 definition version을 읽는다.

판정 입력은 한 source와 한 target, 각 항목의 종류·본문·상태, 조건·시점·원문 근거, 두 항목 사이의 저장 관계와 검색 provenance다. 모델은 다음 순서로 답한다.

1. 두 항목이 같은 대상·범위와 겹치는 유효 시점을 가지는지 판정한다.
2. 동시에 참일 수 있는지, 한쪽이 다른 쪽을 유지한 채 보강하는지 판정한다.
3. 기존 내용이 틀렸다는 정정 근거와 기존 선택을 끝낸다는 대체 의사를 구분한다.
4. 완료·취소는 사건 언급이 아니라 상태 효과를 제안할 직접 근거가 있는지 판정한다.
5. 관계, 방향, 조건, 실제 evidence, `PROPOSED`·`UNCERTAIN`·관계 없음을 구조화해 반환한다.

모델이 같은 쌍에 여러 primary 변화 관계를 내면 코드가 임의로 첫 결과를 고르지 않는다. 서로 배타적인 결과는 상충 후보로 묶고 미확정으로 보낸다. 정보 부족, 검색 partial, scope·시점 불명은 관계 없음으로 바꾸지 않는다.

충돌 gold는 source·target과 label만 갖지 않는다. 대상·범위·조건·유효 시점, 동시에 참일 수 있는지, 대체 의사, 상태 효과 가능 여부, 실제 원문과 판단 불가 사유를 가진다. 같은 표면명·다른 프로젝트, 같은 행동·다른 시점, 과거 결정 인용, 질문·가정, 조건부 대체, 보강, 해결된 충돌, 완료·취소 동시 후보를 음성·경계 사례로 둔다.

검색 실패와 의미 판정 실패를 다른 분모로 측정한다. 관계별 precision·recall과 confusion matrix, false·missed conflict, 근거 없는 관계, 방향·조건·시점 오류, 위험한 확정, 적절한 미확정, 부당한 상태 효과 제안을 각각 보고한다. 충돌·대체·보강의 오류를 하나의 총점으로 상쇄하지 않는다.

### 상태 reducer와 충돌 수명주기

`ProjectStateProjection`은 LLM 출력이 아니라 승인된 snapshot의 항목·관계·상태 효과를 결정론적으로 줄여 만든다. 아직 승인되지 않은 이번 분석의 관계·변경은 별도 suggestion으로만 붙인다.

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

충돌 관계만으로 항목을 종료하지 않는다. 보강은 양쪽을 유지한다. 정정·대체·완료·취소도 승인된 상태 효과가 있을 때만 current 상태를 바꾼다. 여러 과거 항목을 하나가 대체하거나 하나를 조건별로 나누는 경우 각 범위와 효과를 따로 보존한다. 해결된 충돌의 과거 항목과 relation path는 현재 상태의 설명 근거이므로 summary 입력에서 제거하지 않는다.

Reducer 결과는 현재 유효 항목, 조건부 항목, 진행·완료·취소 실행, 열린 질문, 미해결·해결 충돌, 중요한 변경 경로, 판단 불가와 사용한 approval·definition version을 구분한다. server가 준 `current` 표시는 무결성 대조 입력으로 사용하되 관계와 승인 효과로 재구성한 상태와 다르면 성공 요약을 만들지 않고 계약 불일치로 보고한다. 어느 쪽을 자동 수정하지 않는다.

### Community와 Leiden

Community는 프로젝트 정본이 아니라 특정 graph snapshot의 검색·설명 projection이다. 명시 topic membership을 우선하고, Leiden은 승인 그래프가 커졌을 때 전역 구조를 찾는 비교 후보다. GraphRAG의 [community summary 기반 전역 질의 연구](https://arxiv.org/abs/2404.16130)는 큰 corpus의 global sensemaking 가능성을 보였지만 HeyMoa의 승인·시간·상태 온톨로지나 한국어 프로젝트 기억에서 우월함을 입증하지 않는다.

Leiden 입력 graph는 registry가 `community affinity`로 선언한 승인 edge와 명시 membership으로 만든다. 충돌·대체·완료·취소 같은 상태·대립 edge, 미승인 관계와 표면 유사성만 있는 후보는 결집 edge로 쓰지 않고 overlay 또는 bridge로 보존한다. 방향 edge를 무방향·가중 graph로 투영하는 규칙도 registry가 소유한다. 알고리즘 objective, resolution, seed, 반복과 edge weight 값은 코드 정책에 두고 잠근 판정 셋을 보기 전에 실험 정의에 고정한다.

비교군은 명시 topic만 사용, 허용 edge의 connected component, Leiden projection 순으로 한 변화씩 더한다. 사람은 원문과 승인 항목을 보고 topic membership, 분리해야 할 주제, 여러 주제를 잇는 bridge를 먼저 표시한다. B-Cubed 계열의 membership precision·recall, pairwise 과잉 병합·분할, 고립 항목, 입력 순서·seed·작은 edge 변화에 대한 안정성, 검색 recall 증가, 불필요한 후보와 비용을 별도 축으로 본다. modularity·CPM 목적값이나 연결성만으로 채택하지 않는다.

Community는 검색의 hard filter가 아니다. 같은 community를 우선할 수 있지만 전역 충돌·의존과 cross-community bridge 탐색 예산을 남긴다. 한 명제가 여러 주제의 bridge가 될 수 있으며, 비중복 Leiden partition은 표시용 primary membership으로만 사용한다. 보조 membership과 명시 topic을 잃지 않는다.

Community 계산은 승인 반영을 막지 않고 비동기로 수행한다. 더 새 approval version이 도착하면 옛 계산 결과를 현재 결과로 저장하지 않는다. 실패하면 직전 projection을 현재인 것처럼 쓰지 않고 기준 version과 stale을 드러낸다. 같은 snapshot에서 baseline projection으로 설명 coverage를 만들 수 있을 때만 제한된 fallback을 허용하며, fallback 사실을 결과와 평가에 남긴다.

### 프로젝트 요약과 설명 가능성

현재 승인 항목 전체를 바로 LLM에 넣지 않는다. `ProjectStateProjection`, 선택한 `CommunityProjection`, 미해결 충돌·열린 질문, 중요한 변경 경로와 검색 coverage를 먼저 만들고 project summary prompt는 이를 사용자 이해 순서로 표현한다.

요약은 목적·범위, 주제별 현재 상태, 주요 결정과 조건, 실행 항목, 미해결 충돌, 열린 질문, 최근의 중요한 변경, 다른 프로젝트와의 의존·연결 제안, 정보 부족·stale·partial을 구분한다. 모든 항목을 prose에 넣는 것이 아니라 현재 판단에 필요한 필수 정보와 사용자가 상세 근거를 찾을 진입점을 제공한다.

각 사실 claim은 역할, 확정·미확정 상태, 승인 항목, 승인 관계·상태 효과의 경로, 원문 evidence, approval·definition·community version을 가리킨다. 관계 없이 항목 하나만으로 설명되는 문장은 빈 relation path가 정상이다. 관계나 변화가 있는 문장은 실제 승인 path 없이는 성공 결과가 될 수 없다. 같은 prose를 재현할 필요는 없지만 같은 snapshot에서 현재 상태와 근거 경로를 다시 구성할 수 있어야 한다.

Cross-project link는 같은 workspace에서 사용자가 양쪽 프로젝트를 읽을 수 있을 때만 만든다. Retriever는 각 프로젝트의 승인 version을 따로 고정하고, 결과는 연결 suggestion과 양쪽 근거·scope·partial 상태를 가진다. community 이름이나 summary 문장만으로 연결하지 않고 원 승인 항목까지 수화한다. APP-604는 연결 의미와 품질을 정의하고 APP-605는 전역 검색을, APP-606은 저장·승인을 맡는다.

### 평가와 채택

APP-595의 실행기·manifest·결과 보관과 APP-605의 공통 criterion·집계·판정자 교정을 사용한다. APP-604는 project lane의 gold, 오류 주입, 축별 지표와 채택 판단을 소유한다. 실제 회의와 프로젝트가 train·조정·holdout 사이에 섞이지 않도록 원본 project group으로 나누고 holdout은 최종 후보까지 잠근다. 기존 합성 fixture는 계약·불변식·실패 주입에 사용하고 제품 의미 채택의 주된 근거로 삼지 않는다.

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

현재 구현, project intent별 hybrid retrieval, typed relation prompt, 상태 reducer, community baseline, Leiden, 근거 경로 summary를 한 단계씩 더한 비교군을 같은 원본·snapshot·모델 설정·예산으로 실행한다. 각 단계가 더한 품질·지연·비용과 손실 이동을 따로 보고한다.

코드가 판정할 수 있는 scope·권한·reference·revision·definition version·허용 끝점·방향·근거·상태 효과·부분 결과는 결정론적 gate가 먼저 검사한다. LLM 판정자는 관계 의미, 근거 충분성, community 설명과 사용자 이해처럼 코드가 알 수 없는 항목만 맡는다. 사람 판정과 교정되지 않은 판정자 점수는 활성화 근거로 사용하지 않는다.

활성화 관문은 retriever, 관계·충돌, reducer, community, summary를 독립적으로 둔다. Leiden이 실패해도 관계 판정 개선을 막지 않고, summary 문장이 좋아도 unsafe 상태 효과나 missed conflict를 상쇄하지 않는다. 허용 임계는 표본과 기준선을 확인한 뒤 정책 코드에서 정한다.

### 호환성과 배포 순서

APP-595가 병합된 code revision에서 기준선을 먼저 고정한다. APP-600·601의 정의 compiler와 회의 결과를 소비할 수 있게 한 뒤 APP-604의 새 관계 정의와 workflow를 비활성 정책으로 배포한다. project retriever의 공통 채널·graph 구현이 필요하면 APP-605가 제공한 port 뒤에서 사용하며, 그 구현을 APP-604에 복제하지 않는다.

새 결과는 shadow로 생성하고 승인 상태를 바꾸지 않는다. 관계·충돌과 state projection의 코드 gate, 사람 gold와 판정자 보정, 누적 replay를 통과한 기능만 독립 활성화한다. APP-604의 AI 내부 결과가 확정된 뒤 APP-606이 server 저장·승인·stale·재생성 및 public REST를 정하고, APP-607이 그 public 계약을 소비한다.

옛 관계는 생성 당시 definition version과 label·근거로 계속 읽는다. 새 정의로 backfill하거나 current 상태를 일괄 재계산해 덮어쓰지 않는다. 새 reader가 알 수 없는 옛 정의는 현재 정의로 대신 해석하지 않고 설명 불가로 표시한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 현재 `project/concept-summary` prompt만 길게 보강 | 검색·관계·상태·community·요약 오류가 한 호출에 남아 원인과 손실을 분리할 수 없다. |
| project 분석을 자유 도구 호출 Agent로 구현 | 같은 snapshot에서 재현해야 할 판정 순서와 실패 경계가 모델 행동에 따라 달라지고, 상태 변경 후보의 감사를 어렵게 한다. |
| APP-601의 회의 관계를 프로젝트 기억에도 그대로 사용 | 회의 안 의미 연결과 승인 기억의 시간·상태 효과가 다르며 한 registry의 변경이 두 lane을 동시에 바꾼다. |
| 관계 종류가 도착 항목 종료·할 일 상태를 직접 결정 | 관계 오판 하나가 승인 상태 변경으로 전파된다. 충돌 발견과 해결, 대체 의사와 실제 효과를 분리할 수 없다. |
| 최신 항목만 검색·요약 | 현재 항목의 근거가 된 대체·정정·충돌 해결 경로를 잃어 현재 상태를 설명할 수 없다. |
| 모든 과거 항목을 한 모델 입력에 넣기 | 프로젝트가 커지면 입력 상한에서 실패하고, 관련 없는 과거가 관계 판정과 요약을 오염시킨다. |
| dense 검색 하나로 후보 선택 | 한국어 표면어·고유명과 의미 변형의 실패를 한 채널이 모두 감당하고 검색 실패 원인을 분리하지 못한다. |
| community 안에서만 충돌 검색 | 다른 community를 가로지르는 일정·권한·의존 충돌을 구조적으로 놓친다. |
| conflict edge도 Leiden 결집 가중치로 사용 | 서로 대립해 함께 검토해야 하는 항목을 같은 주제라는 의미로 승격하고, 대립 edge가 많은 주제가 과도하게 뭉친다. |
| Leiden을 프로젝트 community의 확정 방식으로 채택 | 연결성 보장은 주제 정확성 보장이 아니며 resolution·작은 graph 변화와 non-overlap partition의 제품 적합성이 미검증이다. |
| community summary를 정본 기억으로 저장 | 파생 설명에 승인·정정 수명주기가 생기고 원 명제·관계와 두 정본의 정합성을 져야 한다. |
| unresolved conflict에서 최신 명제를 자동 선택 | 최신 발화가 질문·가정·미승인 제안일 수 있고 사람 승인 경계를 우회한다. |
| 새 정의로 기존 관계와 current 상태를 일괄 backfill | 이미 승인한 의미를 사후에 바꾸고 rollback 때 어떤 정의가 사용자 판단의 근거였는지 복원할 수 없다. |
| 프로젝트 요약의 단일 품질 점수로 채택 | 읽기 좋은 문장과 높은 coverage가 unsafe 상태 효과·근거 없는 충돌 해결·현재 상태 오판을 가릴 수 있다. |

## 범위 밖

- APP-600이 소유한 명제 종류·생성 prompt·원장 전이를 다시 정의하지 않는다.
- APP-601이 소유한 회의 안 의미 관계, topic membership·affinity, 담당·기한과 결정·실행 관찰을 다시 만들지 않는다.
- APP-603이 소유한 회의 한 번의 주제·headline·lead·사용자용 요약을 프로젝트 요약에 합치지 않는다.
- APP-605가 소유한 공통 lexical·dense·fusion·reranker, Graph Retriever, community 실행 기반, 권한·예산·중복 방지와 Agent orchestration을 복제하지 않는다. APP-604는 project intent와 의미·평가를 제공한다.
- APP-606이 소유한 server 저장 모양, 승인·CAS·revision·stale·재시도와 public REST를 미리 확정하지 않는다.
- APP-607의 화면, 충돌 해결 UX, community 탐색·근거 표시 레이아웃을 구현하지 않는다.
- 미승인 관계·충돌·cross-project link를 자동 승인하거나 프로젝트 current 상태에 적용하지 않는다.
- 기존 승인 기억과 관계를 새 정의로 backfill·재분류·삭제하지 않는다.
- 범용 entity resolution, 범용 시간 추론과 범용 지식 그래프 추론기를 만들지 않는다.
- relation path를 새 추이 edge로 합성하거나 역방향 검색을 위해 같은 의미 edge를 중복 저장하지 않는다.
- 모든 프로젝트 정보를 summary prose에 넣거나 같은 문장을 재생성하는 것을 목표로 삼지 않는다.

## 실패와 되돌리기

검색, 관계 판정, reducer, community와 summary는 다른 실패 코드와 trace를 남긴다. 검색 후보 0, 검색 partial, 관계 없음, 관계 판단 불가, 구조화 출력 거절, code gate drop, snapshot 충돌, state 불일치, community 실패, 필수 summary claim 누락과 provider 실패를 서로 바꾸지 않는다.

approval version이 검색·수화·판정 사이에 바뀌면 서로 다른 version의 결과를 합치지 않는다. 같은 실행의 고정 snapshot에서 제한적으로 다시 시작하고 상한을 넘으면 종결 실패로 기록한다. partial retrieval에서 충돌을 찾지 못한 결과는 관계 없음이나 충돌 없음으로 판정하지 않고 미확인 범위를 남긴다.

관계 후보 하나가 잘못된 reference·끝점·근거를 가지면 그 후보만 사유와 함께 제외한다. registry·출력 schema·definition version이 갈리거나 reducer가 server의 current 표시와 다른 상태를 만들면 프로젝트 결과 전체를 실패시킨다. 구조 불일치를 유효 후보 몇 개로 덮지 않는다.

Leiden 실패나 불안정성 회귀는 community projection만 비활성화한다. 명시 topic 또는 채택된 baseline projection으로 전역 coverage를 판정할 수 있을 때만 summary를 만들고 fallback과 기준 version을 드러낸다. coverage를 판정할 수 없으면 옛 community를 현재인 것처럼 사용하지 않고 summary를 실패 또는 stale로 남긴다.

Summary claim이 현재 상태·관계 경로·원문을 역산하지 못하거나 필수 결정·실행·미해결 충돌을 누락하면 성공 callback을 만들지 않는다. 생성 실패는 승인 명제·관계·사람 편집을 되돌리지 않는다. APP-606이 보존한 이전 summary가 있으면 새 snapshot의 정상 결과로 가장하지 않고 stale로 표시한다.

배포는 retriever 정책, project 관계 definition version, state projection, Leiden과 summary prompt를 독립 gate로 둔다. 회귀가 기준선을 벗어나면 해당 gate를 끄고 직전 정책·정의의 새 분석으로 돌아간다. 파생 community와 summary는 버릴 수 있지만 이미 승인된 명제·관계·상태 효과는 자동 삭제·재분류·승인 취소하지 않는다.

되돌릴 수 없는 경계는 사람이 새 정의의 상태 효과를 승인한 뒤다. 소프트웨어 rollback은 그 승인을 과거 의미로 바꿀 수 없다. 잘못 승인된 개별 상태는 APP-606의 정정·승인 revision으로 고치고 원래 definition version과 근거를 이력에 남긴다. 사용자는 이 위험을 받아들이고 자동 backfill 대신 version별 공존과 명시적 정정을 선택했다.

## 열린 질문

- [ ] project intent별 lexical·semantic·community·graph 후보 상한과 fusion·reranking 정책은 APP-595 판정 셋에서 gold target이 있는 실제 표본 수를 확인하고 기준선과 같은 예산으로 비교한 뒤 APP-605 코드 정책에서 정한다.
- [ ] project 관계의 최종 코드 식별자와 옛 일곱 종류의 읽기 대응은 실제 승인 관계 표본을 두 사람이 독립 라벨하고 primary 의미가 구분되는지 확인한 뒤 registry version으로 확정한다.
- [ ] Leiden objective·resolution·seed·edge role은 명시 topic gold와 project group holdout에서 baseline 대비 주제·검색 품질과 안정성을 확인한 뒤 코드 정책에서 정한다.
- [ ] 여러 topic membership을 가진 bridge를 non-overlap partition과 함께 표현할 내부 모양은 실제 bridge 표본과 APP-605 community 실행 인터페이스를 대조한 뒤 정한다.
- [ ] APP-604 AI 내부 결과의 정확한 직렬화 필드와 server 혼합 버전 수용 여부는 구현 결과와 APP-606 설계에서 확인하고 `contracts/specs/openapi3-ai.yml` 미러와 public 계약에 반영한다.
- [ ] cross-project retrieval gold와 권한 대조 표본이 없으면 연결 suggestion은 활성화하지 않는다. 사용 가능한 승인 표본과 양쪽 프로젝트 접근 검증 경로를 APP-605·606 착수 전에 확인한다.

## 성공 기준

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

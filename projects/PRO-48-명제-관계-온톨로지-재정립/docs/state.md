# 상태와 전이

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03). 채팅 절만 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> | 절 | 구현 | 관련 이슈 |
> |---|---|---|
> | 관계 한 건의 생애주기 | **다르게 들어감.** 사건 이력을 접어 현재 상태를 계산하는 규칙은 그대로 들어갔다. 다만 이력은 heymoa-server가 아니라 heymoa-ai DB `relation_events`에 쌓인다. 「재확인 필요」는 상태가 아니라 표시다. 재판정과 사람 판단 사건은 코드만 있고 아직 흐르지 않는다 | APP-775 · APP-815 · APP-816(Backlog) |
> | 읽기 위임 한 번 | **다르게 들어감.** intent 하나짜리 읽기 하위 에이전트 대신 탐색 agent 둘(`meetings`·`knowledge`)로 들어갔다 | APP-764 · APP-605 |
> | 관계 탐색 한 번 | **그대로 들어감** | APP-817 |
> | 명제가 기억 항목이 되는 과정 | 미확인. heymoa-server 확정 경로는 이번에 다시 확인하지 않았다 | APP-606 |
> | 커뮤니티 계산 | **아직 구현 안 됨** | — |

이 문서는 상태 다섯 가지를 다룬다. 관계 한 건의 생애주기, 읽기 위임 한 번, 관계 탐색 한 번, 명제가 기억 항목이 되는 과정, 프로젝트 커뮤니티 계산이다.

턴 전체의 상태(`TurnStarted`·승인 대기·`TurnFinished`)는 heymoa-ai `docs/design/agent-graphs.md`의 「턴 세션」이 정본이다. 이 문서는 바꾸지 않는다.

관계 생애주기는 **이 문서가 정본**이다. [architecture.md](architecture.md), [data-flow.md](data-flow.md), [contract.md](contract.md), [erd.md](erd.md)는 이 절을 링크한다.

## 관계 한 건의 생애주기

### 결론

- 관계는 명제 정체성 두 개와 종류로 식별한다(`RelationEdge(source, target, kind)`). 판정할 때 두 끝점의 판(revision)을 함께 기록한다(`src/heymoa/domain/value_objects/relation_lifecycle.py`).
- 사건은 추가만 한다. 현재 상태는 이력을 처음부터 접어 계산한다(`fold_relation_events`).
- 이력은 **heymoa-ai DB의 작업 원장** `relation_events`에 쌓인다(`migrations/versions/0024_relation_events.py`, APP-775). 처음 설계는 heymoa-server 저장이었다. 서버 이전은 APP-816(Backlog)로 미뤘다.
- 최종 관계는 회의 뒤 분석의 `RELATIONS` callback 본문으로 server에 간다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`).

### 사건 종류

처음 설계의 여섯 사건에 둘이 더해졌다. `FLAGGED`와 `DIFF_FOR_REVIEW`다.

| 사건 | 뜻 | 내는 쪽 | 지금 실제로 나오나 |
|---|---|---|---|
| `ASSERTED` | 관계 제안 | AI | 나온다. 실시간 관계 흐름 |
| `FLAGGED` | 재확인 필요 표시. 상태는 그대로 두고 표시만 켠다 | AI | 나온다. 끝점 정정(`CORRECT`), 겹침 정책(`PAIR_OVERLAP`·`PAIR_REVIEW`, `application/services/relations/stage.py`) |
| `REJUDGED` | 재판정 결과. `keep`이 참이면 유지, 거짓이면 무효 | AI | **아직 안 나옴.** `RelationRejudge`(`application/services/relations/rejudge.py`)는 있지만 조립하는 곳이 없다 |
| `INVALIDATED` | 무효. 이력은 남는다 | AI | 나온다. 끝점 철회(`RETRACT`) |
| `WITHDRAWN` | 근거 발화 철회로 거둠 | AI | **아직 안 나옴.** `withdraw_relation`을 부르는 곳이 없다 |
| `APPROVED`·`REJECTED` | 사람 승인·기각 | USER | **아직 안 나옴.** `decide_relation`을 부르는 곳이 없다. 사람 판단은 server 회의 결과 검토에서 일어나고 이 원장으로 돌아오지 않는다 |
| `DIFF_FOR_REVIEW` | 사람이 판단한 관계에 AI가 다른 결과를 냈다는 기록. 상태를 바꾸지 않는다 | AI | 재판정·철회가 흐르지 않아 아직 안 나옴 |

[PRD 열린 결정](../prd.md#열린-결정) 「재확인 표시를 관계 이력의 사건으로 남길까」는 코드에서 **사건으로 남긴다**(`FLAGGED`)로 들어갔다. PRD 갱신은 사람 결정이므로 이 문서는 구현 사실만 적는다.

### 상태와 표시

현재 상태는 상태값 하나와 표시 둘로 이뤄진다(`RelationState`).

| 칸 | 값 | 뜻 |
|---|---|---|
| `status` | `PROPOSED` | 제안. 사람이 판단하지 않은 유효 관계 |
| | `APPROVED` | 사람이 승인 |
| | `REJECTED` | 사람이 기각. 같은 근거로 다시 제안하지 않는다(`rejected_evidence`) |
| | `INVALID` | 무효. 끝점이나 관계가 더는 유효하지 않다 |
| | `WITHDRAWN` | 근거 발화 철회 |
| `needs_recheck` | 참·거짓 | 재확인 필요 표시. 처음 설계의 「재확인 필요」 **상태**는 이 **표시**로 들어갔다 |
| `human_decided` | 참·거짓 | 사람이 판단했는지. 참이면 AI의 재판정·철회가 상태를 바꾸지 못한다 |

`REJECTED`·`INVALID`·`WITHDRAWN`은 닫힌 상태다(`is_closed`). 닫힌 관계는 새 `ASSERTED`가 있어야 다시 열린다.

```mermaid
stateDiagram-v2
    [*] --> 제안: ASSERTED
    제안 --> 제안: FLAGGED · 재확인 표시만 켬
    제안 --> 무효: INVALIDATED · 끝점 철회 · 병합
    제안 --> 무효: REJUDGED 무효 · 아직 구현 안 됨
    제안 --> 철회: WITHDRAWN · 아직 구현 안 됨
    제안 --> 승인: APPROVED · 아직 구현 안 됨
    제안 --> 기각: REJECTED · 아직 구현 안 됨
    승인 --> 무효: INVALIDATED · 끝점 철회
    기각 --> 제안: 새 근거의 ASSERTED
    무효 --> 제안: 새 ASSERTED
    철회 --> 제안: 새 ASSERTED
    기각 --> 승인: 사람이 다시 판단
    철회 --> 승인: 사람이 다시 판단
    note right of 승인
        AI 재판정 · 철회는 상태를 바꾸지 않고
        DIFF_FOR_REVIEW 만 남긴다
    end note
```

### 접기 규칙

`_fold`가 지키는 규칙이다. 어기면 `RelationHistoryError`로 그 이력 전체를 거절한다.

| 규칙 | 근거 코드 |
|---|---|
| 제안 전에 다른 사건이 오면 거절 | `_fold` |
| 열린 관계를 다시 `ASSERTED`하면 거절 | `_assert` |
| 닫힌 관계에 `FLAGGED`·`INVALIDATED`·`REJUDGED`·`WITHDRAWN`이 오면 거절 | `_fold` |
| 사람이 판단한 관계를 AI `REJUDGED`·`WITHDRAWN`이 바꾸려 하면 거절. AI 쪽은 대신 `DIFF_FOR_REVIEW`를 낸다 | `_fold`, `lifecycle.rejudge_relation`·`withdraw_relation` |
| 무효 관계를 사람이 판단하면 거절 | `_fold` |
| 사람은 기각·철회된 관계를 다시 판단할 수 있다 | `_decide` |
| `INVALIDATED`는 사람이 승인한 관계도 무효로 만든다 | `_fold`. `INVALIDATED` 검사가 `human_decided` 검사보다 앞에 있다 |
| 승인·기각은 사람만, 나머지는 AI만 낸다 | `RelationEvent.__post_init__` |

「`INVALIDATED`는 승인 관계도 무효로 만든다」는 [PRD 열린 결정](../prd.md#열린-결정) 「사람이 승인한 관계의 끝점이 철회되면 무엇이 앞서나」와 닿는다. 코드는 **끝점 소멸이 앞선다**로 동작한다. 다만 원장에 `APPROVED`가 아직 들어오지 않아 운영에서 이 경로는 쓰이지 않는다. 이를 결정으로 확정할지는 미확인이다.

### 끝점 변화에 대한 반응

끝점 변화마다 반응은 정책이 정한다(`src/heymoa/infrastructure/policies/relations.yml`의 `reactions`). 반응은 그 명제에 **직접** 걸린 열린 관계에만 일어난다. 이웃의 이웃으로 번지지 않는다(`lifecycle.react_to_change`).

| 끝점 변화 | 정책 반응 | 남는 사건 | 지금 변화가 들어오나 |
|---|---|---|---|
| `AMEND`·`REAFFIRM`·`RESOLVE` | `KEEP` | 없음 | 들어온다(실시간 원장 변경) |
| `CORRECT` | `REJUDGE` | `FLAGGED` | 들어온다 |
| `RETRACT` | `INVALIDATE` | `INVALIDATED` | 들어온다 |
| `USER_EDIT`(사람 내용 수정) | `REJUDGE` | `FLAGGED` | **아직 구현 안 됨.** 이 변화를 만드는 곳이 없다 |
| `SUPERSEDED`(다른 명제에 의한 대체) | `REJUDGE` | `FLAGGED` | **아직 구현 안 됨.** 대체를 알아채는 `supersession_kinds`가 빈 목록이다 |
| `DELETE` | `INVALIDATE` | `INVALIDATED` | **아직 구현 안 됨** |
| `KIND_CHANGE` | `REVALIDATE` | 허용 끝점이면 `FLAGGED`, 아니면 `INVALIDATED` | **아직 구현 안 됨** |
| `MERGE` | `REPOINT` | 원래 관계 `INVALIDATED` + 남는 명제로 `ASSERTED`(`origin`에 원래 끝점) | **아직 구현 안 됨** |

실시간 원장 변경은 다섯 가지만 끝점 변화로 옮겨진다(`EndpointChange.of_operation`). 나머지 다섯은 어휘와 정책만 있다.

`supersession_kinds`를 비워 둔 이유는 정책 파일 주석에 있다. 반박(`CHALLENGES`)을 넣으면 반박이 달린 결정의 관계가 전부 재확인으로 빠져 감독이 거짓 결손을 낼 수 있다. [PRD 열린 결정](../prd.md#열린-결정) 「다른 명제에 의한 대체를 무엇으로 알아챌까」는 아직 열려 있다.

다른 끝점이 먼저 닫힌 관계는 끝점 반응에서 뺀다. 스냅숏에 닫힌 끝점의 판이 없어 `KeyError`로 관계 단계 전체가 멈추던 버그를 고친 결과다(`lifecycle._open_touching`, APP-784).

### 재확인 표시 뒤에 일어나는 일

처음 설계는 「표시 → 그 관계만 비동기 재판정 → 유지 또는 무효」였다. 지금은 재판정이 돌지 않는다.

```mermaid
flowchart LR
    C["끝점 정정 CORRECT<br/>또는 겹침 보류"] --> F["FLAGGED<br/>needs_recheck 켜짐"]
    F --> R["감독 · 요약이 읽지 않음"]
    F -.->|"아직 구현 안 됨"| RJ["회의 중 재판정<br/>RelationRejudge.rejudge_flagged"]
    F --> END["회의 뒤 관계 다듬기<br/>표시된 관계는 이어받지 않음"]
    END --> OUT["RELATIONS callback 본문<br/>server 저장"]
```

- 재확인 표시가 켜진 관계는 감독·요약이 읽지 않는다. `readable_statuses: [PROPOSED, APPROVED]`와 관계없이 빠진다(`relations.yml` 주석).
- 회의 뒤 관계 다듬기는 표시된 관계를 이어받지 않고 버린다(`application/services/meeting_relation_refinement.py`의 `inherit_relations`). 그 쌍을 다시 볼지는 다듬기 그래프가 정한다.

### 회의 끝

처음 설계는 「회의 끝에 전사 전체로 재판정하고 `REJUDGED`를 추가한다」였다. **다르게 들어갔다.**

- 실시간 관계 흐름은 진행 중인 회의만 돈다. 끝난 회의는 집지 않는다(heymoa-ai `docs/design/live-lane.md` 「관계 흐름」).
- 회의 뒤 분석의 `RELATIONS` 영역이 원장의 현재 상태를 초안으로 이어받는다(`infrastructure/agent/analysis/relation_refinement_graph.py`의 `inherit` 노드, APP-815·APP-601 #229).
- 이어받기 규칙: 끝점이 이번 명제에 없거나, 종류·끝점이 정의에 맞지 않거나, 표시가 켜졌거나, 읽는 상태가 아니면 버린다. 사람이 기각한 쌍은 다시 잇지 않는다. 사람이 승인한 관계는 그대로 싣는다(`inherit_relations`).
- 결과는 원장에 사건으로 돌아가지 않는다. `RELATIONS` callback 본문으로 server에 간다.
- 원장을 못 읽으면 초안 없이 처음부터 다듬는다. 실패는 보고에 남는다(`_inherit_node`).
- `RelationRejudge.rejudge_meeting`(전사 전체 재판정)은 코드만 있다. 폐기 여부는 미확인이다.

### 금지된 전이와 동시성

- 승인·기각 상태를 AI `REJUDGED`나 `WITHDRAWN`으로 바꾸지 않는다. 결과가 다르면 `DIFF_FOR_REVIEW`만 남긴다.
- 무효 상태를 사건 없이 제안으로 되돌리지 않는다. 기각 관계를 같은 근거로 다시 제안하지 않는다(`propose_relation`이 `rejected_evidence`를 본다).
- 덧붙이기는 회의별 트랜잭션 잠금(`pg_advisory_xact_lock`) 안에서 이력 길이를 센다. 읽은 길이와 다르면 `RelationLedgerConflictError`다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`).
- 같은 회의의 관계 흐름은 행 임대 하나로 막는다(`live_context_progress.relation_lease_*`, `migrations/versions/0025_relation_leases.py`). 임대가 지나 겹쳐도 길이 검사가 겹친 쓰기를 막는다. 충돌하면 이력을 다시 읽어 한 번 더 덧붙이고, 두 번째도 충돌하면 흐름이 실패해 다음 폴링이 다시 묻는다.
- 처음 설계의 「재판정 결과가 기록한 판이 현재 판과 다르면 버린다」는 재판정이 돌지 않아 지금은 해당 없다.
- 재판정 대기 우선순위는 [PRD 열린 결정](../prd.md#열린-결정)이다. 재판정이 돌지 않아 아직 생기지 않은 문제다.

## 읽기 위임 한 번

> **다르게 들어감.** 처음 설계는 `orchestrate`가 `handoff_knowledge(intent, task)` 하나로 읽기 하위 에이전트를 부르는 모양이었다. 실제로는 오케스트레이터가 탐색 agent 둘(`meetings`·`knowledge`)에 맡긴다(heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`, `src/heymoa/infrastructure/policies/profiles.yml`의 `explorers`). 여러 갈래 질문은 오케스트레이터가 할 일 목록(`plan_write`)을 만들고 코드가 탐색에 나눠 보낸다. 아래 상태 정의는 처음 설계다. 탐색 agent에 맞는 상태 정의는 미확인이며 AGENT(APP-605) 문서가 정본이 될 자리다.

### 처음 설계와 구현 차이

| 항목 | 처음 설계 | 구현(`feat/app-605/agent-lane`) |
|---|---|---|
| 위임 단위 | intent(`live`·`meeting`·`project`) 하나짜리 provider | 탐색 agent `meetings`·`knowledge`. profile은 범위마다 `note`·`project`·`workspace` |
| 한 판단의 조회 수 | 하나(`parallel_tool_calls=False`) | 여럿. 탐색 agent는 `parallel_tool_calls=True`, `tool_choice="required"`(`explorers/model.py`) |
| 끝내는 방식 | 도구 호출 없음 → 완료 | 보고 도구(`report`)를 불러 끝낸다. 단계 상한·연속 실패에 닿으면 보고 도구만 묶어 강제한다(`explorers/model.py`) |
| 결과 | 번호 붙은 근거 묶음 | 근거 번호가 붙은 발견(findings). 원 도구 결과는 탐색 안에서만 살고 checkpoint에 남지 않는다 |
| 스위치 | 없음 | `delegation.enabled`. 끄면 탐색 도구를 오케스트레이터에 직결한다 |

### 처음 설계의 상태 정의

| 상태 | 뜻 | 진입 조건 | 종료 조건 |
|---|---|---|---|
| 준비 | 이력을 비우고 `task`와 스코프 목록·승인 항목 색인을 싣는다 | `orchestrate`가 읽기 위임을 부르고 인자가 유효하다 | 첫 모델 호출 |
| 판단 | 하위 에이전트 모델이 다음 조회를 고르거나 멈춘다 | 준비 완료, 조회 결과 도착 | 조회 요청, 도구 호출 없음, 탈출 조건 |
| 조회 | intent 묶음의 읽기 도구를 실행한다 | 판단이 도구를 골랐다 | 결과 도착 (성공·실패) |
| 완료 | 모델이 더 읽지 않기로 했다 | 도구 호출 없는 응답 | 근거 묶음 작성 |
| 중단 | 탈출 조건에 걸렸다 | 같은 도구·같은 인자 반복, 연속 실패, 단계 상한 | 읽은 것까지와 사유로 근거 묶음 작성 |
| 반환 | 근거 묶음을 위임 호출의 답으로 돌려준다 | 완료 또는 중단 | `orchestrate` 복귀 |

```mermaid
stateDiagram-v2
    [*] --> 준비: 위임 인자 유효
    준비 --> 판단
    판단 --> 조회: 도구 호출
    조회 --> 판단: 결과 · 계속
    판단 --> 완료: 보고 · 도구 호출 없음
    판단 --> 중단: 같은 도구 같은 인자
    조회 --> 중단: 연속 실패 max_failures 도달
    조회 --> 중단: 단계 max_steps 도달
    완료 --> 반환: 근거 묶음
    중단 --> 반환: 근거 묶음 + 멈춘 사유
    반환 --> [*]
```

- 외부 연동 provider(`linear`·`github`)의 탈출 판정은 `providers/exits.py`(`is_repeating`·`max_failures`)에 남아 있다. 탐색 agent에 같은 호출 반복 중단이 있는지는 미확인이다.
- 거절(`status="success"`로 돌아오는 거절)을 연속 실패로 세지 않는다는 처음 설계 규칙이 탐색 agent에도 적용되는지는 미확인이다.
- 위임과 다른 호출을 섞으면 나머지를 `ONE_AT_A_TIME`으로 거절하는 규칙은 `branches/handoff/collect.py`에 남아 있다.
- 취소 키(`heymoa:turn:{turnId}:cancel`)는 프레임 경계에서 본다. 조회 도중에는 끊지 않는다.
- 탐색 쪽에는 쓰기 묶음이 없어 조회 중 승인 대기로 가지 않는다.

web 도구의 외부 근거와 Guardrail의 차단·재작성·보류 상태는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)에서 정의한다.

### 관측

- 멈춤 사유별 비율, 위임당 조회 수, 위임 소요 시간은 [observability.md](observability.md)의 읽기 궤적 신호로 본다. 탐색 agent는 `dropped_findings`를 따로 센다(`branches/explore.py`).
- 한 턴의 갈래 왕복 상한은 `limits.orchestrator_steps`(50)다(`profiles.yml`). 이 값은 super-step 수라 왕복 수의 약 두 배다.

## 관계 탐색 한 번

> **그대로 들어감.** `GraphRetriever`(`src/heymoa/application/services/knowledge_graph.py`)와 `TraversalOutcome`(`src/heymoa/domain/value_objects/knowledge_graph.py`)이 dev에 있다. 서버가 자른 조각을 반으로 나눠 다시 읽는 동작은 APP-817이다.

| 결과 | 뜻 | 부분 결과 |
|---|---|---|
| `COMPLETE` | 요청 깊이 안에서 더 읽을 frontier(아직 안 읽은 경계 항목)가 없다 | 아니다 |
| `NO_RELATIONS` | 시작 항목에 관계가 하나도 없다 | 아니다 |
| `DEPTH_LIMIT` | 요청 깊이나 정책 깊이 상한에 닿았고 다음 단계 항목이 남았다 | 그렇다 |
| `ITEM_LIMIT` | 모은 항목 수가 상한에 닿았다 | 그렇다 |
| `RELATION_LIMIT` | 관계 수가 상한에 닿았거나, 항목 하나만 읽어도 서버가 잘랐다 | 그렇다 |
| `READ_LIMIT` | 조회 횟수 상한에 닿았다 | 그렇다 |
| `TIME_LIMIT` | 시간 상한에 닿았다 | 그렇다 |

```mermaid
stateDiagram-v2
    [*] --> 조각읽기: 시작 frontier
    조각읽기 --> 조각읽기: 서버가 잘랐다 · 조각을 반으로 나눠 앞에 다시 둔다
    조각읽기 --> 단계전진: 이 단계 조각을 다 읽었다
    단계전진 --> 조각읽기: 다음 단계 항목이 있고 깊이가 남았다
    단계전진 --> 종료: 더 읽을 항목 없음 · 깊이 소진
    조각읽기 --> 종료: 조회 · 시간 · 항목 · 관계 상한
    조각읽기 --> 오류: 승인 버전 충돌 · 같은 키 다른 본문 · 취소
    종료 --> [*]: 결과 + 부분이면 읽지 못한 frontier
    오류 --> [*]: 예외. 부분 결과를 만들지 않는다
```

상한 확인은 조회 직전에 한다. 그래서 한 페이지·한 조회 시간만큼은 상한을 넘을 수 있다.

승인 버전이 탐색 도중 바뀌면 이전 조각과 합치지 않고 `KnowledgeReadError(CONFLICT)`로 끝낸다. 문답에서는 이 오류를 조회 실패로 돌려주고, 탐색 agent가 새 버전으로 다시 읽을지 판단한다. 충돌 판정에서는 `ProjectCandidates`가 현재 버전으로 다시 모은다.

## 명제가 기억 항목이 되는 과정

> **미확인.** 아래는 heymoa-server `pro-34` 브랜치(2026-09-18 확인) 기준이다. server 현재 코드와 대조하지 않았다.

```mermaid
stateDiagram-v2
    [*] --> 열린명제: 실시간 lane 이 명제를 만든다
    열린명제 --> 열린명제: 정정 · 근거 추가 · 사람 수정
    열린명제 --> 닫힌명제: 철회 RETRACTED · 해결 RESOLVED
    열린명제 --> 검토항목: 회의 종료 뒤 분석
    닫힌명제 --> 검토항목: 회의 종료 뒤 분석
    검토항목 --> 검토항목: 사람 편집 · 추가 · 제외
    검토항목 --> 기억항목: 확정 · 정의가 기억으로 남기는 종류
    검토항목 --> 보존안함: 확정 · 정의가 남기지 않는 종류
    검토항목 --> 제외됨: 사람이 제외
    기억항목 --> 기억항목: 새 revision · 관계 추가
    기억항목 --> [*]
```

어느 사건 종류가 어느 기억 종류가 되는지는 종류 정의가 정한다. 2026-09-18 확인 때는 확정할 항목이 할 일이면 할 일로, 그 밖에는 지식 노드로 보냈다(`ApproveMeetingReviewHandler.kt`). 새 정의의 전환표는 라벨 결과로 정하며 미확인이다.

- 승인 전 명제는 어느 상태에서도 프로젝트의 현재 항목으로 조회되지 않는다. 문답은 명제를 읽을 때 이 등급을 드러낸다.
- 확정은 회의 단위다. 한 회의 안에서 일부 항목만 먼저 확정하지 않는다.
- 사람이 제외한 항목은 늦게 온 분석 결과가 되살리지 않는다.

## 커뮤니티 계산

> **아직 구현 안 됨.** heymoa-ai dev에 커뮤니티 테이블·계산·`graspologic-native` 의존이 없다(`graspologic`·`hierarchical_leiden` 검색 결과 없음). 아래는 설계로만 남긴다.

| 상태 | 뜻 | 진입 조건 | 종료 조건 |
|---|---|---|---|
| 꺼짐 | 계산도 조회도 하지 않는다 | 프로젝트 플래그 꺼짐 | 플래그 켜짐 |
| 대기 | 새 승인 버전이 계산을 기다린다 | 확정 반영 신호 | 계산 시작 |
| 계산 중 | 한 승인 버전의 항목·관계로 계층 Leiden을 돌린다 | 색인이 그 버전을 따라잡았다 | 저장 성공, 실패, 더 새 버전 도착 |
| 최신 | 가장 새 승인 버전의 결과가 저장돼 있다 | 저장 성공 | 새 승인 버전 도착 |
| 실패 | 계산이나 저장이 실패했다 | 예외 | 다음 승인 버전 도착 또는 재시도 |

```mermaid
stateDiagram-v2
    [*] --> 꺼짐
    꺼짐 --> 대기: 플래그 켜짐
    대기 --> 계산중: 색인 따라잡기 완료
    계산중 --> 최신: 저장 성공
    계산중 --> 대기: 더 새 승인 버전 도착 · 이번 결과 버림
    계산중 --> 실패: 계산 · 저장 실패
    최신 --> 대기: 새 승인 버전
    실패 --> 대기: 재시도 · 새 승인 버전
    최신 --> 꺼짐: 플래그 꺼짐
    실패 --> 꺼짐: 플래그 꺼짐
```

- 실패해도 이전 승인 버전의 결과를 지우지 않는다. 문답은 그 결과를 읽되 기준 승인 버전이 오래됐음을 근거에 적는다.
- 같은 프로젝트의 계산은 한 번에 하나다. 더 새 승인 버전의 계산이 이긴다.
- 계산은 확정 뒤 비동기로 돈다. 확정 흐름을 늦추거나 막지 않는다.
- 재시도 횟수와 간격은 정책으로 두며 값은 미확인이다.

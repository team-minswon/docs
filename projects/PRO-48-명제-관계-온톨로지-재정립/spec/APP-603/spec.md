# 사용자 이해와 근거 추적을 위한 회의 Summary

> **현재 상태** — 갱신: 2026-10-03 · 기준: heymoa-ai `origin/dev @ 7e88aa35`
>
> - **1단계는 대부분 설계대로 들어갔다.** 안건 경계 → 안건별 병렬 해석 → 결정 종합 구조가 들어갔다(PR #203 `305ebc77`). 2026-10-01 기본으로 켜졌다(#222 `19b4f551`). 2026-10-02에는 옛 요약 경로와 경로 스위치가 지워져 지금은 이 구조가 유일한 SUMMARY 경로다(#229 `32af993a`).
> - **다르게 들어간 것은 넷이다.** ① 손으로 짠 단위 실행기 대신 LangGraph(호출 흐름을 그래프로 짜는 라이브러리) 서브그래프가 돈다. ② 나뉜 안건의 조각 결론을 맞추는 대조 호출이 하나 늘었다(APP-781). ③ 회의 뒤 분석 전체가 그래프 하나로 바뀌었다. EVALUATION은 RELATIONS와 함께 돈다(APP-774·780). ④ 모델 출력이 틀리면 호출 전체가 아니라 틀린 항목만 버린다(APP-781).
> - **아직 안 들어간 것**: 운영 모델로 잰 Summary 시간 p95, 첫 시도 실패율, 두 번째 판정 계열의 비열등 판정(Linear APP-603 완료 기준 미체크). 2단계 새 필드(APP-606)와 표시(APP-607).
> - **폐기**: 「새 경로 스위치를 끄면 현행 경로로 돌아간다」. 옛 경로가 지워져 되돌아갈 곳이 없다(#229).
> - 관련 이슈: APP-603(이 문서), APP-774·APP-780·APP-781(그래프 전환·호출 출력 모양), APP-601(관계 다듬기), APP-602(평가 lane, 2026-09-14 취소), APP-606·APP-607(2단계)

> Summary를 다시 정의한다. 모든 명제를 줄여 담는 저장본이 아니다. 사용자가 회의의 안건·결정·실행 항목·미결 질문을 짧은 시간에 정확히 이해하도록 만든, 근거 있는 선택적 표현이다.
>
> 1단계는 server가 지금 받는 `SUMMARY` 결과 안에서 끝낸다. 모델이 안건 경계를 한 번 정하고, 안건별로 병렬 해석하고, 결정 종합으로 제목과 도입을 낸다. 명제가 수백 개여도 1분 안팎에 끝나는 것이 목표다(운영 모델 실측은 미확인). 관계 해석은 켜고 끌 수 있다.

- 이슈: [APP-603](https://linear.app/minswon/issue/APP-603)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI 문답·검색 구조 재정립](../../prd.md)
- 영향 서비스: `heymoa-ai`. 1단계는 `heymoa-server`·`heymoa-web`을 바꾸지 않는다. 2단계의 저장·확정·revision과 public REST는 APP-606, 표시는 APP-607이 맡는다.
- 계약 변경: 1단계 없음. 기존 `SUMMARY` callback 결과([`openapi3-ai.yml`](../../../../contracts/specs/openapi3-ai.yml)의 SUMMARY result)의 필드만 채운다. 2단계의 새 필드(coverage 판정·claim 근거·안건 객체)는 APP-606 설계 뒤 같은 파일에 반영한다.
- 근거 계약·결정: [계약 owner·source와 확정 순서](../../../../contracts/README.md), [프로젝트 기억 관계를 PostgreSQL에 둔다](../../../../adr/0021-graph-in-postgresql.md), [프로젝트 계약 제안](../../docs/contract.md), [상태와 전이](../../docs/state.md), [프로젝트 검증 시나리오](../../docs/qa.md), [회의 관계·담당·기한과 관찰 판정](../APP-601/spec.md)
- 읽은 문서(작성 당시): docs `docs/pro-48/proposition-relation-ontology @ d0a55c0`, `origin/main @ 9439695`
- 구현 대조(2026-10-03): heymoa-ai `origin/dev @ 7e88aa35`의 코드, `docs/issues/APP-603-agenda-summary/`(plan·review), `APP-774-lane-graph-integration/`, `APP-780-meeting-lane-graph/plan.md`, `APP-781-call-shapes/`, `docs/decisions/2026-10-01-dag-flows-use-langgraph.md`
- 실험 근거: heymoa-ai `exp/meeting-modules-dev`(시제품 `benchmarks/meeting_modules/`), 결과 보관 `lanes/meeting_modules`·`lanes/series_modules`, 판정 산출 `validate/`

이 문서의 코드 경로는 따로 적지 않으면 heymoa-ai `src/heymoa/` 아래다.

## 문제

> 이 절은 구현 전(2026-09) 상태다. 아래 심볼은 2026-10-02 #229(`32af993a`, APP-601)에서 모두 지워졌다.

구현 전 회의 Summary는 회의 하나를 모델 호출 한 번으로 요약했다. 명제가 많아지면 그 한 번이 감당하지 못했다. 주제를 나누는 기준도 입력만으로 정해지지 않았다.

| 옛 심볼 | 무엇이 문제였나 | 지금 |
|---|---|---|
| `application/services/meeting_clusters.py::build_clusters` | `BELONGS_TO`(안건 소속 관계)를 안건 소속으로 쓰고, 나머지 관계를 방향 없이 union-find(합집합 찾기)로 합쳤다. 관계 없는 명제는 마지막 묶음 하나에 모았다 | 삭제. 파일에는 명제 조회 `ClusterItems`만 남았다 |
| 같은 파일 `split_cluster` | 큰 묶음을 **모델 문단의 인용 집합**으로 나눴다. 기준이 모델 출력에 달려 같은 입력에서도 경계가 흔들렸다 | 삭제 |
| `infrastructure/rendering/meeting_summary.py::summary_content` | 명제가 인용한 발화만 모델에 싣고 회의 전체를 한 번에 요약했다 | 파일 삭제 |
| `application/services/meeting_generation.py::generate_regions` | `SUMMARY`를 `RELATIONS`와 같이 요청받을 때만 만들었다. 같은 요청의 `RELATIONS`가 실패하면 `SUMMARY`도 만들지 않았다 | 영역 흐름은 `infrastructure/agent/analysis/meeting_graph.py::LangGraphMeetingGeneration.generate_regions`로 옮겼다. RELATIONS 실패 시 SUMMARY를 닫는 규칙은 그대로다(`meeting_generation.py::close_summary`) |

### 실험으로 잰 사실

측정 조건부터 적는다.

- AMI(주제 구간과 사람 요약이 있는 공개 회의 데이터셋): 20회의, 세 회차.
- 우리 회의: 운영 명제(회의당 27~356개) 15회의, 한 회차.
- 요약 품질: 사람 요약 항목마다 yes/partial/no로 판정한 점수.
- 출처: 모두 heymoa-ai `exp/meeting-modules-dev`의 `lanes/meeting_modules`·`validate/`. 운영 기록 한 줄만 `meeting-analysis.yml` 주석이다.

| 측정 | 결과 |
|---|---|
| 명제 폭발(우리 회의, 같은 Codex 모델) | 현행 경로는 명제 80개 이상 14회의가 전부 `GENERATION_TIMEOUT`(RELATIONS 영역 제한 또는 분석 전체 제한)으로 실패했다. 안건별 병렬 경로는 15회의 모두 성공했다(단위 실패 0). Codex는 운영 모델보다 약 3배 느려 절대 시간은 운영과 다르다 |
| 운영 기록(`infrastructure/policies/meeting-analysis.yml` 주석) | 명제 317개 회의(09-15)는 운영에서 성공했다. 성공 run은 20초~1분 45초였다. 현행 경로는 큰 회의도 끝내지만 1분을 넘는다 |
| 회의 하나 처리 시간(AMI, 운영 모델) | 현행 경로 p50 35초·p95 59초로 1분 경계에 붙어 있다 |
| 관계로 주제를 묶을 때 | 관계를 뺀 묶기보다 군집 F가 세 회차 모두 2.4~4.7%p 낮다. 관계 종류를 하나 더할 때마다 낮아졌다 |
| 개수로 자른 주제(우리 회의 내용 판정) | 한 주제에 서로 다른 대상이 섞인 곳이 3회의에서 14곳. 평균 응집도 1.77/3 |
| 모델 안건 경계 대 개수 자르기(AMI 60회의) | Pk −0.10(50승 6패), 군집 F +6.1%p, 주제 수 7.4(정답 8.3). 우리 회의 블라인드 판정에서도 3회의 모두 선호, 섞임 6곳 대 14곳 |
| 안건별 병렬 경로(주제 상한 12) 대 현행 요약 품질 | sol −0.6%p [−2.1, +0.9](60회의), Claude 블라인드 −0.7%p [−1.7, +0.3]. 5%p 비열등 |
| 최종 조합(모델 안건 경계·상한 12·결정 종합) 대 현행 | sol −0.1%p [−2.2, +1.9](60회의), Claude 블라인드 −0.3%p [−1.6, +0.7]. 결정·할 일 항목만 떼면 Claude −1.9%p·sol −3.0%p로 조금 낮지만 구간이 0을 걸친다 |
| 결정 종합을 해석과 병렬로(해석 결론 없이 결정·할 일 명제만으로) | 현행 대비 +0.2%p [−1.4, +1.9](58회의). 시간 초과 단위가 있던 2회의는 판정에서 빠졌다 |
| 최종 조합의 안건 경계(AMI 세 회차) | Pk 0.236~0.253, WindowDiff 0.295~0.315(개수 자르기 0.390·0.418) |
| 최종 조합 시간(Codex, 동시 실행 16·종합 병렬) | AMI 회의 p50 64~71초. 우리 회의 15개는 p50 108초·p95 162초(명제 300개 이상 세 회의 111·149·162초), 단위 실패 0. 동시 실행 6일 때 우리 회의 p95는 304초였다. 운영 모델이 약 3배 빠르다는 비율로 운영 p95 1분 안쪽을 추정했지만, 운영 모델로 잰 적은 없다(2026-10-03에도 미측정, Linear APP-603) |
| 관계 해석 ON 대 OFF(같은 주제) | −0.2%p [−1.8, +1.5]. 차이 없음 |
| 첫 시도 실패율(순차 실행 26회, 단위 3,810개) | 0.03% |

### 결과물을 펼쳐 본 점검

AMI 1회의·우리 회의 2회의를 직접 읽었다.

- 상한 분할 조각이 따로 주제가 되어 AMI 안건 4개가 주제 7개로 보였다.
- 한두 명제짜리 자투리 주제가 나왔다.
- 조각 사이 모순이 나왔다. 한 조각의 결론이 다른 조각에서는 미결이었다.
- 안건 제목이 첫 명제를 따라 붙었다.
- 명제 356개 회의의 도입 결정이 25개였다.

### 결과물 전수 검토

AMI 20회의(두 경로)와 우리 회의 15회의를 다섯 비즈니스 목표로 원문과 대조했다.

- **문제 대부분은 요약 구조와 무관하다.** AMI 문제 136건 중 89%가 두 경로에 똑같이 있었고, 새 구조에만 있는 것은 7%였다.
- **우리 회의 문제의 69%는 입력 명제가 이미 틀린 것이다**(AMI 현행은 73%). 멘토 권유·원고 예시·남의 사례·시험 발화를 DECISION으로, 회의 진행 잡음을 ISSUE로, 할 일 담당을 "발화자·화자"로 적었다. 요약 구조로는 없어지지 않는다.
- **요약이 만든 문제는 우리 회의의 21%다.** 세 곳에 몰렸다. 원고 낭독 구간이 도입을 차지해 실제 결정이 빠졌다. 답이 나온 질문을 미결로 남겼다. 안건 조각 사이 결론이 충돌했다.
- 요약 손실 판정은 항목이 언급됐는지만 보고 방향은 보지 않아 이 문제들을 잡지 못했다.

내용 감사에서 나온 사실도 둘 적는다.

- 모델이 사용자에게 보이는 문장에 명제 번호(`(P1, P2)`)를 흘렸다(161개 중 42개).
- 요약 오류의 상당수(남의 사례·발표 원고 속 예시를 결정·할 일로 적음)는 명제 단계에서 이미 틀린 것이었다.

## 설계

### 제품 정의와 보존 경계

Summary는 회의 원문이나 명제 원장을 대체하는 정본이 아니다. 회의 단위 read model(읽기 전용 파생 화면 모델)이다. 네 질문에 답한다: 무엇을 논의했나, 무엇을 결정했나, 누가 무엇을 해야 하나, 무엇이 열려 있나.

- 생략할 수 있는 것: 반복, 잡담, 결론에 영향을 주지 않은 세부.
- 생략하거나 다른 항목으로 상쇄할 수 없는 것: 결정, 실행, 미결, 정정.
- 사실 문장은 관련 명제로 되짚을 수 있어야 한다.

### 회의 뒤 분석 안에서 Summary의 자리

> 설계 당시에는 영역을 손 루프로 차례로 돌렸다. 지금은 그래프 하나가 영역 셋을 의존이 허락하는 만큼 함께 돌린다(APP-774·780, `infrastructure/agent/analysis/meeting_graph.py`).

결론: 관계 해석이 꺼져 있으면(기본) RELATIONS·EVALUATION·SUMMARY 셋이 동시에 시작한다. 결과는 server 순서(RELATIONS → EVALUATION → SUMMARY)로 내보낸다. 마지막 `gate` 노드가 RELATIONS 실패를 SUMMARY에 같은 사유로 옮긴다.

```mermaid
flowchart LR
    ST["시작"] --> R["RELATIONS<br/>관계 다듬기 그래프"]
    ST --> E["EVALUATION<br/>회의 평가 호출"]
    ST --> SOFF["SUMMARY<br/>관계 해석 끔, 기본"]
    ST -. "관계 해석 켬일 때" .-> LANE["relations_lane<br/>RELATIONS 다음 SUMMARY"]
    R --> G["gate<br/>RELATIONS 실패면<br/>SUMMARY도 같은 사유로 닫음"]
    E --> G
    SOFF --> G
    LANE -.-> G
    G --> OUT["영역 순서대로 callback<br/>RELATIONS, EVALUATION, SUMMARY"]
```

- 관계 해석이 켜지면 RELATIONS → SUMMARY를 하위 그래프 `relations_lane` 하나로 묶는다. 평가가 오래 걸려도 요약이 평가를 기다리지 않게 하려는 것이다(`meeting_graph.py::_build_graph`).
- 관계 해석이 꺼진 경로에서 RELATIONS가 실패해도 SUMMARY는 끝까지 돈다. 결과는 `gate`가 버린다. 도중 취소는 하지 않았다(APP-780 plan 「하지 않은 것」).
- 끝난 영역은 stream writer로 흘려보내고, 바깥은 앞 영역이 모두 나올 때까지 붙잡았다가 순서대로 낸다(`LangGraphMeetingGeneration.generate_regions`).

### EVALUATION 처리

결론: EVALUATION은 Summary와 별개 영역으로 남았다. Summary 안으로 합치지 않았다.

- 원래 APP-603 이슈 본문에는 「별도 EVALUATION 결과를 만들지 않고 요약에 보존한다」는 항목이 있었다. 이 spec과 구현은 그 방향을 따르지 않았다. 지금 EVALUATION은 RELATIONS와 함께 도는 독립 영역이다(`meeting_generation.py::MeetingGeneration.generate_evaluation`).
- 평가 lane 고도화 이슈 APP-602는 2026-09-14 취소됐다(Linear). 그중 축별 관찰 기준을 고정하는 일은 APP-781이 「고정 루브릭」으로 구현했다. `evaluation.fixed_rubric: true`가 기본이고, 축은 DECISION_CLARITY·ACTION_SPECIFICITY·REMAINING_QUESTIONS 셋이다(`infrastructure/policies/meeting-analysis.yml`, #213 `269ae0d0`).
- 근거로 적힌 수치: Codex로 잰 35회의에서 관찰이 회의당 8.2 → 5.3개로 줄었다. 조언·사례가 할 일·결정으로 오른 것을 짚은 관찰은 4 → 12건으로 늘었다(같은 yml 주석).
- APP-602가 요구한 「담당·기한 결과를 읽어 관찰」은 아직 구현 안 됨. 평가가 관계와 함께 돌아 같은 run의 담당 매핑을 읽을 수 없다. APP-781 plan이 보류로 남겼다.

### 1단계: 지금 server에 들이는 구조

결론: Summary는 서브그래프 하나다. 경계 한 번 → 처리 단위마다 해석(병렬) → 나뉜 안건만 결론 대조 → 조립 순으로 돈다. 결정 종합은 해석과 동시에 돈다(`infrastructure/agent/analysis/agenda_graph.py::LangGraphAgendaSummarizer`).

```mermaid
flowchart LR
    I["요청 입력<br/>명제·발화"] --> B["segment<br/>안건 경계, 모델 호출 하나"]
    B --> P["안건 나누기<br/>짧은 구간 병합 · 상한 분할<br/>코드, 모델 호출 없음"]
    R["같은 run의 RELATIONS 결과"] -. "관계 해석 켬일 때만" .-> P
    P --> T["read<br/>처리 단위마다 모델 호출 하나<br/>Send로 병렬"]
    T --> GA["gather<br/>해석이 다 끝난 자리"]
    GA --> RC["reconcile<br/>나뉜 안건마다 대조 호출 하나"]
    GA --> SE["settle<br/>대조가 다 끝난 자리"]
    RC --> SE
    B --> S["synthesize<br/>결정 종합, 모델 호출 하나<br/>해석과 동시"]
    SE --> A["assemble<br/>SummaryResult 조립, 코드"]
    S --> A
    A --> CB["기존 SUMMARY callback<br/>clusters · paragraphs · headline · lead"]
```

각 단계를 표로 정리한다. 「구현」 열은 설계와 지금 코드의 차이다.

| 단계 | 하는 일 | 구현 |
|---|---|---|
| 안건 경계 | 명제를 첫 인용 발화 순으로 늘어놓는다. 모델을 한 번 불러 안건이 시작하는 명제 번호와 안건 제목을 받는다 | 그대로(`application/services/meeting_agendas.py::order_proposals`, `infrastructure/agent/analysis/agenda.py`, 프롬프트 `infrastructure/policies/prompts.yml`의 `meeting/agenda-segmentation`) |
| 짧은 구간 병합·상한 분할 | 하한보다 짧은 안건을 앞 안건에 붙인다. 상한을 넘는 안건은 해석의 처리 단위로만 고르게 나눈다 | 그대로, 값만 확정: 하한 3, 상한 12(`meeting-analysis.yml`의 `agenda_summary.min_agenda_proposals`·`max_unit_proposals`, `meeting_agendas.py::build_agendas`) |
| 안건별 해석 | 처리 단위마다 모델을 한 번씩 병렬로 부른다 | 병렬은 손 실행기가 아니라 LangGraph `Send`가 한다. 동시 실행 상한 16은 run config의 `max_concurrency`(`agenda_summary.max_concurrency`) |
| 결론 대조 | 나뉜 안건의 조각 결론에서 뒤 결론으로 바뀐 앞 결론을 뺀다 | **설계에 없던 단계.** APP-781이 더했다(#219 `c1d2966f`, `application/services/meeting_agenda_reconciliation.py`, 스위치 `agenda_summary.reconcile_split_conclusions: true`) |
| 결정 종합 | 도입 후보로 제목 한 줄과 최종 결정 목록을 받는다 | 그대로. 해석과 동시(`agenda_summary.synthesize_with_reading: true`), 도입 결정 상한 7(`max_lead_decisions`) |
| 조립 | 해석·대조·종합을 기존 `SummaryResult`로 맞춘다 | 그대로(`application/services/meeting_agenda_summary.py::build_summary`) |

#### 안건 경계

- 번호는 입력 번호만 받는다. 범위 밖 경계는 그 항목만 버리고 버린 수를 관측에 남긴다(`meeting_agenda_readings.py::validate_agenda_starts`, APP-603 plan 7단계 추가분). 설계의 「입력 번호만 enum으로 받는다」는 「틀린 항목만 버린다」로 바뀌었다.
- 제목은 첫 명제가 아니라 구간 전체에서 가장 많이 다룬 대상으로 짓는다.
- 안건 안의 하위 항목·예시·질의응답은 나누지 않는다는 지시로 과분할을 막는다. 하한 3으로 우리 회의 과분할이 67 → 27 안건으로 줄었다(`meeting-analysis.yml` 주석, 시제품 `benchmarks/meeting_modules/segmentation.py::model_segments`).
- 호출이 실패하거나 남는 경계가 없으면 개수로 자른 경계로 대신하고 원인을 남긴다(`agenda_graph.py::_segment_node`).

#### 짧은 구간 병합과 상한 분할

- 상한을 넘는 안건은 발화 순으로 고르게 나눈다. 14개는 12+2가 아니라 7+7이다.
- **안건은 나누지 않는다.** 한 안건은 `MeetingCluster` 하나이고 단락 하나다. 나뉘는 것은 해석 호출의 처리 단위(`AgendaUnit`)뿐이다.
- 두 값 모두 입력만으로 경계를 정하는 정책 값이다. 같은 입력이면 같은 출력이다.
- 관계와 안건 소속(`BELONGS_TO`)은 경계에 쓰지 않는다.

#### 안건별 해석

- 한 안건의 조각 해석은 안건 단락 하나로 합친다. 단락 제목은 안건 경계가 준 안건 제목이다.
- 미결로 적기 전에 회의 전체에서 답한 명제를 찾는다. 코드가 조립 단계에서 답이 나온 명제만 가리키는 미결 문장을 뺀다. 답의 근거는 결론 문장, 원장의 해결 표시(`resolves`)와 닫힘, 대응·설명 관계다(`meeting_agenda_summary.py::_drop_answered_open`).
- 조각 사이 결론 충돌: 설계는 「표시 검사가 잡는다」였다. 지금은 대조 호출이 해결한다(위 「결론 대조」). 대조가 실패하면 조각 결론을 그대로 합친다.
- 도입 결정 문장이 이미 말한 명제만 가리키는 안건 결론은 단락에서 뺀다(APP-781 #213. 문장 862 → 743, 요약 손실 비열등. 측정은 Codex 1회차).
- 사용자 문장에 내부 용어("묶음", "명제")와 대체 주어("발화자·화자·상대방·참석자")를 쓰지 않는다. 대체 주어는 코드도 지운다(`meeting_agenda_readings.py::display_text`).
- 근거는 그 안건의 명제 번호만 받는다. 사용자에게 보이는 문장의 명제 번호는 코드가 지운다(`infrastructure/agent/analysis/agenda.py::_strip_labels`. 시제품의 `cluster_reading.py::strip_labels`를 옮김).
- 실패한 단위는 명제를 발화 순으로 늘어놓은 대체 결과로 채우고 원인을 남긴다(`meeting_agenda_readings.py::build_fallback_reading`, `agenda_graph.py::_attempt`). 시제품의 `units.py::run_units`에 해당하는 손 실행기는 만들었다가 지웠다(APP-603 plan 3·7단계).

#### 결정 종합

- 결정·할 일 명제를 모아 모델을 한 번 불러 제목 한 줄과 최종 결정 목록을 낸다. 같은 대상이 부딪치면 회의 뒤쪽 명제를 쓴다.
- 해석 결론을 기다리지 않고 안건 해석과 **동시에** 돈다. 해석 뒤에 돌린 것과 품질이 같았다(+0.2%p).
- 결정 목록의 근거 명제는 그 명제가 속한 안건 순번으로 옮겨 기존 `headline`·`lead`를 채운다.
- lead에 싣는 결정은 정책 상한 7을 넘지 않는다. 나머지는 안건 단락에 남는다. 큰 회의에서 결정이 25개까지 나왔기 때문이다.
- 품질을 올리는 단계가 아니라 결과 모양을 채우는 단계다.
- 도입 후보는 명제 수가 아니라 합의 신호로 고른다(`application/services/meeting_lead_candidates.py::lead_candidates`). 신호는 둘이다. 다른 사람이 그 자리에서 받았는가, 같은 안건에서 신호가 있는 할 일이 뒤따르는가. 한 사람이 이어 읽은 원고 속 결정은 빠진다.
- **설계와 다른 점: 할 일은 거르지 않는다.** 35회의 실측에서 짧은 팀 회의의 실제 할 일을 버렸기 때문이다. 거르기 스위치(`agenda_summary.screen_lead_candidates`)는 plan 8단계 실행 때 기본 끔이었다가, 할 일을 빼고 결정만 거르도록 고친 뒤 #222에서 켬이 됐다.
- 회의 진행(장비·화면·파일 공유·일정 조율) 결정은 목록에 넣지 않는다. 코드 규칙이 아니라 프롬프트 지시다(`prompts.yml`의 `meeting/decision-synthesis`).

#### 관계 해석 스위치

- 켜면 같은 요청의 `RELATIONS` 결과 중 두 끝점이 한 안건 안에 있는 관계를 그 안건의 해석 입력과 `MeetingCluster.relations`에 싣는다. 끄면 싣지 않는다.
- 안건 경계는 두 경우 같다.
- 요약 품질 차이가 없어 기본값은 끔이다.
- 스위치는 설정 하나 `MEETING_SUMMARY_RELATIONS_ENABLED`다(`infrastructure/config/settings.py`). 조립은 `infrastructure/container/analysis_lanes.py::build_meeting_analysis`가 한다. 설계의 `container/lanes.py`에서 APP-774(#215)가 분리했다.
- 켜면 SUMMARY가 RELATIONS 뒤에 돈다. 끄면 셋이 함께 시작한다(위 영역 그래프).

#### 기존 결과 모양 유지

결론: 결과 모양은 그대로다. 계약 변경이 없다.

| 결과 칸 | 무엇이 채우나 |
|---|---|
| `clusters` | 안건마다 `MeetingCluster`(members·relations·signals) 하나 |
| `paragraphs` | 안건마다 하나. topic = 안건 제목, sentences, open |
| `headline`·`lead` | 결정 종합. 종합이 없으면 안건 제목과 해석 결론으로 코드가 채운다 |
| 결정·실행·이슈 자리(`DecisionSlot` 등) | 지금처럼 코드 |
| `MeetingCluster.agenda` | 실시간 lane의 AGENDA 명제가 한 안건 안에 있으면 그것을 가리킨다 |

- server 검증도 그대로 지킨다. 주제의 관계 키는 같은 run의 `RELATIONS` 결과 안에만 둔다. 참조·인용은 입력 범위 안에만 둔다.
- ai 쪽에서는 `application/dto/meeting_analysis/summary.py::SummaryResult.__post_init__`과 `SummaryParagraph.require_within`이 같은 불변식을 검사한다.

#### 요청 흐름과 server 규칙 유지

- `SUMMARY`는 지금처럼 `RELATIONS`와 같이 요청받는다. 같이 오지 않으면 오류다(`meeting_generation.py::require_relations`).
- server는 `RELATIONS` 결과 없는 SUMMARY 성공을 거절한다(`MeetingReviewSummaryFactory`). RELATIONS가 실패한 callback은 분석 실패로 본다(`ReceiveMeetingAnalysisCallbackService`). 두 규칙은 APP-603 plan의 계약 검토가 server 코드에서 확인했다. 이 갱신에서 server를 다시 읽지는 않았다.
- 그래서 RELATIONS가 실패하면 SUMMARY도 같은 사유로 닫는다(`meeting_generation.py::close_summary`, `meeting_graph.py::_gate_node`).
- 관계 끔 경로는 RELATIONS와 **동시에** 시작한다. 분석 전체 시간은 두 영역의 합이 아니라 긴 쪽이 된다. 설계는 이 일을 `generate_regions` 안에서 하려 했다. 지금은 영역 그래프가 한다.

#### 시간 예산

- Summary 시간 = 안건 경계 한 번 + (가장 느린 해석·대조 경로와 결정 종합 중 긴 쪽).
- 처리 단위 수가 동시 실행 수를 넘으면 나눠 기다린다. 그래서 동시 실행 수는 큰 회의의 단위 수를 덮게 잡는다(16).
- 단위 시간 상한은 **90초**다. 설계·plan의 60초에서 APP-780이 올렸다. 시도 하나의 상한(호출 자리별 `timeout_seconds: 60`)보다 길어야 재시도가 설 자리가 있기 때문이다. 정책이 이것을 기동 때 검사한다(`application/policies/meeting_analysis.py`).
- 동시 실행 상한의 자리를 얻은 뒤에 노드가 시작하므로 기다린 시간은 단위 시간에 들지 않는다(`docs/decisions/2026-10-01-dag-flows-use-langgraph.md`).
- 시간 초과 단위는 대체 결과로 채워 전체를 붙잡지 않는다.
- 바깥에는 분석 한 판 전체 기한 300초가 있다(`meeting-analysis.yml`의 `run_timeout_seconds`, APP-735).

### 1단계 실패 처리: 항목 → 단위 → 영역

결론: 실패는 가장 작은 단위에서 멈춘다. 틀린 항목은 항목만, 실패한 호출은 그 단위만 대체한다. 영역 실패는 조립이 불변식에 걸릴 때뿐이다.

```mermaid
stateDiagram-v2
    state "모델 호출" as Call
    state "항목 검사" as Check
    state "항목 버림" as Drop
    state "단위 성공" as UnitOk
    state "단위 대체 결과" as Fallback
    state "조립" as Assemble
    state "영역 성공" as RegionOk
    state "영역 실패" as RegionFail
    [*] --> Call
    Call --> Check: 응답 받음
    Call --> Fallback: 시간 초과, 호출 실패, 출력 검증 실패
    Check --> Drop: 범위 밖 번호, 근거 빈 문장
    Drop --> Check: 다음 항목
    Check --> UnitOk: 남은 항목 있음
    Check --> Fallback: 남은 항목 없음
    UnitOk --> Assemble
    Fallback --> Assemble: 사유 코드 기록
    Assemble --> RegionOk: 불변식 통과
    Assemble --> RegionFail: 불변식 위반
    RegionOk --> [*]
    RegionFail --> [*]
```

- 항목 단위 버림은 「터지지 않는 구조」라는 사용자 지시로 들어갔다(APP-603 plan 7단계 추가분, APP-781). 근거 칸 `minItems`를 빼고, 범위 밖 경계·근거 번호와 근거가 빈 문장을 하나씩 버린다. 버린 수는 단계별로 관측한다(`AgendaSummary.dropped`).
- 단위 대체 사유는 다섯 코드다(`application/dto/meeting_analysis/agenda.py::UnitFailure`, `meeting_agenda_readings.py::to_unit_failure`).

| 코드 | 언제 |
|---|---|
| `GENERATION_TIMEOUT` | 단위 시간 상한 초과 |
| `INPUT_TOO_LARGE` | 입력 상한 초과 |
| `REFERENCE_OUT_OF_RANGE` | 근거 번호가 입력 범위 밖 |
| `INVALID_OUTPUT` | 구조화 출력이 스키마를 어기거나 읽히지 않음 |
| `GENERATION_FAILED` | 그 밖의 호출 실패 |

- 단위 실패 처리는 LangGraph의 노드 오류 처리기 대신 노드 안의 `asyncio.timeout`과 예외 포착으로 한다. LangGraph 1.2.9의 `add_node(error_handler=)`는 한 단계에 태스크가 여럿이면 처리기를 거치지 않고 run 전체를 끝내기 때문이다(`docs/decisions/2026-10-01-dag-flows-use-langgraph.md`).

### 2단계: 새 필드가 필요한 것

**아직 구현 안 됨**(APP-606 선행).

기존 결과에는 다음을 담을 필드가 없다.

- 필수 정보 단위별 보존 판정(coverage)
- 문장 → 명제·관계·발화 근거(claim)
- 새 안건 객체의 저장
- 회의 사이 선후·연관 선

APP-606이 저장·확정·stale 계약을 정한 뒤 `openapi3-ai.yml`의 SUMMARY 구간에 선택 필드로 더한다. 안건과 Summary 문장은 revision을 가진 파생 projection(원본에서 다시 만들 수 있는 읽기용 결과)이다. 명제나 승인 지식으로 승격하지 않는다.

### 평가와 채택

평가는 둘로 잰다. 사람 요약 항목이 보존됐는가. 사람 주제 구간과 경계가 맞는가(Pk·WindowDiff).

- 판정자는 계열 둘 이상(Codex sol, Claude)이다.
- 두 요약을 한 세션이 나란히 보지 않도록 블라인드·독립으로 판정한다. 한 세션이 나란히 판정하면 동률로 끌려가 구간이 좁아졌다.
- 채택 조건은 넷을 모두 넘는 것이다: 세 회차 재현, 회의 앞·뒤 절반 분할, 사전 기각선 5%p 비열등(95% 구간 하한), 첫 시도 실패 1% 이하.
- AMI는 정답이 연속 구간이라 개수 자르기에 유리하다. 그래서 우리 회의의 블라인드 내용 판정으로 교차 확인한다.
- 기존 full-transcript LLM Summary는 비교군일 뿐 정답이 아니다.

제품 코드로 다시 잰 기록(APP-603 plan 8단계 실행 기록, 2026-10-01):

- AMI 20·우리 회의 15를 도입 후보 거르기 켬·끔 네 회차로 돌렸다.
- 전체 손실은 두 조건 모두 5%p 비열등이었다. 표시 검사 넷은 0이었다.
- 렌더러·표시 검사는 커밋하지 않는 실행기(`validate/app603-product/driver/`)로 돌렸다. `benchmarks/`로 옮기는 일은 APP-781로 넘겼다(APP-603 review 1회차 B1).
- 운영 모델 시간 p95·첫 시도 실패율·두 번째 계열 판정은 미확인(Linear APP-603 완료 기준 미체크).

### 변경 경로와 소유권

설계 당시 표를 지금 코드로 바꿨다.

| 레이어 | 지금 경로·심볼 | 1단계 책임 | 설계와 차이 |
|---|---|---|---|
| application service | `application/services/meeting_agendas.py` | 모델 경계를 받는 안건 나누기, 짧은 구간 병합, 상한 분할 | 설계는 `meeting_clusters.py`를 고칠 계획이었다. 새 파일로 냈고 옛 군집 코드는 지웠다 |
| application service | `meeting_agenda_readings.py`·`meeting_agenda_reconciliation.py`·`meeting_lead_candidates.py`·`meeting_agenda_summary.py` | 번호 되돌리기·대체 결과·사유 분류, 조각 결론 대조, 도입 후보, 조립. 모두 모델을 부르지 않는 순수 함수 | 대조 파일은 APP-781 추가 |
| application service | (없음) | 병렬 단위 실행기 | **폐기** — LangGraph `Send`와 `max_concurrency`가 같은 일을 한다(APP-603 plan 7단계, `meeting_units.py` 삭제) |
| application service | `application/services/meeting_generation.py::MeetingGeneration`, `AgendaRoute` | 영역 단계 하나씩을 한 판 기한 안에서 실행하고 사유 코드로 옮긴다 | 경로 둘 중 고르기는 **폐기** — 안건 경로 하나뿐이다(#229) |
| port | `application/interfaces/meeting_analysis.py::AgendaSummarizer`, `MeetingRegionGeneration` | application이 부르는 것은 「안건 요약 한 번」 하나 | 설계의 「호출 셋을 port로」는 모델 호출 넷의 모양(`AgendaSummaryGenerator`)을 그래프 쪽으로 옮기는 것으로 바뀌었다 |
| infrastructure agent | `infrastructure/agent/analysis/agenda_graph.py` | 안건 요약 서브그래프 | 설계에 없음(plan 7단계) |
| infrastructure agent | `infrastructure/agent/analysis/meeting_graph.py` | 회의 뒤 분석 영역 그래프 | 설계에 없음(APP-780) |
| infrastructure agent | `infrastructure/agent/analysis/agenda.py`, `infrastructure/policies/prompts.yml` | 프롬프트 넷(경계·해석·종합·대조), 스키마, 파싱, 명제 번호 제거 | 프롬프트 셋 → 넷 |
| policy | `infrastructure/policies/meeting-analysis.yml`의 `agenda_summary` 절과 호출 자리 넷 | 하한 3·상한 12·단위 시간 90·동시 16·종합 병렬·도입 상한 7·거르기 켬·대조 켬 | 단위 시간 60 → 90 |
| container | `infrastructure/container/analysis_lanes.py::build_meeting_analysis` | 관계 해석 스위치에 따라 그래프 조립 | 파일 이름 `lanes.py` → `analysis_lanes.py`(APP-774 #215), 새 경로 스위치 없음 |
| observability | `infrastructure/observability/meeting_analysis.py::report_agenda_summary` | 단계별 단위 수·대체 사유·버린 항목 수·대조가 뺀 결론 수 | 그대로 |
| tests/eval | `tests/unit/infrastructure/agent/meeting_analysis/test_agenda_graph.py`, `tests/unit/application/meeting_analysis/test_meeting_agendas.py` 등, `benchmarks/meeting/run.py` | 불변식·실패 주입·같은 입력의 현행 대비 비교 | 현행 대비 비교는 옛 경로 삭제 뒤 벤치마크에서도 할 수 없다(미확인) |

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 현행처럼 회의 전체를 모델 호출 한 번으로 요약 | 호출 하나의 시간이 명제 수에 비례한다. 운영에서 큰 회의는 1분 45초까지 걸렸고, AMI에서도 운영 모델 p95 59초로 1분 경계에 붙어 있다. 같은 Codex 모델로는 명제 80개 이상 우리 회의 14개가 전부 시간 제한에 걸렸다. **지금은 코드에서 지워졌다(#229)** |
| 관계(실시간 또는 RELATIONS)로 union-find 해 주제를 묶는다 | 세 회차 모두 군집 F가 떨어졌고 관계 종류를 더할 때마다 낮아졌다. 관계 호출과 해석 단위가 두 배가 된다 |
| 명제 개수로 주제를 자른다(12개·20개) | AMI처럼 주제가 연속 구간이면 점수가 나온다. 하지만 우리 회의에서는 안건 한가운데를 잘라 섞임이 모델 경계의 두 배였다. AMI에서도 모델 경계에 Pk 50승 6패로 졌다. 경계 호출 실패 때의 대체로만 쓴다 |
| 글자 2-gram TextTiling으로 경계를 정한다 | 모델 호출이 없지만 모든 창 크기에서 개수 자르기보다도 Pk가 나빴다(0.43~0.56 대 0.39). 말투가 바뀌는 곳을 경계로 잡는다 |
| 결론 문장 중 결정·할 일을 인용하지 않은 것을 설명으로 내린다 | 요약 품질 차이가 −0.1%p로 효과가 없었다. 판정은 결론·설명을 구분하지 않고 읽는다 |
| 저장 전 관계 정리(한 쌍 한 종류·방향 고정) | 운영 명제 관계 2,116개에서 21%를 줄이지만 주제 묶기와 관계 정답 비율은 그대로였다 |
| RELATIONS가 실패해도 SUMMARY만 성공으로 보낸다 | server가 RELATIONS 없는 SUMMARY 성공을 거절하고 그 callback을 분석 실패로 본다. server 변경 없이는 안 된다 |
| 실시간 lane의 관계를 회의 뒤 Summary 입력으로 읽는다 | 회의 뒤에 실시간 관계를 읽는 server 경로가 계약에 없다. 1단계는 같은 run의 RELATIONS 결과만 쓴다. 지금 RELATIONS 자체가 heymoa-ai DB의 실시간 관계 원장 초안을 이어받아 다듬으므로 간접으로는 읽는 셈이다(APP-601 #229) |
| 한 회의마다 Leiden community로 주제를 정한다 | 짧은 회의의 topology(연결 모양)를 의미로 승격하고 작은 입력 변화에 흔들린다. 직접 비교한 기록은 없다(Linear APP-603 「안 하는 것」) |
| Summary의 단일 품질 점수로 채택 | 읽기 좋은 문장이 결정 누락을 상쇄해 필수 실패를 감춘다 |
| 판정 모델을 늘려 신뢰도를 올린다 | 판정 모델의 오류는 서로 상관돼 있다. 블라인드·독립 판정과 판정 계열 둘이 먼저다 |
| 손으로 짠 병렬 단위 실행기 | 구현 중 폐기. 호출이 여럿이거나 병렬·분기가 있는 흐름은 LangGraph로 짠다는 사용자 결정(2026-10-01, `docs/decisions/2026-10-01-dag-flows-use-langgraph.md`) |
| 조각 결론 충돌을 표시 검사로만 잡는다 | 구현 뒤 바뀜. 나뉜 안건(우리 회의의 32~39%)의 조각이 서로를 못 보고 같은 대상에 다른 결론을 냈다. 나뉜 안건에만 대조 호출을 하나 더한다(APP-781 #219, `meeting-analysis.yml` 주석) |

## 범위 밖

| 항목 | 이유 | 2026-10-03 상태 |
|---|---|---|
| 회의 사이 선후·연관 선과 프로젝트 줄기 | 우리 회의 연결 판정 36건 중 5건이 틀렸고 "해결" 판정은 3건 모두 틀렸다. 판정 모델과 독립된 정답(AMI 시리즈, MeetingBank 전체)부터 세워야 하고 담을 필드도 없다 | APP-604·APP-606. 미구현 |
| 명제 운명(승계·완료·해결)을 projectRelations로 내는 일 | 현행 경로를 그대로 둔다 | 미확인 |
| RELATIONS 영역의 명제 폭발 대응 | 우리 회의 명제 80개 이상에서 현행 실패의 대부분은 RELATIONS 영역 시간 제한이었다. server가 RELATIONS 성공을 SUMMARY의 전제로 두므로 관계 lane도 같은 방식으로 나눠야 한다 | APP-601이 들였다(#229 `32af993a`). 한 번 호출 대신 원장 초안을 부모 관계 덩어리별로 다듬는 그래프다(`infrastructure/agent/analysis/relation_refinement_graph.py`). 커밋 기록상 초안이 빈 동안 회의 뒤 호출 6~36회·29~139초(Codex 구독). 운영 모델 시간은 미확인 |
| 실시간 lane의 명제 분류(APP-600 후속) | 전수 검토 문제의 약 70%가 여기서 온다. DECISION을 참석 팀의 합의로 좁히고(멘토·외부 권고, 낭독 원고, 남의 사례, 시험 발화 제외), 회의 진행 발화를 ISSUE·DECISION으로 만들지 않고, 할 일 담당을 대체 주어로 쓰지 않는다. 요약 품질의 천장이 이 분류라 사용자가 체감하는 품질을 올리려면 이것이 먼저다 | 실시간 lane 프롬프트에 회의 진행 안내를 명제로 만들지 말라는 지시가 있다(`prompts.yml`의 `live/context`·`live/precision`). 이 항목 전체의 완료 여부는 미확인 |
| 2단계 새 필드의 server 저장·확정·stale·재시도와 public REST | — | APP-606. 미구현 |
| 화면 | — | APP-607. 미구현 |
| 원문 전체 재생성, 안건의 영구 식별자 안정성 | — | 미구현 |

## 실패와 되돌리기

### 실패

- 안건 경계 호출이 실패하면 개수 자르기로 대신한다.
- 안건 해석 단위가 실패하면 그 단위만 대체 결과로 채운다.
- 결론 대조가 실패하면 조각 결론을 그대로 합친다.
- 결정 종합이 실패하면 headline·lead를 안건 제목과 결론에서 코드가 채운다.
- 어느 경우든 원인을 사유 코드(위 표)로 남긴다.
- 대체 결과가 들어간 단위 수는 **관측에만** 남는다(`report_agenda_summary`의 `agenda_fallback` ÷ `agenda_unit`). 설계는 「결과와 관측에 함께」였지만 callback 결과에는 담을 필드가 없다. 대체돼도 SUMMARY 영역은 성공이라 영역 지표에는 안 보인다.
- 성공처럼 보이는 빈 Summary는 내지 않는다.

### 되돌리기

**설계와 다름.** 「새 경로를 끄면 현행 SUMMARY 경로로 돌아간다」는 **폐기**됐다. 경로 스위치 `MEETING_AGENDA_SUMMARY_ENABLED`와 옛 경로를 #229(APP-601)에서 함께 지웠다. 지금 남은 스위치는 이것뿐이다.

| 스위치 | 기본 | 끄면 |
|---|---|---|
| `MEETING_SUMMARY_RELATIONS_ENABLED`(설정) | 끔 | — (켜면 관계를 해석에 싣고 SUMMARY가 RELATIONS 뒤로) |
| `agenda_summary.reconcile_split_conclusions`(정책) | 켬 | 조각 결론을 대조 없이 합친다 |
| `agenda_summary.screen_lead_candidates`(정책) | 켬 | 합의 신호로 도입 결정을 거르지 않는다. 대체 비율이 늘거나 도입 후보 수가 급변할 때만 끈다(yml 주석) |
| `agenda_summary.synthesize_with_reading`(정책) | 켬 | 종합이 대조 뒤에 선다 |

- 안건 경로 자체를 되돌리려면 코드 revert가 필요하다. 영향 범위는 미확인.
- 결과는 파생 데이터라 되돌릴 때 지울 것이 없다. server와 web은 바뀌지 않았으므로 되돌림 순서도 없다.

### 감지

다음을 본다: 영역 실패율과 사유, 단계별 대체 결과 단위 비율, 버린 출력 항목 수, 대조가 뺀 결론 수(`agenda_changed_conclusion`), 회의당 Summary 시간 분포, 안건 수와 안건 크기 분포. 설계의 「새 경로와 현행 경로로 나눠 본다」는 옛 경로가 없어져 할 수 없다.

## 열린 질문

설계 질문은 닫혔다. 남은 것은 측정이다(Linear APP-603 완료 기준).

- 운영 모델(게이트웨이)로 AMI 20회의와 우리 회의 15회의의 Summary 시간 p95. 미측정. 넘으면 동시 실행 수부터 조정한다(APP-603 plan 「마지막 관문」).
- 같은 측정의 첫 시도 실패율. 미측정.
- 두 번째 모델 계열의 품질 비열등 판정. 결정·할 일만 따로 본 품질은 구간이 넓어 아직 미판정.

## 성공 기준

상태 표시: ✅ 확인 · ⏳ 미측정 · ✖ 폐기. 근거를 괄호에 적었다.

- ✅ server·web 코드와 계약을 바꾸지 않고, 새 경로가 기존 `SUMMARY` callback 결과를 내며 server 검증을 통과한다(짝 검사 35 passed, #222 커밋 기록).
- ✅ 관계 해석 스위치를 켜고 끌 수 있고, 두 경우 안건 경계가 같다(`agenda_graph.py::_segment_node`는 관계를 경계에 쓰지 않는다).
- ✖ 새 경로 스위치를 끄면 현행 SUMMARY 경로로 돌아간다 — 폐기. 옛 경로와 스위치가 삭제됐다(#229).
- ✅ 관계 끔 경로의 SUMMARY가 RELATIONS와 동시에 돌고, RELATIONS가 실패하면 SUMMARY도 같은 사유로 닫힌다(`meeting_graph.py`).
- ⏳ 명제가 수백 개인 회의에서도 처리 단위 하나의 명제 수가 상한을 넘지 않고, Summary가 시간 제한 안에 끝난다. 상한은 코드가 보장한다. 운영 모델 시간은 미측정.
- ⏳ 회의 하나의 Summary 시간이 운영 모델에서 1분 안팎이다(AMI 20회의와 우리 회의 15회의, p95로 잰다).
- ⏳ 안건 경계·안건 해석·결정 종합 단위의 첫 시도 실패율이 1% 이하이고, 실패 단위는 대체 결과와 원인으로 남는다. 대체·원인 기록은 구현됐다. 운영 실패율은 미측정.
- ⏳ 채택한 경로의 요약 손실이 현행 대비 5%p 비열등이다. 두 판정 계열, 세 회차, 절반 분할에서 같은 결론이다. 제품 코드 재측정은 비열등이었다(plan 8단계). 두 번째 계열 판정은 남았다.
- ⏳ 결정·할 일 항목만 떼어 본 요약 손실도 현행 대비 5%p 비열등이다. 아직 미판정.
- ✅ 사용자에게 보이는 문장에 명제 번호, "발화자·화자·상대방·참석자" 같은 대체 주어, "묶음·명제" 같은 내부 용어가 나오지 않는다(표시 검사 0, plan 8단계. 코드 `_strip_labels`·`display_text`).
- ✅ 결과물 전수 검토(다섯 비즈니스 목표, 원문 대조)에서 요약 단계가 만든 문제가 현행 경로보다 많지 않고, 도입이 회의의 실제 결정을 대표한다. 지표가 통과해도 이 검토가 나쁘면 채택하지 않는다(plan 8단계 실행 기록. 운영 모델 결과물로 다시 읽는 일은 미측정).
- ✅ 안건 하나가 단락 하나이고, 단락 제목이 안건 경계가 준 제목이며, 명제 한두 개짜리 자투리 단락이 없다(하한 3, `meeting_agendas.py`).
- ✅ 한 명제가 한 단락에서 결론이면서 다른 단락에서 미결로 나오지 않는다(`_drop_answered_open`, 결론 대조).
- ✅ lead의 결정 수가 정책 상한 이하다(`max_lead_decisions: 7`).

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
- 2026-10-03 갱신은 구현 대조 작업 지시에 따라 「현재 상태」 블록과 상태 표시를 예외로 더했다.
-->

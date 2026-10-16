# 회의 뒤 분석 RELATIONS 구조

> RELATIONS 영역의 서로 기다릴 필요 없는 세 갈래를 나란히 돌리고, 실시간 분류가 이미 산 명제 임베딩을 다시 쓰며, 단계별 시간을 남긴다. 끝나면 RELATIONS 시간은 가장 긴 갈래(관계 다듬기) 하나가 정하고, 명제 임베딩을 회의마다 다시 사지 않으며, 다듬기 전 구간이 무엇에 쓰이는지 운영 로그로 보인다.

> **현재 상태** (갱신: 2026-10-07): 명제 임베딩 재사용은 dev 에 남아 있다(`project_knowledge_dao.py` 의 `_proposal_vectors`). 세 갈래 병렬 그래프와 단계 시간 로그는 [APP-922](../APP-922/spec.md)(dev `9559bdfe`, 10-06)가 회의 뒤 다듬기를 지우고 RELATIONS 를 프로젝트 대비만 남기면서 코드에서 사라졌다. 아래 설계와 성공 기준은 10-03 병합 때의 것이다. 자세한 것은 [구현 기록](#구현-기록).

- 이슈: [APP-856](https://linear.app/minswon/issue/APP-856)
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: heymoa-ai [ADR 2026-10-01 DAG 흐름은 LangGraph로](https://github.com/team-minswon/heymoa-ai/blob/dev/docs/decisions/2026-10-01-dag-flows-use-langgraph.md)
- 읽은 문서: docs `origin/docs/pro-48/project-registration` · heymoa-ai `dev @ 6268d1cf` · 앞선 설계 docs `docs/app-847/relations-latency @ 6e8c3bf`(3~5절)

## 문제

### 실측

운영 run `0RT30P5QR34N8`(10-03, 명제 430 · 프로젝트 항목 815, 전체 265초)의 RELATIONS 구간이다. 출처는 Grafana Loki 로그 타임스탬프다.

| RELATIONS 구간 | 시간 | 비고 |
|---|---|---|
| 첫 다듬기 호출 전 | 52초 | 로그가 없어 무엇인지 모른다 |
| 관계 다듬기(호출 56번)·연결 | 약 70초 | |
| 담당 전 공백 | 15초 | 로그가 없다 |
| 담당·기한 | 2.3초 | 다듬기 결과를 읽지 않는다 |
| 프로젝트 후보 모으기 | 117초 → APP-847 뒤 합성 데이터 5초(운영 예상 약 11초) | 다듬기 결과를 읽지 않는다 |
| └ 명제 임베딩 구매 | 5.0초(430개) | 실시간 분류가 이미 산 임베딩 |
| 프로젝트 관계 호출 | 7.5초 | 후보 모으기 뒤 |

### 코드에서 확인한 사실

- 세 단계는 `generate_relations_drafts`(`application/services/meeting_relations_generation.py`)에서 `await`로 차례로 돈다. 담당·기한은 발화 창(`select_assignment_windows`)을, 후보 모으기는 현재 명제(`inputs.current_items`)와 프로젝트 색인을 읽고, 둘 다 다듬기 결과를 읽지 않는다.
- 담당·기한과 프로젝트 대비의 실패는 선택 결과로 격리돼(`_report_optional_failure`) 관계 결과를 날리지 않는다.
- 회의 명제 임베딩은 `PgProjectKnowledgeIndex.measure_eligible`(APP-847)이 질의 문자열을 받아 매번 새로 산다. 실시간 분류는 같은 명제의 임베딩을 `candidate_index.embedding`에 저장하고, 실시간 lane의 `measure_related`(`infrastructure/persistence/search/proposal_index.py`)는 그 저장본을 쓴다.
- 회의 입력의 명제 id와 `candidate_index.candidate_id`는 둘 다 서버 `proposalId`다(`presentation/schemas/meeting_input.py`, `infrastructure/server/schemas/live.py`).
- 다듬기 그래프(`infrastructure/agent/analysis/relation_refinement_graph.py`)는 노드 넷(`inherit`·`plan`·`link`·`assemble`)이고 단계 시간을 남기지 않는다.

## 설계

### 1. 세 갈래 병렬

```mermaid
flowchart LR
    S[RELATIONS 시작] --> R[관계 다듬기·연결]
    S --> A[담당·기한 생성]
    S --> C[프로젝트 후보 모으기]
    C --> P[프로젝트 관계 호출]
    R --> E[초안 합치기]
    A --> E
    P --> E
```

- 세 갈래를 LangGraph 그래프로 동시에 시작한다(ADR 2026-10-01). 그래프는 `infrastructure/agent/analysis/`의 port 뒤에 두고, 노드는 application의 갈래 함수와 port만 부른다.
- 선택 결과 격리는 그대로다. 관계 다듬기 실패만 영역 실패다.
- 동시 한도는 기존 연결 예산과 각 호출의 동시 상한을 그대로 쓴다. 새 정책 값을 만들지 않는다.

### 2. 명제 임베딩 재사용

- 회의 전용 측정(`measure_eligible`)이 질의 문자열 대신 명제 참조(id·revision)와 문장을 받는다. 채팅의 `measure_axes`는 문자열 그대로다. `candidate_index`라는 DB 이름은 어댑터 안에만 둔다.
- 어댑터는 `candidate_index`에서 id·revision·문장·임베딩 모델(`embedding_model`)이 모두 같고 임베딩이 있는 행을 쓰고, 아니면 그 명제만 새로 산다(검토 화면에서 문장이 바뀌면 옛 임베딩을 쓰지 않는다. 실시간 색인의 `_SAVE_CANDIDATE_EMBEDDING`과 같은 문장 일치 규칙).
- 저장본을 못 찾아도 결과는 같다(새로 사는 지금 동작으로 물러난다). 모델을 바꾸면 옛 모델의 저장본을 쓰지 않는다.
- 섞인 경우(저장본·새로 산 것)에도 벡터 i 는 명제 i 의 것이다. 구현은 `PgProjectKnowledgeIndex._proposal_vectors`.

### 3. 단계 시간 로그

- 다듬기 그래프는 자기 노드 넷의 시간을, RELATIONS 그래프는 갈래 셋의 시간을 회의 하나당 로그 한 줄씩 남긴다. 두 그래프가 따로 돌아 한 줄로 합치려면 시간을 나르는 통로가 따로 필요해 두 줄로 둔다.
- 관측은 `infrastructure/observability/`의 observer가 그린다(관측 규칙의 보고 → observer).
- 노드 구간은 state 가 아니라 실행마다 여는 수집기(`observability/step_timing.py`)에 모은다. 그래프가 실패하거나 취소돼도 끝난 단계의 시간을 남긴다 — 느린 다듬기가 실패할 때가 시간이 가장 필요한 때다(피어 리뷰 1회차).
- 팬아웃 노드(`link`)는 합이 아니라 첫 시작부터 마지막 끝까지를 단계 시간으로 본다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 손으로 짠 `asyncio.gather` 병렬 | 호출이 여럿이고 병렬·분기가 있는 흐름은 LangGraph로 짠다는 ADR 2026-10-01에 어긋난다 |
| 명제 임베딩을 계속 매번 새로 사기 | 실시간 분류가 산 것을 다시 산다. 실시간 lane이 같은 문제를 이미 저장본으로 풀었다 |
| 단계 시간을 Langfuse trace로만 보기 | 운영 Grafana에서 회의 분석 시간을 보는 자리가 로그·지표라, trace를 따로 열어야 앞 구간이 보인다 |
| **팬아웃 캐시 데우기(하나 먼저 보내고 나머지)** | **뺐다.** 2026-08-31 게이트웨이 실측에서 동시 3개·계단식·session_id 모두 적중률 65.8%로 같았다(OpenRouter가 첫 메시지 해시로 같은 엔드포인트에 보낸다). 10-03 운영의 안건 읽기 45회도 호출마다 입력이 1.3k~2.6k 토큰으로 작고 서로 달라 데울 공통 앞부분이 없다 |

## 범위 밖

- 팬아웃 캐시 데우기(위 표).
- 다듬기 호출 수·프롬프트 변경.
- 단계 로그로 드러난 앞 52초의 원인 수정. 정체를 본 뒤 정한다.

## 실패와 되돌리기

- 마이그레이션이 없다. 이전 이미지로 되돌리면 차례 실행으로 돌아간다.
- **선택 결과 격리가 깨지는 실패**: 갈래 하나의 실패가 관계 결과를 날리면 회의 분석이 RELATIONS 실패가 된다. 그래프 테스트로 고정한다.
- **동시 실행으로 연결·호출이 다투는 실패**: 갈래가 동시에 DB 연결과 모델 호출을 쓴다. 단계 로그로 갈래별 시간을 본다.
- **옛 임베딩을 쓰는 실패**: id·revision·문장·임베딩 모델을 모두 맞대 막는다.
- **취소가 삼켜지는 실패**: 바깥 취소는 빈 초안으로 바꾸지 않고 세 갈래를 모두 멈춘 채 올린다. 다듬기가 실패하면 멈춘 형제 갈래를 기다리지 않는다. 그래프 테스트로 고정한다.

## 열린 질문

- [ ] 첫 다듬기 호출 전 52초가 어느 단계인가. 단계 로그가 배포된 뒤 운영 로그로 본다. 이후 APP-922 가 다듬기와 이 로그 코드를 지웠다([구현 기록](#구현-기록)).

## 성공 기준

- [x] 세 갈래가 동시에 시작한다(테스트, 서로 기다리는 대역).
- [x] 담당·기한이나 프로젝트 대비가 실패해도 관계 결과가 남는다(테스트).
- [x] `candidate_index`에 id·revision·문장·모델이 같은 임베딩이 있는 명제는 임베딩을 사지 않는다(통합 테스트).
- [x] 다듬기 그래프와 RELATIONS 그래프가 회의 하나당 단계 시간 한 줄씩 남긴다(테스트).
- [x] 검사 넷과 짝 검사를 통과한다(heymoa-ai #243, 짝 35 passed).

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-ai [PR #243](https://github.com/team-minswon/heymoa-ai/pull/243) → dev `fbde732b`(2026-10-03 18:20 병합). 운영 배포도 `fbde732b`(10-03 18:35)다. 선행 [APP-847](../APP-847/spec.md)은 이미 병합돼 있었다.
- 검증: 검사 넷·짝 검사 35 passed, Codex 리뷰 2회차에서 P1·P2 0건. 1회차 P2(실패한 그래프가 단계 시간을 남기지 않음)는 구간을 실행마다 여는 수집기에 모아 실패·취소에도 보고하게 해서 고쳤다. 저장본 일치 조건에 임베딩 모델을 더한 것과 함께 설계는 본문에 반영했다.
- 로그 문구: `회의 단계 시간: graph=relations|refinement …`. 회의 하나에 그래프별 한 줄이고, 실패·취소에도 남는다.
- 캐시 데우기를 뺀 경위: 이 제안은 조사 에이전트가 문서만 보고 낸 것을 실측과 대조하지 않고 이슈에 넣었던 것이다. 대조해 보니 데울 이유가 없어(본문 「검토한 다른 안」의 실측) 설계를 확정할 때 뺐다.
- 확인하지 못한 것: 앞 52초의 정체와 운영 단축 폭은 배포 뒤 들어오는 회의의 단계 시간 로그로 보기로 했고, 이슈를 닫을 때까지 확인하지 못했다. 이 로그로 확인했다는 기록은 이슈에 없다.
- 후속(대체): APP-922(heymoa-ai [PR #255](https://github.com/team-minswon/heymoa-ai/pull/255), dev `9559bdfe`, 10-06)가 회의 뒤 분석을 요약 먼저 구조로 바꾸면서 회의 안 관계 다듬기·평가를 지우고 담당·기한을 화자 분리 뒤 둘째 요청으로 옮겼다. RELATIONS 는 프로젝트 대비만 남아, 이 이슈의 세 갈래 병렬 그래프(`LangGraphRelationsDrafts`)와 단계 시간 로그(`step_timing`·`회의 단계 시간`)는 코드에서 사라졌다. 명제 임베딩 재사용(`_proposal_vectors`)은 남아 있다([APP-922 spec](../APP-922/spec.md)).

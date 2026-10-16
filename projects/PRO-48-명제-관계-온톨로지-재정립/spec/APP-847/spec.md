# 회의 뒤 분석 RELATIONS 지연 단축

> 회의 뒤 분석의 RELATIONS 영역에서 프로젝트 후보 모으기가 명제 수 × 프로젝트 항목 수에 비례해 느려지는 문제를, 결과(후보 집합)를 바꾸지 않고 줄인다. 끝나면 프로젝트 항목이 쌓여도 한 판 기한을 넘기지 않고, RELATIONS 시간은 관계 다듬기 갈래 하나가 정한다.

- 이슈: [APP-847](https://linear.app/minswon/issue/APP-847)
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음(서버 계약을 건드리지 않는다). heymoa-ai [ADR 2026-10-01 DAG 흐름은 LangGraph로](https://github.com/team-minswon/heymoa-ai/blob/dev/docs/decisions/2026-10-01-dag-flows-use-langgraph.md)
- 읽은 문서: docs `origin/docs/pro-48/project-registration @ 76b111b` · heymoa-ai `dev @ 8ad9e742`

## 문제

### 실측

운영 회의 뒤 분석 한 건(run `0RT30P5QR34N8`)의 시간을 Grafana Loki 로그 타임스탬프로 나눴다. 회의 명제 430개, 프로젝트 승인 항목 815개였고 전체 265초가 걸렸다. 한 판 기한은 `run_timeout_seconds`(`infrastructure/policies/meeting-analysis.yml`)다. 같은 날 앞선 분석들은 35~45초였다.

| 구간(분석 시작 기준) | 걸린 시간 | 출처 |
|---|---|---|
| EVALUATION | 0 → 14초 | `실행 지표: feature=meeting_evaluation` |
| SUMMARY | 0 → 63초 | `feature=meeting_agenda_summary total_ms` |
| RELATIONS 첫 다듬기 호출 전 | 0 → 52초 | 로그 없음. 무엇을 했는지 모른다 |
| RELATIONS 다듬기(호출 56번)·연결 | 52 → 123초 | `feature=meeting_relation_refine`·`meeting_relation_connect` |
| RELATIONS 담당 전 공백 | 123 → 138초 | 로그 없음 |
| RELATIONS 담당·기한 | 138 → 140초 | `feature=meeting_assignments` |
| RELATIONS 프로젝트 후보 모으기 | 140 → 257초 | `프로젝트 대비 도착 항목 모음 elapsed_ms` |
| 　└ 임베딩(명제 430개 · 새 항목 17개) | 5.0초 · 1.6초 | `임베딩 호출: texts=…` |
| 　└ 승인 지식 그래프 탐색 | 0.8초 | `승인 지식 탐색: elapsed_ms` |
| 　└ 명제 × 항목 점수 계산 | 약 109초 | 위 둘을 뺀 나머지 |
| RELATIONS 프로젝트 관계 호출 | 257 → 265초 | `feature=meeting_project_relations` |

같은 로그의 모으기 결과는 `measured=350450 eligible=41182 candidates=2142 targets=507`였다. 430 × 815 = 350,450이므로 모든 쌍을 계산했다.

EVALUATION과 SUMMARY는 RELATIONS와 나란히 돌아 전체 시간을 정하지 않는다. RELATIONS 안의 단계는 `generate_relations_drafts`(`application/services/meeting_relations_generation.py`)에서 차례로 `await`된다.

### 코드에서 확인한 사실

- 점수 쿼리 `_MEASURE`(`infrastructure/persistence/search/project_knowledge_index.py`)는 명제 문장·임베딩을 `unnest`로 펼쳐 프로젝트 항목과 `CROSS JOIN`하고, 모든 쌍에 `similarity()`와 벡터 거리를 계산해 **전부** 돌려준다. 문턱 거르기(`_eligible_of`)와 RRF 순위(`_candidates_of`)는 Python(`application/services/project_candidates.py`)이 한다.
- 명제 임베딩은 텍스트 배열로 넘겨 SELECT 안에서 `CAST(... AS vector)`로 바꾼다.
- `project_knowledge_index`(마이그레이션 0016)에는 기본 키 외 인덱스가 없다. 같은 DB의 `candidate_index`도 회의로 좁힌 전수 계산이라 인덱스를 타지 않는다는 이유로 0021에서 trigram·HNSW 인덱스를 걷어냈다.
- port `ProjectKnowledgeIndex.measure_axes(project_id, queries: tuple[str, ...])`는 명제를 문자열로만 받아서, 분석할 때마다 명제 임베딩을 새로 산다. 실시간 lane이 같은 명제의 임베딩을 `candidate_index.embedding`에 이미 저장해 두었고, 실시간 lane의 `measure_related`(`infrastructure/persistence/search/proposal_index.py`)는 그 저장본을 쓴다. 이 코드를 만든 APP-569의 plan에 저장본을 쓰지 않기로 한 결정은 없다.
- 담당·기한 생성은 `select_assignment_windows`(발화 창)를, 프로젝트 후보 모으기는 `inputs.current_items`와 프로젝트 색인을 읽는다. 둘 다 관계 다듬기 결과를 읽지 않는다.

### 착수 때 짐작

- **109초의 대부분은 벡터 문자열 변환이 쌍마다 반복되는 데서 나온다고 본다.** `CAST`가 JOIN 결과 행마다 평가되면 1536차원 숫자 문자열을 35만 번 파싱한다. 벡터 거리 계산 자체(35만 × 1536 곱셈)는 1초가 안 걸릴 크기다. 나머지는 35만 행 전송, `KnowledgeAxes` 35만 개 생성, 쌍마다 trigram 추출로 본다. 1번 측정에서 맞았다 — 합성 데이터에서 51.1초 중 약 43초(84%)가 이 변환이었고 거리 계산은 0.9초였다([구현 기록](#구현-기록)).
- 첫 다듬기 호출 전 52초는 SUMMARY의 안건 읽기 45번이 끝나는 시점과 겹친다. 모델이나 DB 연결 몫을 나눠 쓰느라 기다리는 것으로 보지만 확인하지 않았다.

비용은 명제 수 × 프로젝트 항목 수에 비례하고, 프로젝트 항목은 회의마다 쌓인다. 기한을 넘기면 끝나지 않은 영역이 모두 `GENERATION_TIMEOUT`으로 닫혀 사용자는 분석 결과를 받지 못한다.

## 설계

모든 변경은 **같은 입력이면 같은 후보 집합**을 낸다. 바뀌는 것은 계산 방식과 순서뿐이다.

### 1. 측정을 먼저 둔다

운영과 같은 규모(명제와 항목 수가 위 실측 이상)의 데이터로 지금 `_MEASURE`를 `EXPLAIN (ANALYZE, BUFFERS)`로 돌리고, Python 쪽 행 변환과 순위 계산 시간을 따로 잰다. 109초를 DB 계산 / 행 전송 / Python 처리로 나눈 결과가 2·3번의 효과를 판정하는 기준선이다. 측정 데이터와 방법은 plan이 정한다.

### 2. 점수 쿼리

- 질의 쪽(명제 문장·임베딩)은 쿼리 안에서 한 번만 `vector`로 바꾼 뒤 항목과 맞댄다. 쌍마다 변환하지 않는다. CTE 물리화와 `vector[]` 파라미터 중 어느 쪽인지는 1번 측정으로 plan이 고른다. 이 변경은 `measure_axes`를 쓰는 채팅 승인 지식 도구(`infrastructure/tools/knowledge_graph.py`)에도 그대로 적용된다.
- 채팅 도구는 문턱 아래 항목까지 전 항목의 축으로 이웃 순서를 정하므로, 문턱 거르기는 `measure_axes`에 넣지 않는다. 회의 프로젝트 대비만 쓰는 측정 메서드를 port에 따로 두고, 그 메서드가 문턱을 받는다.
- 그 메서드에서 문턱 판정을 SQL 안으로 옮긴다. 문턱 값은 지금처럼 `ProjectCandidatePolicy`의 `trigram_threshold`·`semantic_threshold`를 파라미터로 넘기고 SQL에 박지 않는다. Python의 `_eligible_of`는 같은 판정을 다시 하지 않게 정리한다. 의미 점수가 없는 항목(임베딩 없음)은 표면 점수만으로 판정하는 지금 규칙을 그대로 지킨다.
- RRF 순위와 후보 상한(`_candidates_of`, `max_candidates`)은 Python에 그대로 둔다. 순위가 문턱을 넘은 집합 전체에 기대므로 SQL에서 자르지 않는다.

### 3. 측정 뒤 범위에서 뺀 것

1번 측정과 부하 측정(plan의 `docs/measure.md`)에서 2번만으로 운영 규모 한 건이 51.1초에서 5.1초로, 동시 10개가 406초에서 32초로, 이벤트 루프 최대 지연이 9.2초에서 1초 아래로 줄었다. 아래 셋은 남는 이득에 비해 바꾸는 면이 커서 뺐다(사용자 지시: 최소 구현).

| 뺀 것 | 남는 이득 | 바꾸는 면 | 대신 |
|---|---|---|---|
| 명제 임베딩을 `candidate_index` 저장본에서 다시 쓰기 | 명제 임베딩 약 5초, 비용 회의당 $0.0001 수준 | port 인자와 어댑터가 다른 테이블을 읽는 경로 | 지금처럼 산다 |
| RELATIONS 세 갈래를 LangGraph로 나란히 | 2번 뒤 후보 모으기가 수 초라 10초 안팎 | port·dto·서비스·container·벤치마크·테스트 약 8개 파일 | 차례로 둔다 |
| RELATIONS 단계 시간 로그 | 앞 52초의 정체 | 그래프 둘과 관측 | 다듬기 그래프 노드 시간은 Langfuse trace `refine-meeting-relations`에 이미 남는다 |

무거운 분석이 실시간 lane과 채팅의 CPU를 막는 문제는 코드가 아니라 배포로 다룬다. 이미 있는 `ANALYSIS_CONSUMER_ENABLED`·`PROJECT_CONSUMER_ENABLED` 스위치로 분석 일꾼을 별도 ECS 서비스로 떼는 일이고, 이 이슈의 범위가 아니다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| trigram GIN·pgvector HNSW 인덱스 | 프로젝트 하나에 항목 수백 개인 지금 규모에서는 전수 계산이 더 빠를 수 있다. 같은 이유로 0021이 `candidate_index`의 두 인덱스를 걷어냈다. HNSW는 근사 검색이라 후보 집합이 바뀌어, 결과를 바꾸지 않는다는 원칙에 어긋난다 |
| 질의마다 상위 k개만 SQL에서 자르기 | RRF는 문턱을 넘은 집합 전체의 순위를 합친다. 축마다 k등 밖인데 합친 순위로는 올라오는 항목이 빠질 수 있어 결과가 바뀐다 |
| 한 판 기한·서버 `analysis.request-timeout` 늘리기 | 두 값은 서버와 짝으로 묶여 있고(APP-730), 원인을 그대로 둔 채 실패 시점만 미룬다. 항목이 쌓이는 속도만큼 다시 닿는다 |
| 모델 동시 실행 상한 올리기 | 병목이 모델 호출이 아니라 DB 쿼리다 |
| 병렬화만 하고 쿼리는 그대로 두기 | 벽시계 시간은 감추지만 계산량은 그대로다. 후보 모으기 갈래 혼자 다듬기 갈래보다 길어지는 날 다시 기한에 닿는다 |
| 손으로 짠 `asyncio.gather` 병렬 | 호출이 여럿이고 병렬·분기가 있는 흐름은 LangGraph로 짠다는 ADR 2026-10-01에 어긋난다 |
| 병렬 그래프·임베딩 재사용·단계 로그까지 한 번에 | 3번 표. 2번만으로 목표에 닿아 남는 이득이 작다 |

## 범위 밖

- 인덱스. 프로젝트 항목이 수천 개로 늘어 1번 측정 방식으로 다시 잰 값이 기한에 가까워지면 그때 이슈를 뗀다.
- 명제 430개가 정상인지(긴 회의인지, 실시간 lane 과잉 생성인지). 이 설계는 명제가 많아도 기한 안에 끝나게 하는 것까지다.
- 앞 52초의 원인 수정. Langfuse trace로 정체를 본 뒤 정한다.
- 3번 표의 셋과 분석 일꾼 배포 분리.
- SUMMARY·EVALUATION의 시간. 지금은 RELATIONS보다 짧아 전체 시간을 정하지 않는다.

## 실패와 되돌리기

- **마이그레이션이 없다.** 쿼리와 port 메서드 하나만 바뀌므로 이전 이미지를 다시 배포하면 되돌아간다. 데이터를 바꾸지 않아 못 되돌리는 지점이 없다.
- **결과가 바뀌는 실패**: 쿼리를 옮기다 문턱 판정이나 임베딩 없는 항목 처리가 달라지면 후보 집합이 바뀐다. 배포 전에 같은 입력으로 바꾸기 전후의 명제별 후보 집합을 대조해 막는다. 배포 뒤에는 `프로젝트 대비 도착 항목 모음` 로그의 `eligible`·`candidates`·`targets` 분포가 달라지는 것으로 본다.
- **채팅 동작의 실패**: 벡터 변환 위치를 옮기는 변경이 채팅의 `measure_axes` 결과를 바꾸면 이웃 순서가 달라진다. 같은 질의의 바꾸기 전후 축 값을 맞대는 테스트로 막는다.
- **영벡터의 NaN이 문턱을 넘는 실패**: Postgres 는 `NaN` 을 어느 수보다 크게 비교해, 의미 점수가 `NaN` 인 항목(영벡터)이 SQL 문턱을 모두 넘었다. 짝 검사에서 드러났고, 의미 문턱에 `semantic <> 'NaN'` 을 더해 Python 비교와 같은 쪽으로 갈랐다(`_MEASURE`, 통합 테스트로 고정).
- 수용한 위험: 위 둘 모두 결과를 지금보다 나쁘게 만들지 않는 쪽으로 물러나므로 받는다(사용자 확인).

## 열린 질문

- [ ] 첫 다듬기 호출 전 52초와 담당 전 15초가 어느 단계인가. APP-856 의 단계 시간 로그(`회의 단계 시간`)로 넘겼다. 10-03 배포 뒤 운영 로그로 본다. 이후 APP-922 가 다듬기를 지우면서 그 로그 코드도 지웠다([APP-856 구현 기록](../APP-856/spec.md#구현-기록)).

## 성공 기준

- [x] 1번 측정 결과(DB / 전송 / Python 내역)와 부하 측정 결과가 PR에 남아 있다.
- [x] 같은 입력으로 돌린 바꾸기 전과 후의 명제별 후보 집합이 같다.
- [x] 같은 합성 데이터에서 바꾼 뒤 후보 모으기 시간이 plan의 시간 목표 안이다.
- [x] 채팅 승인 지식 도구의 `measure_axes`는 문턱으로 거르지 않고 전 항목의 축을 지금과 같은 값으로 돌려준다.
- [x] 검사 넷과 짝 검사(`pair`)를 통과한다(heymoa-ai #241).

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-ai [PR #241](https://github.com/team-minswon/heymoa-ai/pull/241) → dev `35069b18`(2026-10-03, 브랜치 `perf/app-847/relations-latency`, PRO 브랜치 없이 dev 로 PR). 운영 배포는 `fbde732b`(10-03 18:35)이고, 이 커밋에는 뒤이어 병합된 APP-855·APP-856 도 들어 있다.
- 여유: 운영 한 건은 265초로 한 판 기한 300초에 35초를 남기고 끝났다. 같은 날 앞선 분석은 35~45초였다.
- 원인 확인: 착수 때 짐작이 맞았다. 합성 데이터(명제 430 · 항목 815)에서 51.1초 중 약 43초(84%)가 쌍마다 반복되는 벡터 문자열 변환이었고, 고친 뒤 남는 가장 큰 몫은 trigram `similarity()` 3.8초였다. 처음 의심한 결정 종합(`decision_synthesis` 7.9초)과 할 일 담당(`assignments` 2.3초)은 원인이 아니었다.
- 가정이 깨진 배경: 쿼리 옆 주석은 「프로젝트로 좁히고 나면 질의마다 항목 전체를 재는 전수 계산이면 충분하다」고 적었다. 이 코드를 검증한 APP-569 때는 프로젝트마다 무관 항목 12개를 섞은 작은 규모였고, 수백 × 수백 규모로는 재 본 적이 없었다. 문제는 전수 계산 자체가 아니라 계산하는 방식(쌍마다 변환)이었다.
- 결과: 설계 3절의 수치에 더해 최대 메모리가 1.6GB → 0.8GB(동시 10건 기준)로 줄었고, 동시 10건은 406.6초 → 32.5초였다. 후보 집합은 바꾸기 전과 같다(통합 테스트와 재생). 조건은 합성 데이터(명제 430 · 항목 815)이고, 부하 측정은 분석 프로세스 1코어에 DB 2 vCPU·2GB(RDS `db.t4g.small` 크기)다. 동시 개수별 표와 측정 방법은 heymoa-ai `docs/issues/APP-847-relations-latency/docs/measure.md`.
- 운영 관측(미확인): 비슷한 규모 회의의 `elapsed_ms` 를 20초 이하로 보는 것이 목표다. 예상은 점수 계산 몫이 약 11초(합성 5.2초 × 운영 로그 109초 ÷ 합성 51.1초 ≈ 2.1배)다. 배포 뒤 비슷한 규모 회의가 들어와야 볼 수 있어 이슈를 닫을 때까지 확인하지 못했다.
- 범위: 점수 쿼리 하나로 줄였다. 본문의 임베딩 재사용·세 갈래 병렬·단계 로그는 [APP-856](../APP-856/spec.md)이 맡았고, 분석 일꾼을 실시간·채팅과 다른 ECS 서비스로 떼는 배포 분리는 [APP-855](../APP-855/spec.md)의 몫이다.
- 리뷰: Codex 4회차에서 코드 지적은 없었다. 지적 셋은 범위를 줄이며 생긴 문서·구현 불일치였다(`review.md`). 영벡터 `NaN` 결함은 리뷰가 아니라 짝 검사가 잡았다.
- 지금 코드: 고친 쿼리는 dev 에서 `infrastructure/persistence/search/project_knowledge_dao.py` 의 `_measure_statement` 로 남아 있다(질의 벡터를 `MATERIALIZED` CTE 에서 한 번 변환, 문턱 `WHERE`, `NaN` 제외). 이름은 바뀌어 `measure_axes` 는 `find_scores`, 회의 전용 `measure_eligible` 은 `find_eligible_scores` 이며 옛 이름은 관측 래퍼의 이름표와 주석에만 남았다(dev `9559bdfe` 시점).

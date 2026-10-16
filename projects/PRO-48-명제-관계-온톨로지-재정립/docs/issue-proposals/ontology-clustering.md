# 관계 온톨로지와 명제 독립 군집 개선 참고 설계

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03).
>
> | 변경안 | 판정 | 근거 |
> |---|---|---|
> | 관계 사전과 상태 효과 표준화 | **들어감 (다른 모양).** 회의 관계를 한 어휘 8종으로 맞추고, 종류마다 끝점·정의·반례·판정 문장·겹침 정책·끝점 변화 반응을 `relations.yml`에 둔다 | APP-601(Done), `src/heymoa/infrastructure/policies/relations.yml` |
> | 발화 단위와 provenance의 독립 표현 | **아직 구현 안 됨.** 요약·군집 입력은 여전히 명제와 그 인용 발화다 | `prompts.yml` `meeting/agenda-reading` |
> | 발화 주제 graph와 Leiden 비교 | **아직 구현 안 됨.** 대신 안건 단위 요약(모델이 명제 위에서 안건 경계를 정함)과 관계 다듬기(부모 관계 union-find 묶음)가 들어갔다 | APP-603, APP-601 |
> | 프로젝트 커뮤니티(Leiden) | **아직 구현 안 됨.** `graspologic-native` 의존성 없음 | `pyproject.toml` |
> | 명제 독립 라벨·루브릭·벤치마크 | **부분.** 요약 손실은 AMI 20회의 「기준 요약 문장이 결과에 담긴 비율」로 쟀다. 원문 독립 주제 라벨은 미확인 | APP-603 artifact |
>
> 관련: APP-601(Done), APP-603(In Progress), APP-604(Backlog), APP-775, APP-823(같은 쌍 중복 관계, APP-922 에 흡수).

소속 lane: APP-601 RELATIONS의 관계 온톨로지·assignment와 APP-603 SUMMARY의 명제 독립 군집·Leiden. 프로젝트 변경·개념 요약에 적용하는 부분은 APP-604 PROJECT가 검증한다.
이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

조사: 2026-09-14. 갱신: 2026-10-03. 상태: 1차 제안. 관계 어휘 부분만 구현됐고 군집·커뮤니티는 미실험이다. 아래 타입·관계·지표는 spec에서 확정할 설계 후보다.

## 문제와 설계 목표

결론: 명제끼리만 묶으면 명제 생성에서 빠진 발화는 군집에도 나타나지 않는다. 원문 단위와 gold 주제 판단을 명제에서 독립시킨다.

- 군집의 정답을 생성 명제로 만들면 정보 누락이 평가에서 사라진다.
- 같은 주제를 말한다는 사실은 두 명제가 서로 지지하거나 대체한다는 뜻이 아니다.
- 그래서 세 가지를 구분한다: 발화 주제, 명제 사이 의미 관계, 프로젝트 승인 지식 커뮤니티. 각각의 근거·상태·평가를 잇는다.

공통 실험·루브릭 검증은 [요구사항 검토](../research/requirements-review.md), 검색 표현은 [한국어 검색 제안](korean-retrieval.md)을 따른다.

주제·안건에 대해서는 heymoa-ai가 2026-09-10에 별도 결정을 냈다. **안건은 사용자가 정한 틀이고, 실시간은 시작 선언만 잡으며, 주제는 요약이 낸다** (heymoa-ai `docs/decisions/2026-09-10-agenda-is-user-set-topics-are-summary-output.md`). 이 문서의 「발화 주제 graph」는 그 결정의 「주제」를 원문에서 독립적으로 만들자는 제안이다.

## 확인한 코드와 기존 설계의 공백

코드 경로는 heymoa-ai `origin/dev` 기준이다. 2026-10-03에 모두 존재를 다시 확인했다.

| 근거 | 확인한 내용 | 부족한 것 |
|---|---|---|
| 전사 단위 행 (`src/heymoa/infrastructure/persistence/search/rows/transcript_unit.py`) | 원문 text·sequence·segment 연결과 candidate_ids가 있다 | 명제 없는 발화의 군집 정답·처리 누락 판정 |
| 후보 색인 행 (`src/heymoa/infrastructure/persistence/search/rows/proposal.py`) | 후보 검색 사본이며 상태·근거 정본은 server snapshot | 파생 군집을 후보 정본처럼 취급하지 않는 소유 규칙 |
| 실시간 검색 (`src/heymoa/application/services/live/retrieval.py`) | 열린 명제를 shortlist로 고른다. 지금은 네 축 RRF다 | 검색 후보에서 빠진 것과 주제에서 빠진 것을 나누는 평가 |
| 관계 정책 (`src/heymoa/infrastructure/policies/relations.yml`) | 8종 관계, 쌍 정책, 끝점 변화 반응 (APP-601) | 관계 recall·누락의 사람 라벨 판정 |
| 안건 요약 (`src/heymoa/application/services/meeting_agenda_summary.py` 등) | 모델이 명제 전체를 보고 안건 경계를 정하고 안건 단위로 병렬 해석한다 (APP-603) | 명제가 놓친 발화의 주제 배정 |
| [기존 데이터 모델](../erd.md) | 사건·기억 집합과 관계 버전·파생 커뮤니티 설계 | 발화 단위의 독립 주제 graph와 두 graph의 연결 |
| [기존 QA](../qa.md) | 관계 정밀도·안건 경계, community 재계산 시나리오 | 관계 recall·누락, 겹치는 안건, 반복 주제, 시간 안정성 |

- 코드 근거는 로컬 읽기 결과다. PRO-34 구현의 완성도를 단정하지 않는다.
- 실험 전 PRO-34 수정 브랜치와 현재 기준선의 코드·데이터·정의 버전을 고정한다. PRO-34 AI 구현은 APP-595로 dev에 들어갔다.
- 기존 문서의 프로젝트 Leiden 선택은 명제 독립 발화 군집의 효용 검증으로 보지 않는다.

## Lane 내부 변경안: 발화 단위와 provenance의 독립 표현

**아직 구현 안 됨.** 안건 해석 프롬프트의 입력은 명제·관계·명제가 인용한 근거 발화 셋이다 (`prompts.yml` `meeting/agenda-reading`). 명제가 없는 발화는 들어가지 않는다.

원문 발화 또는 발화 묶음을 명제 생성 여부와 무관하게 평가·군집에 넣는다. 새 저장 타입을 만들기 전에 기존 transcript unit을 재사용할 수 있는지 원문 보존·안정 ID 조건으로 먼저 대조한다.

| 개념 | 제안 규칙 | 검증할 예 |
|---|---|---|
| 원문 단위 | 원전사 ID·revision·sequence 범위·화자·시점을 보존 | 명제가 0개여도 분석 대상에서 사라지지 않음 |
| 명제 | 특정 근거에서 추출한 주장·행동·판단의 표현 | 원문과 명제의 다대다 근거 연결 |
| 주제·안건 | 대화가 다루는 대상·질문의 묶음 | 한 발화가 여러 안건을 연결할 수 있음 |
| 관계 | 타입·끝점·방향·근거·정의 버전이 있는 의미 주장 | 유사도가 높아도 대체 관계를 자동 생성하지 않음 |
| 커뮤니티 | 특정 graph snapshot과 계산 규격에서 나온 파생 분할 | 정본 상태를 바꾸지 않고 다시 계산 가능 |

- 원문 수정으로 경계가 바뀌면 기존 참조를 덮어쓰지 않고 revision 대응을 남긴다.
- 원문 삭제·권한 회수는 발췌·임베딩·군집 report·cache까지 무효화한다. 정확한 소유·삭제 전파는 [보안](../security.md)에 잇는다.
- 요약·명제·community report에는 이를 뒷받침하는 원문 참조와 읽지 못한 범위를 남긴다.
- 원문에 없던 설명을 과거 사실로 채우지 않는다. 설명 생성물과 원문 근거를 구별한다.

## Lane 내부 변경안: 관계 사전과 상태 효과 표준화

**들어감 (APP-601, Done).** 실시간과 회의 뒤 두 벌이던 관계 어휘를 하나로 맞췄다. 이유는 실시간이 만든 관계를 회의 뒤 결과에 이을 수 없었기 때문이다 (heymoa-ai `docs/issues/APP-601-relation-vocabulary/artifact.html`).

설계와 구현을 필드별로 대조한다.

| 필드 | 설계 | 구현 (`relations.yml`) |
|---|---|---|
| 타입과 의미 | 같은 주제·지지·반박·대체·의존 등의 구분. 양성·음성·경계 사례로 사람 판정 | 8종: `SUPPORTS`(판단 근거)·`CHALLENGES`(반대 근거)·`EXPLAINS`·`ADDRESSES`·`IMPLEMENTS`·`DETAILS`·`BELONGS_TO`·`UPDATES`. 종류마다 `definition`·`counter_example`·`holds`·`not_holds` |
| 끝점 | 어느 node 타입 사이에 허용되는가 (schema 검사) | 종류마다 `sources`·`targets` kind 목록, `max_targets` |
| 방향 | source→target의 의미, 역방향 이름, 대칭 여부 (끝점 교환 대조쌍) | source→target 고정. 역방향 이름은 없다 |
| 시간 | 발언·유효·관계 성립 시점 (시점별 replay) | 미확인 |
| 상태 효과 | 관계만으로 상태가 바뀌는지, 별도 승인이 필요한지 | 끝점 변화 반응 `reactions`(예: `RETRACT`·`DELETE` → `INVALIDATE`, `CORRECT`·`USER_EDIT`·`SUPERSEDED` → `REJUDGE`, `MERGE` → `REPOINT`). 대체로 알아채는 `supersession_kinds`는 비워 둠 |
| 겹침 | — | `pair_policies`(예: `SUPPORTS`+`UPDATES` 공존), 미정은 `default_pair_resolution: REVIEW` |
| 근거 | 관계를 지지하는 원문 span과 설명 (근거 충실성 판정) | 판정 문장에 근거 발화 앞뒤 3줄(`context_lines`)을 싣는다. 충실성 판정은 미확인 |
| 버전 | definition version·생성 모델·판정 상태 | `definition_version`이 분석 DTO에 있다 |

판정 기준 원칙(그대로 유지):

- 「같은 배포를 말함」과 「금요일 배포를 월요일로 대체함」을 다른 라벨로 판정한다.
- 「검토하자」와 「결정했다」, 부정·조건·인용 발언은 같은 사실로 병합하지 않는다.
- 명제 동일성은 문장 cosine만으로 정하지 않는다. 대상·술어·범위·시점·양태의 차이를 판정 사례로 둔다.
- LLM이 낸 관계는 정의 검증과 근거 검증을 지난 후보다. 승인 지식 상태 효과와 따로 처리한다.
- precision을 높이려고 관계를 전혀 내지 않는 모델이 통과하지 않도록 recall·abstention을 함께 본다.

APP-601 결과 (Codex 측정, AMI 셋·우리 회의 셋, 같은 artifact):

| 항목 | 옛 경로 | 새 경로 |
|---|---|---|
| 명제 356개 회의의 관계 | 0 | 41 |
| 같은 쌍 중복 | 0 | 0 |
| 부모가 둘 이상인 명제 | 회의당 최대 12 | 0 |
| 회의 뒤 호출 · 시간 | 2회 · 11~112초 | 6~36회 · 29~139초 |

실시간 관계가 꺼져 초안이 비어 있던 조건이라 부모를 얻는 명제가 5~19%였다. 실시간 관계를 켠 뒤 다시 재기로 했다. 서버는 관계 종류 이름을 해석하지 않아 계약은 그대로다.

APP-600의 손 판정 간선 119건에서는 오답 절반이 세 칸(`SUPPORTS`←`ISSUE`, `ADDRESSES`←`INSIGHT`, `DETAILS`←`INSIGHT`)에 몰렸다. 다만 그 칸을 빼도 제품 지표는 +0.09밖에 안 나빠졌다 (heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/README.md`).

## Lane 내부 변경안: 발화 주제 graph와 군집 알고리즘 비교

**아직 구현 안 됨.** 지금 들어간 묶음은 둘이다.

```mermaid
flowchart TD
    PROP["회의 명제 · 관계"] --> AG["안건 경계<br/>모델 1회 · APP-603"]
    AG --> SPLIT["짧은 안건 붙임<br/>명제 12개 넘으면 분할"]
    SPLIT --> READ["안건 단위 해석<br/>병렬"]
    PROP --> UF["부모 관계 union-find<br/>덩어리 묶기 · APP-601"]
    UF --> REFINE["덩어리별 관계 다듬기"]
    UTT["명제 없는 발화"] -.->|"아직 안 들어감"| AG
```

설계한 세 graph:

| graph | node | edge | 목적 | 상태 |
|---|---|---|---|---|
| 발화 주제 graph | 명제와 무관한 원문 단위 | 대칭 주제 유사도·선택적 시간 연결 | 안건 묶기와 재등장 주제 회수 | 아직 구현 안 됨 |
| 의미 관계 graph | 명제·사건·기억 | 방향 있는 검증 관계 | 변경·근거·의존 추적 | 들어감 (`relations.yml`, `relation_events`) |
| 프로젝트 community graph | 허용된 승인 지식 | 선택한 관계의 계산용 투영 | 프로젝트 전반 질의의 근거 탐색 | 아직 구현 안 됨 |

Leiden 사용 원칙:

- Leiden은 graph 분할 알고리즘이다. 주제 라벨링 알고리즘이나 방향 있는 관계 추론기로 보지 않는다.
- 사용하는 구현의 방향·가중치 지원을 확인한다. 의미 graph에서 계산용 graph로 투영하는 규칙을 version으로 고정한다.
- 반박·대체 관계를 무조건 양의 유사도 edge로 바꾸지 않는다. 관계별 포함·가중·제외를 비교한다.
- 발화 graph는 kNN 또는 threshold edge 구성, mutual edge 여부, 시간 가중치, 고립 node 처리부터 정의한다.
- embedding cosine이 주제 유사도를 충분히 나타내는지는 별도 라벨 쌍으로 검증한다.
- 현재의 시간 구간 방식, 의미 기반 grouping, embedding graph+Leiden을 비교한다. 모든 변경을 Leiden으로 묶지 않는다. 지금 운영의 안건 경계는 「모델이 명제 위에서 정하는 의미 기반 grouping」에 해당한다.
- Leiden의 modularity/CPM·resolution·seed·iteration과 라이브러리 버전을 manifest에 남긴다.
- 작은 resolution이 중요한 소수 안건을 흡수하는지, 큰 resolution이 한 안건을 쪼개는지 판정한다.
- 같은 입력·seed에서의 재현성과 새 발화가 들어온 뒤의 안정성은 다른 지표다.

## Lane 내부 변경안: 명제 독립 라벨·루브릭·벤치마크

| 비교 실험 | 고정 조건 | 잴 차이 | 상태 |
|---|---|---|---|
| 명제 기반 / 원문 기반 grouping | 같은 회의 원문·시간 cutoff | 명제 누락 발화의 주제 배정·후속 회수 | 미실험 |
| 시간 구간 / 비연속 안건 grouping | 사람의 안건 라벨 | 대화가 다른 주제로 갔다 돌아오는 경우 | 미실험 |
| graph edge 구성별 Leiden | 같은 embedding·node | edge 구성의 기여와 분할 품질 | 미실험 |
| embedding 모델 교체 | 같은 graph 생성 규칙 | 표현 개선과 알고리즘 개선 분리 | 미실험 |
| 관계 사전 전후 | 같은 gold 관계·출력 예산 | 타입·방향·근거·누락 오류 | 부분. APP-601 옛/새 경로 비교 (위 표) |
| community 사용/미사용 | 같은 질문·생성 모델·token 예산 | 원문 근거 회수·답 완전성·질의 비용 | 미실험 |

라벨 원칙:

- 최종 명제나 요약을 보여 주기 전에 사람이 원문에서 주제·핵심 정보·관계 근거를 라벨링한다.
- 사람 두 명 이상이 독립 판정하고 경계·중첩 사례의 불일치를 정리한다. 예산이 모자라면 검증된 부분집합과 미검증 부분을 나눈다.
- LLM rubric은 단일 인상 점수 대신 근거 보존, 핵심 누락, 주제 혼합, 부당한 확정, 관계 방향을 항목별로 판정한다.
- 항목마다 원문 ID·출력 ID·판정 근거·불확실성을 돌려준다. 없는 ID 참조는 코드 검사로 실패 처리한다.
- 판정자는 생성 모델의 설명을 근거 정답으로 쓰지 않는다. 원문과 승인 상태를 직접 대조한다.
- 실시간 gold recall은 정답이 없으면 계산할 수 없다. 온라인 LLM 신호와 오프라인 gold 지표를 다른 이름으로 남긴다.

지금 쓰는 관련 측정: 실시간 관계 간선은 `benchmarks.grading.edges`가 1~5 등급(`rubrics/live-relation.yaml`)으로 매긴다. 회의 관계 루브릭은 `rubrics/meeting-relation.yaml`이다.

## 지표·분모와 채택 게이트

| 지표 | 분모·집계 | 해석 |
|---|---|---|
| 주제 coverage | 사람이 안건 관련으로 표시한 원문 단위 수 | 명제 누락과 독립된 처리 누락 |
| pairwise precision/recall | 예측 같은 안건 쌍 / gold 같은 안건 쌍 | 과병합·과분리 |
| B-cubed·ARI | 단일 소속 gold가 있는 원문 단위 | 크기 차이·분할 품질. 중첩에는 별도 평가 필요 |
| boundary F1·WindowDiff/Pk | 시간 segmentation gold 구간 | 연속 경계 품질. 재등장 grouping과 분리 |
| 관계 precision/recall | 예측 관계 수 / gold 허용 관계 수 | 타입·방향 포함 exact와 부분 오류를 따로 집계 |
| 근거 충실성 | 판정 가능한 생성 관계·주장 수 | 원문이 해당 의미를 지지하는 비율 |
| critical omission | gold 핵심 정보 수 | 요약·명제·report 단계별 누락 |
| update churn | 새 입력 전후 공통 node 수 | 불필요한 소속 변경. 정당한 변경과 따로 판정 |
| evidence-set success | 복수 근거가 필요한 질의 수 | 허용 근거 집합 중 하나를 완전히 회수 |

- 고립 node를 억지로 다른 community에 넣어 coverage를 높이지 않는다. 미배정·무관·불확실을 구분한다.
- 관계 없는 회의에서의 허위 관계 생성은 recall과 따로 센다. 정답 분모가 0인 사례를 조용히 버리지 않는다.
- 연결성·modularity는 내부 graph 품질이다. 사용자 주제 정답이나 요약 완전성을 대신하지 않는다.
- 정밀도·재현율 하한과 시간·비용 상한은 파일럿·오류 영향·기존 기준선으로 보정하고 test 전에 고정한다.
- 반복 실행과 회의 단위 신뢰구간을 보고한다. 중요한 결정·담당·기한·부정 누락은 평균 점수로 상쇄하지 않는다.

APP-600은 관계 어휘 비교에서 「간선 오답률」 자로는 가를 수 없다고 결론냈다. 95% 구간이 여섯 조건 전부 겹쳤고, 필요한 분모는 991인데 실제는 26~41이었다 (APP-600 README, 2026-09-20). 관계 precision/recall 게이트를 세울 때 이 표본 크기 문제를 먼저 풀어야 한다.

## 운영·병렬·되돌리기

- 원문 단위·라벨 규격과 관계 사전 초안을 먼저 맞춘다. 그 뒤 관계 추출, lexical/dense, 발화 군집 실험을 병렬로 돌린다.
- 군집 담당은 고정 embedding cache로 시작한다. 모델 담당 결과가 오면 상위 후보만 바꿔 상호작용을 잰다.
- 매 발화마다 프로젝트 전체 graph를 재계산하지 않는다. 갱신 주기·batch·증분 반영 후보를 latency·안정성으로 비교한다. 비슷한 문제가 이미 났다. 승인 지식이 한 건 바뀔 때마다 개념 요약을 처음부터 다시 만드는 문제는 APP-835(Backlog)다.
- 실시간 LLM 판정은 먼저 shadow 비동기로 붙여 누락 탐지력·지연·비용을 확인한다. 상태 변경 차단에 쓰는 것은 보정 이후다.
- 최초 graph 구축·report 생성 비용과 질의당 탐색·요약 비용을 나눈다. 삭제·수정 시 재계산 비용도 포함한다.
- 관계 정의와 community 계산 규격은 각각 version을 갖는다. 파생 결과는 해당 source snapshot으로 되짚을 수 있게 한다.
- 새 관계 수신·구버전 읽기를 먼저 준비한 뒤 새 발신을 켠다. 구체 계약은 [계약](../contract.md)에 반영한다.
- 되돌리기는 새 분석의 정의·군집 사용 정책을 끄는 방식이다. 이미 저장된 새 버전 관계를 옛 뜻으로 다시 읽지 않는다.
- 옛 정의·원문 근거를 유지하고 새 파생 graph를 재계산할 수 있어야 한다. 사람의 승인·수정은 rollback으로 덮어쓰지 않는다.
- 완료 기준은 군집 점수 상승만이 아니다. 명제에서 빠진 핵심 정보의 회수와 최종 workflow 근거 품질 개선이다.

## 외부 근거와 적용 한계

- [Leiden 원논문](https://www.nature.com/articles/s41598-019-41695-z): 연결된 community 보장과 분할 알고리즘 근거. 한국어 안건 정확성 보장은 아님.
- [Microsoft GraphRAG 원논문](https://arxiv.org/abs/2404.16130): 전역 query-focused summarization 비교. 모든 멀티홉 QA의 우위 근거가 아님.
- [E5 공식 모델카드](https://huggingface.co/intfloat/multilingual-e5-large): 검색과 군집의 prefix 규칙이 다름. 같은 벡터 설정 재사용 전 확인 근거.
- [기존 QA](../qa.md)와 [마이그레이션](../migration.md): 기존 정의 버전·사람 수정 보존 규칙을 유지하며 새 평가 층을 더한다.

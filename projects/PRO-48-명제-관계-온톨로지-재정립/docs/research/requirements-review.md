# PRO-48 요구사항 1차 검토와 공통 실험 설계

조사일: 2026-09-14. 상태: 구조 변경·평가 설계 제안. 모델 비교 실험과 운영 검증은 아직 실행하지 않았다.

## 판단

PRO-48의 목표는 **원문에서 필요한 정보를 보존하고, 압축 과정에서 빠진 정보는 권한·시간·비용 범위 안에서 회수하며, 그 결과를 실제 workflow별로 검증하는 것**이다. 명제 종류나 검색 도구가 존재하는 것만으로 이 목표를 달성했다고 볼 수 없다. 코드가 지원하는 범위, 의미적으로 올바른 결과, 실험으로 확인한 품질을 각각 구분해야 한다.

현재 가장 큰 공백은 기법의 수보다 평가의 관측 범위다. Live 평가가 이전 명제를 누적하지 않으면 정정과 연결의 품질을 셀 수 없다. 요약에 들어가는 원문이 이미 추출된 명제의 인용으로 제한되면, 명제 단계에서 누락한 내용은 요약 프롬프트를 고쳐도 보이지 않는다. Agent 평가가 정상적인 승인 대기와 필요한 복수 도구 호출을 벌점 주면 orchestrator 개선을 잘못 기각한다. 이 세 경계를 먼저 고쳐야 구조 변경의 효과를 판정할 수 있다.

큰 구조 변경은 허용한다. 다만 `orchestrator`, `CRAG`, `Leiden`, `Guardrail`이라는 이름 자체를 완료 기준으로 삼지 않는다. 각 변경은 관측한 실패, 책임과 입력의 변화, 비교군, 품질·운영 지표, 실패 시 되돌릴 단위를 갖는다. 구체적인 변경안은 [이슈별 제안 묶음](../issue-proposals/README.md)에 있다. 이 문서는 그 문서들이 공유하는 평가 기준의 정본이다.

## 요구사항을 workflow와 공통 기반으로 정리한다

| 구분 | 달성할 결과 | 주된 변경 |
|---|---|---|
| Live | 발화에서 업무 의미를 뽑고 과거 항목을 정확히 연결·정정한다 | 입력 window, classifier, 명제 생성, 관계 연결, 누적 원장, prompt registry |
| 회의 후 분석·review | 안건과 결과를 정리하고 누락·조건·번복을 원문으로 확인한다 | 발화 기반 군집, 관계 표준화, 요약의 원문 회수, 검토 revision |
| 프로젝트 기억 | 승인한 사실과 변화 이력을 읽고 충돌·전이를 설명한다 | 사건과 기억의 구분, 승인 관계, 진입점 검색, 페이지 완결성 |
| Agent 문답·행동 | 질문과 scope에 맞는 내부·외부 근거를 찾아 답하거나 다음 행동을 제안한다 | orchestrator, 내부 reader, 웹 tool/sub-agent, 충분성 판단, Guardrail |
| 공통 기반 | 각 변경의 효과와 회귀를 재현한다 | 원문 근거 ID, 시점, 라벨, rubric, trace, 모델·프롬프트·색인 버전 |

Retriever는 세 과제로 나눈다. Live에서는 **연결할 과거 명제**, 회의 간 검색에서는 **질문에 답할 근거 문서**, 군집에서는 **같은 안건에 속하는 발화 단위**를 찾는다. 동일 embedding과 RRF 설정이 세 과제에 모두 적합하다는 전제는 두지 않는다.

## 확인 범위와 기존 문서의 재검토 지점

코드의 주된 조사 대상은 `heymoa-ai/.worktrees/app-595`의 PRO-34 병합·평가 수정본이다. 조사 중 HEAD가 `6273cde2 → ca3054b7 → ddf57725`로 이동했다. 아래 상세 판독은 주로 `ca3054b7` 시점이며, 일부 파일은 이후에도 같음을 다시 읽어 확인했다. 해당 트리에는 수정·추가 중인 평가 파일도 있었다. 따라서 이 문서를 최종 병합본의 검증 결과로 사용하면 안 된다. 실행 전 commit, dirty diff, 입력과 프롬프트를 묶어 별도 동결해야 한다.

비교 대상은 AI `dev`의 `128d0f49`, PRO-34의 `caabd042`, PRO-48 docs의 `c55829f`다. PRO-48 문서 전체를 새 요구에 맞게 승인·확정한 것은 아니다. 기존 PRD·architecture·QA와 아래 제안이 충돌하는 항목은 후속 결정으로 반영한다. 실행 범위는 LIVE·RELATIONS·EVALUATION·SUMMARY·PROJECT·AGENT·SERVER·WEB의 8개 lane, APP-600~APP-607로 묶는다. [이슈 연결](../issue-proposals/README.md)에서 lane별 책임과 상세 참고를 확인한다. 상세 설계 문서는 로컬 검토안이며 커밋·push하지 않았다.

| 확인한 코드·문서 | 무엇이 부족한가 | 이번 변경의 출발점 |
|---|---|---|
| [src/heymoa/infrastructure/agent/live/graph.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/live/graph.py) | `classifier`는 4단계 pipeline 전체이며 단일 LLM 호출이다 | 별도 앞단 분류기의 효용과 생성·연결 분리를 각각 실험 |
| [src/heymoa/infrastructure/agent/live/inputs/context.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/live/inputs/context.py) | 과거 발화를 작은 token window로 절단한다 | 요약 이전의 입력 손실도 관측 |
| [src/heymoa/application/services/live/retrieval.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/live/retrieval.py) | 이미 여러 순위축의 RRF를 쓰지만 shortlist 밖 항목은 연결할 수 없다 | 검색 누락과 모델 연결 실패를 분리 |
| [src/heymoa/infrastructure/policies/retrieval.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/policies/retrieval.py) | 회의 간 전사 검색 배포 정책은 VECTOR 단독이다 | 구현된 hybrid와 활성 정책을 구분해 비교 |
| [src/heymoa/infrastructure/rendering/meeting_summary.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/rendering/meeting_summary.py) | cluster 명제의 인용 발화만 요약 입력에 넣는다 | 원문 기반 coverage와 누락 근거 재조회 |
| [src/heymoa/application/services/meeting_summary_screening.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/meeting_summary_screening.py) | ID·cluster 배정 등 구조를 검사한다 | 구조적 coverage와 의미 보존을 별도 측정 |
| [src/heymoa/infrastructure/agent/chatbot/context/retrievers/scoped.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/chatbot/context/retrievers/scoped.py) | 회의 요약·프로젝트 승인 항목 기본 읽기는 이미 있다 | live/review/project의 입력·완결성·권한을 고도화 |
| [src/heymoa/application/services/context_sufficiency.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/context_sufficiency.py) | 현재 corrective의 충분성 판단은 낱말 overlap이다 | 의미적 충분성과 잘못된 확신을 비교 |
| [src/heymoa/infrastructure/tools/knowledge_graph.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/tools/knowledge_graph.py) | 승인 관계 traversal은 존재한다 | 질의 기반 진입점·허용 경로·완결성의 품질을 검증 |
| [benchmarks/grading/rubrics/live-batch.yaml](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/live-batch.yaml) | 누적 원장·참조 명제가 없는 smoke에 누락·정정 기준을 요구한다 | rubric 입력의 관측 가능성부터 복구 |
| [benchmarks/grading/rubrics/chat-turn.yaml](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/chat-turn.yaml) | 한 번의 도구 호출, 승인 앞 중단에 대한 등급 표현이 새 구조와 충돌한다 | 정상 종료 상태와 허용 궤적 집합으로 평가 |

기존 [PRD](../../prd.md)의 검색 현황은 배포 정책과 다시 맞춰야 한다. “이벤트 종류를 늘리지 않는다”, “읽기 agent와 community를 채택한다” 같은 기존 설계 선택도 최신 요구에 맞춰 재검토한다. 기존 도구를 그대로 유지할 의무는 없지만, 이미 해결된 부분까지 신규 도입으로 중복 발행하지 않는다.

## 요약 손실: 보존, 회수 가능성, 실제 회수를 나눈다

멘토의 의견은 설계 전제로 타당하다. 제한된 길이의 요약에 모든 향후 질문의 답을 담는다고 약속하기 어렵다. 그렇다고 필요한 정보가 반드시 제품에서 사라져야 하는 것은 아니다. 원문을 정본으로 보관하고 요약·명제·주제를 원문으로 돌아가는 표현으로 만들면, 압축과 조회를 함께 평가할 수 있다. QMSum은 긴 회의를 질문별 관련 구간과 요약으로 다루는 근거를 제공한다.[^1]

현재 요약 renderer는 `summary_content()`에서 명제의 `citations`를 모은 뒤 `if u.id in cited`인 발화만 넣는다. DTO에 전사 전체가 있다는 사실과 모델이 전사를 봤다는 사실은 다르다. 예컨대 “금요일 배포” 명제만 남고 “보안 검토 통과 시”라는 인접 발화가 인용에서 빠졌다면, 요약기는 조건의 존재조차 모른다. 추가 역할이나 더 좋은 문장 지시만으로 이 입력 결손을 해결할 수 없다.

```mermaid
flowchart LR
    S["확정 전사 · 원문 revision"] --> W["시점별 window"]
    W --> P["명제 원장"]
    S --> T["발화 기반 주제"]
    P --> M["회의 요약"]
    T --> M
    M --> C["질문별 근거 묶음"]
    P --> C
    S --> R["원문 재조회"]
    R --> C
    C --> A["답 · 검토안"]
```

손실 위치는 `source 미확정 / window 절단 / classifier 제외 / 생성 누락 / shortlist 제외 / 연결 실패 / code drop / apply 실패 / 군집 제외 / 요약 누락 / retrieval 누락 / 최종 답 누락`으로 기록한다. 여러 원인이 겹치면 최초 실패와 후속 전파를 함께 남긴다. 보지 못한 내용, 보았지만 누락한 내용, 잘못 바꾼 내용을 하나의 환각률로 합치지 않는다.

정답은 원문에서 독립적으로 만든 의미 단위다. 한 단위는 주체·행위·대상과 필요한 수치·시점·부정·조건·확정 상태를 포함하며, 복수 발화가 근거일 수 있다. 한 문장에 서로 독립적인 두 약속이 있으면 나누고, 조건을 떼면 뜻이 변하는 약속은 조건을 포함한다. 명제 kind는 평가 단위의 전제 조건이 아니다. 그래야 아직 정의하지 못한 내용의 누락도 찾는다. 원자 사실의 사실성과 내용 coverage는 FActScore와 ACU 기반 평가를 각각 참고하되, 동일 지표로 간주하지 않는다.[^2][^3]

**원문 전체로 LLM이 만든 요약은 비교군이지 gold나 이론적 상한이 아니다.** 기준 요약과 후보 요약이 같은 조건을 빠뜨릴 수 있다. LLM 초안 라벨은 원문 evidence로 검증하고 불일치뿐 아니라 두 평가자가 모두 동의한 표본도 무작위 감사한다. 같은 QMSum 계열의 ExplainMeetSum을 독립 holdout처럼 중복 세지 않는다.[^4]

## 지표 계약

아래는 제안 정의다. 실제 label 수와 baseline이 나오기 전에 목표 퍼센트를 지어내지 않는다. 분모가 없으면 `N/A`, 판단 입력이 모자라면 `CANNOT_ASSESS`, 실행 실패면 `FAILED`다. 이 셋을 0점이나 정답으로 바꾸지 않는다.

| 지표 | 분자 / 분모 또는 집계 | 필요한 정답·조건 |
|---|---|---|
| 직접 보존율 | 표현에 정확히 남은 필요한 gold 단위 / 해당 task·시점의 gold 단위 | 원문 독립 라벨; 원장·요약·최종 답 각각 |
| 중요 필드 손실률 | 누락·변조된 중요 필드 / 원문에서 확인한 중요 필드 | 주체·기한·수치·조건·부정·확정 상태별 분리 |
| 원문 연결 유효율 | 허용 범위·revision에서 복원되는 source ref / 기록한 source ref | 링크 존재와 semantic support는 별도 |
| 누락 정보 회수율 | 요약에 없지만 예산 안에 근거를 회수한 gold 단위 / 요약에 없는 필요한 gold 단위 | 원문에 없는 사실은 분모 제외 |
| 회수 후 사용 성공률 | 회수한 근거를 최종 답에 정확히 반영한 단위 / 회수한 필요한 단위 | 검색 성공과 생성 성공 분리 |
| 사실 precision | 근거가 실제 지지하는 출력 주장 / 검증 가능한 출력 주장 | unsupported·contradicted·unassessable 각각 보고 |
| 연결 대상 recall@budget | shortlist에 든 허용 정답 대상 / 해당 시점 허용 정답 대상 | 대상 미생성·미색인·budget 제외 별도 |
| 관계 정확성 | 끝점·label·방향·근거·시간 효과 각각의 정답 수 / 해당 판정 대상 | 단일 평균 전에 요소별 오류 벡터 |
| 충분성 판정 | 실제 불충분을 충분하다고 한 비율과 반대 오류 | 사람이 만든 answerable/unanswerable/partial |
| Agent 업무 성공 | 근거·scope·종료 상태를 만족한 case / 실행 대상 case | 정상 승인 대기는 성공 상태일 수 있음 |
| 운영 | p50/p95, productive cycle 지연, decision→apply, timeout, 비용, index lag | 모델·색인·재시도·judge 비용 포함 |

중요도 가중 점수는 보조값이다. 제품이 중요하다고 결정한 항목의 가중치와 무가중 결과를 함께 공개한다. 답 없음에서 절제한 답, 도구 장애 때문에 답을 못 한 경우, 근거가 있는데 잘못 거절한 경우를 나눈다. 빈 출력을 내면 factual precision의 분모가 없을 수 있지만 task recall과 업무 성공은 실패할 수 있다.

검색 qrels는 단일 gold 문서만 강제하지 않는다. 같은 사실을 지지하는 대체 근거 집합과 멀티홉의 충분한 근거 집합을 구분한다. “프로젝트의 미해결 질문 전부”는 top-k 관련도만으로 성공을 판단하지 않고 페이지·버전·목록 완결성을 확인한다.

## 실시간 rubric과 사후 benchmark의 역할

추가 지정 자료 [「17. Evaluation」 검토](evaluation-document-review.md)의 §17.4.1과 Figure 155는 요소 분해 후 binary 판정, AND·OR·가중합·Likert 조립을 제시한다. 이를 criterion registry로 구체화한다. 각 criterion은 정의·입력·예/반례·분모·적용 조건·version을 갖고, 평가기는 실제 trace의 해당 필드를 읽는다. 필수 권한·승인 불변식은 AND gate로, 대체 가능한 충분 근거 경로는 명시된 OR 조건으로, 수정 부담은 교정된 가중합이나 등급으로 표현한다. 가중합이 필수 위반을 상쇄하게 하지 않는다.

Unknown이 섞인 집계는 pass로 처리하지 않는다. 필수 AND의 미판정은 미완료이며, OR은 하나의 완전한 허용 경로가 입증된 경우에만 통과한다. 관측률과 score를 함께 내고, 정답이 없는 PPL·ROUGE·BERTScore를 사실 보존의 대체 지표로 쓰지 않는다. DOCX의 PPL 산술·혼동행렬·RAGAS 예제에는 수정할 부분이 있어 원문 예시를 그대로 실행 규격으로 채택하지 않았다.

실시간 rubric은 현재까지 본 자료의 의미적 위험을 판정한다. 미래 전사나 보지 못한 전체 원장을 요구하지 않는다. 사후 benchmark는 독립 gold와 전체 replay로 누락·누적 오차까지 측정한다. CheckEval의 체크리스트 분해는 참고할 수 있지만 한국어 live에서의 타당성은 따로 검증해야 한다.[^5]

| 계층 | 확인할 내용 | 담당 |
|---|---|---|
| 입력·출력 계약 | source ID 존재, 범위, cutoff, revision, schema, 허용 상태 전이 | 코드 |
| 의미 판정 | 주장 지원, 조건·부정 보존, 종류 적합, 연결 방향, 근거 충분성 | 교정한 LLM judge + 표본 사람 판정 |
| 실행 정책 | 추가 검색·부분 답·보류·오류 처리·예산·승인 | orchestrator/application 코드 |
| 평가 신뢰성 | human anchor, 오류 주입, 반복·순서 민감도, 결측률 | 오프라인 평가 |

제안 출력은 `criterion_id`, `subject_id`, `as_of_sequence`, `input_revision`, `verdict`, `evidence_refs`, `error_instances`, `missing_information`, `assessment_status`다. verdict는 적용 가능한 항목에 `MET/UNMET/CANNOT_ASSESS`, 비적용은 `NOT_APPLICABLE`로 구분한다. `missing_information`은 현재 질문을 답하는 데 부족한 항목이며, 원문 전체의 gold 누락 수를 실시간으로 안다는 뜻이 아니다. `grade 1~5`는 필요하다면 오류 벡터에서 도출하는 수정 부담의 보조 요약으로 유지한다.

LLM이 내린 낮은 점수를 곧바로 삭제·승인·권한 확장의 명령으로 쓰지 않는다. 초기에는 코드 검사와 비동기 shadow judge를 붙이고, 판단 정확성과 추가 비용을 확인한 후 일부 의미 판정을 bounded recovery에 사용한다. 오래된 revision에 대한 judge 결과는 최신 상태를 덮어쓰지 않는다. Judge 장애를 품질 통과로 기록하지 않고 전사 수집 경로와 분리한다. 구체 hook과 예시는 [평가 기반 이슈](../issue-proposals/benchmark-rubric.md)에 있다.

충분성 판정은 근거가 없는 답을 줄이는 데 유용한 후보이나, 자체 confidence를 정확한 확률로 간주하지 않는다. Sufficient Context 연구가 제시하는 질문과 근거의 관계를 참고해 현행 overlap과 비교한다.[^6]

## PRO-34·APP-595 벤치마크와 합치는 방식

[docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md)와 [docs/issues/APP-595-merge-pro-34-and-evaluation/docs/judge-prompt-principles.md](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/docs/issues/APP-595-merge-pro-34-and-evaluation/docs/judge-prompt-principles.md)는 실제 builder 재사용, 전체 전사와 정보손실 비교, 원자 주장·시점·결측·판정자 교정을 이미 추진한다. PRO-48이 동일 runner와 judge 체계를 복제하면 안 된다. 계획된 항목은 APP-595 완료 증거를 인수한다. 부족한 공통 모듈은 AGENT(APP-605)가 소유하고, 각 lane은 자신의 criterion·데이터·runtime hook을 해당 lane 이슈 안에서 보탠다.

| 조사 시 공백 | 처리 |
|---|---|
| live smoke가 누적 상태를 재현하지 못함 | fixture 기반 단일 snapshot 비교와 stateful replay를 분리; 최종 gate는 누적 replay |
| 일부 meeting lane rubric이 실행 안 함으로 표시됨 | relation/evaluation/summary/프로젝트 변경의 실제 실행·출력 보존을 확인하고 채점 |
| `rubric.missing`이 judge prompt에 전달되지 않음 | 결측을 renderer·schema·집계까지 관통시키는 APP-595 인수 조건 |
| judge는 grade·fix tag 하나만 반환 | 근거·다중 오류·판단 불가 계약 추가 |
| 검증 gate가 주입 반응을 확인하지 않고 평균 차이가 반복 오차를 상쇄할 수 있음 | case별 반복 불일치와 오류 주입 민감도를 gate에 포함 |
| policy/prompt hash 일치를 “동작 같음”으로 표시 | 동일 설정의 증거로 한정; tool bundle·scope·state adapter·renderer·적용 결과 비교 추가 |
| grade와 fix tag에서 환각을 대리 집계 | 실제 주장별 support 지표로 보완; 대리값의 이름과 한계 명시 |

근거: [benchmarks/grading/judge.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/judge.py), [benchmarks/grading/rubric.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubric.py), [benchmarks/grading/verification.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/verification.py), [benchmarks/correspondence.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/correspondence.py), [benchmarks/report/metrics.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/report/metrics.py). 이것은 수정 중인 코드에 대한 인수 체크이며, APP-595가 이미 해결한 항목을 다시 구현하라는 뜻은 아니다.

데이터 선정 문서는 [docs/issues/APP-595-merge-pro-34-and-evaluation/docs/dataset-selection.md](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/docs/issues/APP-595-merge-pro-34-and-evaluation/docs/dataset-selection.md)를 따른다. 실제 한국어 전사, 기존 정정 실험, synthetic, 영어 공개 회의 자료는 역할이 다르다. 기존 튜닝에 사용한 정정 사례를 새 holdout으로 부르지 않는다. 문서에 기재된 자료 규모는 이번 검토에서 parquet 전수 대조하지 않았으므로 표본 확보 완료나 품질 보증으로 쓰지 않는다.

## 실험 순서와 채택 규칙

1. **자료와 판정 계약 동결:** 원문 회의 단위로 tune/bench/holdout을 나누고 같은 회의의 질문·요약·명제·번역·파생 synthetic이 경계를 넘지 않도록 provenance group을 둔다. 교차 프로젝트 질문은 연결된 프로젝트와 회의의 누출도 점검한다.
2. **원인 분리:** retrieval은 gold snapshot에서, 생성·연결은 동일한 oracle shortlist에서, orchestration은 동일 retrieval replay에서 비교한다. Oracle 조건은 원인 진단이며 제품 성능으로 보고하지 않는다.
3. **구성요소 선택:** prompt만, retrieval만, 역할 분리만 바꾼 결과를 먼저 얻는다. 예시·모델·군집·fusion 전체 조합을 처음부터 곱하지 않는다.
4. **누적 통합:** 상위 후보를 실제 builder와 stateful replay로 합쳐 과거 오답의 전파, 정정·취소·검토·승인·후속 질문까지 측정한다.
5. **shadow와 배포:** 온라인 판정자와 Guardrail의 오탐·지연을 관측하고, 사전에 정한 회귀·운영 기준을 통과한 구성만 승격한다.

요약 실험은 `현재 명제 기반 요약`, `원문 기반 요약`, `명제+주제+원문 회수`, `이전 조건+충분성에 따른 재조회`를 비교한다. 가능한 비교는 출력 길이와 총 실행 예산을 맞춘다. 전체 원문을 무제한 제공한 진단 조건은 별도 열에 둔다. 명제 입력 개선이 요약 품질 향상을 설명하는지 확인하려면 같은 요약기를 고정하는 실험이 필요하다.

개선폭은 같은 case의 paired 차이로 보고하며, 신뢰구간은 상관된 배치·주장이 아니라 원본 회의 또는 프로젝트 group을 재표집해 산출한다. 작은 slice는 미확인으로 남긴다. 후보를 많이 탐색한 dev 결과로 우월성을 선언하지 않고 잠근 holdout에서 한 번 확인한다. 임계값·허용 손실·중요 항목은 holdout을 열기 전에 정한다. 검증셋에서 권한 우회·잘못된 승인 같은 필수 불변식 위반은 허용하지 않되, 관측 0건을 운영에서의 위험 0으로 해석하지 않는다.

## Personal-Note와 저서를 적용하는 범위

개인 노트는 유용한 설계 자산이지만 제품에서의 실험 결과는 아니다. 기술 노트와 관련 책 정리를 읽었으며 일기 자료는 사용하지 않았다. 책 전체를 원문으로 정독했다는 의미도 아니다. 아래는 확인한 정리와 공개 원자료를 설계로 연결한 범위다.

| 자료 | 가져올 개념 | 그대로 옮기지 않을 주장 |
|---|---|---|
| [PARA/01. 프로젝트/Agentic/Context Engineering/04-압축과 요약 전략.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/Context%20Engineering/04-%EC%95%95%EC%B6%95%EA%B3%BC%20%EC%9A%94%EC%95%BD%20%EC%A0%84%EB%9E%B5.md) | 원문은 보존하고 압축 표현에서 근거를 회수; 반복 압축 손실 측정 | 설명용 확률을 제품 성능으로 인용 |
| [PARA/01. 프로젝트/Agentic/RAG/06-Evaluation/05-Agent·RAG·GraphRAG 통합 평가 설계.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/RAG/06-Evaluation/05-Agent%C2%B7RAG%C2%B7GraphRAG%20%ED%86%B5%ED%95%A9%20%ED%8F%89%EA%B0%80%20%EC%84%A4%EA%B3%84.md) | 결과·과정·근거·운영 분리, 허용 경로 집합 | 모든 task를 단일 점수로 축약 |
| [PARA/01. 프로젝트/Agentic/RAG/RAG.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/RAG/RAG.md) 및 한국어 검색 노트 | 실측이 없는 morphology·fusion 가설의 목록 | RRF 무튜닝, 특정 분석기 우위, GraphRAG 보편 우위 |
| [PARA/03. 자원/Book/Essential GraphRAG/EGR-06 LLM으로 지식 그래프 구축.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/03.%20%EC%9E%90%EC%9B%90/Book/Essential%20GraphRAG/EGR-06%20LLM%EC%9C%BC%EB%A1%9C%20%EC%A7%80%EC%8B%9D%20%EA%B7%B8%EB%9E%98%ED%94%84%20%EA%B5%AC%EC%B6%95.md) | schema로 추출 역할을 제한하고 원문 chunk와 graph를 연결 | structured output만으로 의미 검증이 끝난다는 해석 |
| [PARA/03. 자원/Book/Mastering Retrieval-Augmented Generation/MRAG2-09 Prompt Templates.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/03.%20%EC%9E%90%EC%9B%90/Book/Mastering%20Retrieval-Augmented%20Generation/MRAG2-09%20Prompt%20Templates.md) | 지시·질문·근거·출력 분리, 동적 예시와 template registry | 옛 API 예제와 특정 prompt 기법의 효과를 그대로 채택 |
| [PARA/03. 자원/Book/Mastering RAG/03-프롬프팅으로 환각 줄이기.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/03.%20%EC%9E%90%EC%9B%90/Book/Mastering%20RAG/03-%ED%94%84%EB%A1%AC%ED%94%84%ED%8C%85%EC%9C%BC%EB%A1%9C%20%ED%99%98%EA%B0%81%20%EC%A4%84%EC%9D%B4%EA%B8%B0.md) | 생성과 검증의 역할 분리 후보 | 감정·persona·CoT 문구 추가를 기본 품질 대책으로 삼기 |
| [PARA/01. 프로젝트/Agentic/Prompt Engineering/06-프롬프트 버전관리와 A-B.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/Prompt%20Engineering/06-%ED%94%84%EB%A1%AC%ED%94%84%ED%8A%B8%20%EB%B2%84%EC%A0%84%EA%B4%80%EB%A6%AC%EC%99%80%20A-B.md) | 숫자 version·renderer·tool schema를 함께 고정, paired 회귀 | 예제 표본 수와 threshold를 제품에 그대로 적용 |

*Essential GraphRAG*의 출판사 자료와 공개 6장은 데이터 모델을 명시한 추출을 확인하는 근거다.[^7] Bose의 *Mastering Retrieval-Augmented Generation*은 출판사에서 저자·구성·prompt/agentic 장을 확인했고 상세 구현 아이디어는 위 개인 정리를 참고했다.[^8] Galileo 자료는 실무 지침으로 분류하며 통제 실험의 증거로 승격하지 않는다.[^9]

프롬프트는 정의·포함/제외 조건·예시·반례를 버전 관리하고 역할별로 조립하는 안을 우선한다. DSPy는 선언적 module과 metric 기반 최적화의 연구 근거다. 이 설계에서 단순 template compiler와 DSPy의 학습·최적화 compiler는 구분한다. 프레임워크 채택은 선택 사항이며 dev에서 예시·지시를 최적화하고 별도 holdout으로 검증한다.[^10]

## 8개 lane의 병렬 실행과 이슈 경계

실행 이슈와 구현 브랜치는 lane마다 하나씩, 최대 8개다. 프롬프트·모델·검색·군집 대안마다 이슈나 구현 브랜치를 만들지 않는다. 상세 기술 문서는 비교 근거이며 실행 단위를 추가하는 목록이 아니다.

| Lane | 이슈 | 소유 범위와 독립 작업 |
|---|---|---|
| LIVE | APP-600 | 명제 registry/compiler·retrieval·classifier·chaining·온라인 rubric. 고정 원장과 oracle shortlist로 비교 |
| RELATIONS | APP-601 | 관계 온톨로지·상태 효과·담당/기한 assignment. 원문·정답 관계 fixture로 비교 |
| EVALUATION | APP-602 | 결정 명확성·할 일 구체성·남은 질문 관찰. assignment를 소비하며 추출기를 중복 구현하지 않음 |
| SUMMARY | APP-603 | 명제 독립 발화 군집·Leiden·손실·원문 회수. 원문 gold와 고정 입력으로 비교 |
| PROJECT | APP-604 | 변경·충돌·개념 요약·프로젝트 간 연결. 승인 snapshot과 revision replay로 비교 |
| AGENT | APP-605 | orchestrator·scope·한국어 retrieval/graph·웹 gateway·guardrail. tool replay와 공통 평가 모듈 인수 |
| SERVER | APP-606 | AI 여섯 lane의 원문·revision·권한·결과·event 수신·저장·적용. mock으로 준비 후 실제 계약 인수 |
| WEB | APP-607 | 서버 계약의 결과·검토·진행·부분 결과·출처 표시. mock으로 준비 후 서버 계약 인수 |

APP-595 실행 기반을 재사용하고 AI 여섯 lane을 병렬 진행한 뒤 SERVER → WEB 순서로 실제 계약을 연결한다. 공통 선행 작업은 원문 ID·revision·trace·판정 입력의 최소 계약을 맞추는 한 차례다. 모든 라벨 완료를 기다리지 않고 작은 동결 fixture로 개발하며 채택 판정에는 잠근 평가셋을 사용한다.

공통 runner·누적 replay·benchmark를 복제하지 않는다. APP-595에서 인수하지 못한 공통 모듈은 APP-605의 한 담당자가 수정하고, 각 lane 담당자는 자신의 criterion·fixture·회귀 검증을 책임진다. LIVE의 검색은 연결 대상 회수, AGENT의 검색은 질문별 근거 회수를 소유하며 공유 adapter를 동시에 수정하지 않는다.

lane별 구현 worktree·브랜치 안에서 후보를 config/run으로 비교한다. run ID·결과 경로·색인 namespace를 나누고 모델 출력·ranked list를 캐시해 fusion sweep과 오류 분석을 병렬 계산한다. 실험 전용 이슈·구현 브랜치, 프롬프트 전용 이슈·브랜치는 추가하지 않는다. GPU/API 동시 호출은 별도 예산으로 제한한다.

각 lane 이슈는 `관측 실패 → 가설 → 구조/입력 변경 → 대조 실험 → 채택/기각 → 회귀/되돌리기`를 포함한다. 기각된 대안도 run 결과로 남기지만 그 보고만으로 lane 전체 완료를 선언하지 않는다. 선정 변경과 필요한 소비자 계약·누적 통합 replay·운영 gate를 해당 lane의 완료 조건으로 검증하며 별도 통합 이슈는 만들지 않는다.

## 남은 결정

설계 작업을 막지 않는 전제는 명시하고 진행한다. 기본은 원문과 revision 보존, 승인 기억의 정본 유지, 내부·외부 근거 구분, 실시간 judge shadow 실행이다. Live의 허용 지연·평가 비용, 중요 정보의 가중치, 선택 scope 밖의 허용된 검색 확장 정책은 baseline과 제품 판단을 함께 보고 정한다. OpenRouter Gateway는 모델·웹 접근 재사용의 후보 경로이며 연결 성공과 검색 품질은 별도 인수한다.

이 묶음은 원문·코드·문헌을 연결한 **1차 변경 제안**이다. 실제 모델별 순위, 한국어 morphology 이득, 역할 분리의 순이득, Guardrail 오탐률은 미확인이다. 다음 산출물은 문서를 더 늘리는 일이 아니라 각 이슈의 동결 입력·출력·지표가 들어 있는 최초 비교 보고서다.

## 출처

[^1]: Zhong et al., [QMSum: A New Benchmark for Query-based Multi-domain Meeting Summarization](https://aclanthology.org/2021.naacl-main.472/), NAACL 2021. 질문별 회의 근거와 요약 평가.
[^2]: Min et al., [FActScore](https://aclanthology.org/2023.emnlp-main.741/), EMNLP 2023. 원자 사실 기반 factual precision; 원문 누락 recall과 구분.
[^3]: [Revisiting the Gold Standard: Grounding Summarization Evaluation with Robust Human Evaluation](https://aclanthology.org/2023.acl-long.228/), ACL 2023. ACU 기반 내용 평가와 인간 평가 설계.
[^4]: [ExplainMeetSum](https://aclanthology.org/2023.acl-long.731/), ACL 2023. 회의 요약의 evidence annotation; QMSum 계열 자료의 중복 고려.
[^5]: Lee et al., [CheckEval](https://aclanthology.org/2025.emnlp-main.796/), EMNLP 2025. checklist 기반 평가자 신뢰성.
[^6]: Joren et al., [Sufficient Context: A New Lens on Retrieval Augmented Generation Systems](https://arxiv.org/abs/2411.06037), 2024/ICLR 2025. 질문에 대한 context 충분성.
[^7]: Tomaž Bratanič·Oskar Hane, [Essential GraphRAG](https://www.manning.com/books/essential-graphrag), Manning, 2025; [공개 6장](https://www.manning.com/preview/essential-graphrag/chapter-6). Schema 기반 지식 추출.
[^8]: Ranajoy Bose, [Mastering Retrieval-Augmented Generation](https://link.springer.com/book/10.1007/979-8-8688-1808-0), Apress, 2025. 출판사 소개·목차와 개인 책 정리 참고.
[^9]: Galileo, [Mastering Gen-AI Series](https://docs.galileo.ai/learn/mastering-gen-ai-series), 조사일 확인. 실무 가이드의 출처 확인.
[^10]: Khattab et al., [DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines](https://arxiv.org/abs/2310.03714), 2023/ICLR 2024. 선언적 pipeline과 metric 기반 최적화.

# 회의 EVALUATION과 프로젝트 변경 분석의 개선 참고 설계

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03).
>
> | 변경안 | 판정 | 근거 |
> |---|---|---|
> | EVALUATION lane(APP-602) | **이슈 취소** (2026-09-14). 평가 개선은 APP-781(APP-774 하위)로 옮겨 들어갔다 | Linear APP-602, APP-781 |
> | 평가의 축별 고정 루브릭 | **들어감 (축 수준).** 세 축마다 「고칠 것」·「확인할 것」 문장, 루브릭 버전 v1, 기본 켬. criteria·scope는 코드가 채운다. 원자 criterion·판정 불확실성 필드는 아직 구현 안 됨 | `meeting-analysis.yml` `evaluation.rubric`, APP-781 #207·#213 |
> | 담당·기한 결과를 평가 입력으로 소비 | **보류.** 넣으려면 평가를 관계 뒤로 옮겨야 해 병렬 이득(APP-774 #206)을 잃는다 | APP-781 artifact |
> | 날짜 기준일·먼 정정 회수 (APP-601 assignment 몫) | **미확인.** APP-601은 관계 어휘·다듬기로 Done 처리됐고 assignment 변경 기록은 찾지 못했다. 할 일 정리(화자 매핑·문장 정정·회의 간 연결)는 APP-827(Backlog) | Linear APP-601·APP-827 |
> | PROJECT 승인 근거 대비 변경 판정(APP-604) | **아직 착수 안 됨** (Backlog). 그사이 개념 요약 인용 하나만 버리기(APP-820), 지식 탐색 조각 읽기(APP-817)는 들어갔다 | Linear APP-604 |
>
> 관련: APP-602(Canceled), APP-604(Backlog), APP-774·APP-781, APP-817·APP-820(Done), APP-827·APP-835(Backlog).

소속 lane: APP-602 EVALUATION과 APP-604 PROJECT. 담당·기한 assignment는 APP-601 RELATIONS가 소유한다.
이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

조사: 2026-09-14. 갱신: 2026-10-03. 상태: 1차 설계 제안. EVALUATION은 APP-781에서 일부 들어갔고, PROJECT는 미착수다.
09-14 코드 기준은 heymoa-ai `app-595` worktree HEAD `e48e1918`였다. 2026-10-03에 아래 경로가 `origin/dev`에 모두 있음을 다시 확인했다. 운영 배포·실험 통과를 뜻하지 않는다.

## 두 lane의 역할과 연결

결론: EVALUATION은 회의 결과물을 관찰하고, PROJECT는 승인된 지식과의 관계를 판정한다. 둘 다 승인 권한이 없다.

| lane | 하는 일 | 하지 않는 일 |
|---|---|---|
| EVALUATION | 회의 결과물의 결정 명확성·할 일 구체성·남은 질문을 관찰하고 개선을 제안 | 담당·기한 추출 (RELATIONS 영역의 assignment 호출) |
| PROJECT | 이번 회의가 승인된 프로젝트 지식·할 일과 어떤 관계이고 무엇을 바꾸려는지 비교 | 프로젝트 전반 요약에 변경 승인 권한 주기 |

- PROJECT 안에서도 회의 대비 변경 제안과 프로젝트 전반 요약은 다른 호출이다.
- 회의 뒤 분석은 지금 LangGraph 그래프 하나로 돈다. EVALUATION은 RELATIONS를 기다리지 않고 함께 돌고, 결과만 RELATIONS → EVALUATION → SUMMARY 순으로 낸다 (APP-774 #206).
- 공통 판정은 [요구사항 검토](../research/requirements-review.md), 관계 의미는 [온톨로지 제안](ontology-clustering.md)을 따른다.

```mermaid
flowchart LR
    START["회의 명제 · 발화"] --> REL["RELATIONS<br/>관계 · 담당 매핑"]
    START --> EVAL["EVALUATION<br/>축별 관찰"]
    REL --> SUM["SUMMARY<br/>안건 요약"]
    REL --> PROJ["프로젝트 대비<br/>승인 항목과의 관계"]
    REL -.->|"보류: 담당 · 기한 공백"| EVAL
    EVAL --> OUT["결과 순서<br/>RELATIONS → EVALUATION → SUMMARY"]
    SUM --> OUT
```

## 확인한 현재 구현

| 경로 (heymoa-ai `origin/dev`) | 확인한 사실 | 보완할 평가·설계 |
|---|---|---|
| `src/heymoa/infrastructure/agent/analysis/meeting.py` | EVALUATION은 회의 렌더 → `EvaluationOutput`. assignment·project-relations는 별도 호출 | 호출별 품질과 결합 시 정보 전달 손실 |
| `src/heymoa/application/dto/meeting_analysis/result.py` | `DECISION_CLARITY`·`ACTION_SPECIFICITY`·`REMAINING_QUESTIONS`, 관찰·제안·원본 참조 필수 | 항목별 재현 가능한 루브릭과 판정자 보정 |
| `src/heymoa/infrastructure/policies/prompts.yml` (`meeting/evaluation`) | 결과물 평가만 허용. 개인 능력·성향·순위·발화량 점수 제외 | 점수 추가로 사람 평가가 들어오지 않는 범위 유지 |
| `src/heymoa/infrastructure/policies/meeting-analysis.yml` `evaluation` | **새로 들어감.** 고정 루브릭 v1 기본 켬, 모델 gpt-6-luna(effort low), 90초 | 아래 「APP-781이 들인 것」 |
| `src/heymoa/application/services/meeting_assignments.py` | 인용 주변 window, 유효 참조·날짜 형식 검사. 화자 처리가 없으면 확정 담당을 후보로 내림 | 의미 근거·시간 기준·멀리 떨어진 정정 회수 |
| `src/heymoa/domain/value_objects/project_relation.py` | `REPLACES`·`COEXISTS`·`CONFLICTS_WITH`·`REFINES`·`COMPLETES`·`CANCELS`·`MENTIONS`와 방향 규칙 | 충돌/대체·보강/종료 효과의 사례 기반 검증 |
| `src/heymoa/application/services/meeting_project_relations.py` | 끝점·철회·종류 방향 검사. 완료·취소로 상태 변경 제안을 코드가 구성 | 출력 순서와 불확실성이 변경 제안에 미치는 영향 |
| `src/heymoa/application/dto/project_analysis/input.py` | `approval_version`, `complete`, `consistent`, 끝점 revision·근거 무결성 | 시점·revision 변경 중 분석 결과 재검증 |
| `src/heymoa/infrastructure/agent/analysis/project.py` | CONCEPT_SUMMARY 목적의 구조화 요약 | 변경 분석과 분리된 요약 완전성·출처 평가 |

- 기존 `EvaluationObservation`은 참조가 있는지 검사한다. 참조가 관찰의 의미를 지지하는지는 별도 판정이 필요하다.
- 날짜 문자열 파싱 성공은 발화의 상대 기한을 맞게 해석했다는 증거가 아니다.
- `REFINES`는 지금도 `ends_target=True`다. 단, 도착이 ACTION_ITEM이면 종료하지 않는다 (`project_relation.py`). 버그로 단정하지 않고, 보강이 항상 기존 결정을 종료해야 하는지 설계 검토 대상으로 둔다.

## APP-602 EVALUATION의 근거 기반 결과물 평가

> APP-602는 취소됐다. 아래 설계 중 일부는 APP-781이 다른 단위로 들였다. 나머지는 아직 구현 안 됨이다.

### APP-781이 들인 것

출처: heymoa-ai `docs/issues/APP-781-call-shapes/artifact.html`, `meeting-analysis.yml` 주석.

| 변경 | 전 | 후 |
|---|---|---|
| 루브릭 고정 (#207) | 프롬프트만. 모델이 criteria·scope를 냄 | 축별 「고칠 것」·「확인할 것」과 결정 정의(`live.yml` `judge.criteria.DECISION`)를 지시 뒤에 붙임. criteria·scope는 코드가 루브릭 버전과 명제·발화 수로 채움. 좋은 점은 관찰로 내지 않음 |
| 라벨 해석 (#213) | 라벨 뒤에 설명이 붙으면 관찰이 전부 버려져 EVALUATION 영역이 통째 실패 | 앞 라벨로 읽고 틀린 관찰만 버림 |
| 고정 루브릭 기본 켬 (#213) | — | Codex로 잰 35회의(AMI 20·우리 회의 15)에서 관찰이 회의당 8.2 → 5.3, 칭찬 관찰 0, 조언·사례가 할 일로 잘못 오른 것을 짚는 관찰 4 → 12건 |
| 관측 | — | `evaluation.observation{axis,rubric}`·`dropped{axis,reason}`·`unavailable{rubric}`. 로그에 회의 본문 없음 |

지금 축별 루브릭 문장 (`meeting-analysis.yml` `evaluation.rubric`, version v1):

| 축 | 고칠 것 | 확인할 것 |
|---|---|---|
| DECISION_CLARITY | 정한 것과 제안·조언이 섞였거나, 무엇을 정했는지 발화로 확인되지 않음 | 정했지만 범위나 조건이 빠짐 |
| ACTION_SPECIFICITY | 할 일이 아닌 것(조언·일반 절차·필요·구상·이미 한 일)이 할 일로 올랐거나 대상이 모호 | 할 일은 분명한데 담당이나 기한이 발화에 없음 |
| REMAINING_QUESTIONS | 열린 물음이 결정처럼 기록됨 | 열린 물음은 있지만 다음 처리(누가·언제)가 없음 |

한계: 측정 학생은 Codex gpt-5.6-sol 한 회차였고 운영 모델은 gpt-6-luna다. 관찰이 전부 스키마를 어기면 출력 검증이 통째로 실패해 버린 관찰이 관측에 남지 않는다 (운영 strict 모드에서는 오지 않는 경우로 받아 둠).

### 담당·기한의 소유

EVALUATION은 assignment 결과와 원문을 소비해 담당·기한의 결손을 관찰한다. 담당·기한 추출, 날짜 기준일 공급·정규화, 먼 정정의 회수는 RELATIONS lane의 assignment 작업(APP-601)이 소유한다. 아래 교차 사례는 두 출력의 정합성 검증이다. EVALUATION으로 추출기를 옮기는 범위가 아니다.

> 현재: 평가 입력에 담당·기한 공백을 넣는 것은 보류됐다 (APP-781). 그래서 아래 교차 검증은 아직 할 수 없다.

### 변경 전후

| 입력 상황 | 현재 코드·검증 범위 | 제안 결과 |
|---|---|---|
| 담당 없는 할 일 | 루브릭 「확인할 것」이 담당·기한 부재를 짚는다 | 담당 미정 관찰·해당 원문 근거·확인 질문 |
| 「제가 할게요」와 화자 미확정 | assignment 선별이 확정을 후보로 낮춤 | EVALUATION도 특정 개인을 확정하지 않고 식별 부족을 표시 |
| 상대 기한 뒤 늦은 재분석 | 프롬프트가 `analysis_date`를 오늘로 사용 | 발화 기준일·timezone·재분석 시점을 구분해 같은 발화의 날짜를 일관되게 해석 |
| 「금요일까지 가능할까요?」 | 날짜 형식만으로 의문/약속을 가릴 수 없음 | 요청·가능성·확정 약속을 구분하고 확정 기한을 보류 |
| 멀리 떨어진 정정 | 인용 주변 window가 기준 | 필요한 추가 원문을 찾아 정정 전후와 최종 유효 판단을 연결 |
| 구현 난이도 정보 부재 | 결과물 평가를 요청 | 「실행 불가능」 단정 대신 필요한 의존·자원 정보가 없다고 관찰 |

### 구체 변경안

| 변경안 | 상태 |
|---|---|
| rubric을 axis 아래의 원자적 criterion으로 정의하고 criterion ID·버전·근거·판정·불확실성을 기록 | 부분. 축 수준 루브릭과 버전만 있음 |
| 결정 명확성은 결정 대상·선택·조건·유효 시점·확정 여부를 나눠 판정 | 미확인 |
| 할 일 구체성은 행동·산출물·담당·기한·의존 조건을 나누고, 모든 업무에 기한이 필수라고 가정하지 않음 | 미확인 |
| 실행가능성은 원문에 드러난 자원·의존·합의 여부만 평가. 개인 역량·일반적 난이도를 사실로 채우지 않음 | 프롬프트가 개인 능력 평가를 금지 |
| 남은 질문은 열림·답변됨·철회·일부 해결을 구분하고 답변 근거를 되짚음 | 미확인 |
| 사실 관찰과 제안을 별도 필드로 유지. 개선 제안에 없는 담당자·날짜를 기정사실로 넣지 않음 | 관찰·제안 필드 분리 있음 |
| 원문 주체는 화자와 책임자를 분리. 타인 발언 인용·대리 보고·공동 담당·동명이인 반례를 둔다 | 미확인. 화자 매핑은 APP-827(Backlog) |
| EVALUATION은 APP-601의 기한 원표현·기준일·timezone·판정 상태를 소비해 관찰 근거로 연결 | 보류 |
| APP-601은 `analysis_date`와 실제 회의일·재분석일을 대조하고 기준일 공급·날짜 정규화·정정 회수 trace를 만든다 | 미확인 |
| 날짜 추출·정규화 비교 실험은 APP-601에서. EVALUATION은 미정·모호한 결과를 잘못된 확정 관찰로 바꾸지 않는지 검증 | 미확인 |
| 기준일·주체가 모호하면 abstain과 후보·확인할 정보를 돌려준다. 무정보와 여러 후보 사이의 불확실성을 구분 | 미확인 |

### 비교실험과 판정

| arm | 비교 | 측정 | 상태 |
|---|---|---|---|
| EVAL 기준선 | 현행 프롬프트 / 원자 criterion 루브릭 | gold 누락 탐지·오탐·근거 지지 | 축 루브릭으로 대체 실행 (위 APP-781 결과). gold 대비 precision/recall은 미확인 |
| EVAL 맥락 | 명제 + 현재 렌더 / 필요한 원문 확장 | 요약·명제 누락의 복구와 추가 비용 | 미실험 |
| APP-601 날짜 결과 인수 | 직접 출력 / 기준일 명시 + 정규화의 저장된 결과 | EVALUATION의 기한 결손 관찰·오탐 | 미실험 |
| APP-601 책임 결과 인수 | 화자 없음·라벨·이름·대리 발언 | 미확정 담당을 확정 관찰로 바꾼 비율 | 미실험 |
| 교차 정정 | 가까운 정정 / 먼 정정 / 재철회 | assignment의 최종 담당·기한과 평가 관찰의 정합, 질문 상태 | 미실험 |

분모:

- 누락 탐지 recall의 분모는 사람이 확인한 결과물 결손 수, precision의 분모는 모델이 낸 결손 수다.
- 근거 충실성의 분모는 관찰 수다. 사실 관찰과 개선 제안을 섞지 않는다.
- 담당·기한 확정 precision과 coverage는 APP-601이 산출한다. EVALUATION은 인수한 assignment의 불확실성·결손을 관찰에 정확히 반영했는지 따로 센다.
- 보류 모델이 전부 회피해 통과하지 않도록 coverage·후보 recall과 위험한 오확정을 함께 본다.
- 사람 간 일치와 LLM 판정자의 F1·반복 편차를 검증한 뒤 rubric을 자동 채점에 쓴다. 벤치마크 루브릭은 `benchmarks/grading/rubrics/meeting-evaluation.yaml`이다.
- 품질 비열등 한계·critical false positive 상한·비용 상한은 파일럿으로 보정하고 test 전에 고정한다.

## APP-604 PROJECT의 승인 근거 대비 변경 판정

> **아직 착수 안 됨** (APP-604 Backlog). 아래는 설계다.

### 변경 전후

| 사례 | 현재 코드·검증 범위 | 제안 판정 |
|---|---|---|
| 같은 대상의 상충 진술 | `CONFLICTS_WITH`와 `REPLACES`를 프롬프트로 구분 | 내용 양립 불가와 실제 대체 의사를 별도 증거로 판정 |
| 조건이 다른 방침 | `COEXISTS`·conditions 지원 | 대상·조건·시점이 다르면 충돌 오탐을 피함 |
| 세부 보강 | `REFINES`는 기존 결정 종료 제안 | 보강 후 기존 결정의 유효성 gold로 종료 효과를 검증 |
| 완료와 취소가 함께 출력 | 같은 끝점에서는 먼저 온 상태 관계를 유지 | 순서 교환 실험 후 상충 후보 보류·근거 재판정 정책 비교 |
| 담당·기한 해제 | `FieldChange(None)`와 미변경 `None` 구분 | 누락·해제·변경을 끝까지 보존하고 변경 의사를 확인 |
| 승인본이 분석 중 갱신 | snapshot에 revision 있음 | 제안 생성 기준과 반영 시점 revision을 대조해 재검토 |

### 구체 변경안

- 승인 항목 검색 후보와 graph 확장 결과를 별도 trace로 남긴다. 후보를 못 찾은 실패와 관계 판정 실패를 나눈다. 지식 탐색은 서버 상한(frontier 20)을 넘으면 조각으로 나눠 읽는다 (APP-817).
- source는 현재 회의의 유효 명제, target은 허용 프로젝트의 승인 항목과 revision으로 고정한다.
- 의미 관계와 상태 변경 효과를 나눈다. 충돌이 있다고 자동으로 대체하거나 승인하지 않는다.
- supersede라는 연구 용어를 코드의 `REPLACES`와 대응시킨다. 새 enum 추가는 사전 검토 후 정한다.
- kind·방향·조건·근거·`definition_version`·제안 상태를 한 판정의 증거로 연결한다.
- 불확실 관계가 task change로 전파되는 조건을 코드에서 확인하고 상태 효과 허용 조건을 명시한다.
- 프로젝트 변경 제안은 승인 요청이지 승인 사실이 아니다. 사람이 승인한 상태만 프로젝트 정본으로 읽는다.
- task status는 관계 사전이 정하고, 담당·기한 변경은 명시적 발화와 별도 해제 의사를 검증한다.
- 기준일·화자 불확실성 규칙을 assignment와 공유하되 호출별 입력 누락을 따로 평가한다.
- `complete`/`consistent=false`인 snapshot과 잘린 graph는 완전한 프로젝트 상태처럼 평가하지 않는다.
- 프로젝트 전반 요약은 승인된 원문·관계에만 근거한다. 미승인 변경 제안은 상태를 표시한 별도 맥락으로 둔다.
- 개념 요약은 어긋난 인용 하나 때문에 통째로 실패하지 않고 그 인용만 버린다 (APP-820, `src/heymoa/application/services/project_references.py`). 10-01 운영 로그의 실패 3건이 계기였다. 승인 지식이 한 건 바뀔 때마다 개념 요약을 처음부터 다시 만드는 문제는 APP-835(Backlog)다.

### 비교실험과 판정

| arm | 비교 | 지표 |
|---|---|---|
| target retrieval | 현재 후보 / hybrid + 관계 확장 | gold target recall@budget·허용 경로 회수 |
| 관계 판정 | 현행 / 조건·시점·대체 의사 분리 | kind·방향 precision/recall·충돌/대체 혼동표 |
| 상태 효과 | 기존 정의 / 라벨로 보정한 정의 | 부당한 종료·완료·취소 제안 |
| 모호성 | 강제 단일 선택 / UNCERTAIN·상충 보류 | 위험한 오확정·coverage·확인 필요 정확성 |
| project 요약 | 현재 snapshot 요약 / 근거별 조립 | 승인 사실 coverage·출처 지지·중요 누락 |
| revision replay | 동일 snapshot / 중간 승인·철회·권한변경 | 오래된 끝점 채택·범위 침범·재검토 동작 |

모두 미실험이다. 벤치마크 자리는 `project_relation`(후보 수집은 재지 않음)과 `project_summary`가 있다 (heymoa-ai `docs/design/experiments.md`).

- 관계 recall의 분모는 허용된 gold 관계 수, precision은 예측 관계 수다. target 검색 실패를 관계 모델 오답과 나눈다.
- 잘못된 상태 효과의 분모는 제안한 상태 변경 수와 전체 변경 기회 수를 각각 보고한다.
- 부정 사례는 같은 표면명·다른 프로젝트, 같은 행동·다른 시점, 과거 결정 인용, 조건부 대체, 완료 질문을 포함한다.
- 승인·권한·끝점 무결성은 결정론적 gate로 검사한다. 품질 점수로 위반을 상쇄하지 않는다.

## 병렬 실행·통합·되돌리기

- EVALUATION 담당과 PROJECT 담당은 공통 source/reference·날짜 해석·판정 상태 규격을 맞춘 뒤 독립 개발·실험한다.
- 동시에 검색 담당은 승인 항목 후보 ranked list를 공급하고, 평가 담당은 사람 라벨·판정자 보정을 진행한다.
- 두 lane은 같은 회의 snapshot을 쓰되 서로의 생성물을 gold로 쓰지 않는다. 최종 회의 검토 replay에서만 합류한다.
- 기존 결과 형식에 criterion·해석 metadata를 더하면 server 수신·저장·web 표시의 소비자를 확인한다. APP-781은 서버 계약을 바꾸지 않았다.
- 새 필드 수신과 구버전 읽기를 먼저 준비한다. [계약](../contract.md)과 [출시](../rollout.md)에 이슈별 활성화 순서를 반영한다.
- 처음에는 shadow로 생성하고 기존 사용자 결과와 비교한다. 동기 LLM 추가 비용·p95와 실패 복구도 lane별로 잰다.
- rollback은 새 prompt·rubric·관계 정의 발신을 끄는 방식이다 (예: `evaluation.fixed_rubric: false`). 사람의 검토 수정·승인을 되돌리지 않는다.
- 이미 저장한 새 `definition_version`과 원문 근거는 유지하고, 구버전 reader가 잘못 재해석하지 않게 한다.
- 실제 이슈 완료 조건에는 코드 변경·비교 결과·판정자 검증·소비자 계약·회귀 검증을 연결한다.

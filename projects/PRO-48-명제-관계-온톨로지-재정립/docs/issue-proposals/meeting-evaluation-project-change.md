# 회의 EVALUATION과 프로젝트 변경 분석의 개선 참고 설계

소속 lane: APP-602 EVALUATION과 APP-604 PROJECT. 담당·기한 assignment는 APP-601 RELATIONS가 소유한다.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신·조사: 2026-09-14. 상태: 1차 설계 제안·미실험. EVALUATION은 APP-602, PROJECT는 APP-604의 lane 범위로 구현·검증한다.
코드 기준은 heymoa-ai `app-595` worktree의 HEAD `e48e1918`와 읽은 로컬 파일이다. 운영 배포·실험 통과를 뜻하지 않는다.

## 두 lane의 역할과 연결

EVALUATION은 회의 결과물의 결정 명확성·할 일 구체성·남은 질문을 관찰하고 개선을 제안한다.
PROJECT는 이번 회의가 승인된 프로젝트 지식·할 일과 어떤 관계이고 무엇을 바꾸려는지 비교한다.
담당·기한을 추출하는 assignment 호출은 실제 코드에서 RELATIONS 영역에 속한다. EVALUATION으로 이동한다고 전제하지 않는다.
PROJECT 내부에서도 회의 대비 변경 제안과 프로젝트 전반 요약은 다른 호출이다. 전반 요약에 변경 승인 권한을 주지 않는다.
공통 판정은 [요구사항 검토](../research/requirements-review.md), 관계 의미는 [온톨로지 제안](ontology-clustering.md)을 따른다.

## 확인한 현재 구현

| 경로 | 확인한 사실 | 보완할 평가·설계 |
|---|---|---|
| [회의 생성기](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/analysis/meeting.py) | EVALUATION은 render_meeting→EvaluationOutput, assignment·project-relations는 별도 호출 | 호출별 품질과 결합 시 정보 전달 손실 |
| [평가 DTO](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/dto/meeting_analysis/result.py) | DECISION_CLARITY·ACTION_SPECIFICITY·REMAINING_QUESTIONS, 관찰·제안·원본 참조 필수 | 항목별 재현 가능한 루브릭과 판정자 보정 |
| [프롬프트](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/policies/prompts.yml) | 결과물 평가만 허용, 개인 능력·성향·순위·발화량 점수 제외 | 점수 추가로 사람 평가가 유입되지 않는 범위 유지 |
| [담당·기한 선별](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/meeting_assignments.py) | 인용 주변 window, 유효 참조·날짜 형식 검사, 화자 처리 없으면 확정 담당을 후보로 내림 | 의미 근거·시간 기준·멀리 떨어진 정정 회수 |
| [프로젝트 관계 정의](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/domain/value_objects/project_relation.py) | REPLACES·COEXISTS·CONFLICTS_WITH·REFINES·COMPLETES·CANCELS·MENTIONS와 방향 규칙 | 충돌/대체·보강/종료 효과의 사례 기반 검증 |
| [프로젝트 선별](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/meeting_project_relations.py) | 끝점·철회·종류 방향 검사, 완료·취소로 상태 변경 제안을 코드가 구성 | 출력 순서와 불확실성이 변경 제안에 미치는 영향 |
| [승인 snapshot](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/dto/project_analysis/input.py) | approval_version, complete, consistent, 끝점 revision·근거 무결성 | 시점·revision 변경 중 분석 결과 재검증 |
| [프로젝트 생성기](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/analysis/project.py) | CONCEPT_SUMMARY 목적의 구조화 요약 | 변경 분석과 분리된 요약 완전성·출처 평가 |

기존 `EvaluationObservation`은 참조가 존재하는지 검사하지만 참조가 관찰의 의미를 지지하는지는 별도 판정이 필요하다.
날짜 문자열 파싱 성공은 발화의 상대 기한을 맞게 해석했다는 증거가 아니다.
`REFINES`는 현재 정의에서 ends_target=True다. 버그로 단정하지 않고 보강이 항상 기존 결정을 종료해야 하는지 설계 검토 대상으로 둔다.

## APP-602 EVALUATION의 근거 기반 결과물 평가

EVALUATION(APP-602)은 assignment 결과와 원문을 소비해 담당·기한의 결손을 관찰한다. 담당·기한 추출, 날짜 기준일 공급·정규화, 먼 정정의 회수는 RELATIONS lane의 assignment 작업(APP-601)이 소유한다. 아래 교차 사례는 두 출력의 정합성 검증이며 EVALUATION으로 추출기를 옮기는 범위가 아니다.

### 변경 전후

| 입력 상황 | 현재 코드·검증 범위 | 제안 결과 |
|---|---|---|
| 담당 없는 할 일 | 프롬프트가 구체성을 평가 | 담당 미정 관찰·해당 원문 근거·확인 질문 |
| “제가 할게요”와 화자 미확정 | assignment 선별이 확정을 후보로 낮춤 | EVALUATION도 특정 개인을 확정하지 않고 식별 부족을 표시 |
| 상대 기한 뒤 늦은 재분석 | 프롬프트가 analysis_date를 오늘로 사용 | 발화 기준일·timezone·재분석 시점을 구분해 같은 발화의 날짜를 일관되게 해석 |
| “금요일까지 가능할까요?” | 날짜 형식만으로 의문/약속을 가릴 수 없음 | 요청·가능성·확정 약속을 구분하고 확정 기한을 보류 |
| 멀리 떨어진 정정 | 인용 주변 window가 기준 | 필요한 추가 원문을 찾아 정정 전후와 최종 유효 판단을 연결 |
| 구현 난이도 정보 부재 | 결과물 평가를 요청 | “실행 불가능” 단정 대신 필요한 의존·자원 정보가 없다고 관찰 |

### 구체 변경안

- rubric을 axis 아래의 원자적 criterion으로 정의하고 criterion ID·버전·근거·판정·불확실성을 기록한다.
- 결정 명확성은 결정 대상·선택·조건·유효 시점·확정 여부를 나누어 판정한다.
- 할 일 구체성은 행동·산출물·담당·기한·의존 조건을 나누고, 모든 업무에 기한이 필수라고 가정하지 않는다.
- 실행가능성은 원문에 드러난 자원·의존·합의 여부만 평가한다. 개인 역량·일반적 난이도를 사실로 채우지 않는다.
- 남은 질문은 아직 열림·답변됨·철회·일부 해결을 구분하고 답변 근거를 되짚는다.
- 사실 관찰과 제안을 별도 필드로 유지한다. 개선 제안에 없는 담당자·날짜를 기정사실로 넣지 않는다.
- 원문 주체는 화자와 책임자를 분리한다. 타인의 발언 인용·대리 보고·공동 담당·동명이인 반례를 둔다.
- EVALUATION은 APP-601이 제공한 기한 원표현·기준일·timezone·판정 상태를 소비하고 관찰의 근거로 연결한다.
- APP-601은 analysis_date와 실제 회의일·재분석일을 대조하고 발화 기준일 공급·날짜 정규화·정정 회수의 trace를 만든다.
- 날짜 추출·정규화 비교 실험은 APP-601에서 수행한다. EVALUATION에서는 미정·모호한 결과를 잘못된 확정 관찰로 바꾸지 않는지 검증한다.
- 기준일·주체가 모호하면 abstain과 후보·확인할 정보를 반환한다. 무정보와 여러 후보 사이의 불확실성을 구분한다.

### 비교실험과 판정

| arm | 비교 | 측정 |
|---|---|---|
| EVAL 기준선 | 현행 프롬프트 / 원자 criterion 루브릭 | gold 누락 탐지·오탐·근거 지지 |
| EVAL 맥락 | 명제+현재 렌더 / 필요한 원문 확장 | 요약·명제 누락의 복구와 추가 비용 |
| APP-601 날짜 결과 인수 | 직접 출력 / 기준일 명시+정규화의 저장된 결과 | EVALUATION의 기한 결손 관찰·오탐 |
| APP-601 책임 결과 인수 | 화자 없음·라벨·이름·대리 발언 | 미확정 담당을 확정 관찰로 바꾼 비율 |
| 교차 정정 | 가까운 정정 / 먼 정정 / 재철회 | assignment의 최종 담당·기한과 평가 관찰의 정합, 질문 상태 |

누락 탐지 recall의 분모는 사람이 확인한 결과물 결손 수, precision의 분모는 모델이 제시한 결손 수다.
근거 충실성의 분모는 관찰 수이며 사실 관찰과 개선 제안을 섞지 않는다.
담당·기한 확정 precision과 coverage는 APP-601이 산출한다. EVALUATION은 인수한 assignment의 불확실성·결손을 관찰에 정확히 반영했는지 별도로 센다.
보류 모델이 전부 회피해 통과하지 않도록 coverage·후보 recall과 위험한 오확정을 함께 본다.
인간 간 일치와 LLM 판정자의 F1·반복 편차를 검증한 뒤 rubric을 자동 채점에 사용한다.
품질 비열등 한계·critical false positive 상한·비용 상한은 파일럿으로 보정하고 test 전에 고정한다.

## APP-604 PROJECT의 승인 근거 대비 변경 판정

### 변경 전후

| 사례 | 현재 코드·검증 범위 | 제안 판정 |
|---|---|---|
| 같은 대상의 상충 진술 | CONFLICTS_WITH와 REPLACES를 프롬프트로 구분 | 내용 양립 불가와 실제 대체 의사를 별도 증거로 판정 |
| 조건이 다른 방침 | COEXISTS·conditions 지원 | 대상·조건·시점이 다르면 충돌 오탐을 피함 |
| 세부 보강 | REFINES는 기존 결정 종료 제안 | 보강 후 기존 결정의 유효성 gold로 종료 효과를 검증 |
| 완료와 취소가 함께 출력 | 같은 끝점에서는 먼저 온 상태 관계를 유지 | 순서 교환 실험 후 상충 후보 보류·근거 재판정 정책 비교 |
| 담당·기한 해제 | FieldChange(None)와 미변경 None 구분 | 누락·해제·변경을 끝까지 보존하고 변경 의사를 확인 |
| 승인본이 분석 중 갱신 | snapshot에 revision 존재 | 제안 생성 기준과 반영 시점 revision을 대조하여 재검토 |

### 구체 변경안

- 승인 항목 검색 후보와 graph 확장 결과를 별도 trace로 남긴다. 후보를 못 찾은 실패와 관계 판정 실패를 나눈다.
- source는 현재 회의의 유효 명제, target은 허용 프로젝트의 승인 항목과 revision으로 고정한다.
- 의미 관계와 상태 변경 효과를 분리한다. 충돌이 있다고 자동으로 대체하거나 승인하지 않는다.
- supersede라는 연구 용어를 코드의 REPLACES와 대응시키되 새 enum 추가는 사전 검토 후 정한다.
- kind·방향·조건·근거·definition_version·제안 상태를 한 판정의 증거로 연결한다.
- 불확실 관계가 task change로 전파되는 조건을 코드에서 확인하고 상태 효과 허용 조건을 명시한다.
- 프로젝트 변경 제안은 승인 요청이지 승인 사실이 아니다. 사람이 승인한 상태만 프로젝트 정본으로 읽는다.
- task status는 관계 사전이 정하고, 담당·기한 변경은 명시적 발화와 별도 해제 의사를 검증한다.
- 기준일·화자 불확실성 규칙을 assignment와 공유하되 호출별 입력 누락을 별도로 평가한다.
- complete/consistent=false인 snapshot과 잘린 graph는 완전한 프로젝트 상태처럼 평가하지 않는다.
- 프로젝트 전반 요약은 승인된 원문·관계에만 근거하고, 미승인 변경 제안은 상태를 표시한 별도 맥락으로 둔다.

### 비교실험과 판정

| arm | 비교 | 지표 |
|---|---|---|
| target retrieval | 현재 후보 / hybrid+관계 확장 | gold target recall@budget·허용 경로 회수 |
| 관계 판정 | 현행 / 조건·시점·대체 의사 분리 | kind·방향 precision/recall·충돌/대체 혼동표 |
| 상태 효과 | 기존 정의 / 라벨로 보정한 정의 | 부당한 종료·완료·취소 제안 |
| 모호성 | 강제 단일 선택 / UNCERTAIN·상충 보류 | 위험한 오확정·coverage·확인 필요 정확성 |
| project 요약 | 현재 snapshot 요약 / 근거별 조립 | 승인 사실 coverage·출처 지지·중요 누락 |
| revision replay | 동일 snapshot / 중간 승인·철회·권한변경 | 오래된 끝점 채택·범위 침범·재검토 동작 |

관계 recall의 분모는 허용된 gold 관계 수, precision은 예측 관계 수다. target 검색 실패를 관계 모델 오답과 분리한다.
잘못된 상태 효과의 분모는 제안한 상태 변경 수와 전체 변경 기회 수를 각각 보고한다.
부정 사례는 같은 표면명·다른 프로젝트, 같은 행동·다른 시점, 과거 결정 인용, 조건부 대체, 완료 질문을 포함한다.
승인·권한·끝점 무결성은 결정론적 gate로 검사하고 품질 점수로 위반을 상쇄하지 않는다.

## 병렬 실행·통합·되돌리기

EVALUATION 담당과 PROJECT 담당은 공통 source/reference·날짜 해석·판정 상태 규격을 맞춘 뒤 독립 개발·실험한다.
동시에 검색 담당은 승인 항목 후보 ranked list를 공급하고 평가 담당은 사람 라벨·판정자 보정을 진행한다.
두 lane은 같은 회의 snapshot을 사용하되 서로의 생성물을 gold로 쓰지 않는다. 최종 회의 검토 replay에서만 합류한다.
기존 결과 형식에 criterion·해석 metadata를 추가하면 server 수신·저장·web 표시의 소비자를 확인한다.
새 필드 수신과 구버전 읽기를 먼저 준비한다. [계약](../contract.md)과 [출시](../rollout.md)에 이슈별 활성화 순서를 반영한다.
처음에는 shadow로 생성하고 기존 사용자 결과와 비교한다. 동기 LLM 추가 비용·p95와 실패 복구도 lane별로 측정한다.
rollback은 새 prompt·rubric·관계 정의 발신을 끄는 방식이며 사람의 검토 수정·승인을 되돌리지 않는다.
이미 저장한 새 definition_version과 원문 근거는 유지하고 구버전 reader가 잘못 재해석하지 않게 한다.
실제 이슈 완료 조건에는 코드 변경·비교 결과·판정자 검증·소비자 계약·회귀 검증을 연결한다.

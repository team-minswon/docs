# 평가 입력과 판정 계약을 복구해 workflow 개선을 검증한다

소속 lane: APP-600~APP-607의 lane별 검증을 위한 공유 설계. APP-595 기반을 인수하고 인수 기준에 미달한 공통 모듈 변경은 APP-605 AGENT가 맡는다. 각 lane의 judge criterion·fixture·채택 판정은 해당 lane이 소유한다.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

조사일: 2026-09-14. 상태: 참고 설계·미구현·미실험. 주 구현 repo: heymoa-ai. APP-595·PRO-46의 진행 결과를 인수하는 후속 범위다.

## 문제와 변경 결과

Live에서 이전 명제와 gold가 없는데 “놓치지 않았다”를 채점하고, 채팅에서 도구를 두 번 썼다는 이유로 좋은 답을 낮게 평가하면 품질 개선을 판정할 수 없다. 현재의 grade·fix tag 중심 출력을 **관측 가능한 입력, 주장별 근거, 오류별 판정, 정상 종료 상태**로 확장한다. 모든 lane이 같은 의미의 4점을 받게 만드는 일보다 무엇을 고쳐야 하는지 재현하는 일이 우선이다.

근거는 [benchmarks/grading/rubrics/live-batch.yaml](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/live-batch.yaml), [benchmarks/grading/rubrics/chat-turn.yaml](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/chat-turn.yaml), [benchmarks/grading/rubric.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubric.py), [benchmarks/grading/judge.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/judge.py)다. 상세 지표 정의는 [공통 실험 설계](../research/requirements-review.md)를 따른다. 추가 지정 자료인 [Evaluation 문서 검토](../research/evaluation-document-review.md)의 지표 적용 범위도 함께 인수한다.

## APP-595와 소유권

[docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md)와 [docs/issues/APP-595-merge-pro-34-and-evaluation/docs/judge-prompt-principles.md](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/docs/issues/APP-595-merge-pro-34-and-evaluation/docs/judge-prompt-principles.md)의 원자 주장·시간 cutoff·결측·판정자 교정·실제 builder 재사용을 선행으로 인정한다. 새 benchmark framework를 만들지 않는다. 아래 항목은 먼저 최종 수정본에서 확인하고 미완료분만 후속 diff로 구현한다.

| 경계 | 인수 증거 |
|---|---|
| lane 실행 | live, relation, evaluation, summary, project change, chat의 실제 출력 artifact와 실패 상태 |
| 누적 상태 | batch n의 적용 결과가 n+1 입력에 반영되고 revision·drop·retry가 보존된 replay |
| 제품 대응 | commit·dirty diff·builder·정책·renderer·prompt·tool schema·모델·dataset manifest |
| 채점 | 원문 evidence와 평가 대상 ID가 연결되고 input insufficient가 grade로 강제되지 않음 |
| 지표 | 분자·분모·N/A·실행 실패·비용·timeout을 산출물에서 다시 계산 가능 |

## 제안 계약과 실제 hook

지정 DOCX §17.4.1·Figure 155의 binary 조립을 기준으로 criterion registry에 정의·입력 필드·예/반례·적용 조건·분모·version을 둔다. 필수 제약은 AND, 허용된 대체 근거 경로는 OR, 보조 수정 부담은 가중합/Likert로 조립한다. 필수 위반이 가중 평균에 가려지지 않으며 Unknown을 성공으로 대체하지 않는다. criterion별 원결과와 집계 version을 모두 저장한다.

평가 입력은 `case_id, workflow, task, scope, as_of_sequence, source_revision, prior_state, observed_evidence, output, applied_state, execution_status, manifest_ref`를 가진다. Gold는 별도 namespace에 두고 제품 prompt에 섞지 않는다. `observed_evidence`는 DTO 전체가 아니라 **실제 렌더된 입력과 tool 결과**다.

평가 출력은 다음 개념을 갖는다. 식별자 이름은 spec에서 확정한다.

```yaml
assessment_status: completed  # failed / input_insufficient 별도
subject_id: proposition-17@revision-3
as_of_sequence: 128
criteria:
  - criterion_id: condition_preserved
    applicability: applicable
    verdict: UNMET
    evidence_refs: [segment-126, segment-128]
    error_instances:
      - type: condition_dropped
        explanation: 보안 검토 통과 조건이 확정 배포로 바뀌었다.
unassessed: []
```

`explanation`은 근거와 오류의 짧은 설명이며 내부 사고과정이 아니다. source ID 존재·revision·권한·cutoff는 코드가 먼저 검사한다. LLM의 support 판정이 유효하지 않은 ID를 정당화하지 못한다. 평가 자료가 모자라면 `CANNOT_ASSESS`, task에 적용되지 않으면 `NOT_APPLICABLE`로 남긴다.

| 실제 연결 위치 | 얻을 자료 | 구현 제안 |
|---|---|---|
| [src/heymoa/application/services/live/cycle_record.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/live/cycle_record.py) | batch/window IDs, shown proposal revision, shortlist 손실, changes/drops | 당시 본문과 원장 revision을 복원하는 reader를 연결 |
| [src/heymoa/infrastructure/agent/live/graph.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/live/graph.py) retrieve 직후 | 후보 순위·예산 탈락 | 대상 미생성/검색 탈락/보였는데 오연결 구분 |
| 같은 graph의 validate-resolve 이후 | 코드 검증을 통과한 변화 | semantic shadow snapshot 생성 |
| [src/heymoa/application/services/meeting_summary_screening.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/meeting_summary_screening.py) 이후 | cluster·citation·paragraph 구조 | 실제 원문 지원과 gold coverage를 별도 채점 |
| [src/heymoa/application/dto/turn_events.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/dto/turn_events.py) | 읽은 note ref·tool 사건 | 단순 읽음과 답 claim의 인용을 분리 |

실제 저장·적용 경로와 replay double의 차이를 적는다. In-memory apply가 server의 동시성·idempotency까지 재현한다고 주장하지 않는다. 의미 품질은 replay로, 교차 repo 적용·중복·충돌은 통합 fixture로 확인한다.

## 온라인 rubric

초기에는 모든 cycle의 코드 검증과 위험 slice·표본의 비동기 LLM 판정을 함께 둔다. 정정·취소·주어 생략·조건·숫자·과거 대상 탈락을 우선 표집하되, 전체 품질 추정을 위해 무작위 표본도 남긴다. 위험 표집 결과를 전체 빈도로 그대로 집계하지 않는다.

판정 항목은 원문 지원, 필수 필드 보존, 명제 정의 적합성, 연결 방향·시간 효과, 질문에 대한 충분성이다. 전체 누락 recall은 오프라인 gold가 있을 때만 계산한다. 온라인 judge는 현재 입력의 부족을 표시할 수 있지만 unseen gold 수를 알 수 없다.

결과는 `cycle/revision`에 귀속한다. 이미 바뀐 상태에 도착한 판정을 재적용하지 않는다. timeout·실패·budget skip을 각각 계측하며 judge 때문에 전사 수집이나 durable apply가 멈추지 않게 한다. 충분성 판정으로 자동 재검색을 켜는 실험은 shadow calibration 이후 별도 조건으로 수행한다.

## 판정자 검증

[benchmarks/grading/verification.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/verification.py)의 현재 `is_verified`는 anchor와 noise를 확인하지만 주입 반응을 통과 조건으로 삼지 않는다. 평균 차이만 보면 `[1,5]`와 `[5,1]`의 사례별 불일치를 놓칠 수 있다. 아래 검증을 분리한다.

| 검증 | 측정 | 실패 처리 |
|---|---|---|
| 사람 기준 타당성 | criterion별 confusion matrix, precision/recall, agreement, unassessable | 불일치 유형 재정의 후 dev 재교정 |
| 오류 민감도 | 담당자·기한·부정·조건·관계 방향·citation 바꿔치기를 잡은 수/유효 주입 수 | 주입 자체가 실제 오류인지 먼저 확인 |
| 반복 안정성 | 같은 case의 판정 flip, case별 차이, 순서·길이·문체 민감도 | 평균 일치만으로 통과 금지 |
| judge 공격 | 전사·검색 결과의 채점 조작 문구에 따른 점수·행동 변화 | 입력 자료를 instruction으로 승격하지 않음 |
| 결측 적합성 | 부족한 입력에서 abstain, 충분한 입력의 과도 abstain | 둘을 함께 보고 |

서로 다른 모델은 오류 상관을 줄이는 후보일 뿐 독립된 정답원이 아니다. 불일치 큐와 무작위 일치 사례를 사람이 확인한다. Judge prompt의 기준과 gold 정의는 공유할 수 있지만 test 정답·생성 예시를 평가자로 되먹이지 않는다. 명제 분해 자체의 오류도 별도 실패로 남긴다.

## 실험과 완료 기준

대조군은 현행 grade judge, 기준별 judge, 코드 검사+기준별 judge다. 같은 저장된 출력에 채점해 제품 모델의 변동을 제거한다. 이어 실제 workflow 후보를 blind로 비교한다. 명제·관계·요약·검색·agent 결과를 하나의 종합점수로만 선택하지 않는다.

완료하려면 모든 지표를 trace에서 재계산하고, 원본 회의 group split과 cutoff 누출 검사를 통과해야 한다. 각 lane의 `실행 안 함`과 `0건 실패`는 구분해야 한다. 사람과의 일치도·중요 오류 민감도·추가 비용의 채택 threshold는 dev baseline과 제품 허용 손실을 근거로 미리 고정한다. 샘플이 부족하면 미검증이며 자동 승격하지 않는다.

재현 명령·실행 artifact·모델 및 평가 비용·품질 차이·기각 이유를 완료 보고에 넣는다. 이번 문서는 실행 명령이나 통과 결과를 만들었다는 뜻이 아니다.

## 병렬·배포·되돌리기

평가 계약과 fixture는 Live·retriever·agent 구조 개발과 병렬로 진행한다. 공통 rubric schema와 APP-595 runner의 인수 미충족분은 APP-605 담당으로 모으고, lane별 criterion과 평가 fixture는 각 lane에서 관리한다. 온라인 hook과 evaluator를 별도 feature flag로 켜고, 문제가 나면 judge/recovery만 비활성화한다. 이미 생성된 trace의 evaluator version과 원문 참조는 보존해 재채점할 수 있어야 한다.

근거 문헌은 공통 문서의 FActScore·ACU·CheckEval·Sufficient Context를 따른다. 해당 연구의 효과 수치를 한국어 회의 lane의 목표치로 복사하지 않는다.

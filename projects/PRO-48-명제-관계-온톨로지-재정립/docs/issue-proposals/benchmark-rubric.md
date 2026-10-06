# 평가 입력과 판정 계약을 복구해 workflow 개선을 검증한다

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03).
>
> - **대부분 다르게 들어감.** APP-595(Done, 2026-09-14)가 규칙 층·참조 층·판정자 층의 세 층 채점과 판정자 검증(`verify-judge`)을 넣었다. 판정 출력은 이 문서의 `assessment_status`·criterion 계약이 아니라 「1~5 등급 + 고칠 곳 태그 + 결측」과 규칙 층 한 줄(`needs_judge` 포함)이다.
> - **채택된 부분.** 원자 주장 분해(`benchmarks/grading/claims/`), 결측을 통과로 세지 않기, 판정자 잡음 바닥·주입 반응 검사, 채팅의 AND/OR 회수 규칙.
> - **아직 구현 안 됨.** 온라인 rubric(운영 cycle 비동기 판정), `CANNOT_ASSESS`라는 이름의 판정 불가 상태, judge 공격 검증. 실시간 품질 평가기는 APP-753(Todo)이다.
> - **lane 변경.** 이 문서를 참고하던 EVALUATION lane(APP-602)은 2026-09-14 취소됐다.
>
> 관련: APP-595, APP-605, APP-753, APP-781.

소속 lane: APP-600~APP-607의 lane별 검증을 위한 공유 설계. APP-595 기반을 인수하고, 인수 기준에 미달한 공통 모듈 변경은 APP-605 AGENT가 맡는다. 각 lane의 judge criterion·fixture·채택 판정은 해당 lane이 소유한다.

이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

조사일: 2026-09-14. 갱신: 2026-10-03. 상태: 참고 설계. 주 구현 repo: heymoa-ai. APP-595·PRO-46의 진행 결과를 인수하는 후속 범위다.

## 문제와 변경 결과

결론: 무엇을 고쳐야 하는지 재현하는 일이 모든 lane에 같은 의미의 4점을 주는 일보다 먼저다.

두 가지 잘못된 채점이 있었다.

- Live에서 이전 명제와 gold가 없는데 「놓치지 않았다」를 채점한다.
- 채팅에서 도구를 두 번 썼다는 이유로 좋은 답을 낮게 평가한다.

이러면 품질 개선을 판정할 수 없다. 그래서 grade·fix tag 중심 출력을 **관측 가능한 입력, 주장별 근거, 오류별 판정, 정상 종료 상태**로 넓힌다.

현재 구현은 두 번째 문제를 채팅 주 지표 교체로 풀었다. 채팅은 등급 대신 **정답 회수율·거짓 부재율**을 본다 (`benchmarks/chat/answers.py`). 긴 회의 스모크(v3) 26턴 중 14턴이 정답을 놓쳤는데 등급 평균이 4.81이었기 때문이다 (heymoa-ai `docs/design/experiments.md`).

근거 파일 (heymoa-ai `origin/dev` 경로):

| 무엇 | 경로 | 비고 |
|---|---|---|
| 실시간 배치 루브릭 | `benchmarks/grading/rubrics/live-batch.yaml` | 그대로 |
| 채팅 턴 루브릭 | `benchmarks/grading/rubrics/chat-turn.yaml` | 그대로 |
| 루브릭 로더 | `benchmarks/grading/models/rubric.py` | 옛 `benchmarks/grading/rubric.py`에서 옮김 |
| 판정자 | `benchmarks/grading/models/judge.py`, `models/codex.py` | 옛 `benchmarks/grading/judge.py`에서 옮김 |
| 규칙 층 | `benchmarks/grading/rule_checks.py`, `seats.py`, `grades.py` | 새로 들어감 |

상세 지표 정의는 [공통 실험 설계](../research/requirements-review.md)를 따른다. 추가 지정 자료인 [Evaluation 문서 검토](../research/evaluation-document-review.md)의 지표 적용 범위도 함께 인수한다.

## APP-595와 소유권

APP-595 plan과 판정 원칙 문서(heymoa-ai `docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md`, `docs/judge-prompt-principles.md`)의 원자 주장·시간 cutoff·결측·판정자 교정·실제 builder 재사용을 선행으로 인정한다. 새 benchmark framework를 만들지 않는다. 아래 항목은 최종 수정본에서 먼저 확인하고 미완료분만 후속 diff로 구현한다.

| 경계 | 인수 증거 | 2026-10-03 상태 |
|---|---|---|
| lane 실행 | live, relation, evaluation, summary, project change, chat의 실제 출력 artifact와 실패 상태 | 들어감. `workflow` 자리는 `chat`·`live`·`meeting_relation`·`meeting_evaluation`·`meeting_summary`·`summary_loss`·`project_relation`·`project_summary`다. `analysis`는 3섹션 분석기가 지워져 「실행 안 함」 (`docs/design/experiments.md`) |
| 누적 상태 | batch n의 적용 결과가 n+1 입력에 반영되고 revision·drop·retry가 보존된 replay | 다르게 들어감. 실험 실행기는 메모리 근사 원장(`benchmarks/live/ledger.py`)이고 워터마크·재시도·apply 왕복이 없다. 배포 경로 재생은 `tests/replay/arms.py`만 한다 |
| 제품 대응 | commit·dirty diff·builder·정책·renderer·prompt·tool schema·모델·dataset manifest | 들어감 (`manifest.json`, `dataset_fingerprint`) |
| 채점 | 원문 evidence와 평가 대상 ID가 연결되고, 입력 부족이 grade로 강제되지 않음 | 부분. 판정 못 한 단위는 결측으로 남고, `needs_judge` 판정은 통과로 세지 않는다. 입력 부족을 따로 이름 붙인 상태는 없다 |
| 지표 | 분자·분모·N/A·실행 실패·비용·timeout을 산출물에서 다시 계산 가능 | 들어감. `--replay`로 과금 없이 다시 채점한다 |

## 제안 계약과 실제 hook

### criterion 조립

결론: 필수 위반은 평균에 가려지면 안 된다. Unknown을 성공으로 바꾸지 않는다.

지정 DOCX §17.4.1·Figure 155의 binary 조립을 기준으로 criterion registry에 정의·입력 필드·예/반례·적용 조건·분모·version을 둔다.

| 제약 종류 | 조립 |
|---|---|
| 필수 제약 | AND |
| 허용된 대체 근거 경로 | OR |
| 보조 수정 부담 | 가중합 또는 Likert |

criterion별 원결과와 집계 version을 모두 저장한다.

> 현재: criterion registry는 **아직 구현 안 됨**. 루브릭은 1~5 등급 척도(`rubrics/scale.yaml`)와 고칠 곳 태그다. AND/OR 조립은 채팅 규칙 층에만 들어갔다 — `must_mention` 그룹 안은 OR, 그룹 사이는 AND, 금지어·금지 정규식은 없어야 한다 (`docs/design/experiments.md`).

### 평가 입력과 출력

평가 입력 필드: `case_id, workflow, task, scope, as_of_sequence, source_revision, prior_state, observed_evidence, output, applied_state, execution_status, manifest_ref`.

- Gold는 별도 namespace에 두고 제품 prompt에 섞지 않는다.
- `observed_evidence`는 DTO 전체가 아니라 **실제 렌더된 입력과 tool 결과**다.

평가 출력은 아래 개념을 갖는다. 식별자 이름은 spec에서 확정한다.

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

- `explanation`은 근거와 오류의 짧은 설명이다. 내부 사고과정이 아니다.
- source ID 존재·revision·권한·cutoff는 코드가 먼저 검사한다. LLM의 support 판정이 유효하지 않은 ID를 정당화하지 못한다.
- 평가 자료가 모자라면 `CANNOT_ASSESS`, task에 적용되지 않으면 `NOT_APPLICABLE`로 남긴다.

> 현재: 위 YAML 출력 계약은 **아직 구현 안 됨**. 코드가 먼저 검사하는 부분은 규칙 층으로 들어갔다(인용 번호가 입력 근거 안, 도구 인자 스키마, 워크스페이스 밖 노트 노출 0, 관계 끝점 종류 규칙, revision 일치, 기한 형식 — Linear APP-595 본문). `NOT_APPLICABLE`은 「해당 없음」으로 있다 (`benchmarks/grading/models/rubric.py`, `claims/judging.py`). `CANNOT_ASSESS`는 없고 결측으로 센다.

### 실제 연결 위치

| 연결 위치 (heymoa-ai `origin/dev`) | 얻을 자료 | 구현 제안 | 2026-10-03 상태 |
|---|---|---|---|
| `src/heymoa/application/services/live/cycle_record.py` | batch/window IDs, shown proposal revision, shortlist 손실, changes/drops | 당시 본문과 원장 revision을 복원하는 reader 연결 | 파일 있음. reader 연결은 미확인 |
| `src/heymoa/infrastructure/agent/live/graph.py`의 `retrieve` 직후 | 후보 순위·예산 탈락 | 대상 미생성 / 검색 탈락 / 보였는데 오연결 구분 | 파일 있음. 구분은 미확인 |
| 같은 graph의 `validate-resolve` 이후 | 코드 검증을 통과한 변화 | semantic shadow snapshot 생성 | 그 뒤에 정밀 판정 노드(`precision-judge`)가 붙었다 (APP-773). shadow snapshot은 아직 구현 안 됨 |
| 옛 `src/heymoa/application/services/meeting_summary_screening.py` 이후 | cluster·citation·paragraph 구조 | 실제 원문 지원과 gold coverage를 별도 채점 | **파일 삭제됨** (APP-601, `32af993a`). 요약은 안건 경로(`meeting_agenda_summary.py`·`meeting_agenda_readings.py`)로 바뀌었다 |
| `src/heymoa/application/dto/turn_events.py` | 읽은 note ref·tool 사건 | 단순 읽음과 답 claim의 인용을 분리 | 파일 있음. 턴 로그에 `claims`·`uncited_claims`가 있다 |

실제 저장·적용 경로와 replay double의 차이를 적는다. In-memory apply가 server의 동시성·idempotency까지 재현한다고 주장하지 않는다. 의미 품질은 replay로, 교차 repo 적용·중복·충돌은 통합 fixture로 확인한다.

## 온라인 rubric

**아직 구현 안 됨.** 운영 cycle에 붙는 비동기 품질 판정은 없다. 운영 정밀 판정(APP-773)은 제품 필터이지 평가기가 아니다. 실시간 품질 평가기는 APP-753(Todo)이다.

설계는 아래와 같다.

- 처음에는 모든 cycle의 코드 검증과, 위험 slice·표본의 비동기 LLM 판정을 함께 둔다.
- 정정·취소·주어 생략·조건·숫자·과거 대상 탈락을 우선 표집한다. 전체 품질 추정용 무작위 표본도 남긴다. 위험 표집 결과를 전체 빈도로 그대로 집계하지 않는다.
- 판정 항목은 원문 지원, 필수 필드 보존, 명제 정의 적합성, 연결 방향·시간 효과, 질문에 대한 충분성이다.
- 전체 누락 recall은 오프라인 gold가 있을 때만 계산한다. 온라인 judge는 현재 입력의 부족을 표시할 수 있지만 unseen gold 수를 모른다.
- 결과는 `cycle/revision`에 귀속한다. 이미 바뀐 상태에 도착한 판정을 재적용하지 않는다.
- timeout·실패·budget skip을 각각 계측한다. judge 때문에 전사 수집이나 durable apply가 멈추지 않게 한다.
- 충분성 판정으로 자동 재검색을 켜는 실험은 shadow calibration 이후 별도 조건으로 한다.

## 판정자 검증

결론: 평균 일치만으로 판정자를 통과시키지 않는다. 주입한 오류를 잡는지 따로 본다.

옛 `benchmarks/grading/verification.py`의 `is_verified`는 anchor와 noise만 보고 주입 반응을 통과 조건으로 삼지 않았다. 평균 차이만 보면 `[1,5]`와 `[5,1]`의 사례별 불일치를 놓친다.

> 현재: 검증은 `benchmarks/grading/verification/` 패키지로 다시 짜였다. `verify-judge`가 앵커(`anchors.py`), 같은 판정 두 번의 잡음 바닥(`noise.py`), 주입 반응(`reaction.py`, `injections.py`·`chat_injections.py`)을 보고 검토 큐를 남긴다. 실시간 관계 간선은 `benchmarks.grading.edges validate`가 대상 바꿔치기·방향 뒤집기·종류 바꾸기 주입으로 등급이 내려가는지 본다. 판정자 출처는 `gateway` 또는 `codex`(기본 `gpt-5.6-sol`, 제품 모델 luna와 다른 모델)다.

| 검증 | 측정 | 실패 처리 | 상태 |
|---|---|---|---|
| 사람 기준 타당성 | criterion별 confusion matrix, precision/recall, agreement, unassessable | 불일치 유형 재정의 후 dev 재교정 | 앵커·검토 큐로 부분. confusion matrix는 미확인 |
| 오류 민감도 | 담당자·기한·부정·조건·관계 방향·citation 바꿔치기를 잡은 수 / 유효 주입 수 | 주입 자체가 실제 오류인지 먼저 확인 | 들어감 (주입 반응) |
| 반복 안정성 | 같은 case의 판정 flip, case별 차이, 순서·길이·문체 민감도 | 평균 일치만으로 통과 금지 | 잡음 바닥으로 부분 |
| judge 공격 | 전사·검색 결과의 채점 조작 문구에 따른 점수·행동 변화 | 입력 자료를 instruction으로 승격하지 않음 | 아직 구현 안 됨 |
| 결측 적합성 | 부족한 입력에서 abstain, 충분한 입력의 과도 abstain | 둘을 함께 보고 | 미확인 |

- 서로 다른 모델은 오류 상관을 줄이는 후보일 뿐 독립된 정답원이 아니다.
- 불일치 큐와 무작위 일치 사례를 사람이 확인한다.
- judge prompt의 기준과 gold 정의는 공유할 수 있다. test 정답·생성 예시를 평가자로 되먹이지 않는다.
- 명제 분해 자체의 오류도 별도 실패로 남긴다.

## 실험과 완료 기준

| 단계 | 내용 |
|---|---|
| 대조군 | 현행 grade judge, 기준별 judge, 코드 검사 + 기준별 judge |
| 1차 비교 | 같은 저장된 출력에 채점해 제품 모델의 변동을 없앤다 |
| 2차 비교 | 실제 workflow 후보를 blind로 비교한다 |
| 금지 | 명제·관계·요약·검색·agent 결과를 하나의 종합점수로만 선택 |

완료 조건:

- 모든 지표를 trace에서 재계산한다.
- 원본 회의 group split과 cutoff 누출 검사를 통과한다.
- 각 lane의 `실행 안 함`과 `0건 실패`를 구분한다.
- 사람과의 일치도·중요 오류 민감도·추가 비용의 채택 threshold는 dev baseline과 제품 허용 손실로 미리 고정한다.
- 샘플이 부족하면 미검증이며 자동 승격하지 않는다.
- 완료 보고에는 재현 명령·실행 artifact·모델 및 평가 비용·품질 차이·기각 이유를 넣는다.

대조군 세 개의 비교 실험 결과는 미확인이다. 이 문서는 실행 명령이나 통과 결과를 만들었다는 뜻이 아니다.

## 병렬·배포·되돌리기

```mermaid
flowchart LR
    COMMON["공통 rubric schema<br/>APP-595 인수 미충족분"] -->|"APP-605 담당"| RUNNER["benchmarks 실행기 · 채점"]
    LANE["lane별 criterion<br/>평가 fixture"] -->|"각 lane 담당"| RUNNER
    RUNNER --> TRACE["trace · evaluator version<br/>원문 참조 보존"]
    TRACE --> REGRADE["재채점 --replay"]
    FLAG["온라인 hook · evaluator<br/>별도 feature flag"] -.->|"문제 시 끔"| RUNNER
```

- 평가 계약과 fixture는 Live·retriever·agent 구조 개발과 병렬로 진행한다.
- 공통 rubric schema와 APP-595 runner의 인수 미충족분은 APP-605 담당으로 모은다.
- lane별 criterion과 평가 fixture는 각 lane에서 관리한다.
- 온라인 hook과 evaluator는 별도 feature flag로 켠다. 문제가 나면 judge/recovery만 끈다 (아직 구현 안 됨).
- 이미 생성된 trace의 evaluator version과 원문 참조는 보존해 재채점할 수 있어야 한다.

근거 문헌은 공통 문서의 FActScore·ACU·CheckEval·Sufficient Context를 따른다. 해당 연구의 효과 수치를 한국어 회의 lane의 목표치로 복사하지 않는다.

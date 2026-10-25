# 최종 요약 영어 벤치마크 — 일치 단위를 입력으로 고정한 요약 지시문

> 실시간 정답 버전에서 두 계열이 일치한 내용 단위를 회의 입력으로 고정하고 AMI 사람 요약을 참조로 붙여 영어 요약 데이터셋을 만든다. 이 데이터셋으로 최종 요약 지시문을 번역하고 개선해 `prompts/en/summary.yml`에 확정한다.

- 이슈: [APP-1301](https://linear.app/minswon/issue/APP-1301) — 부모 [APP-1297](https://linear.app/minswon/issue/APP-1297)
- 상위 spec: [영어 벤치마크 공통](../spec.md) · 선행: [실시간](../APP-1300/spec.md)의 정답 데이터셋
- 프로젝트: [PRO-66 웹 국제화](../../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 5466ac1`, heymoa-ai `dev @ 6bc99ae22`

## 문제

**지금은 영어 요약이 만들어지지 않는다.** `infrastructure/agent/analysis/outputs/summary_text.py`의 `clean_summary_text`는 다른 언어 혼잣말을 거르려고, 한글·한자가 없으면서 라틴 단어가 둘 이상이거나 문장부호로 끝나는 문장을 통째로 지운다. 영어 회의에서는 이 규칙이 요약 전체를 지우고, 실패는 아래처럼 번진다.

```mermaid
flowchart TB
    A["clean_summary_text<br/>영어 문장을 전부 지움"] --> B["안건 해석 출력이 빔<br/>OUTPUT_INVALID"]
    B --> C["재시도 뒤 실패<br/>meeting-analysis.yml retry"]
    C --> D["대체 안건 _fallback_section<br/>요약 없음, 제목이 비면 안건 {n}"]
    C --> E["회의 정리 실패<br/>headline은 첫 안건 제목, abstract 없음<br/>agenda_summary.py"]
    A --> F["안건 확정의 새 제목이 빔<br/>답 없음 → 개수 경계로 물러섬<br/>agendas/model_io.py, settler.py"]
    D --> G["영역 상태: 성공"]
    E --> G
    F --> G
    style A fill:#fdd,stroke:#c00
    style G fill:#fdd,stroke:#c00
    linkStyle 5,6,7 stroke:#c00,stroke-width:3px
    G -.- N["실패가 성공으로 기록돼 드러나지 않는다"]
```

**한국어에 묶인 곳은 이 밖에도 있다.**

| 위치 | 무엇 |
|---|---|
| `agent/analysis/agenda_readings.py` `display_text` | 대체 주어 `발화자·화자·상대방·참석자`와 조사를 지우고 `묶음→안건`·`명제→논의`로 바꾼다. 대체 제목에 쓴다 |
| `infrastructure/rendering/meeting_summary.py` | 모델 입력 머리 `[명제]`·`[근거 발화]`·`[안건]`·`[결정·할 일]`·`[열린 질문·이슈]` |
| `agent/agendas/model_io.py` 확정 입력 렌더 | `전사:`·`요약:`·`앞서 정한 안건:`·`(완료)`·`(없음)`. 실시간 안건도 같은 렌더를 쓴다 |
| `prompts.yml` | `agenda/settle`, `meeting/agenda-prose`, `meeting/meeting-overview`, `meeting/agenda-chain`. 「평서체 '…다'로 끝냅니다」 같은 한국어 문체 지시가 들어 있다 |
| 채점 | `meeting-summary` 루브릭, `benchmarks/meeting/subjects.py`의 판정 입력 머리와 `PROPOSAL_KIND_LABELS`, 주장 판정 프롬프트(`decomposition`·`label`·`coverage`), `benchmarks/meeting/claims.py`의 `화자 미상`·`REFERENCE_POINT` |

**측정 경로도 영어 요약을 잴 수 없다.** `meeting_summary` 실행기는 `datasets/samples/<카드>/*.json`에 명제를 굳혀 둔 케이스만 읽는데(`benchmarks/meeting/cases.py`), AMI에는 이 샘플이 없다. `summary_loss`에는 AMI 참조가 연결돼 있지만, 정의가 `analysis` 기준선을 요구하고 `analysis`는 병합 전 커밋에서만 돈다(`definition.py`). 그래서 영어 기준선을 새로 만들 수 없다.

참조 요약은 색인의 `abstract`·`actions`·`decisions`를 각각 `overview`·`action_items`·`decisions`에 대응시킨다(`benchmarks/datasets/references.py`). AMI 색인 171행 중 `has_summary`인 행은 142개다. 샘플과 참조는 `case_id`로 찾으므로 같은 카드에 함께 있어야 하고, 사전검사가 색인의 `content_sha`와 샘플 바이트를 맞춰 본다.

## 설계

### 0단계. 준비

#### 0-1. 일치 단위로 입력을 고정한 요약 데이터셋

이 축이 쓰는 셋은 둘이다.

| 셋 | 입력 | 채점 |
|---|---|---|
| AMI 요약 데이터셋 `ami-en-meeting-gold-<N>` | 실시간 정답 버전에서 두 계열이 일치한 내용 단위 | 0-3의 지표 전부. 정보 손실은 AMI 참조로 잰다 |
| 한국어 요약 케이스 79개(smoke·edge·proposal·long)의 번역 셋(상위 spec 4-2) | 이미 굳어 있는 명제와 기대값. `meeting_summary` 실행기가 그대로 읽는다 | AMI 참조가 없어 정보 손실은 계산하지 않는다. 규칙 층(`case.check`), 대체 발생, 근거 없는 주장 비율, 핵심 이해로 본다 |

채택은 AMI와 번역 셋 양쪽에서 나빠지지 않을 때만 한다. AMI 요약 데이터셋은 아래처럼 만든다.

```mermaid
flowchart LR
    L["실시간 정답 버전<br/>ami-en-live-gold-#lt;N#gt;<br/>두 계열이 일치한 내용 단위"] --> S["샘플<br/>samples/#lt;카드#gt;/#lt;unit_id#gt;.json"]
    U["AMI 발화"] --> S
    R["AMI 참조<br/>abstract·actions·decisions·has_summary"] --> I["색인<br/>index/#lt;카드#gt;/meeting.jsonl"]
    S -->|"content_sha 다시 계산"| I
    S --> E["채점"]
    I --> E
```

새 카드 `ami-en-meeting-gold-<N>`은 실시간 축의 `ami-en-live-gold-<N>` 중 `has_summary`인 회의만 쓴다. 샘플은 지금 smoke 형식을 그대로 따른다. `utterances`는 AMI 발화이고, `proposals`의 종류는 단위를 만들 때 함께 받은 종류를 쓰며, `citations`는 단위의 `sequences`를 `segmentId`·role로 옮긴 것이다. 실시간 정답 버전이 바뀌면 이 카드도 같은 버전 번호로 다시 만든다.

분할은 실시간 축의 시리즈 분할을 그대로 따르므로, 실시간에서 보류였던 회의는 여기서도 보류다. 카드는 S3에 실시간 카드와 같은 경로로 올린다.

입력을 정답으로 고정하는 까닭은 실시간 학생의 오류가 요약 점수에 섞이면 요약 지시문을 고친 효과를 가를 수 없기 때문이다. 실시간과 요약을 이어서 재는 일은 [범위 밖](#범위-밖)이다.

#### 0-2. 언어 경계 코드

`clean_summary_text`의 다른 언어 거르기를 **회의 언어와 다른 문자 체계의 문장**을 지우는 규칙으로 바꾼다. 회의 언어는 `Language`로 받는다. `ko`는 지금처럼 영어 혼잣말을 거르고, `en`은 영어 문장을 남긴 채 한글·한자만 있는 문장을 지운다. 번호표, 대괄호, 목록 머리, 깨진 꼬리를 지우는 처리는 언어와 무관하므로 그대로 둔다.

`display_text`, 대체 제목 `안건 {n}`, 입력 머리(`meeting_summary.py`, `agendas/model_io.py`)는 언어별 문구 표에서 고른다.

단위 테스트는 `The team agreed to launch on Friday.`가 `en`에서는 남고 `ko`에서는 지워지는지 본다. 기존 한국어 테스트는 그대로 통과해야 한다.

#### 0-3. 채점

| 지표 | 정의 | 판정 |
|---|---|---|
| 대체 발생 | 안건 해석·회의 정리가 대체로 끝난 수 | 기록의 `agenda`(segmentation·readings·overview·dropped_readings)에서 센다. 대체는 영역으로는 성공이라 **채점 전에 먼저** 센다 |
| 정보 손실 | AMI 참조 주장 중 요약에서 빠진 비율 | 주장 판정(분해 → 라벨 → 포함)을 영어 자원으로 돌린다. 참조 주장 중 입력 단위가 뒷받침하는 것만 분모에 넣는다(지금 `claims/judging.py` 흐름과 같다) |
| 근거 없는 주장 비율 | 요약을 나눈 주장 중 입력 명제·발화가 뒷받침하지 않거나 모순되는 비율 | 주장 판정의 라벨 과제 |
| 핵심 이해 | 판정자가 원문을 읽고 회의의 핵심을 **먼저 스스로 정한 뒤**, 요약이 그 핵심을 전하는지 1~5로 매긴다. 등급은 사용자 행동으로 정의한다(5 = 회의록을 더 열지 않는다) | 지난 요약 실험 T1의 `judge_core.py`(S3 `experiments/final-summary/t1/`)를 영어로 옮긴다. sol·Sonnet 두 계열이 각각 매긴다 |
| 짝 비교 | 기준선과 후보 요약 중 어느 쪽이 나은지 | 두 계열이 순서를 바꿔 두 번씩 비교한다. 순서에 따라 답이 바뀐 쌍은 무승부로 센다 |
| 등급 | `meeting-summary` 영어 루브릭 | 보조 |

주 지표는 정보 손실, 근거 없는 주장 비율, 핵심 이해다. 대체 발생이 0이어야 기준선으로 인정한다. `paired`에는 실시간 축과 같은 틀로 요약 지표(정보 손실, 근거 없는 주장 비율)를 더한다.

AMI 참조는 사람이 쓴 요약이라 두 계열로 생성할 필요가 없다. 정보 손실의 정답은 AMI 참조를 주장으로 분해한 결과이고, 분해에서도 두 계열이 일치한 주장만 분모에 넣는다. 참조는 「The project manager opened the meeting…」 같은 3인칭 서술이라 우리 요약과 문체가 다르다. 그래서 주장 단위로만 대조하고, 등급 루브릭도 참조 문체를 기준으로 삼지 않는다.

#### 0-4. 끝까지 도는지 확인

회의 하나로 `run`(record) → `grade` → `report`를 돌린다. 대체 발생이 0인지, 안건 제목이 `안건 N`이 아닌지, headline·abstract가 비지 않았는지 확인한다.

### 1단계. 번역 기준선

번역할 키는 `agenda/settle`(회의 뒤 `final`에서 쓰는 지시문), `meeting/agenda-prose`, `meeting/meeting-overview`, `meeting/agenda-chain`이다.

「평서체 '…다'」 같은 한국어 문체 지시는 영어 문체 지시로 **바꾼다**. 의미를 지키는 번역의 예외가 아니라, 짧고 단정하게 서술하라는 같은 의도를 영어로 옮기는 것이다. 무엇으로 바꿨는지는 번역 대조표에 적는다.

번역은 gpt-6-sol이 초안을 쓰고 Claude가 문장 단위로 대조한 뒤 윤문한다. 실험 정의는 `kind: baseline`, `workflow: meeting_summary`, `language: en`, `dataset: ami-en-meeting-gold-<N>`이고, 네 키를 `prompts:`로 주입한다.

판정기는 앵커로 검증한다. 참조 주장을 담은 요약, 일부가 빠진 요약, 반대로 적은 요약, 표현만 다른 요약으로 `verify-judge`를 돌리고, 판정자 둘의 일치는 `judge-agreement`로 본다. 산출은 `docs/reports/meeting_summary/<UTC>-en-summary-baseline/`에 둔다.

### 2단계. 정확도 개선

빠진 참조 주장과 근거 없는 주장을 펼쳐 원인을 나눈다. 원인은 안건 경계(확정), 안건 요약의 압축, 회의 개요의 선택, 그리고 명사화나 수동태로 주체가 사라지는 영어 표현이다.

원인 하나에 키 하나만 고친다. 안건 확정(`agenda/settle`)을 고치면 뒤 세 단계가 모두 바뀌므로, 확정은 다른 키와 같은 후보에서 고치지 않는다. 비교와 보류 셋 확인은 실시간 축과 같다. 모델과 추론 강도(`meeting-analysis.yml` `agenda_prose`·`meeting_overview`, `agendas.yml` `final`)는 바꾸지 않는다.

### 3단계. 확정

채택한 네 키를 `prompts/en/summary.yml`에 넣고 커밋한다. 주입 없이 영어 replay를 돌려 같은 산출이 나오는지 확인한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `summary_loss`(실시간 → 요약 연결)로 잰다 | 정의가 `analysis` 기준선을 요구하는데 영어 `analysis` 기준선을 만들 길이 없다. 실시간 오류도 섞인다 |
| 입력 명제를 실시간 학생 산출로 만든다 | 실시간 지시문이 바뀔 때마다 요약 데이터셋이 바뀌어, 요약 지시문만의 효과를 볼 수 없다 |
| MeetingBank를 쓴다 | 색인에 참조 요약이 없고, 카드상 라이선스가 확인되지 않았다(`hf-meetingbank-sessions-100`) |
| 영어 문장 거르기를 `en`에서 끈다 | 영어 회의에서 모델이 한국어 혼잣말을 섞으면 그대로 나간다. 회의 언어와 다른 문자 체계를 지우는 규칙이 두 언어를 똑같이 보호한다 |
| 참조 요약 문체로 등급을 매긴다 | AMI 참조는 우리 요약과 문체가 달라, 문체 차이를 품질 차이로 읽게 된다 |

## 범위 밖

- 실시간 → 요약 연결 측정. 각 축이 확정된 뒤 운영에서 켜기 전에 본다
- `RELATIONS`·`ITEM_ENRICHMENT` 영역의 영어 지시문. 관계 판정 enum(`relation_pairs.py` `예`·`아니오`·`모름`)을 포함해 측정 경로가 따로 필요하다
- `summary_loss` 정의 제약 완화
- 회의 사이 안건 이어짐에 쓰는 이전 회의 입력. 지금 실행기는 이전 안건을 비워 둔다

## 실패와 되돌리기

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 영어 요약이 대체로 끝났는데 성공으로 집계된다 | 0-3의 대체 발생을 채점 전에 세고, 0이 아니면 기준선으로 인정하지 않는다 | 원인 코드나 지시문을 고친다 |
| 문장 거르기 변경이 한국어 요약을 바꾼다 | 기존 단위 테스트, 한국어 smoke 샘플 replay | 코드 PR을 되돌린다 |
| 입력 단위가 틀려 요약 점수가 흔들린다 | 실시간 축의 정답 검증 결과를 그대로 물려받는다 | 실시간 정답의 새 버전에 맞춰 이 카드도 같은 버전 번호로 다시 만들고, 기준선과 1등을 다시 채점한다 |

## 열린 질문

- [ ] 2단계 채택 기준(정보 손실·근거 없는 주장 비율의 최소 개선 폭). 기준선을 본 뒤 정한다
- [ ] 142개 회의를 시리즈로 분할한 뒤 튜닝 셋이 비교 정의의 `n_min`을 채우는지. 실시간 축 0-3의 분할이 끝나면 확인한다

## 성공 기준

- [ ] `ami-en-meeting-gold-<N>`이 S3에 있고, `meeting_summary` 실행기와 주장 판정이 참조를 찾는다(참조 결측 0)
- [ ] 영어 기준선에서 대체 발생이 0이고, 정보 손실·근거 없는 주장 비율·핵심 이해·등급이 회의 수와 함께 보고서에 있다
- [ ] `en`에서 `The team agreed to launch on Friday.`가 후처리 뒤에도 남고, 한국어 테스트가 그대로 통과한다
- [ ] `prompts/en/summary.yml`에 네 키가 있고, 주입 없는 영어 실행이 2단계 후보와 같은 산출을 낸다

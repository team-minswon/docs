# 최종 요약 영어 벤치마크 — 고정 입력과 회의 정리 개선

> 실시간 정답의 일치 단위를 입력으로 고정해 영어 요약을 측정했다. 안건 요약 후보 c1은 기각하고, 회의 정리를 세~다섯 문장으로 늘린 c2를 `prompts/en/summary.yml`에 채택했다. 효과의 근거가 약하다는 점을 알고 사용자가 확정했다.

- 이슈: [APP-1301](https://linear.app/minswon/issue/APP-1301) — 부모 [APP-1297](https://linear.app/minswon/issue/APP-1297)
- 상위 spec: [영어 벤치마크 공통](../spec.md) · 선행: [실시간 정답](../APP-1300/spec.md#정답과-데이터셋)
- 프로젝트: [PRO-66 웹 국제화](../../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 구현 근거: heymoa-ai `f6d40a4f2`의 `docs/issues/APP-1301-summary-english-benchmark/{plan.md,review.md}`. 아래 구현 경로는 heymoa-ai 기준이다

## 문제

기존 `clean_summary_text`는 영어 문장을 다른 언어의 혼잣말로 보고 지웠다. 영어 안건 해석과 회의 정리가 비어 대체 결과로 끝나도 영역은 성공으로 기록될 수 있었다. 실행 성공만으로 영어 요약이 만들어졌다고 판정할 수 없어 대체 발생을 따로 세도록 바꿨다.

실시간 학생의 명제를 입력으로 쓰면 추출 오류가 요약 점수에 섞인다. 이 축은 고정한 정답 단위를 입력으로 사용해 요약 지시문의 효과를 분리한다. AMI 사람 요약에는 진행 보고나 담당 역할도 들어 있어, 입력에서 알 수 없는 내용을 요약 지시문으로 되찾을 수는 없다.

## 설계

### 입력과 언어 경계

| 대상 | 확정한 구현 |
|---|---|
| 요약 입력 | `benchmarks/meeting/gold.py`가 실시간 `gold-v1` 중 sol 쪽 일치 단위를 명제로 만든다. 양쪽 목록을 합치면 중복되므로 한쪽만 쓴다 |
| 근거 인용 | 첫·가운데·마지막 발화를 `SUPPORTS`로 넣고, 철회 단위는 철회로 닫힌 명제로 만든다. 변환 세부 규칙은 생성 코드가 정한다 |
| 참조 | 같은 회의의 AMI 사람 요약을 색인에 붙인다. 사람이 쓴 참조를 두 계열로 새로 생성하지 않는다 |
| 문자 체계 검사 | `src/heymoa/infrastructure/agent/analysis/outputs/summary_text.py`가 회의 언어를 받아, 영어 문장을 남기고 다른 문자 체계의 문장을 거른다 |
| 입력 머리·대체 제목 | `src/heymoa/infrastructure/rendering/meeting_summary.py`의 `SummaryPhrases`와 `policies/phrases/{ko,en}.yml`에서 받는다. `Policies.language`를 조립에서 전달한다 |
| 대체 주어 처리 | `agenda_readings.py`의 `display_text`는 바꾸지 않았다. 기존 한국어 규칙은 영어에 맞지 않아 동작하지 않는다 |

| 셋 | 구성과 실행 범위 |
|---|---|
| `ami-en-meeting-gold-tune-28` | 실시간 튜닝 분할을 그대로 따른다. 기준선과 후보를 실행했다 |
| `ami-en-meeting-gold-holdout-12` | 실시간 보류 분할을 그대로 따른다. 카드는 만들었지만 실행하지 않았다 |
| 요약 번역 셋 | smoke·edge·proposal 번역 카드를 만들었다. 합본 실행은 하지 않았다 |
| `synthetic-long-meeting-cases-24-en` | 요약 셋이 아니라 채팅 케이스다. [채팅 축](../APP-1302/spec.md#영어-케이스-셋)에서 다룬다 |

데이터 크기·분할·변환 근거는 `datasets/cards/ami-en-meeting-gold-{tune-28,holdout-12}.yaml`과 `docs/issues/APP-1301-summary-english-benchmark/plan.md`에 있다. 정답 버전이 바뀌면 입력 카드도 다시 만들고 같은 입력으로 기준선과 후보를 다시 비교한다.

### 측정 흐름

```mermaid
flowchart LR
    L["실시간 일치 단위·AMI 발화<br/>`gold-v1`"] --> S["고정 입력과 사람 참조<br/>`ami-en-meeting-gold-tune-28`"]
    S --> R["영어 최종 요약 실행<br/>`meeting_summary`"]
    R --> F["대체 발생 먼저 확인<br/>`agenda` 기록"]
    F --> J["주장 단위 손실·근거 판정<br/>`resources/en/claims/`"]
    F --> U["핵심 이해 판정<br/>`resources/en/understanding/`"]
    J --> D["평균과 방향으로 채택 판정"]
    U --> D
    D --> O["회의 정리 후보 c2 채택<br/>`prompts/en/summary.yml`"]
    F -.-> W["문제: 대체로 끝나도<br/>영역은 성공으로 기록될 수 있음"]
    style W fill:#ffe3e3,stroke:#c92a2a
```

### 주장 단위 채점

| 지표 | 정의와 판정 범위 |
|---|---|
| 정보 손실률 | AMI 참조를 나눈 주장 중 입력이 뒷받침하는 주장을 분모로 삼고, 요약에 빠진 비율을 센다 |
| 근거 없는 주장 비율 | 요약을 나눈 주장 중 입력 명제·발화가 뒷받침하지 않거나 모순되는 비율이다. 문장 수가 아니라 주장 수로 센다 |
| 핵심 이해 | 판정자가 원문에서 핵심을 먼저 정한 뒤 요약이 이를 전하는지 본다. gpt-6-sol·Sonnet이 각각 판정하며 채택 문턱 없이 함께 싣는다 |
| 대체 발생 | 안건 해석·회의 정리 등이 대체로 끝났는지 기록에서 센다. 기준선으로 인정하려면 발생이 없어야 한다 |
| 등급·짝 비교 | 보조다. 관계 타당성·짝 비교의 남은 한국어 지시를 주 지표의 영어화 완료로 취급하지 않는다 |

주장 판정은 고정 시드로 고른 회의 표본에, 핵심 이해와 대체 발생은 튜닝 회의 전체에 적용했다. 표본 크기와 시드는 `docs/reports/meeting_summary/20261025T083014Z-en-summary-baseline-loop/report.md`에서 확인한다. 실시간 입력 정답의 두 계열 일치 규칙을 참조 주장 분해에도 적용했다고 쓰지 않는다. 실제 주장 판정은 보고서에 명시한 gemini 경로를 사용했다.

영어 주장 분해가 영어 참조를 한국어 주장으로 쓰는 결함을 찾아 `benchmarks/grading/resources/en/claims/decomposition.md`에 「주장은 영어로」를 명시했다. 단순히 글과 같은 언어로 쓰라는 지시로는 해결되지 않았다. 분해·라벨·포함, 판정 입력 머리와 핵심 이해 자원의 변경·리뷰는 `review.md`에 있다.

### 번역과 후보 판정

번역 키는 `agenda/settle`, `meeting/agenda-prose`, `meeting/meeting-overview`, `meeting/agenda-chain`이다. 한국어 종결형 지시는 같은 의도의 짧고 단정한 영어 서술 지시로 바꿨다. 모델과 추론 강도는 운영 정책을 유지했다.

채택 문턱은 두 회차 평균 정보 손실률이 기준선보다 3%p 이상 낮고, 근거 없는 주장 비율 증가가 +1%p 이내이며, 두 회차의 개선 방향이 같을 때다. 공통 반복 규칙은 [부모 spec](../spec.md#세-축의-공통-절차)을 따른다.

| 후보 | 바꾼 키와 의도 | 판정 |
|---|---|---|
| c1 | `meeting/agenda-prose`에서 결과의 구체 항목 유지 | 기각. 두 회차의 정보 손실 방향이 갈렸다 |
| c2 | `meeting/meeting-overview`에서 회의 정리를 세~다섯 문장으로 확대 | 채택. 평균 문턱은 넘었지만 한 회차의 손실 감소가 작고 회의별 부호 검정은 유의하지 않았다 |

사용자는 c2의 근거가 약하고 영어 정리가 한국어의 두세 문장보다 길어진다는 점을 알고 확정했다. 주입 없이 확정본으로 재생한 결과는 c2 녹음과 일치했다. 측정값·검정·실비와 추정 비용은 위 결론 보고서가 소유한다.

## 검토한 다른 안

| 대안 | 고르지 않은 이유 |
|---|---|
| 실시간 학생의 명제를 입력으로 사용 | 실시간 오류가 요약 지시문 비교에 섞인다 |
| `summary_loss` 경로로 새 기준선 생성 | 기존 `analysis` 기준선 제약이 있고 그 실행기가 이 트리에서 돌지 않는다 |
| 두 계열의 일치 목록을 모두 입력 | 같은 내용이 중복된다. sol 쪽 일치 단위 문장만 쓴다 |
| 영어 후처리에서 언어 검사 해제 | 영어에 섞인 한국어 혼잣말도 통과한다. 회의 언어와 다른 문자 체계를 거른다 |
| AMI 참조 문체를 품질 기준으로 사용 | 참조는 진행 보고를 포함한 서술이라 제품 요약의 문체와 다르다 |
| c1 안건 요약 확대 | 회차별 개선 방향이 달라 채택하지 않았다 |

## 범위 밖

| 항목 | 이유와 후속 작업 |
|---|---|
| 운영 영어 연결과 남은 한국어 라벨 | [부모 spec](../spec.md#범위-밖)의 APP-1299·APP-1298 경계를 따른다 |
| 실시간 → 요약 연결 측정 | 입력을 고정한 실험으로는 추출부터 요약까지의 성능을 알 수 없다 |
| `RELATIONS`·`ITEM_ENRICHMENT` | 별도 측정 경로가 필요하다 |
| 이전 회의 안건 연결 | 실행기는 이전 안건을 비운다. `meeting/agenda-chain` 번역을 실제 회의 간 연결 검증으로 읽지 않는다 |
| 보류 셋·번역 합본 실행 | 예산 때문에 실행하지 않았다. 다른 원천에서도 나빠지지 않았다고 결론내리지 않는다 |

## 실패와 되돌리기

| 실패 | 감지와 대응 |
|---|---|
| 영어 문장이 지워져 대체 발생 | 영역 성공과 별개로 대체를 먼저 센다. 언어 전달·후처리·지시문을 확인하고 다시 실행한다 |
| 주장 분해가 다른 언어나 잘못된 문장 위치를 사용 | 분해 산출과 결측을 확인한다. 실패한 회의를 성공으로 채우지 않고 유효 분모를 보고서에 밝힌다 |
| 판정자에 따른 수치 차이 | 같은 회의를 gemini와 Codex sol로 매겨 큰 차이를 확인했다. 기준선·후보는 같은 판정자로 맞추고 절대값을 일반화하지 않는다 |
| 입력 정답 변경 | 새 버전으로 카드를 만들고 기준선·후보를 함께 다시 채점한다 |
| 채택 효과가 재현되지 않음 | 회의별 차이와 회차 방향을 확인한다. c2 변경은 `meeting/meeting-overview`를 번역 기준선으로 돌릴 수 있다 |
| 한국어 후처리 변경 | 기존 한국어 사례와 렌더를 대조하고 해당 코드 변경을 되돌린다 |

주장 판정 표본과 판정자 차이 때문에 개선의 근거는 제한적이다. 이 한계를 수용한 사용자 결정은 결론 보고서에 남아 있다.

## 열린 질문

- [ ] APP-1298: 이전 회의 입력을 포함해 영어 안건 연결을 검증한다. 입력 라벨·등급 enum의 언어 결정은 부모 spec에 남긴다.
- [ ] 보류 셋과 다른 원천에서 c2의 효과가 유지되는지는 후속 품질 실험으로 확인한다.
- [ ] 판정자를 바꿔도 같은 개선 결론이 나오는지는 추가 검증이 필요하다.

## 성공 기준

- [x] 고정 명제·인용·AMI 사람 참조를 가진 튜닝·보류 카드가 있다.
- [x] 주장 단위 지표는 고정 표본으로, 핵심 이해·대체 발생은 튜닝 전체로 보고한다.
- [x] 모든 기준선·후보 실행에서 대체 발생이 없고, c1 기각·c2 채택 근거가 보고서에 있다.
- [x] 영어 지시문 네 키를 확정했고 주입 없는 재생이 c2 녹음과 일치한다.
- [ ] 보류 셋과 번역 합본에서 품질이 유지되는지는 실행하지 않아 확인하지 못했다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1301/최종-요약-영어-벤치마크-일치-단위-입력-번역-셋-요약-지시문)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

지금은 요약 후처리(`clean_summary_text`)가 영어 문장을 통째로 지워서 영어 요약이 아예 만들어지지 않습니다. 그런데도 영역 상태는 성공으로 기록돼 실패가 드러나지 않습니다. 이 이슈가 끝나면 실시간 정답의 일치 단위를 입력으로 고정한 AMI 요약 셋과 한국어 요약 케이스 79개의 번역 셋으로 영어 요약 품질을 재고, 첫 영어 지시문이 `prompts/en/summary.yml`에 확정됩니다.

## 하는 것

- [ ] 0 준비
  * 언어 경계 코드: 문장 거르기를 "회의 언어와 다른 문자 체계"로 바꾸고, `display_text`·대체 제목·입력 머리를 언어별로 고릅니다
  * 데이터: `ami-en-meeting-gold-<N>`(입력 = <issue id="ce40ed87-e99b-4dce-bb76-02bd8b67c29f" label="APP-1300" href="https://linear.app/minswon/issue/APP-1300/실시간-영어-벤치마크-내용-단위-정답-번역-셋-추출정밀-판정-지시문" /> 정답 버전의 일치 단위, 참조 = AMI 사람 요약)과 번역 셋 79개
  * 채점: 대체 발생을 먼저 세고, 정보 손실·근거 없는 문장 비율·핵심 이해(`judge_core`)를 봅니다
  * 전체 실행 검증과 커버리지 보고서
- [ ] 1 번역 기준선: `agenda/settle`, `meeting/agenda-prose`, `meeting/meeting-overview`, `meeting/agenda-chain`
- [ ] 2 정확도 개선: 원인 하나에 키 하나. 안건 확정은 다른 키와 같은 후보에서 고치지 않습니다(최대 6번 반복)
- [ ] 3 확정: `prompts/en/summary.yml` 커밋

## 안 하는 것

* 실시간 → 요약 연결 측정, `RELATIONS`·`ITEM_ENRICHMENT` 영역
* 운영에서 요청 언어로 고르는 일: <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />

## 완료 기준

- [ ] `en`에서 `The team agreed to launch on Friday.`가 후처리 뒤에도 남고, 한국어 테스트가 그대로 통과합니다
- [ ] 기준선에서 대체 발생이 0이고, 보고서에 판정 빠짐 0이 확인돼 있습니다
- [ ] `prompts/en/summary.yml`에 네 키가 있고, 주입 없는 영어 실행이 채택 후보와 같은 산출을 냅니다

---

* 선행: <issue id="ce40ed87-e99b-4dce-bb76-02bd8b67c29f" label="APP-1300" href="https://linear.app/minswon/issue/APP-1300/실시간-영어-벤치마크-내용-단위-정답-번역-셋-추출정밀-판정-지시문" />(0단계 정답 데이터셋 업로드)
* 후속: 없음
* 설계: docs `projects/PRO-66-웹-국제화/spec/APP-1297/APP-1301/spec.md` (브랜치 `docs/app-1297/english-benchmark`)
```

### Linear 댓글 원문

#### 댓글 b27af485-93fb-46d0-848c-f4a97f679696

```json
{
  "id": "b27af485-93fb-46d0-848c-f4a97f679696",
  "attachments": [],
  "createdAt": "2026-10-26T06:42:32.546Z",
  "updatedAt": "2026-10-26T06:42:32.463Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
부모 브랜치 `feat/app-1297/english-benchmark`에 squash했습니다(`7bc4dab26`). 영어 요약 지시문은 회의 정리를 세~다섯 문장으로 넓힌 후보 c2로 확정했습니다. 두 회차 평균으로 정보 손실이 3.2%p, 근거 없는 주장이 0.6%p 줄었습니다.

- 보고서: `docs/reports/meeting_summary/20261025T083014Z-en-summary-baseline-loop/report.md`
- 아티팩트: `docs/issues/APP-1301-summary-english-benchmark/artifact.html` · https://claude.ai/artifact/53mxZuPs8SMKYzV3avt58g

APP-1302가 이 이슈를 참조하고 있어서 부모 이슈가 dev로 갈 때 정리합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1301",
  "uuid": "787141ab-8ae1-4323-92ff-5e21d26599c9",
  "title": "최종 요약 영어 벤치마크 — 일치 단위 입력 · 번역 셋 · 요약 지시문",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1301/최종-요약-영어-벤치마크-일치-단위-입력-번역-셋-요약-지시문",
  "gitBranchName": "feature/app-1301-최종-요약-영어-벤치마크-일치-단위",
  "createdAt": "2026-10-21T15:34:27.641Z",
  "updatedAt": "2026-10-26T12:07:35.310Z",
  "archivedAt": null,
  "completedAt": "2026-10-26T12:07:35.291Z",
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:34:27.641Z",
      "endedAt": "2026-10-21T17:22:23.945Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T17:22:23.945Z",
      "endedAt": "2026-10-22T15:21:55.210Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-22T15:21:55.210Z",
      "endedAt": "2026-10-26T12:04:32.588Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-10-26T12:04:32.588Z",
      "endedAt": "2026-10-26T12:07:35.305Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-26T12:07:35.305Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "parentId": "APP-1297",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1300",
        "title": "실시간 영어 벤치마크 — 내용 단위 정답 · 번역 셋 · 추출·정밀 판정 지시문"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1302",
        "title": "채팅 영어 벤치마크 — 영어 케이스 셋 · 번역 셋 · 에이전트 지시문"
      },
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      }
    ],
    "duplicateOf": null
  }
}
```

# 실시간 영어 벤치마크 — 내용 단위 정답과 번역 기준선 확정

> AMI 회의에 두 계열이 일치한 내용 단위 정답을 붙이고 영어 추출·정밀 판정을 측정했다. 개선 후보 c1·c2·c3을 기각하고 번역 기준선을 `prompts/en/live.yml`에 확정했다.

- 이슈: [APP-1300](https://linear.app/minswon/issue/APP-1300) — 부모 [APP-1297](https://linear.app/minswon/issue/APP-1297)
- 상위 spec: [영어 벤치마크 공통](../spec.md)
- 프로젝트: [PRO-66 웹 국제화](../../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 구현 근거: heymoa-ai `f6d40a4f2`의 `docs/issues/APP-1300-live-english-benchmark/{plan.md,review.md}`. 아래 구현 경로는 heymoa-ai 기준이다

## 문제

`live` 실행기는 전사를 배치로 잘라 추출과 정밀 판정만 호출한다. 운영 원장 대신 `benchmarks/live/ledger.py`의 근사 원장을 쓴다. 실시간 관계·안건과 운영 답변 규칙을 포함한 전체 성능으로 넓혀 읽을 수 없다. 배치 크기와 호출 정책은 `benchmarks/settings.yml`, `benchmarks/assembly.py`, `src/heymoa/infrastructure/policies/live.yml`이 정한다.

AMI의 사람 요약은 명제 단위 정답이 아니다. 기존 `expect/`의 부분 문자열 검사는 같은 뜻의 다른 영어 표현을 놓칠 수 있다. 실제 영어 회의에서는 내용 단위 대조를, 번역 경계 사례에서는 기존 규칙 층을 사용해 두 결과를 구분한다.

정답의 할 일에는 담당 역할이 들어가지만 운영 입력에는 화자 정체가 없다. 학생이 내용을 알아도 담당을 적지 못해 「일부」로 판정되므로, 할 일 담김이 낮은 원인을 전부 지시문 탓으로 볼 수 없다.

## 설계

### 준비와 언어 경계

| 대상 | 구현 |
|---|---|
| 정밀 판정 입력·출력 스키마 설명 | `src/heymoa/infrastructure/agent/live/model_io/phrases.py`의 `LivePhrases`와 `policies/phrases/{ko,en}.yml`에서 받는다 |
| 자리표시 주어 | `src/heymoa/application/services/live/interpretation.py`에 영어 처리를 더한다. 언어 값을 규칙까지 내려보내지 않고 두 언어의 정규식을 함께 적용한다 |
| 영어 물음 | `src/heymoa/domain/value_objects/utterance_text.py`가 의문문·축약형을 처리한다. 운영 답변 규칙용 수정이며 이 벤치마크가 그 경로를 재지는 않는다 |
| 판정 입력과 자원 | `benchmarks/live/subjects.py`, `benchmarks/grading/resources/en/units/`, `en/rubrics/live-batch.yaml`에 둔다 |

### 정답과 데이터셋

gpt-6-sol과 Sonnet이 회의 전체를 각자 읽고 내용 단위를 뽑는다. 상대 계열 목록에 「담김」 또는 「일부 담김」인 단위만 `gold-v1` 정답으로 고정한다. 이는 정답을 고르는 규칙이다. 학생의 주 지표는 「담김」만 세므로 두 판정을 혼동하지 않는다.

단위에는 핵심·보조 구분, 종류, 근거 sequence와 회의 끝 상태가 있다. 생성은 `benchmarks/live/gold/`, 채점은 `benchmarks/grading/units/`가 맡는다. 정답 버전과 캐시 규칙은 [공통 설계](../spec.md#데이터와-판정의-재현)를 따른다.

| 셋 | 역할과 실제 확인 범위 |
|---|---|
| `ami-en-live-gold-tune-28` | 시리즈 단위로 나눈 튜닝 셋. 기준선과 개선 후보를 측정했다 |
| `ami-en-live-gold-holdout-12` | 튜닝과 시리즈가 겹치지 않는 보류 셋. 채택 후보가 없어 실행하지 않았다 |
| `live-pool-en-310` · `live-pool-ko-310` | 같은 케이스의 영어 번역과 한국어 원본을 규칙 층으로 맞댔다 |

분할과 정답의 세부 값은 `datasets/cards/ami-en-live-gold-{tune-28,holdout-12}.yaml`이 소유한다. 번역 대상 전체와 측정 합본은 다르다. 중복 부분집합 `general-live-en-30`, 옛 기대값 형식의 `general-realistic-en-8`, 규칙 스키마와 맞지 않는 `hardcase-transition-en-12`를 합본에서 뺐다. 근거는 `datasets/cards/live-pool-en-310.yaml`과 `docs/reports/live/20261022T133500Z-en-live-coverage/report.md`다.

### 측정 흐름

```mermaid
flowchart LR
    A["영어 회의와 고정 정답<br/>`ami-en-live-gold-tune-28`"] --> R["학생 실행·회의 끝 원장<br/>`live`"]
    A --> G["두 계열 일치 단위<br/>`gold-v1`"]
    R --> J["상대 계열이 담김 판정<br/>`grading/units/`"]
    G --> J
    R --> F["두 계열이 틀린 명제 판정"]
    J --> D["평균과 방향으로 채택 판정"]
    F --> D
    D --> O["후보 기각·번역본 확정<br/>`prompts/en/live.yml`"]
    A -.-> W["한계: 정답의 담당 역할을<br/>운영 입력에서는 알 수 없음"]
    style W fill:#ffe3e3,stroke:#c92a2a
```

| 지표 | 셈과 쓰임 |
|---|---|
| 핵심 담김 비율 | 핵심 정답 단위 중 학생 원장에 「담김」인 비율. 「일부」는 제외한다. 주 지표다 |
| 틀린 명제 비율 | 학생 명제 중 두 계열이 모두 뒤틀림·지어냄으로 판정한 비율. 주 지표다 |
| 전체 담김·일부·종류 일치·천장 대비 | 보조로 함께 읽는다. 정답 일치도와 학생 담김은 같은 셈인지 확인한 뒤 비교한다 |
| 실행 실패·판정 빠짐 | 빠진 판정을 성공으로 채우지 않는다. 주 지표의 정답 대조는 보고서에서 회차별 완료를 확인한다 |
| 등급·주장 판정 | 일부만 돌아 채택 비교에 쓰지 않았다 |

자기가 뽑은 단위는 상대 계열이 채점한다. 틀린 명제 판정은 학생 행 단위다. 여러 오류를 한 행에 묶으면 비율이 낮아질 수 있고, 인용 범위만 보는 충실도 판정은 변경 전 값을 놓칠 수 있다. 수용한 위험은 `review.md`에 남아 있다.

### 기준선과 후보 판정

번역 키는 `live/context`와 `live/precision`이다. 의미 대조와 윤문을 거친 뒤 운영 정책을 유지해 실행했다. 채택 문턱은 두 회차 평균이 기준선보다 핵심 담김 +3%p 이상이고 틀린 명제 증가가 +1%p 이내이며, 두 회차의 개선 방향이 같을 때다.

| 후보 | 원인과 수정 | 판정 |
|---|---|---|
| c1 | 간접 할 일을 놓쳐 `live/context` 수정 | 기각. 두 회차 규칙을 정하기 전 한 회차로 판정했다. 다른 종류의 값도 흔들려 반복을 늘리는 계기가 됐다 |
| c2 | 결정 문장 누락과 짧은 수락 불인정 | 기각. 담김 개선이 문턱에 못 미치고 틀린 명제도 허용 범위를 넘었다 |
| c3 | 미결 사실까지 거르는 「not yet」 규칙 | 기각. 핵심 담김이 나빠졌다 |

중단된 회차가 낀 비교는 모든 대상 실행에 공통인 회의만 사용했다. 비교 범위·측정값·실비는 `docs/reports/live/20261025T024500Z-en-live-baseline-loop/report.md`가 정본이다. 번역 기준선을 그대로 확정했으므로 채택 후보의 보류 셋 검증은 없었다.

## 검토한 다른 안

| 대안 | 고르지 않은 이유 |
|---|---|
| 한 계열의 정답 명제 목록 | 계열의 판단 버릇과 명제 크기 차이가 점수에 섞인다 |
| AMI 사람 요약을 명제 정답으로 사용 | 요약자의 선택이 섞이고 명제 회수의 분모로 부족하다 |
| 내용 단위도 부분 문자열로 판정 | 같은 뜻의 다른 영어 표현을 놓친다 |
| 배치마다 정답 변경 생성 | 배치 설정에 정답이 종속되고 호출이 늘어난다. 회의 끝 상태로 비교한다 |
| 두 계열의 일부 일치를 공유 부분으로 다시 쪼갬 | 합의한 정답 규칙과 다르고 추가 판정이 필요해 채택하지 않았다. 담당·기한을 과하게 요구할 위험은 남긴다 |
| 실시간 관계·안건까지 함께 측정 | 실행기에 측정 경로가 없다 |

## 범위 밖

| 항목 | 이유와 후속 작업 |
|---|---|
| 운영 영어 연결 | [부모 spec의 운영 경계](../spec.md#범위-밖)를 따른다 |
| 실시간 관계·안건 | `live/relate_inline`, `live/agenda_close`, 실시간 `agenda/settle`은 측정 경로부터 필요하다 |
| 답변 규칙·Jev·표면형 검색 | 물음 판정만 단위 수준에서 다뤘다. 운영 영어 동작은 APP-1298에서 확인한다 |
| 보류 셋 성능 | 채택 후보가 없어 실행하지 않았다. 보류 성능을 확인했다고 쓰지 않는다 |

## 실패와 되돌리기

| 실패 | 감지와 대응 |
|---|---|
| 정답이나 판정 결함 | 원문·앵커·계열 일치도를 확인한다. 버전이나 판정 자원을 바꾸면 기준선과 후보를 다시 채점한다 |
| 사용량 없는 응답 때문에 전체 중단 | `benchmarks/budget/{meter,tally}.py`가 같은 실행·같은 모델의 가장 비싼 유효 호출 값으로 보수적으로 세고 이어간다. 첫 호출처럼 근거가 없으면 중단한다 |
| 녹음 재생 불일치 | 요청 내용으로 주소를 정하는 공유 녹음 저장소는 나중 실험이 같은 요청을 덮어쓴다. `review.md`에 기록된 불일치를 지시문 문제와 구분한다 |
| 한국어 동작 변경 | 기존 규칙·렌더·재생을 대조하고 해당 코드 변경을 되돌린다 |
| 보류 셋 누출 | 카드의 시리즈 분할과 실행 기록을 대조한다. 누출되면 새 시리즈로 나눈다 |

주입 없는 확정본 재생은 일부 회의가 공유 녹음 덮어쓰기 때문에 달랐다. 전체가 같았다는 성공 기준으로 닫지 않는다. 차이의 범위와 근거는 `docs/issues/APP-1300-live-english-benchmark/review.md`에 있다.

## 열린 질문

- [ ] 공유 녹음 저장소가 실험별 재생을 보장하도록 분리할지는 후속 벤치마크 개선에서 다룬다.
- [ ] APP-1298: 화자 정체·Jev·답변 규칙을 포함한 운영 영어 경로를 어떻게 검증할지 정한다. 이번 수치로 그 성능을 대신하지 않는다.

## 성공 기준

- [x] `gold-v1`과 튜닝·보류 카드가 있고 정답 생성·교차 판정 경로가 동작한다.
- [x] 기준선·후보의 주 지표와 판정 빠짐, 번역 합본의 규칙 비교를 보고서에서 확인한다.
- [x] c1·c2·c3 기각 근거와 영어 `live/context`·`live/precision` 확정본이 있다.
- [ ] 보류 셋 확인은 채택 후보가 없어 실행하지 않았다.
- [ ] 주입 없는 재생이 모든 회의에서 같은 산출을 낸다는 검증은 공유 녹음 덮어쓰기로 충족하지 못했다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1300/실시간-영어-벤치마크-내용-단위-정답-번역-셋-추출정밀-판정-지시문)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

실시간 lane의 추출(`live/context`)과 정밀 판정(`live/precision`) 지시문은 한국어뿐이고, 영어 회의의 명제 정답도 없어서 영어 품질을 잴 수 없습니다. 이 이슈가 끝나면 AMI 영어 회의와 한국어 실시간 케이스 360개의 번역 셋으로 영어 실시간 품질을 재고, 첫 영어 지시문이 `prompts/en/live.yml`에 확정됩니다.

## 하는 것

- [ ] 0 준비
  * 언어 경계 코드: 자리표시 주어 정규식, 정밀 판정 입력 머리, 출력 스키마 설명, 물음 판정
  * 정답: gpt-6-sol과 Sonnet이 각각 뽑은 **내용 단위** 중 일치한 것을 `gold-v1`으로 고정합니다(`ami-en-live-gold-<N>`, 시리즈 단위로 튜닝·보류 분할)
  * 번역 셋: 한국어 실시간 케이스 360개와 `expect/` 기대값 번역
  * 채점: 내용 단위 교차 대조(핵심 회수율, 틀린 명제 비율), `paired`에 실시간 지표 추가
  * 전체 실행 검증과 커버리지 보고서
- [ ] 1 번역 기준선: 두 키를 의미 그대로 번역하고 기준선 보고서를 발행합니다
- [ ] 2 정확도 개선: 원인 하나에 지시문 수정 하나로 후보를 만들고, AMI와 번역 셋 양쪽에서 나빠지지 않을 때만 채택합니다(최대 6번 반복)
- [ ] 3 확정: `prompts/en/live.yml` 커밋

## 안 하는 것

* 실시간 관계(`live/relate_inline`)와 안건 지시문: 측정 경로가 없습니다
* 운영에서 요청 언어로 고르는 일: <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />

## 완료 기준

- [ ] 정답 데이터셋과 번역 셋이 S3에 있고, 빈 워크트리에서 받아 `live` 실행기가 그대로 읽습니다
- [ ] 커버리지 보고서와 기준선 보고서에 판정 빠짐 0, 한국어 섞임 0이 확인돼 있습니다
- [ ] `prompts/en/live.yml`에 두 키가 있고, 주입 없는 영어 실행이 채택 후보와 같은 산출을 냅니다

---

* 선행: 부모 브랜치의 프롬프트 파일 분할(<issue id="952eb5ab-9e1f-4d87-bd25-26b77cbd45b7" label="APP-1297" href="https://linear.app/minswon/issue/APP-1297/영어-벤치마크-영어-프롬프트-정답-명제-데이터셋-축별-품질-평가" /> spec 설계 1)
* 후속: <issue id="787141ab-8ae1-4323-92ff-5e21d26599c9" label="APP-1301" href="https://linear.app/minswon/issue/APP-1301/영어-정답-명제-데이터셋-codex-sdk-teacher-생성-s3-적재" />
* 설계: docs `projects/PRO-66-웹-국제화/spec/APP-1297/APP-1300/spec.md` (브랜치 `docs/app-1297/english-benchmark`)
```

### Linear 댓글 원문

#### 댓글 3e64c6b8-69af-425b-bffc-27e742f4afb8

```json
{
  "id": "3e64c6b8-69af-425b-bffc-27e742f4afb8",
  "attachments": [],
  "createdAt": "2026-10-25T04:02:42.018Z",
  "updatedAt": "2026-10-25T04:02:41.907Z",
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
## 완료: APP-1297 브랜치로 병합했습니다 (`baf93bbbf`)

영어 실시간 명제 추출을 잴 수단을 만들고, 첫 영어 지시문을 `prompts/en/live.yml`에 확정했습니다. 지시문은 한국어 원문을 문장 단위로 옮긴 기준선을 그대로 썼습니다. 원인 하나씩 고친 후보 셋이 모두 회차 흔들림(기준선끼리 2.7%p)을 넘지 못했기 때문입니다.

| AMI 튜닝 28 | 1회차 | 2회차 |
|---|---|---|
| 핵심 회수(담김) | 0.511 | 0.484 |
| 틀린 명제 | 1.67% | 2.43% |

같은 310건을 한국어 원본과 맞대면, 영어는 명제를 덜 냅니다. 꼭 나와야 할 명제(EVENT) 만족이 0.45에서 0.36으로 내려가고, 나오면 안 될 구간(FORBID) 만족은 0.27에서 0.34로 오릅니다.

- 보고서: `docs/reports/live/20261025T024500Z-en-live-baseline-loop/report.md`
- 아티팩트: `docs/issues/APP-1300-live-english-benchmark/artifact.html` · https://claude.ai/artifact/Nktbix9waPKByitveFthiM (비공개, 공유 필요)

남은 것은 넷입니다.
- **채팅 제목 계약 미구현:** 병합 검사의 계약 대조는 docs `3b50f777` 기준입니다. 채팅 제목 엔드포인트(APP-1430 묶음)가 heymoa-ai에 아직 없어서입니다. APP-1297을 dev로 올리기 전에 들어와야 합니다.
- **실시간 관계·안건:** 측정 경로가 없어 이 이슈 밖입니다. 영어 초안은 레포 밖에 있습니다.
- **녹음 덮어쓰기:** 실험끼리 나눠 쓰는 녹음 저장소는 같은 요청을 마지막 녹음으로 덮어씁니다. 그래서 재생 확인은 28개 중 23개만 동일했습니다(`review.md`).
- **이슈 보존:** APP-1301·1302가 이 이슈를 선행으로 참조하므로, 부모가 dev로 갈 때까지 이 이슈를 지우지 않습니다.
```

#### 댓글 1630fa50-5ca1-4436-bb64-c86d25f97740

```json
{
  "id": "1630fa50-5ca1-4436-bb64-c86d25f97740",
  "attachments": [],
  "createdAt": "2026-10-22T12:59:35.072Z",
  "updatedAt": "2026-10-22T12:59:35.031Z",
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
## 진행: 정답 gold-v1 업로드, 코드 단계 완료

코드 8단계, tester 검증, Codex 교차 리뷰 2회차(P1·P2 0)를 마쳤습니다. 검사 넷은 모두 통과했습니다.

**정답 gold-v1.** AMI 시나리오 회의 10개 시리즈 40개로 만들었습니다. 판정 빠짐 0, 범위 밖 단위 0입니다.

| 셋 | 회의 | 일치 단위(핵심) | 천장 sol · Sonnet |
|---|---|---|---|
| `ami-en-live-gold-tune-28` | 28 | 945 (760) | 0.81 · 0.71 |
| `ami-en-live-gold-holdout-12` | 12 | 505 (426) | 0.81 · 0.77 |

두 셋은 `storage upload-dataset`으로 결과 버킷에 올렸고, 빈 자리에서 받아 로더가 그대로 읽는 것까지 확인했습니다. **APP-1301은 이제 착수할 수 있습니다.**

정한 것:
- 회의 5개를 실측한 뒤, 상대 목록에 「일부 담김」인 단위도 일치로 세기로 했습니다. 핵심 천장이 담김만이면 0.51, 일부까지면 0.90이었습니다.
- 학생 실행은 구독이 아니라 OpenRouter 실험 키로 돕니다. 실측 비용은 배치당 약 $0.0004입니다. 회차당 튜닝 셋 약 $0.85, 번역 셋 약 $0.46입니다.

다음: 번역 셋 360건이 진행 중입니다(28건 완료). 끝나면 커버리지 보고서를 내고, 번역 기준선으로 갑니다.
```

#### 댓글 2c801093-6a3c-4b4e-a335-cd752ae72d80

```json
{
  "id": "2c801093-6a3c-4b4e-a335-cd752ae72d80",
  "attachments": [],
  "createdAt": "2026-10-22T11:16:06.424Z",
  "updatedAt": "2026-10-22T11:16:06.385Z",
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
## ① 착수

- 브랜치: `feat/app-1300/live-english-benchmark` ← `feat/app-1297/english-benchmark`
- plan: `docs/issues/APP-1300-live-english-benchmark/plan.md` (`a39d2ef6c`)
- spec: `docs/app-1297/english-benchmark` @ `04fb4dc`

계획을 쓰면서 spec 두 곳을 상위 결정에 맞게 고쳤습니다.

| 고친 곳 | 전 | 후 | 까닭 |
|---|---|---|---|
| 정답 대조의 재현 (`0442299`) | 카세트에 남겨 `grade --replay`로 다시 계산 | 지시문 지문과 입력 지문을 키로 한 캐시에서 다시 읽음 | 구독 판정자(sol·Sonnet)는 카세트를 지나지 않고, 지금 `--replay`는 Codex 판정자를 거절합니다. 상위 spec 4가 이미 캐시로 정했습니다 |
| 언어 경계 문구 (`04fb4dc`) | 모듈 옆 문구 표를 `Language`로 고름 | 모델이 읽는 문구는 부모의 `phrases/<언어>.yml` 통로로 옮기고, 정규식은 언어별 표를 함께 적용 | 부모 plan이 「남은 문구는 하위 이슈가 같은 통로로」라고 정했습니다. 운영에는 아직 요청 언어가 없습니다(APP-1298) |

순서: 코드 8단계(문구 통로 → 정규식 → 판정 자원 → 동봉 업로드 → 정답 생성 → 정답 대조 층 → paired → 번역 도구)를 마치고, 데이터·실험 6단계(gold-v1 → 번역 셋 → 끝까지 확인 → 기준선 → 개선 → 확정)로 갑니다. 회의 수·분할 비율은 회의 5개로 정답을 만든 뒤에, 채택 기준은 기준선을 본 뒤에 여쭙겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1300",
  "uuid": "ce40ed87-e99b-4dce-bb76-02bd8b67c29f",
  "title": "실시간 영어 벤치마크 — 내용 단위 정답 · 번역 셋 · 추출·정밀 판정 지시문",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1300/실시간-영어-벤치마크-내용-단위-정답-번역-셋-추출정밀-판정-지시문",
  "gitBranchName": "feature/app-1300-실시간-영어-벤치마크-내용-단위-정답",
  "createdAt": "2026-10-21T15:34:25.704Z",
  "updatedAt": "2026-10-26T12:07:33.816Z",
  "archivedAt": null,
  "completedAt": "2026-10-25T04:02:51.925Z",
  "startedAt": "2026-10-22T11:14:47.623Z",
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
      "startedAt": "2026-10-21T15:34:25.704Z",
      "endedAt": "2026-10-22T11:14:47.666Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T11:14:47.666Z",
      "endedAt": "2026-10-25T04:02:51.925Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-25T04:02:51.925Z",
      "endedAt": "2026-10-26T12:04:31.550Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-10-26T12:04:31.550Z",
      "endedAt": "2026-10-26T12:07:33.808Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-26T12:07:33.808Z",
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
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1301",
        "title": "최종 요약 영어 벤치마크 — 일치 단위 입력 · 번역 셋 · 요약 지시문"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1430",
        "title": "첫 질문·답변으로 채팅 제목을 만드는 내부 엔드포인트"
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

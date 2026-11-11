# 영어 벤치마크 — 세 축 공통 기반과 확정 결과

> 실시간·최종 요약·채팅의 영어 벤치마크와 첫 영어 지시문을 마련했다. **운영에는 연결하지 않았다.** 운영 요청에 언어를 싣는 APP-1299와 그 언어로 지시문을 고르는 APP-1298이 연결되기 전까지 영어 사용자도 한국어 결과를 받는다.

- 이슈: [APP-1297](https://linear.app/minswon/issue/APP-1297)
- 하위 spec: [실시간](APP-1300/spec.md) · [최종 요약](APP-1301/spec.md) · [채팅](APP-1302/spec.md)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. 운영 요청의 언어 전달과 선택은 APP-1299·APP-1298이 다룬다
- 근거 계약·ADR: 없음
- 구현 근거: heymoa-ai `pro-66/웹-국제화`의 APP-1297 squash `f6d40a4f2`. 아래 코드·계획·리뷰·보고서 경로는 모두 heymoa-ai 저장소 기준이다

## 문제

영어 지시문 파일을 만드는 것만으로 영어 품질을 판단할 수는 없다. 생성 지시문 외에도 모델 입력 문구, 요약 후처리, 검색 대역, 기대값과 판정 자원이 한국어를 전제했다. 이 경계를 함께 고치고 실행·채점 경로를 확인해야 지시문 차이를 비교할 수 있다.

벤치마크에서는 언어별 자원을 고를 수 있지만 운영 컨테이너는 한국어 묶음만 읽어 올린다. 운영 요청에는 언어 필드가 없고 운영 프롬프트 DB에도 영어 버전을 등록하지 않았다. 근거는 `src/heymoa/infrastructure/container/__init__.py`, `src/heymoa/infrastructure/policies/loading.py`, `scripts/activate_prompts.py`와 `docs/issues/APP-1297-english-benchmark/plan.md`다.

## 설계

### 세 축의 공통 절차

```mermaid
flowchart LR
    P["준비<br/>데이터셋·언어 경계·판정 자원"] --> B["번역 기준선<br/>의미 대조와 윤문"]
    B --> I["개선 반복<br/>원인 하나·키 하나·두 회차 판정"]
    I --> L["실시간 확정<br/>후보 셋 기각·번역 기준선 유지<br/>`prompts/en/live.yml`"]
    I --> S["최종 요약 확정<br/>후보 c2 채택<br/>`prompts/en/summary.yml`"]
    I --> C["채팅 확정<br/>공통 원인 없어 후보 없이 번역 기준선 유지<br/>`prompts/en/chat.yml`"]
    style I fill:#fff4e6,stroke:#e67700
```

채택 규칙은 세 축이 같다. 원인 하나에 키 하나를 고친 후보를 두 회차 실행해 평균으로 판정하고, 두 회차가 같은 방향이어야 채택한다. 한 회차의 흔들림이 채택 문턱과 비슷하거나 더 커서 반복을 늘렸다. 축별 문턱과 실제 적용의 예외는 하위 spec에 적는다. 개선 반복에서는 모델과 추론 강도를 바꾸지 않는다.

학생은 실제로 OpenRouter의 운영 정책 모델을 실험 키로 호출했다. 구독 학생 경로도 구현했지만 이번 기준선·후보 실행에는 쓰지 않았다. 정답 생성과 교차 판정은 gpt-6-sol·Sonnet 구독 경로를 쓰며, 등급·주장 판정의 모델과 검증 여부는 축별 보고서가 소유한다. 구독 호출의 지연을 운영 지연으로 읽지 않는다.

### 언어별 자원과 선택

| 자원 | 구현과 규칙 |
|---|---|
| 생성 지시문 | `src/heymoa/infrastructure/policies/prompts/{ko,en}/`에서 언어별·축별로 읽는다. 키 이름은 유지하고, 같은 언어의 파일끼리 키가 겹치면 로더가 실패한다 |
| 모델 입력 문구 | `src/heymoa/infrastructure/policies/phrases/{ko,en}.yml`을 `Policies.phrases`로 받는다. 도구 설명은 모델에 묶는 자리에서 바꾼다 |
| 언어 값 | `Language`를 `Policies.language`에 보존한다. `load_policies`의 기본 언어는 한국어다 |
| 실험 조립 | 실험 정의의 `language`로 `StaticPrompts`와 문구를 고른다. 조건별 `prompts:`는 그 묶음 위에 덮어쓴다 |
| 실행 전 검사 | `benchmarks/languages/calls.py`가 실행기의 호출 대상 키와 문구를 정한다. `benchmarks/experiment/preflight.py`가 빠진 자원을 찾아 exit 2로 막는다 |
| 판정 | `benchmarks/grading/resources/{ko,en}/`에서 manifest 언어에 맞는 자원을 고른다. 주장 판정 등 자원별 선택 경로와 남은 한국어는 하위 리뷰에 기록한다 |
| 실행 기록 | manifest에 언어·학생·지시문 지문·원천을 남긴다. 언어나 학생이 다른 비교는 같은 조건으로 취급하지 않는다 |

언어 폴더나 문구 파일이 없으면 로더는 빈 묶음을 돌려준다. 빠진 영어 키를 한국어로 채우지는 않는다. 누락은 실행 전 검사나 문구 조립에서 막는다. 따라서 영어 파일이 존재한다는 사실과 그 실행에 필요한 자원이 갖춰졌다는 판정은 구분한다.

한국어 지시문은 축 파일로 나누되 키와 본문을 유지했다. 분할·지문 검증 근거는 `docs/issues/APP-1297-english-benchmark/{plan.md,review.md}`다. `prompts/ko/analysis.yml`에 대응하는 영어 분석 파일은 이번에 만들지 않았다.

개발 브랜치에서 추가된 `chat/title`도 영어 `prompts/en/chat.yml`에 반영했다. APP-1430·APP-1450의 제목 생성은 `src/heymoa/infrastructure/policies/profiles.yml`의 `title` 프로필을 쓴다. 영어 키가 있다는 사실을 제목 품질 측정 완료로 보지는 않는다.

한국어 문체 검사는 영어 실행에서 적용하지 않으며 통과로 세지 않는다. 판정 결과의 내부 enum은 유지한다. 영어 자원과 출력 대응은 `benchmarks/grading/models/judge_text.py`와 각 자원이 맡는다.

### 벤치마크와 운영의 경계

```mermaid
flowchart TB
    subgraph bench["벤치마크에서는 연결됨"]
        E["실험 정의<br/>`language: en`"] --> P["영어 지시문·문구<br/>`StaticPrompts`"]
        E --> J["영어 판정 자원<br/>`grading/resources/en/`"]
        P --> R["축별 실행과 채점"]
        J --> R
    end
    subgraph production["운영에서는 아직 연결 안 됨"]
        U["영어 사용자 요청<br/>언어 필드 없음"] --> K["한국어 묶음으로 실행<br/>`DbPrompts`"]
        K --> O["한국어 결과"]
        U -.-> A["언어 전달<br/>APP-1299"]
        A -.-> B["언어별 지시문 선택<br/>APP-1298"]
        B -.-> N["운영 영어 결과"]
    end
    style K fill:#ffe3e3,stroke:#c92a2a
    style B fill:#fff4e6,stroke:#e67700
```

### 데이터와 판정의 재현

내용 단위 정답은 두 계열이 각자 뽑아 서로 대조한 일치분으로 고정한다. 채팅 번역 셋의 기대값은 원본을 함께 번역한 것이므로 새로 생성한 정답과 구분한다. 정답을 바꾸면 버전을 올리고 기준선과 비교 대상을 다시 채점한다. 학생 점수가 낮다는 이유로 정답을 바꾸지 않는다.

정답·교차 판정은 입력과 지시문 지문으로 캐시한다. 데이터셋은 `benchmarks/storage/`의 `storage upload-dataset` 경로로 카드·색인·본문·정답을 함께 보관한다. 원본 한국어 셋과 영어 번역 셋은 다른 이름을 쓴다. 채팅에서는 원본에도 같은 기대값 결함이 있던 곳을 함께 수정했으므로, 원본을 전혀 바꾸지 않았다고 쓰지 않는다.

모든 셋을 전수 실행한다는 당초 계획은 충족하지 못했다. 실제로 만든 셋, 제외한 케이스, 실행한 범위는 하위 spec의 데이터 표와 보고서가 정한다. 번역 셋을 한국어 원본과 맞댄 결과만으로 두 언어의 품질이 같다고 결론내리지 않는다.

### 기록과 실비의 근거

| 축 | 정본 보고서와 리뷰 |
|---|---|
| 실시간 | `docs/reports/live/20261022T133500Z-en-live-coverage/report.md`, `docs/reports/live/20261025T024500Z-en-live-baseline-loop/report.md`, `docs/issues/APP-1300-live-english-benchmark/review.md` |
| 최종 요약 | `docs/reports/meeting_summary/20261025T083014Z-en-summary-baseline-loop/report.md`, `docs/issues/APP-1301-summary-english-benchmark/review.md` |
| 채팅 | `docs/reports/chat/20261025T135625Z-en-chat-baseline/report.md`, `docs/reports/chat/20261026T035031Z-en-chat-base-4/report.md`, `docs/issues/APP-1302-chat-english-benchmark/review.md` |

측정값·축별 실비·실험 실비 합계는 위 보고서에서 확인한다. 여기에는 값을 옮기지 않는다. 실험 기록 원본은 S3의 `experiments/en-live/`·`experiments/en-summary/`·`experiments/en-chat/`·`experiments/en-prompts/`에 둔다. 보고서의 자동 산출과 사람이 해석한 결론은 구분해 읽는다.

## 검토한 다른 안

| 대안 | 고르지 않은 이유 |
|---|---|
| 한국어 지시문에 출력 언어 변수만 추가 | 한국어 예시와 문체 지시가 영어 출력에 남는다. 언어별 파일로 나누기로 했다 |
| 영어 지시문을 파일 하나에 모음 | 축별 수정과 되돌리기가 한 파일에 섞인다 |
| 언어별 실행 코드 복제 | 같은 수정을 두 곳에서 유지해야 한다. 자원과 언어 경계를 분리한다 |
| 조건별 지시문 주입만 사용 | 누락한 키와 판정 자원이 한국어로 남을 수 있다 |
| 영어 누락을 한국어로 대체 | 언어가 섞인 실행을 영어 기준선으로 오인한다. 운영의 대체 규칙은 APP-1298에서 정한다 |
| 한 계열만 정답 생성 | 그 계열의 판단 버릇을 정답으로 굳힐 수 있다 |
| 구독 학생만으로 비교 | 실제 실행은 운영 정책과 같은 OpenRouter 경로를 선택했다. 구현된 구독 경로와 실험에 쓴 경로를 구분한다 |
| `meeting_links/archive.py`를 일반 업로드에 재사용 | storage와 지문 체계가 달라 같은 데이터셋의 식별이 갈린다 |

## 범위 밖

| 항목 | 이유와 후속 작업 |
|---|---|
| **운영 영어 연결** | **연결하지 않았다.** 한국어 묶음만 올리며 요청 언어와 영어 DB 버전이 없다. APP-1299가 언어를 전달하고 APP-1298이 자원을 선택한다 |
| 코드에 남은 한국어 입력 | `src/heymoa/application/services/chat/chat_references.py`의 `_KINDS`, `src/heymoa/infrastructure/agent/analysis/meeting_links.py`의 `meeting/agenda-chain` 입력 라벨·등급 enum은 APP-1298로 넘긴다 |
| 사용자에게 보이는 문구 | 채팅 실패·진행 줄·도구 카드 등은 운영 언어를 고르는 APP-1298이 맡는다 |
| 측정 경로가 없는 영역 | 실시간 관계·안건, 회의 뒤 `RELATIONS`·`ITEM_ENRICHMENT`는 별도 측정 경로가 필요하다 |
| 전사 품질과 두 언어의 동등성 | 정답 전사와 번역 케이스 비교로는 판정하지 못한다 |
| 실제 영어 사용자 데이터로 지속 개선 | 운영 연결 뒤 수집 절차와 동의 범위를 정해 별도 이슈로 다룬다 |

## 실패와 되돌리기

| 실패 | 감지와 대응 |
|---|---|
| 영어 자원 누락 | 실행 전 검사와 문구 조립에서 막고, 빠진 키를 채운 뒤 다시 실행한다 |
| 언어 경계 수정이 한국어를 바꿈 | 기존 한국어 검사·렌더 대조·재생으로 확인하고 해당 코드 변경을 되돌린다 |
| 측정 경로·기대값 결함 | 지시문 개선으로 해석하지 않는다. 대역이나 기대값을 고친 뒤 같은 조건으로 다시 실행하거나 규칙 층만 다시 판정한다 |
| 판정 자원이나 정답 변경 | 버전과 지문을 바꾸고 기준선·후보를 같은 자원으로 다시 채점한다 |
| 비용 상한 도달 | `max_usd`와 비용 원장으로 감지해 중단한다. 사용량 누락을 보수적으로 세는 규칙은 [실시간 spec](APP-1300/spec.md#실패와-되돌리기)에 둔다 |
| 녹음 재생 불일치 | 실험끼리 같은 요청 녹음을 덮어쓸 수 있다. 원본 기록과 지문을 확인하고 재생 불일치를 지시문 차이로 단정하지 않는다 |

S3에 올린 객체는 삭제로 되돌리지 않는다. 옛 버전은 기존 보고서의 근거로 남기고 새 버전과 지문을 발행한다. 운영 영어를 활성화하지 않았으므로 이번 지시문 확정이 운영 영어 결과를 바꾸지는 않는다.

## 열린 질문

- [ ] APP-1298: 영어 자원 누락 시 운영 처리, `DbPrompts`의 언어별 활성 버전, 남은 한국어 입력 라벨을 어떻게 다룰지 정한다.
- [ ] APP-1299 → APP-1298: 요청 언어 전달과 자원 선택을 연결한 뒤 실제 운영 경로에서 영어 결과를 검증한다.
- [ ] 영어 문장 품질을 루브릭 근거 외의 독립 지표로 잴 필요가 있는지는 후속 품질 실험에서 판단한다.

## 성공 기준

- [x] 실험 언어에 따라 생성 지시문·문구·영어 판정 자원을 고르고 manifest에 근거를 남긴다.
- [x] 실행에 필요한 영어 키·문구·판정 자원이 빠지면 실행 전에 막는다.
- [x] 세 축의 영어 지시문 파일과 채택 또는 유지의 근거가 있다.
- [x] 실제 실행 경로와 운영 미연결 범위, 축별 측정 한계를 구분한다.
- [ ] 모든 데이터셋의 전수 실행·판정 완료와 한국어 입력 잔존 없음은 확인하지 못했다. 하위 spec에 미실행 범위를 남긴다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1297/영어-벤치마크-언어별축별-프롬프트-파일-세-축-벤치마크-전체-실행-검증)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

PRO-66은 웹과 데스크톱 앱을 영어로 쓸 수 있게 하지만, AI 결과물(실시간 명제, 최종 요약, 채팅 답)의 언어는 heymoa-ai 몫으로 남겼습니다. 지금 heymoa-ai의 프롬프트는 전부 한국어이고, 일부 코드는 영어 출력을 아예 받지 못합니다(요약 후처리가 영어 문장을 지웁니다). 이 이슈가 끝나면 실시간·최종 요약·채팅 세 축의 영어 벤치마크가 갖춰지고, 전부 돌려 사용성과 커버리지를 확인한 뒤 첫 영어 지시문이 축 파일에 확정됩니다. 운영 도입은 <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />·<issue id="2dab0236-ba60-4471-8684-7fa9730ea195" label="APP-1299" href="https://linear.app/minswon/issue/APP-1299/heymoa-ai-요청에-사용자-언어-싣기-채팅-헤더-회의-언어-고정-분석-본문" />가 이어서 합니다.

## 하는 것

- [ ] 부모 브랜치의 첫 변경: `prompts.yml`을 `prompts/{ko,en}/{live,summary,chat}.yml`(+ `ko/analysis.yml`)로 분할, 실험 정의의 `language`, 영어 판정 자원 `grading/en/`, 구독 학생 경로
- [ ] <issue id="ce40ed87-e99b-4dce-bb76-02bd8b67c29f" label="APP-1300" href="https://linear.app/minswon/issue/APP-1300/실시간-영어-벤치마크-내용-단위-정답-번역-셋-추출정밀-판정-지시문" /> 실시간 영어 벤치마크 — 내용 단위 정답 · 번역 셋 · 추출·정밀 판정 지시문
- [ ] <issue id="787141ab-8ae1-4323-92ff-5e21d26599c9" label="APP-1301" href="https://linear.app/minswon/issue/APP-1301/최종-요약-영어-벤치마크-일치-단위-입력-번역-셋-요약-지시문" /> 최종 요약 영어 벤치마크 — 일치 단위 입력 · 번역 셋 · 요약 지시문
- [ ] <issue id="d7f7025b-364d-4c6c-a967-b89edebbc639" label="APP-1302" href="https://linear.app/minswon/issue/APP-1302/채팅-영어-벤치마크-영어-케이스-셋-번역-셋-에이전트-지시문" /> 채팅 영어 벤치마크 — 영어 케이스 셋 · 번역 셋 · 에이전트 지시문

## 안 하는 것

* 운영에서 요청 언어로 지시문을 고르는 일: <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />, server가 언어를 싣는 일: <issue id="2dab0236-ba60-4471-8684-7fa9730ea195" label="APP-1299" href="https://linear.app/minswon/issue/APP-1299/heymoa-ai-요청에-사용자-언어-싣기-채팅-헤더-회의-언어-고정-분석-본문" />
* 운영 영어 사용자 데이터로 하는 지속 개선: 도입 뒤 별도 이슈
* 두 언어의 품질이 같다는 판정

## 완료 기준

- [ ] `language: en` 실험 정의 하나로 생성 지시문과 판정 자원이 모두 영어로 바뀝니다
- [ ] 한국어 프롬프트 분할 전후로 키·본문·DB 버전 지문이 같습니다
- [ ] 세 축의 커버리지 보고서와 기준선 보고서가 발행돼 있고, 판정 빠짐 0, 한국어 섞임 0입니다
- [ ] `prompts/en/live.yml`·`summary.yml`·`chat.yml`이 확정돼 있습니다

---

* 선행: 없음
* 후속: <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />
* 설계: docs `projects/PRO-66-웹-국제화/spec/APP-1297/spec.md` (브랜치 `docs/app-1297/english-benchmark`)
* 참고: heymoa-ai `docs/archive/2026-10-21-english-benchmark-project-report.md`
```

### Linear 댓글 원문

#### 댓글 b68d7daf-2ef0-460b-8efa-cc0f52837884

```json
{
  "id": "b68d7daf-2ef0-460b-8efa-cc0f52837884",
  "attachments": [],
  "createdAt": "2026-10-26T12:23:49.296Z",
  "updatedAt": "2026-10-26T12:23:49.224Z",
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
spec을 구현 결과에 맞춰 고친 뒤 docs `docs/pro-66/specs`에 넣었습니다(`6b08995f`). 세 축의 채택 규칙과 결과, 채팅 첫 기준선이 무효였던 이유와 재측정, 만들지 않은 셋, 남은 한계를 반영했습니다. 측정 흐름 그림과 「벤치마크는 연결됨·운영은 아직」 그림을 더했습니다. 운영 연결은 APP-1299 → APP-1298이 이어서 합니다.
```

#### 댓글 4e671bce-29a6-48e1-9670-e9cd911c06b8

```json
{
  "id": "4e671bce-29a6-48e1-9670-e9cd911c06b8",
  "attachments": [],
  "createdAt": "2026-10-26T12:04:29.228Z",
  "updatedAt": "2026-10-26T12:04:29.051Z",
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
`pro-66/웹-국제화`에 squash했습니다(`f6d40a4f2`). 실시간·요약·채팅 세 축의 영어 지시문(`prompts/en/{live,summary,chat}.yml`)을 확정했고, 운영은 APP-1298·APP-1299 전까지 계속 한국어로 돕니다.

| 축 | 결론 | 아티팩트 |
|---|---|---|
| 실시간(APP-1300) | 한국어를 옮긴 지시문 그대로 | `docs/issues/APP-1300-live-english-benchmark/artifact.html` · https://claude.ai/artifact/Nktbix9waPKByitveFthiM |
| 요약(APP-1301) | 회의 정리 3~5문장 c2 채택 | `docs/issues/APP-1301-summary-english-benchmark/artifact.html` · https://claude.ai/artifact/53mxZuPs8SMKYzV3avt58g |
| 채팅(APP-1302) | 한국어를 옮긴 지시문 그대로, 회수율 영어 0.694 · 한국어 0.714 | `docs/issues/APP-1302-chat-english-benchmark/artifact.html` · https://claude.ai/artifact/QJeu4qpoDp4cmRLcUZ4wNm |

자식 셋은 squash 본문에 기록을 남기고 정리했습니다. 실험 기록은 S3 `experiments/en-*`에 있습니다.
```

#### 댓글 81f0ffba-fe30-4062-9b0e-75500c8404d0

```json
{
  "id": "81f0ffba-fe30-4062-9b0e-75500c8404d0",
  "attachments": [],
  "createdAt": "2026-10-22T09:56:54.887Z",
  "updatedAt": "2026-10-22T09:56:54.829Z",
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
부모 기반(plan 1~4단계)이 `feat/app-1297/english-benchmark`(`a4c0f2a88`)에 올라갔습니다. 하위 이슈를 이 브랜치에서 착수할 수 있습니다.

- 실험 정의 `language` 하나로 지시문 묶음(`prompts/<언어>/`), 모델 입력 문구(`phrases/<언어>.yml`), 판정 자원(`grading/resources/<언어>/`)을 고릅니다. 한국어 결과는 지시문 32개 키, 판정 지시 5종, 안건 확정 렌더가 모두 바뀌기 전과 바이트로 같습니다
- `student: codex`로 실험 대상 모델을 구독 경로로 부릅니다. 실시간 회의 1건을 끝까지 돌려 성공했습니다
- 검사 넷 통과(pytest 5304). Codex 교차 리뷰는 2회 돌았고, 1회차 P2 넷을 고친 뒤 2회차에서 0건이었습니다(`docs/issues/APP-1297-english-benchmark/review.md`)

남은 것:
- 하위 이슈 APP-1300·1302를 착수합니다. 1301은 1300의 데이터셋 업로드 뒤에 시작합니다. 하위 셋을 받은 뒤 `pro-66`으로 합칩니다
- 구독 학생은 `minimal`을 `low`로 바꿔 부릅니다. 운영 게이트웨이가 이 값을 무엇으로 옮기는지는 확인하지 못했습니다
- 짝 검사에서 이 변경과 관련된 `test_prompt_versions`는 통과했습니다. 나머지 실패는 이 변경이 없는 `pro-66`에서도 같아서 로컬 server 이미지가 낡은 탓으로 봅니다
```

#### 댓글 3cddac6c-b798-46a1-b030-4a04af65ebd8

```json
{
  "id": "3cddac6c-b798-46a1-b030-4a04af65ebd8",
  "attachments": [],
  "createdAt": "2026-10-22T08:18:19.431Z",
  "updatedAt": "2026-10-22T08:18:19.407Z",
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
설계 변경입니다. 사용자 지시로 실험기가 언어를 속성 하나로 읽도록 모듈로 묶었습니다.

- **언어 묶음:** 실험 정의의 `language` 하나로 `benchmarks/languages/`의 언어 묶음(`LanguagePack`)을 읽습니다. 실행기, preflight, `grade`는 언어 값을 직접 보지 않고 묶음만 받습니다.
- **묶음에 드는 것:** 모델이 읽는 글만 듭니다. 생성 지시문, 모델 입력 문구, 판정 자원(판정 지시 머리, 루브릭, 주장 판정 지시문, 출력 대응표)입니다. 로그·지표 이름·보고서 문구는 바꾸지 않습니다.
- **판정 자원 자리:** spec의 `grading/en/` 대신 `grading/resources/{ko,en}/`에 대칭으로 둡니다. 한국어 자원은 본문을 그대로 옮깁니다.
- **모델 입력 문구:** 입력 머리 같은 고정 문구는 `policies/phrases/<언어>.yml`로 빼고 `Policies.phrases`로 읽습니다. 첫 사용처는 안건 확정 렌더(`agendas/model_io.py`)입니다. 축마다 남은 문구는 하위 이슈가 같은 통로로 옮깁니다.
- **`prompt_fallbacks`:** 속성으로 바꾸지 않고 필드로 둡니다. `load_policies(language=)`가 고른 언어의 묶음을 채웁니다. 실험 덮어쓰기가 `dataclasses.replace`로 이 필드를 고치기 때문입니다.

1단계(지시문 분할, 32개 키 바이트 동일)는 커밋했습니다. 짝 검사는 포트 18080을 다른 부하 시험 스택이 쓰고 있어 아직 돌리지 못했습니다.
```

#### 댓글 8e6e6ca0-2de4-4da8-a08f-2030bbe87510

```json
{
  "id": "8e6e6ca0-2de4-4da8-a08f-2030bbe87510",
  "attachments": [],
  "createdAt": "2026-10-22T07:56:18.460Z",
  "updatedAt": "2026-10-22T07:56:18.416Z",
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
착수합니다. 브랜치는 `feat/app-1297/english-benchmark`(base: 새로 만든 프로젝트 브랜치 `pro-66/웹-국제화`)이고, plan은 `docs/issues/APP-1297-english-benchmark/plan.md`에 있습니다.

- 먼저 확인하는 것: 한국어 프롬프트를 `prompts/ko/*.yml`로 나눈 뒤에도 키, 본문 바이트, DB 버전 지문이 분할 전과 같은지 봅니다. spec이 적은 읽는 곳 여섯 곳 외에 `infra/policies/pair.yml`도 파일 이름을 직접 적고 있어 함께 고칩니다.
- 순서: ① 프롬프트 파일 분할 → ② 실험 정의 `language`와 영어 묶음 선택·preflight → ③ 판정 자원 언어 선택(`grading/en/`) → ④ `run`의 구독 학생 경로 → APP-1300·1302 착수(1301은 1300 데이터셋 업로드 뒤) → 하위 이슈 squash 수령 → 마지막 관문 → `pro-66/웹-국제화`.
```

#### 댓글 268a6cf1-0729-4565-afd3-c95d74fab914

```json
{
  "id": "268a6cf1-0729-4565-afd3-c95d74fab914",
  "attachments": [],
  "createdAt": "2026-10-21T17:23:06.027Z",
  "updatedAt": "2026-10-21T17:23:05.929Z",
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
**② 설계 확정**

spec을 docs 브랜치 `docs/app-1297/english-benchmark` @ `3d767fc`에 올렸습니다. 부모 `spec.md`와 하위 `APP-1300/`·`APP-1301/`·`APP-1302/`가 이슈 계층대로 들어 있습니다.

**정한 것**
- 하위 이슈는 작업 종류가 아니라 **축(실시간 · 최종 요약 · 채팅)으로 다시 나눴습니다.** 앞서 단 분할 댓글은 이 구조로 대체합니다. 1301은 1300의 정답 데이터셋을 입력으로 쓰므로 1300 뒤에 시작하고, 1302는 독립입니다.
- 프롬프트는 언어별·축별 파일 `prompts/{ko,en}/{live,summary,chat}.yml`로 나눕니다. 키 이름과 DB 버전 지문은 그대로 둡니다.
- 정답은 gpt-6-sol과 Sonnet 두 계열이 일치한 것만 쓰고, 정답 버전(`gold-v1` …)을 붙입니다. 새 버전은 천장이 낮을 때와 정답 검증에서 결함이 나왔을 때만 만듭니다.
- 한국어 케이스 680개 전체를 영어로 번역한 셋을 영어 원문 셋(AMI, QMSum)과 함께 씁니다. 채택은 양쪽에서 나빠지지 않을 때만 합니다.
- 지시문을 고치기 전에 모든 셋을 한 번씩 돌려 사용성과 커버리지를 확인합니다. 덮지 못한 기능 목록은 사람이 보고 정합니다.

**일부러 안 한 것**
- 운영 도입(APP-1298·APP-1299)과 운영 사용자 데이터로 하는 지속 개선(도입 뒤 별도 이슈)
- 실시간 관계·안건, 회의 뒤 관계·담당·기한 영역
- 두 언어의 품질이 같다는 판정

다음은 `/moa:plan APP-1297`로 부모 브랜치의 첫 변경(프롬프트 분할, `language`, `grading/en`, 구독 학생 경로) 계획을 씁니다.
```

#### 댓글 d4c823fe-bdbb-4f45-9136-aaf563237731

```json
{
  "id": "d4c823fe-bdbb-4f45-9136-aaf563237731",
  "attachments": [],
  "createdAt": "2026-10-21T15:35:02.780Z",
  "updatedAt": "2026-10-21T15:35:02.714Z",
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

````markdown
하위 이슈 셋으로 나눴습니다. 되돌리는 단위가 서로 다르기 때문입니다.

- **APP-1300 영어 yml과 언어별 코드 경계** (Todo): 운영 코드(`src/`)를 바꿉니다. APP-1298도 이 경로를 그대로 씁니다
- **APP-1301 영어 정답 명제 데이터셋** (Todo): `benchmarks/`와 S3만 바꿉니다. 운영 코드와 무관해 APP-1300과 동시에 진행할 수 있습니다
- **APP-1302 영어 판정과 축별 평가** (Backlog): 위 둘이 끝나야 돌릴 수 있어 둘에 막혀 있습니다

```mermaid
flowchart LR
    A[APP-1300 영어 yml·코드 경계] --> C[APP-1302 판정·축별 평가]
    B[APP-1301 정답 명제 데이터셋] --> C
```

자식 PR은 `dev`가 아니라 이 이슈의 브랜치로 올립니다. 그래서 이 이슈의 브랜치를 먼저 만들어야 합니다.
````

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1297",
  "uuid": "952eb5ab-9e1f-4d87-bd25-26b77cbd45b7",
  "title": "영어 벤치마크 — 언어별·축별 프롬프트 파일 · 세 축 벤치마크 · 전체 실행 검증",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1297/영어-벤치마크-언어별축별-프롬프트-파일-세-축-벤치마크-전체-실행-검증",
  "gitBranchName": "feature/app-1297-영어-벤치마크-언어별축별-프롬프트",
  "createdAt": "2026-10-21T15:11:31.248Z",
  "updatedAt": "2026-10-27T09:48:39.950Z",
  "archivedAt": null,
  "completedAt": "2026-10-26T12:04:30.268Z",
  "startedAt": "2026-10-22T07:55:46.836Z",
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
  "attachments": [
    {
      "id": "d7c80862-c93f-4410-b923-f9383399447d",
      "title": "[PRO-66] AI·server 언어 선택 명세·계약 반영 (APP-1297·1298·1299)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/307"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:11:31.248Z",
      "endedAt": "2026-10-22T07:55:46.855Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T07:55:46.855Z",
      "endedAt": "2026-10-26T12:04:30.289Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-26T12:04:30.289Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1299",
        "title": "AI 요청 언어 전달과 채팅·회의 언어 고정"
      }
    ],
    "duplicateOf": null
  }
}
```

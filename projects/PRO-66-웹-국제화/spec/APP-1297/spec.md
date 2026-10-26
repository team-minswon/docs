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

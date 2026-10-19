# pro-34 AI 구현의 dev 병합과 LLM 판단 평가 체계

> heymoa-ai `pro-34` 가 `dev` 에 병합되어 PRO-46 실험 체계와 한 트리에 선다. 그 위에서 벤치마크가 명제 기반 흐름을 돌며 정보 손실·환각·관계 타당성을 주장 단위로 세고, 실험 결과는 AWS 결과 버킷에 재현 자료와 함께 보관되며 `docs/reports/` 의 연구 보고서로 쌓인다.

- 이슈: [APP-595](https://linear.app/minswon/issue/APP-595)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai. AWS 결과 버킷은 heymoa-infra 선행 이슈가 만든다
- 계약 변경: 없음. 1단계 계약 대조에서 `contracts/specs/openapi3-ai.yml` 과 구현이 갈리는 자리가 나오면 어느 쪽이 맞는지 판정하고, 계약이 틀렸으면 그 파일을 고친다(heymoa-ai 소유 수기 기록)
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml` (heymoa-ai 가 구현할 내부 REST·callback, 계약 대조 테스트의 기준) · PRO-46 [APP-559](../../../PRO-46-제품-AI-코드-기반-실험-체계-통합/spec/APP-559/spec.md)(실험 정의·manifest·카세트·adapter) · [APP-560](../../../PRO-46-제품-AI-코드-기반-실험-체계-통합/spec/APP-560/spec.md)(데이터셋 카드·색인·정책 덮어쓰기) · [APP-561](../../../PRO-46-제품-AI-코드-기반-실험-체계-통합/spec/APP-561/spec.md)(등급 루브릭·지표·해석 구간·판정자 검증·보고서) — 이 spec 은 그 규약 위에 더하고, 바꾸는 자리는 「검토한 다른 안」에 적는다
- 읽은 문서: docs `origin/main @ 48fc2be`, `docs/pro-34/specs @ 6e7e7ff` (PRO-34 PRD 「영향과 위험」, APP-577 spec), `docs/pro-48/proposition-relation-ontology @ c55829f` (PRO-48 `docs/qa.md`·`docs/security.md`) · heymoa-ai `dev @ 128d0f49`, `pro-34/meeting-results-project-links @ caabd042` · heymoa-infra `main @ 0c6f7b0` (`README.md`, `terraform/`)

## 문제

### 두 브랜치가 갈렸다

heymoa-ai `pro-34/meeting-results-project-links` 는 `dev` 보다 9커밋 앞서 있고 병합되지 않았다. 그사이 `dev` 에 PRO-46(`128d0f49`)과 APP-544(`f4ab8e89`)가 들어갔다. `pro-34` 에 `origin/dev` 를 모의 병합하면 충돌이 7건 난다: `benchmarks/chat/case.py`, `scripts/register_datasets.py`, `src/heymoa/infrastructure/rendering/transcripts.py`, `tests/evaluation/README.md`, `tests/evaluation/chatbot/harness.py`(`dev` 에서 삭제, `pro-34` 에서 수정), `tests/evaluation/chatbot/rules.py`, `tests/evaluation/conftest.py`.

충돌이 없는 자리에서도 병합 결과가 깨진다. `dev` 의 `benchmarks/assembly.py`·`benchmarks/experiment/adapters.py`·`tests/unit/benchmarks/test_assembly.py` 가 `pro-34` 에서 지워진 `application/interfaces/analyzer.py`·`infrastructure/agent/analysis/analyzer.py` 를 import 한다. 채점의 분석 판정 단위, 실패 주입, 보고서 지표도 구형 분석 결과 모양(overview·action_items·decisions)에 묶여 있다.

두 쪽 작업이 한 파일에서 만난다. APP-544 는 검색 히트를 한 줄로 접는 `_one_line` 을 더했고 `pro-34` 는 같은 파일의 `hits()` 에 번호표 인자를 더했다. `dev` 가 더한 렌더 테스트는 옛 시그니처로 부른다. `pro-34` 는 `tests/evaluation/chatbot/harness.py` 에 승인 지식·그래프 의존(`ToolDeps` 의 knowledge·graph)과 워크스페이스 노트 수정(`_workspace_notes`)을 넣었는데, `dev` 는 그 파일을 지우고 `benchmarks/chat/run.py` 로 옮겼다.

`dev` 에서는 docs `origin/main` 계약에 PRO-34 스키마가 이미 있는데 구현이 없어 `tests/unit/presentation/test_contract.py` 의 두 검사(`test_계약의_모든_경로가_구현에_있다`·`test_계약의_모든_스키마가_대조된다`)가 실패한다. PRO-48 의 병렬 영역(읽기 위임 `A1`, 관계 확장 `G1`, 커뮤니티 `G2`)은 모두 이 병합을 선행 조건으로 둔다.

### 평가가 LLM 판단의 실패 종류를 가르지 못한다

PRO-34 PRD 「영향과 위험」은 틀린 담당자 비율과 관계·대체 오판율을 평가 셋으로 재도록 적었다. 지금 벤치마크로는 잴 수 없다.

- **실패 종류가 등급 하나에 접힌다.** 판정자는 판정 단위마다 1~5 등급과 고칠 곳 태그 하나를 낸다(`benchmarks/grading/rubric.py` `Judgment`). 헛것률은 "등급 1 이면서 태그가 근거" 인 비율로 세는 대리값이다(`benchmarks/report/metrics.py` `_quality`). 한 항목에 헛것이 둘이면 하나로 세지고, 산출에 없는 것(손실)은 판정 단위가 없어 세지 못한다.
- **PRO-34 흐름의 루브릭이 실행되지 않는다.** `benchmarks/grading/rubrics/` 의 `meeting-relation`·`meeting-evaluation`·`project-change` 가 `executed: false` 다. 제품 코드가 `pro-34` 에만 있어서다.
- **요약 손실을 잰 값이 없다.** PRO-34 의 SUMMARY 영역은 전사 전체가 아니라 명제에서 요약을 만든다. APP-577 의 smoke(`pro-34` `tests/evaluation/meeting_analysis/test_summary_smoke.py`)는 관계 없는 명제 비율과 본문을 판정 없이 로컬 캐시에 기록할 뿐이다. 비교 기준을 만드는 구형 분석기(`LangGraphAnalyzer`)는 이 병합으로 지워진다. 보고서는 자리가 다른 실행의 비교를 거절한다(`benchmarks/report/compare.py`).
- **실시간 자리가 스모크 수준이다.** 명제가 배치 사이에 쌓이지 않아 안 이음률·안 고침률·놓침률이 결측이다(`benchmarks/report/metrics.py` `_not_computed`).
- **판정자 검증이 끝나지 않는다.** 앵커 파일이 없어 `verify-judge` 가 미검증으로 끝나고, 주입 둘은 넣지 못했다(`benchmarks/grading/verification.py` `NOT_INJECTED`).

### 연구 기록과 재현 근거가 흩어져 있다

- 비교 보고서는 결과 폴더 안 `report-<기준선>.md` 로만 남고, 결과 폴더는 레포 밖에 두도록 안내된다(`docs/design/experiments.md`). `exp/*` 브랜치에 커밋되는 것은 `definition.yaml`·`manifest.json` 뿐이라 dev 에 누적되는 연구 자료 자리가 없다.
- 보고서는 같은 입력에서 같은 바이트를 내려고 시각을 싣지 않는다(`benchmarks/report/render.py`).
- 제품 모델 응답은 카세트로 재생되지만 카세트(`benchmarks/cassettes/`)와 기록·등급(`records.jsonl`·`grades.jsonl`)은 gitignore 라 이 기계에만 있다.
- 판정자 호출은 녹음하지 않는다(`benchmarks/grading/run.py` `judging` 이 `Mode.LIVE`). 다시 채점하면 등급이 달라진다.
- 데이터셋은 출처(`ExperimentRecord.dataset_origin`)만 기록하고 본문 지문이 없다. 다른 기계의 store 가 달라도 기록에서 구분되지 않는다. `meetings-sessions-161` 본문은 운영 DB 추출본이 있는 기계에서만 store 로 선다.
- 결과물을 둘 원격 보관소가 없다. AWS 는 heymoa-infra 의 terraform 이 관리하고(`terraform/bootstrap`·`terraform/environments/prod`), 버킷은 terraform 상태용 하나뿐이다. 개발자는 AWS SSO 로 로그인해 terraform 을 적용한다(heymoa-infra `README.md`).

### 프롬프트와 기본 검사

- 벤치마크는 레포 프롬프트로 돈다(`benchmarks/assembly.py`·`benchmarks/experiment/adapters.py` 가 `StaticPrompts(policy.prompt_fallbacks)`). 옮겨 올 `pro-34` 채팅 하네스는 tracing 이 켜져 있으면 Langfuse production 프롬프트를 고른다(`tests/evaluation/chatbot/harness.py`).
- 조건의 프롬프트는 `prompt_fallbacks.<이름>` 덮어쓰기에 전문을 인라인으로 적어야 바꿀 수 있다(`benchmarks/experiment/overrides.py` `_override_mapping`).
- 벤치마크 코드의 단위 테스트(`tests/unit/benchmarks/`)가 기본 `pytest` 에 들어 있어 제품 PR 의 검사 넷에 포함된다. `pyproject.toml` 의 `addopts` 는 `eval`·`pair` 만 뺀다. mypy 는 `benchmarks` 까지 본다.

### 데이터셋 사정 (이 기계 `datasets/store/` 기준)

| 데이터셋 | 본문 | 참조·라벨 |
|---|---|---|
| `meetings-sessions-161` | 있음. 한국어 실제 회의, 재배포 불가 | 없음 |
| `ami-meetings-171` | 있음. 영어, CC BY 4.0 | AMI 요약 세 절(`benchmarks/datasets/references.py`) |
| `meetings-retraction-cases-60` | 있음. 한국어, 재배포 불가 | `curated/labels.parquet` 는 Codex 가 만든 라벨(`run: ingest-codex`)이고 `ambiguous` 칸이 있다 |
| `temporal-contract-cases-240` | 있음. CC0 | 규칙 검증 시나리오 |
| `hf-meetingbank-sessions-100` | 있음. 영어, 라이선스 미확인 | 참조 요약 없음 |
| `aihub-sessions-8872` | 없음. `curated/` 에 구조만 있다 | — |
| 분석 픽스처 여섯 (`tests/evaluation/analysis/cases/`, `pro-34` 는 `tests/evaluation/meeting_analysis/transcripts/`) | 레포에 있음. 합성 | 데이터셋 카드가 없다 |

실험 정의의 표본 하한은 `benchmarks/experiment/definition.py` `MINIMUM_SAMPLES` 다. 픽스처 여섯만으로는 이 하한에 못 미친다.

## 설계

### 일이 나뉘는 자리

```mermaid
flowchart LR
    INFRA["heymoa-infra 선행 이슈<br/>결과 버킷 · SSO 역할 제한"]
    subgraph ISSUE["이슈 브랜치 · 제품 코드 규칙 · 과금 없음"]
        S1["1단계 병합<br/>충돌 · 계약 · 기존 벤치마크 복구"] --> D1["dev 착륙 1<br/>merge commit"]
        D1 --> S2["2단계 평가 코드<br/>주장 측정 · 새 자리 · 보관 · 발행"] --> D2["dev 착륙 2"]
    end
    subgraph EXP["exp/* 브랜치 · 연구 · 과금"]
        B0["병합 전 dev 커밋에서<br/>전체 전사 요약 기준 기록"]
        R1["실행 · 채점 · 판정자 검증 · 앵커"] --> P["발행<br/>docs/reports/시각-실험/"]
    end
    BUCKET["S3 결과 버킷<br/>결과 폴더 · 카세트 · 데이터셋 스냅숏"]
    INFRA -.->|"선행"| S2
    D2 -.->|"평가 코드"| R1
    B0 -.->|"기준 기록"| R1
    R1 -->|"끝날 때 자동"| BUCKET
    P -->|"보고서 폴더만 squash"| DEV["dev"]
```

| 자리 | 하는 일 | 판정 |
|---|---|---|
| heymoa-infra 선행 이슈 | 결과 버킷과 접근 정책을 terraform 으로 만든다 | 그 이슈의 기준. 버킷 이름·정책의 정본은 그 terraform 이다 |
| 이슈 브랜치 1단계 | 병합, 충돌, 계약 대조, 기존 벤치마크 복구, 레포 문서 | 검사 넷 · 짝 검사 · 계약 테스트. dev 로 merge commit 한 번 |
| 이슈 브랜치 2단계 | 평가 코드(아래 절 전부) | 검사 넷 · 짝 검사 · 벤치마크 단위 테스트 명시 실행. dev 로 한 번 더 |
| `exp/*` 브랜치 | 기준 기록, 과금 실행, 채점, 판정자 검증, 앵커, 보고서 발행 | **이슈 완료 기준이 아니다.** 보고서 폴더가 별도 squash 머지로 dev 에 들어간다 |

이슈 PR 의 짝 검사와 피어 리뷰에는 벤치마크 실행이 들어가지 않는다. 벤치마크 실행은 연구와 보고서를 위한 `exp/*` 브랜치의 일이다.

평가 대상은 AI 로직(회의 분석, 채팅, 실시간 분류, 검색, 판정자)뿐이다. 전사·화자 분리·음성 녹음 품질은 재지 않고, 전사는 데이터셋이 주는 입력 그대로 쓴다.

### 1단계 — 병합

- **방향.** `pro-34` 에 `origin/dev` 를 merge 하고, 충돌은 PRO-46 이 옛 eval 자리를 `benchmarks/` 로 옮긴 방향을 기준으로 푼다. `pro-34` → `dev` PR 을 merge commit 으로 내리고 `pro-34` 브랜치는 남긴다. server·web 의 PRO-34 남은 일이 그 브랜치에서 이어진다.
- **두 쪽을 모두 살린다.** `_one_line` 을 번호표 `hits()` 에 합치고 `dev` 의 렌더 테스트를 새 시그니처로 고친다. `pro-34` 하네스의 승인 지식·그래프 의존과 `_workspace_notes` 수정을 `benchmarks/chat/run.py` 로 옮기되, 프롬프트 원천은 레포 프롬프트만 쓴다.
- **분석 자리.** 지워진 분석기 import 를 걷어내고 `pro-34` 의 회의 분석 경로를 부르게 고친다. 옮길 대상이 없는 자리는 보고서에 "실행 안 함" 과 사유로 남긴다.
- **계약 대조.** `tests/unit/presentation/test_contract.py`·`tests/unit/application/live/test_contract.py` 가 docs `origin/main` 기준으로 통과하게 한다. 구현과 `openapi3-ai.yml` 이 갈리면 어느 쪽이 맞는지 판정하고, 계약이 틀렸으면 마감 단계의 계약 미러 동기화로 docs 에 반영한다.
- **레포 문서.** `docs/README.md` 색인, `docs/design/agent-graphs.md`, `docs/llmops/eval.md`, `docs/design/experiments.md` 에서 병합으로 낡은 설명을 고친다.

### 2단계 — 판정의 세 층

| 층 | 누가 판정 | 무엇을 | 과금 |
|---|---|---|---|
| 규칙 | 코드 | 답의 인용 번호가 모델 입력 근거 안에 있음, 도구 인자 스키마, 워크스페이스 밖 노트 노출, 관계 끝점 종류 규칙(`MeetingRelationKind` 의 허용 규칙), 변경 대상 revision 일치, 기한 형식, 담당·기한이 인용 발화에 나오는지 | 없음. `replay` 기록에서 계산 |
| 참조 | 코드 + 참조 | 기대 도구 대비 과잉·누락, AMI 참조 대비 회수율 | 참조 대응에 판정자가 필요하면 있음 |
| 판정자 | 등급 루브릭 + 주장 라벨 | 코드로 볼 수 없는 것만 | 있음 |

**등급은 그대로 둔다.** 1~5 등급과 사용자 행동 기준선(`benchmarks/grading/rubrics/scale.yaml`)은 "화면에 그대로 실을 수 있나" 를 답한다.

**정보 손실·환각·관계 타당성 셋에만 주장 단위 측정을 더한다.** 산출(또는 기준 요약)을 주장으로 쪼개고, 주장마다 라벨 넷 중 하나와 이유를 받는다.

| 라벨 | 뜻 |
|---|---|
| 인용이 뒷받침함 | 주장이 붙은 인용 발화로 뒷받침된다 |
| 전사 다른 곳이 뒷받침함 | 사실은 전사에 있으나 인용이 다른 줄을 가리킨다 |
| 근거 없음 | 전사 어디로도 뒷받침되지 않는다 |
| 전사와 모순 | 전사가 반대를 말한다. 번복 전 결정을 최종으로 적은 경우가 여기다 |

판정 프롬프트는 한국어이고 이 레포가 소유한다.

### 2단계 — 지표

값·구간은 적지 않는다. 구간은 `benchmarks/report/bands-initial.yaml` 에 초기값으로 두고, 첫 기준선 분포를 본 뒤 **결과를 보기 전에** 실험 정의의 사전등록에서 옮긴다(APP-561 규약).

| 무리 | 지표 | 분자 / 분모 | 유효 범위 |
|---|---|---|---|
| 정보 손실 | 요약 손실률 | 기준 요약 주장 중 후보 요약에 없는 것 / 기준 요약 주장 | 두 조건 모두 성공한 회의 |
| | 종류별 손실률 | 위를 결정·할 일·이슈로 나눔 | 종류가 있는 주장 |
| | 손실 원인 분해 | 잃은 주장의 근거 발화를 인용한 명제가 원장에 없으면 명제 회수 누락, 있으면 요약 단계 누락. 코드가 가른다 | 잃은 주장 |
| | 참조 회수율 | AMI 참조 항목 중 산출에 대응이 있는 것 / 참조 항목 | 참조가 있는 회의 |
| | 짝비교 선호·위치 일관성 | 위치를 바꿔 두 번 물은 선호와 두 답의 일치 | 두 조건 모두 성공한 회의 |
| 환각 | 헛것률 | 근거 없음 + 전사와 모순 / 주장 | 거절 답·빈 산출 제외 |
| | 인용 정확도 | 인용이 뒷받침함 / (인용이 뒷받침함 + 전사 다른 곳이 뒷받침함) | 인용이 있는 주장 |
| 관계 | 구조 규칙 위반 | 규칙 층 위반 관계 / 관계 | 관계가 있는 회의 |
| | 연결 정밀도 | 두 명제 사이에 관계가 있다고 판정된 것 / 관계 | 위와 같음 |
| | 종류 정확도·방향 정확도 | 종류·방향이 맞은 것 / 연결이 맞은 관계 | 연결이 맞은 관계만 |
| | 근거 뒷받침률 | 근거 발화가 관계를 뒷받침하는 것 / 관계 | 근거가 있는 관계 |
| | 과잉 연결률 | 잇지 말아야 할 관계 / 관계 | 관계가 있는 회의 |
| | UNCERTAIN 보정 | UNCERTAIN 관계와 나머지 관계의 연결 정밀도 차 | 두 무리 모두 표본 하한 이상 |
| | 연결 재현율 | 사람 라벨의 관계 중 산출에 있는 것 / 사람 라벨 관계 | PRO-48 `R1` 라벨이 생기기 전까지 결측 |

주장 기준 헛것률이 생겨도 등급 기반 대리값과 한 이름으로 섞지 않는다. 보고서는 두 값을 다른 행으로 싣는다.

### 2단계 — 벤치마크 자리

| 자리 | 입력 | 판정 | 묶음 |
|---|---|---|---|
| 요약 손실 | 기준: 병합 전 분석 자리 기록(전체 전사 요약). 후보: 실시간 lane 명제 누적 → RELATIONS → 클러스터 → SUMMARY (운영 경로 그대로) | 정보 손실 지표 전부, 요약 문장 헛것률 | 첫째 |
| 회의 관계 | `pro-34` 회의 분석 RELATIONS | `meeting-relation` 루브릭 + 관계 지표 | 첫째 |
| 번복 처리 | `meetings-retraction-cases-60`. Codex 라벨은 번복 위치 표시에만 쓰고 정답으로 쓰지 않는다 | "번복 전 문장으로 교체" 주입 반응, 전사와 모순 라벨 | 첫째 |
| 회의 평가 | `pro-34` EVALUATION | `meeting-evaluation` 루브릭 | 첫째 |
| 실시간 명제 누적 | 전사 세션을 배치로 잘라 목 서버가 적용 결과를 보관하며 이어 부름 | 안 이음률·안 고침률·놓침률 계산 가능 여부, 원장 위반률 | 첫째(요약 손실의 후보 입력) |
| 프로젝트 변경 | `pro-34` 프로젝트 분석 | `project-change` 루브릭, revision·기한 규칙 층 | 둘째 |
| 시점·기한 | `temporal-contract-cases-240` | 규칙 층 | 둘째 |
| AIHub·MeetingBank | 데이터셋 로더 | 정보 손실·환각 | 둘째. 라이선스로 거르지 않는다 |

요약 손실은 자리 둘을 잇는 비교라 `benchmarks/report/compare.py` 를 넓히지 않고 따로 둔다. 새 채점 코드는 병합 전 코드가 쓴 `records.jsonl` 을 읽을 수 있어야 한다.

주 표본은 `meetings-sessions-161`, 영어 참조 대조는 `ami-meetings-171`, 스모크는 합성 데이터다.

**실패 주입을 더한다.** 인용 번호 바꿔치기, 권한 밖 노트 주입, 관계 방향 뒤집기, 근거 발화 바꿔치기, 낡은 revision, 요약 참조를 다른 클러스터로 옮기기, 번복 전 문장으로 교체. 구형 분석 결과 모양에 묶인 `analysis-item` 루브릭과 그 주입은 새 분석 결과 모양으로 옮기거나 기준 기록 전용으로 둔다.

### 2단계 — 프롬프트

- 벤치마크는 레포 프롬프트로만 돈다. 띄우기 전 검사가 Langfuse 원천이 섞인 조립을 거절하고, manifest 에 프롬프트 원천을 적는다.
- 조건에 프롬프트 파일 경로를 적을 수 있게 한다. 파일은 실험 정의 옆에 두고, 조건마다 실제로 주입한 프롬프트의 해시를 지금처럼 `prompt_hashes` 에 남긴다. 기존 `prompt_fallbacks.<이름>` 인라인 덮어쓰기는 그대로 둔다.

### 2단계 — 사람 검토를 좁히는 순서

사람은 검토할 수 있지만, 모델끼리 먼저 거르고 좁은 큐만 사람에게 넘긴다. 앵커를 판정자 모델로 만들면 순환이라 판정자는 이 과정에 들어가지 않는다.

| 자리 | 자동 | 사람 큐로 가는 것 |
|---|---|---|
| 앵커 등급·주장 라벨 | Codex(OpenAI 계열)와 Claude(Anthropic 계열)가 첫 녹음 산출에서 따로 매기고 일치하면 확정. 자리마다 등급마다 둘, 라벨마다 둘 | 등급 차가 큼, 1·5 경계 불일치, 라벨 불일치 |
| 번복 위치 | Codex 라벨 그대로 | `ambiguous` 가 참인 건 |
| 판정자 검증 | 잡음 바닥·앵커 재현·주입 반응 | 주입을 못 잡은 루브릭 |
| 보고서 해석 | 주의 구간 지표의 원인을 모델이 초안으로 쓰고 "모델 초안" 으로 표시 | 불량 구간 지표, 채택 판단에 쓰는 보고서 |

사람 큐는 결과 폴더의 파일 하나다. Codex 는 제품 모델과 같은 OpenAI 계열이라, 앵커 확정에 Claude 와의 일치를 요구해 계열 편향을 막는다.

### 2단계 — 기본 검사에서 빼기

벤치마크 코드의 단위 테스트에 `benchmark` 마커를 붙이고 `addopts` 에서 뺀다. 벤치마크 코드를 고치는 PR 과 `exp/*` 브랜치는 `-m "benchmark and not eval"` 로 명시해 돌린다. `-m` 에 새 마커만 적으면 `addopts` 의 `not eval` 이 풀려 과금 eval 이 같이 돌기 때문에 `not eval` 을 함께 적는다. 제품 변경이 벤치마크의 import·타입을 깨는 것은 mypy 가 계속 잡는다.

### 2단계 — 결과 보관

- **보관소.** 사용자 지시로 terraform 대신 aws CLI 로 직접 만든 S3 결과 버킷이다(heymoa-infra 의 prod root module 은 적용된 적이 없고 원격 레포도 조회되지 않는다). 버킷 이름은 `.env` 의 환경변수가 정본이고 이 spec 에 옮겨 적지 않는다. 적용한 조건: 공개 접근 차단, 객체 소유권 강제, 객체 버전 관리, 서버 측 암호화, TLS 요청만 허용, 이 계정 AWS SSO 역할만 접근. 실제 회의 본문이 들어가므로 이 조건은 선택이 아니다. 만든 설정은 `docs/design/experiments.md` 에 점검 명령과 함께 적는다.
- **영구 보존.** 실험 데이터는 가능한 한 영구 보존한다. 이전 버전을 만료시키지 않고, 버킷 정책이 객체 버전 삭제·버킷 삭제·수명 주기 변경을 거부한다. 끊긴 multipart 조각 정리만 수명 주기로 둔다. 같은 키에 다시 쓰면 이전 내용은 이전 버전으로 남는다.
- **lane 별 적재.** 결과는 AI lane(실험의 `workflow`: 분석·채팅·실시간·회의 관계·회의 평가·프로젝트 분석·요약 손실 등)마다 쌓인다. 키 배치는 lane 별 실행 폴더(`lanes/<lane>/runs/<실행>/`)와 lane 별 시간순 색인(`lanes/<lane>/index/<시각>-<실행>.json`, manifest 요약 한 장)이고, 카세트(`cassettes/<키>`)와 데이터셋 스냅숏(`datasets/<데이터셋>/<지문>/`)은 lane 사이에서 내용 주소로 나눠 쓴다. 키 접두사는 설정 yml 이 갖는다. 연구 보고서도 `docs/reports/<lane>/<시각>-<실험>/` 로 lane 마다 쌓는다.
- **클라이언트와 인증.** 제품이 이미 쓰는 `boto3`(`pyproject.toml` 의존, `infrastructure/config/aws_secrets.py`)로 S3 에 접근하고, 세션은 사람이 `aws sso login` 한 로컬 SSO 프로필을 쓴다. 기계마다 다른 값(SSO 프로필 이름·버킷 이름·리전)은 `.env` 의 환경변수로 받고 `.env.example` 에 이름과 설명을 적는다. 자격 증명은 manifest·보고서·로그에 싣지 않는다.
- **로그인 세션 확인 절차.** ① `aws sts get-caller-identity --profile <프로필>` 로 세션을 확인한다 ② 만료면 `aws sso login --profile <프로필>` ③ 벤치마크의 보관 점검 하위 명령이 같은 프로필로 호출자 역할과 버킷 접근(`head-bucket`)을 확인해 출력한다. 띄우기 전 검사도 같은 확인을 부른다.
- **띄우기 전 검사.** 버킷 설정이 있으면 과금 실행·채점·판정자 검증·발행 전에 SSO 세션과 버킷 쓰기 권한을 확인한다. 실패하면 첫 모델 호출 전에 exit 2 로 멈추고 로그인 명령을 출력한다. 돈을 쓴 뒤 저장하지 못하는 경우를 막으려는 것이다. 버킷 설정이 없으면(선행 이슈 전) 막지 않고, 보고서 재현 절에 "원격 보관 안 함" 을 적는다.
- **올리는 것.** 실행·채점·판정자 검증·발행이 끝날 때마다 자동으로 올린다. 멈추거나 실패로 끝난 실행도 올린다 — 과금 기록과 실패 사유도 재현 자료다. 올리는 것: 결과 폴더 전체, 그 실행이 쓴 카세트(`cassette_hash` 를 이루는 키), 데이터셋 store 스냅숏(데이터셋 지문을 이름으로 하며 같은 지문이 이미 있으면 다시 올리지 않는다), 사람 큐 파일.
- **받는 것.** 하위 명령이 지문으로 결과 폴더·카세트·데이터셋 스냅숏을 받아 로컬 자리(`benchmarks/results/`·`benchmarks/cassettes/`·`datasets/store/`)에 둔다. 받은 뒤 `replay`·재채점·보고서 재생성을 기존 명령으로 한다.
- **업로드 실패.** 결과는 로컬에 남고 종료 코드와 출력으로 알린다. 올리기만 다시 하는 하위 명령으로 재시도한다.

### 2단계 — 재현 근거

재현 수준을 강제하지 않는다. 대신 보고서의 재현 절이 그 실험에서 무엇이 재현되고 무엇이 안 되는지와 근거를 적는다.

| 수준 | 뜻 | 근거 |
|---|---|---|
| 보고서 재생성 | 같은 결과 폴더에서 같은 보고서 | 결과 폴더 지문, 버킷 위치·객체 버전 |
| 재채점 | 다시 채점해도 같은 등급·라벨 | 판정자 호출 녹음 여부 |
| 산출 재생 | `replay` 로 제품 산출이 같음 | 코드 커밋, 프롬프트·정책 해시, 카세트 지문(`cassette_hash`), 데이터셋 지문 |
| 재측정 | 새로 과금해 다시 재도 결론이 같음 | 반복 회차가 있으면 분산. 없으면 "재측정 안 함" |

manifest 에 더하는 것: 케이스별 `content_sha` 와 데이터셋 지문, 프롬프트 원천, 판정자 녹음 여부, 응답에서 읽을 수 있으면 호출의 실제 모델·provider. 채점의 판정자 호출은 카세트에 녹음하고, 판정자 검증의 잡음 바닥은 녹음을 거치지 않고 따로 잰다. 데이터셋 지문이 달라도 실행을 막지 않고 보고서에 지문을 싣는다.

### 2단계 — 연구 보고서 발행

- **발행 명령.** `benchmarks` CLI 의 하위 명령이 결과 폴더 여럿(기준선·후보·판정자 검증)을 읽어 `docs/reports/<시각>-<실험>/` 폴더를 만든다. 폴더에는 `report.md`, 실험 정의, 조건별 프롬프트 파일이 들어간다. 시각은 manifest 의 `started_at`(UTC)에서 가져와, 같은 결과 폴더를 넣으면 같은 바이트가 나온다. 모델을 부르지 않는다.
- **절.** 머리(질문·판정선·시각·코드 커밋·프롬프트·정책 해시·판정자와 검증 상태), 실험군과 데이터셋(조건·모델 설정·카드·출처·표본 언어·표본 수·데이터셋 지문), 지표 정의, 관측(지표 표·주장 라벨 분포·실패 유형별 건수), 결과물(예시·결과 폴더 지문), 해석(모델 초안 표시 포함), 판정자 검증, 재현(명령·실비와 추정 비용·재현 수준·버킷 위치와 객체 버전), 한계(표본 언어·결측·실행 안 한 자리).
- **본문 예시.** 데이터셋 카드가 `redistributable: true` 인 본문만 싣고, 나머지는 판정 단위 id 와 `content_sha` 만 적는다. 발행 명령이 카드를 보고 막는다.
- **착륙.** `exp/*` 브랜치에서 발행하고 커밋한 뒤, 보고서 폴더만 별도 squash 머지로 dev 에 들어간다. 결과 폴더(`benchmarks/results/`)는 git 에 올리지 않는다. 결과 폴더 번호가 브랜치 사이에서 섞이지 않게 하고, 재배포 불가 산출을 git 이력에 남기지 않으려는 것이다.
- **문서.** `CLAUDE.md` 의 exp 커밋 규칙, `docs/design/experiments.md`, 하네스 `harness/current/rules/docs-layout.md`, `docs/README.md` 색인에 `docs/reports/`, 발행·squash 절차, SSO 로그인과 버킷 보관을 더한다.

### 2단계 — 브랜치 사이 비교와 기준선 재사용

실험 비교는 `dev` ↔ `exp/*` 또는 `exp/*` ↔ `exp/*` 처럼 커밋이 다른 결과 사이에서 한다. 기준선은 한 번 돌린 결과를 다시 쓰고 매번 다시 돌리지 않는다.

- **정의.** 비교 실험은 지금처럼 한 실행에서 조건 둘을 돌리거나, 조건 하나만 돌리고 기준선 결과를 지문으로 가리킨다. 기준선을 가리키는 비교도 판정 기준을 결과 보기 전에 적는다(`benchmarks/experiment/definition.py` `Experiment.require_what_the_kind_needs` 의 규칙을 이 형태까지 넓힌다).
- **기준선 받기.** 실행과 보고서 발행은 가리킨 기준선 결과를 로컬에서 찾고, 없으면 결과 버킷에서 지문으로 받는다. 기준선 조건을 다시 부르지 않는다.
- **맞춰 볼 것.** 보고서는 두 결과의 자리·데이터셋 지문·모드 부류(재생 대 게이트웨이)가 같아야 나란히 놓는다. 코드 커밋·프롬프트 해시·정책 해시·모델 설정의 차이는 표로 싣고, 정의가 선언한 `variable` 밖의 차이가 있으면 보고서 머리에 "선언 밖 차이" 로 표시한다. 두 결과가 같은 데이터셋 지문이 아니면 비교하지 않는다.
- **자리가 다른 결과.** 요약 손실처럼 자리 둘을 잇는 비교도 같은 방식으로 기준선 결과를 가리킨다.

### 2단계 — 설정과 상수

- **바꿀 수 있는 값은 yml 설정이 정본이다.** 결과 보관(버킷 설정 유무·SSO 프로필 이름), 판정자·주장 분해·앵커 주석 모델, 사람 큐 경계와 상한, 표본 하한, 반복 회차 수, 발행 경로 같은 값은 `benchmarks/` 의 설정 yml 에 두고 실행마다 다른 파일을 줄 수 있게 한다. 코드는 설정 모델(pydantic)로 읽고 검증한다. 이미 yml 로 있는 것(`benchmarks/report/bands-initial.yaml`, `benchmarks/grading/rubrics/`, `benchmarks/budget/pricing-snapshot-*.yaml`)은 그 자리를 그대로 쓴다.
- **코드 상수는 계약·관례라 우리가 안 바꾸는 값만 남긴다.** 지금 코드 상수로 박힌 조정 가능 값(예: `benchmarks/experiment/definition.py` `MINIMUM_SAMPLES`, `benchmarks/grading/client.py` `DEFAULT_JUDGE_MODEL`, `benchmarks/cli.py` 의 기본 경로들)은 설정으로 옮긴다. 옮기지 못하는 값은 왜 고정인지 한 줄을 코드 옆에 남긴다(heymoa-ai `harness/current/rules/writing-code.md` 「상수와 정책」).
- **이름은 레포 규칙을 따른다.** 파일·폴더는 역할 명사, port 는 역할 명사, 구현은 기술 접두사 + port 이름, 메서드는 동사 + 목적어(`writing-code.md` 「이름」). 새 모듈은 이 규칙으로 짓고, 병합과 2단계에서 건드리는 기존 벤치마크 코드도 같은 기준으로 맞춘다.
- **중복은 합친다.** 병합과 2단계에서 드러나는 같은 규칙의 두 벌(예: 옛 eval 하네스와 `benchmarks/` 의 같은 조립, 보고서와 발행이 따로 세는 지표)은 한 곳으로 모은다. 이슈를 따로 만들지 않고 이 이슈에서 고친다.

### exp 브랜치에서 할 실험

이슈 완료 기준이 아니다. 순서만 적는다.

1. 병합 전 dev 커밋에서 판 `exp/*` 브랜치로, `benchmarks/experiment/examples/analysis-ko-baseline.yaml`·`analysis-ami-baseline.yaml` 을 `record` 로 돌려 전체 전사 요약 기준 기록을 뜬다. `max_cases` 를 작게 둔 스모크로 회의당 실비를 먼저 보고 `max_usd` 를 정한다. 기준 기록 전에 이 기계의 프롬프트 원천이 레포 프롬프트인지 확인한다. 이 커밋에는 결과 보관 코드가 없으므로, 기준 기록 결과는 2단계가 들어간 뒤 올리기 명령으로 버킷에 올린다.
2. 2단계가 dev 에 들어가고 버킷이 생긴 뒤, dev 에서 첫째 묶음의 기준선을 한 번 실행·채점·판정자 검증하고 버킷에 올린다. 이후 `exp/*` 브랜치의 후보 실험은 조건 하나만 돌리고 그 기준선 결과를 지문으로 가리켜 보고서를 발행한다. 앵커 큐는 기준선 회차에서 처리한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 평가 보강을 PRO-48 새 이슈로 분리 | 사용자가 APP-595 한 이슈에서 설계하기로 정했다 |
| 한 PR 로 병합과 평가 코드를 함께 내림 | 평가 코드가 끝날 때까지 dev 병합이 늦어져 PRO-48 병렬 착수가 막힌다. 두 단계 착륙은 APP-565 에 선례가 있다 |
| 병합이 기준 기록을 기다림 | 병합 전 커밋은 git 에 남아 그 커밋에서 판 `exp/*` 브랜치로 언제든 뜰 수 있다 |
| 등급을 유지하고 고칠 곳 태그만 늘림 | 판정 단위 하나에 태그 하나라 헛것 여럿이 하나로 세지고, 산출에 없는 손실은 셀 수 없다 |
| 주장 단위 판정을 모든 지표로 넓힘 | APP-561 이 예/아니오 축을 기각한 이유(왜·얼마나 나쁜지가 안 남음)는 등급이 여전히 답한다. 주장 라벨은 세 지표의 분자를 세는 데만 쓰고 이유를 함께 받는다 |
| ragas Faithfulness 를 그대로 사용 | 영어 기본 프롬프트가 한국어 답을 가르지 못한 기록이 있다(`docs/llmops/eval.md`, APP-561). 판정 프롬프트는 이 레포가 한국어로 소유한다 |
| 요약 손실 주 표본을 픽스처 여섯으로 | 표본 하한(`MINIMUM_SAMPLES`)에 못 미친다 |
| MeetingBank 를 주 표본으로 | 참조 요약이 없어 AMI 보다 나을 것이 없다 |
| Codex 번복 라벨을 정답으로 | 모델이 만든 정답으로 모델을 재는 순환이다(PRO-48 이 골든 셋에서 겪은 문제) |
| 번복 라벨 전수를 사람이 확인 | 주입에는 위치만 필요하고, 사람 검토를 좁히기로 했다 |
| 판정자 등급을 앵커로 | 순환이라 판정자 검증이 뜻을 잃는다 |
| 앵커를 사람이 전부 매김 | 실험마다 사람 시간이 병목이 된다 |
| 보고서 해석을 사람만 씀 | 주의 구간마다 사람이 원인을 써야 한다. 모델 초안에 표시를 붙이고 불량·채택 판단만 사람이 본다 |
| 기존 비교 보고서(`render.py`)를 넓힘 | 자리가 다른 실행의 비교를 거절하므로 요약 손실을 담지 못한다 |
| 사람이 보고서 양식을 채움 | 숫자를 옮기다 틀리고 같은 입력에서 같은 보고서가 보장되지 않는다 |
| 보고서를 docs 레포에 둠 | 코드 커밋·manifest 와 다른 레포라 링크로만 이어진다 |
| 보고서를 `exp/*` 에만 둠 | dev 에서 연구 자료가 안 보인다 |
| 보고서 폴더에 보고서만 | `exp` 브랜치가 지워지면 재현 입력(정의·프롬프트)이 사라진다 |
| 결과 폴더까지 dev 에 올림 | 결과 폴더 번호(`benchmarks/experiment/recording.py` `next_sequence`)가 브랜치 사이에서 섞인다. 기록 본문에 재배포 불가 산출이 들어간다 |
| 실행 시각을 렌더 시점으로 | 같은 입력에서 다른 보고서가 나온다 |
| 보고서에 본문 예시를 전부 | 실제 회의 본문이 git 이력에 남아 되돌릴 수 없다 |
| 보고서를 집계만 | 연구 자료로 읽을 때 왜 그 등급인지 보이지 않는다 |
| 조건에 프롬프트 전문을 인라인으로만 | 긴 프롬프트가 정의를 덮어 차이를 읽기 어렵다 |
| 프롬프트를 브랜치 커밋끼리 비교 | 한 실행에서 조건 둘을 못 돌리고 기준선 브랜치를 따로 파야 한다 |
| Langfuse production 프롬프트로 실험 | 레포에 없는 프롬프트로 재면 브랜치 변경을 못 잰다. 사용자가 레포 프롬프트로만 돌리기로 정했다 |
| 벤치마크 단위 테스트를 기본 검사에 남김 | 제품 PR 이 벤치마크 테스트로 막힌다. 사용자가 기본 포함을 거절했다 |
| 재현 수준을 모두 강제 | 사용자가 커버리지를 다 만족할 필요는 없고 보고서에 담기면 된다고 정했다 |
| 데이터셋 지문이 다르면 실행을 막음 | 같은 이유로 강제하지 않고 보고서에 지문을 싣는다 |
| 판정자 녹음을 안 함(APP-561) | 재채점이 재현되지 않는다. 잡음 바닥은 판정자 검증이 녹음 없이 따로 재므로 APP-561 의 기각 이유가 풀린다 |
| 결과를 이 기계에만 보관 | 다른 기계와 사람이 재현할 수 없고, 기계를 잃으면 재현 자료가 사라진다 |
| 결과를 git(LFS 포함)에 보관 | 재배포 불가 산출과 실제 회의 본문이 git 이력에 남는다 |
| 버킷을 APP-595 에 묶어 heymoa-infra PR 까지 | 이슈 하나가 레포 둘에 걸치고, 권한 있는 사람이 terraform 을 적용할 때까지 2단계를 내릴 수 없다 |
| 버킷을 콘솔에서 손으로 만듦 | 설정이 코드로 관리되지 않아 암호화·접근 정책을 추적할 수 없다 |
| 사람이 올리기 명령을 따로 돌림 | 잊으면 결과가 이 기계에만 남는다 |
| 결과·카세트만 올리고 데이터셋은 기계마다 이관 | `meetings-sessions-161` 본문은 운영 DB 추출본이 있는 기계에서만 서서, 다른 기계가 한국어 실험을 재현할 수 없다 |
| 결과 버킷을 heymoa-infra prod root module 에 추가 | prod root module 은 적용된 적이 없어 plan 이 VPC·EC2·RDS 까지 새로 만들려 한다. 결과 버킷은 state key 를 나눈 독립 module 로 둔다 |
| 이전 버전을 일정 기간 뒤 만료 | 사용자가 실험 데이터를 가능한 한 영구 보존하기로 정했다 |
| 결과를 lane 구분 없이 실행 번호로만 쌓음 | lane 마다 이력을 따라가려면 전체를 훑어야 한다. 사용자가 AI lane 별로 쌓이고 기록되는 구조를 요구했다 |
| S3 접근을 aws CLI 호출로 | 제품이 이미 `boto3` 로 AWS 에 접근하고 SSO 프로필 세션이 `boto3` 에서 동작함을 확인했다. 셸 호출은 오류를 문자열로만 받는다. 사람이 세션을 확인하는 절차에는 aws CLI 를 쓴다 |
| 비교마다 기준선 조건을 다시 돌림 | 같은 기준선을 매번 다시 사고, 모델 비결정성 때문에 기준선이 회차마다 달라진다. 비교는 브랜치 사이에서 하고 기준선 결과를 지문으로 재사용한다 |
| 비교를 한 실행 안의 조건 둘로만 허용 | 코드 커밋이 다른 브랜치끼리는 한 실행에서 조건 둘을 못 돌린다 |
| 데이터셋 지문이 다른 결과끼리도 비교 | 표본이 달라 지표 차이를 처치 효과로 읽을 수 없다 |
| 조정 가능한 값을 코드 상수로 유지 | 값을 바꾸려면 코드를 고치고 커밋해야 하고, 그 커밋이 실험 조건과 섞인다. 레포 규칙이 조정 값은 정책으로 빼도록 정했다 |

## 범위 밖

- 결과 버킷과 접근 정책의 terraform. heymoa-infra 선행 이슈(미발행)에서 한다.
- PRO-48 검색 실험 `E1`·`E2`, 읽기 위임 실험 `E5`. 실물 인덱스와 `A1` 이 선 뒤 PRO-48 이슈에서 한다.
- 전사·화자 분리·음성 녹음 품질 평가. heymoa-ai 는 AI 로직만 잰다.
- 전체 전사 요약을 운영에 되살리는 것. 구형 분석기는 병합 전 커밋에서 기준 기록을 뜨는 데만 쓴다.
- heymoa-server·heymoa-web 변경. 계약 대조에서 server 구현이 필요한 자리가 나오면 별도 이슈로 낸다.
- 재측정(반복 회차)의 강제.
- `pro-34` 브랜치 삭제와 PRO-34 마감.
- docs 레포의 PRO-48 PRD·프로젝트 문서 병합.
- 병합으로 커진 폴더(`application/services` 등)의 재배치. 필요하면 따로 이슈를 낸다.

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| 병합 뒤 회귀 | 검사 넷·짝 검사(`heymoa-app:local` 이미지 없으면 실패)·계약 테스트 | dev 가 깨진다 | merge commit 을 되돌린다. `pro-34` 브랜치가 남아 있어 다시 병합할 수 있다 |
| 충돌 해결에서 한쪽 작업 유실 | APP-544 렌더 테스트, 채팅 하네스 의존 조립 테스트 | 검색 히트 렌더나 승인 지식 도구가 조용히 빠진다 | 테스트가 병합 결과에서 막는다 |
| 기준 기록을 못 뜸 | 기준 기록 `manifest.json` 의 `code_rev` 가 병합 전 커밋이 아님 | 요약 손실 비교를 못 한다 | 병합 전 커밋에서 다시 판 `exp/*` 로 뜬다. 되돌릴 수 없는 지점이 아니다 |
| 새 채점 코드가 옛 기록을 못 읽음 | 옛 기록 형식 픽스처로 도는 단위 테스트 | 기준 기록이 쓸모없어진다 | 읽기 변환을 더한다 |
| 과금 초과 | 실험 정의 `max_usd`·원장 상한, `stopped_by` | 실행이 멈춘다 | 잔액을 보고 이름을 바꾸거나 상한을 사전등록에서 옮긴다 |
| SSO 세션 만료·버킷 권한 없음 | 띄우기 전 검사 exit 2, 로그인 명령 출력 | 실행이 뜨지 않는다. 과금 전이라 비용은 없다 | `aws sso login` 뒤 다시 돌린다 |
| 실행 뒤 업로드 실패 | 종료 코드와 출력, 보고서 재현 절의 보관 위치 결측 | 결과가 이 기계에만 있다 | 올리기만 다시 하는 하위 명령으로 재시도한다 |
| 판정자·주장 분해·앵커 주석 모델이 틀림 | 앵커 재현, 주입 반응, 잡음 바닥. 못 넘으면 보고서에 "미검증" | 지표를 채택 판단에 못 쓴다 | 판정 프롬프트나 모델을 바꿔 다시 채점한다 |
| 모델 초안 해석이 틀림 | "모델 초안" 표시, 불량·채택 판단은 사람 큐 | 잘못된 원인이 연구 자료에 남는다 | 보고서를 다시 발행한다 |
| Langfuse 프롬프트로 실험이 돎 | 띄우기 전 검사 exit 2, manifest 프롬프트 원천 | 브랜치 프롬프트를 못 잰다 | 레포 프롬프트로 다시 돌린다 |
| 벤치마크 동작 회귀를 늦게 발견 | mypy 는 import·타입만 잡는다. 동작은 `exp/*` 실행 때 드러난다 | 실험 직전에 고칠 일이 생긴다 | 사용자가 기본 검사 제외를 택하며 이 비용을 받았다 |
| 계열 편향 | Codex·Claude 불일치율 | 앵커가 제품 계열 쪽으로 기운다 | 불일치 건이 사람 큐로 간다 |
| 버킷 정책 오설정으로 본문 노출 | 선행 이슈의 terraform plan 검토, 공개 접근 차단 설정 | 실제 회의 본문과 산출이 SSO 역할 밖으로 읽힌다 | 정책을 되돌리고 접근 로그를 확인한다. 읽힌 뒤에는 되돌릴 수 없다 |
| **재배포 불가 본문이 보고서로 dev 에 들어감** | 발행 명령의 카드 검사, squash PR 리뷰 | **git 이력에 남아 되돌릴 수 없다** | 원격 이력 정리, 해당 기계 store 삭제, export 승인자 보고(PRO-48 `docs/security.md`) |
| 실제 회의 본문의 외부 전송 | 모델 route·provider 설정 | `meetings-sessions-161` 본문과 산출이 게이트웨이·판정자·앵커 주석 모델로 나간다 | 전송 뒤에는 되돌릴 수 없다. 실행 전에 유료 route 와 data collection 설정을 확인한다 |

## 열린 질문

- [ ] 결과 버킷 적용. heymoa-infra 원격 레포가 지금 GitHub 계정으로 조회되지 않아 변경은 로컬 브랜치(`feat/benchmarks-results-bucket`)에만 있다. 로컬 dry-run plan 은 추가 7건·변경 0·삭제 0 이다. 적용하려면 `terraform/bootstrap` 으로 상태 버킷을 먼저 만들어야 하고, 둘 다 운영 계정 자원 생성이라 사람이 확인한 뒤 적용한다.
- [ ] 조직 SCP 가 S3 버킷 생성을 막는지. IAM 권한 시뮬레이션(`aws iam simulate-principal-policy`)은 필요한 S3 동작을 모두 허용으로 냈지만 SCP 는 실제 적용에서만 드러난다.
- [ ] SSO 프로필 이름. heymoa-infra `README.md` 는 `heymoa`, 이 기계 설정은 `heymoa-sso` 다. 벤치마크는 `.env` 의 환경변수로 받으므로 기계마다 맞춘다.
- [ ] 데이터셋 스냅숏 단위(데이터셋 전체 또는 실행이 쓴 케이스만). store 크기를 보고 plan 에서 정한다.
- [ ] 회의당 실비와 `max_usd`. 기준 기록 스모크 뒤 실험 정의에 적는다.
- [ ] 주장 분해·라벨에 쓸 판정자 모델. 기본 판정자(`benchmarks/grading/client.py` `DEFAULT_JUDGE_MODEL`)가 앵커 재현을 넘는지로 plan 에서 확인한다.
- [ ] 새 지표의 초기 해석 구간. 첫 기준선 분포를 보고 결과를 보기 전에 사전등록한다.
- [ ] 사람 큐의 상한과 "등급 차가 큼" 의 경계. 첫 앵커 회차의 불일치 분포로 정한다.
- [ ] 분석 픽스처 여섯은 데이터셋 카드가 없다. 기준 기록 스모크에 카드를 더해 넣을지, `synthetic-meetings-2` 로 대신할지.
- [ ] `meetings-retraction-cases-60` 라벨 140건 중 번복 위치를 가리키는 라벨이 몇 건인지. `labels.parquet` 의 `act`·`links_to` 분포로 확인한다.
- [ ] 게이트웨이 응답에서 호출의 실제 모델·provider 를 읽을 수 있는지. 녹음 카세트의 응답 헤더·본문으로 확인한다.
- [ ] AIHub 본문을 받아 올 시점. 사용자가 AI Hub 에서 받는다.
- [ ] Linear APP-595 본문 갱신. 지금 본문의 완료 기준에 과금 실행·보고서가 들어 있어 이 spec 과 어긋난다.

## 성공 기준

**1단계**

- [ ] `origin/dev` 에 `pro-34` 의 merge commit 이 있고 `origin/pro-34/meeting-results-project-links` 가 남아 있다.
- [ ] 병합 결과에서 검사 넷(`uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest`)이 통과한다.
- [ ] `uv run pytest -m "pair and not eval"` 가 `heymoa-app:local` 이미지로 통과한다.
- [ ] `tests/unit/presentation/test_contract.py`·`tests/unit/application/live/test_contract.py` 가 docs `origin/main` 계약 기준으로 통과한다.
- [ ] `benchmarks/` 어디에도 지워진 분석기 모듈 import 가 없다(mypy 통과로 확인).
- [ ] APP-544 한 줄 렌더와 `benchmarks/chat/run.py` 의 승인 지식·그래프 의존 조립이 병합 결과의 테스트로 확인된다.

**2단계**

- [ ] 기본 `uv run pytest` 가 `benchmark` 마커 테스트를 모으지 않고, `uv run pytest -m "benchmark and not eval"` 가 통과한다.
- [ ] 규칙 층 지표가 녹음된 기록에서 게이트웨이 transport 를 한 번도 부르지 않고 계산됨을 단위 테스트가 확인한다.
- [ ] `meeting-relation`·`meeting-evaluation`·`project-change` 루브릭이 `executed: true` 이고 요약 문장 루브릭이 있다. 자리마다 앵커 파일 경로와 실패 주입 목록이 정의돼 있다.
- [ ] 주장 라벨 넷을 받는 판정 출력과, 그것으로 세는 정보 손실·환각·관계 지표가 보고서 행으로 나온다. 셀 수 없는 지표는 사유와 함께 결측 행으로 나온다.
- [ ] Langfuse 원천이 섞인 조립은 띄우기 전 검사가 exit 2 로 막고, manifest 에 프롬프트 원천이 남는다.
- [ ] 두 조건에 다른 프롬프트 파일을 주면 manifest 의 조건별 프롬프트 해시가 다르다.
- [ ] manifest 에 케이스별 `content_sha`·데이터셋 지문·판정자 녹음 여부가 남는다.
- [ ] 버킷 설정이 있는데 SSO 세션이 없거나 버킷에 쓸 수 없으면, 과금 실행·채점·판정자 검증·발행이 첫 모델 호출 전에 exit 2 로 멈추고 로그인 명령을 출력한다(S3 대역으로 단위 테스트).
- [ ] 실행·채점·판정자 검증·발행이 끝나면(멈춤·실패 포함) 결과 폴더·쓴 카세트·데이터셋 스냅숏이 지문 이름으로 올라가고, 빈 자리에 받기로 내려받은 결과 폴더에서 같은 바이트의 보고서가 나온다(S3 대역으로 왕복 단위 테스트).
- [ ] 버킷 설정이 없으면 실행을 막지 않고 보고서 재현 절에 "원격 보관 안 함" 이 적힌다.
- [ ] 자격 증명이 manifest·보고서·로그 출력에 나타나지 않음을 단위 테스트가 확인한다.
- [ ] 발행 명령이 같은 결과 폴더에서 같은 바이트의 `docs/reports/<시각>-<실험>/report.md` 를 내고, 재배포 불가 카드의 본문을 싣지 않음을 단위 테스트가 확인한다.
- [ ] 요약 손실 비교가 자리 둘의 결과 폴더를 받아 손실률·원인 분해 절을 만든다(합성 결과 폴더로 단위 테스트).
- [ ] 사람 큐 파일에 불일치·경계 등급·`ambiguous` 건만 들어감을 단위 테스트가 확인한다.
- [ ] 조건 하나만 돌리고 기준선 결과를 지문으로 가리킨 비교 실험이 기준선 조건을 부르지 않고 보고서를 내며, 코드 커밋·프롬프트·정책 해시 차이와 선언 밖 차이가 보고서에 실린다. 데이터셋 지문이 다른 두 결과는 비교를 거절한다(단위 테스트).
- [ ] 결과 보관·판정자·주석 모델·사람 큐·표본 하한 설정을 yml 파일로 바꿔 주면 실행이 그 값을 쓰고, 설정 파일의 모르는 키는 띄우기 전에 거절된다(단위 테스트).
- [ ] `benchmarks/` 에 조정 가능한 값이 이름 붙은 모듈 상수로 남아 있지 않다. 남은 상수는 계약·관례 값이고 고정 이유가 옆에 적혀 있다.
- [ ] `CLAUDE.md`·`docs/design/experiments.md`·`harness/current/rules/docs-layout.md`·`docs/README.md` 에 `docs/reports/`, 발행·squash 절차, SSO 로그인과 버킷 보관이 적혀 있다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-595/pro-34-ai-구현의-dev-반영-pro-46-충돌-해결-ai-계약-대조-정리-흐름-기반-벤치마크루브릭-전체-전사-대비)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

heymoa-ai `pro-34/meeting-results-project-links`는 `dev`보다 9커밋 앞서 있고 아직 병합되지 않았습니다. 그사이 PRO-46이 `dev`에 들어가(#159) 두 브랜치가 갈렸습니다. 2026-09-14에 `pro-34`에 `origin/dev`를 모의 병합하면 충돌이 7건 나고, `dev`의 벤치마크가 `pro-34`에서 지워진 `application/interfaces/analyzer.py`·`infrastructure/agent/analysis/analyzer.py`를 import해서 병합 결과에서 깨집니다. `dev`에서는 docs `origin/main` 계약에 PRO-34 스키마가 이미 있는데 구현이 없어 `tests/unit/presentation/test_contract.py`의 두 검사(`test_계약의_모든_경로가_구현에_있다`·`test_계약의_모든_스키마가_대조된다`)가 실패합니다.

이 작업이 끝나면 `dev`에 PRO-34 AI 구현이 들어가 계약 대조가 맞고, 벤치마크가 `pro-34`의 새 agent flow를 돌 수 있습니다. PRO-48의 병렬 영역(읽기 위임 `A1`, 진입점 → 관계 확장 `G1`, 커뮤니티 `G2`)은 모두 이 병합을 선행 조건으로 두고 있어, 이 이슈 뒤에 `dev`에서 동시에 시작할 수 있습니다. server·web의 PRO-34 남은 일은 계속되므로 `pro-34` 브랜치는 병합 뒤에도 남깁니다.

PRO-34의 SUMMARY 영역은 전사 전체가 아니라 명제에서 요약을 만듭니다. 그런데 전체 전사로 만든 요약과 비교해 무엇을 얼마나 잃는지 잰 수치가 없습니다. <issue id="d5438acd-2503-4c4b-ac02-e6c2f05a97e7" href="https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역">APP-577</issue>의 요약 smoke(`tests/evaluation/meeting_analysis/test_summary_smoke.py`)는 관계 없는 묶음 비율과 본문을 판정 없이 로컬 캐시에 기록할 뿐입니다. 비교 기준을 만드는 구형 분석기(`LangGraphAnalyzer`)가 이 병합으로 지워지므로, 기준 기록은 병합 전 `dev`에서 떠 두어야 합니다. 과금 벤치마크도 운영 흐름과 달라, 실시간 자리는 명제가 배치 사이에 쌓이지 않는 스모크 수준이고 회의 관계·평가·프로젝트 변경 루브릭은 실행하지 않은 채 남아 있습니다.

우선순위를 High로 둔 이유는 `dev`의 계약 테스트가 실패 중이고 PRO-48 병렬 작업 전체가 이 작업에 막혀 있기 때문입니다.

## 하는 것

- [ ] `pro-34`에 `origin/dev`를 merge하고 충돌 7건을 해결합니다: `benchmarks/chat/case.py`, `scripts/register_datasets.py`, `src/heymoa/infrastructure/rendering/transcripts.py`, `tests/evaluation/README.md`, `tests/evaluation/chatbot/harness.py`(`dev`에서 삭제, `pro-34`에서 수정), `tests/evaluation/chatbot/rules.py`, `tests/evaluation/conftest.py`. PRO-46이 옛 eval 자리를 `benchmarks/`로 옮긴 방향을 기준으로 풉니다.
- [ ] 병합 결과에서 벤치마크 분석 workflow(`benchmarks/assembly.py`, `benchmarks/experiment/adapters.py`)의 지워진 `TranscriptAnalyzer`·`LangGraphAnalyzer` import를 걷어내고, `pro-34`에 있는 분석 경로(회의 분석·프로젝트 분석)를 부르게 고칩니다. 옮길 대상이 없는 자리는 보고서에 "실행 안 함"과 사유로 남깁니다.
- [ ] 채팅 벤치마크(`benchmarks/chat/`)가 `pro-34` 채팅 흐름을 그대로 돌게 합니다. `corrective` 리트리버와 승인 지식 목록·상세·요약·관계 여러 단계 읽기 도구가 대상이고, 대역(`benchmarks/chat/doubles.py`)에 승인 지식 조회 응답을 더합니다. 지금은 `ToolDeps`에 승인 지식·그래프 의존이 없으면 그 도구가 조립 단계에서 실패합니다.
- [ ] AI 계약 대조를 정리합니다. `tests/unit/presentation/test_contract.py`와 `tests/unit/application/live/test_contract.py`가 병합 결과에서 통과하게 합니다. 구현과 docs `origin/main`의 `contracts/specs/openapi3-ai.yml`이 갈리는 자리는 어느 쪽이 맞는지 판정합니다. `openapi3-ai.yml`은 heymoa-ai가 소유한 수기 계약이므로 계약 쪽을 고쳐야 하면 마감 단계의 계약 미러 동기화로 docs에 반영합니다.
- [ ] heymoa-ai 레포 `docs/`에서 병합으로 낡은 설명을 고칩니다. 대상은 `docs/README.md` 색인, `docs/design/agent-graphs.md`의 채팅·분석 그래프, `docs/llmops/eval.md`의 옛 eval 자리 설명입니다.
- [ ] **병합 전에 전체 전사 요약 기준 기록을 떠 둡니다.** 병합 전 `dev`에서 분석 자리를 `record` 모드로 돌려 기준 기록(`records.jsonl`·`manifest.json`)과 카세트를 레포 밖 결과 폴더에 남깁니다. 대상은 `tests/evaluation/meeting_analysis/transcripts/`의 여섯 회의(구형 분석 케이스와 같은 전사)와 참조가 있는 AMI 표본입니다.
- [ ] **충돌을 풀 때 두 쪽 작업을 모두 살립니다.** <issue id="300c2118-e1db-44cc-88d3-db550f43a44b" href="https://linear.app/minswon/issue/APP-544/%EC%A0%84%EC%82%AC-%EA%B2%80%EC%83%89-%EA%B2%B0%EA%B3%BC%EC%97%90%EC%84%9C-%ED%9A%8C%EC%9D%98-%EB%91%98%EC%9D%98-%EB%B0%9C%ED%99%94%EA%B0%80-%ED%95%9C-%EB%8D%A9%EC%96%B4%EB%A6%AC%EB%A1%9C-%EB%B6%99%EC%96%B4-%EB%82%98%EC%98%B5%EB%8B%88%EB%8B%A4">APP-544</issue>의 `_one_line`(검색 히트 한 줄 접기)을 `pro-34`의 번호표 `hits()`에 합치고, `dev`가 더한 렌더 테스트를 새 시그니처로 고칩니다. `pro-34`가 `tests/evaluation/chatbot/harness.py`에 넣은 `ToolDeps(knowledge, graph)`와 `_workspace_notes` 수정을 `benchmarks/chat/run.py`로 옮깁니다.
- [ ] **요약 손실 측정 자리를 만듭니다.** 같은 회의를 두 조건으로 요약해 비교합니다. 기준은 전체 전사 요약(위 기준 기록), 후보는 명제 기반 SUMMARY(실시간 lane 명제 누적 → RELATIONS → 클러스터 → SUMMARY, 운영 경로 그대로)입니다. 지표는 다섯입니다. ① 기준 요약의 사실 단위 중 명제 요약에 없는 비율(손실률)과 종류별(결정·할 일·이슈) 손실률, ② 잃은 사실의 원인 분해 — 그 사실의 근거 발화를 인용한 명제가 원장에 없으면 `명제 회수 누락`, 명제는 있는데 요약에 없으면 `요약 단계 누락`으로 코드가 가릅니다, ③ 명제 요약에만 있고 근거 발화로 뒷받침되지 않는 문장 수, ④ AMI 참조(`abstract`·`actions`·`decisions`) 대비 두 조건의 회수율, ⑤ 위치를 바꿔 두 번 묻는 짝비교 선호와 위치 일관성. 보고서가 자리가 다른 실행 비교를 거절하므로(`benchmarks/report/compare.py`) 이 비교는 따로 둡니다.
- [ ] **과금 벤치마크를 운영 흐름대로 돌립니다.** 실시간 자리가 배치 사이에 명제를 쌓도록(목 서버가 적용 결과를 보관) 고치고, 그 원장을 회의 분석 입력으로 이어 씁니다.
- [ ] **판정을 세 층으로 나눕니다.** 규칙 층은 코드로 판정하고 `replay`에서도 과금 없이 돕니다: 답의 인용 번호가 모델 입력 근거 안에 있음, 도구 인자 스키마 유효, 워크스페이스 밖 노트 노출 0, 관계 끝점 종류 규칙 위반 0, 변경 대상 revision 일치, 기한 형식. 참조 층은 기대 도구 대비 과잉·누락, 참조 명제·AMI 참조 대비 회수율입니다. 판정자 층은 코드로 볼 수 없는 것만 등급 루브릭으로 봅니다. 등급은 사용자가 해야 하는 일로 적고(`scale.yaml`), 지표마다 유효 범위와 결측 조건을 적습니다.
- [ ] **실행하지 않던 루브릭을 실행 자리로 올리고 판정자 검증을 채웁니다.** 대상은 `meeting-relation`·`meeting-evaluation`·`project-change`이고 요약 문장 루브릭을 새로 둡니다. 자리마다 실패 주입을 더합니다(인용 번호 바꿔치기, 권한 밖 노트 주입, 관계 방향 뒤집기, 근거 발화 바꿔치기, 낡은 revision, 요약 참조를 다른 묶음으로 옮기기). 자리마다 앵커 파일을 만들어 판정자 검증이 미검증으로 끝나지 않게 합니다. 구형 분석 결과 모양에 묶인 `analysis-item` 루브릭과 주입(`swap_evidence`·`swap_owners`)은 새 분석 결과 모양으로 옮기거나 기준 기록 전용으로 둡니다.
- [ ] `pro-34` → `dev` PR을 merge commit으로 병합합니다. `pro-34` 브랜치는 지우지 않습니다.

## 안 하는 것

* `pro-34` 브랜치 삭제와 PRO-34 프로젝트 마감. server·web의 남은 일이 이 브랜치에서 이어집니다.
* PRO-48의 읽기 위임, 명제 원장 읽기, 관계 확장 공용화, 커뮤니티, 검색 실험. 이 이슈가 끝난 뒤 PRO-48 이슈로 진행합니다.
* 새 agent flow의 품질 비교와 채택 판정(PRO-48 실험 `E5`). 이 이슈는 벤치마크가 흐름을 돌고 기준선을 잴 수 있게 하는 데까지입니다.
* heymoa-server·heymoa-web 변경. 계약 대조에서 server 구현이 필요한 자리가 나오면 별도 이슈로 냅니다.
* docs 레포의 PRO-48 PRD·프로젝트 문서 병합.
* 전체 전사 요약을 운영에 되살리는 것. 구형 분석기는 병합 전 기준 기록을 뜨는 데만 쓰고, 코드는 병합으로 지워지는 그대로 둡니다.

## 완료 기준

- [ ] `origin/dev`에 `pro-34`의 merge commit이 있고, `origin/pro-34/meeting-results-project-links`가 남아 있습니다.
- [ ] 병합 결과에서 검사 넷이 통과합니다: `uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest`
- [ ] `tests/unit/presentation/test_contract.py`와 `tests/unit/application/live/test_contract.py`가 docs `origin/main` 계약을 기준으로 통과합니다. 계약 미러를 고쳐야 했다면 그 수정이 docs에 반영된 상태에서 통과합니다.
- [ ] `uv run pytest -m "pair and not eval"`가 `heymoa-app:local` 이미지로 통과합니다. 이미지가 없어 돌지 않은 실행은 통과로 세지 않습니다.
- [ ] `uv run python -m benchmarks run`으로 분석·채팅·실시간 자리 정의를 `max_cases` 1로 돌리면 띄우기 전 검사를 통과하고 종료 코드 0으로 끝납니다. 과금 모드는 사람의 승인과 `max_usd` 안에서만 돌립니다.
- [ ] 채팅 벤치마크 기록(`records.jsonl`)에 승인 지식 목록·상세·관계 읽기 도구 호출이 나타나는 케이스가 하나 이상 있습니다.
- [ ] 병합 전 `dev`에서 뜬 전체 전사 요약 기준 기록이 레포 밖 결과 폴더에 있고, 그 `manifest.json`의 코드 커밋이 병합 전 `dev`를 가리킵니다.
- [ ] 요약 손실 보고서에 회의별·종류별 손실률, 원인 분해(명제 회수 누락·요약 단계 누락), 근거 없는 문장 수, AMI 참조 회수율, 짝비교 선호와 위치 일관성이 나옵니다. 표본 하한 아래는 구간을 적용하지 않고 결측으로 남깁니다.
- [ ] 규칙 층 지표가 `replay` 모드에서 과금 없이 계산됩니다.
- [ ] 자리마다 앵커 파일이 있고 `uv run python -m benchmarks verify-judge`가 미검증이 아닌 결과를 냅니다. 새 실패 주입마다 판정자 반응이 잡음 바닥과 함께 보고서에 실립니다.
- [ ] <issue id="300c2118-e1db-44cc-88d3-db550f43a44b" href="https://linear.app/minswon/issue/APP-544/전사-검색-결과에서-회의-둘의-발화가-한-덩어리로-붙어-나옵니다">APP-544</issue>의 한 줄 렌더와 `pro-34` 하네스의 승인 지식·그래프 의존이 병합 결과에 남아 있음을 테스트가 확인합니다.

## 위험과 열린 질문

* **과금 상한.** 여섯 회의 × 두 조건에 사실 분해·짝비교 판정이 더해집니다. 첫 회차 비용은 미확인이며 정의의 `max_usd` 안에서만 돌리고, 한 번 녹음한 카세트로 이후 회차를 `replay`합니다.
* **표본 대표성.** 실제 한국어 회의는 비식별 export 승인 전까지 쓸 수 없어 합성 여섯 회의와 AMI(영어)로만 잽니다. 이 손실률은 실제 회의 분포를 대표한다고 주장하지 않습니다.
* **사실 분해도 판정자입니다.** 기준 요약을 사실 단위로 나누는 일과 덮음 판정은 모델이 하므로, 같은 앵커·주입 검증을 거칩니다.
* **PR 크기.** 병합과 벤치마크 재설계가 한 PR에 들어갑니다. 커밋을 병합·충돌 해결 / 계약 대조 / 벤치마크 흐름 / 루브릭·검증 / 손실 측정 순으로 나눠 리뷰할 수 있게 합니다.

---

* 선행: 없음
* 후속: PRO-48 병렬 영역 `A1`·`G1`·`G2` 이슈 (미발행)
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md`
* 관련: <issue id="56b3d8b6-3615-4236-a224-d48c618f6f0e" href="https://linear.app/minswon/issue/APP-561/평가-지표루브릭과-자리별-벤치마크">APP-561</issue>(평가 지표·루브릭과 자리별 벤치마크), docs `docs/pro-48/proposition-relation-ontology` 브랜치의 `projects/PRO-48-명제-관계-온톨로지-재정립/docs/architecture.md`(병렬 영역 표)
```

### Linear 댓글 원문

#### 댓글 cb81e3df-92e1-4256-93fa-f10e844a3a96

```json
{
  "id": "cb81e3df-92e1-4256-93fa-f10e844a3a96",
  "attachments": [],
  "createdAt": "2026-09-14T18:33:43.343Z",
  "updatedAt": "2026-09-14T18:33:43.295Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
반영: heymoa-ai `pro-34/meeting-results-project-links`의 squash 커밋 `74cdbc17`, docs `docs/pro-34/specs`의 커밋 `daf62c5`

**된 것**
- PRO-46 충돌 해결과 PRO-34 AI 흐름, 벤치마크·루브릭·요약 손실 측정 기반을 PRO 브랜치에 반영했습니다.
- 정적 검사와 회귀 테스트를 통과했고, 계약 대조 4건은 APP-595 문서 ref 기준으로 모두 통과했습니다.
- 과금 호출과 실제 버킷 업로드는 실행하지 않았습니다.

**안 된 것**
- 과금 벤치마크 실측은 명시적인 비용 상한 없이 실행하지 않았습니다.
- 각 pane 재설계·고도화 항목은 사용자 결정에 따라 후속 범위로 남겼습니다.

**설계와 달라진 것**
- 사용자의 마감 지시에 따라 추가 증분 리뷰는 생략하고 회귀 테스트 결과로 마감했습니다.
```

#### 댓글 f3b3bddb-5c53-432f-bb78-997c8d4aeeed

```json
{
  "id": "f3b3bddb-5c53-432f-bb78-997c8d4aeeed",
  "attachments": [],
  "createdAt": "2026-09-14T11:40:19.638Z",
  "updatedAt": "2026-09-14T11:40:19.607Z",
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
**③ 설계 변경·진행** (브랜치 `feat/app-595/merge-pro-34-and-evaluation`)

- **1단계 병합 완료(로컬 브랜치, dev PR 전):** `0535a449` 병합(충돌 7건 해소, 구형 3섹션 분석기 벤치마크 자리 걷어냄 — 병합 전 기록 채점은 유지), `9c53e15c`·`0dc165d3` 채팅 벤치마크 승인 지식·그래프 조회 Mock, `fc9921dc` 낡은 문서 정리. ruff·format·mypy·import 계약 통과, 단위 테스트 2924 통과.
- **계약 대조:** 구현은 docs `origin/docs/pro-34/specs` 계약과 맞습니다(계약 테스트 42 통과). `origin/main` 기준으로는 PRO-34 AI 계약 미러가 아직 main 에 없어 4건이 실패합니다. **dev PR 전에 `contracts/specs/openapi3-ai.yml` 미러가 docs main 에 들어가야 합니다**(병합 규칙 "미러가 먼저").
- **발견한 결함:** 벤치마크 채팅 턴의 워크스페이스 id 가 canonical TSID 가 아니어서 승인 지식 조회가 매번 `INVALID_REQUEST` 로 끝났습니다. 조회 주체·워크스페이스 상수로 고쳤습니다.
- **도구 조회는 Mock 입니다(사용자 지시).** 승인 지식 대역이 경로와 조회 조건(frontier 항목·방향)을 맞춰 응답하거나 서버 실패 봉투(권한 없음·충돌·없음)를 돌려줘, 여러 홉 탐색을 홉마다 잽니다. 샘플 응답이 서버 스키마를 지키는지 테스트가 막습니다.
- **벤치마크 데이터셋을 실패 케이스별로 만듭니다(사용자 지시).** Codex 에 여섯 묶음을 병렬 의뢰했습니다: 승인 지식 홉별 탐색, 전역 조회(목록·상세·요약·권한·충돌), 도구 연쇄, 범위·거절·다중 턴, 회의 뒤 분석 명제, 실시간 세션. 기존 테스트 데이터셋의 형식·세계관을 이어받고 프롬프트는 읽지 않게 했습니다.
- **판정 프롬프트 원칙**을 외부 자료로 정리하고 Codex 1회차 리뷰(P1 4 · P2 12 · P3 2)를 반영해 개정했습니다: 라벨 판정에 인용 발화뿐 아니라 뒤 전사까지, 원천 회의별 고정 분할(tune·judge·reserve), 번복 표본은 재구성·튜닝에 쓴 개발 표본, 검증 종류별 통과 조건, 평가 버전 고정. 2회차 리뷰 진행 중입니다.
```

#### 댓글 c663047a-2ad9-41e1-a985-80649d517ae8

```json
{
  "id": "c663047a-2ad9-41e1-a985-80649d517ae8",
  "attachments": [],
  "createdAt": "2026-09-14T11:01:23.306Z",
  "updatedAt": "2026-09-14T11:01:23.254Z",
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
**① 착수**

브랜치 `feat/app-595/merge-pro-34-and-evaluation` ← `pro-34/meeting-results-project-links`, plan `docs/issues/APP-595-merge-pro-34-and-evaluation/plan.md`.

1. 1단계: `origin/dev` 병합과 충돌 7건 → 채팅 의존 이식·계약 대조 → 레포 문서 → 관문(검사 넷·짝 검사) 뒤 dev 로 merge commit PR.
2. 2단계: 벤치마크 테스트 분리 → 설정 yml·상수 정리 → 중복 정리 → 프롬프트·재현 근거 → S3 보관 → 브랜치 비교 → 주장 단위 지표 → 회의 분석·실시간 누적·요약 손실 → 주입·앵커·사람 큐 → 보고서 발행 → 문서.
3. 3단계(`exp/*`): 과금 스모크 → 기준선 → 보고서 발행 → 사용자 검토 지점.
```

#### 댓글 c410a0b0-15bd-4adf-a4ec-74c3638abb78

```json
{
  "id": "c410a0b0-15bd-4adf-a4ec-74c3638abb78",
  "attachments": [],
  "createdAt": "2026-09-14T11:01:19.464Z",
  "updatedAt": "2026-09-14T11:01:19.437Z",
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
**③ 설계 변경** (spec `docs/app-595/merge-pro-34-and-evaluation` @ `0f2c5b4`)

- **결과 버킷은 terraform 이 아니라 aws CLI 로 직접 만들었습니다.** heymoa-infra 의 prod root module 은 적용된 적이 없어(state bucket·prod EC2 없음) 거기 넣으면 운영 자원을 새로 만들려 하고, 원격 레포도 조회되지 않았습니다. 사용자 지시로 버킷을 직접 생성했습니다. 공개 차단·버전 관리·AES256·TLS 전용·SSO 역할 전용이며, 객체 버전 삭제·버킷 삭제·수명 주기 변경을 정책으로 거부해 **실험 데이터를 영구 보존**합니다(삭제 거부를 실제로 시험했습니다).
- **결과는 AI lane 별로 쌓습니다.** `lanes/<lane>/runs/`·`lanes/<lane>/index/`, 카세트·데이터셋 스냅숏은 내용 주소로 공유, 보고서도 `docs/reports/<lane>/…`.
- **클라이언트는 제품이 이미 쓰는 boto3 + SSO 프로필 세션**입니다. 기계별 값은 `.env` 의 `BENCHMARK_AWS_PROFILE`·`BENCHMARK_AWS_REGION`·`BENCHMARK_RESULTS_BUCKET` 로 받고 README·`.env.example` 에 적습니다. 세션 확인은 `aws sts get-caller-identity` → 만료면 `aws sso login` → 벤치마크 `storage check` 순서입니다.
- **비교는 브랜치 사이(dev↔exp·exp↔exp)에서 기준선 결과를 지문으로 재사용**하고, 조정 값은 yml 설정·기계별 값은 `.env` 로 옮깁니다.
```

#### 댓글 f2fc014f-2e68-4b74-a09f-f787f019ba6c

```json
{
  "id": "f2fc014f-2e68-4b74-a09f-f787f019ba6c",
  "attachments": [],
  "createdAt": "2026-09-14T10:45:58.706Z",
  "updatedAt": "2026-09-14T10:45:58.682Z",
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

spec: docs `docs/app-595/merge-pro-34-and-evaluation` @ `7917f29` — `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-595/spec.md`

**정한 것**
- 한 이슈를 두 단계로 dev 에 내립니다. 1단계는 `pro-34` 병합(충돌 7건, 계약 테스트 둘, 기존 벤치마크 복구)이고 merge commit 으로 내리며 `pro-34` 브랜치는 남깁니다. 2단계는 평가 코드입니다.
- 판정은 규칙·참조·판정자 세 층으로 나눕니다. 등급 1~5 는 유지하고, 정보 손실·환각·관계 타당성 셋에만 주장 단위 라벨 넷과 이유를 더합니다. 판정 프롬프트는 한국어로 이 레포가 소유합니다.
- 새 자리: 요약 손실(전체 전사 요약 대비), 회의 관계·평가, 번복 처리, 실시간 명제 누적(첫째 묶음), 프로젝트 변경·시점·기한·AIHub·MeetingBank(둘째 묶음). 주 표본은 `meetings-sessions-161` 이고, 데이터셋은 라이선스로 거르지 않습니다.
- 벤치마크 실행은 `exp/*` 브랜치의 일이고 이슈 완료 기준이 아닙니다. 벤치마크 단위 테스트는 기본 검사에서 빼고 `-m "benchmark and not eval"` 로 명시해 돌립니다.
- 비교는 dev↔exp·exp↔exp 브랜치 사이에서 하고, 기준선 결과는 지문으로 재사용합니다.
- 프롬프트는 레포 프롬프트로만 돌리고(Langfuse 원천 거절), 조건마다 프롬프트 파일로 조정합니다.
- 결과 폴더·카세트·데이터셋 스냅숏은 SSO 로 접근하는 S3 결과 버킷에 자동으로 올립니다. 버킷은 heymoa-infra 선행 이슈가 만듭니다.
- 연구 보고서는 `docs/reports/<시각>-<실험>/` 에 발행하고, 보고서 폴더만 별도 squash 머지로 dev 에 들어갑니다. 재현 수준은 강제하지 않고 보고서에 근거와 함께 적습니다.
- 사람 검토는 모델 두 계열의 불일치·경계 사례와 `ambiguous` 건만 받도록 좁힙니다.
- 조정 가능한 값은 yml 설정으로 옮기고 코드 상수는 최소화합니다. 관련 코드의 중복·이름 정리는 이 이슈에서 함께 합니다.

**일부러 안 하는 것**
- PRO-48 검색·위임 실험(E1·E2·E5), 전사·화자 분리·음성 품질 평가, 전체 전사 요약의 운영 복귀, server·web 변경, 결과 버킷 terraform(선행 이슈), 재측정 강제.

**열린 질문** (spec 「열린 질문」)
- heymoa-infra 선행 이슈 발행, SSO 역할의 S3 권한·조직 SCP, 프로필 이름, `max_usd`, 주장 라벨 판정자 모델, 새 지표 초기 구간 등.
- 이 이슈 본문의 완료 기준에는 과금 실행·보고서가 들어 있어 spec 과 어긋납니다. 본문 갱신이 필요합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-595",
  "uuid": "411c099f-e09a-49ab-8ef2-10bd6a2ab0a7",
  "title": "pro-34 AI 구현의 dev 반영 — PRO-46 충돌 해결 · AI 계약 대조 정리 · 흐름 기반 벤치마크·루브릭 · 전체 전사 대비 요약 손실 측정",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-595/pro-34-ai-구현의-dev-반영-pro-46-충돌-해결-ai-계약-대조-정리-흐름-기반-벤치마크루브릭-전체-전사-대비",
  "gitBranchName": "feature/app-595-pro-34-ai-구현의-dev-반영-pro-46-충돌-해결-ai-계약",
  "createdAt": "2026-09-14T09:43:50.922Z",
  "updatedAt": "2026-09-29T13:00:21.327Z",
  "archivedAt": null,
  "completedAt": "2026-09-14T18:33:31.426Z",
  "startedAt": "2026-09-14T10:55:49.517Z",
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
    "Improvement"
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
      "startedAt": "2026-09-14T09:43:50.922Z",
      "endedAt": "2026-09-14T10:55:49.531Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-14T10:55:49.531Z",
      "endedAt": "2026-09-14T18:33:31.476Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-14T18:33:31.476Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "3c8f74f4-c44c-4494-9c40-707df374c0e7",
  "relations": {
    "blocks": [
      {
        "id": "APP-604",
        "title": "회의 뒤 최종 요약 재구성 — 제목감 헤드라인 · 회의록 정리 · 안건 요약 간소화 · 회의 안 안건 연결 · 화자 분리 뒤 충돌 판정 · 병렬 구조"
      },
      {
        "id": "APP-603",
        "title": "회의 요약의 안건 단위 전환"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-601",
        "title": "회의 관계 단일 어휘와 회의 뒤 다듬기"
      },
      {
        "id": "APP-600",
        "title": "실시간 명제 lane 운영 안정화 — 실패 재처리 · 과잉 생성 억제 · DB 연결 예산"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      },
      {
        "id": "APP-764",
        "title": "에이전트 채팅 탐색 agent 위임 구조 — 얇은 오케스트레이터 · 회의·승인지식 탐색 agent"
      },
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      }
    ],
    "duplicateOf": null
  }
}
```

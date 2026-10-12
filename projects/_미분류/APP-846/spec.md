# 테스트·죽은 코드 정리 — 구현을 되풀이하는 테스트 · 꺼진 candidate 출력 경로 · 끝난 실험 코드

> 깨졌을 때 운영 장애·데이터 손상·계약 위반으로 이어지는 행동을 지키는 테스트만 남기고, 운영에서 꺼진 실시간 candidate 출력 경로와 끝난 APP-600·APP-766·APP-452 실험·측정 코드를 지운다. 제품 동작은 바뀌지 않는다.

- 갱신: 2026-10-07
- 이슈: APP-846(Linear 이슈는 250건 한도 정리로 지운다, 2026-10-07). 관련: APP-769(겹치는 테스트 정리는 그쪽 범위), APP-600(끝난 실험), APP-766(load 측정)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-ai (테스트·benchmarks·죽은 코드만)
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글(이 spec 으로 옮김), heymoa-ai `docs/issues/APP-846-test-pruning/` 의 `plan.md`·`review.md`·`artifact.html`
- 구현: heymoa-ai PR #239 (dev squash `8ad9e742`, 2026-10-03)

## 문제

테스트가 7,624개(기본 실행 4,254개)까지 늘었다. 소스 파일마다 테스트 파일을 하나씩 만드는 관행 탓에 설정값·프롬프트 문구·스키마 필드를 다시 적기만 하는 테스트가 많았다. 이런 테스트는 아무것도 지키지 못하면서 값이 바뀔 때마다 같이 고쳐야 한다. 운영에서 꺼진 실시간 candidate 출력 경로와 이미 끝난 APP-600·APP-766 실험 코드도 테스트와 함께 남아 있었다. 우선순위는 3 Medium 이다. 동작을 바꾸지 않는 유지보수라 사용자 영향이 없기 때문이다.

## 설계

- **꺼진 제품 경로 삭제.** 실시간 lane 의 `output_format: candidate` 분기(`agent/live/graph.py`)와 그 분기만 쓰는 코드를 지운다. `candidate_prompt`, `candidate_resolve`, `model_io/candidate_output*`, `services/live/candidate_changes`, `policies/live_propositions`, `value_objects/proposition_definition`, 프롬프트 `live/candidate`, 이들을 지키는 테스트가 대상이다. 운영 설정은 이미 `changes` 다(`policies/live.yml`).
- **끝난 실험 코드 삭제.** benchmarks 의 `retrieval/`·`relation/`·`grading/retrieval.py`와 이것들만 쓰는 `scripts/run_app600_*`, candidate holdout 장치(`experiment/candidate_*`·`design_review`·`execution_ledger` 와 실행기 결합부, `generate_app600_power_dataset.py`), 입력을 만드는 코드가 없는 `grading/edges` 를 지운다.
- **끝난 측정 도구 삭제.** `tests/load`(APP-766 1회 측정)와 `load` 마커, eval `live_context/test_quality`(APP-452 private artifact 전용)와 그 지원 코드, `tests/replay/normal_form`, 아무도 쓰지 않는 `tests/e2e/support/` 와 fixture 를 지운다.
- **구현을 되풀이하는 테스트 정리.** 정책 yml·설정 기본값 확인, 프롬프트 문구 포함 여부 확인, 출력 스키마 필드 하나씩 확인, 관측 필드마다 하나씩 둔 테스트, 이름·구조 메타 검사를 지운다. 같은 행동을 단위와 통합이 함께 지키면 한쪽만 남긴다.
- **parametrize 묶기.** benchmarks `chat/test_samples.py`(1,502개)는 검사 내용은 그대로 두고 루프 하나로 묶는다.
- **테스트 설정 결함 고치기.** `tests/replay` 에 마커가 없어 기본 실행에 섞이는 문제와 `tests/e2e/pair/conftest.py` 의 `pytestmark` 가 효과 없는 문제를 다룬다.

## 범위 밖

- APP-769 범위: DTO 이중 검사, 공개면, 회의 분석의 큐 밖 경로, 그 이슈가 이름으로 짚은 파라미터 폭증 파일 넷(`test_operation_citations`·`tools/test_spec`·`linear/test_summaries`·`test_step_labels`).
- 계약 테스트(`test_server_contract`·`presentation/test_contract` 등), 회귀 재현 테스트, pair 테스트, toolCredentials 누출 방지 테스트.
- 테스트를 지우려고 제품 코드 구조를 바꾸는 것.

## 성공 기준

- [x] 검사 넷, 통합(`-m "integration and not eval"`), pair, benchmark 단위(`-m "benchmark and not eval"`)가 통과한다.
- [x] 전후 테스트 수를 `pytest --collect-only` 로 세어 PR 본문에 층별로 적는다.
- [x] PR 본문 표 하나에 지운 테스트 묶음마다 같은 행동을 여전히 지키는 테스트나 이유(죽은 코드·값 복사)를 짝지어 적는다.
- [x] `grep -rn '"candidate"' src/heymoa/infrastructure/agent/live` 와 `grep -rn "benchmarks.retrieval\|benchmarks.relation" .` 의 결과가 비어 있다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-ai PR #239 → dev squash `8ad9e742`(194개 파일, +624/−23,256줄). 층별 지운 묶음과 같은 행동을 지키는 남은 테스트의 짝, 남긴 것의 목록, 완료 기준 판정 표는 PR #239 본문에 있고 리뷰 기록은 `docs/issues/APP-846-test-pruning/review.md` 에 있다. 층별 전후 수와 지운 것·남긴 것을 한 쪽으로 요약한 아티팩트의 원본은 같은 폴더의 `artifact.html`, 게시본은 `https://claude.ai/artifact/Q5jPaa8et62pPbGhsXAu11` 이다.
- 테스트 수: 7,624 → 5,702. 층별로 기본 실행 4,254 → 4,018, benchmark 3,213 → 1,534, 통합 389 → 381, pair 35 는 그대로다(`pytest --collect-only -m <마커>` 로 셌다).
- 지운 것: 꺼진 실시간 candidate 출력 경로, 끝난 APP-600 benchmarks 연구 코드·candidate 실험 장치·`grading/edges`, APP-766 부하 하네스, APP-452 비공개 품질 eval. 제품 동작은 바뀌지 않는다. 다만 `benchmarks run` 의 `--execution-ledger` 옵션이 사라졌고, 이전 실험 결과를 읽을 때 빈 candidate 칸은 버리며 값이 있으면 `extra=forbid` 로 거절한다. 로컬 APP-600 smoke 결과 넷은 candidate 장치 실행 자체라 이제 읽히지 않는다(의도한 결과).
- 검증: 병합 전에 통합 381·pair 35·benchmark 1,534 가 통과했다(pair 는 `heymoa-ai:local` 이미지를 그 worktree 에서 다시 빌드한 뒤 돌렸다). dev `8ad9e742` 에서 `MOA_VERIFY` 전문이 통과했다(ruff·mypy·lint-imports 12 kept·pytest 4017 passed). 위 두 grep 은 `8ad9e742` 에서 0줄이다(2026-10-07 직접 확인). Codex 피어 리뷰는 9회차(전체 범위 7회·증분 2회)에서 P1·P2 0건으로 끝났다.
- 설계와 달라진 것: spec 없이 사용자 결정으로 쓴 plan(`docs/issues/APP-846-test-pruning/plan.md`)의 삭제 기준을 리뷰 3회차에 고쳤다. 값을 거절하는 제약(하한·상한·형식)과 정책 값이 클라이언트·풀·로거에 실제로 전달·적용되는지 보는 검사는 우리 규칙을 지키는 유일한 자리라 남기고, 리뷰 중에 테스트 함수 43개를 되살렸다. replay 마커는 고치지 않았다. DB 없이 도는 단위 테스트라 기본 실행에 두는 것이 맞다. pair conftest 의 효과 없는 `pytestmark` 는 지웠다.
- 안 된 것·남은 것: `scripts/test_long_meeting_cases.py` 는 섞음 명제가 0건이어도 통과한다. dev 에 원래 있던 약점이라 리뷰 6회차에서 반려했고 후속 이슈는 만들지 않았다. 비공개 eval 지원 코드(`private_contract.py`·`_case_contract`)는 public smoke 가 함께 써서 남겼다. 정리하려면 public smoke 구조를 바꿔야 한다.
- 병합 뒤 할 일: 로컬에서 pair 를 돌리기 전에 `heymoa-ai:local` 이미지를 다시 빌드한다. 옛 이미지는 지운 정책 칸을 요구하며 죽는다.
- docs 반영: 이 작업은 spec 도 계약 변경도 없고 프로젝트에도 속하지 않아 당시에는 docs 쪽 변경이 없었다. 이 spec 은 이슈를 지우면서 만든 것이다.
- 지워진 경로를 아직 인용하는 docs(2026-10-07 `origin/dev` 에서 경로가 없음을 확인): PRO-48 의 `docs/architecture.md`·`docs/qa.md`·`docs/metrics.md`·`docs/issue-proposals/live-prompt-registry.md`·`spec/APP-600/spec.md`·`research/vocabulary-and-data-inventory.md`. 인용된 `benchmarks/retrieval`·`benchmarks/relation`·`tests/load`·`proposition_definition.py`·`candidate_prompt.py`·`candidate_units.py` 등은 PR #239 로 사라졌고, 그 문서들은 고치지 않았다.

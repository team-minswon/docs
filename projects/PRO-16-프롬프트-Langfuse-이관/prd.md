# PRO-16 프롬프트 Langfuse 이관

> **무엇을 바꾸는가**: 프롬프트가 코드에 박혀 있다 → Langfuse에서 버전 관리하고 trace와 잇는다

- 닿는 곳: ai
- 계약 변경: 없음
- 관련 ADR: langfuse-over-langsmith · prompts-in-langfuse · prompt-registration-after-healthcheck

## 왜 지금

프롬프트 지시문 6개(`chat/meeting`·`chat/note`·`chat/workspace`·`analysis/overview`·`analysis/action_items`·`analysis/insights`)가
코드 상수로 박혀 있다. 한 글자를 고치려면 배포해야 하고 버전별로 품질이 어떻게 달라졌는지 비교할 수단이 없다.
평가는 `tests/eval/`의 규칙 pytest가 초록/빨강만 주어서 "프롬프트를 고쳤더니 어느 규칙이 얼마나 좋아지거나 나빠졌나"를 못 본다.

## 시나리오

운영자가 Langfuse UI에서 프롬프트를 고치면 production 버전이 오른다.
데이터셋 실행을 돌리면 run 이름이 `analysis-v{개요}.{할일}.{인사이트}`로 붙어 이전 실행과 자동으로 나란히 놓인다. UI에서 규칙별 점수 델타가 보인다.
trace를 열면 그 답이 어느 프롬프트 버전으로 나왔는지 링크로 따라간다.

## 하는 것

- 프롬프트 6개를 Langfuse로 올리고 런타임에 당겨 쓴다. 게이트는 `resolve_prompt` 로더 하나이고 키가 없거나 Langfuse가 죽어도 코드 상수 fallback으로 서비스가 그대로 뜬다 (APP-130)
- 등록 스크립트가 같은 코드 상수를 Langfuse로 밀어 두 곳이 갈리지 않게 하고 `langfuse` import를 import-linter 계약으로 `infrastructure`에만 묶는다
- 분석 골든셋 6건을 `analysis-golden` 데이터셋으로 멱등 업로드하고 규칙 9개를 `dataset.run_experiment`의 evaluator로 붙여 실행별 스코어를 남긴다. 규칙은 `analysis_rules.py` 한 곳에만 살고 pytest 게이트와 Langfuse 평가자가 같은 함수를 쓴다 (APP-131)
- trace와 프롬프트 버전을 잇고 그 경로의 모델 계약을 타입으로 좁힌다 (APP-132 · APP-180)
- 코드 프롬프트와 Langfuse production이 갈렸을 때, 골든셋과 Langfuse 데이터셋이 어긋났을 때(삭제 포함) 드리프트를 검출한다 (APP-292 · APP-387)

## 안 하는 것

- 챗봇 평가 케이스를 Langfuse 데이터셋으로 올리는 일은 이번에 뺐다. 분석과 같은 패턴으로 나중에 옮긴다 (APP-181, Backlog)
- LLM-as-judge를 여기서 들이지 않는다. 규칙으로 못 잡는 품질 문제가 실제로 나올 때 붙이고, 그 일은 PRO-18이 한다
- 데이터셋 실행을 CI에 넣지 않는다. 과금이라 수동 실행만 유지한다
- Langfuse SDK v3의 `item.run()` 경로를 쓰지 않는다. v4에서 제거돼 `dataset.run_experiment`가 데이터셋 실행을 만드는 유일한 지원 경로다

## 다 됐다고 판단하는 기준

- 프롬프트를 배포 없이 Langfuse UI에서 고칠 수 있고 키가 없는 환경에서는 코드 상수 그대로 돈다
- 프롬프트 버전을 바꿔 두 번 돌리면 Langfuse UI에서 규칙별 점수 델타가 보인다
- run 이름과 실행 metadata에 세 프롬프트 버전이 남아 실행끼리 구분된다
- trace에서 그 답을 만든 프롬프트 버전으로 따라갈 수 있다
- 코드 프롬프트와 Langfuse production이 갈리거나 골든셋과 데이터셋이 어긋나면 검출된다

## 이슈

- APP-129
- APP-130
- APP-131
- APP-132
- APP-180
- APP-181
- APP-292
- APP-387

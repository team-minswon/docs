# 전사 검색 히트 한 줄 렌더

> 챗봇 전사 검색 결과에서 실시간 lane 이 개행으로 이어 저장한 덩어리가 여러 줄로 풀려, 다른 회의의 히트와 붙고 둘째 줄부터 노트 id·시각을 잃던 것을 히트 하나 한 줄로 고친다.

- 이슈: [APP-544](https://linear.app/minswon/issue/APP-544) — 관련 [APP-538](https://linear.app/minswon/issue/APP-538)(발화 단위 저장·문맥 확장은 그쪽)
- 프로젝트: 없음 (`_미분류`). pro-34 병합 때 이 변경과 만난 자리는 [APP-595 spec](../../PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-595/spec.md) 에 있다
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리). spec 은 따로 쓰지 않았고 결정은 heymoa-ai `docs/issues/APP-544-search-hit-one-line/plan.md` 에 있다.

- 원인: 챗봇 검색 결과는 히트 한 줄씩 `- {노트 id} [시각] 발화` 로 모델에 간다. 실시간 lane 덩어리는 발화를 개행으로, 분석 lane 조각은 빈칸으로 이어 저장하고 두 lane 이 한 표에 같이 산다. 그래서 실시간 lane 덩어리가 뜨면 둘째 줄부터 주인 없는 발화가 이어지고 다음 히트가 그 뒤에 붙었다. 도구 결과를 상한까지 줄이는 자리도 행 단위라 히트 중간에서 잘릴 수 있었다.
- 고친 방식: `infrastructure/rendering/transcripts.py::hits` 한 곳에서 개행을 빈칸(분석 lane 조각과 같은 모양)으로 접는다. 히트가 한 줄이 되므로 행 단위 절단 `catalog.py::clamp_result` 도 히트 단위가 되어 손대지 않았다. 경계 입력 단위 테스트 4건은 수정 전 코드에서 실패를 확인했다.
- 같이 고친 것: 챗봇 eval 의 `rule_search_hit` 이 카드 요약에 없는 본문 토막을 찾아 늘 실패하던 것을 건수 판정으로 바꿨다. 실모델 케이스 `meeting-multiline-hit-keeps-note-boundary` 는 수정 전·후 모두 8/8 이라 회귀 가드다.
- heymoa-ai [PR #155](https://github.com/team-minswon/heymoa-ai/pull/155) → dev squash `f4ab8e89`. `ruff · mypy · lint-imports · pytest` 2483 통과. `tests/unit/presentation/test_contract.py` 계약 대조 2건 실패는 docs `openapi3-ai.yml` 이 pro-34 에만 있는 경로를 실어서 dev 메인 트리에서도 같이 나던 것이다.
- 남은 것: 상한 절단으로 히트 중간이 잘리는 피해는 결과가 상한을 넘어야 생겨 기계 판정 케이스가 없다.

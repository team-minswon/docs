- 날짜: 2026-07-22 (근거: `docs/decisions/2026-07-22-analysis-execution-engine.md` front matter `date`)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-96, APP-298

## 요약

처음 판단은 "분석에 LangGraph를 쓰지 않는다"였다. 순차 3회 호출이면 직선 그래프가 `await` 세 줄보다 나을 게 없기 때문이다. 세 섹션을 병렬로 만드는 것이 확정되면서 fan-out/fan-in과 노드별 재시도가 LangGraph 기본 기능이라 판단을 뒤집고 fan-out 3노드로 갔다. checkpointer는 붙이지 않고, 캐시 경계는 `CachedPrompt(prefix, instruction)`로 데이터에 표현한다.

## 맥락
전사 분석은 개요 · 액션아이템 · 인사이트 세 섹션을 만든다. 처음 판단은 "분석에 LangGraph를 쓰지 않는다"였다. 순차 3회 호출이면 노드 3개짜리 직선 그래프가 `await` 세 줄보다 나을 게 없기 때문이다.

## 결정
병렬 fan-out이 확정되면서 판단을 뒤집어 LangGraph fan-out 3노드로 간다. checkpointer는 붙이지 않는다. LLM은 OpenAI를 쓰고 vLLM은 어댑터 없이 `base_url`만 다르다. 캐시 경계는 `CachedPrompt(prefix, instruction)`로 데이터에 표현한다.

## 대안
- **직선 3노드 그래프 / `await` 세 줄** — 처음 고른 안. 병렬이 확정되면서 fan-out/fan-in과 노드별 재시도가 LangGraph 기본 기능이라 직접 짤 이유가 없어졌다.
- **단일 호출 + structured output** — 병렬을 접으면 그래프가 무의미해진다. 그때는 `TranscriptAnalyzer` 구현만 갈아끼운다.
- **Bedrock** — LangChain이 `cachePoint`를 벗겨내면 boto3 Converse 직접 호출로 내려간다.

## 감수한 것
- checkpointer를 붙이지 않아 중간에서 이어 받을 지점이 없다.
- "직선 3개인데 왜 그래프냐"로 읽혀 나중 사람이 걷어낼 수 있는 구조라, ADR이 경위를 명시적으로 남겨야 했다.
- 병렬을 접는 순간 그래프가 무의미해지므로, 이 결정은 "세 섹션을 병렬로 만든다"라는 전제에 통째로 얹혀 있다.

## 이후
이 결정은 그대로 유지됐고, 같은 문서의 큐 결정만 APP-298에서 뒤집혔다.

> 이미 정식 ADR로 존재함

- 날짜: 2026-07-22 (근거: 원본 결정 문서 front matter `date: 2026-07-22`. APP-96 완료일도 2026-07-22)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-96, APP-73, APP-298

## 요약

전사 분석은 in-process 큐 + LangGraph fan-out으로 돌린다. 요청은 202로 끊고 큐에 넣은 뒤 끝나면
callback으로 알리며, overview·actionItems·insights 셋은 서로 의존하지 않으므로 3노드로 동시에 돈다.
별도 워커를 지금 띄우면 server의 재시도·워치독이 이미 하는 일을 한 번 더 하는 셈이라 port만 긋고
구현은 프로세스 안에 둔다.

## 맥락

분석은 몇 분이 걸린다. 요청을 붙잡고 있을 수 없으니 비동기로 돌리고 callback으로 알려야 하는데,
큐를 어디에 둘지는 열려 있었다. 큐 유실은 이미 server 쪽 재시도·워치독(APP-73)이 흡수하기로 돼
있었다.

계약이 몇 가지를 고정하고 있었다. `overview`/`actionItems`/`insights`는 markdown 문자열이고
셋 다 required다. server가 파싱 없이 그대로 저장한다. 그리고 server 재시도가 그대로 중복 실행이
되면 LLM 비용이 배로 나간다.

## 결정

넷을 정한다.

1. 비동기 실행은 `AnalysisQueue` port 뒤의 `asyncio.Queue`. 별도 워커는 안 띄운다. 유실이
   관측되면 `ArqQueue` 같은 구현으로 port 뒤만 갈아끼운다.
2. 실행 엔진은 LangGraph fan-out 3노드. checkpointer는 없다. 노드마다
   `RetryPolicy(max_attempts=3)` + timeout이라 하나만 rate limit에 걸리면 그 노드만 재시도한다.
3. LLM은 OpenAI. vLLM은 OpenAI 호환이라 어댑터 없이 `base_url`만 다르다.
4. 캐시 경계는 `CachedPrompt(prefix, instruction)`로 데이터에 표현한다. transcript를 앞, 지시를
   뒤에 둬야 세 호출이 접두를 공유한다.

같은 `analysisId`로 재요청이 오면 완료된 적이 있는지 보고, 있으면 보관된 결과를 다시 callback한다.

되돌리는 조건도 함께 정한다 — 별도 워커로 가는 것은 유실이 관측되거나 실행 시간이 배포 주기보다
길어질 때. LangGraph를 걷는 것은 병렬을 접고 단일 호출 + structured output으로 갈 때(그때는
`TranscriptAnalyzer` 구현만 갈아낀다). OpenAI를 뜨는 것은 Bedrock으로 갈 때다. LangChain이
`cachePoint`를 벗겨내면 boto3 Converse 직접 호출로 내려간다.

## 대안

- **외부 큐 + 전용 워커(`ArqQueue` 등)를 처음부터** — port만 남기고 미뤘다. 큐 유실은 server의
  재시도·워치독(APP-73)이 이미 흡수하므로, 워커를 지금 띄우면 server가 하는 일을 한 번 더 하는 셈이다.
- **LangGraph를 안 쓰고 `await` 세 줄** — 처음 판단이 이쪽이었다. 순차 3회 호출이면 노드 3개짜리
  직선 그래프가 `await` 세 줄보다 나을 게 없다. 병렬 fan-out이 확정되면서 뒤집혔다. fan-out/fan-in과
  노드별 재시도가 LangGraph의 기본 기능이라 직접 짤 이유가 없어졌다.
- **structured output** — 안 쓴다. 계약이 markdown 문자열이고 server가 파싱 없이 저장하므로, 모델이
  뱉은 markdown이 그대로 payload다. 구조를 씌우면 한 번 풀었다 다시 묶는 일이 된다.
- **checkpointer 사용** — 일회성 실행이라 저장할 상태가 없다.
- **Bedrock 어댑터를 지금 구현** — 경계(`CachedPrompt`)만 지금 긋고 구현은 미뤘다. Bedrock은
  `cachePoint`를 직접 넣어야 해서 어댑터가 필요하고, 캐싱도 Claude·Nova만 지원한다.

## 감수한 것

- 큐가 프로세스 안에 있어서 배포나 크래시로 대기 중인 잡이 사라진다. 유실 처리를 우리가 하지 않고
  server의 재시도·워치독에 떠넘겼다. 그쪽이 약해지면 여기가 먼저 깨진다.
- 프롬프트 캐시가 순서에 걸려 있다. transcript를 앞, 지시를 뒤에 둬야 세 호출이 접두를 공유하고,
  순서가 반대면 한 번도 안 먹는다. 이걸 지키는 것은 `CachedPrompt` 규약뿐이라 어기면 오류 없이
  비용만 는다.
- 동시 LLM 요청이 소비자 N × 3으로 늘어난다. 기본 2 → 6개에서 시작해 rate limit을 보고 조정하는
  식이라, 상한이 실측으로만 정해진다.
- 부분 성공이 없다. 계약상 셋 다 required라 하나만 실패해도 전체가 `FAILED` callback이다. 둘이
  성공했어도 버린다.
- fan-out은 순차보다 빠른 대신 같은 전사를 한 번에 세 번 던진다. 지연을 토큰 처리량과 맞바꿨다.
- 큐를 port 뒤에 둔 대가로 지금 필요 없는 추상이 하나 생겼다. 구현이 하나뿐인 port다.

## 이후

첫 결정이 뒤집혔다. 레이어 재설계(APP-298)에서 큐도 소비자도 없어지고 `BackgroundTasks`가 응답
뒤에 돌리는 구조가 됐다. 겹치는 잡은 `PgSingleFlight`의 advisory lock이 막는다. 후속 결정은
분석에 동시 실행 상한을 두지 않는다는 것이다.

나머지 셋은 그대로다. 결정 하나가 뒤집혔다고 문서 전체를 뒤집힘으로 두지 않는다.

LangGraph 결정은 그 전에 이미 한 번 뒤집힌 것이었다. 처음에는 "LangGraph를 쓰지 않는다"였고,
병렬 fan-out이 확정되면서 판단이 바뀌었다. 이 경위를 남기는 이유는 그래프를 나중에 본 사람이
"직선 3개인데 왜 그래프냐"고 걷어낼 수 있어서다. 직선이 아니라 병렬이라서 그래프다.

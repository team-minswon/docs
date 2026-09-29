# 후보 피드가 세운 lane 의 차단 신호

> 후보 피드가 실시간 lane 을 세울 때 "격리했습니다"라고 말하던 로그가 무엇을 세웠는지 말한다.

- 이슈: [APP-523](https://linear.app/minswon/issue/APP-523) — 부모 없음, [APP-520](https://linear.app/minswon/issue/APP-520)과 관련
- 프로젝트: [PRO-42 OpenRouter 게이트웨이 이관](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의
  `/internal/v1/notes/{noteId}/context-candidate-operations`
- 읽은 문서: docs `origin/main @ fa3bdc3`

## 문제

짝 검사 세 건이 빨갛다 — `tests/e2e/pair/test_auth_recovery.py` 둘과
`tests/e2e/pair/test_live_lane.py::test_lane은_활성으로_남습니다`. 실시간 lane 이
`ACTIVE` 가 아니라 `BLOCKED_CONTRACT` 로 끝난다.

원인은 둘이 겹쳐 있고, 각각 다른 층에 있다.

**낡은 짝 이미지.** 계약 위반을 내는 것은 후보 피드다. heymoa-server 가
`context-candidate-operations` 에 라우트 미매핑(Spring `NoResourceFoundException`)을 낸다.
그런데 그 컨트롤러는 heymoa-server `proj-33` 의 `b294cf4c`(APP-497)에서 처음 생겼고,
로컬 `heymoa-app:local` 이미지는 그 커밋보다 앞서 구워졌다. 경로는 양쪽이 글자 그대로 같다
(`infrastructure/server/candidate_feed.py` 의 `HttpCandidateFeed.operations`,
server `InternalContextCandidateOperationController`). **server 결함도 계약 공백도 아니다.**

**차단이 로그에서 안 보인다.** 사고 당시 남은 줄은 이렇다.

```
ERROR 후보 피드 소비를 격리했습니다: LiveContractError
실시간 dispatch 결과: lane_status=BLOCKED_CONTRACT
```

첫 줄은 "격리했다" — 번지지 않게 가뒀다는 뜻이다. 실제로는 그 회의의 실시간 lane 전체를
세웠다. `CandidateFeedService._blocked` 가 일시 실패와 같은 `_log_isolated` 를 쓰기 때문이다.
둘째 줄과 손으로 이어붙여야 원인이 나온다.

**차단 뒤에는 아무것도 안 나온다.** 소비자 둘이 `lane_status = ACTIVE` 로 거른다
(`persistence/live_context/repository.py` 의 `pending_note_ids`, 같은 폴더 `feed.py` 의
`active`). 차단된 주기 한 줄이 마지막이고 그 뒤로 로그도 지표 datapoint 도 없다.

**`BLOCKED_CONTRACT` 로 가는 길은 전부 결정적이다.** 5xx 와 네트워크 오류는
`LiveRetryableError` 라 lane 을 안 세운다 — `infrastructure/server/live_context_responses.py`
의 `read` 가 500 이상을 호출자가 준 실패 타입으로 올리고, 실시간 경로의 호출자가 전부
`LiveRetryableError` 를 넘긴다. 남는 것은 라우트 부재, status 와 `error.code` 조합 불일치,
본문 검증 실패, operation 모양 위반, 우리 쪽 인자 오류다. 전부 한쪽 코드가 배포돼야 풀린다.

> 이슈 본문의 "배포 중에 server 가 한 번 5xx 를 내도 같은 결과입니다" 는 코드와 다르다.

**막힌 lane 을 뒤늦게 되살려도 얻는 것이 없다.** 차단 단위는 note 하나 = 회의 하나이고,
`ShortlistIndex` 를 읽는 것은 실시간 분류기뿐이다(`infrastructure/agent/live/` 의
`classifier.py`·`graph.py`). 채팅 검색도 배치 분석도 이 색인을 안 쓴다. 계약 위반을 발견해
고치고 배포하는 사이에 그 회의는 끝나고, 끝난 회의는 배치 분석이 덮는다.

## 설계

바꾸는 것은 `application/services/candidate_feed.py` 두 자리뿐이다.

**차단 전이를 자기 자리에서 로그로 낸다.** `_blocked` 가 `_log_isolated` 대신 직접 로그를
내고 `lane_status` 와 `error_type` 을 싣는다. 접기(dedup)를 안 탄다 — 차단은 회의당 한 번이고
그 뒤 그 회의가 `active()` 에서 빠져 다시 오지 않는다.

**없는 경로를 가리키는 주석을 지운다.** `_drain_note` 의 `LiveContractError` 갈래가
"dispatch 와 같은 전이라 resume 경로도 공유합니다" 라고 적었는데, `BLOCKED_CONTRACT` 를
되살리는 자리는 어디에도 없다. 기동 복구(`resume_auth_blocked`)는 `BLOCKED_AUTH` 만 본다.

복구 경로는 넣지 않는다. 근거는 아래 표에 있다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 계약 차단 lane 의 자동 복귀(backoff·탐침) | 차단 원인이 전부 결정적이라 배포 전 재시도는 정의상 같은 답을 받는다. 배포가 끝날 즈음이면 그 회의가 끝나 되살릴 값이 없다. flap 위험만 남는다 |
| 기동 복구를 `BLOCKED_CONTRACT` 까지 확대 | `WHERE` 한 줄이지만 이번 원인은 server 배포이고 그때 ai 는 재기동되지 않는다. 우리 쪽 결함일 때만 듣는데 그때도 되살릴 회의는 이미 끝나 있다 |
| 막힌 lane 수를 지표로 | `live_context_progress` 에 시각 컬럼이 없고, 막힌 행은 watermark 가 안 움직여 "아직 진행 중" 조건으로도 안 빠진다. 값이 영원히 안 줄어 알림이 못 된다. 되게 하려면 컬럼 추가나 기동 시 리셋이 필요한데 둘 다 이 이슈보다 크다 |
| `FeedNoteReport` 에 lane 필드를 더하고 옵저버가 낸다 | `_drain_note` 의 갈래가 고정이라 피드의 `error_type` 이 이미 lane 상태를 결정한다. 나가는 정보를 한 벌 더 적는 것이다 |
| 피드 실패가 lane 을 안 세우게 한다(피드만 멈춤) | 색인이 안 쌓인 채 cycle 이 돌면 shortlist 가 낡아 신선도 제외와 CREATE 중복이 server 원장에 쌓인다. 조용히 틀린 원장보다 선 lane 이 낫다 |

## 범위 밖

- **복구 경로 일체.** 위 표의 앞 두 줄이 근거다
- **막힌 lane 의 지속을 보는 지표.** `live_context_progress` 에 시각 컬럼이 생기면 그때 단다
- **낡은 이미지를 조용히 쓰는 짝.** 짝은 이미지가 없으면 크게 실패하지만 낡으면 통과한다.
  이번 빨강 셋이 여기서 왔다. 구현하면서 `heymoa-ai:local` 도 같은 상태인 것이 드러나
  범위가 양쪽 이미지로 넓어졌다(아래 "실패와 되돌리기"). 층이 다르고(compose·conftest)
  이슈를 따로 판다
- **heymoa-server 에 엔드포인트 추가.** 이미 있다
- **계약 검증 완화.** 어긋난 응답을 받아들이면 원장이 조용히 틀린다
- **`BLOCKED_AUTH` 복구 경로.** 이미 있고 돈다

## 실패와 되돌리기

감지는 단위 검사가 한다 — 피드가 lane 을 세운 주기의 로그에 세운 상태가 안 실리면 실패한다.

되돌리기 비용은 없다. 바뀌는 것이 로그 문자열과 주석뿐이라 데이터도 계약도 원장도 안 건드린다.
못 되돌리는 지점이 없다.

**수용한 위험: 차단이 지속되는 것은 여전히 안 보인다.** 전이 순간만 보이고, 그 알림을 놓치면
그 회의는 조용히 끝난다. 뒤늦은 복구로 얻을 것이 없다는 판단(문제 절 마지막 문단) 위에서
이 위험을 받았다. 판단이 뒤집히는 조건은 하나다 — 후보 색인을 실시간 분류기 밖에서도 읽게 되면
그 색인의 값이 회의 창을 넘어서고, 그때 지속을 보는 지표와 복구가 같이 필요해진다.

**구현하며 드러난 제약: 짝은 이 변경을 검증하지 않는다.** `infra/compose.pair.yml` 의 ai
서비스에 `build:` 가 없어 낡은 `heymoa-ai:local` 을 그대로 쓴다. 이 커밋을 담은 이미지가
짝에 안 올라가므로 감지는 단위 검사만 한다. 같은 이유로 짝은 `pair.yml` 이 덮는 정책 값을
하나도 못 받는다 — 그 값을 읽는 통로가 APP-518 에서 들어왔는데 그 이미지에 없다.
`tests/e2e/pair/test_concurrency_clamp.py` 가 base `proj-42`(이 이슈의 커밋이 하나도 없는
자리)에서 단독으로도 빨간 것이 그 증거다. 이 이슈의 범위 밖이고, "범위 밖" 의 짝 이미지
항목과 같은 후속 이슈로 간다.

## 열린 질문

- [x] `heymoa-app:local` 을 heymoa-server `proj-33` 으로 다시 굽고 짝 세 건이 초록이 되는가
      — **된다.** 그 이미지 하나만 다시 굽고 `uv run pytest -m "pair and not eval"` 이
      전부 통과했다. 변수를 하나만 바꾼 실험이라 빨강 셋의 원인이 낡은 server 이미지였다는
      것이 이것으로 확정됐다. 못 본 원인은 없었고 범위도 다시 안 열렸다
- [ ] 짝이 낡은 이미지를 조용히 쓰는 것을 어느 이슈로 파는가 — 아직 번호가 없다. 위
      "실패와 되돌리기" 대로 양쪽 이미지가 대상이다

## 성공 기준

- [x] 후보 피드가 lane 을 세운 주기의 로그에 세운 lane 상태가 실린다
- [x] 일시 실패의 로그는 그대로 "격리했습니다" 로 남아 둘이 구분된다
- [x] `_drain_note` 의 주석이 없는 resume 경로를 가리키지 않는다
- [x] 다시 구운 `heymoa-app:local` 로 `uv run pytest -m "pair and not eval"` 이 통과한다

판정에 쓴 명령과 결과는 heymoa-ai `docs/issues/APP-523-lane-block-signal/artifact.html` 에 있다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- heymoa-ai [PR #132](https://github.com/team-minswon/heymoa-ai/pull/132) → `proj-42` squash `790ee87`. spec 은 docs #45(`e17d284`). 검사 넷 2252 passed, `heymoa-app:local` 재빌드 뒤 `pair and not eval` 에서 목표 세 건이 빨강→초록.
- 이슈 본문의 배경 셋이 조사에서 뒤집혔다: 5xx 는 `LiveRetryableError` 라 lane 을 안 세운다, 404 의 원인은 heymoa-server `proj-33` 의 `b294cf4c`(APP-497)보다 먼저 구운 낡은 `heymoa-app:local` 이다, 차단 단위가 회의 하나라 되살릴 값이 없다.
- 남은 것: 짝이 `heymoa-ai:local` 도 낡은 채 쓰는 문제(위 「구현하며 드러난 제약」)는 이슈 번호 없이 남았다.

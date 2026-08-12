- 날짜: 2026-07-31 (근거: `docs/decisions/2026-07-31-no-analysis-concurrency-cap.md` front matter `date`)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-298

## 요약
APP-298에서 큐와 함께 사라진 `ANALYSIS_WORKERS`를 다시 넣지 않는다. 중복 실행은 `PgSingleFlight`의 advisory lock이 인스턴스가 여럿이어도 막아 준다. provider rate limit 쪽은 접수량도 한도도 관측된 값이 없어 지금 잴 수가 없다. 숫자를 모른 채 상한을 넣으면 근거 없는 값이 굳고 대개 너무 낮게 잡혀 분석이 한 줄로 선다.

## 맥락
APP-298에서 큐를 걷어내고 `BackgroundTasks`로 옮기면서 `ANALYSIS_WORKERS`가 사라졌다. 옛 워커 수는 두 가지를 겸했다. 같은 잡이 두 번 도는 것, 그리고 동시 LLM 요청이 provider rate limit을 넘는 것이다.

## 결정
다시 넣지 않는다. 앞의 것은 `PgSingleFlight`의 advisory lock이 막고 인스턴스가 여럿이어도 동작해서 워커 수보다 낫다. 뒤의 것은 **지금 잴 수가 없다**. 접수량도 provider 한도도 관측된 값이 없다. 숫자를 모른 채 상한을 넣으면 그 숫자가 근거 없이 굳고 대개 너무 낮게 잡아서 분석이 한 줄로 선다.

## 대안
- **`ANALYSIS_WORKERS`를 세마포어로 되살리기** — 되돌릴 때는 워커 수가 아니라 동시 실행 세마포어로 넣는다. 워커 수는 큐가 있을 때 말이 되는 단위이고 지금은 큐가 없다.

## 감수한 것
접수가 몰리면 동시 LLM 요청이 provider 한도를 넘을 수 있고 그걸 막는 장치가 하나도 없다. `PgSingleFlight`가 잠금마다 커넥션 하나를 쥐므로 DB 커넥션 풀이 마를 수도 있다. 넘쳤을 때 조용하지 않다는 것이 근거의 절반이다. rate limit은 429로 오고, 섹션 재시도가 그것을 먹고(`analysis/timeouts.py`의 `RETRYABLE`에 429 명시), `실행 지표` 로그의 `outcome=error`와 재시도 경고에 남는다. 되돌리는 신호 셋을 명시했다: 429가 섹션 재시도를 다 태우고 실패로 끝난다 / 접수가 몰릴 때 `total_ms`가 평소의 몇 배 / DB 커넥션 풀이 마른다(`PgSingleFlight`가 잠금마다 커넥션 하나를 쥔다).

> 이미 정식 ADR로 존재함

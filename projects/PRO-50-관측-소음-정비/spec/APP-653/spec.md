# 실시간 dispatch 로그의 92%가 아무 일도 안 한 tick 이다

> 로그는 **용량이 문제가 아니다** — 52.7 B/s = 월 136 MB, 한도의 0.27%. **신호 대 소음**이 문제다.

- 이슈: [APP-653](https://linear.app/minswon/issue/APP-653)
- 프로젝트: [PRO-50](../../prd.md)
- 영향받는 서비스: heymoa-ai (로그 레벨만)
- 계약 변경: 없음 · 스키마 변경: 없음
- 이어받는 것: [APP-646](../../../_미분류/APP-646/spec.md)

## 예상한 것

APP-646 에서 「1초 루프라 **레벨이 곧 소음 예산**」이라 적고 **실패 쪽 레벨만** 손봤다.
성공·무동작 쪽은 보지 않았다.

## 실제 (24시간)

| scope_name | 줄 | |
|---|---|---|
| **`heymoa.infrastructure.observability.live_dispatch`** | **11,455** | ai |
| `uvicorn.access` | 5,323 | ai |
| `heymoa.infrastructure.observability.embeddings` | 2,479 | ai |
| `heymoa.infrastructure.observability.proposal_changes` | 2,271 | ai |
| `heymoa.infrastructure.observability.live_classifier` | 1,754 | ai |
| `Apply`·`Publish`·`Start` `TranscriptAnalysisRun…` 3종 | 2,626 | server |

**ai 23.4k · server 2.6k — ai 가 9배 쓴다.**

`live_dispatch` 하나가 전체의 **45%** 다. 뜯어 보면:

| | 24h | |
|---|---|---|
| `attempt_status=none` — 아무 시도도 안 한 tick | **10,541** | live_dispatch 의 **92%** |
| 그중 `lock_missed=True` — 다른 태스크가 락을 쥐었다 | **10,501** | |
| 실제 작업이 있던 tick | ~914 | 8% |

**전체 로그 25,500줄 중 10,501줄(41%)이 「옆 태스크가 일하는 중이라 나는 아무것도 안 했다」는 1초마다의 보고**다.
ECS 2대라 한쪽은 늘 진다.

```
실시간 dispatch 결과: note_id=0RHDCXAHNGVBD run_key=none from_sequence=none to_sequence=none
  gate=none attempt_status=none lane_status=none lock_missed=True error_type=none … total_ms=4
```

`none` 이 15개다. **이 줄이 말하는 것은 「아무 일도 없었다」 하나뿐이다.**

## 하는 것

`src/heymoa/infrastructure/observability/live_dispatch.py` 의 `_level()` 에 무동작 분기를 더한다.
**줄을 지우지 않고 레벨을 내린다** — APP-646 과 같은 방식이다.

```python
if _lock_only(note):
    return logging.DEBUG
```

> 처음 안은 `if note.lock_missed or note.attempt_status is None:` 이었다. **버렸다.**
> 실측에서 `attempt_status=none` 인데 `lock_missed` 가 **아닌** 줄이 24시간에 **40줄** 있었다 —
> lane 전이·기록 오류·shortlist 같은 **진짜 신호**다. `or` 였으면 그 40줄이 같이 묻힌다.

`DispatchNoteReport` 에 `lock_missed: bool` 과 `attempt_status: AttemptStatus | None` 이 이미 있다.

| | 지금 | 뒤 |
|---|---|---|
| ai 로그 | 23.4k/일 | **~13k/일 (−45%)** |
| 무동작 tick | INFO 10,541 | DEBUG (기본 출력 안 됨) |
| 실제 작업·실패 | 그대로 | 그대로 |

디버그가 필요하면 `LOG_LEVEL=DEBUG` 로 되살린다.

## 안 하는 것

| 안 함 | 왜 |
|---|---|
| 폴링 주기 1 Hz 변경 | 관측 비용 문제를 동작 변경으로 풀지 않는다 |
| `uvicorn.access` 제거 | `/health` 는 [APP-647](../APP-647/spec.md) 로 이미 뺐다. 남은 5,323 은 **server→ai 실제 호출**이라 지우면 안 된다 |
| 로그 용량 감축 | 월 136 MB / 50 GB. 용량은 문제가 아니다 |
| server 의 3중 로깅 | `Apply`·`Publish`·`Start` 가 같은 run 을 각각 남긴다(875×3). **단계가 다르니 중복이 아니다** |

## 다음 개선 방향

1. 배포 24시간 뒤 같은 쿼리로 재측정
   ```
   topk(12, sum by (service_name, scope_name) (count_over_time({service_name=~"heymoa-ai|heymoa-server"} [24h])))
   ```
2. **알람 오탐이 늘지 않았는지 본다** — [APP-651](../../../_미분류/APP-651/spec.md) 의 규칙은 ERROR 만 보므로 영향이 없어야 한다
3. 다음 후보는 `embeddings` · `proposal_changes` · `live_classifier` — **셋 다 회의가 돌 때만 나오는 로그라 지금은 안 건드린다.** 무동작 tick 을 지운 뒤 비율을 보고 판단한다

## 메트릭은 별건이다 — [APP-654](../APP-654/spec.md)

로그 수신은 52.7 B/s (월 136 MB, 0.27%) 로 문제가 아니다.

메트릭은 **문제가 맞다.** 처음에 순간값 2,377(24%)만 보고 「손댈 것 없다」고 적었는데 **틀렸다.**

```
7일 일별 최고 계열:  2,360 → 3,338 → 5,835 → 6,073 → 7,879 → 8,034 → 5,758 → 5,909
```

**최고 8,034 = 한도 10,000 의 80%.** 톱니라서 순간값으로 보면 안 된다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- heymoa-ai#167, 운영 `heymoa-ai:13`(2026-09-18 16:22 UTC). 배포 직후 `실시간 dispatch 결과` INFO 가 0줄이 됐는데, 레벨 때문인지 루프가 죽어서인지는 로그로 가를 수 없어 지표 `sum(rate(heymoa_live_context_tick_total[5m]))` 로 봤다 — 배포 전후 1.93/s 그대로(2대 × 1 Hz). 지표를 레벨과 무관하게 세도록 짠 것이 여기서 값을 했다.
- 검증(2026-09-19 07:45 KST, 회의 한 판): 최근 2시간 `실시간 dispatch 결과` 4줄, 전부 실제 작업(`attempt=PROCESSED`). 같은 창 `lock_missed=True` 0건. 회의 `0RNGJ11KSZ0ZB` 의 배치 4개(seq 1-3 / 4-4 / 5-7 / 8-10)가 빠짐없이 남았다. `live_dispatch` 대 `live_classifier` 는 예전 11,455 : 1,754 에서 4 : 8 로 뒤집혔다.
- 같은 날 APP-651 알람은 `normal`, 오탐 0건.

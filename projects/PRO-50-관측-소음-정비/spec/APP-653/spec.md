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

**ai 23.4k · server 2.1k — ai 가 11배 쓴다.**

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
if note.lock_missed or note.attempt_status is None:
    return logging.DEBUG
```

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

## 메트릭은 손댈 것이 없다

| | |
|---|---|
| active series | **2,377 / 10,000 (24%)** |
| 로그 수신 | 52.7 B/s (월 136 MB, 0.27%) |

> ⚠ **뒤집힌 수치.** 이전에 「6,672 계열 (67%)」로 봤던 것은 **배포 롤링 중 옛 인스턴스와 새 인스턴스의 계열이 겹친 구간**이었다. 트레이스의 −72% 오측과 **같은 원인**이다.

남은 사소한 중복 하나: Micrometer 브리지의 `http_server_requests_seconds`(49) + `_max_seconds`(49) 와
OTel 자체의 `http_server_request_duration_seconds`(54) 가 **같은 것을 두 번 잰다** — 152 계열.
브리지를 끄면 커스텀 지표 27개가 같이 죽는다(APP-405 에서 겪은 버그).
**24% 상황에서 감수할 이유가 없다. 계열이 70% 를 넘으면 그때 본다.**

# 실시간 정리와 회의 분석의 실패가 로그에 안 남아 운영에서 못 본다

> AI 두 흐름에서 **운영이 봐야 하는 실패가 성공과 같은 레벨로 찍히거나 아예 안 찍힌다.** 2026-09-18 의 두 건이 모두 여기서 늦게 발견됐다. 고칠 것은 줄 수가 아니라 **레벨**이다.

- 이슈: [APP-646](https://linear.app/minswon/issue/APP-646)
- 프로젝트: 없음 (`_미분류`). 닿는 코드는 [PRO-33](../../PRO-33-회의-중-맥락-연결/prd.md) 의 실시간 lane 과 회의 뒤 분석이다
- 영향받는 서비스: heymoa-ai (로그만)
- 계약 변경: 없음
- 스키마 변경: 없음
- 근거 계약·ADR: 없음

## 문제

### 왜 늦게 알았나

| 건 | 무엇 | 감지 |
|---|---|---|
| [APP-645](../APP-645/spec.md) | 회의 하나가 발화의 **27.6%**(845/3,065)를 잃었다 | **하루** 뒤, 사후 분석이 막히면서 |
| [APP-643](../APP-643/spec.md) | 사용자가 **8번** 재시도, 매번 1~2초 만에 `failedRegions=3` | 사용자가 말해서 |

APP-643 은 **모델이 한 번도 안 불렸다.** 그런데 왜 막혔는지가 로그에 한 줄도 없었다.

### 구멍 넷

**1. 포기 구간이 성공과 같은 레벨이다.**

```
PROCESSED  → 워터마크 전진  (성공)
ABANDONED  → 워터마크 전진  (포기)   ← 여기
STALE      → 전진 안 함
```

`ABANDONED` 가 `WATERMARK_STATUSES` 에 있어 **파이프라인이 안 멈춘다.** 오류도 안 나고, 큐도 안 쌓이고, 실패율 그래프도 없다. **결과물에만 구멍이 뚫린다.**

그런데 `_abandon_exhausted` 는 로그를 한 줄도 안 내고, `LiveDispatchObserver._report` 의 구조화 로그가 `logger.info` 하나다.

**2. lane 차단이 `ERROR` 가 아니다.** `BLOCKED_AUTH` · `BLOCKED_CONTRACT` · `STOPPED_NOT_FOUND` 는 자동 회복이 없다(`BLOCKED_AUTH` 만 재기동으로 풀린다). 그런데 같은 `info` 로 찍히고, 막힌 note 는 `discover_notes` 에 계속 걸려 **1초마다 같은 줄**이 온다.

**3. `INPUT_TOO_LARGE` · `GENERATION_TIMEOUT` 이 조용히 나간다.** `MeetingGenerationService._attempt` 의 아래 두 갈래(`INVALID_OUTPUT` · `GENERATION_FAILED`)는 `logger.warning` 을 남기는데 이 둘만 로그 없이 `RegionFailure` 를 돌려준다. **둘 다 정책 값을 고쳐야 하는 실패**라 오히려 먼저 봐야 한다.

**4. 사전 판정 거절이 조용히 전 영역을 죽인다.** `find_failure` 가 실패를 돌려주면 `for region in AnalysisRegion` 루프가 **요청 영역 전부**에 그대로 쓴다. 영역 셋이 한꺼번에 죽는데 사유가 어디에도 없다. 그리고 실행이 끝날 때 영역 성패 요약이 없어 **콜백을 받은 쪽만 결과를 안다.**

## 하는 것

**레벨이 곧 소음 예산이다.** 1초 루프라 전부 올리면 아무것도 안 올린 것과 같다.

### 실시간 정리 — `infrastructure/observability/live_dispatch.py`

| 결과 | 레벨 | 왜 |
|---|---|---|
| `ABANDONED` | **WARNING** | 파이프라인이 안 멈추고 결과물에만 구멍이 뚫린다 |
| lane 이 `BLOCKED_*` · `STOPPED_NOT_FOUND` | **ERROR** (첫 1회) | 자동 회복이 없다 — 그 회의의 실시간 정리가 거기서 끝난다 |
| 같은 note 가 같은 상태로 또 옴 | **DEBUG** | 하루 86,400줄이 진짜 신호를 묻는다 |
| 나머지 | INFO (그대로) | |

차단이 `ACTIVE` 로 풀리면 기억을 지운다 — **되살아난 뒤 또 막히는 것은 새 사건**이다. 이미 tick 실패에 쓰는 접기(`_repeated`)와 같은 방식이다.

> ⚠ **접기 상태는 프로세스마다 따로다 — 대수가 곧 배수다 (2026-09-18 실측).**
> `self._blocked` 가 워커 인스턴스의 필드라 ECS 태스크마다 별개 사본을 든다.
> 전이 **한 번**에 ERROR 가 **태스크 수만큼** 나간다.
>
> 근거: `0RHDCXAHNGVBD` 의 `BLOCKED_CONTRACT` ERROR 2줄이
> `14:04:34.563`(`service_instance_id=545eeeca…`) 와 `14:04:35.702`(`c065cfb5…`) 로
> **1.14초 차이의 서로 다른 인스턴스**다. 사건은 하나다.
>
> 그래서 **알람을 로그 건수로 걸면 안 된다.** `lane_status` 는 상태로 걸어야 한다 —
> [APP-651](../APP-651/spec.md) 의 「다음」 참조.

### 회의 분석 — `application/services/meeting_generation.py` · `meeting_execution.py`

- `INPUT_TOO_LARGE` · `GENERATION_TIMEOUT` 에 `WARNING`. 형식은 옆 두 갈래와 같게 `run_id=… region=… stage=… error_type=…`
- 사전 판정 거절에 `WARNING` — `run_id` · `note_id` · `code` · 쓰인 영역 수 · `detail`
- 실행 종료에 영역 성패 한 줄. 실패가 있으면 `WARNING`(`succeeded_regions` · `failures=region:code`), 없으면 `INFO`
- 중단 종결(`EXECUTION_INTERRUPTED`)은 `INFO` → `WARNING`. **정상 종료가 아니다** — 배포로 프로세스가 죽으면 여기로 온다

## 안 하는 것

| 무엇 | 왜 |
|---|---|
| 알람 연결 | **먼저 로그가 있어야 건다.** 지금 CloudWatch 알람은 0개고, 첫 알람은 이 로그 위에 건다 |
| 포기 구간 자동 재분류 | 별개 문제. 지금은 손으로 워터마크를 되돌린다(APP-645) |
| 재시도 백오프·차단기 | 별개 문제. 재시도가 혼잡한 게이트웨이에 부하를 3배로 되먹인다 |
| `BLOCKED_CONTRACT` 자동 회복 | 별개 문제. 임의 예외까지 전부 이 상태로 간다 |
| 지표 추가 | `heymoa.live_context.note` 가 이미 `attempt_status` · `lane_status` 를 축으로 센다. **레벨만 없었다** |

## 검증

- 단위 테스트가 레벨 분기를 고정한다 — 포기=WARNING, 처리=INFO, 차단=ERROR 1회 뒤 DEBUG, 상태가 바뀌면 다시 ERROR, 풀렸다 다시 막히면 다시 ERROR
- 회의 분석은 세 갈래(사전 판정 거절 · 상한 초과 · 시간 초과)가 각각 로그를 남기는지 본다
- 배포 뒤 CloudWatch Logs 에서 `WARNING` 이상만 걸러, 두 흐름의 실패가 실제로 잡히는지 본다

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 반영: heymoa-ai [#165](https://github.com/team-minswon/heymoa-ai/pull/165) squash → dev `0020d522`, docs [#89](https://github.com/team-minswon/docs/pull/89). 운영 배포 heymoa-ai **td:11**, 2태스크 롤아웃 COMPLETED(2026-09-18 22:06 KST). 로컬 게이트 넷(ruff format·ruff check·lint-imports·mypy)과 단위 2,645건 통과. heymoa-ai 는 PR 검사가 없어 로컬 게이트가 유일한 관문이다.
- 배포 직후 WARNING 이상 0건은 도는 회의가 없어서였다.
- 운영 확인(2026-09-19 07:45 KST): 회의 `0RNGJ11KSZ0ZB` 에서 실행 종료 요약이 `run_id=0RNGK0ATS1G7V … succeeded=2 failed=1 … failures=EVALUATION:INVALID_OUTPUT` 을 WARNING 으로 남겼다. 이 줄로 회의 분석이 영역 하나를 잃고도 「완료」로 닫히는 문제를 찾았다 → [APP-656](../APP-656/spec.md).
- 포기 WARNING·lane 차단 ERROR·반복 접기도 2026-09-18 운영에서 동작했다 — `0RHDCXAHNGVBD` 의 `BLOCKED_CONTRACT` 가 ERROR 두 줄로 올라왔다.
- 남은 문제: 그 두 줄은 ECS 2대가 각각 낸 것이다. 접기 상태(`self._blocked`)가 프로세스마다 따로라 전이 한 번에 ERROR 가 태스크 수만큼 나간다. 로그 건수로 알람을 걸면 대수가 곧 배수가 된다.

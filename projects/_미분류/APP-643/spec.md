# 포기 구간과 입력 상한이 회의 분석을 통째로 막는다

> 실시간 lane 이 `CYCLE_TIMEOUT` 으로 포기한 구간이 하나라도 있으면 그 회의의 사후 분석이 영구히 막힌다. 그것을 손으로 푼 뒤에는 입력 상한이 1,881 자(0.9%) 차이로 다시 막았다. 둘 다 **일부의 실패가 전체를 버리는** 모양이다.

- 이슈: [APP-643](https://linear.app/minswon/issue/APP-643)
- 프로젝트: 없음 (`_미분류`). 막는 코드는 [PRO-33](../../PRO-33-회의-중-맥락-연결/prd.md) 의 실시간 lane 과 회의 뒤 분석 경계에 있다
- 영향받는 서비스: heymoa-ai (정책 값), heymoa-server (데이터 — 운영 수정 1회)
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ b7f3dd3`

## 문제

회의 분석은 모델을 부르기 전에 원본을 믿을 수 있는지 세 번 묻는다. 2026-09-18 에 회의 두 건이 **첫 두 관문**에서 막혔고, 하나는 손으로 푼 뒤 **셋째 관문**에서 다시 막혔다.

```mermaid
flowchart TD
    A[회의 분석 요청] --> B{관문 1<br/>ai 시도마다<br/>서버 run 짝이 있나}
    B -->|없다| X1[NEW_SOURCE_REQUIRED]
    B -->|있다| C{관문 2<br/>전사 전체가<br/>덮였나}
    C -->|구멍| X1
    C -->|덮임| D{관문 3<br/>렌더 길이가<br/>상한 안인가}
    D -->|초과| X2[INPUT_TOO_LARGE]
    D -->|안| E[모델 호출]
```

### 관문 1·2 — 포기 구간

`heymoa-ai` `application/services/meeting_readiness.py` 는 ai 원장(`live_context_attempts`)의 모든 시도가 서버 `transcript_analysis_runs` 에 짝을 갖기를 요구한다. 예외는 `STALE` 뿐이다. 그리고 전사 1번부터 종료 경계까지 읽힌 run 으로 빈틈없이 덮여야 한다.

`ABANDONED` 를 받아 주는 조합은 하나뿐이다.

```python
_READ_PAIRS = frozenset({
    (ApplyStatus.APPLIED,          AttemptStatus.PROCESSED),
    (ApplyStatus.PARTIAL_RECORDED, AttemptStatus.PROCESSED),
    (ApplyStatus.REJECTED_OUTPUT,  AttemptStatus.ABANDONED),
})
```

`REJECTED_OUTPUT` 은 **ai 가 페이로드를 보낸 뒤** 서버가 전부 버린 경우다. 그런데 `CYCLE_TIMEOUT` 으로 포기한 시도는 8초 안에 서버까지 못 가서 run 행도 `ApplyStatus` 도 없다. **설계에 그것을 표현할 자리가 없다.**

| 노트 | PROCESSED | ABANDONED | 포기를 만든 것 |
|---|---|---|---|
| `0RN8YWVR05MYD` | 373 | 7 (중 `CYCLE_TIMEOUT` 2) | 09-18 16:31\~16:47 RDS MultiAZ 프라이머리 응답 불능 |
| `0RN0G92Y51MY0` | 298 | 89 | 09-17 벤치마크가 운영과 같은 OpenRouter 키를 사용 |

`0RN8YWVR05MYD` 는 발화 1,522 중 **11개(0.7%)** 가 안 읽혀 회의 전체가 막혔다. 사용자는 8번 재시도했고 매번 1\~2초 만에 `succeededRegions=0, failedRegions=3` 이었다 — 모델은 한 번도 안 불렸다.

### 관문 3 — 입력 상한

`require_input_budget(rendered, policy)` 는 **완성된 프롬프트 문자열** 길이를 본다. 자르지 않고 거절한다.

`render_meeting` 기준 실측이다.

| 회의 | 발화 | 명제 | rendered | 자/발화 |
|---|---|---|---|---|
| 09-15 (성공) | 1,247 | 317 | 179,968 | 144 |
| 09-18 (이 사고) | 1,522 | 356 | **201,881** | 133 |
| 09-17 | 3,065 | 140 | 225,907 | 74 |
| 소형 | 168 | 27 | 16,820 | 100 |

상한 200,000 을 **1,881 자** 넘겼다.

**자/발화가 74\~144 로 두 배 흔들린다.**

> 🔴 **2026-09-19 정정 — 여기에 자기모순이 있다.** 「부피를 정하는 것은 명제 수」라고 한 뒤 상한을 **자/발화**로 환산했다. 그리고 실측 네 점이 두 축 모두를 반증한다 — 09-17 은 **명제가 가장 적은데(140) rendered 가 가장 크다(225,907)**. 명제당 자수도 567\~1,614 로 3배 흔들린다. 실제로는 발화·명제·화자·안건·프롬프트 템플릿의 합이다.
>
> **500,000 은 실측 4점에서 2.5배 외삽한 값이다.** 「안전한 값」이 아니라 **「되돌리는 조건이 붙은 임시값」**으로 읽어야 한다.

모델은 병목이 아니다. `openai/gpt-5.6-luna` 컨텍스트가 1,050,000 토큰이라 50만 자는 그 40% 안쪽이고, 입력 단가 기준 회의당 $0.2 수준이다. 남는 병목은 영역별 타임아웃뿐이다.

## 한 것 — 둘 다 임시 방편이다

### 1. 운영 데이터 수정 (`0RN8YWVR05MYD` 만, 1회)

ai 원장의 `run_key` 를 그대로 id 로 써서 서버에 `REJECTED_OUTPUT` run 2행을 넣었다. 상태는 계산값이라 `completed_at` 있음 · `rejection_reason` 없음 · `drop_reasons` 비어 있지 않음 · 그 run 의 `proposal_changes` 0건이면 `REJECTED_OUTPUT` 이 된다.

`drop_reasons` 는 Kotlin 에서 enum 이 아니라 `List<String>` 이라(`TranscriptAnalysisRun.kt:28`) 거짓 사유 대신 `MANUAL_SETTLE_CYCLE_TIMEOUT` 을 넣었다. ai 에게 가는 `MeetingAnalysisSource.Run` DTO 는 이 필드를 싣지 않으므로 판정에 영향이 없고, 그 값이 롤백 조건이기도 하다.

실행과 롤백 SQL, 사전 확인한 제약 다섯은 `heymoa/09181630/CYCLE-TIMEOUT-차단.md` 에 있다.

결과는 커버리지 구멍 0, 발화 1,522 / 커버 1,522 이고 에러가 `NEW_SOURCE_REQUIRED` → `INPUT_TOO_LARGE` 로 바뀌어 관문 1·2 통과를 확인했다.

`0RN0G92Y51MY0` 은 손대지 않았다. 포기 구간이 89건이라 같은 방식이면 수십 행을 지어 넣어야 한다. 코드로 풀 자리다.

### 2. 정책 값 조정 — `heymoa-ai` `policies/meeting-analysis.yml`

| 값 | 전 | 후 | 근거 |
|---|---|---|---|
| `max_input_characters` | 200,000 | 500,000 | 🔴 근거 부족 — 위 정정 참조. 컨텍스트의 40% 안쪽인 것은 맞다 |
| 영역별 `timeout_seconds` | 55 | 90 | 입력이 성공 실측의 최대 2.8배까지 들어올 수 있다. 안 올리면 막히는 이유만 `INPUT_TOO_LARGE` → `GENERATION_TIMEOUT` 으로 바뀐다. 게이트웨이 `request_timeout_seconds: 120` 안쪽이고 서버는 콜백을 `PT30M` 까지 기다린다 |

자르지 않고 거절하는 정책은 그대로라 더 긴 회의는 여전히 막힌다. `timeout_seconds: 90` 은 실측 없이 정한 값이고, 첫 성공 run 의 지연을 보고 다시 조여야 한다.

## 되돌리는 조건

- `max_input_characters` — 긴 회의에서 `GENERATION_TIMEOUT` 이 `INPUT_TOO_LARGE` 를 대체하기 시작하면 상한이 아니라 분할이 답이다
- `timeout_seconds: 90` — 첫 성공 run 의 지연이 55초 안이면 되돌린다. 게이트웨이 120초에 닿으면 그때는 분할이다
- 운영 데이터 수정 — 관문 1·2 를 코드로 고치면 그 2행은 지워도 된다. `drop_reasons = '{MANUAL_SETTLE_CYCLE_TIMEOUT}'` 로 식별한다

## 남은 것

정책 값 둘은 증상을 미룬 것이고 뿌리는 그대로다.

| | 무엇 | 왜 |
|---|---|---|
| 1 | `CYCLE_TIMEOUT` 포기 구간을 읽힌 것으로 인정하거나, 포기할 때 서버에 흔적을 남긴다 | 지금은 발화 11개(0.7%)가 1,522 발화를 통째로 날린다 |
| 2 | 포기 구간을 회의 종료 뒤 다시 돌려 짝을 만든다 | 1보다 옳다. 잃은 구간을 실제로 되찾는다 |
| 3 | 긴 회의를 나눠 분석하고 합친다 | 상한을 올리는 것의 근본 대안 |
| 4 | 첫 성공 run 의 지연을 실측해 `timeout_seconds` 를 다시 정한다 | 지금 값은 실측이 없다 |
| 5 | 사후 분석 실패를 화면이 사유와 함께 보여 준다 | 8번 눌러도 이유를 알 길이 없었다 |
| 6 | 막힌 회의를 푸는 운영 손잡이 | 지금은 사람이 DB 에 행을 지어 넣는 것이 유일한 길이다 |
| 7 | 폐기 구간·분석 실패 경보 | 두 회의가 조용히 막혔고 사용자가 발견했다 |

## 상류 원인 둘

이 사고를 만든 포기 구간의 출처는 서로 무관한 사건 둘이다. 둘 다 같은 문에서 막혔을 뿐이다.

1. **09-17** — 벤치마크가 운영과 같은 OpenRouter 키를 써서 TTFT 가 666ms → 2,323ms 로 늘었다. 8초 사이클의 여유가 1.6초뿐이라 개별 시도의 70\~80% 가 시간에 졌다
2. **09-18 16:31\~16:47** — RDS MultiAZ 프라이머리가 응답 불능이었고 AWS 페일오버가 15분 늦었다. 그 사이 DB 헬스체크가 10\~18초 걸려 ECS 가 태스크를 교체했고 교체 태스크는 Flyway 에서 기동에 실패했다

근거와 원본(Loki·Tempo·CloudWatch·RDS·ECS)은 `heymoa/09181630/` 에 있다.

## 대응 기록 (2026-09-18)

### 시각표

| 시각 (KST) | 무엇 |
|---|---|
| 14:25 | `0RN0G92Y51MY0` 사후 분석 요청 → 3영역 `NEW_SOURCE_REQUIRED`. 모델 호출 0 |
| 16:31\~16:47 | RDS 프라이머리 응답 불능. 실시간 lane 이 `CYCLE_TIMEOUT` 20건 격리. `0RN8YWVR05MYD` 의 1511\~1521 이 여기서 포기됨 |
| 17:06 | 사용자가 `0RN8YWVR05MYD` 회의 종료 |
| 17:09\~17:13 | 사후 분석 **8회 재시도**, 전부 `succeededRegions=0, failedRegions=3` (매번 1\~2초) |
| 17:2x | 운영 데이터 수정 1회 → `NEW_SOURCE_REQUIRED` 해소, `INPUT_TOO_LARGE` 로 전환 |
| 17:35\~17:44 | 실측 4건으로 상한 재산정. `render_meeting` 을 직접 돌려 rendered 길이 확인 |
| 17:48 | 검사 넷 통과 → PR → dev squash 머지 |
| 17:53 | 배포 완료. `heymoa-ai:10`, 2/2 HEALTHY |

### 진단에 쓴 것

| 도구 | 무엇을 얻었나 |
|---|---|
| Loki | `succeededRegions=0, failedRegions=3` 반복, `CYCLE_TIMEOUT` 20건, ECS unhealthy 직전의 `DataSourceHealthIndicator 10~18초` |
| Tempo | `Cancelled via cancel scope; reason: deadline exceeded` — 🔴 **원인 미상.** 18.8초는 코드의 어떤 타임아웃 값과도 불일치 |
| RDS `meeting_analysis_requests.callback_body` | **실패 사유의 정본.** 로그에는 영역별 코드가 안 남는다 |
| RDS `heymoa_ai.live_context_attempts` | `ABANDONED` 7건의 내역과 `failure` 구분 (`REJECTED_OUTPUT` 5 vs `CYCLE_TIMEOUT` 2) |
| OpenRouter `/models/.../endpoints` | 컨텍스트 1,050,000 토큰 · 단가. **모델이 병목이 아님을 확정** |
| `render_meeting` 로컬 실행 | rendered 길이 실측. 추측한 비율로는 상한을 못 정한다 |

**로그만으로는 못 풀었다.** 영역별 실패 코드는 `callback_body` 에만 있고, 배경 작업이
예외 **타입만** 남기고 삼킨다(`meeting_analyses.py:85`). 어느 영역이 왜 죽었는지는 DB 를 열어야 보인다.

### 배포 안전성 — Fargate 롤링과 폴링 lane

재배포가 진행 중인 회의를 깨뜨리지 않는지 배포 전에 확인했다.

| 근거 | 값 |
|---|---|
| `minimumHealthyPercent` | **100** — 기존 2대를 살린 채 새 2대를 띄운다. 다운타임 0 |
| `maximumPercent` | 200 |
| `stopTimeout` | **120초** — 실시간 사이클 상한 8초를 훨씬 넘는다 |
| 서킷 브레이커 | `enable + rollback + resetOnHealthyTask` |
| 워터마크 | `live_context_progress`(DB). 메모리에 없다 |
| 폴링 | `poll_interval_seconds: 1.0` |

최악의 경우에도 진행 중 사이클 하나가 **재시도 1회**(3회 중)를 먹을 뿐 포기까지 가지 않는다.

**실측으로도 확인됐다.** 배포 시점에 회의 `0RNAA4XFM5MZR` 가 진행 중이었고, 시퀀스가 끊기지 않았다.

```
1135~1143  PROCESSED   구 인스턴스
1153~1158  PROCESSED   신 인스턴스
1159~1162  PROCESSED
1163~1167  PROCESSED
```

`CYCLE_TIMEOUT` 0건, 구멍 0건. **재시도조차 안 먹었다.**

### 무엇을 고쳤나

| 어디 | 무엇 | 참조 |
|---|---|---|
| heymoa-ai `policies/meeting-analysis.yml` | `max_input_characters` 200,000 → 500,000 | [#164](https://github.com/team-minswon/heymoa-ai/pull/164) · `bdbb316e` |
| 같은 파일 | 영역 5개 `timeout_seconds` 55 → 90 | 같음 |
| 운영 DB `transcript_analysis_runs` | `0RN8YWVR05MYD` 의 1511\~1521 에 `REJECTED_OUTPUT` run 2행 삽입 (1회) | `heymoa/09181630/CYCLE-TIMEOUT-차단.md` |

배포: `heymoa-ai:10` / 이미지 `bdbb316eec783f0287ffb5ab8e7f2838a1425216`, 2/2 HEALTHY, rollout COMPLETED, 실패 0.

**코드는 한 줄도 안 고쳤다.** 정책 값 둘과 데이터 2행이 전부다. 관문 1·2 를 만드는
`meeting_readiness.py` 는 그대로이고, 다음 회의에서 포기 구간이 생기면 **같은 자리에서 다시 막힌다.**

### 검증

- 실측 페이로드 4건을 실제 `render_meeting` 으로 돌려 새 상한 통과 확인 (여유 274,093\~483,180)
- 검사 넷 — ruff · format · 단위 2,677건 · import 계약 11건
- mypy 는 `tests/integration/test_database_environment.py` 의 macOS 전용 오류 2건만 남는다 (`socket.TCP_KEEPIDLE`·`TCP_USER_TIMEOUT` 은 리눅스 전용). 이 변경과 무관하다. 이 둘은 APP-684(heymoa-ai #170 `89249b10`)가 검사를 플랫폼에 있는 옵션만 보게 고쳐 없앴다 — macOS 는 `TCP_KEEPIDLE` 대신 `TCP_KEEPALIVE` 로 같은 값을 보고 `TCP_USER_TIMEOUT` 만 빼며, 리눅스는 넷을 그대로 본다. 운영 코드는 libpq 파라미터로 넘겨 플랫폼 차이를 libpq 가 흡수하므로 안 건드렸다

### 이 사고가 드러낸 관측의 구멍

| 구멍 | 결과 |
|---|---|
| 배경 작업이 예외 타입만 남긴다 | 어느 영역이 왜 죽었는지 로그에 없다 |
| 타임아웃된 모델 호출은 지연을 안 남긴다 | 살아남은 호출만 통계에 들어와 p90 이 p50 보다 작게 나온다 |
| Langfuse 트레이스에 note·run 이 없다 | 노트에서 그 회의의 트레이스로 갈 수 없다 |
| 로그에 서빙 provider 가 없다 | `model_version` 은 슬러그일 뿐이라 게이트웨이에 직접 물어야 했다 |
| 경보 0개 | 회의 두 건이 조용히 막혔고 사용자가 발견했다 |


## 2026-09-19 재검토 — 정정

서브에이전트로 이 문서를 반박하게 한 결과다.

### 원인의 이름이 틀렸다

`_READ_PAIRS` 를 원인으로 지목한 것은 **범주 오류**다. 짝의 첫 원소는 `ApplyStatus` — **서버 run 의 파생 상태**다. 서버에 run 이 없으면 `ApplyStatus` 자체가 없으므로 **그런 짝은 타입상 존재할 수 없고**, 판정은 `_READ_PAIRS` 까지 가지도 못한다.

막는 곳은 `meeting_readiness.py` 의 **`_matching_failure` 한 군데**다. `raw/rds-callback-body.txt` 의 메시지가 그 함수의 문자열과 글자 단위로 같다.

### 판정 로직은 `CYCLE_TIMEOUT` 을 볼 수조차 없다

```python
select(progress, attempt.run_key, attempt.from_sequence,
       attempt.to_sequence, attempt.status)      # failure 컬럼이 없다
```

`load_progress` 가 `failure` 를 읽지 않고 `AnalysisAttempt` 에도 그 필드가 없다. **`REJECTED_OUTPUT` 포기와 `CYCLE_TIMEOUT` 포기는 판정에서 구별이 불가능하다.** 실제 판별자는 **서버에 run 행이 있느냐** 하나다.

> **정확한 원인:** 서버에 run 행을 못 만든 `ABANDONED` 시도가 하나라도 있으면 영구 차단된다. `CYCLE_TIMEOUT` 은 그런 시도를 만드는 **여러 사유 중 하나**일 뿐이다.

`record_retry` 는 **임의의 예외 이름**으로도 같은 상태를 만든다. **「남은 것」 1번을 `CYCLE_TIMEOUT` 으로 좁혀 쓰면 형제 경로가 그대로 남고**, 그 수정을 하려면 **`load_progress` 에 `failure` 를 먼저 실어야 한다.**

### APP-637 이 왜 안 막았나

막을 수 없었다. APP-637 이 살리는 것은 서버에 `REJECTED_OUTPUT` run 이 **있는** 경우인데, `0RN0G92Y51MY0` 은 `run 298 = PROCESSED 298` 이라 `REJECTED_OUTPUT` 이 **0건**이다. 살릴 대상이 없었다.

그리고 이 누락은 **의도된 것도 실수도 아니고 「고려 범위 밖」**이다. `_matching_failure` 와 `STALE` 예외는 최초 도입(`e864772b`)부터 있었고 「서버 run 이 없는 시도는 없다」가 처음부터의 암묵 전제였다.

### 🔴 손으로 넣은 정산 행이 묘비가 됐다

**이 문서에서 가장 중요한 누락이다.**

```kotlin
// ApplyTranscriptAnalysisRunHandler
if (run.completed) {
    run.rejectionReason?.let { throw … }
    return runQueryDao.findResult(run)      // ← 페이로드를 읽지도 않는다
}
```

`0RNA1ESB9QM4S`·`0RNA1NF0GKHRG` 는 `completed_at` 이 채워져 있다. **그 run id 로 진짜 페이로드가 나중에 오면 서버는 읽지도 않고 「0건 거절」을 돌려준다.** `saveIfAbsent` 가 `ON CONFLICT (id) DO NOTHING` 이라 새 행도 안 생긴다.

**「남은 것」 2번(포기 구간을 회의 종료 뒤 다시 돌려 짝을 만든다)이 같은 `run_key` 를 쓰면 조용히 삼켜진다. 임시방편이 근본 수정의 앞길을 막았다.**

부수로 둘:
- **`drop_reasons` 가 「enum 이 아니다」는 반쪽 진실이다.** 쓰기(`command.drops.map { it.name }`)도 읽기(`SEMANTIC_UNIT_LIMIT.name in run.dropReasons`)도 enum 이름으로 다룬다. `MANUAL_SETTLE_CYCLE_TIMEOUT` 은 **앱이 만들 수 없는 값**이고, 누가 `valueOf` 한 줄을 넣으면 그 노트만 깨진다.
- **롤백의 `drop_reasons` 조건은 안전장치가 아니다.** `ON CONFLICT DO NOTHING` 이라 같은 id 의 진짜 run 은 애초에 생길 수 없다.
- 반대로 **`published_at` 걱정은 무해했다.** 안 채웠어도 `project()` 가 빈 발행 한 번 하고 끝난다.

### 🔴 `timeout_seconds: 90` — 곱셈을 안 했다

「90 < 게이트웨이 120, 서버는 `PT30M` 까지 기다리므로 흐름 상태에 영향 없음」이라고 적었다. **호출 하나만 셌다.**

```
asyncio.timeout(90) × retry.max_attempts: 3 (TIMEOUT 은 재시도 대상)
                    × 영역 순차 실행
                    × RELATIONS 가 혼자 호출 3개
→ 최악 5호출 × (3 × 90 + 1.5) ≈ 22.6분
```

`PT30M` 대비 여유가 **16분 → 7분**으로 줄었다. 여기에 `readiness_wait` 30초와 색인이 더 붙는다. 단정하려면 `retry.max_attempts` 를 같이 내렸어야 한다.

### 부수 결함 절은 철회한다

「색인 타임아웃이 task group 을 뚫고 `TimeoutError` 로 나왔다」는 **코드상 불가능**하다 — `TimeoutError` 는 `Exception` 하위라 `except Exception` 을 못 뚫는다. 「전달이 색인을 기다린다」도 틀렸다 — `_notify_result` 는 `async with` **안**에 있고, Tempo 상 콜백 POST 가 `14:25:21.588`, 색인은 그 뒤로 이어진다. 취소 시각 18.8초는 `indexing.timeout_seconds: 60.0` 과도 안 맞는다.

→ **원인 미상.** 대신 실재하는 위험은 **`CancelledError` 가 `unwrap_error` 를 타고 `except Exception` 도 지나쳐 무로그로 사라지는 것**이다.

### 이 차단은 테스트가 「정답」으로 못박고 있다

`tests/unit/application/meeting_analysis/test_readiness.py` 의
`test_복구를_증명하지_못하는_포기_이력은_빈_성공이_아닙니다` 가 **이번 사고와 글자 그대로 같은 상황**(run 없는 `ABANDONED`)에서 「막혀야 한다」를 단언한다.

**즉 이것은 버그가 아니라 제품 판단이고, 고치는 일은 그 테스트를 바꾸는 결정이다.** 테스트를 더 써서 막을 수 있는 종류가 아니었다.

### 감지

사고 당시 ai 는 이 실패에 대해 **로그를 한 줄도 안 남겼다** — `_log_regions`·「회의 분석 사전 판정 거절」·영역 실패 로그는 전부 `0020d522 [APP-646]` 에서 처음 들어왔다. 유일한 경보 가능 신호는 heymoa-server 의 `succeededRegions=0, failedRegions=3` 인데, **성공과 같은 INFO·같은 문장이고 실패 코드가 없다.** `analysis` 패키지에 Micrometer 계측은 0건이다.

### 증거 위생

`raw/` 파일에 **캡처 시각이 없다.** `rds-meeting-analysis.txt` 의 최신 행이 14:25 이므로 이 스냅샷은 16:31 사고 **이전**이고, 따라서 **`0RN8YWVR05MYD` 의 `callback_body`(이 사고 핵심 주장의 1차 증거)가 증거 세트에 없다.** 추론은 타당하나 근거는 비어 있다.

# 포기 구간과 입력 상한이 회의 분석을 통째로 막는다

> 실시간 lane 이 `CYCLE_TIMEOUT` 으로 포기한 구간이 하나라도 있으면 그 회의의 사후 분석이 영구히 막힌다. 그것을 손으로 푼 뒤에는 입력 상한이 1,881 자(0.9%) 차이로 다시 막았다. 둘 다 **일부의 실패가 전체를 버리는** 모양이다.

- 이슈: [APP-643](https://linear.app/minswon/issue/APP-643)
- 프로젝트: 없음 (`_미분류`). 막는 코드는 [PRO-33](../../PRO-33-실시간-회의-맥락-분류/prd.md) 의 실시간 lane 과 회의 뒤 분석 경계에 있다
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

**자/발화가 74\~144 로 두 배 흔들린다.** 부피를 정하는 것은 발화 수가 아니라 명제 수다. 그래서 「발화 N개까지」로는 상한을 잡을 수 없고 최악 밀도로 잡아야 한다.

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
| `max_input_characters` | 200,000 | 500,000 | 최악 밀도(144자/발화)에서 약 3,470 발화까지. 컨텍스트의 40% 안쪽 |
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
| Tempo | `Cancelled via cancel scope; reason: deadline exceeded` — 색인 타임아웃이 anyio task group 을 뚫고 나오는 자리 |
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
- mypy 는 `tests/integration/test_database_environment.py` 의 macOS 전용 오류 2건만 남는다 (`socket.TCP_KEEPIDLE`·`TCP_USER_TIMEOUT` 은 리눅스 전용). 이 변경과 무관하다

### 이 사고가 드러낸 관측의 구멍

| 구멍 | 결과 |
|---|---|
| 배경 작업이 예외 타입만 남긴다 | 어느 영역이 왜 죽었는지 로그에 없다 |
| 타임아웃된 모델 호출은 지연을 안 남긴다 | 살아남은 호출만 통계에 들어와 p90 이 p50 보다 작게 나온다 |
| Langfuse 트레이스에 note·run 이 없다 | 노트에서 그 회의의 트레이스로 갈 수 없다 |
| 로그에 서빙 provider 가 없다 | `model_version` 은 슬러그일 뿐이라 게이트웨이에 직접 물어야 했다 |
| 경보 0개 | 회의 두 건이 조용히 막혔고 사용자가 발견했다 |

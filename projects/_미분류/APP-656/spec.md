# 회의 분석 영역이 INVALID_OUTPUT 으로 조용히 비는데 원인을 못 본다

> 2026-09-19 운영에서 발견. **24시간 회의 분석 3건 중 1건**이 영역 하나를 잃고도 「완료」로 닫혔다.

- 이슈: [APP-656](https://linear.app/minswon/issue/APP-656)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-ai · heymoa-server
- 계약 변경: 없음
- 스키마 변경: 없음
- 근거 계약·ADR: 없음
- 찾은 경위: [APP-646](../APP-646/spec.md) 으로 넣은 로그가 드러냈다

## 무슨 일이 있었나

```
회의 분석 종결에 실패 영역이 있습니다:
  run_id=0RNGK0ATS1G7V note_id=0RNGJ11KSZ0ZB
  succeeded=2 failed=1
  succeeded_regions=RELATIONS,SUMMARY
  failures=EVALUATION:INVALID_OUTPUT
```

| run (24h) | 결과 |
|---|---|
| `0RNCQP3ATFQQY` | `succeeded=3` 온전 |
| `0RNCS2RZQ2T0Z` | `succeeded=3` 온전 |
| **`0RNGK0ATS1G7V`** | **EVALUATION 이 `INVALID_OUTPUT`** |

`INVALID_OUTPUT` 로그가 7일 기준 **2 → 14** 로 늘었다. 일회성이 아니다.
같은 시간대에 프로젝트 분석의 `CONCEPT_SUMMARY` 도 같은 사유로 죽었다.

## `INVALID_OUTPUT` 이 뭔가

`meeting_generation.py:244` 의 `_attempt` 가 생성 → 검증을 하는데,
**검증 중 `ValueError` 가 나면 그 영역이 통째로 죽는다.**

부분이라도 안 싣는 것은 **의도된 설계**다. `meeting_summary_screening.py` 머리말:

> 요약은 **부분 문장을 성공으로 싣지 않습니다** — 빠진 문장이 있는 요약은
> **읽는 사람이 알 수 없는 누락**입니다.

`EvaluationResult.__post_init__`(`result.py:145`) 이 막는 것:

```python
raise ValueError("평가 범위와 생성 기준이 필요합니다")          # 149
raise ValueError("평가 불가는 관찰 대신 이유를 남겨야 합니다")   # 152
raise ValueError("평가 근거가 없으면 평가 불가 사유가 필요합니다")  # 154
```

## 🔴 문제 넷 — 순서가 중요하다

### ① 어느 규칙이 깨졌는지 로그에 안 남는다 ← 여기부터

남는 것은 `exception_type=ValueError` **뿐**이고 **메시지를 버린다.**
그 메시지가 정확히 무엇이 깨졌는지 말하는데도.

**이 문자열들은 우리가 쓴 것이지 모델 출력이 아니다.**
「응답 본문은 로그에 싣지 않습니다」 원칙을 안 깨고 실을 수 있다.

### ② 재시도가 0회다

> 생성과 검증을 **한 번** 시도하고 실패를 영역 실패로 옮깁니다.

server 쪽 `AnalysisResultView.retry` 는 **자동 재시도가 아니라 UI 에 「다시 눌러라」를 알리는 상태값**이다.

> ⚠ **재시도를 먼저 넣지 말 것.** 실패가 **결정적**이면(그 회의 입력이 늘 같은 규칙을 깬다)
> 재시도는 LLM 호출만 2배로 태우고 똑같이 실패한다. **①을 하고 몇 건 본 뒤에 판정한다.**

### ③ 부분 실패가 「완료」로 닫힌다

`ReceiveMeetingAnalysisCallbackService.kt:54`

```kotlin
// RELATIONS 가 실패한 콜백은 분석 실패라 만들지 않고,
if (command.receipt.relationsSucceeded && latest) { reviews.ensure(...) }
```

**`RELATIONS` 만 「분석 실패」로 친다.** `EVALUATION` 이 죽어도 콜백은 접수되고
검토본이 만들어지고 `lifecycle.completed(succeeded=2, failed=1)` 로 완료된다.

사용자 화면에는 **평가 칸만 조용히 비어 있다.** 오류 표시도 재시도 버튼도 없다.

부수 발견: `AnalysisJob.markSucceeded` · `markFailed` 는 **아무 데서도 안 불린다** — 죽은 코드다.

### ④ 자동 재요청이 없어 영영 안 채워진다

회의 종료 분석이 바로 「최종 분석」이다. 그 뒤에 다시 보는 단계가 없다.

`RequestMeetingAnalysisHandler.kt:44`

```kotlin
if (requests.findLatestByNoteId(noteId) != null) return null
```

**요청이 이미 하나 있으면 다시 안 만든다.** 계기가 셋인데(회의 종료 · 화자 분리 완료 ·
전사 반영 완료) **전부 이 줄에서 막힌다.** 한 노트에 자동 요청은 평생 한 번이다.

사람이 `POST /v1/notes/{noteId}/analyses` 를 부르면 `requestedRegions = entries` 로
**세 영역을 전부 다시** 돌린다. 고쳐질 길은 있다 — **누를 이유를 아무도 모를 뿐이다.**

### 의도와 구멍을 가르면

| 조각 | 의도인가 |
|---|---|
| 부분 출력을 안 싣고 영역째 버린다 | ✅ **의도.** 문서에 이유까지 있다 |
| 한 노트에 자동 요청 한 번 | ✅ **의도.** 중복 방지 |
| **둘이 겹쳐 실패 영역이 영영 안 채워진다** | ❌ **아무 데도 안 적혀 있다** |

## 같은 모양이 두 번째다

| | 코드·spec 이 말한 것 | 실제 |
|---|---|---|
| 포기 구간 (`live_context_attempts` ABANDONED 88건) | 「포기 구간은 종료 뒤 재분류가 받습니다(APP-452)」 | [APP-458](../../PRO-33-회의-중-맥락-연결/spec/APP-458/spec.md) 의 **「하지 않는 것」에 「포기 구간을 다시 분류하는 회수 pass」** 가 있다 |
| 실패 영역 (`INVALID_OUTPUT`) | (아무 말 없음) | 자동 재요청이 **한 번 제한**에 막힌다 |

**두 군데서 「나중에 받는다」고 해놓고 그 나중이 없다.** 같은 병이라 같이 본다.

## 하는 것 — 이 순서대로

| | 무엇 | 크기 |
|---|---|---|
| **1** | `ValueError` **메시지를 로그에 싣는다** — 어느 규칙이 깨졌는지 | 한 줄 |
| **2** | 다음 실패 몇 건을 보고 **결정적인지 판정** | 관찰 |
| **3** | 비결정적 → 재시도 / 결정적 → **프롬프트·스키마·검증 규칙** | 판정 뒤 |
| **4** | (별건) 부분 실패가 완료로 닫히는 것을 어떻게 보일지 | 설계 판단 |

## 안 하는 것

- **알람은 아직 안 건다.** [APP-651](../APP-651/spec.md) 의 Slack 규칙은 ERROR 만 보내고 이건 WARN 이다.
  24시간 8줄이라 넣어도 채널이 안 죽지만 **①로 원인을 먼저 보고** 알람 가치를 판단한다.
- **검증 규칙을 먼저 느슨하게 하지 않는다.** 부분 출력을 안 싣는 것은 의도다.

## 성공 기준

`INVALID_OUTPUT` 이 났을 때 **어느 불변식이 깨졌는지 로그만 보고 안다.**
그 뒤에 결정적/비결정적을 갈라 재시도든 프롬프트든 **근거를 갖고** 정한다.

## 근거

```
{service_name="heymoa-ai"} |= "INVALID_OUTPUT"
{service_name="heymoa-ai"} |= "회의 분석 종결"
```

코드(`origin/dev`): `meeting_generation.py:244` · `meeting_summary_screening.py` ·
`result.py:145`(ValueError 149·152·154) · `ReceiveMeetingAnalysisCallbackService.kt:54` ·
`RequestMeetingAnalysisHandler.kt:44`

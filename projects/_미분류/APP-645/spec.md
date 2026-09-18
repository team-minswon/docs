# 벤치마크가 운영 키를 나눠 써 실시간 정리가 회의의 27.6%를 잃었다

> 2026-09-17 회의 `0RN0G92Y51MY0` 은 3,065 발화 중 **845 발화(27.6%)를 실시간 정리가 통째로 건너뛰었다.** 원인은 코드가 아니라 벤치마크가 운영 OpenRouter 키를 실시간 lane 과 같이 쓴 것이다. 8초 마감 위의 여유가 1.6초뿐이라 게이트웨이가 느려지자 시도의 대부분이 마감을 넘겼고, 포기해도 워터마크가 전진하는 설계 때문에 **회의는 멈추지 않고 구멍만 남겼다.** 복구는 코드 없이 데이터만 되돌려서 했다.

- 이슈: [APP-645](https://linear.app/minswon/issue/APP-645)
- 프로젝트: 없음 (`_미분류`). 무너진 곳은 [PRO-33](../../PRO-33-실시간-회의-맥락-분류/prd.md) 의 실시간 lane 이다
- 영향받는 서비스: heymoa-ai (원인·복구), heymoa-server (데이터 — 운영 삭제 1회)
- 계약 변경: 없음
- 코드 변경: **없음.** 원인은 운영 실수이고, 복구 경로는 이미 코드에 있었다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ de89e49`

## 문제

사용자에게 보인 증상은 「실시간 정리가 가끔씩만 나온다」였다. 실제로는 회의의 4분의 1이 분석되지 않았고, 회의가 끝난 뒤에는 그 구멍이 사후 분석까지 막았다([APP-643](https://linear.app/minswon/issue/APP-643)).

### 원인 — 키 하나를 둘이 썼다

벤치마크가 **운영 OpenRouter API 키**를 실시간 lane 과 공유했다. OpenRouter 는 키 단위로 조절하므로 벤치마크가 도는 동안 실시간 lane 의 모델 호출 전체가 느려졌다.

| 지표 | 평시 | 사고 중 |
|---|---|---|
| TTFT | 666 ms | 2,323 ms |
| generation_time | 2,406 ms | 5,195 ms |

provider 는 양일 모두 OpenAI 로 같았고 **입력은 오히려 더 작았는데 시간만 늘었다.** 모델이 느려진 것이 아니라 게이트웨이가 막힌 것이다. 그날 `usage_daily $12.06` 로 누적 `$20.41` 의 59%가 하루에 몰렸다.

### 왜 키를 나눠 쓴 것이 문제였나

「같은 키를 썼다」와 「그래서 회의의 27.6%를 잃었다」 사이에는 다섯 칸이 있다. 재발 방지의 실제 지점이 그 칸이다.

**① 키가 provider 의 격리 단위다.** OpenRouter 는 우리 프로세스도 서비스도 모르고 **키 단위로** 동시성과 속도를 제한한다. 우리는 키를 「자격 증명」으로 다뤘는데 provider 는 **「자원 경계」** 로 쓴다. 같은 키를 쓰는 순간 두 작업은 **같은 대기열**에 들어간다.

**② 두 작업의 성질이 정반대다.**

| | 벤치마크 | 실시간 lane |
|---|---|---|
| 목적 | 처리량 최대화 | 지연이 곧 품질 |
| 요청 방식 | 가능한 한 많이, 쉬지 않고 | 작게 자주 |
| 마감 | **없다** | **8초** |
| 느려지면 | 기다린다 | **버린다** |

같은 대기열에서 이 둘이 만나면 **마감 없는 쪽이 항상 이긴다.** 벤치마크는 느려져도 손해가 없고 실시간 lane 은 느려지면 그 구간을 잃는다. 공정한 경쟁이 아니라 **한쪽만 대가를 치르는 구조**다.

**③ 증상은 대기에서 먼저 나온다.** TTFT 가 3.5배(666 → 2,323 ms), generation_time 이 2.2배(2,406 → 5,195 ms)다. TTFT 는 **생성이 시작도 안 된 시간**이라 대부분이 게이트웨이 대기인데, 더 크게 움직인 쪽이 그것이다. 「모델이 느려진 게 아니라 줄이 길어졌다」의 증거다.

**④ 실패가 부하를 늘린다.** 마감을 넘긴 시도는 재시도한다(최대 3회). **혼잡할수록 우리가 던지는 요청이 늘어난다.** 안정화가 아니라 발산이다.

**⑤ 비용도 원인을 못 가린다.** 키가 하나라 `usage_daily` 가 둘을 합쳐서만 나온다. 그날 $12.06 가 누구 몫인지 **청구서로는 알 수 없다.** 격리를 잃으면 관측도 같이 잃는다.

#### 그래서 무엇을 해야 하나

**키를 나눈다.** 셋이 한 번에 해결된다 — 벤치마크가 실시간 lane 의 할당량을 못 먹고, 비용이 작업별로 갈리고, 벤치마크가 자기 키의 한도에 걸려도 **운영은 멀쩡하다.**

교훈은 「벤치마크를 조심해서 돌려라」가 **아니다.** 조심은 사람에게 기대는 대책이고 사람은 잊는다. **운영 자원을 공유하는 어떤 실험이든 같은 일이 난다** — 키든 커넥션 풀이든 같은 DB든, 마감 없는 작업과 마감 있는 작업이 한 자원을 나누면 **마감 있는 쪽이 조용히 진다.**

그리고 그 패배가 조용했던 이유가 「남은 것」 4번이다. **격리와 경보는 같이 가야 한다.**

### 증폭 — 1.6초의 여유

```
평시 모델 지연  ~6.4초
cycle_deadline   8.0초
─────────────────────
여유             1.6초
```

게이트웨이가 2~3배 느려지자 개별 시도의 70~80%가 마감을 넘겼다. 실패는 재시도하므로 **막힌 게이트웨이에 3배의 부하가 도로 들어갔다.** `max_republish_failures: 3` 을 넘긴 구간은 `ABANDONED` 가 됐다.

벤치마크가 끝나자 처리량이 **12 → 27 → 34 cycle/10분** 으로 회복됐다. 원인을 확정하는 증거다.

### 왜 회의가 안 멈추고 구멍만 남았나

```python
WATERMARK_STATUSES = frozenset({AttemptStatus.PROCESSED, AttemptStatus.ABANDONED})
```

**포기해도 워터마크가 전진한다.** 실패를 실패로 기록하면서 진행은 성공처럼 계속한다. 그래서 회의는 끝까지 흘렀고, 구멍 89개가 조용히 남았다.

이 선택 자체는 의도된 것이다 — 한 구간이 안 된다고 회의 전체를 세우지 않겠다는 뜻이다. 문제는 **그 손실을 아무도 안 본다**는 것이다. 경보가 없다.

### 실측 (2026-09-18 재확인)

| | |
|---|---|
| 전체 발화 | 3,065 |
| 커버된 발화 | 2,220 (`PROCESSED` 시도 298건) |
| **잃은 발화** | **845 (27.6%) — `ABANDONED` 시도 89건** |
| 포기 구간 분포 | sequence 1 ~ 1,875 — 벤치마크가 돌던 구간에 몰림 |
| 만들어진 명제 | 140 |

ai 원장(`live_context_attempts`)과 서버 run 표가 1:1로 정확히 일치했다. 구멍 = 포기 구간이다.

## 설계 — 코드 없이 되돌린다

먼저 **실시간 lane 이 끝난 회의를 거부하는가**를 물었다. 전 경로를 읽어 확인한 답은 「거부하지 않는다」다.

| 자리 | 판정 |
|---|---|
| `pending_note_ids()` | `lane_status=ACTIVE` 이고 `watermark < boundary` 면 후보. **회의 종료 여부를 안 본다** |
| `discover_meetings()` | 여기 없어도 된다 — `pending` 과 합집합이고, discovery 가 `None` 이면 `validate_discovery` 를 건너뛴다 |
| `GET /internal/v1/notes/{id}/transcript` | 저장된 전사를 `after=watermark` 로 준다. 404(노트 삭제)만 거절 |
| `validate_page` | 「이미 지나온 자리」를 막는 검사가 없다 |
| `StartTranscriptAnalysisRunHandler` | `noteRepository.findById` 뿐. 회의 종료 검사가 없다 |
| `completion_order` | `max(order)+1 per note` 라 기존 행과 안 부딪힌다 |

그래서 **워터마크만 되돌리면 다시 돈다.**

### 회의를 「진행 중」으로 되돌리면 안 된다

`validate_page` 가 `meeting_ended == (boundary_sequence is not None)` 를 요구하고, ai 에 저장된 `boundary_sequence` 와도 대조한다. 서버에서 종료를 풀면 boundary 가 NULL 로 와서 `LiveContractError` → **`BLOCKED_CONTRACT` 로 lane 이 영구 차단**된다. 종료 상태는 그대로 두어야 한다.

### 실행한 것

```sql
-- 1) 서버 — 반쪽짜리 결과를 지운다 (CASCADE)
BEGIN;
DELETE FROM transcript_analysis_runs WHERE note_id = '0RN0G92Y51MY0';
COMMIT;
-- run 298 → 변경 152 → 명제 147판(140개) → 인용 236 함께 삭제

-- 2) ai — 유령이 된 검색 색인을 지우고 워터마크를 되돌린다
BEGIN;
DELETE FROM candidate_index WHERE note_id = '0RN0G92Y51MY0';   -- 140행
UPDATE live_context_progress
   SET watermark_sequence = 0, feed_stopped = false
 WHERE note_id = '0RN0G92Y51MY0';
COMMIT;
```

**순서가 중요하다.** 워터마크를 먼저 되돌리면 lane 이 즉시 새 run 을 만들기 시작하고, 뒤이은 `DELETE` 가 그 새 run 까지 지운다.

### 지우기 전에 확인한 것

`transcript_analysis_runs` 삭제는 `proposal_changes` → `proposals` → `proposal_citations` 로 CASCADE 된다. **마이그레이션 파일과 실제 스키마가 달라서**(`outbox_events` 는 V44 이후 통째로 교체됐다) 살아 있는 DB 에서 `pg_constraint` 를 직접 뽑아 확인했다.

| 확인 | 결과 |
|---|---|
| 사람이 승인한 것 (`meeting_approvals`) | **0건** |
| 회의록 검토 항목 (`meeting_review_items` — FK 가 `NO ACTION` 이라 삭제를 **막는다**) | **0건** |
| 이 노트를 가리키는 outbox | **0건** |
| `proposal_changes` 를 만드는 코드 경로 | `ApplyTranscriptAnalysisRunHandler` **한 곳뿐** — 전부 AI 산출물, 사람 작업이 섞여 있지 않다 |
| 전사 (`transcript_segments`) | 3,065행 **그대로 보존** |

지운 행은 전부 `heymoa/09181630/raw/rerun-0RN0G92Y51MY0/` 에 CSV 로 덤프했다.

### 일부러 남긴 것

- `live_context_attempts` 387행 — 포기 89건의 **사고 증거**다. 모두 해결 상태라 `load_state` 의 조인(미해결만)에 안 걸려 재실행을 방해하지 않는다
- `transcript_units` 80행 — 전사가 안 바뀌었으니 유효하고, 다시 만들면 임베딩 비용이 든다
- `feed_cursor` — `proposal_changes.id` 가 전역 시퀀스라 새 변경은 항상 옛 커서보다 크다

## 되돌리는 조건

- 재실행이 또 포기 구간을 만들면 → 게이트웨이가 여전히 막혀 있다는 뜻이다. 멈추고 원인부터 본다
- 재실행이 다른 회의의 실시간 정리를 느리게 하면 → 워터마크를 다시 `3065` 로 올려 세운다
- 지운 것이 필요해지면 → 덤프 CSV 에서 되돌린다. 단 새 run 과 범위가 겹치므로 그대로는 못 넣는다

## 남은 것

1. **벤치마크는 별도 키를 쓴다.** 이번 사고의 진짜 원인이고 아직 안 고쳤다
2. `cycle_deadline_seconds: 8` 의 여유가 1.6초뿐이다 — 게이트웨이가 조금만 느려지면 같은 일이 난다
3. 재시도가 혼잡한 게이트웨이에 부하를 3배로 되먹인다. 백오프나 차단기가 필요하다
4. **포기 구간에 경보가 없다.** 27.6%를 잃는 동안 아무도 몰랐다
5. 포기 구간을 회의 종료 뒤 자동으로 다시 도는 길이 없다 — 이번처럼 손으로 워터마크를 되돌려야 한다
6. **한 번 커버리지를 잃은 회의는 되살리기 축이 영구히 꺼진다.** BATCH → CHUNK 는 되지만 돌아오는 길이 없다 (아래 참조)

## 재실행 중 발견 — 되살리기 축이 한 방향 문이다

재실행 로그에 `분석 색인이 정본이라 배치 기록을 건너뜁니다` 가 계속 뜬다. `INFO` 이고 코드가 「실패가 아니라 사유」라고 명시한 자리라 동작은 정상이다. 다만 왜 뜨는지를 따라가면 **이번 손실이 스스로 만든 문**이 있다.

```
포기 구간 89건
   → 845 발화에 BATCH 행이 없다
   → 사후 분석의 covered_by_live() 가 「집합 동등」을 못 만족 → 거짓
   → 커터가 전량을 CHUNK 로 다시 자른다
   → reindex 가 kind 를 안 가리고 지우므로 옛 BATCH 행이 전부 삭제된다
   → record_batch 의 가드 `WHERE NOT EXISTS (… kind='CHUNK')` 에 걸린다
   → 이 회의는 BATCH 행을 다시는 못 쓴다
```

실측: 이 회의의 `transcript_units` 는 **CHUNK 80건 / BATCH 0건**이다.

`measure_axes` 는 `batch_kind = BATCH` 로 질의하므로 **되살리기 축이 이 회의에 대해 비어 있다.** 네 축 중 셋만 선다.

| 축 | 상태 |
|---|---|
| 표면형 (trigram) | 동작 |
| 의미 (임베딩) | 동작 — 색인 전부 임베딩 완료 |
| 식별자 (마지막 인용 근접) | 동작 |
| **되살리기** | **비어 있음** |

### 품질은 떨어지지 않았다

| | 원본 (09-17) | 재실행 (1,333 발화 시점) |
|---|---|---|
| 명제/발화 | 140 / 2,220 = 0.063 | 78 / 1,333 = 0.059 |
| 갱신 비율 | 12/140 = 8.6% | **18/78 = 23%** |

명제 생산율은 사실상 같고 **갱신 비율은 오히려 두 배 높다.** 되살리기가 빠진 자리를 의미 축이 메우고 있어, 걱정했던 중복 명제 증가는 안 나타났다.

### 그래서 손대지 않았다

CHUNK 80건을 지우면 BATCH 를 쓸 수 있지만, 이미 1,400 발화를 지나서 **앞은 없고 뒤만 있는 반쪽**이 된다. 균일하게 없는 편이 낫고, 사후 분석이 어차피 다시 CHUNK 로 자른다.


## 옛 시도를 남긴 것이 관문을 다시 막았다

재실행이 끝나 커버리지가 3,065/3,065 가 됐는데도 회의 분석이 `NEW_SOURCE_REQUIRED` 로 세 영역 모두 실패했다. **복구 작업 자체가 만든 실패다.**

서버 run 298건은 지우면서 ai 의 `live_context_attempts` 387건은 「사고 증거」로 남겼는데, 그래서 **짝 없는 시도 387건**이 생겼다. 관문 1 은 그것을 그대로 잡는다.

```python
for attempt in history.attempts:
    if attempt.run_id not in recorded and attempt.status is not AttemptStatus.STALE:
        return RegionFailure("NEW_SOURCE_REQUIRED", …)
```

판단 착오는 하나다. dispatcher 의 `load_state` 는 `UNRESOLVED_STATUSES` 로 조인해서 해결된 시도를 안 본다. 그것을 확인하고 관문도 같을 것이라 넘겨짚었는데, **`load_progress` 는 상태로 거르지 않고 전체 이력을 돌려준다.** 둘은 같은 표를 다른 규칙으로 읽는다.

### 고친 방법

먼저 542행을 `raw/rerun-0RN0G92Y51MY0/live_context_attempts-all.csv` 로 덤프하고, 서버 run 과 짝이 없는 것만 지웠다.

```sql
DELETE FROM live_context_attempts
 WHERE note_id='0RN0G92Y51MY0'
   AND run_key NOT IN (<서버 run 155개의 id>);
-- DELETE 387
```

남은 것은 **시도 155 = 서버 run 155**, 정확히 1:1 이다.

### 통과를 계산으로 확인했다

| 서버 run 상태 | 건수 | 짝 |
|---|---|---|
| APPLIED | 146 | ↔ PROCESSED |
| PARTIAL_RECORDED | 7 | ↔ PROCESSED |
| REJECTED_OUTPUT | 2 | ↔ ABANDONED |
| IN_PROGRESS · REJECTED_INVALID | 0 | |

셋 다 `_READ_PAIRS` 안에 있고, 읽힌 run 만으로 1~3,065 미커버 0 이다.

### 결과

```
RELATIONS   SUCCEEDED
EVALUATION  SUCCEEDED
SUMMARY     SUCCEEDED
```

### 교훈

**같은 표를 읽는 규칙이 하나가 아니다.** 운영 데이터를 지울 때 「이 행을 누가 읽는가」는 한 경로를 확인하는 것으로 끝나지 않는다. 이번에는 dispatcher 와 관문이 `live_context_attempts` 를 다르게 읽었다.

그리고 **원장의 짝은 양쪽을 같이 지워야 한다.** 한쪽만 지우면 남은 쪽이 고아가 되고, 그 고아를 검사하는 코드가 어딘가에 있다.


## 관련

- [APP-643](https://linear.app/minswon/issue/APP-643) — 이 구멍이 **사후 분석까지 막은** 건. 원인은 같고 증상이 다르다
- [APP-644](https://linear.app/minswon/issue/APP-644) — 같은 날 있었던 별개 장애(RDS 페일오버)

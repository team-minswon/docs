# 분석 실행 임대 갱신 — 일꾼 사망 뒤 인수를 가시성 재노출 시각으로 당김

> 회의·프로젝트 분석의 실행 임대를 짧게 쥐고 실행하는 프로세스가 DB 시계로 주기적으로 늘린다. 끝나면 일꾼이 죽은 뒤 다른 일꾼의 인수가 임대 만료(회의 360초)가 아니라 SQS 메시지의 첫 재가시(마지막 연장 뒤 120초)에 일어나고, 갱신이 실패하거나 소유권을 잃은 실행은 스스로 멈춘다. 플래그를 끄면 지금의 한 번 적는 임대로 즉시 돌아간다.

> **정정(2026-10-05)**: 사용자 결정으로 `ANALYSIS_LEASE_RENEWAL_ENABLED` 플래그를 두지 않는다. 갱신은 항상 켜지고, 되돌리는 방법은 이미지 되돌림이다. 아래 「플래그」·「플래그 off」·「플래그로 끄면」·「플래그 없이 바로 바꾸기」 서술은 이 정정으로 대체된다. `lease_seconds` 는 갱신 정책이 없는 시험·구성의 값으로 남는다.

> **정정(2026-10-06, APP-914)**: 갱신 정책의 TTL 을 85초, 주기를 10초로 바꿨다. 아래 TTL 75 · 주기 15 서술은 이 정정으로 대체된다. DB 단절 48초는 정책 판단을 위한 가정이므로 아래 「DB 단절 48초(p3 실측)」 문구도 실측치로 취급하지 않는다. 새 값은 DB 단절과 복구 대기 여유를 가정한 정책 선택이며 운영 장애 내성을 실측한 것이 아니다. 값의 정본은 heymoa-ai `heymoa.yml` 의 `analysis_queue.lease_renewal` 이고, 근거는 [APP-914 spec](../APP-914-analysis-lease-budget/spec.md) 에 있다.

- 이슈: [APP-873](https://linear.app/minswon/issue/APP-873) — 선행 [APP-872](https://linear.app/minswon/issue/APP-872)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. DB 칸(`owner` · `lease_expires_at`) · 큐 메시지 · server HTTP 는 그대로다
- 근거 계약·ADR: heymoa-ai `docs/decisions/2026-09-29-analysis-run-lease.md`(한 번 적는 임대 — 이 설계가 그 ADR 의 「되돌리는 조건」을 밟는다. 새 ADR 로 대체) · APP-872 spec(`analysis_queue` 정책 — 가시성·연장 주기가 거기 있다)
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 `heymoa-ai origin/dev @ d678b735` + `fix/app-871/shutdown-owner-callback-resend @ b8557a61`(APP-872 브랜치 위에 쌓는다), 설계 검토 보고서 c2 §1-B·§1-D·§2·§5, a1 §1(P1′), a2 (b), a3 2-1 · #16 · #17, p3 §4.2 · §4.3

## 문제

**임대는 claim 때 한 번만 적고 갱신하지 않는다**(`MeetingExecutionService._claim` · `ProjectExecutionService._claim`, 정책 `lease_seconds` 회의 360 · 프로젝트 150, ADR 2026-09-29). 일꾼이 죽으면 SQS 메시지는 마지막 가시성 연장 뒤 120초에 다시 보이지만 그때 임대가 남아 있으면 두 번째 수신자는 busy 로 돌아가고 메시지는 다시 120초 숨는다. 인수는 120초 격자 위에서만, 임대 만료 뒤 첫 수신에 일어난다.

계산(c2 §1-B, `c2-calc/grid.py`, 경계 불리 δ=1·ε=0.1): claim 뒤 0~120초에 죽으면 죽음→인수가 회의 331~480초(평균 376), 프로젝트 211~240초. 임대를 짧게 쥐고 갱신하면 어느 시각에 죽어도 첫 재가시에 인수된다 — 91~120초(평균 105). 운영에서 일꾼 사망은 아직 0회라(p3 §2.4) 이득은 계산값이고, 회의가 server 12분 한도와 겹치면 완료가 한도를 넘길 수 있다는 것(c2 §1-C, 긴 판 × 큐 대기 100초 이상에서 초과)이 근거다.

**임대만 줄이고 갱신하지 않으면 안 된다.** 300초까지 가는 정상 실행이 중간에 선점되어 재시작 예산(1회)을 태우고 LLM 을 두 번 돌린다(c2 §5-B). 기동 검증 `lease_seconds > run_timeout_seconds`(회의) · `> concept_summary.timeout_seconds`(프로젝트)가 지금 그것을 막는다 — 그래서 갱신 없이 75초를 넣으면 기동이 거부된다(a3 #16).

**정확성은 임대 값에 걸려 있지 않다**(c2 §5-C). 모든 결과 쓰기는 `_require_owner` 가 행 잠금 아래에서 소유자를 비교하고, TERMINAL 은 흡수 상태다. 임대 TTL 은 복제 메시지 중재와 인수 시점만 정한다. 그래서 TTL 을 줄여도 결과 한 벌은 그대로이고, 틀리면 손해는 선점(낭비)과 지연이다.

## 설계

### 정책과 플래그

APP-872 의 `analysis_queue` 절(`heymoa.yml`) 안에 `lease_renewal` 을 둔다. `application/policies/runtime.py` 의 `LeaseRenewalPolicy(ttl_seconds, every_seconds)` 다. 값(이슈가 정한 TTL 75 · 주기 15)은 정책 파일이 정본이다.

| 불변식 | 어디서 | 왜 |
|---|---|---|
| `every_seconds × 3 ≤ ttl_seconds` | `LeaseRenewalPolicy` validator | 갱신 두 번을 놓쳐도 임대가 산다. 루프 정지 · DB 지연 한 번에 선점되지 않는다 |
| `ttl_seconds < visibility_seconds − extend_every_seconds` | `AnalysisQueuePolicy` validator(같은 절이라 한 곳에서 본다) | 갱신 루프는 SQS 연장 루프와 독립이라 마지막 갱신이 마지막 연장보다 최대 한 주기 앞설 수 있다. 이 여유를 빼고도 재가시(마지막 연장 + 가시성) 전에 임대가 끝나야 첫 재가시에 인수된다(c2 §1-D 「격자 여유 = 120 − 30 − TTL」). TTL 90 은 여유 0, 75 는 15초 |
| `lease_seconds > run_timeout_seconds`(기존) | 두 lane 정책 그대로 | 갱신을 **끈** 임대에만 뜻이 있다(아래). 갱신이 켜지면 임대는 한 판 기한과 무관하다 — TTL 은 「살아 있음을 확인하는 간격」이지 「한 판이 끝나는 시간」이 아니다 |

플래그는 환경변수 `ANALYSIS_LEASE_RENEWAL_ENABLED`(`RuntimeSettings`, 기본 켜짐). 켜지면 claim 이 `ttl_seconds` 로 임대를 적고 갱신 태스크가 돈다. 끄면 claim 이 지금의 `lease_seconds`(회의 360 · 프로젝트 150)로 적고 갱신 태스크가 없다 — 코드 경로가 지금과 같다. 두 lane 정책의 `lease_seconds` 는 그래서 남고, docstring 이 「갱신을 끈 임대」로 바뀐다.

### 갱신 태스크

실행 서비스의 `_run` 이 claim 뒤 생성·전달을 갱신 루프와 나란히 돌린다(회의의 `_indexing_alongside` 와 같은 task group 꼴). 공통 몸통은 `application/services/run_claims.py` 에 두고 두 lane 이 같이 쓴다 — 지금 `let_go` 가 거기 있다.

```mermaid
flowchart TD
    S[sleep every] --> R{"runs.update(run_id, renew_claim(owner, now+ttl))<br/>행 잠금 + DB now()"}
    R -->|갱신됨| OK[renewed 카운터 · 간격 히스토그램] --> S
    R -->|Conflict: 소유자 다름 · RUNNING 아님| L[lost 카운터 · INFO] --> X[생성 취소 → busy 로 끝]
    R -->|DB 오류 · 시한 초과| F[failed · timed_out 카운터 · WARNING] --> G{마지막 성공 갱신 시작 뒤<br/>≥ ttl − every?}
    G -->|아니오| S
    G -->|예| H[임대 확인 불가 · WARNING] --> X
```

- **갱신 규칙**은 DTO 메서드 `renew_claim(owner, until)` 이다(`MeetingAnalysisRunDto` · `ProjectAnalysisRunDto`). `_require_owner` 를 통과하고 상태가 RUNNING 이면 `claimed_until` 을 `until` 로 바꾼다. 지금 `claimed_until` 이 이미 지났어도 묻지 않는다 — 아직 자기 소유면 갱신한다(이슈 요구. DB 장애조치 뒤 복귀한 소유자가 임대를 되찾는 길이다). **자기가 종결한 행(TERMINAL)은 그대로 둔다** — 결과를 저장한 뒤 callback 을 보내는 사이 갱신이 돌아도 소유권을 잃은 것이 아니다. 충돌로 보면 callback 이 취소된다(codex 리뷰 1회차). `until` 은 `AnalysisRunDao.update` 가 넘기는 DB 시계 `now()` 에 `ttl_seconds` 를 더한 값이다. 이슈의 「`UPDATE … WHERE claimed_by=:owner AND status='RUNNING'` 이 0행」은 이 레포에서 「행 잠금 아래 `_require_owner` · RUNNING 검사가 던지는 `*RunConflictError`」와 같다. SQL 조건을 따로 두면 같은 규칙이 두 벌이다(APP-871 spec 과 같은 판단).
- **소유권 상실**(Conflict)은 루프가 그 예외를 그대로 올린다. task group 이 생성 쪽을 취소하고 `unwrap_error` 로 풀린 Conflict 가 `_run` 의 기존 `except *RunConflictError` 분기(「다른 태스크가 넘겨받아 … 멈췄습니다」)로 간다. 결과는 지금 인수당한 좀비와 같다 — 결과 없음, 메시지는 busy 로 남는다. LLM 호출은 취소 시점에 끊긴다.
- **DB 오류**는 WARNING 과 `failed` 카운터만 남기고 다음 주기에 다시 간다. 확인 불가 판정은 횟수가 아니라 **시간**이다 — 마지막 성공 갱신의 **시작** 시각(첫 번째는 claim 쓰기 시작 시각) 뒤 `ttl − every` 가 지나도록 못 늘렸으면 임대가 곧 만료되는데 확인할 길이 없으므로 `LeaseUnconfirmedError` 를 올려 소유권 상실과 같은 경로로 생성을 멈춘다. 횟수로 세면 쓰기가 매번 늦게 실패할 때 만료 뒤에도 돌고, 완료 시각 기준이면 잠금 대기만큼 늦어진다(보관소 `now()` 는 트랜잭션 시작 시각). 갱신 쓰기는 따로 띄워 남은 확인 시간만 기다리고(`_write_within`) — 보관소는 취소를 받아도 빌린 자리를 정리할 때까지 돌아오지 않아 `fail_after` 로는 시한에 멈출 수 없다 — 블록이 어떻게 끝나든 미완료 쓰기에 취소를 전한다(보관소는 취소된 쓰기를 커밋하지 않는다). 잠도 남은 확인 예산을 넘지 않는다(codex 리뷰 2~5회차). 그 뒤 `_run` 의 Conflict 분기가 행을 읽으려다 DB 오류를 올리면 소비자가 `failed` 로 메시지를 남기고 재배달된다 — 지금 DB 단절 때의 `drop_claim` 경로(c2 Z2b)와 같은 끝이다.
- 갱신 쓰기는 영역 쓰기와 같은 행을 `FOR UPDATE` 로 잠근다. 실행당 분당 4회이고 보유 p99 12.8ms(p3 §4.3)라 경합은 무시할 수준이다.

### 지표

`AnalysisRunObserver`(APP-872 신설) 에 더한다. 라벨 `analysis=meeting|project`, 0 선등록.

| 지표 | 라벨·내용 |
|---|---|
| `heymoa.analysis_run.lease_renewal` 카운터 | `outcome=renewed\|failed\|timed_out\|lost\|unconfirmed` — `timed_out` 은 쓰기가 확인 시한까지 안 돌아온 것(잠금·슬롯 대기), `failed` 는 오류로 돌아온 것 |
| `heymoa.analysis_run.lease_renewal.interval` 히스토그램 | 연속한 두 성공 갱신 사이의 초(앱 단조 시계). 루프 정지가 여기 드러난다 — 오탐 인수 위험의 직접 지표(a1 §4) |

임대 여유는 따로 재지 않는다. 갱신 직후의 여유는 `ttl_seconds − 간격` 과 같고(이전 갱신이 `now+ttl` 을 적었으므로) 히스토그램 하나에서 읽힌다. 이슈의 「임대 여유」는 이 해석으로 충족한다 — 설계 변경으로 적는다.

### 롤링 배포 호환

인수 판정식은 양쪽이 같다 — `reclaim_expired` · `interrupt_expired` 가 행 잠금 아래에서 `claimed_until < DB now()` 를 본다(`run_claim.take_expired`). 옛 일꾼은 갱신을 모른다.

| 임대를 만든 쪽 | 보는 쪽 | 일어나는 일 |
|---|---|---|
| 옛 일꾼(360/150, 갱신 없음) | 새 일꾼 | 만료까지 busy. 지금과 같다 |
| 새 일꾼(75, 갱신 중) | 옛 일꾼 | `claimed_until` 이 미래라 busy. 새 일꾼이 죽으면 마지막 갱신 + 75초 뒤 옛 일꾼이 인수한다 — 옛 일꾼끼리보다 빠르다 |
| 새 일꾼(75) | 새 일꾼 | 설계대로 |
| 되돌림(새 → 옛 이미지) | — | 새 일꾼이 남긴 75초 임대는 옛 일꾼이 만료 뒤 인수한다. 플래그로 끄면 이미지 교체 없이 옛 동작이다 |

공존 중 옛 일꾼이 새 일꾼의 살아 있는 실행을 선점하는 경로는 없다 — 선점은 `claimed_until` 이 지나야 하고, 살아 있는 새 일꾼은 매 15초 그것을 미룬다.

### ADR

`docs/decisions/2026-10-05-analysis-run-lease-renewal.md` 를 더하고 2026-09-29 ADR 의 `status` 를 `superseded` 로, `docs/README.md` 결정 표를 같이 고친다. 되돌리는 조건: 갱신 때문에 선점된 살아 있는 실행(`lease_renewal{outcome=lost}` 가 오르는데 그 run 의 인수 쪽이 재시작한 경우)이 4주에 2건 이상이거나, 포화 구간 루프 정지 실측이 `ttl − every` 를 넘기면 플래그를 끄고 값을 다시 본다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| SQS 연장 루프(`_keep_invisible`) 안에서 연장과 같은 순간에 임대를 갱신 | 소비자는 실행 행을 모르고(소유자 토큰은 실행 서비스가 발급) 갱신을 SQS 결과에 묶으면 SQS 만 단절된 살아 있는 소유자의 임대가 만료된다(c2 §1-D 주의 1). 갱신은 DB 쓰기로 SQS 와 독립이어야 한다 |
| 갱신 없이 TTL 만 줄이기 | 정상 실행 선점 → 재시작 예산 소모 → `EXECUTION_INTERRUPTED`. 기동 검증이 막는 이유다(a1 §6-1) |
| TTL 90 · 주기 30(연장과 같은 주기) | 격자 여유 0(120 − 30 − 90). 경계 양자화(+120초)가 돌아온다. a3 가 철회한 값이다 |
| TTL 60 · 주기 20 | DB 단절 48초(p3 실측)에서 만료 확률 43%(a1 §1.3). 75·15 는 0% |
| 갱신 조건에 「만료 전일 때만」을 더하기 | DB 장애조치(ai 관점 48초) 뒤 복귀한 소유자가 임대를 못 되찾고 자기 실행을 버린다. 아직 소유자면(아무도 인수하지 않았으면) 되찾는 쪽이 낭비가 적다. 이슈 요구이기도 하다 |
| 갱신 실패가 연속되어도 끝까지 돌기 | DB 만 끊긴 좀비가 LLM 을 끝까지 태운다(c2 Z2b). 임대를 확인 못 한 채 한 판 기한까지 가는 것보다 멈추고 재배달에 맡기는 쪽이 싸다 |
| DAO 에 `renew` SQL 을 따로 두고 0행이면 상실로 판정 | 보관소는 「행을 잠그고 Dto 규칙을 적용」 한 가지 방식이다. `_require_owner` 가 그 조건이고, 두 벌을 만들지 않는다(APP-871 spec 과 같은 결정) |
| 임대 여유 히스토그램을 따로 두기 | 간격과 `ttl` 의 뺄셈이라 같은 정보다. 계열 하나를 덜 만든다 |
| 플래그 없이 바로 바꾸기 | 포화 구간 루프 정지 실측이 없다(p3 §4.2 바닥값). 되돌릴 손잡이가 있어야 운영에서 켠다 |

## 범위 밖

- SQS 가시성 값 · 연장 주기 · maxReceive · DLQ: 바꾸지 않는다(이슈 「안 하는 것」).
- 한 판 기한(회의 300 · 프로젝트 호출 90): 바꾸지 않는다. 갱신이 들어가면 기한을 올려도 임대를 같이 올릴 필요가 없어진다 — 그 결정은 별건이다.
- 채팅 턴 락 갱신 · 전사 색인 판 비교 · SQS 대체: 범위 밖.
- 갱신을 이벤트 루프 밖(별도 스레드)으로 빼기: 루프 정지가 갱신과 SQS 연장을 같이 멈추게 두는 것이 이 설계의 전제다(루프가 멈춘 일꾼은 죽은 것으로 본다). 포화 구간 실측 뒤 다시 본다.
- 알람 규칙: `lease_renewal{outcome=lost|unconfirmed}` 가 입력이다. 규칙은 별건.

## 실패와 되돌리기

| 실패 | 감지 | 영향 · 복구 |
|---|---|---|
| 루프 정지 ≥ `ttl` 로 살아 있는 소유자의 임대가 만료 | `lease_renewal.interval` 꼬리 · `outcome=lost` | 인수는 복제 메시지 보유자가 있거나 연장도 멈춰 재가시됐을 때만 일어난다(c2 §2-B). ECS 헬스가 65~95초 정지에서 태스크를 교체하므로 이보다 긴 정지를 살려 둘 능력은 지금도 없다(a2 (b)). 선점되면 재시작 예산 1 소모, LLM 1판 낭비 |
| DB 장애조치 > `ttl` | `outcome=failed` 연속 → `unconfirmed` | 소유자는 멈춘다. 인수는 DB 복귀 뒤 재배달에서. 복귀 뒤 소유자가 먼저 갱신에 성공하면 되찾는다(만료 뒤 갱신 허용). 현행도 같은 단절에서 `drop_claim` 으로 재시작한다(c2 A6) |
| 갱신 쓰기가 영역 쓰기와 잠금 경합 | DB 보유 시간 히스토그램(`heymoa.db.*`) | ms 단위. 길어지면 주기를 늘린다 |
| 갱신 루프가 취소되지 않고 남음(생성이 끝났는데 갱신이 돎) | 통합 시험 · 종결 뒤 `renewed` 가 오르면 결함 | task group 이 블록을 나갈 때 거둔다(`_indexing_alongside` 와 같은 꼴) |
| 플래그 off 인데 짧은 임대가 적힘 | 단위 시험(플래그 off → `lease_seconds`) | 설정 오류. 재배포 |
| 정책이 불변식을 어김 | 기동 거부 | 값을 고쳐 재배포 |

되돌리기: 플래그 off 로 코드 경로가 지금과 같아진다. 이미지 되돌림도 데이터 모양이 같아 그대로 된다. 못 되돌리는 지점은 없다 — 새 일꾼이 남긴 짧은 임대는 옛 일꾼이 만료 뒤 인수한다.

받는 위험(감독 결정): 포화 구간의 루프 정지 분포가 미측정이다. 정지가 `ttl − every` 를 넘기면 살아 있는 실행이 선점될 수 있고, 그 비용은 LLM 1판과 재시작 예산 1 이다. 플래그와 간격 히스토그램이 그 손잡이와 신호다.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] 갱신 중 일꾼이 죽은 뒤(취소 + 정리 실패로 RUNNING 행이 남음) 다른 일꾼의 수신이 마지막 갱신 + `ttl` 전에는 busy, 뒤에는 재시작 인수한다 — DB 통합 시험, 두 lane
- [ ] 갱신 중 다른 owner 가 인수하면(만료 뒤 `reclaim_expired`) 원 소유자의 생성이 취소되고 `execute_queued` 가 거짓이며 `lease_renewal{lost}` 가 1 — 단위 시험(회의 `MemoryRuns`, 프로젝트 통합)
- [ ] 갱신 쓰기가 연속 실패해 `(ttl − every)` 에 이르면 생성이 취소되고 `unconfirmed` 가 1, 그 전의 실패는 `failed` 만 올리고 생성은 계속된다 — 단위 시험
- [ ] 만료된 임대라도 자기 소유면 `renew_claim` 이 갱신하고, 다른 소유자·ACCEPTED·TERMINAL 은 Conflict 다 — DTO 단위 시험
- [ ] 플래그 off 면 claim 이 `lease_seconds` 로 적히고 갱신 쓰기가 0 회다 — 단위 시험
- [ ] 옛 일꾼이 만든 임대(갱신 없음)를 새 일꾼이 만료 뒤에만 인수하고, 새 일꾼의 짧은 임대를 옛 판정식(`reclaim_expired`)이 만료 뒤에만 인수한다 — DB 통합 시험
- [ ] `LeaseRenewalPolicy` 가 `every × 3 > ttl` 을, `AnalysisQueuePolicy` 가 `ttl ≥ visibility − extend_every` 를 거절한다 — 정책 단위 시험
- [ ] 관측 클래스를 만들기만 해도 `heymoa.analysis_run.lease_renewal` 네 값이 0 이다 — InMemoryMetricReader 단위 시험
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-873/분석-실행-임대-갱신-일꾼-사망-뒤-인수를-가시성-재노출-시각으로-당김)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

분석 실행 임대(`claimed_until`)는 claim 때 한 번만 적고(회의 360초·프로젝트 150초) 이후 갱신하지 않습니다. 일꾼이 죽으면 SQS 메시지는 마지막 가시성 연장 뒤 120초에 다시 보이지만, 그때 임대가 남아 있으면 두 번째 수신자는 busy로 돌려보내고 메시지는 다시 120초 숨습니다. 그래서 수신이 120초 간격 격자 위에서만 일어나고 인수 시각이 임대 만료 뒤 첫 수신으로 정해집니다. 계산상 죽은 뒤 인수까지 회의 331\~480초, 프로젝트 211\~240초가 걸립니다(운영에서 일꾼 사망은 아직 없었습니다). 회의는 server의 12분 한도(`createdAt` 기준)와 겹치면 완료가 한도를 넘길 수 있습니다.

임대가 만료됐다는 사실만으로는 인수가 일어나지 않고, 복제 메시지나 연장 중단이 있어야 합니다. 그래서 임대를 짧게 잡고 일하는 프로세스가 직접 갱신하면 복구가 가시성 재노출 시각(마지막 연장 + 120초)으로 당겨지고 오탐 인수 위험은 낮습니다. 임대만 줄이고 갱신하지 않으면 300초까지 가는 정상 실행이 중간에 빼앗기므로 안 됩니다.

## 하는 것

- [ ] 임대 TTL을 75초로, 갱신 주기를 15초로 줄입니다(정책 파일 값). 실행하는 프로세스 안의 갱신 태스크가 `claimed_until`을 DB 시계로 늘립니다. 갱신 조건은 `claimed_by`가 자기 owner이고 상태가 RUNNING인 행이며, 임대가 이미 만료됐어도 아직 자기 소유이면 갱신합니다.
- [ ] 갱신이 0행이면 임대를 잃은 것이므로 자기 실행을 즉시 취소합니다. DB 오류는 TTL 안에서 재시도하고, 연속 실패가 TTL에 가까워지면 쓰기를 멈춥니다.
- [ ] 기동 검증 `lease_seconds > run_timeout_seconds`를 갱신형 불변식으로 바꿉니다. 갱신 주기의 3배 이상이 TTL이어야 하고, 갱신 루프가 SQS 연장 루프와 독립이므로 TTL은 `가시성 − 연장 주기`(90초) 미만이어야 합니다.
- [ ] 설정 플래그로 갱신을 끄면 현행 임대(회의 360·프로젝트 150, 갱신 없음)로 즉시 되돌아갑니다. 플래그 기본값은 켜짐입니다.
- [ ] 지표: 갱신 성공·실패·소유권 상실 카운터, 갱신 간격, 임대 여유를 큐별로 기록하고 0으로 먼저 등록합니다.
- [ ] 통합 시험(DB와 SQS 테스트 환경): 갱신 중 일꾼이 죽으면 다른 일꾼이 가시성 재노출 시각 근처에 인수하고, 갱신 실패·소유권 상실이면 자기 실행이 멈추며, 플래그를 끄면 현행 동작이 유지됩니다.

## 안 하는 것

* SQS 가시성 값과 연장 주기는 바꾸지 않습니다.
* 채팅 락, 전사 색인 버전 비교, SQS 대체와 DLQ 변경은 범위 밖입니다.
* 한 판 기한(회의 300초·프로젝트 90초)은 바꾸지 않습니다.

## 위험과 열린 질문

* DB가 TTL보다 오래 끊기면 임대가 만료됩니다. 이때 인수가 일어나려면 같은 요청의 복제 메시지가 있어야 하므로 중복 LLM 비용은 생겨도 결과는 소유 토큰이 지킵니다.
* 이벤트 루프가 TTL보다 오래 멈추면 갱신과 SQS 연장이 같이 멈춰 일꾼이 죽은 것으로 취급됩니다. 부하 중 루프 지연 실측은 한산한 구간뿐이라 가설입니다. 플래그로 되돌릴 수 있어야 합니다.

## 완료 기준

- [ ] 위 통합 시험이 통과합니다.
- [ ] 기동 직후 갱신 카운터가 0으로 나타납니다.
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest`가 통과합니다.

---

* 선행: 분석 큐 가시성 연장 호출의 시한과 재시도 이슈(<issue id="c7011c55-73d8-484f-adc8-515adb0f1493" href="https://linear.app/minswon/issue/APP-872/분석-큐-가시성-연장-호출의-시한과-재시도-인수busy연장-실패-지표">APP-872</issue>)
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 ffc9e0a3-3a79-4730-8756-de2b481ac365

```json
{
  "id": "ffc9e0a3-3a79-4730-8756-de2b481ac365",
  "attachments": [],
  "createdAt": "2026-10-05T08:38:32.056Z",
  "updatedAt": "2026-10-05T08:38:32.030Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
ai PR #252 squash 머지 완료 (dev `918ec148`). docs 명세 main `22bbf71`.
- 결정 반영: 환경변수 플래그 `ANALYSIS_LEASE_RENEWAL_ENABLED` 는 두지 않습니다(사용자 결정). 갱신은 항상 켜지고 되돌림은 이미지 되돌림입니다. spec·ADR·plan 에 정정으로 남겼습니다.
- 검증: ruff·mypy·import-linter 통과, tests/unit 3801 통과(5 실패는 `test_task_definitions.py` BSD sed 비호환, 이전부터), tests/integration 427 통과. codex 교차 리뷰 6회차 합의.
- 미확인: 포화 구간 이벤트 루프 정지 분포. 배포 후 `lease_renewal.interval` 히스토그램과 `outcome=lost` 로 봅니다.
```

#### 댓글 2a7a3051-1981-4f18-871c-0dfcf0f92d4e

```json
{
  "id": "2a7a3051-1981-4f18-871c-0dfcf0f92d4e",
  "attachments": [],
  "createdAt": "2026-10-05T08:29:41.792Z",
  "updatedAt": "2026-10-05T08:29:41.744Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
**③ 설계 변경(구현·교차 리뷰에서 확정)** — spec 브랜치 `docs/app-873/lease-renewal @ 9313aae` 에 반영했습니다.

- `renew_claim` 은 자기가 종결한 행(TERMINAL)을 그대로 둡니다. 결과를 저장한 뒤 callback 을 보내는 사이 갱신이 돌아도 소유권을 잃은 것이 아닙니다 — 충돌로 보면 callback 이 취소됐습니다(codex 1회차 P1).
- 확인 불가 판정은 횟수가 아니라 **시간**입니다: 마지막 성공 갱신의 시작 시각(첫 번째는 claim 쓰기 시작) 뒤 `ttl − every` 가 지나도록 못 늘렸으면 멈춥니다. 갱신 쓰기는 따로 띄워 남은 확인 시간만 기다리고(보관소는 취소 뒤 자리 정리까지 돌아오지 않아 `fail_after` 로는 못 멈춤), 블록이 어떻게 끝나든 미완료 쓰기를 취소하며, 잠도 남은 예산 안에서 잡니다(2~5회차).
- 지표 `lease_renewal{outcome}` 에 `timed_out`(쓰기가 시한까지 안 돌아옴)을 더했습니다. 임대 여유는 따로 재지 않고 `ttl − 간격` 으로 읽습니다.
- lane 정책의 `lease_seconds` 와 기존 검증(임대 > 한 판 기한)은 「갱신을 끈 임대」의 것으로 남깁니다.

구현 브랜치 `feat/app-873/lease-renewal`(push 됨, APP-872 `cfe108c4` 위). 교차 리뷰 6회차 전체 범위 `P1·P2 없음`(`docs/issues/APP-873-lease-renewal/review.md`). 검사 넷은 이 환경에서 원래 실패하는 배포 스크립트 시험 5건 외 통과.
```

#### 댓글 28146c06-e036-4824-8dca-d3330af2f6df

```json
{
  "id": "28146c06-e036-4824-8dca-d3330af2f6df",
  "attachments": [],
  "createdAt": "2026-10-05T06:33:18.717Z",
  "updatedAt": "2026-10-05T06:33:18.691Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
**① 착수**

브랜치 `feat/app-873/lease-renewal` ← `feat/app-872/queue-call-timeouts-metrics @ b86eedac`. plan: `docs/issues/APP-873-lease-renewal/plan.md`(push 됨).

순서
1. `LeaseRenewalPolicy`(TTL·주기, `every × 3 ≤ ttl`)와 `AnalysisQueuePolicy.lease_renewal`(`ttl < visibility − extend_every`), 플래그 `ANALYSIS_LEASE_RENEWAL_ENABLED`
2. DTO `renew_claim`(자기 소유 + RUNNING, 만료 여부 무관)
3. `run_claims.renewing_lease` 갱신 루프와 두 실행 서비스 배선(Conflict → 생성 취소·busy, 연속 실패 `ttl − every` → 중단)
4. 지표(`lease_renewal{outcome}`·간격 히스토그램 0 선등록)·조립·ADR 교체
5. DB 통합 시험(사망 뒤 인수 시각·소유권 상실·롤링 판정식)

PR 은 APP-872 가 `dev` 에 들어간 뒤 감독이 엽니다.
```

#### 댓글 eeb509e2-4b61-40a5-bb69-21157ed15a51

```json
{
  "id": "eeb509e2-4b61-40a5-bb69-21157ed15a51",
  "attachments": [],
  "createdAt": "2026-10-05T06:05:57.111Z",
  "updatedAt": "2026-10-05T06:05:57.052Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
**② 설계 확정**

spec: docs `docs/app-873/lease-renewal` 브랜치 `projects/_미분류/APP-873/spec.md` @ `439c62d`

정한 것
- 갱신 임대 값(TTL 75·주기 15)은 APP-872 의 `analysis_queue` 절 안 `lease_renewal`(`LeaseRenewalPolicy`)에 둡니다. 불변식 `every × 3 ≤ ttl` 과 `ttl < visibility − extend_every` 를 같은 절의 validator 가 기동 때 거부합니다.
- 플래그 `ANALYSIS_LEASE_RENEWAL_ENABLED`(기본 켜짐). 끄면 claim 이 기존 `lease_seconds`(회의 360·프로젝트 150)로 적고 갱신 태스크가 없어 코드 경로가 지금과 같습니다. 그래서 두 lane 의 `lease_seconds` 와 기존 검증 `lease_seconds > 한 판 기한` 은 「갱신을 끈 임대」의 것으로 남깁니다 — 갱신이 켜지면 TTL 은 한 판 기한과 무관합니다(spec 에 명시).
- 갱신은 `_run` 안의 task group 에서 `runs.update(run_id, renew_claim(owner, DB now + ttl))` 로 돌립니다. DTO `renew_claim` 은 `_require_owner` + RUNNING 만 보고 만료 여부는 묻지 않습니다(자기 소유면 되찾음). Conflict 는 소유권 상실로 생성을 취소해 busy 로 끝나고, DB 오류는 다음 주기에 재시도하되 연속 실패가 `ttl − every` 에 이르면 생성을 멈춥니다.
- 지표 `heymoa.analysis_run.lease_renewal{outcome=renewed|failed|lost|unconfirmed}` 와 갱신 간격 히스토그램(0 선등록). 임대 여유는 `ttl − 간격` 으로 읽어 따로 재지 않습니다.
- 롤링 공존은 인수 판정식(`claimed_until < DB now()`)이 양쪽 같아 안전합니다. 표로 적었고 통합 시험으로 봅니다. 2026-09-29 임대 ADR 은 superseded 로 바꾸고 새 ADR 을 더합니다.

일부러 안 하는 것
- SQS 가시성·연장 주기·한 판 기한 변경, 갱신을 루프 밖 스레드로 빼기, 알람 규칙.

브랜치는 APP-872 브랜치 위에 쌓습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-873",
  "uuid": "460341ae-fb27-4254-854b-579fcafdb871",
  "title": "분석 실행 임대 갱신 — 일꾼 사망 뒤 인수를 가시성 재노출 시각으로 당김",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-873/분석-실행-임대-갱신-일꾼-사망-뒤-인수를-가시성-재노출-시각으로-당김",
  "gitBranchName": "feature/app-873-분석-실행-임대-갱신-일꾼-사망-뒤-인수를-가시성",
  "createdAt": "2026-10-05T05:42:57.862Z",
  "updatedAt": "2026-10-05T23:35:43.531Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T08:38:26.821Z",
  "startedAt": "2026-10-05T05:53:03.343Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "4c32ef1b-1901-4f42-8bd3-59fbb1b8d9d7",
      "title": "[APP-873] 분석 실행 임대 갱신 — 일꾼 사망 뒤 인수를 가시성 재노출 시각으로 당김",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/252"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-05T05:42:57.862Z",
      "endedAt": "2026-10-05T05:53:03.370Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T05:53:03.370Z",
      "endedAt": "2026-10-05T08:38:26.840Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T08:38:26.840Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

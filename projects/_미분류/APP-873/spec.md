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

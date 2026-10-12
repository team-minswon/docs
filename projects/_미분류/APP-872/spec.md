# 분석 큐 가시성 연장·삭제 호출의 시한과 재시도, 인수·busy·연장 실패 지표

> 분석 SQS 소비자의 연장·삭제 호출에 시한과 재시도 상한을 두고, 연장 연속 실패를 세어 ERROR 로 알리며, 임대 인수·busy·`unclaim`·연장 실패·callback 재전송을 큐별 지표로 0 부터 센다. 끝나면 연장 호출이 botocore 기본값(최대 약 5분)에 매달리지 않고, 14일간 0건인 사건이 「없음」인지 「관측 못 함」인지 지표로 가려진다.

- 이슈: [APP-872](https://linear.app/minswon/issue/APP-872) — 선행 [APP-871](https://linear.app/minswon/issue/APP-871) · 후속 [APP-873](https://linear.app/minswon/issue/APP-873)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. server 와 주고받는 HTTP · SQS 형식은 그대로다
- 근거 계약·ADR: heymoa-ai `docs/decisions/2026-09-29-analysis-run-lease.md`(소유 토큰 · 임대 · DB 시계). SQS 가시성 120초 · maxReceive 20 은 큐 속성(운영 배경값)이고 이 설계가 바꾸지 않는다
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 `heymoa-ai origin/dev @ d678b735` + APP-871 브랜치 `fix/app-871/shutdown-owner-callback-resend @ b8557a61`(이 위에 쌓는다), 설계 검토 보고서 c2 §1-A(T2~T4) · §3 · §6(ii) A4

## 문제

코드로 확인한 사실이다(c2 §1-A T4, `queue_consumer.py` `_keep_invisible` · `adapters.py` `build_async_sqs_client`). 운영 발생 빈도는 미측정이다 — 연장 실패는 지표 없이 WARNING 로그뿐이고(c2 U1), 인수·busy 는 Loki 로그로만 0건을 봤다.

**연장·삭제 호출에 시한이 없다.** `AnalysisQueueConsumer` 는 `aioboto3.Session().client("sqs", region_name=…)` 를 설정 없이 열어, botocore 기본값(연결·읽기 각 60초, legacy 재시도 최대 5회)이 적용된다. 연장 호출 하나가 이론상 약 5분 매달릴 수 있다. 연장 루프는 직렬이라 한 번 매달리면 다음 연장이 없고, 가시성 120초가 지나 처리 중인 메시지가 다시 보인다. 다른 일꾼이 받아도 실행 임대에 막혀 busy 로 돌아가지만(c2 §2-B), 수신 횟수가 늘고 DLQ(20회)에 가까워진다.

**연장 연속 실패를 세지 않는다.** `_keep_invisible` 은 실패마다 WARNING 한 줄을 남기고 루프를 계속한다. 연속 3회(90초) 실패 뒤 4번째 호출은 이미 만료 뒤라 메시지가 재가시된 상태다. 이 상태를 ERROR 로 올리지 않아 알람이 없다.

**사건 지표가 없다.** 다음 다섯은 로그로만 보이거나(INFO·WARNING) 아예 안 보인다.

| 사건 | 지금 | 자리 |
|---|---|---|
| 임대 만료 인수(재시작·중단) | WARNING 로그 「끊긴 … 처음부터 다시 돌립니다」·「중단으로 종결했습니다」 | 두 실행 서비스 `_take_over` |
| busy 반환(임대가 남아 못 잡음) | INFO 로그 + `heymoa.queue.message{outcome=kept,reason=busy}` | `_take_over` → 소비자 `_process` |
| `unclaim` owner 일치·불일치 | APP-871 이 `heymoa.meeting_analysis.release{outcome}` · `heymoa.project_analysis.stage{stage=release}` 로 세기 시작 | `_release_after_shutdown` |
| 연장 실패 | WARNING 로그만 | `_keep_invisible` |
| callback 재전송(TERMINAL 재배달 · APP-871 의 본문 없음 재전송) | INFO 로그만 | `_execute` · `resend_archived` |

지표 계열이 첫 사건 때 생기면 Prometheus `increase()` 가 첫 표본을 기준점으로 삼아 그 사건을 놓친다(p1 §7-4 · p2 §2.5 실측). 14일간 0건이 「없음」인지 「관측 못 함」인지 가릴 수 없는 이유다.

**분석 시작·종결 로그에 `request_id` 가 없다.** 큐 메시지와 server 요청은 `request_id` 로 이어지는데 ai 로그는 `run_id` 만 남겨 서버 로그와 대조하려면 DB 를 봐야 한다(p1 §7-2).

## 설계

### 큐 호출 정책을 manifest 에 한 절로 둔다

`heymoa.yml` 에 `analysis_queue` 절을 더하고 `application/policies/runtime.py` 의 `AnalysisQueuePolicy` 가 읽는다. 지금 `queue_consumer.py` 모듈 상수로 박힌 가시성(`VISIBILITY_SECONDS`)과 연장 주기(`EXTEND_EVERY_SECONDS`)도 이 절로 옮긴다 — 값은 바꾸지 않고 자리만 옮긴다. 값은 정책 파일이 정본이고 여기 적지 않는다.

| 필드 | 뜻 |
|---|---|
| `visibility_seconds` · `extend_every_seconds` | 지금의 모듈 상수. 다음 이슈(APP-873)의 임대 불변식이 이 값과 대조해야 해서 정책으로 올린다 |
| `connect_timeout_seconds` · `read_timeout_seconds` · `max_attempts` | botocore `Config` 로 SQS 클라이언트에 건다. `max_attempts` 는 첫 시도를 포함한 상한이라 botocore 의 `total_max_attempts` 로 넘긴다(botocore 의 `max_attempts` 는 재시도 횟수다). 수신 long poll(`WAIT_SECONDS`) 보다 읽기 시한이 길어야 한다 — 짧으면 정상 long poll 이 시한에 걸린다 |
| `call_timeout_seconds` | 연장 호출 **한 번**(재시도 포함)의 상한. 소비자가 `anyio.fail_after` 로 감싼다. 연장 주기보다 짧아야 한다 |
| `extend_failures_before_alert` | 연장이 이만큼 연속 실패하면 ERROR 한 번. N 번째 실패는 N 번째 주기에 호출 상한만큼 매달린 뒤 확정되므로 `연장 주기 × 이 값 + 호출 상한` 이 가시성보다 짧아야 재가시 전에 알린다 |

불변식은 pydantic validator 로 기동 때 막는다: `call_timeout_seconds < extend_every_seconds`, `extend_every_seconds × extend_failures_before_alert + call_timeout_seconds < visibility_seconds`. `read_timeout_seconds > WAIT_SECONDS` 는 `WAIT_SECONDS` 가 소비자 모듈 상수라 소비자 생성자가 검사한다.

`build_async_sqs_client` 가 정책을 받아 `aiobotocore.config.AioConfig(connect_timeout, read_timeout, retries={"max_attempts", "mode": "standard"})` 를 클라이언트에 넘긴다. 삭제 호출은 이 클라이언트 설정만 받는다 — 지금의 종료 중 3초 상한(`RETURN_TIMEOUT_SECONDS`)은 그대로다.

### 연장 연속 실패를 세고 ERROR 로 알린다

`_keep_invisible` 이 연속 실패 횟수를 센다. 주기는 호출 시작 기준이다 — 호출에 걸린 시간을 빼고 기다려 매달린 만큼 다음 호출이 밀리지 않는다(밀리면 알림이 재가시 뒤로 넘어간다, 리뷰 1회차). 실패마다 WARNING(지금 문구 그대로)과 지표 `heymoa.queue.extend_failure{queue}` 를 더하고, 연속 실패가 `extend_failures_before_alert` 에 이르는 순간 ERROR 한 줄을 남긴다(`message_id` · `request_id` · 연속 횟수). 성공하면 0 으로 돌린다. 루프는 지금처럼 멈추지 않는다 — 메시지가 재가시돼도 실행 임대가 중복 수신을 막고, 호출이 회복되면 다시 숨긴다.

```mermaid
flowchart LR
    S[sleep extend_every] --> C{"change_message_visibility<br/>fail_after(call_timeout)"}
    C -->|성공| Z[연속 실패 0] --> S
    C -->|실패·시한| W[WARNING + extend_failure 카운터] --> N{연속 == alert?}
    N -->|예| E[ERROR 한 줄] --> S
    N -->|아니오| S
```

### 지표는 0 으로 먼저 등록한다

OTel 카운터는 `add(0, attributes)` 로 계열을 만든다. 기동 때 라벨 조합마다 한 번 부른다.

| 지표 | 라벨 | 어디서 | 0 선등록 |
|---|---|---|---|
| `heymoa.queue.message` | `queue` · `outcome=kept` · `reason=busy` | 이미 있음(소비자) | `QueueConsumerObserver.register_queue(queue)` 를 `AnalysisQueueConsumer` 생성자가 부른다 |
| `heymoa.queue.extend_failure` | `queue` | 신설(소비자 `_keep_invisible`) | 같은 자리 |
| `heymoa.analysis_run.event` | `analysis=meeting\|project` · `event=takeover_restart\|takeover_interrupt\|busy\|callback_resent` | 신설. 두 실행 서비스가 `report_event` 콜백으로 낸다. 자리는 `_take_over`(인수·busy) · `_execute` 의 TERMINAL 재배달 · `resend_archived`. 인수는 잠근 행이 아직 RUNNING 이었을 때만 센다 — 잠그기 전에 다른 태스크가 종결한 행은 `take_expired` 가 그대로 돌려주므로 재배달(`callback_resent`)이다(리뷰 1회차) | `AnalysisRunObserver(analysis)` 생성자가 `event` 네 값을 등록 |
| `heymoa.meeting_analysis.release` | `outcome` 네 값 | APP-871 신설 | `MeetingAnalysisObserver` 생성자가 네 값을 등록 |
| `heymoa.project_analysis.stage` | `purpose` × `stage=release` × (성공 `error_type=none` · 실패 `error_type=ProjectRunConflictError`) | APP-871 이 쓰는 기존 지표 | `ProjectAnalysisObserver` 생성자가 등록 |

큐 라벨은 소비자 지표는 큐 이름(`queue`), 실행 서비스 지표는 `analysis` 다 — 실행 서비스는 큐 이름을 모르고, HTTP 경로(`execute`)의 인수도 같은 자리에서 센다. `unclaim` 일치·불일치는 APP-871 의 지표를 그대로 쓰고 중복 정의하지 않는다. `busy` 는 소비자(`kept/busy`)와 실행 서비스(`event=busy`) 둘 다 세는데, 앞은 큐 메시지 단위이고 뒤는 실행 단위(HTTP 경로 포함)라 같은 수가 아닐 수 있다. 대시보드는 큐 지표를 본다.

### 분석 시작·종결 로그에 `request_id`

회의 `_run` 의 「회의 분석 실행 시작」과 `_log_regions` 의 「회의 분석 종결」, 프로젝트 `_run` 의 「프로젝트 분석 실행 시작」에 `request_id=` 를 더한다. 프로젝트는 종결 로그가 따로 없어 결과 보관 뒤 INFO 한 줄(「프로젝트 분석 종결」, `run_id` · `request_id` · 성패)을 더한다. 기존 필드 이름과 문구는 그대로 둔다 — 통합 시험과 대시보드가 문구로 찾는다.

### 롤링 배포 호환

큐 메시지 형식 · DB 칸 · 임대 판정식은 바뀌지 않는다. 옛 일꾼과 새 일꾼이 같은 큐를 나눠 받아도 서로의 메시지 처리에 영향이 없고, 되돌려도(새 → 옛) 지표 계열이 멈출 뿐이다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| botocore `Config` 하나로 끝내고 호출별 상한을 두지 않기 | 같은 클라이언트가 수신 long poll(20초)도 쓰므로 읽기 시한을 20초 아래로 내릴 수 없다. 연결 + 읽기 + 재시도가 연장 주기(30초)를 넘는다. 호출별 상한이 있어야 「한 번 시도 시한 < 연장 주기」가 선다 |
| 수신용과 연장·삭제용 SQS 클라이언트를 따로 열기 | 연결 풀 둘, 종료 때 닫을 것 둘. 호출별 상한 한 줄이 더 짧다 |
| 수신 long poll 을 줄여 읽기 시한을 같이 내리기 | EmptyReceive 폴링 비용이 늘고 이슈 범위(가시성·주기 불변) 밖이다 |
| 연장 연속 실패가 N 회면 처리를 중단(자기 실행 취소) | 연장 실패는 SQS 쪽 사정이고 실행 자체는 멀쩡할 수 있다. 중복 수신은 실행 임대가 막으므로(c2 §2-B) 알리기만 한다. 실행 중단은 임대 갱신 실패(APP-873)의 몫이다 |
| 가시성·연장 주기를 모듈 상수로 두고 시한만 정책으로 | APP-873 의 불변식 「임대 < 가시성 − 연장 주기」를 정책끼리 대조하려면 둘이 정책에 있어야 한다. 값이 두 층에 갈리면 한쪽만 늙는다 |
| 인수·busy·재전송을 기존 `MeetingAnalysisObserver` · `ProjectAnalysisObserver` 에 각각 더하기 | 두 lane 이 같은 사건을 다른 지표 이름·라벨로 내면 대시보드가 둘을 합쳐야 한다. 사건 하나에 지표 하나(`analysis` 라벨)가 읽기 쉽다. `release` 는 APP-871 이 이미 lane 별로 만들었으니 그대로 두고 선등록만 한다 |
| 지표 0 선등록 대신 Grafana 쪽에서 `increase()` 를 보정 | 첫 표본 손실은 수집 쪽 성질이라 질의로 못 메운다(p2 §2.5) |

## 범위 밖

- 임대 TTL 단축과 갱신: [APP-873](https://linear.app/minswon/issue/APP-873).
- busy 로 돌려보낼 때 가시성을 임대 잔여에 맞추는 변경: 이슈 「안 하는 것」. 갱신이 들어가면 인수 시각이 재가시 시각으로 정해져 필요가 없어지고, 낡은 receipt handle 의 동작(c2 U2)이 미확인이다.
- 알람 규칙·대시보드: 이슈 「안 하는 것」. ERROR 로그와 0 선등록 계열이 그 입력이다.
- `heymoa-ai` 큐(`NOTE_DELETED`, boto3 동기 클라이언트)의 시한: 다른 소비자(`SqsConsumer`)이고 연장이 없다. 손대지 않는다.
- 수신 long poll(`WAIT_SECONDS`) · 종료 되돌림 3초 상한(`RETURN_TIMEOUT_SECONDS`) · 종료 drain 90초: 바꾸지 않는다.

## 실패와 되돌리기

| 실패 | 감지 | 영향 · 복구 |
|---|---|---|
| 연장 호출이 시한에 걸림 | WARNING + `extend_failure` 카운터. 연속 N 회면 ERROR | 메시지는 가시성 만료 뒤 재가시 → 다른 일꾼이 받아 busy(임대가 막음). 호출이 회복되면 다음 주기에 다시 숨긴다. 지금과 같은 결과를 5분 대신 수 초 안에 확정 |
| 시한이 너무 짧아 정상 호출이 잘림 | 같은 카운터가 평시에도 오른다 | 정책 값을 올린다. 짧아서 잘려도 가시성 안에 다음 주기가 온다 |
| 정책 값이 불변식을 어김 | 기동 거부(`ValidationError`) | 배포가 뜨지 않는다. 값을 고쳐 다시 배포 |
| `AioConfig` 를 받지 않는 클라이언트(라이브러리 변경) | 기동 때 예외 | 되돌림 |
| 0 선등록 라벨이 실제 사건의 라벨과 어긋남 | 계열이 둘로 보인다(0 짜리와 실제) | 라벨 상수를 한 곳(관측 클래스)에 둬 어긋날 자리를 없앤다 |

되돌리기: 코드만 바뀌고 데이터 모양이 그대로라 이전 이미지로 돌리면 끝이다. 못 되돌리는 지점은 없다.

받는 위험(감독 결정): 연장 호출 상한을 두면 느린 SQS 에서 지금보다 일찍 재가시될 수 있다. 중복 수신은 실행 임대가 막으므로 손해는 수신 횟수와 busy 왕복이고, DLQ 20회에는 멀다.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] 가짜 SQS 의 연장 호출이 매달릴 때 `call_timeout_seconds` 안에 끊기고 WARNING + `extend_failure` 가 1 오르며 처리는 계속된다 — `tests/unit/infrastructure/test_analysis_queue_consumer.py`
- [ ] 연장이 `extend_failures_before_alert` 회 연속 실패하면 ERROR 가 정확히 한 번 남고, 성공 뒤 다시 실패하면 다시 센다 — 같은 파일
- [ ] `AnalysisQueuePolicy` 가 `call_timeout_seconds ≥ extend_every_seconds` 또는 `extend_every × alert ≥ visibility` 를 거절한다 — `tests/unit/application/policies/`
- [ ] SQS 클라이언트 설정이 정책의 연결·읽기 시한과 재시도 상한을 그대로 싣는다 — `tests/unit/infrastructure/test_container.py`
- [ ] 소비자를 만들기만 해도(메시지 0건) `heymoa.queue.message{kept,busy}` · `heymoa.queue.extend_failure` 가 그 큐 라벨로 0 이고, 관측 클래스를 만들기만 해도 `heymoa.analysis_run.event` 네 값 · `heymoa.meeting_analysis.release` 네 값 · 프로젝트 `stage=release` 가 0 으로 있다 — InMemoryMetricReader 단위 시험
- [ ] 임대 만료 인수(재시작·중단) · busy · TERMINAL 재배달 · 본문 없음 재전송이 각각 `heymoa.analysis_run.event` 를 1 올린다 — 두 lane 단위 시험
- [ ] 「회의 분석 실행 시작」·「회의 분석 종결」·「프로젝트 분석 실행 시작」·「프로젝트 분석 종결」 로그에 `request_id=` 가 있다 — 단위·통합 시험
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-ai PR #251, dev `4ba425b3`(2026-10-05). 브랜치 `feat/app-872/queue-call-timeouts-metrics` 는 APP-871 브랜치 위에 쌓았고 APP-871 이 dev 에 들어간 뒤 PR 을 열었다. plan 과 교차 리뷰 기록은 ai 저장소 `docs/issues/APP-872-queue-call-timeouts-metrics/{plan,review}.md`.
- 구현 중 달라진 것 셋(codex 교차 리뷰 1회차 P2 세 건 수용)은 위 설계에 이미 반영했다. botocore `max_attempts` 는 첫 시도를 뺀 재시도 횟수라 정책의 `max_attempts` 를 `total_max_attempts` 로 넘긴다. 연장 주기는 호출 시작 기준으로 고정하고 알림 불변식에 호출 상한을 더한다(`연장 주기 × 알림 횟수 + 호출 상한 < 가시성`, 안 더하면 셋째 실패 확정이 재가시와 겹쳤다). 인수 사건은 잠근 행이 아직 RUNNING 이었을 때만 센다(잠그기 전에 다른 태스크가 종결한 행은 `callback_resent`). 2회차는 전체 범위 P1·P2 없음.
- 검증: ruff·mypy·import-linter 통과, `tests/unit` 3,757건 통과, 관련 통합 137건 통과. 5건 실패는 `test_task_definitions.py`(BSD sed 비호환)이고 이전부터다. 전체 pytest 를 한 번에 돌리면 다른 세션의 pytest 와 시험 DB 를 같이 써서 시간 초과가 나 단위와 통합으로 나눠 돌렸다.
- 미확인: 이슈 종료(2026-10-05) 시점에는 배포 전이라 운영 동작을 확인하지 못했다. 이후 ai Deploy run 37282244962(SHA `de02d341`, td `heymoa-ai:49`, 2026-10-05)부터 운영에 나갔다(워크플로 기록). 운영 동작 확인은 이슈에 기록되지 않았다.

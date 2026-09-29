# 회의 분석 큐가 몰리거나 배포가 겹쳐도 요청이 버려지지 않게

> 큐가 밀려도 프로젝트 분석은 자리 하나를 늘 얻고, 배포가 연달아 와도 요청이 DLQ 로 조용히 사라지지 않는다. 화면이 「분석 실패」로 본 요청은 ai 가 돌리지 않는다. 받기가 오래 막히면 Slack 으로 안다.

- 이슈: [APP-756](https://linear.app/minswon/issue/APP-756)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-ai(A·B·C·E) · heymoa-server(D) · 인프라(B, `maxReceiveCount`)
- 계약 변경: 있음 — 내부 `GET /internal/v1/meeting-analyses/{requestId}` 가 404 를 주는 조건이 는다. 응답 모양·코드는 그대로(`openapi3-server.yml` 설명만)
- 근거: [slo.md](../../docs/slo.md) 「회의 분석」 — A1 접수한 요청은 끝나거나 「분석 실패」로 보인다 · A2 본문은 큐·로그에 없다 · 대기 p95 ≤ 5분 · 상한 12분. 선행 [APP-751](../APP-751/spec.md) · [APP-752](../APP-752/spec.md)
- 읽은 문서: docs `origin/main @ a94d2ac`, server `fix/app-756/stale-analysis-request @ 38b5d2d4`, ai `fix/app-756/analysis-queue-defense @ 3a86d5f1`
- 구현: heymoa-ai PR #194 (머지 `b0dffb36`) · heymoa-server PR #299 (머지 `82bd2e93`)

## 문제

751·752 운영 반영 뒤(2026-09-29) 사이드이펙트 검토에서 나온 다섯.

| # | 무엇이 새나 | 깨는 기준 |
|---|---|---|
| A | 소비자가 long poll 전에 공유 자리(프로세스당 5)를 잡는다. anyio `CapacityLimiter` 는 풀린 자리를 기다리는 쪽에 곧바로 넘기므로, 큐가 밀리면 HTTP 프로젝트 분석의 `acquire_nowait` 가 늘 실패해 run 이 `ACCEPTED` 로 버려진다(751 전에는 없음). 한가할 때도 long poll 이 자리 하나를 쥔다 | 프로젝트 분석의 A1 |
| B | 잠금에 막힌 중복 수신·정상 종료 되돌리기·배포 중 경로 없음 404 도 SQS 받기 횟수(5)를 쓴다. 배포 두 번이면 DLQ 로 가고, DLQ 는 읽는 이가 없다 | A1 |
| C | SIGTERM 뒤 채팅 턴 드레인 동안 소비자가 새 분석을 시작했다 끊긴다(LLM 두 번). 받기 도중 취소되면 고아 스레드가 받은 메시지를 120초 가리고 종료가 최대 20초 늦어진다 | 비용 · 대기 p95 |
| D | 12분 넘어 「분석 실패」로 보인 요청도 ai 가 끝까지 돌리고, 재요청이 하나 더 쌓인다. 밀릴수록 일이 두 배 | 대기 p95 · 비용 |
| E | 받기 실패는 첫 번만 WARN, 이후 DEBUG. IAM·큐 설정이 틀어져 분석이 전부 멈춰도 Slack 알림이 없다 | 「다 막지 말고 실패는 알린다」 |

## 설계

### A. 큐 몫은 전체−1, 자리는 받은 뒤 잡는다 (ai)

- `LimitedSingleFlight.queue_turn()` 이 **큐 몫(전체−1)** 안에서 빈 자리가 날 때까지 기다리되 자리는 쥐지 않는다. 메시지를 받은 뒤 `take()` 로 기다리지 않고 자리를 잡는다.
- 받은 사이 프로젝트 분석이 자리를 채웠으면 메시지를 숨겨 두지 않고 곧바로 가시성 0 으로 되돌린다. 다음 받기는 자리가 날 때까지 기다리므로 되돌림이 바쁘게 돌지 않는다.
- `reserve()` 는 지웠다(부르던 곳은 소비자 하나).
- **대당 동시 회의 분석이 5 → 4 로 준다**(큐 몫 = 전체 5 − 1). 태스크 둘이면 10 → 8. 남은 한 자리는 프로젝트 분석 몫이다. 프로젝트 분석·HTTP 접수의 `claim()` 은 바뀌지 않았다.

### B. 받기 횟수 (ai · 인프라)

- 받을 때 `AttributeNames=['ApproximateReceiveCount']` 를 요청하고, 10 이상이면 메시지마다 한 번 ERROR 「회의 분석 요청이 여러 번 되돌아와 곧 DLQ 로 갈 수 있습니다: request_id=… receive_count=…」. 본문은 싣지 않는다.
- 큐의 `maxReceiveCount` 는 5 → 20 으로 올린다(인프라, PR 밖). 독 메시지는 앱의 `restarted` 한 번(APP-751)이 막는다.

### C. 종료 순서 (ai)

- lifespan 이 `turns.drain()` 전에 `services.stop_intake()` 를 부르고, 컨테이너가 여기에 분석 큐 소비자의 `stop()` 을 꽂는다. `stop()` 뒤에는 새 `receive_message` 를 부르지 않고, 받던 long poll 은 버린다.
- long poll 은 **데몬 스레드**에서 기다린다. 기본 실행기 스레드일 때는 종료가 합류를 기다려 버린 poll 이 종료를 최대 20초 붙잡았다. `_return_now`(되돌림)도 데몬 스레드에서 부른다.
- 버린 poll 에 늦게 도착한 메시지는 곧바로 가시성 0. 되돌리는 쪽은 `_Receipt` 가 받는 스레드와 취소된 쪽 중 한 번만 정한다.
- 처리 중인 분석은 끝나길 기다린다. 멈춘 뒤 `DRAIN_SECONDS=90` 을 넘기면 소비자가 스스로 취소하고 메시지를 지우지 않고 가시성 0 으로 되돌린다. 상한은 턴 드레인과 같은 때(`stop_intake`) 시작해 ECS stopTimeout 120초 안에 끝난다. 나머지 배경 작업은 그동안 끈다.

### D. 화면이 실패로 본 요청은 본문을 주지 않는다 (server)

```mermaid
flowchart TD
    Q["ai: 큐에서 requestId 수신"] --> G["GET /internal/v1/meeting-analyses/{id}"]
    G --> E{"행 있음?"}
    E -- 없음 --> N404["404 MEETING_ANALYSIS_REQUEST_NOT_FOUND<br/>ai 가 INFO 로 지움"]
    E -- 있음 --> L{"노트의 최신 요청?"}
    L -- 아님 --> N404
    L -- 최신 --> T{"statusOf(request) == ANALYSIS_FAILED?"}
    T -- 예 --> N404
    T -- 아니오 --> B["200 보관 본문 그대로"]
```

- 요청 행 하나의 판정을 `ReadMeetingAnalysisFlowHandler.statusOf(request)` 로 모았다. 흐름 상태와 본문 되받기가 이 한 함수를 쓰므로 「화면은 실패인데 ai 는 돈다」가 생기지 않는다. 실패는 상한(`analysis.request-timeout` PT12M) 넘김(`MeetingAnalysisRequest.expired(timeout, now)`, 같은 `Clock` 빈) · RELATIONS 실패 콜백 · 계약 위반 거절(`rejectedAt`)이다. 상한과 정확히 같은 시각은 양쪽 다 아직 분석 중이다.
- 최신이 아니면(같은 노트의 새 요청에 밀림) 상한 안이어도 404.
- ai 는 바꿀 것이 없다. `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 는 이미 `HttpMeetingAnalysisRequests.fetch → None` → 메시지 삭제다(APP-751).
- 늦은 콜백: 밀린 요청의 콜백은 받아 그 행에 저장하지만 검토본은 최신일 때만 만든다(`ReceiveMeetingAnalysisCallbackService`). 상한만 넘긴 최신 요청의 콜백은 받아서 `ANALYSIS_FAILED → REVIEWABLE` 로 살아난다 — 회복이라 그대로 둔다.

### E. 오래 막힌 받기는 알린다 (ai)

- 받기 실패는 처음 WARN, 이후 DEBUG(그대로). 이어서 5분 이상 실패하면 ERROR 한 번, 회복하면 INFO(전에는 WARN). 시계는 주입한다.
- 같은 바닥을 쓰는 `NOTE_DELETED` 소비자에도 똑같이 적용된다(데몬 스레드 받기 · `AttributeNames` · 5분 ERROR · 버린 poll 되돌림). 그쪽 롤에 `ChangeMessageVisibility` 가 없으면 WARN 한 줄 뒤 가시성 만료로 다시 받을 뿐이다. `stop_intake` 에는 걸지 않았다.

## 기준 방어표

| 기준 | 막는 코드 | 시험 |
|---|---|---|
| **A1** 접수된 요청은 끝나거나 「분석 실패」로 보인다 (ai) | `queue_turn()`·`take()`(프로젝트 분석 자리 보장, 받은 뒤 자리 없으면 곧바로 되돌림) · `_process` 취소 시 `_return_now` · `_receive` 의 `_Receipt`(버린 poll 메시지 되돌림) · `_alert_redelivered`(DLQ 전 ERROR) · `_report_failure`(5분 ERROR) | `test_큐가_밀려_있어도_프로젝트_분석은_자리_하나를_얻습니다` · `test_빈_long_poll_은_공유_자리를_쥐지_않습니다` · `test_받은_뒤_자리가_없으면_곧바로_되돌리고_자리가_날_때까지_받지_않습니다` · `test_도중에_꺼지면_지우지_않아_메시지가_다시_나타납니다` · `test_멈추면_받던_long_poll_을_버리고_늦게_온_메시지는_곧바로_되돌립니다[stop/cancel]` · `test_멈춰도_처리_중인_분석은_끝내고_지웁니다` |
| **A1** ai 가 버리는 요청은 화면에서 이미 실패다 (server) | 404 조건이 흐름 상태의 `ANALYSIS_FAILED` 와 같은 판정(`statusOf`, 최신 행 비교) | `GetMeetingAnalysisRequestBodyServiceTest` 「상한과 정확히 같은 시각에는 … 본문을 준다」·「상한을 넘기면 404 다」 ↔ `ReadMeetingAnalysisFlowHandlerTest` 「상한까지는 분석 중」·「상한을 넘으면 분석 실패」(같은 경계값) · `InternalMeetingAnalysisControllerApiTest` 「최신 요청의 RELATIONS 가 실패한 콜백을 받았으면 본문은 404다」·「최신 요청의 콜백을 계약 위반으로 거절했으면 본문은 404다」 |
| **A2** 본문·전사가 큐·로그에 없다 | 메시지는 ID 만(기존) · `_request_id()` 로 요청 ID 만 로그에 | `test_받기_횟수가_10_이상이면_요청마다_ERROR_를_한_번_남깁니다`(로그에 noteId 없음) |
| **대기 p95 ≤ 5분** (server 상한 12분) | 받기 전에 빈 자리를 기다리고 받은 즉시 처리 — 받은 메시지가 보이지 않게 대기하지 않는다. 큐 몫 전체−1(대당 4) | `test_자리를_먼저_잡고_한_개씩_long_poll_로_받습니다` · `test_자리가_없으면_받지_않고_큐에서_기다리게_둡니다` · `test_큐_몫은_전체보다_하나_적습니다` |
| **비용** LLM 을 두 번 돌리지 않는다 (ai) | `take()` 가 넘기는 내부 잠금(`PgSingleFlight`) 안에서만 실행 · `_keep_invisible` 30초마다 120초 연장 · 잠금에 막힌 중복은 남김 | `test_처리기는_자리를_다시_세지_않는_잠금을_받습니다` · `test_처리기가_참일_때만_지웁니다[잠금에_막혔다]` · `test_처리하는_동안_30초마다_가시성을_120초로_늘립니다` · `test_받은_뒤_잡은_자리는_세고_안의_잠금은_자리를_다시_세지_않습니다` |
| **비용** 밀리거나 만료된 요청을 돌리지 않는다 (server) | `GetMeetingAnalysisRequestBodyService` — 최신이 아니면 404, `statusOf == ANALYSIS_FAILED` 면 404 | `GetMeetingAnalysisRequestBodyServiceTest` 「새 요청에 밀렸으면 상한 안이어도 404 다」 · `InternalMeetingAnalysisControllerApiTest` 「같은 노트에 새 요청이 보관되면 옛 요청 본문은 404이고 새 요청 본문은 준다」(진짜 DB) |
| 최신·상한 안 요청은 그대로 돈다 (server) | 같은 서비스의 통과 경로 | 「최신이고 상한 안이면 보관한 본문을 그대로 준다」 · 기존 「보관한 요청 본문을 한 글자도 바꾸지 않고 돌려준다」 |
| **알림** 다 막지 않되 실패는 알린다 (ERROR → Slack) | `_report_failure`(5분 연속 ERROR 1회, 회복 INFO) · `_alert_redelivered`(받기 10회 이상 ERROR 1회) | `test_받기가_5분_넘게_이어서_실패하면_ERROR_를_한_번_남기고_회복은_INFO_로_남깁니다` · `test_5분이_안_된_실패는_ERROR_를_내지_않습니다` · `test_받기_횟수가_10_이상이면_요청마다_ERROR_를_한_번_남깁니다` |
| **종료 순서** | `create_app` lifespan: `stop_intake()` → `turns.drain()` → 컨테이너 정리. 처리 중 분석은 `DRAIN_SECONDS=90` 까지 | `test_꺼질_때_큐_받기를_먼저_멈추고_도는_턴을_기다립니다` · `test_꺼질_때_채팅_턴이_없어도_처리_중인_회의_분석을_마치고_나머지를_끈다` · `test_멈춘_뒤_상한을_넘긴_분석은_취소하고_곧바로_되돌립니다` |

## 범위 밖

- ai 가 상한 직전에 본문을 받아 이미 돌기 시작한 실행을 멈추기. 그 사이 재요청이 오면 LLM 은 두 번 돈다
- 성공 콜백을 받은 최신 요청(`REVIEWABLE`)의 중복 큐 메시지. 여전히 200 이라 LLM 을 한 번 더 돈다. 흐름이 실패로 보지 않아 이번 원칙 밖이다
- 옛 요청 콜백과 재요청이 몇 ms 안에 겹칠 때 옛 결과로 검토본이 먼저 생기는 틈(콜백 경로가 노트를 잠그지 않음). 이 변경이 만든 틈이 아니고 창은 좁아졌다
- 최신 판정이 앱이 매긴 `created_at` 순이라 태스크 시계 차(ms)로 새 요청이 밀린 것으로 보일 수 있다. 재요청 간격(초)보다 작고 흐름 상태도 같은 순서를 써 화면과는 어긋나지 않는다. `ponytail:` 주석으로 남김
- 자리 수·오토스케일 조정
- ai 404 로그 문구(「server 에 없는 회의 분석 요청이라 지웁니다」)를 「없거나 버려진」으로 고치기

## 실패와 되돌리기

- 감지: 아래 「신호」.
- 되돌리기: ai·server 각각 이전 판으로. 스키마 변경 없음. server 를 되돌리면 밀린·만료 요청을 다시 돌 뿐 잃지 않는다. 롤링 배포 중 옛 server 태스크도 같다.
- 배포 순서: 어느 쪽 먼저도 된다. `maxReceiveCount` 는 ai 배포 전에 올리는 편이 B 의 창을 줄인다.

## 신호

| 신호 | 어디 | 판정 |
|---|---|---|
| 「회의 분석 요청이 여러 번 되돌아와 곧 DLQ 로 갈 수 있습니다」 ERROR | Loki ai → #alert | 0. 뜨면 그 요청 ID 로 조사 |
| 「큐 수신이 5분 넘게 이어서 실패합니다」 ERROR · 「큐 수신이 회복했습니다」 INFO | Loki ai → #alert | 0 |
| 「받은 사이 분석 자리가 차서 곧바로 되돌립니다」 INFO | Loki ai | 프로젝트 분석과 겹칠 때만 |
| 「종료 상한 안에 못 끝낸 회의 분석을 취소하고 되돌립니다」 WARN | Loki ai | 배포 때 드묾 |
| 「server 에 없는 회의 분석 요청이라 지웁니다」 INFO | Loki ai | 밀림·만료·지운 노트. 늘면 큐가 12분 넘게 밀린 것 |
| `heymoa-meeting-analysis-dlq` 깊이 | CloudWatch | 0 |
| `AnalysisCapacityObserver.report_claim` | ai 지표 | 큐의 `take()` 도 센다. 되돌림은 `False` |

## 시험 계획

| 단 | 무엇 |
|---|---|
| 단위·통합 ai(먼저 빨강) | 위 방어표의 ai 시험. `pytest` 3,303 통과·1 xfail(단위 2,896 · 통합 407), 리뷰 반영 뒤 단위 2,898 · 통합 407. 통합 DB 는 별도 compose 프로젝트 `heymoa-ai-test-app756`, 포트 55756, `TEST_DATABASE_URL` |
| 단위·통합 server(먼저 빨강) | 생성자 인자만 더한 상태에서 8건 중 3건 실패 확인 뒤 구현. 검토 반영 ApiTest 둘은 `Expected 404 but was 200` → 통과 |
| 운영 | 동시 12노트 종료 판을 **프로젝트 분석 요청과 함께** 돌려 둘 다 결과. 판 도중 ai 배포 두 번 연달아 → DLQ 0 · 12/12 결과 |

## 열린 질문

- ~~`maxReceiveCount` 5 → 20 적용 여부~~ — 적용됨. APP-760 lab 커밋 `52dc760` 이 운영 큐 속성을 읽어 lab 을 maxReceiveCount 20 으로 맞췄다(2026-09-29). 적용 시각은 확인 못 함.

## 성공 기준

- [x] 각 항목 단위(먼저 빨강) · ai verify(`ruff`·`mypy`·`lint-imports`·`pytest`) 통과 — 단위 2,898 · 통합 407
- [x] server `./gradlew spotlessCheck build` 통과 — 2,255건 실패 0, `openapi3` 74경로
- [x] 기준 방어표(기준 → 막는 코드 → 시험)를 spec 에 — 위
- [x] 인프라 `maxReceiveCount` 5 → 20 — 운영 값 20(APP-760 이 읽은 값)
- [x] `openapi3-server.yml` 미러: `GET /internal/v1/meeting-analyses/{requestId}` 설명에 새 404 조건 — docs#124 `6aa4ed8`
- [ ] 운영: 12노트 판 + 프로젝트 분석 동시, 판 도중 ai 배포 두 번 → DLQ 0 · 12/12 결과 — 대신 12노트 판 도중 ai 태스크 하나 stop-task 한 번: 12/12 · DLQ 0(아래 구현 기록). 프로젝트 분석 동시·배포 두 번 판은 하지 않았다

## 구현 기록

- 운영 반영: ai `b0dffb36` ai:32 2026-09-29 20:00 KST, server `82bd2e93` 는 dev `aba32cd9` 로 td:61 20:13:49 KST.
- codex 재검토 세 차례, 지적 고침. 받아들인 것(드물고 피해 작음): 성공한 요청의 중복 메시지로 LLM 한 번 더 · 인스턴스 시계 차 · 종료 직전 결과를 보낸 뒤 색인 중 90초 상한.
- 운영 12노트 판: 20:00:47 동시 종료 → 처리 8 · 대기 4(대당 4 자리) → 20:01:18 ai 태스크 하나 stop-task(SIGTERM). 멈춘 태스크는 돌던 분석 2건을 끝까지 마치고 66초에 내려갔다(90초 상한 안). 12/12 종결(40~131초), 요청마다 run 하나, 큐 대기 최대 74.6초, DLQ 0.
- 상한 되돌림 경로(90초 넘김 → 가시성 0)는 운영에서 일어나지 않았다 — 단위 시험만.
- lab(옛 ai 코드)에서 SIGTERM 되돌림 뒤 다른 대기 자리가 받아 간 채 죽어 120초 지연(추정). ai#194(받기 먼저 멈춤)로 막히는지 lab 재확인은 기록이 없다.

| 값 | 어디 | 근거 |
|---|---|---|
| `maxReceiveCount` | `heymoa-meeting-analysis` 20 | APP-760 lab `52dc760` 이 운영 값을 읽어 맞춤 |
| 가시성 | 120초, 처리 중 30초마다 연장 | APP-751 |
| 대당 큐 몫 | 전체(5) − 1 = 4 | 설계 A |
| 드레인 상한 | `DRAIN_SECONDS=90` | 설계 C |
| 종료 상한 | ECS `stopTimeout` 120초 | 설계 C |
| 받기 실패 ERROR | 5분 | 설계 E |
| 받기 횟수 ERROR | `ApproximateReceiveCount` ≥ 10 | 설계 B |

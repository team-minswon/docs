# 회의 분석을 큐에서 자리가 날 때만 꺼내 처리

> 분석 자리가 차도 요청이 조용히 머무르지 않는다. ai 는 자리가 날 때만 큐에서 꺼내고, 도중에 죽으면 메시지가 다시 나타나 다른 태스크가 받는다.

- 이슈: [APP-751](https://linear.app/minswon/issue/APP-751)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-ai (server 쪽 발행·되묻기는 APP-752)
- 계약 변경: 있음 — SQS 큐 하나, 메시지 봉투, server 내부 GET 하나. 모양은 아래 「계약」이 정본이고 server 가 APP-752 에서 만든다
- 근거: [slo.md](../../docs/slo.md) 회의 분석 A1·A2, 대기 p95 ≤ 5분(임시). 순서 ⑤ — APP-711 이 세운 ai 소비자 위
- 구현: heymoa-ai PR #191 (머지 `08dd31c5`) · #192 (`c2ef9a4a`) · #193 (`eb91800f`, 옛 HTTP 접수 제거)

## 문제

| 무엇 | 사실(코드 확인) | 깨는 기준 |
|---|---|---|
| 자리 부족 | `LimitedSingleFlight.claim` 이 자리가 없으면 곧바로 `False`. run 은 `ACCEPTED` 로 남고 결과를 안 보낸다. server 는 다시 안 보내 7분 뒤 「분석 실패」 | A1 |
| ai 배포 | `BackgroundTasks` 안의 실행이 죽으면 run 이 `RUNNING` 으로 남고, 같은 요청이 다시 와야 `EXECUTION_INTERRUPTED` 로 닫힌다. 다시 오지 않는다 | A1 |
| 계측 | 「회의 분석 실행 시작」 줄이 `run_id` 만 싣는다 | SLI ① 을 못 잰다 |

30일 Loki: 실행 시작 78 · 자리 부족 9, 9건 모두 실행 안 됨(09-28 12노트 시험).

## 계약

| 무엇 | 값 |
|---|---|
| 큐 | `heymoa-meeting-analysis`, DLQ `heymoa-meeting-analysis-dlq`, maxReceiveCount 5, 기본 가시성 120초, long poll 20초 |
| 메시지 본문 | server 아웃박스 봉투 `{eventId, eventType: "MEETING_ANALYSIS_REQUESTED", aggregateId: <requestId>, payload: {requestId, noteId, requestedAt}}`. `requestedAt` 은 시간대 있는 ISO-8601. **전사는 싣지 않는다** |
| 본문 되묻기 | `GET {server}/internal/v1/meeting-analyses/{requestId}`, 헤더 `X-Internal-Token`. 200 이면 지금 `POST /internal/v1/meeting-analyses` 로 보내던 본문 그대로. 404 면 요청이나 노트가 사라진 것 |
| 결과 | 지금 그대로 HTTP callback |
| ai 설정 | `ANALYSIS_CONSUMER_ENABLED`(기본 false, 운영 태스크 정의에서 true) · `ANALYSIS_QUEUE_NAME`(기본 `heymoa-meeting-analysis`) |

## 설계

```mermaid
sequenceDiagram
    participant Q as 분석 큐
    participant A as ai 소비자
    participant S as server
    A->>A: 자리 잡기(없으면 기다림)
    A->>Q: ReceiveMessage(1개, 20초)
    Note over A,Q: 빈 응답이면 자리 반환
    A->>S: GET /internal/v1/meeting-analyses/{requestId}
    loop 30초마다
        A->>Q: 가시성 120초
    end
    A->>S: 결과 callback
    A->>Q: callback 성공 뒤에만 DeleteMessage
```

- **자리를 먼저 잡고 받는다.** 회의·프로젝트 분석이 나눠 쓰는 같은 `LimitedSingleFlight` 에서 기다려 잡는다(`reserve`). 받은 메시지는 그 자리 안에서 잠금만 잡아 자리를 두 번 세지 않는다. 받는 루프는 하나라 long poll 동안 쥐는 자리는 하나다.
- **지우는 때는 결과를 보낸 뒤뿐.** callback 실패·잠금에 막힘·예외는 남긴다 → 다시 나타남 → 5회 뒤 DLQ.

| 받은 요청의 상태 | 동작 |
|---|---|
| 새 요청 | 생성 → callback → 삭제 |
| 같은 요청을 다른 쪽이 도는 중 | 잠금에 막혀 남김(INFO) |
| `TERMINAL` | 보관 결과를 다시 보내고 삭제 |
| 끊긴 `RUNNING` | 부분 결과를 버리고 처음부터 한 번 다시(`meeting_analysis_runs.restarted`). 두 번째로 끊기면 지금처럼 `EXECUTION_INTERRUPTED` 로 종결·전달 |
| 우리 종료(SIGTERM)로 취소됨 | run 을 새 접수로 되돌리고(`restarted` 그대로) 가시성 0 으로 곧바로 다시 받게 한다. 재시작 한 번은 크래시 몫이라 쓰지 않는다 — 배포가 연달아 와도 실패로 굳지 않는다. 둘 다 3초 상한, 실패하면 WARN 후 위 「끊긴 `RUNNING`」으로 물러선다 |
| server 404 + `error.code == MEETING_ANALYSIS_REQUEST_NOT_FOUND` · 지운 노트 | INFO 후 삭제 |
| 그 밖의 404(다른 코드·HTML·빈 본문 — 롤링 배포 중 경로 없는 옛 server) | status·code 만 WARN, 남김 → 가시성 120초 × 5회 ≈ 10분 안에 다시 받는다 |
| 봉투·payload 모양이 틀림 | 남김 → DLQ |

- **HTTP 접수는 롤아웃 동안 남긴다.** ai 가 먼저 나가 둘 다 받고, APP-752 로 server 가 큐로 옮겨 간 뒤 지운다. HTTP 경로의 끊긴 `RUNNING` 은 지금처럼 중단 종결이다.
- 본문(전사)은 큐·DLQ·로그에 없다. 소비자는 `error_type` 만 남긴다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 자리 수만큼 받는 루프를 둔다 | 한가할 때 루프들이 long poll 로 자리를 다 쥐어 HTTP 프로젝트 분석이 늘 「자리 부족」이 된다 |
| 받은 뒤 자리를 본다 | 자리가 없으면 도로 놓아야 하고, 그동안 다른 태스크가 못 받는다 |
| 메시지에 본문을 싣는다 | A2. 전사가 큐·DLQ 에 남는다. SQS 256KB 한도도 있다 |
| `ApproximateReceiveCount` 로 재시작 한 번을 센다 | 잠금에 막힌 수신도 센다. run 행의 열이 정확하다 |

## 범위 밖

- 결과를 큐로 돌려보내기
- 프로젝트 분석의 큐 이전(같은 자리를 쓰지만 HTTP 로 남는다)
- 자리 수·오토스케일 조정

## 실패와 되돌리기

- 감지: 아래 신호. 큐가 없거나 권한이 없으면 「큐 수신에 실패했습니다: queue=heymoa-meeting-analysis」 WARN 한 번, 회복하면 WARN 한 번.
- 되돌리기: `ANALYSIS_CONSUMER_ENABLED=false` 로 다시 배포하면 HTTP 접수만 남는다(server 가 큐로 옮겨 가기 전까지). 마이그레이션 0019 는 열 하나 추가라 그대로 둬도 된다.

## 신호

| 신호 | 어디 | 판정 |
|---|---|---|
| `queued_ms` | ai 「회의 분석 실행 시작: run_id=… queued_ms=…」. HTTP 경로는 `-` | SLI ① p95 ≤ 5분(임시) |
| 결과 전달 | ai 「회의 분석 결과 전달 완료」 | 받은 요청마다 한 줄 |
| 재시작 | ai 「끊긴 회의 분석을 처음부터 다시 돌립니다」(WARN) · 「회의 분석 중단 종결」(WARN) | 배포 때만 |
| 잠금에 막힘 | ai 「다른 쪽이 처리 중이라 남깁니다」(INFO) | 중복 수신 |
| 되묻기 404 | ai 「server 에 없는 회의 분석 요청이라 지웁니다」(INFO) | 삭제된 노트 |
| 처리 실패 | ai 「큐 메시지 처리에 실패해 남깁니다」(WARN) | 0 에 가깝게 |
| 가시성 연장 실패 | ai 「큐 메시지 가시성을 못 늘렸습니다」(WARN) | 0 |
| 쌓인 요청 | SQS `ApproximateNumberOfMessagesVisible` | 자리보다 몰리면 오르고 곧 내려온다 |
| 가장 오래 기다린 요청 | SQS `ApproximateAgeOfOldestMessage` | 5분(임시) 아래 |
| DLQ 깊이 | `heymoa-meeting-analysis-dlq` `ApproximateNumberOfMessagesVisible` | 0. 1 이상이면 조사 |

## 시험 계획

| 단 | 무엇 |
|---|---|
| 단위 | 자리를 잡은 뒤에만 받는다(한 개·20초) · 자리가 없으면 안 받는다 · 빈 응답이면 자리 반환 · 참일 때만 삭제(거짓·예외는 남김) · 30초마다 120초 연장, 연장 실패해도 처리 계속 · 도중 취소면 안 지우고 자리 반환 · 되묻기 404 · 지운 노트 · 모양 틀린 payload · 되물은 본문의 요청 ID 불일치 · 본문을 HTTP 와 같은 스키마·출처 검사로 읽기 · `restart` 한 번만. 가짜 long poll 은 정말 기다리고, 시계·sleep 은 주입 |
| 통합(DB) | 새 요청 생성·전달·`queued_ms` · 잠금에 막힘 · `TERMINAL` 재전달 · 끊긴 `RUNNING` 처음부터 · 두 번째 끊김은 중단 종결 · callback 실패는 예외 · HTTP 경로의 끊긴 실행은 지금처럼 중단 종결 |
| lab | 자리를 2로 줄이고 노트 8개를 동시에 종료 → 8개 모두 결과(기준 코드에서 일부 `ACCEPTED` 로 남는 것을 먼저 재현). ministack SQS |
| 배포 중 | 동시 12노트 판을 걸고 ai `force-new-deployment` → 도는 요청이 다른 태스크에서 다시 돌아 결과가 난다(「처음부터 다시」 줄) |
| 배포 뒤 | 위 신호 표로 판정. DLQ 0, `ApproximateAgeOfOldestMessage` 5분 아래, 로그에 본문 없음 |

## 열린 질문

- `queued_ms` 는 로그 키를 기존 줄(`lag_ms`)처럼 snake_case 로 쓴다. SLI 이름 `queuedMs` 와 같은 값이다.

## 성공 기준

- [x] 단위·통합 시험(먼저 빨강) 통과, verify(`ruff`·`mypy`·`lint-imports`·`pytest`) 통과, 시계에 고정한 시험 없음 — 단위 2,885 · 통합 407 통과. codex 검토 지적 둘 고침: 정상 종료가 재시작 예산을 쓰던 것, 롤링 배포 중 404 유실(`MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 메시지를 지운다)
- [ ] lab 에서 자리 2·노트 8개 동시 종료 → 8개 모두 결과 — 대신 운영 12노트 판(09-29 18:49:02 동시 종료, 자리 10 = 태스크당 5 × 2)에서 넘친 2건이 큐에서 기다렸다가 결과, 12/12. 넘친 요청은 자리가 빈 지 0.16초 뒤 시작
- [ ] 분석 중 ai 태스크를 내리면 그 요청이 다른 태스크에서 다시 돌아 결과가 난다 — 대신 통합 시험: 연속 두 번 종료해도 결과가 나고, 크래시 재시작은 한 번. 운영에서 태스크를 내리는 판은 후속
- [x] 요청 본문(전사)이 큐·DLQ·로그에 실리지 않는다 — 운영 12노트 판에서 메시지·로그에 전사 없음
- [x] 배포 뒤 DLQ 0, `queued_ms` p95 ≤ 5분(임시) — ai:31(09-29 18:22) 운영 12노트 판: 큐·DLQ 0, ERROR 0, `queued_ms` 10건 0.6–5.2초 · 넘친 2건 49.5 · 51.3초, p95 ≈ 51초. ai CPU 최고 39%
- [x] APP-752 뒤 HTTP 접수 경로 제거 — ai#193 `eb91800f`, deploy 2026-09-29 20:31 KST 성공. 계약 미러 docs#124(`openapi3-ai.yml` 에서 뺌)

## 구현 기록

### 이 spec (APP-751)

- 인프라 2026-09-29 17:41 KST: 큐 `heymoa-meeting-analysis`(가시성 120초, maxReceiveCount 5 → DLQ `heymoa-meeting-analysis-dlq`), IAM server 보내기 · ai 받기.
- 운영 반영: ai#191 `08dd31c5` ai:30 18:09 KST. 배포 뒤 두 태스크가 새 큐를 long poll(빈 수신 5분 28회), WARN·ERROR 0.
- ai#192 `c2ef9a4a` ai:31 18:22 KST: 롤링 중 옛 server 의 경로 없음 404 에 메시지를 버리지 않게 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 버린다(codex 지적).
- codex 지적 반영: 우리 종료(SIGTERM)로 끊긴 실행은 재시작 횟수를 쓰지 않고 ACCEPTED 로 돌린 뒤 가시성 0.
- 끊긴 실행을 한 번 처음부터 돌리는 표시는 `restarted` 열(마이그레이션 0019).
- 대가: 큐가 한가해도 자리 하나를 쥐고 기다려 HTTP 프로젝트 분석 자리는 대당 4 → [APP-756](../APP-756/spec.md) A 가 고쳤다.
- 뒤에 바뀐 값: `maxReceiveCount` 5 → 20, 대당 큐 몫 전체−1 = 4 ([APP-756](../APP-756/spec.md)).

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

### pair 시험에 큐를 둠 (APP-758)

- 증상: 큐 전환 뒤 `infra/compose.pair.yml` 에 SQS 가 없어 09-29 dev(server `aba32cd9` · ai `b0dffb36`)의 `pytest -m pair` 가 28건 중 14 통과·7 실패·7 셋업 에러(10분 23초)였다. server 는 `queue-not-found-strategy: FAIL` 로 큐를 못 찾았고, ai 소비자는 `ANALYSIS_CONSUMER_ENABLED` 기본 false 라 받은 것이 0이었다. pair 는 CI 에도 기본 pytest(`-m 'not pair'`)에도 없어 아무도 몰랐다.
- 고침(ai#195 `22c811c4`, 09-29): pair compose 에 lab 과 같은 ministack 1.5.11 을 두고, init 이 `heymoa-meeting-analysis`(+DLQ, maxReceiveCount 20, 가시성 120)와 server 발행 큐 셋을 만든 뒤 server·ai 를 띄운다. 더미 자격 증명이라 실제 AWS·유료 LLM 호출은 0(fake-model). 분석이 큐를 거쳤는지(그 회의의 `MEETING_ANALYSIS_REQUESTED` 아웃박스 행 PUBLISHED) 단언을 더했다.
- 결과: 29/29, 10분 23초 → 2분 23초. 시험 환경만 바뀌어 운영 배포는 없다. pair 는 여전히 CI 밖이다.
- `ANALYSIS_AI_BASE_URL` 은 server 채팅(`AgentChatAiClient`)이 써서 남겼다.
- 남은 관찰: fake-model 출력으로 프로젝트 분석 CONCEPT_SUMMARY 생성 WARNING 이 난다. 시험은 통과하고 원인은 미확인.

# 회의 분석 요청을 큐로 보내고 ai 가 본문을 되받기 (server)

> 끝난 회의의 분석 요청이 재배포·ai 혼잡에 조용히 사라지지 않는다. server 는 요청 행과 발행 이벤트를 한 트랜잭션에 쓰고, 아웃박스가 SQS 로 보내며, ai 는 자리가 날 때 메시지를 집어 본문을 되받는다. 대기 상한은 7분에서 12분으로 오른다.

- 이슈: [APP-752](https://linear.app/minswon/issue/APP-752)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server (짝: heymoa-ai [APP-751](https://linear.app/minswon/issue/APP-751))
- 계약 변경: 있음 — 내부 REST 한 경로 추가(`openapi3-server.yml`), 큐 메시지 한 종류 추가
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` · APP-711 아웃박스 봉투(`OutboxMessage`). 기준은 [slo.md](../../docs/slo.md) 「회의 분석」 줄(A1 · A2 · 대기 p95 ≤ 5분)
- 읽은 문서: docs `origin/main @ d23b161`, server `origin/dev @ 4dbdb136`
- 구현: heymoa-server PR #298 (머지 `397a51c1`)

## 문제

| 무엇 | 사실(코드 확인) | 깨는 기준 |
|---|---|---|
| 전송 | server 가 `meeting_analysis_requests` 에 본문(한 시간 회의 0.5~2MB)을 보관한 뒤 요청 스레드나 전용 executor 에서 ai `POST /internal/v1/meeting-analyses` 로 곧바로 보낸다 | A1 |
| 실패 | 전송이 실패하면 아무도 다시 보내지 않는다. 읽을 때 계산하는 상한(`analysis.request-timeout` PT7M)이 지나면 「분석 실패」가 된다 | A1 |
| 재배포 | executor 대기열에 남은 요청은 종료 때 버려진다 | A1 |
| 혼잡 | ai 자리가 차 있으면 거절되어 그대로 실패로 간다. 큐 대기가 들어가면 5분 대기 + 실행이 7분을 넘는다 | 대기 p95 ≤ 5분 |

## 계약 (APP-751 과 고정)

**큐.** SQS `heymoa-meeting-analysis`, DLQ `heymoa-meeting-analysis-dlq`. server 의 논리 큐 이름은 `analysis`(`aws.sqs.queues.analysis`, 환경변수 `SQS_QUEUE_ANALYSIS`).

**봉투.** 기존 아웃박스 봉투 그대로.

```json
{
  "eventId": 123,
  "eventType": "MEETING_ANALYSIS_REQUESTED",
  "aggregateId": "<requestId>",
  "payload": { "requestId": "<requestId>", "noteId": "<noteId>", "requestedAt": "2026-09-29T08:40:00.123456Z" }
}
```

- `requestedAt` 은 오프셋이 붙은 ISO-8601 instant(`Instant.toString()`). ai 는 오프셋 없는 값을 거절한다.
- 전사 본문은 메시지에 싣지 않는다(A2). Standard 큐라 중복 수신은 정상이고 ai 가 가른다.

**본문 되받기.** `GET /internal/v1/meeting-analyses/{requestId}` (X-Internal-Token)

| 응답 | 언제 |
|---|---|
| 200 `application/json` | server 가 예전에 POST 로 보내던 본문을 **봉투(`AppResponse`) 없이** 한 글자도 바꾸지 않고 |
| 404 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` | 요청이 없거나 그 노트가 지워졌다(요청 행은 노트 FK CASCADE). ai 는 메시지를 버린다 |
| 401 | 토큰 없음·틀림 |

**결과.** ai → server 콜백은 그대로다. 실행 연결(`runId`·`inputVersion`)은 콜백을 받을 때 한다 — 접수 응답은 없어졌다.

```mermaid
sequenceDiagram
    participant S as server
    participant O as outbox_events
    participant Q as SQS heymoa-meeting-analysis
    participant A as ai
    S->>S: 요청 행 + 아웃박스 행 (한 트랜잭션)
    O->>Q: 발행 (10초 주기, 실패는 백오프 재시도)
    A->>Q: 자리가 날 때 받기
    A->>S: GET /internal/v1/meeting-analyses/{requestId}
    S-->>A: 200 본문 / 404
    A->>S: POST /internal/v1/callbacks/meeting-analyses/{requestId}
```

## 설계

- `CaptureMeetingAnalysisRequestHandler` 가 요청 행을 저장하는 같은 트랜잭션에 `MEETING_ANALYSIS_REQUESTED` 아웃박스 행을 쓴다. 자동(`automatic`)·수동(`retryable`) 둘 다 이 한 자리를 지난다. 시각은 주입한 `Clock`.
- `MeetingAnalysisRequestedDispatcher` 가 `Destination.ANALYSIS` 로 보낸다. 재시도·격리는 아웃박스가 한다(10회 ≈ 40분 뒤 `FAILED`).
- `GetMeetingAnalysisRequestBodyService` + `InternalMeetingAnalysisController` 가 본문을 준다. 반환은 `ResponseEntity<String>` — 다시 직렬화하지 않는다.
- 지우는 것: `DispatchMeetingAnalysisRequestHandler`, `RecordMeetingAnalysisResponseHandler`, `HeymoaAiApi.createMeetingAnalysis`, `RequestMeetingAnalysisHandler` 의 전송·예외 기록. `analysis.ai.base-url` 과 `HeymoaAiApi` 는 개념 요약(`createProjectAnalysis`)과 채팅이 계속 쓴다.
- 분석 전송 executor 는 남는다. 개념 요약 전송이 쓰고, 회의 분석은 요청 보관(원본 전체 읽기)을 계기 스레드 밖에서 한다. 재배포에 버려지는 것은 **아직 보관 전인** 요청뿐이다.
- `analysis.request-timeout` PT7M → PT12M: 큐 대기 SLO 5분 + ai 한 판 기한 300초 + 여유 2분.
- 종결 로그(「회의 분석 종결 저장 완료」·「회의 분석 콜백 거절 기록 완료」)에 `elapsedSeconds`(요청 보관 → 종결 커밋) 를 싣는다. 본문은 어디에도 남기지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 본문을 메시지에 싣는다 | SQS 256KB 상한을 넘고, 전사가 큐·DLQ 보존 기간 동안 남는다(A2) |
| 직접 POST 에 재시도·스위퍼만 더한다 | ai 자리가 찼을 때 밀어 넣는 쪽이 기다려야 한다. 당기는 쪽(ai)이 자리를 알고 있다 |
| executor 도 지운다 | 개념 요약이 쓰고, 회의 분석 보관을 이벤트 스레드(회의 종료 요청 등)에서 하면 원본 읽기가 사용자 요청 지연이 된다 |
| GET 을 `AppResponse` 로 감싼다 | ai 가 같은 스키마로 POST 본문과 GET 본문을 읽는다. 감싸면 두 벌이 된다 |

## 범위 밖

- ai 쪽 소비자·자리·가시성 연장·`queuedMs` 계측 — APP-751
- 아웃박스 행이 격리(`FAILED`)되면 흐름 상태는 12분 뒤 「분석 실패」가 되고 재요청으로 푼다. 따로 알리지 않는다
- 지워진 노트의 발행 이벤트를 막지 않는다 — ai 가 404 를 받고 버린다
- 보관 전 요청의 재배포 유실(executor 대기열)

## 실패와 되돌리기

- 감지: 아래 「신호」.
- 되돌리기: server 를 이전 판으로. ai 는 큐와 옛 직접 POST 를 둘 다 받으므로(APP-751 이 먼저) 순서가 안전하다. 되돌린 뒤 큐에 남은 메시지는 ai 가 GET 으로 되받는데, 옛 server 에는 그 경로가 없어 404 → 버림. 그 요청은 12분(옛 판이면 7분) 뒤 「분석 실패」로 보이고 재요청으로 푼다.
- 배포 순서: ai(APP-751) → server(APP-752). 큐와 server 역할의 SendMessage 권한은 이미 있다(09-29 확인).

## 신호

| 무엇 | 어디 | 정상 |
|---|---|---|
| 「회의 분석 요청 보관 완료」 → 「큐 발행 완료: queue=heymoa-meeting-analysis」 → 「회의 분석 종결 저장 완료 … elapsedSeconds=」 | Loki server | 요청마다 셋이 순서대로. `elapsedSeconds` p95 가 대기 SLI(≤ 5분 대기 + 실행) |
| 「아웃박스 발행 실패, 재시도 예정」·「아웃박스 발행을 격리한다」 `eventType=MEETING_ANALYSIS_REQUESTED` | Loki server | 0. 격리는 ERROR 라 #alert 로 간다 |
| `outbox_events` 의 `status='FAILED' AND event_type='MEETING_ANALYSIS_REQUESTED'` | RDS | 0 행 |
| `ApproximateAgeOfOldestMessage` | CloudWatch `heymoa-meeting-analysis` | 평소 수 초, 몰릴 때도 300초 아래 |
| DLQ 깊이 `ApproximateNumberOfMessagesVisible` | CloudWatch `heymoa-meeting-analysis-dlq` | 0 |
| 「회의 분석 콜백 거절 기록 완료 … elapsedSeconds=」 | Loki server | 드묾. 늘면 ai 계약 결함 |

## 열린 질문

없습니다

## 성공 기준

- [x] 단위(먼저 빨강): 자동·수동 보관이 식별자만 담은 발행 이벤트를 같은 자리에서 쓴다 · 거절된 재요청과 중복 자동 요청은 이벤트가 없다 · `requestedAt` 이 오프셋 붙은 ISO-8601 · 디스패처가 `analysis` 큐로 봉투를 그대로 보낸다 · 종결 두 로그에 `elapsedSeconds` — server#298, `./gradlew spotlessCheck build` 2,247건 통과
- [x] 통합(먼저 빨강): 자동·수동·동시 요청이 요청 행 하나와 발행 이벤트 하나를 남기고 ai 를 직접 부르지 않는다 · GET 이 보관 본문을 그대로 준다 · 없는 요청·지운 노트는 404 · 큐에 남은 요청이 있어도 노트 삭제가 되고 `NOTE_DELETED` 에 그 요청 ID 가 실린다 — 같은 빌드 2,247건에 포함
- [x] `./gradlew spotlessCheck build` · `./gradlew clean openapi3` 통과, 계약 미러 반영 — 2,247건 통과, `openapi3` 통과, `contracts/specs/openapi3-server.yml` 미러를 이 PR 에 포함
- [ ] lab: ai(APP-751)·server 두 판을 올린 뒤 회의 하나를 끝내 검토본이 오고 로그 셋이 이어진다 · ai 를 멈춘 채 회의를 끝내고 다시 켜면 큐에서 집어 끝난다 · 노트를 지운 뒤 남은 메시지는 404 로 버려진다 — 대신 운영 12노트 판(09-29, server td:60 18:37 · ai:31): 12/12 결과, `elapsedSeconds` 54–68초 · 자리를 기다린 2건 115초, 큐 · DLQ 0, 30분간 아웃박스 발행 실패 로그 0. ai 를 멈춘 채 끝내기 · 지운 노트 404 판은 lab 에서 돌리지 않았다
- [ ] 배포 중: 회의 종료를 배포 창에 걸어 둔다 — 요청이 사라지지 않고(아웃박스 행이 `PUBLISHED`), 새 태스크가 뜬 뒤 종결된다. DLQ 0 — 후속: 배포 창에 회의 종료를 일부러 건 판은 아직 없다. 롤링 배포 중 옛 태스크 404 는 ai#192(요청 없음 404 만 버림)로 막았다
- [ ] 배포 뒤 24시간: `FAILED` 아웃박스 행 0 · DLQ 0 · `ApproximateAgeOfOldestMessage` 최대값 · `elapsedSeconds` 분포(p50·p95) 기록 — 후속: 18:37 배포 뒤 24시간 관측 대기 중

## 구현 기록

### 이 spec (APP-752)

- 운영 반영: ai:31(ai#192) 18:22 KST 뒤 server `397a51c1` td:60 2026-09-29 18:37 KST. ai#192 로 롤링 중 404 유실을 먼저 막고 server 를 냈다.
- 운영 판: 원고 4 · 쉼 없음 4 · 세 화자 4, 6분 녹음 뒤 18:49:02 에 12개 동시 종료 → 요청 12건이 자리 10(두 대 × 5)을 넘김.

| 값 | 결과 |
|---|---|
| 결과 | 12/12 (한 건은 EVALUATION 영역 `INVALID_OUTPUT` — LLM 출력 검증, 큐와 무관) |
| `queued_ms` | 10건 0.6~5.2초, 넘친 2건 49.5 · 51.3초 → p95 ≈ 51초 |
| `elapsedSeconds` | 54~68초, 기다린 2건 115초 |
| 큐 · DLQ | 0 · 0 (18:51:57) |
| ERROR | 0, 메시지·로그에 본문 없음 |

- 예전 경로였다면 넘친 2건은 ACCEPTED 로 버려져 7분 뒤 「분석 실패」였다.
- 남은 확인: 아웃박스 `FAILED` 행, 24시간 관측(성공 기준 마지막 줄).

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

### 거절한 콜백은 곧바로 분석 실패 (APP-730)

- 증상: server 가 콜백을 계약 위반으로 400 거절하면 아무것도 저장하지 않아, 흐름 상태가 `analysis.request-timeout`(당시 PT30M)까지 `ANALYZING` 이었다. 2026-09-27 21:58 거절된 요청(`0RR928WGZHWVJ`)이 22:26 까지 「분석 중」이었다. ai 는 400 뒤 다시 보내지 않는다.
- 고침: 거절은 두 자리(`MeetingAnalysisCallbackReader` 의 모양·영역 규칙, 수신 서비스의 규칙)에서 모두 `AiResultInvalidException` 이라 콜백 컨트롤러 한 곳에서 받는다. 수신 트랜잭션은 400 으로 롤백되므로 요청 행에 `rejected_at`·`rejection`(규칙·필드 경로만, 본문·값 없음)을 **별도 트랜잭션**으로 남긴다. 마이그레이션 `V20260927_2221__meeting_analysis_request_rejection.sql`(nullable 열 둘). 흐름 조회는 최신 요청에 거절 기록이 있으면 곧바로 `ANALYSIS_FAILED` 이고 기존 재요청 경로가 받는다.
- 접수 응답(dispatch) 거절은 기록하지 않는다. ai 가 이미 돌고 있어 정상 콜백이 뒤에 올 수 있다.
- 같은 PR 에서 `analysis.request-timeout` 을 PT30M → PT7M 으로 줄였다(ai 한 판 기한 300초(APP-735) + 2분). 이 값은 뒤에 이 spec 이 PT12M 으로 올렸다.
- server#283 `51fba4f5`, 2026-09-27 23:17 KST 운영 배포(`08f405d7`, deploy run 36325377653 SHA 의 조상)에 함께 실려 나갔다. 운영에서 동작을 따로 확인하지는 않았다.

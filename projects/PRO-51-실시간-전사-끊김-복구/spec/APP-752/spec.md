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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-752/회의-분석-요청을-큐로-보내기-직접-호출-제거-대기-상한-12분)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

server 는 분석 요청 본문(전사 전체 포함, 한 시간 회의 약 0.5\~2MB)을 `meeting_analysis_requests` 에 보관한 뒤 요청 스레드·전용 실행기에서 ai 로 곧바로 POST 합니다. 전송이 실패하거나 ai 가 자리 부족으로 버려도 다시 보내는 주체가 없고, 조회 때 계산하는 7분 상한(`analysis.request-timeout`)이 지나면 「분석 실패」가 됩니다. 재배포 때 실행기 큐에 남은 요청도 버려집니다.

이 이슈가 끝나면 요청은 요청 행과 같은 트랜잭션의 아웃박스로 남아 큐로 나가고, ai 가 자리가 날 때 꺼내 본문을 되묻습니다. 큐에서 기다리는 시간까지 덮도록 상한을 늘립니다.

## 하는 것

- [ ] 자동·수동 요청 모두 요청 행과 같은 트랜잭션에 아웃박스 이벤트를 쓴다(메시지는 요청 ID 만). 새 destination 과 큐 이름 설정
- [ ] 내부 `GET /internal/v1/meeting-analyses/{requestId}` — 보관한 본문을 준다. 없으면 404. 계약 문서화 테스트와 docs 미러
- [ ] ai 로 보내던 직접 POST 경로와 응답 기록을 걷는다(run 연결은 콜백 수신이 한다)
- [ ] `analysis.request-timeout` 을 대기 SLO(5분, 임시) + ai 한 판 기한(300초) + 여유로 올린다(약 12분)
- [ ] 종결 로그에 요청부터 걸린 시간(`elapsedSeconds`)을 싣는다(SLI)

## 안 하는 것

* 결과 수신 방식 변경. 콜백은 그대로다
* 프로젝트 분석의 큐 이전
* 요청이 없는 끝난 회의를 다시 판정하는 스케줄러(따로 판단)

## 완료 기준

- [ ] 동시 12노트 종료 판에서 12개 모두 결과가 나고, 요청→실행 시작 대기가 5분 안
- [ ] 아웃박스 행 `FAILED` 0, 큐·DLQ 가 0 으로 돌아온다
- [ ] 큐 메시지·DLQ·로그에 전사 본문이 없다
- [ ] `./gradlew spotlessCheck build` · `./gradlew clean openapi3` 통과, 계약 미러 반영

---

* 선행: <issue id="b5cdffb7-a535-4df0-b584-d81655fd1a9e" href="https://linear.app/minswon/issue/APP-751/회의-분석-요청을-sqs-에서-자리가-날-때만-꺼내-처리하는-ai-소비자">APP-751</issue>(ai 소비자), <issue id="6ce9f572-a50e-4ee6-a6df-ec2f52438e96" href="https://linear.app/minswon/issue/APP-711/노트를-지워도-녹음과-ai-행이-남고-ai-가-지워진-노트를-error-로-남겨-알람이-울린다">APP-711</issue>(큐·IAM)
* 기준: docs `projects/PRO-51-실시간-전사-끊김-복구/docs/slo.md` 「회의 분석」
```

### Linear 댓글 원문

#### 댓글 a6d50236-5744-419c-90c2-655181442631

```json
{
  "id": "a6d50236-5744-419c-90c2-655181442631",
  "attachments": [],
  "createdAt": "2026-09-29T09:52:35.308Z",
  "updatedAt": "2026-09-29T09:52:35.257Z",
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
운영 반영 · 동시 12노트 판 통과 (2026-09-29)

- server td:60 (dev `397a51c1`, server#298) 18:37 · ai:31(`c2ef9a4a`, ai#192 — 롤링 중 옛 태스크의 경로 없음 404 에 메시지를 버리지 않도록 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 404 만 버림) 18:22
- codex 지적(롤링 중 404 유실)은 ai#192 로 막고 server 를 배포했다
- 판: 원고 4 · 쉼 없음 4 · 세 화자 4, 6분 녹음 뒤 18:49:02 에 12개 동시 종료 → 요청 12건이 자리 10(두 대 × 5)을 넘김
  - **12 / 12 결과**(한 건은 EVALUATION 영역 `INVALID_OUTPUT` — LLM 출력 검증, 큐와 무관)
  - 큐 대기 `queued_ms`: 10건 0.6 ~ 5.2초, 넘친 2건 49.5 · 51.3초 → **p95 ≈ 51초**(기준 ≤ 5분)
  - 요청→종결 `elapsedSeconds` 54 ~ 68초, 기다린 2건 115초(상한 12분)
  - 큐 · DLQ 0 · 0(18:51:57), ERROR 0, 메시지·로그에 본문 없음
- 예전 경로였다면 넘친 2건은 ACCEPTED 로 버려져 7분 뒤 「분석 실패」
- 기록 `실시간-전사-장애복구/운영검증/기록/20260929-APP-752-동시12/판정.md`

남은 것: 아웃박스 `FAILED` 행 확인, docs spec(#121) 완료 기준 체크 · 머지
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-752",
  "uuid": "83a8a3c5-a4e7-4779-b918-0392c01a5f92",
  "title": "회의 분석 요청을 큐로 보내기 — 직접 호출 제거 · 대기 상한 12분",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-752/회의-분석-요청을-큐로-보내기-직접-호출-제거-대기-상한-12분",
  "gitBranchName": "feature/app-752-회의-분석-요청을-큐로-보내기-직접-호출-제거-대기",
  "createdAt": "2026-09-29T06:23:34.728Z",
  "updatedAt": "2026-09-29T11:43:06.368Z",
  "archivedAt": null,
  "completedAt": "2026-09-29T09:58:32.799Z",
  "startedAt": "2026-09-29T06:43:24.947Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "38efb0b0-f8c1-460c-a18d-270cd0baa1f2",
      "title": "[APP-752] 회의 분석 요청을 큐로 보내고 대기 상한을 12분으로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/298"
    },
    {
      "id": "1de0af72-d328-4e41-8e98-d0fb88930fdf",
      "title": "[APP-752] 회의 분석 요청 큐 spec · 내부 본문 조회 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/121"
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
      "startedAt": "2026-09-29T06:23:34.728Z",
      "endedAt": "2026-09-29T06:43:24.958Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-29T06:43:24.958Z",
      "endedAt": "2026-09-29T09:58:32.811Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-29T09:58:32.811Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-751",
        "title": "회의 분석 요청의 큐 소비 전환 — 자리가 날 때 처리"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-756",
        "title": "큐 전환 뒤 회의 분석이 몰리거나 배포가 겹치면 프로젝트 분석이 버려지고 요청이 DLQ로 사라집니다"
      }
    ],
    "duplicateOf": null
  }
}
```

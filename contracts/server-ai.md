# server ↔ ai 인터페이스

> 갱신일 **2026-10-17** · 기준: [openapi3-ai.yml](specs/openapi3-ai.yml) · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) · [openapi3-server.yml](specs/openapi3-server.yml)
> 공통 규칙(인증·오류·식별자·시간)은 [common-conventions.md](common-conventions.md)에 있다.
> 흐름의 시퀀스 원문은 [agent-chat-flow.md](agent-chat-flow.md)가 정본이다. 여기서는 **경계 규칙만** 적는다.

**브라우저는 이 구간에 절대 닿지 않는다.** heymoa-ai는 내부 전용이라 public edge도 CORS도 갖지 않는다.

---

## 확인한 사실

### 0. 경계 전체

```mermaid
flowchart LR
    S["heymoa-server<br/>유일한 public edge"]
    A["heymoa-ai<br/>내부 전용"]
    F["/internal/** 필터<br/>X-Internal-Token"]

    S -->|"① POST /internal/v1/analyses<br/>전사 push · 인증 없음"| A
    S -->|"② POST .../agent-chats/{chatId}/messages<br/>SSE 응답 · 인증 없음"| A
    S -->|"③ POST .../approvals/{approvalId}<br/>interrupt 재개 · 인증 없음"| A
    A -->|"④ 분석 결과 callback<br/>X-Internal-Token"| F
    A -->|"⑤ 컨텍스트 pull (매 턴)<br/>X-Internal-Token"| F
    A -->|"⑥ 실시간 분류 — 전사 pull·apply·피드<br/>X-Internal-Token"| F
    F --> S
```

**server → ai 3경로는 인증이 없고, ai → server(callback·컨텍스트 pull·실시간 분류)는 전부 인증이 있다.** 이 비대칭이 §4다.

### 1. 분석 — 202 + callback

**브로커가 없다. DB row가 큐다.**

```mermaid
sequenceDiagram
    autonumber
    participant S as heymoa-server
    participant A as heymoa-ai
    S->>S: 회의 종료 → analysis_job INSERT (PENDING)<br/>analysisId = 13자 TSID 발급
    S->>A: POST /internal/v1/analyses<br/>{analysisId, noteId, callbackUrl, segments[]}
    A->>A: callbackUrl origin 검증<br/>HEYMOA_SERVER_BASE_URL과 다르면 400
    A-->>S: 202 Accepted
    S->>S: status = RUNNING
    A->>A: 인메모리 큐 → 소비자 → 멱등성 캐시 조회
    A->>S: POST /internal/v1/callbacks/analyses/{analysisId}<br/>X-Internal-Token · SUCCEEDED | FAILED
    S->>S: 완료된 잡이면 무시 (멱등) · 아니면 영속화
    S-->>A: 204
```

경계 규칙 다섯:

1. **`202`는 접수이지 완료가 아니다.** 결과는 반드시 callback으로 온다. 같은 `analysisId` 재요청은 진행 중이든 완료됐든 동일하게 202이고, 이미 완료됐으면 **새 작업을 만들지 않고 callback을 재발송**한다.
2. **멱등성 키는 `analysisId`이고 server가 발급한다.** ai는 이 값으로 LLM 재실행을 막고, server는 이 값으로 중복 callback을 무시한다. 양쪽이 같은 키를 본다.
3. **`callbackUrl`은 요청 payload가 실어 보낸다.** ai가 자기 설정값과 origin을 대조해 다르면 400 — 임의 주소로 결과가 나가지 않는다.
4. **전사는 payload에 통째로 push한다.** 채팅(§3)과 반대다.
5. **재시도·워치독은 server 단독 소유다.** ai의 큐가 인메모리라 프로세스가 죽으면 접수분이 사라지지만, 워치독(1분 주기/10분 타임아웃)이 덮고 멱등성 캐시가 중복 분석을 막는다. **ai는 무상태 재시작이 가능해야 한다.**

요약 3종은 **파싱하지 않는 markdown 문자열**로 넘어온다. server는 그대로 저장하고 web이 렌더한다 — 구조화 책임이 어느 쪽에도 없다는 것이 계약의 선택이다.

### 2. 채팅 — SSE passthrough

**server는 중계자이지 변환기가 아니다.**

- ai가 `POST /internal/v1/agent-chats/{chatId}/messages`의 응답 본문으로 SSE를 스트리밍하고, server가 **변환 없이** web으로 통과시킨다.
- 그래서 이벤트 정의를 두 곳에 두면 반드시 갈라진다. **단일 출처는 [asyncapi-web-server.yml](specs/asyncapi-web-server.yml)이고 `asyncapi-server-ai.yml`이 이를 `$ref`한다** — 실제 코드로 검증되는 쪽이 web 구간이기 때문이다.
- **server는 이벤트 단위가 아니라 입력 행(line) 단위로 읽는다.** 행마다 클라이언트 취소를 확인한다. 그래서 comment만 흐르는 구간도 server에겐 "살아 있는" 신호이고, 반대로 **행이 60초간 없으면 유휴로 판단해 끊는다**.

**server가 스트림에서 tee하는 것은 셋이다.**

| tee | 언제 | 회의 ACTIVE 게이트 |
|---|---|---|
| USER 메시지 | 요청 시 | **걸린다** |
| `message_end.content` (ASSISTANT 전문) | 정상 종료 시 | **걸린다** |
| 승인·도구 실행 기록 (TOOL) | `tool_approval_resolved` · `tool_call_result` 수신 시 | **걸리지 않는다** |

**TOOL tee에 게이트를 태우면 안 되는 이유** — 승인 직후 회의가 끝나면 외부 시스템은 바뀌었는데 히스토리에 흔적이 없어 감사가 불가능해진다. 이미 일어난 사실의 기록이라 회의 상태에 종속되지 않는다.

**승인 흐름의 경계:**

- 쓰기 도구만 승인을 거친다. 조회 도구는 자동 실행된다.
- 승인 주체는 **해당 메시지의 입력자 본인**이다. 도구는 워크스페이스 연동 계정 명의로 실행되지만 동의는 입력자가 한다.
- server는 재개 직전에 **현재 멤버십을 다시 검증한다** — 요청 시점 권한만 믿으면 그 사이 탈퇴한 유저가 도구 실행을 승인할 수 있다.
- **ai는 권한을 재검증하지 않는다.** server가 검증을 마쳤다고 전제한다.
- ai는 **도구 실행 완료를 기다리지 말고 즉시 응답한다.** 호출자 read timeout이 10초이고 결과는 열려 있는 SSE로 가므로, 이 응답이 실행 완료를 뜻할 필요가 없다.
- **단절 시 run이 죽는다** — server가 SSE 연결을 끊으면 ai는 진행 중 run을 취소하고 대기 중 interrupt를 폐기한다. 그 뒤 도착하는 재개 요청은 404이고 도구는 실행되지 않는다. **스트림이 끝난 뒤 도구만 실행돼 이력 없이 외부가 바뀌는 창은 존재하지 않는다** (APP-142 확정).

### 3. 컨텍스트 — push가 아니라 pull

**전사·요약은 채팅 요청 payload에 싣지 않는다.** ai가 server의 내부 조회 API로 당겨간다.

| scope | 무엇을 당기나 | 어떻게 쓰나 |
|---|---|---|
| `note` | `GET /internal/v1/notes/{noteId}/context` | 전사+요약을 통째로 주입 |
| `workspace` | `GET /internal/v1/workspaces/{workspaceId}/notes` | 노트 목록을 인덱스로 agentic 검색 도구 사용 |

- **매 턴 다시 당긴다.** 진행 중 회의면 그 시점 스냅숏이 반영되고, **전사는 대화 히스토리에 쌓이지 않는다** — checkpoint에는 메시지만 남는다.
- **두 조회 경로 모두 `X-Internal-Token`이 필요하다.** 방향이 ai → server라 필터가 걸린다.
- 대화 full state는 ai의 LangGraph checkpointer가 `chatId` 기준으로 유지한다. **server는 히스토리를 다시 보낼 필요가 없고**, ai에는 히스토리 조회 API가 없다 — 표시·히스토리용 사본은 tee한 server 쪽에만 있다.

**push와 pull이 흐름마다 다른 것은 의도다.** 분석은 한 번에 끝나는 배치라 payload가 자연스럽고, 채팅은 멀티턴이라 매번 실어 보내면 checkpoint가 전사로 부풀고 진행 중 회의의 최신 상태도 반영되지 않는다.

APP-1159 구현 브랜치는 현재 사용하는 v1 pull 경로를 유지하면서 `/internal/v2/.../query/...` 내부 읽기 계약을 추가한다. 기존 Graph의 v1 응답은 유지하고 v2의 목표·종료 사유·continuation은 별도 DTO로 소비한다.
기존 턴·카드·소속 가드가 적용되고, 의미 검색의 후보 순위는 AI가 정하며 server는 원본 조건과
설정 한도 안에서 그 순서를 보존한다. 각 원본의 페이지 위치·미확인 범위는
[server 생성 계약](specs/openapi3-server.yml)이 정본이다. 회의 연결은 출발 회의의 outgoing이며
기존 주변 연결 조회와 의미가 다르다. 실제 HTTP 기록의 봉투·개별 값·재시도는 AI 담당자가
대조했지만, 새 전체 페이지 DTO와 adapter의 서버 호출 전환은 APP-1160에 남아 있다.
옛 content·createdBy 기반 사전 안건 채팅 CRUD는 제거한다. AI 안건 일꾼의 정본 GET/PUT는 유지하며, 배포된 AI 이미지에서 옛 도구가 제거됐는지는 배포 전에 확인해야 한다.
서버 응답 기록 대조를 실제 AI 연동 완료로 해석하지 않는다. 이 계약은 아직 미병합·미배포다.

### 4. 인증 비대칭

| 방향 | 인증 | 확인된 사실 |
|---|---|---|
| ai → server `/internal/**` | `X-Internal-Token` 공유 시크릿 | 필터가 **경로 단위·기본 차단**이라 새 internal 경로가 자동 보호된다 (APP-122) |
| server → ai | **없음** | server의 세 클라이언트(채팅 SSE·승인 재개·분석 디스패치) 어디에도 헤더를 붙이는 코드가 없다. 네트워크 격리가 유일한 경계다 |

**코드와 계약은 일치한다** — 양쪽 다 "헤더 없음"이다. 다만 계약 파일이 스스로 이를 **미결로 등재**했다 ([openapi3-ai.yml](specs/openapi3-ai.yml) `info.description`).

**대칭으로 바꾼다면 양쪽을 같은 변경으로 맞춰야 한다.** server의 세 클라이언트가 헤더를 실기 전에 ai에서 검증을 켜면 **모든 호출이 401이 되고 분석과 채팅이 전부 죽는다.**

### 5. 스트림 종료 — 이 구간에서는 계약 위반이다

[common-conventions.md §8](common-conventions.md#8-시간과-sse-종료)의 종료 규약 중 이 구간에만 해당하는 것:

- **ai는 반드시 `message_end` 또는 `error`로 끝낸다.** 종료 이벤트 없이 연결이 닫히면 server가 실패로 처리하고 응답을 저장하지 않는다. web 구간에서는 정상 시나리오인 "종료 이벤트 없이 끊김"이 **여기서는 계약 위반**이다.
- **`message_end.content`는 비어 있지 않은 문자열이어야 한다.** 비면 server가 저장을 건너뛰는 게 아니라 **스트림을 실패시킨다.**
- **`approvalId`는 13자 TSID여야 한다.** 아니면 승인 row가 등록되지 않아 카드는 뜨는데 승인 API가 404가 되고 300초 대기 후 REJECTED로 끝난다 — 조용히 깨지는 경로다.
- **`toolCallId`는 시작 이벤트와 결과 이벤트에서 짝이 맞아야 한다.** 어긋나면 도구 이름이 `unknown`으로 남는다.

### 6. 실시간 분류 — pull 삼면과 증분 피드 (PRO-33)

**여기서도 server는 알림을 보내지 않는다.** heymoa-ai가 폴링해 당겨가고, 버퍼·배치 마감
판정·워터마크·워치독·회의별 직렬화는 전부 ai 소유다 (APP-451 결정 — 배치 정책의 지배
변수인 LLM 왕복을 ai만 관측한다).

| 표면 | 역할 |
|---|---|
| `GET /internal/v1/notes/transcript-cursors` | discovery — 어느 노트에 일이 있나. **힌트**다 |
| `GET /internal/v1/notes/{noteId}/transcript` | 확정 전사와 종료 경계. **정본**이다 (`after`·`limit`) |
| `GET /internal/v1/notes/{noteId}/transcript-analysis-snapshot` | 전사 분석 입력 스냅샷 — batch·직전 문맥·OPEN 명제 head |
| `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}` | 분석 결과 apply. `runId`가 멱등 키다 |
| `GET /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}` | 결과가 불명일 때 terminal 결과 복구 조회 |
| `GET /internal/v1/notes/{noteId}/proposal-changes` | 명제 변경 증분 피드 (`since`·`limit`) — ai가 cycle 밖에서 당겨 색인에 append |

경계 규칙 넷:

1. **apply는 노트당 직렬화된다.** server가 Note 행 락으로 순서를 보장하므로 ai는 같은
   노트에 apply를 동시에 보내지 않는 것만 지키면 된다.
2. **거절은 terminal이다.** 같은 `runId` 재시도는 저장된 응답을 그대로 재생한다(422·409).
   거절 사유 식별자는 server 내부(로그·`rejection_reason`)에만 남고 **응답 계약에는 없다**
   (APP-507) — ai는 payload를 보내기 전에 operation별 evidence role 규칙을 스스로 검사해
   위반 delta를 drop하는 쪽이 맞다.
3. **피드 커서는 불투명 문자열이다.** 마지막 행의 `cursor`를 다음 조회의 `since`로 그대로
   넘기고 내용을 해석하지 않는다 — 내부 포맷은 server가 계약 변경 없이 바꿀 수 있다.
4. **REAFFIRM 근거는 피드로만 나간다.** revision을 안 만들어 outbox·WebSocket에는 실리지
   않는다. 각 피드 행은 불변이라 같은 커서는 언제 읽어도 같은 내용을 낸다.

스키마·필드는 [openapi3-server.yml](specs/openapi3-server.yml)이 정본이고, 설계 근거는
docs `projects/PRO-33-회의-중-맥락-연결/spec/`의 이슈별 spec에 있다.

### 7. 큐 메시지 — server 아웃박스 → SQS → ai

> 2026-10-01 코드 기준: server `origin/dev` `OutboxMessage`·`DeleteNoteService`·`CaptureMeetingAnalysisRequestHandler`·`CaptureProjectSummaryRequestHandler`, ai `origin/dev` `queue_consumer.py`·`note_deletion.py`·`meeting_analysis_queue.py`·`project_analysis_queue.py`. 이 절은 §1 의 「브로커가 없다」보다 뒤에 생긴 세 경로다. 기계 판독 스키마는 아직 없다.

server 가 업무 행과 **같은 트랜잭션**에 `outbox_events` 행을 쓰고, 아웃박스 발행기가 SQS Standard 큐로 보낸다. 실패는 백오프 재시도, 10회 ≈ 40분 뒤 `FAILED` 로 격리한다.

**봉투는 둘 다 같다** — 메시지 본문이 `OutboxMessage` JSON 이다.

```json
{ "eventId": 123, "eventType": "<종류>", "aggregateId": "<id>", "payload": { } }
```

- **식별자만 싣는다(claim-check).** 전사·본문은 큐와 DLQ 보존 기간·로그에 남기지 않는다.
- Standard 큐라 **중복 수신이 정상**이고, 받는 쪽이 두 번 받아도 같아야 한다.
- ai 는 **처리에 성공한 메시지만 지운다.** 실패는 가시성이 지나 다시 오고 `maxReceiveCount` 를 넘기면 DLQ 로 간다. 봉투를 못 읽으면 남긴다. 처리기가 없는 `eventType` 만 WARN 후 지운다.

| `eventType` | 큐 (server 논리 이름 → 실제) | `aggregateId` | `payload` | ai 가 하는 일 |
|---|---|---|---|---|
| `MEETING_ANALYSIS_REQUESTED` | `analysis` → `heymoa-meeting-analysis` (ai `ANALYSIS_QUEUE_NAME`) | `requestId` | `{requestId, noteId, requestedAt}` | 자리가 날 때 받아 server 내부 `GET /internal/v1/meeting-analyses/{requestId}` 로 본문을 되받아 돌리고, 결과 callback 이 성공한 뒤 지운다 |
| `PROJECT_ANALYSIS_REQUESTED` | `project-analysis` → `heymoa-project-analysis` (ai `PROJECT_QUEUE_NAME`) | `requestId` | `{requestId, projectId, requestedAt}` | 프로젝트 전용 자리가 날 때 받아 server 내부 `GET /internal/v1/project-analyses/{requestId}` 로 본문을 되받아 개념 요약을 만들고, 결과 callback 이 성공한 뒤 지운다 |
| `NOTE_DELETED` | `ai` → `heymoa-ai` (ai `SQS_QUEUE_NAME`) | `noteId` | `{noteId, deletedAt, analysisRequestIds, analysisRequestIdsTruncated}` | 그 노트의 ai 쪽 행과 회의 분석 실행을 지운다 |

#### `MEETING_ANALYSIS_REQUESTED`

- `requestedAt` 은 오프셋이 붙은 ISO-8601 instant(`Instant.toString()`, 예 `2026-09-29T08:40:00.123456Z`). ai 는 시간대 없는 값을 거절한다.
- 회의 분석 요청 행을 보관하는 자리(자동·수동 재요청 둘 다)가 같은 트랜잭션에 쓴다.
- 되받기 응답:

| 응답 | ai |
|---|---|
| 200 본문(봉투 없이, 예전 POST 본문 그대로) | 실행 → callback → 메시지 삭제 |
| 404 `error.code == MEETING_ANALYSIS_REQUEST_NOT_FOUND` | **이때만** INFO 후 메시지를 지운다. 요청·노트가 지워졌거나, 같은 노트의 새 요청에 밀렸거나, 상한(`analysis.request-timeout`)을 넘긴 요청이다 |
| 그 밖의 404(다른 코드·HTML·빈 본문 — 롤링 배포 중 경로 없는 옛 server) | status·code 만 WARN, 메시지를 남긴다 → 다시 받는다 |

- 결과는 큐가 아니라 지금처럼 HTTP callback `POST /internal/v1/callbacks/meeting-analyses/{requestId}` 로 간다.
- ai 의 옛 HTTP 접수 `POST /internal/v1/meeting-analyses` 는 heymoa-ai PR #193 이 지운다. [openapi3-ai.yml](specs/openapi3-ai.yml) 에서도 뺐다. 본문 스키마는 [openapi3-server.yml](specs/openapi3-server.yml) 의 GET 이 정본이다.

#### `PROJECT_ANALYSIS_REQUESTED`

- `requestedAt` 은 `MEETING_ANALYSIS_REQUESTED` 와 같은 형식이고 ai 는 시간대 없는 값을 거절한다.
- 프로젝트 지식이 바뀌어 요청 행을 보관하는 자리가 같은 트랜잭션에 쓴다. 같은 요청을 다시 접수해도 행이 이미 있어 이벤트가 늘지 않는다.
- 되받기 응답:

| 응답 | ai |
|---|---|
| 200 본문(봉투 없이, 예전 POST 본문 그대로) | 실행 → callback → 메시지 삭제 |
| 404 `error.code == PROJECT_ANALYSIS_REQUEST_NOT_FOUND` | **이때만** INFO 후 메시지를 지운다. 요청·프로젝트가 지워졌거나, 같은 프로젝트·같은 목적의 새 요청에 밀렸다(밀린 요청은 LLM 을 쓰지 않는다) |
| 그 밖의 404(롤링 배포 중 경로 없는 옛 server) | status·code 만 WARN, 메시지를 남긴다 → 다시 받는다 |

- 결과는 큐가 아니라 HTTP callback `POST /internal/v1/callbacks/project-analyses/{requestId}` 로 간다. 실행 식별(`runId`·`inputVersion`)은 접수 응답이 없어져 첫 callback 이 server 에서 처음 묶는다.
- ai 의 옛 HTTP 접수 `POST /internal/v1/project-analyses` 는 heymoa-ai APP-786 이 지운다. [openapi3-ai.yml](specs/openapi3-ai.yml) 에서도 뺐다. 본문 스키마는 [openapi3-server.yml](specs/openapi3-server.yml) 의 GET 이 정본이다.
- ai 의 분석 동시 처리는 회의 분석 큐와 프로젝트 분석 큐가 **따로**다. 큐마다 소비자 일꾼 `ANALYSIS_WORKERS`(기본 2)개가 동시에 처리하므로 두 큐는 서로 자리를 빼앗지 않고, 연결 풀의 몫으로 동시 수를 자르지 않는다.

#### `NOTE_DELETED`

- 노트를 지우는 트랜잭션이 노트 행을 지우기 **전에** 그 노트의 회의 분석 요청 ID 를 모아 싣는다(요청 행은 노트 FK CASCADE 로 같이 사라지므로).
- `deletedAt` 은 오프셋이 붙은 ISO-8601 instant. ai 는 시간대가 없으면 `ValueError` → 메시지를 남긴다(DLQ 행).
- `analysisRequestIds` 는 문자열 목록. DB 가 payload 를 2,048자에서 거절하므로, ID 합계가 1,800자 예산을 넘으면 server 가 **빈 목록 + `analysisRequestIdsTruncated: true`** 를 보낸다. 그때 ai 는 실행 스냅샷의 note id 로 찾는 느린 길로 지운다.
- ai 는 `deleted_notes` 표식을 남긴다. 메시지 뒤에 늦게 되살아난 행은 24시간 안전망(`DeletedNoteSweep`)이 줍는다.
- 같은 트랜잭션의 `NOTE_AUDIO_PURGE` 는 큐로 나가지 않는다(server 디스패처가 S3 를 직접 비운다).

---

## 미결

1. **인증 비대칭의 의도 여부가 정해지지 않았다** (§4). 계약이 미결로 등재한 상태이고 결정
   주체가 지정돼 있지 않다.
2. **계약에만 있고 server가 보내지 않는 필드가 둘이다.** `CreateAnalysisRequest`의
   `language`·`participants`. 둘 다 optional이라 실패 신호가 없다. heymoa-ai 확인 결과
   `participants`는 그쪽에서도 선언만 되고 아무도 안 쓰는 죽은 필드다.

   > ~~`AgentChatMessageRequest.chatKind`~~ **닫혔다 (PRO-40).** 공유 챗봇을 걷어내면서
   > 계약 셋과 server 코드 양쪽에서 사라졌다.

   > **`TranscriptSegment.speaker`는 닫혔다 (PRO-32).** server가 실제로 보낸다 —
   > `CreateAnalysisApiRequest`가 `speakerState`와 함께 싣는다. 무엇이 들어오는지는
   > `speakerState`가 정한다(`LABELED`면 라벨, `NAMED`면 이름, `NONE`이면 없음).
3. **`ANALYSIS_WORKERS`와 provider rate limit의 관계가 미측정이다.** 동시 LLM 요청이 이 값의
   3배까지 간다는 것만 코드로 확인됐다.
4. **운영 base-url·callback-base-url 실제 주입값을 확인하지 못했다.** 저장소에는 로컬 기본값만
   있고 prod 오버라이드가 없다. 이 구간의 두 값(`server → ai` base-url, `ai → server`
   callback-base-url)이 어긋나면 분석 결과가 저장되지 않는다 →
   [클라우드 아키텍처](../architecture/cloud-architecture/README.md). 배포 경로는 **미확인**이다.

---

| 이어서 볼 것 | 어디 |
|---|---|
| 인증·오류·식별자·시간 공통 규칙 | [common-conventions.md](common-conventions.md) |
| 이 SSE가 브라우저까지 가는 구간 | [server-web.md](server-web.md) |
| 채팅 루프 시퀀스와 경계 규칙 원문 | [agent-chat-flow.md](agent-chat-flow.md) |
| 스키마·필드·타임아웃 값 | [openapi3-ai.yml](specs/openapi3-ai.yml) · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) |
| 각 서비스 내부 구조 | `heymoa-server` · `heymoa-ai` repo 의 `docs/` |

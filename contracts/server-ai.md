# server ↔ ai 인터페이스

> 갱신일 **2026-11-01** · 기준: [openapi3-ai.yml](specs/openapi3-ai.yml) · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) · [openapi3-server.yml](specs/openapi3-server.yml)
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
    Q["SQS 큐"]
    V["Valkey Stream<br/>heymoa:turn:{turnId}"]

    S -->|"① 아웃박스 → 큐 메시지 (식별자만, §7)"| Q
    Q --> A
    S -->|"② POST .../agent-chats/{chatId}/messages · 202"| A
    S -->|"③ POST .../approvals/{approvalId}/resolve · 202"| A
    A -->|"채팅 프레임 XADD"| V
    V -->|"server 가 읽어 브라우저로"| S
    A -->|"④ 분석 본문 되받기 · 결과 callback<br/>X-Internal-Token"| F
    A -->|"⑤ 컨텍스트 pull (매 턴)<br/>X-Internal-Token"| F
    A -->|"⑥ 실시간 분류 — 전사 pull·apply·피드<br/>X-Internal-Token"| F
    S -->|"⑦ POST /internal/v1/{대상}/search<br/>외부 에이전트 검색 · X-Internal-Token"| A
    F --> S
```

**ai → server 는 전부 `X-Internal-Token` 이 필요하다. server → ai 는 검색(⑦)만 토큰을 싣는다.** 남은 비대칭이 §4다.

### 1. 분석 — 큐 메시지 + 되받기 + callback

- server 는 분석 요청 행과 같은 트랜잭션에 아웃박스 행을 쓰고, 큐로는 `requestId` 같은 식별자만 보낸다(§7).
- ai 는 자리가 나면 `GET /internal/v1/meeting-analyses/{requestId}` 로 본문을 되받아 돌리고, 결과를
  `POST /internal/v1/callbacks/meeting-analyses/{requestId}` 로 돌린다. ai 에 분석 HTTP 접수는 없다.
- 본문의 `callbackUrl` 은 ai 가 본문을 읽을 때 신뢰 목록(`TRUSTED_CALLBACK_ORIGINS`)과 대조하고, 목록 밖이면
  거절한다 — 결과가 임의 주소로 나가지 않는다.
- **재발송 워치독은 없다.** server 는 1분마다 `analysis.request-timeout`(12분)을 넘긴 요청에 만료 시각만 적는다.
  시간 초과 자체가 본문 제공을 끊지는 않는다. 되받기가 404 `MEETING_ANALYSIS_REQUEST_NOT_FOUND` 인 것은 요청·노트가 없거나,
  입력이 무효화됐거나(입력에 포함된 다른 회의 삭제 등), 더 새 주 요청보다 오래됐거나, 요청한 영역이 모두 새 요청에 밀렸거나,
  흐름 판정이 `ANALYSIS_FAILED` 일 때다(`GetMeetingAnalysisRequestBodyService`). 그래서 입력이 유효하고 이 차단 조건이 없으면,
  중간 callback 으로 SUMMARY 가 성공한 요청은 12분을 넘겨도 `REVIEWABLE` 이라 본문을 계속 준다.
- 요약은 구조화된 본문(`MeetingSummaryBody` — headline·abstract·sections)으로 온다 → [openapi3-ai.yml](specs/openapi3-ai.yml).

### 2. 채팅 — 명령은 HTTP, 프레임은 Valkey Stream

**server는 중계자이지 변환기가 아니다.** ai 가 프레임을 Valkey Stream 에 쓰고 server 가 읽어 브라우저 SSE 로
`data` 를 변환 없이 흘린다. 그래서 **이벤트 정의의 단일 출처는 [asyncapi-web-server.yml](specs/asyncapi-web-server.yml)이고
`asyncapi-server-ai.yml`이 이를 `$ref`한다.** 시퀀스와 정산(턴이 끝날 때 한 번 히스토리 저장)은
[agent-chat-flow.md](agent-chat-flow.md)가 정본이다.

**승인 흐름의 경계:**

- 쓰기 도구만 승인을 거친다. 조회 도구는 자동 실행된다.
- 승인 주체는 **대화 소유자**다. 도구는 워크스페이스 연동 계정 명의로 실행되지만 동의는 소유자가 한다.
- server는 재개 직전에 **현재 멤버십을 다시 검증한다** — 요청 시점 권한만 믿으면 그 사이 탈퇴한 유저가 도구 실행을 승인할 수 있다.
- **ai는 권한을 재검증하지 않는다.** server가 검증을 마쳤다고 전제한다.
- ai는 **도구 실행 완료를 기다리지 말고 즉시 `202`로 응답한다.** server 의 connect·read timeout 이 5초이고 결과는 같은 스트림 키로 이어진다.
- 브라우저가 끊겨도 턴은 계속 돈다. 끝나면 종료 프레임을 먼저 본 쪽(리더·취소·1초 워치독)이 정산한다.

### 3. 컨텍스트 — push가 아니라 pull

**전사·요약은 채팅 요청 payload에 싣지 않는다.** ai가 server의 내부 조회 API로 당겨간다.

| scope | 무엇을 당기나 | 어떻게 쓰나 |
|---|---|---|
| `note` | `GET /internal/v1/notes/{noteId}/context` | 전사+요약을 통째로 주입 |
| `workspace` | `GET /internal/v1/workspaces/{workspaceId}/notes` | 노트 목록을 인덱스로 agentic 검색 도구 사용 |

그 밖에 ai 가 쓰는 조회는 회의 검토 요약(`/internal/v1/notes/{noteId}/meeting-review/summary`)·정리 상태(`…/tidy-status`)와
v2 조회(`/internal/v2/…/query/…`)다. 조건·후보 순위·한도·continuation 의 정본은 [server 생성 계약](specs/openapi3-server.yml)이다.

- **매 턴 다시 당긴다.** 진행 중 회의면 그 시점 스냅숏이 반영되고, **전사는 대화 히스토리에 쌓이지 않는다** — checkpoint에는 메시지만 남는다.
- **모든 조회 경로에 `X-Internal-Token`이 필요하다.** 방향이 ai → server라 필터가 걸린다.
- 대화 full state는 ai의 LangGraph checkpointer가 `chatId` 기준으로 유지한다. **server는 히스토리를 다시 보낼 필요가 없고**, ai에는 히스토리 조회 API가 없다 — 표시·히스토리용 사본은 server 쪽에만 있다.

분석도 채팅도 큐·요청에는 식별자만 싣고 ai 가 본문을 당긴다. 채팅에서 매번 실어 보내면 checkpoint가 전사로 부풀고 진행 중 회의의 최신 상태도 반영되지 않는다.

### 4. 인증 비대칭

| 방향 | 인증 | 확인된 사실 |
|---|---|---|
| ai → server `/internal/**` | `X-Internal-Token` 공유 시크릿 | 필터가 **경로 단위·기본 차단**이라 새 internal 경로가 자동 보호된다 |
| server → ai 검색 경로 `POST /internal/v1/{transcripts,proposals,agendas,knowledge,meeting-records}/search` | `X-Internal-Token` (같은 공유 시크릿, server `internal-api.token`) | ai 가 요구하고 server 의 검색 클라이언트(`AgentSearchAiClient`)가 이 경로에만 싣는다. 없거나 틀리면 401 |
| server → ai 그 밖(채팅·승인 재개·제목) | **없음** | server 의 채팅·제목 클라이언트가 헤더를 싣지 않는다. ai 는 이 경로도 토큰을 검사하지만 `INTERNAL_AUTH_ENFORCED`(기본 `false`)가 꺼진 동안 통과시키고 거절했을 수를 보고한다 |

두 서비스 모두 시크릿을 환경변수 `INTERNAL_API_TOKEN` 으로 읽는다. 남은 비대칭은 계약 파일이 **미결로 등재**했다 ([openapi3-ai.yml](specs/openapi3-ai.yml) `info.description`).

**검색 401 은 설정 문제다.** server 는 검색 401·400 을 ERROR(`에이전트 검색 거절`)로 남기고 그 대상만 `UNAVAILABLE` 로 낸다 — 두 서비스의 시크릿이 다르면 외부 에이전트 검색이 전부 비고 읽기 도구는 그대로다.

**나머지를 대칭으로 바꾼다면 양쪽을 같은 변경으로 맞춰야 한다.** server의 채팅·제목 클라이언트가 헤더를 싣기 전에 ai에서 `INTERNAL_AUTH_ENFORCED` 를 켜면 **모든 호출이 401이 되고 채팅이 전부 죽는다.** 보고된 거절 수가 0 이 된 것을 보고 켠다.

### 5. 스트림 종료 — 이 구간에서는 계약 위반이다

규칙의 정본은 [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml)이다. 경계상 중요한 것:

- **ai는 반드시 `message_end`·`error`·`tool_approval_request` 중 하나로 끝낸다.** 예외는 취소 — 취소 키를 보면 더 쓰지 않고 멈춘다. 그 밖에 조용해지면 server 워치독이 턴을 실패로 굳힌다.
- **`message_end.content`는 비어 있지 않은 문자열이어야 한다.** 비면 server 가 실패로 굳힌다.
- **`approvalId`는 13자 TSID여야 한다.** server 는 모양을 검사하지 않고 저장해 승인 API 경로와 히스토리에 싣는다 — 지키는 쪽은 ai다.
- **`toolCallId`는 시작 이벤트와 결과 이벤트에서 짝이 맞아야 한다.**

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

기계 판독 스키마는 없다.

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
| `NOTE_DELETION_RECONNECTION_REQUESTED` | 기존 `analysis` 큐 | `requestId` | `{requestId, projectId, requestedAt}` | 삭제 재연결 전용 입력을 조회하고 생존 그룹 연결만 판정한다 |
| `PROJECT_ANALYSIS_REQUESTED` | `project-analysis` | `requestId` | `{requestId, projectId, requestedAt}` | **잔존.** server 발행 코드는 남았지만 부르는 곳이 없어 나가지 않고, ai 에는 처리기가 없다([README.md](README.md) 미결 9) |
| `NOTE_DELETED` | `ai` → `heymoa-ai` (ai `SQS_QUEUE_NAME`) | `noteId` | `{noteId, deletedAt, analysisRequestIds, analysisRequestIdsTruncated, projectId?, projectApprovalVersion?}` | 소유 데이터와 삭제 회의를 복사한 실행·색인·참조 파생물을 정리한다 |
| `PROJECT_DELETED` | `ai` → `heymoa-ai` (ai `SQS_QUEUE_NAME`) | `projectId` | `{projectId, deletedAt}` | 프로젝트 지식 색인을 지우고 그 프로젝트 색인 쓰기를 영구히 막는다 |
| `CHAT_DELETED` | `ai` → `heymoa-ai` (ai `SQS_QUEUE_NAME`) | `chatId` | `{chatId, deletedAt}` | 채팅 체크포인트를 지우고 그 채팅의 새 턴·늦은 체크포인트 쓰기를 막는다 |
| `MEETING_REVIEW_APPROVED` | `ai` → `heymoa-ai` (ai `SQS_QUEUE_NAME`) | `projectId` | `{projectId, workspaceId, noteId, approvalVersion, approvedBy, approvedAt}` | 그 프로젝트의 지식 색인과 회의록 색인을 둘 다 그 판까지 따라잡는다(아래) |

#### `MEETING_ANALYSIS_REQUESTED`

- `requestedAt` 은 오프셋이 붙은 ISO-8601 instant(`Instant.toString()`, 예 `2026-09-29T08:40:00.123456Z`). ai 는 시간대 없는 값을 거절한다.
- 회의 분석 요청 행을 보관하는 자리(자동·수동 재요청 둘 다)가 같은 트랜잭션에 쓴다.
- 되받기 응답:

| 응답 | ai |
|---|---|
| 200 본문(봉투 없이, 예전 POST 본문 그대로) | 실행 → callback → 메시지 삭제 |
| 404 `error.code == MEETING_ANALYSIS_REQUEST_NOT_FOUND` | 본문 제공이 끊긴 요청이다(조건은 §1). ai 에 그 요청의 종결 결과가 보관돼 있으면 **callback 을 다시 보낸 뒤** 지우고, 재전송이 실패하면 메시지를 남겨 다시 받는다. 보관 결과가 없거나 callback 주소를 못 읽으면 INFO·ERROR 후 지운다. 첫 callback 실패 → 기한 초과 → 큐 재수신에서 결과를 되살리는 경로다. server 는 같은 결과를 다시 받아도 같은 답을 준다 |
| 그 밖의 404(다른 코드·HTML·빈 본문 — 롤링 배포 중 경로 없는 옛 server) | status·code 만 WARN, 메시지를 남긴다 → 다시 받는다 |

- 결과는 큐가 아니라 HTTP callback `POST /internal/v1/callbacks/meeting-analyses/{requestId}` 로 간다. 본문 스키마는 [openapi3-server.yml](specs/openapi3-server.yml) 의 GET 이 정본이다.
- ai 의 분석 큐는 하나(회의 분석 + `NOTE_DELETION_RECONNECTION_REQUESTED`)이고 소비자 일꾼 `ANALYSIS_WORKERS`(기본 2)개가 동시에 처리한다.

#### `NOTE_DELETED`

- `projectId`와 `projectApprovalVersion`은 함께 실리며 옛 이벤트에는 둘 다 없을 수 있다. Server는 삭제 후 승인 판을 보내고 AI는 프로젝트 색인의 이전 판 재유입을 막는다.
- 삭제 재연결 대상 유무와 무관하게 발행한다. 삭제 회의의 소유 snapshot뿐 아니라 생존 회의 snapshot의 prior_notes 사본도 정리한다. Server의 이전 입력 GET404와 늦은 callback409는 이 물리 사본 정리를 대체하지 않는다.

- 노트를 지우는 트랜잭션이 노트 행을 지우기 **전에** 그 노트의 회의 분석 요청 ID 를 모아 싣는다(요청 행은 노트 FK CASCADE 로 같이 사라지므로).
- `deletedAt` 은 오프셋이 붙은 ISO-8601 instant. ai 는 시간대가 없으면 `ValueError` → 메시지를 남긴다(DLQ 행).
- `analysisRequestIds`는 문자열 목록이다. payload 한도와 프로젝트 메타데이터를 고려한 예산은 Server `NoteDeletionHandler.REQUEST_IDS_BUDGET`(1,600)이 정한다. 넘으면 **빈 목록 + `analysisRequestIdsTruncated: true`**를 보낸다. 이때도 AI는 소유/참조 snapshot에서 삭제 회의를 찾아 정리한다.
- ai 는 `deleted_notes` 표식을 남긴다. 메시지 뒤에 늦게 되살아난 행은 안전망(`DeletedNoteSweepWorker`, 5분마다 최근 24시간 창)이 줍는다.
- 같은 트랜잭션의 `NOTE_AUDIO_PURGE` 는 큐로 나가지 않는다(server 디스패처가 S3 를 직접 비운다).

#### `PROJECT_DELETED` · `CHAT_DELETED` (PRO-69, APP-1379)

- 워크스페이스 삭제(APP-1380)는 노트마다 `NOTE_DELETED` 를 낸 뒤, 프로젝트 행을 지우는 트랜잭션에서 프로젝트마다 `PROJECT_DELETED` 를, 채팅 행을 지우는 트랜잭션에서 채팅마다 `CHAT_DELETED` 를 아웃박스에 넣는다. 탈퇴(APP-1382)는 지우는 개인 채팅마다 `CHAT_DELETED` 를 낸다. 이용자가 대화를 직접 지울 때(`DELETE /v1/agent-chats/{chatId}`)와 노트를 지울 때(그 노트에 딸린 대화 — 질문이 하나 이상이고 모든 질문의 범위가 정확히 그 노트 하나인 대화)도 대화 행을 지우는 같은 트랜잭션에서 대화마다 `CHAT_DELETED` 를 낸다(APP-1409). 노트 삭제 때는 같은 트랜잭션의 `NOTE_DELETED` 와 함께 나간다. 프로젝트를 지울 때도 모든 질문의 범위가 정확히 그 프로젝트 하나인 대화마다 같게 낸다(APP-1420). 도는 턴이 있으면 server 가 커밋 뒤 취소 키도 건다. ai 에는 워크스페이스 단위 데이터가 없어 `WORKSPACE_DELETED` 는 ai 로 보내지 않는다.
- `deletedAt` 은 `NOTE_DELETED` 와 같은 오프셋 있는 instant 이고, ai 는 시간대가 없거나 id 가 TSID 가 아니면 메시지를 남긴다(DLQ 행).
- 둘 다 멱등이다. 같은 메시지를 다시 받아도 성공이고 지운 행 수만 0 이다.
- `PROJECT_DELETED`: `project_knowledge_index` 를 지우고 `project_knowledge_versions` 에 그 프로젝트를 삭제 표식(쓰기 판 최댓값)으로 남긴다. 삭제 도중 늦게 끝난 색인 따라잡기·회의 분석의 프로젝트 대비는 그 표식 때문에 아무것도 쓰지 못한다. 회의 단위 행(`relation_events`·`agenda_index`·분석 실행 보관본 등)은 앞선 `NOTE_DELETED` 가 지운다.
- `CHAT_DELETED`: `checkpoints`·`checkpoint_blobs`·`checkpoint_writes`(`thread_id = chatId`)를 지우고 `chat_turn_fences` 행을 삭제 표식으로 바꾼다(남는 것은 채팅 id 뿐). 돌던 턴은 다음 체크포인트 쓰기에서, 늦게 도착한 새 턴은 펜스 획득에서 거절된다. 턴 프레임 Stream 은 TTL(`TURN_STREAM_TTL_SECONDS`)로 사라진다.
- 표식이 쓰기와 같은 행 잠금으로 늦은 쓰기를 막으므로 노트 삭제의 24시간 sweep 은 두지 않는다.
- 처리기가 없는 ai 는 모르는 eventType 을 지운다. **ai 소비자를 먼저 배포한 뒤 server 발행을 켠다.**

#### `MEETING_REVIEW_APPROVED` (PRO-68, APP-1459·1462)

- server 가 회의 검토본을 승인하는 트랜잭션 안에서 승인 기록을 남긴 뒤 쓴다. 승인이 롤백되면 사건도 없고, 같은 승인 요청의 재생은 사건을 다시 쓰지 않는다. 발행기는 `NOTE_DELETED` 와 같은 `ai` 큐다.
- 페이로드는 식별자와 판·시각뿐이다. `approvalVersion` 은 승인 뒤 프로젝트 승인 판(0 이상 정수), `approvedAt` 은 오프셋 있는 instant, `approvedBy` 는 승인한 사람이고 ai 가 따라잡기 경로의 `requestedBy` 로 쓴다.
- ai 는 페이로드를 엄격히 읽는다 — id 가 TSID 가 아니거나 판이 정수가 아니거나 시각에 시간대가 없으면 메시지를 남긴다(DLQ 행).
- **두 축을 다 따라잡는다.** 지식 축은 `GET /internal/v1/projects/{projectId}/knowledge/changes`, 회의록 축은 `GET /internal/v1/projects/{projectId}/meeting-records/changes` 로 사건의 판까지 읽는다. 둘 다 `workspaceId`·`requestedBy`·`since`·`cursor`·`limit` 같은 모양이고 판이 바뀌면 409 로 처음부터 다시 읽는다. 회의록 축은 회의록에 포함했지만 프로젝트에 반영하지 않은 결정·할 일만이고(반영된 것은 지식 축), 끝난 항목 목록이 없다 — 사라지는 길은 노트 삭제뿐이라 `NOTE_DELETED` 가 지운다. 스키마는 [openapi3-server.yml](specs/openapi3-server.yml) 이 정본이다.
- 한 축이 실패해도 다른 축은 시도한다. 둘 다 끝났거나 이미 그 판이면 메시지를 지운다. server 가 「프로젝트 없음」(INFO)이나 「승인자가 멤버 아님·워크스페이스 없음」(WARN)으로 답하면 그 축은 끝난 것으로 보고 지운다 — 다음 승인 사건이 그 프로젝트를 메운다. 그 밖(판 충돌 재시도 소진·server 응답 불가·401·임베딩 실패)은 메시지를 남겨 다시 받는다. 두 축은 판 비교로 멱등이다.
- **이미 승인된 회의는 server 마이그레이션이 채운다.** 노트가 남은 승인 기록이 있는 프로젝트마다 이 사건을 한 번 넣는다(그 프로젝트의 가장 높은 판, `approvedBy` 는 지금도 멤버인 승인자 또는 가장 먼저 들어온 ADMIN). ai 는 `since=0` 부터 읽어 지난 승인을 한 번에 채운다.
- **ai 처리기를 먼저 배포한 뒤 server 를 배포한다.** 처리기가 없는 ai 는 이 사건을 지우고 넘어가 채우기가 조용히 사라진다.
- 검색은 `POST /internal/v1/meeting-records/search`([openapi3-ai.yml](specs/openapi3-ai.yml))이 이 색인을 읽는다.

#### `NOTE_DELETION_RECONNECTION_REQUESTED`

- `requestedAt`은 기존 요청 이벤트와 같은 오프셋 있는 instant이다. 새 큐를 만들지 않고 기존 analysis 라우터에 전용 handler를 등록한다. AI 소비자 준비 이후 Server 발행 코드를 배포한다.
- Server가 삭제 전에 정확한 기존 연결의 양끝을 확보하여 같은 안건/명제의 영향 그룹을 구성한다. 생존 후속 또는 선행 대상이 없으면 이 이벤트를 만들지 않는다. NOTE_DELETED 정리는 그대로 수행한다.
- 입력은 `GET /internal/v1/note-deletion-reconnections/{requestId}`, 결과는 `POST /internal/v1/callbacks/note-deletion-reconnections/{requestId}`다. X-Internal-Token을 사용한다. REST 필드 정본은 [생성 계약](specs/openapi3-server.yml)이며 Server DocsTest의 JSON fixture를 AI와 공동 재현한다.
- GET200은 봉투 없는 보관 입력이다. `groups`의 predecessors/successors 항목 범위와 `meetings`의 생존 현재 명제 판·원본 인용·확정 안건·startedAt·originalRequestId를 담는다. 삭제 원문이나 사슬은 모델 근거로 전달하지 않는다.
- GET404 중 `MEETING_ANALYSIS_REQUEST_NOT_FOUND`만 요청 소멸·무효·처리완료·시한초과의 종료 신호다. HTML/빈 404나 다른 코드는 미배포/전송 실패로 보고 재시도한다.
- 결과는 입력의 requestId/inputVersion을 그대로 돌린다. SUCCEEDED는 모든 groupId가 정확히 한 번 있고 meetingLinks/conflicts/agendaLinks를 명시한다. 정상 빈 배열은 성공이다. FAILED는 groups=[]와 errorCode를 담는다. 누락·그룹 중복·새 안건 ref·승계 항목 변경은 허용하지 않는다.
- Server는 같은 그룹 successor→엄격히 이른 predecessor, 현재 명제 판과 근거 범위를 검증한다. 요청 전체를 검증한 뒤 그룹 항목 범위의 연결만 적용한다. 요약·생존 안건 본문·검토본·승계 항목·APPROVED 대상 연결은 바꾸지 않는다. 사용자의 프로젝트 관계 조작은 이 이벤트를 만들지 않는다.
- POST204는 결과 저장 또는 같은 결과의 멱등 수락이다. POST409는 입력 변경/추가 삭제 또는 상이 중복으로 미적용이다. POST404의 위 종료 코드는 대상 소멸이다. 이 종료 응답은 메시지를 다시 실행하지 않으며 네트워크 오류·5xx는 기존 큐 정책으로 재시도한다. 형식/범위 위반400은 성공으로 간주하지 않는다.
- 프로젝트 요약 생성 계기는 Server에서 제거되어 있고 AI 요약 lane도 없다. 남은 과거 PROJECT_ANALYSIS_REQUESTED·GET/callback과 보관 데이터 삭제는 잔존 경로다. 회의 삭제 후 프로젝트 요약을 재생성하지 않는다.

---

## 미결

1. **검색 밖 server → ai 경로의 인증을 언제 켤지 정해지지 않았다** (§4). 검색 경로는 막혀 있고,
   나머지는 ai 가 꺼진 동안의 거절 수를 보고하는 단계다.
2. **`ANALYSIS_WORKERS`와 provider rate limit의 관계가 미측정이다.** 동시 LLM 요청이 이 값의
   3배까지 간다는 것만 코드로 확인됐다.
3. **운영 base-url·callback-base-url 실제 주입값을 확인하지 못했다.** 운영 프로필은
   `${ANALYSIS_AI_BASE_URL}`·`${ANALYSIS_AI_CALLBACK_BASE_URL}` 를 읽는다. 주입값은 확인 필요다. 이 구간의 두 값(`server → ai` base-url, `ai → server`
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

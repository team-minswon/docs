# APP-541 — server 가 턴 스트림을 읽어 흘리고 끝날 때 정산한다 (heymoa-server)

저장소 `heymoa-server` · 브랜치 `feature/app-541-turn-stream` (base `pro-44`) · [prd](../../prd.md) · [아키텍처](../../docs/아키텍처.md) · [계약](../../docs/계약.md)
ai 쪽 [APP-550](../APP-550/spec.md) · web 쪽 [APP-551](../APP-551/spec.md). **셋이 같은 창에 나간다.**

**이것만 보고 구현한다.** 파일·클래스 이름은 코드가 정본이라 여기 적은 것은 자리를 가리키는 뜻이다. 배치가 다르면
코드의 말로 옮기되 행동은 이 문서다. **테스트를 먼저 쓴다.** 빨간 것을 보고 나서 구현한다.

---

## 0. 한 줄

릴레이 스레드·링·로그·번호 발급기를 지운다. `POST /messages` · `POST …/resolve` 는 ai 에 `202` 를 받고 `202 {turnId}` 를
준다. 브라우저는 `GET …/turns/{turnId}/events?after=` 로 붙고 server 는 `heymoa:turn:{turnId}` 를 `XRANGE` 폴링해 SSE 로
흘린다. 종료 프레임을 먼저 본 쪽(리더 · 중지 · 1초 워치독)이 스트림을 읽어 행을 만들고 턴을 굳힌다.

## 1. 지금 구조 — 무엇이 어디를 부르나

```
발행부 넷 ──▶ AgentChatEventPublishHandler.publish(chatId, name, data)     → 없어진다
  릴레이 RelayAgentChatMessageService.relay                                  → 없어진다 (ai 연결을 안 쥔다)
  취소   CancelAgentChatTurnService                                          → 정산 + 취소 키 + XADD turn_cancelled
  워치독 FailStaleAgentChatTurnsService                                      → 스트림 꼬리를 보는 1초 워치독
  컨트롤러 AgentChatController (turn_started · 거부 시 turn_failed)          → 202. turn_started 없음

읽는 쪽
  SubscribeAgentChatEventsService · AgentChatStreamPump(replay·drainThrough) → 턴 스트림 리더 하나
  GetAgentChatMessagesService.cursor = activeTurn.startSeq ?: maxSeq ?: 0     → 마지막 승인 카드의 entryId ?: null
  AgentChatController.resolveApproval 의 resumeFrom = eventLog.maxSeq        → 없어진다

ai 호출
  AgentChatSseClient.stream / resume (SSE 파싱, onLine·onEvent 콜백)         → 202 만 보는 클라이언트
  DispatchAgentChatHandler                                                   → 콜백 없는 두 메서드
```

**남는 것**: 컨트롤러의 동기 검증 순서(소유권 404 · 범위 · 도는 턴 409), `StartAgentChatTurnHandler`(USER 행 + 턴 행 한
트랜잭션), `ToolApprovalResolutionHandler`(게이트 넷 + claim + `resumeFromApproval`), `ToolApprovalEventHandler`(승인 행
등록·확정, TOOL 행), `AppendAgentChatMessageHandler`, `AgentChatAccessHandler`, `ScopeAccessHandler`, `ToolCredentialsHandler`,
`AgentChatMetrics`(지표 이름은 유지, 릴레이 지표는 정산 지표로), Redis 설정(`spring-boot-starter-data-redis` 이미 있음).

## 2. Valkey 어댑터 — `agentchat/infra/redis/`

### `AgentChatStreamReader`

```kotlin
fun range(turnId: String, after: String?, count: Int = 200): List<StreamFrame>   // XRANGE key (after +  COUNT n. after 없으면 -
fun readAll(turnId: String): List<StreamFrame>                                    // XRANGE key - +  (정산용. COUNT 없이)
fun tail(turnId: String): StreamFrame?                                            // XREVRANGE key + - COUNT 1
fun exists(turnId: String): Boolean
data class StreamFrame(val id: String, val name: String, val data: String) { val at: Instant  /* id 의 ms 부분 */ }
```

- `after` 는 배타. `StringRedisTemplate.opsForStream().range(key, Range.rightOpen(after, "+") …)` 가 배타 하한을 못 주면
  `Range.open` 또는 결과의 첫 건이 `after` 와 같을 때 버린다. **테스트가 배타를 못박는다.**
- `id` 파싱: 첫 `-` 앞이 ms. 그 뒤는 안 본다.
- `data` 가 문자열이 아니거나 `event` 가 없으면 그 엔트리는 버리고 warn. 계약 밖 프레임으로 리더가 죽지 않는다.

### `AgentChatStreamWriter`

```kotlin
fun append(turnId: String, name: String, data: String): String     // XADD MAXLEN ~ 20000 * event data  +  EXPIRE 600. 파이프라인. 돌려주는 값은 entry id
fun markCancelled(turnId: String)                                   // SET heymoa:turn:{turnId}:cancel 1 EX 600
```

키 접두어 `heymoa:turn:` 와 `:cancel` 접미어, TTL 600, MAXLEN 20,000 은 `AgentChatStreamKeys` 상수 하나에. ai 와 같은 문자열이다.

Redis 가 죽었을 때 이 어댑터가 던지는 예외는 **그대로 올린다.** 삼키지 않는다. 부르는 쪽이 자기 실패 모드로 접는다(§3–§6).

## 3. ai 클라이언트 — `AgentChatAiClient` (기존 `AgentChatSseClient` 자리)

```kotlin
fun start(chatId: String, request: AgentChatMessageApiRequest)                     // POST /internal/v1/agent-chats/{chatId}/messages → 202 기대
fun resume(chatId: String, approvalId: String, request: ResumeApprovalApiRequest)  // POST …/approvals/{approvalId}/resolve → 202 기대
```

| ai 응답 | 던지는 것 | 호출부가 하는 일 |
|---|---|---|
| `202` | — | 정상 |
| `404` (resolve) | `AgentChatUpstreamRejectedException` | claim 되돌리고 `404 APPROVAL_NOT_FOUND` |
| `4xx` 그 밖 | `AgentChatStreamException(UPSTREAM_REJECTED)` | 턴 `FAILED(UPSTREAM_REJECTED)` + `turn_failed` |
| `5xx` · 연결 실패 · 타임아웃(connect 5초, read 5초) | `AgentChatStreamException(UPSTREAM_ERROR)` | 턴 `FAILED(UPSTREAM_ERROR)` + `turn_failed` |

SSE 파싱·`onLine`·`onEvent`·60초 유휴 read timeout·HTTP/1.1 강제(`SimpleClientHttpRequestFactory`) 중 **HTTP/1.1 강제만 남긴다**
(uvicorn 이 h2c 를 못 받는다). 요청 DTO 둘은 그대로.

## 4. 정산 — `SettleAgentChatTurnService`

```kotlin
/** 스트림 꼬리로 상태를 정하거나(forced == null) 강제한 상태로 굳힌다. 실제로 굳혔으면 true. */
@Transactional
fun settle(chatId: String, turnId: String, forced: Forced? = null): Boolean
sealed interface Forced { object Cancelled; data class Failed(val code: TurnFailureCode) }
```

알고리즘은 [아키텍처 §4](../../docs/아키텍처.md#4-정산-settle--함수-하나-부르는-곳-셋). 여기서는 코드가 지켜야 할 것만.

1. `frames = reader.readAll(turnId)`. 비어 있고 `forced == null` 이면 `false`.
2. `terminal = frames.last()` 가 `message_end` → `COMPLETED`, `error` → `FAILED(UPSTREAM_ERROR)`, `tool_approval_request` → `WAITING_APPROVAL`,
   그 밖 → `forced` 가 없으면 `false`(아직 도는 턴).
3. **조건부 UPDATE 가 먼저다.** `turnRepository.settle(turnId, status, code, now)` 가 `false` 면 `false` 로 나간다. 행을 하나도 안 쓴다.
   `WAITING_APPROVAL` 은 `IN_PROGRESS → WAITING_APPROVAL`. 기존 `settleIfLive` 의 `status in LIVE` 조건 그대로.
4. 구간을 정한다. `boundaries = tool_approval_request 프레임들의 index`.
   - status 가 `WAITING_APPROVAL` 이면 구간은 `(직전 카드, 이번 카드]`. 이번 카드 = 마지막 프레임.
   - 그 밖은 `(마지막 카드, 끝]`. 카드가 없으면 처음부터.
5. **맵은 전체에서, 행은 구간에서.** 프레임을 처음부터 순서대로 돌며 `ToolApprovalEventHandler.extractToolCallId/Args/Label/Target` 로
   `toolCallId` 맵 넷을 채운다. 구간 안의 프레임에만 아래를 한다.
   - `thinking_delta` → `appendThinking` (델타마다 한 행. 지금 규칙)
   - `tool_approval_request` · `tool_approval_resolved` · `tool_call_result` → `ToolApprovalEventHandler.handle(…)` 그대로.
     `fallbackTool` 은 재개 구간이면 그 승인의 도구 이름(승인 행에서 읽는다).
   - 그 밖은 행이 없다.
6. assistant 행.
   - `COMPLETED`: `message_end` 의 `content` · `refs`(`AgentChatEventPayloads.refs`). `content` 가 비면 `FAILED(UPSTREAM_ERROR)` 로 바꿔 굳힌다
     (지금 `AgentChatSseClient` 가 빈 content 를 오류로 보는 규칙의 이동).
   - `CANCELLED` · `FAILED`: 구간 안 `token` 델타를 이어 붙인 것. 공백만이면 행 없음. `refs` 없음.
   - `WAITING_APPROVAL`: 없음.
7. `FAILED` 면 `writer.append(turnId, "turn_failed", {"turnId","code","retryable"})`, `CANCELLED` 면 `turn_cancelled`. **커밋 뒤에**
   (`TransactionSynchronization.afterCommit`). 롤백된 정산이 프레임을 남기면 안 된다.
8. 지표: `metrics.relayFinished(outcome, elapsed)` 를 정산 결과로 찍는다. `elapsed` 는 턴 `createdAt` 부터.

`ToolApprovalEventHandler.handle` 의 `@Transactional` 과 `register` 의 `REQUIRES_NEW` 는 그대로 둔다. 정산 트랜잭션 안에서
불려도 지금 릴레이에서 불리던 것과 같은 모양이다. 승인 등록이 실패해 `null` 이 오면 지금 규칙대로 카드를 안 세운다.
그러면 3 의 UPDATE 를 되돌려야 하므로 **등록 결과를 먼저 보고 UPDATE 한다** — 4·5 를 먼저 돌려 등록 여부를 얻고, 등록이
실패한 `WAITING_APPROVAL` 정산은 `false` 로 나간다(턴은 `IN_PROGRESS` 로 남고 ai 는 승인을 기다리다 자기 자리에서 끝난다.
지금과 같다).

## 5. 전달용 리더 — `GET /v1/agent-chats/{chatId}/turns/{turnId}/events`

컨트롤러 매핑 + `AgentChatStreamPump` 재작성. 구독 executor(64, `queue=0`) 그대로. 거부는 `503 AGENT_CHAT_CAPACITY_EXCEEDED`.

```
검증 (emitter 만들기 전, 동기):
  agentChatAccessHandler.requireOwnedChatWithCurrentMembership → 404
  turnRepository.findById(turnId)?.chatId == chatId 아니면 → 404 AGENT_CHAT_TURN_NOT_FOUND
  turn.status.terminal && !reader.exists(turnId) → 410 AGENT_CHAT_STREAM_GONE (새 오류 코드)
  after = 쿼리 after ?: 헤더 Last-Event-ID ?: null

pump (구독 executor 스레드):
  cursor = after; lastSent = now
  loop:
    frames = reader.range(turnId, cursor)
    frames 마다:
      if 종료 프레임(message_end · error · turn_failed · turn_cancelled · tool_approval_request):
        settle(chatId, turnId)            // 멱등. 실패(예외)해도 프레임은 보낸다 — 워치독이 다시 한다
      emitter.send(id=frame.id, name, data); cursor = frame.id; lastSent = now
      if 닫는 프레임(message_end · turn_failed · turn_cancelled · tool_approval_request): complete; return
    if frames 비었고 now - lastSent ≥ 10s: emitter.send(comment "keepalive"); lastSent = now
    sleep 200ms
  send 실패 → return (턴은 계속 돈다)
  SseEmitter 절대 상한 30분 그대로. Redis 예외 → complete 하고 return (web 이 재접속한다)
```

- `error` 는 정산을 부르지만 **닫지 않는다.** 정산이 쓴 `turn_failed` 가 다음 루프에 와서 닫는다.
- 키가 없어도 루프를 돈다(아직 ai 가 안 썼다). `exists` 를 매번 안 본다. `range` 가 빈 목록을 준다.
- 하트비트에는 `id:` 를 안 붙인다(기존 `frameOf` 규칙).
- `disableProxyBuffering()` 그대로.

## 6. 워치독 — `FailStaleAgentChatTurnsService` 재작성, 주기 1초

```
turns = turnRepository.findAllInProgress()          // 새 조회. ix_agent_chat_turns_stale(updated_at) 그대로 쓴다
turns 마다:
  tail = reader.tail(turnId)
  tail 이 종료 프레임(message_end · error · tool_approval_request) → settle(chatId, turnId)
  tail != null && tail.at < now - 5min → settle(chatId, turnId, Failed(TURN_TIMEOUT))
  tail == null && turn.updatedAt < now - 5min → 같음
Redis 예외 → 이번 tick 은 건너뛴다. warn 은 실패 유형이 바뀔 때만 (1초 루프다)
```

- `turn_failed` · `turn_cancelled` 가 꼬리면 이미 굳은 턴이 아직 `IN_PROGRESS` 로 보이는 순간(트랜잭션 사이)이다. 건너뛴다.
- 스케줄러 `AgentChatTurnWatchdogScheduler` 의 `fixedDelayString` 기본값을 `PT1S` 로. `agent-chat.turn-watchdog.interval` 프로퍼티 이름 그대로.
- `eventBuffer.evictIdle()` · `eventLog.deleteSettledBefore` 호출 삭제.
- `turnRepository.failStale` 은 지운다. 판정이 스트림에 있다.

## 7. 명령 셋

### `POST /v1/agent-chats/{chatId}/messages` → `202`

```
requireOwnedChatWithScope (404 · 400/404 · 409 그대로)
started = startAgentChatTurnHandler.start(...)               // startSeq 없어짐
credentials · requestedBy 는 지금 relay 가 하던 대로 여기서 (요청 스레드)
try  aiClient.start(chatId, request(turnId …))
catch AgentChatStreamException → settle(chatId, turnId, Failed(e.failureCode))   // turn_failed 는 정산이 쓴다
return 202 { turnId }
```

`turnExecutor` 와 `TaskRejectedException` 경로가 사라진다. `CAPACITY_EXCEEDED` 실패 코드는 enum 에 남긴다.

### `POST …/approvals/{approvalId}/resolve` → `202`

```
claimed = toolApprovalResolutionHandler.validateAndClaim(...)   // 그대로. 턴 IN_PROGRESS 로
try  aiClient.resume(chatId, approvalId, request(...))
catch AgentChatUpstreamRejectedException(404) → releaseClaim; throw ApprovalNotFoundException
catch AgentChatStreamException → releaseClaim; throw (503 이 아니라 그 코드의 오류. 승인 카드는 살아 있다)
return 202 { turnId }
```

`after` 파라미터 삭제.

### `POST …/turns/{turnId}/cancel` → `204`

```
requireOwnedChatWithCurrentMembership; turn 이 그 대화 것 아니면 404 (그대로)
if (!settle(chatId, turnId, Cancelled)) return   // 이미 끝났다. 멱등
writer.markCancelled(turnId)                       // 정산 커밋 뒤. turn_cancelled 는 정산이 쓴다
```

`markCancelled` 가 실패하면 warn 만. DB 는 굳었고 리더는 `turn_cancelled` 로 닫힌다. ai 만 몇 프레임 더 쓴다.

### `GET /v1/agent-chats/{chatId}/messages`

`cursor: String?` — `activeTurn` 이 있으면 `reader.readAll(turnId)` 에서 마지막 `tool_approval_request` 의 id, 없으면 `null`.
`activeTurn` 이 없으면 `null`. `AgentChatHistoryResult.cursor` · `AgentChatMessagesResponse.cursor` 타입 변경. Redis 예외면 `null`
(처음부터 재생. 겹치면 web 이 히스토리로 접는다).

### 삭제

`GET /v1/agent-chats/{chatId}/events` 매핑과 `SubscribeAgentChatEventsService`.

## 8. 지우는 것 — 전부

`AgentChatEventBuffer` · `InMemoryAgentChatEventLog` · `AgentChatEventLog` · `AgentChatEventReplay` · `AgentChatSeqAllocator` ·
`AgentChatEventStream` · `AgentChatEventPublishHandler` · `SubscribeAgentChatEventsService` · `RelayAgentChatMessageService.relay`
(`requireOwnedChatWithScope` 는 남긴다, 이름은 자리에 맞게) · `AgentChatSseClient` 의 SSE 파싱 · `DispatchAgentChatHandler` 의 콜백 인자 ·
`AgentChatExecutorConfig` 의 `agentChatTurnExecutor` · `agentChatHeartbeatScheduler` · `MAX_CONCURRENT_TURNS` · `HEARTBEAT_THREADS` ·
`AgentChatTurnRepository.touch` · `failStale` · `PROGRESS_INTERVAL` · `AgentChatEvent.seq` (프레임 DTO 는 `StreamFrame` 으로) ·
`EVENT_STREAM_RESYNC` · `EVENT_TURN_STARTED` · `SubscribeAgentChatEventsGapTest` 등 링·로그 이음매 테스트.

DB: `agent_chats.last_seq` · `agent_chat_turns.start_seq` 를 지우는 마이그레이션 하나(`V{next}__drop_agent_chat_seq.sql`).
**V 번호는 `origin/dev` 최댓값을 브랜치 파기 전에 본다**(rule `data-migration`). `AgentChatTurn.startSeq` 필드와
`AgentChatTurnCreationHandler` 의 `startSeq` 계산 삭제.

## 9. 오류 코드

| 코드 | HTTP | 언제 |
|---|---|---|
| `AGENT_CHAT_STREAM_GONE` (신설) | 410 | 턴은 끝났고 스트림은 TTL 로 사라졌다 |
| `AGENT_CHAT_TURN_NOT_FOUND` | 404 | 그대로 |
| `AGENT_CHAT_CAPACITY_EXCEEDED` | 503 | 구독 상한. 턴 실행 거부 경로는 없어진다 |
| `APPROVAL_NOT_FOUND` | 404 | ai 가 404 를 줘도 같은 코드 |

`AppErrorType` · `GlobalExceptionHandler` 에 `AGENT_CHAT_STREAM_GONE` 을 더한다. `ExposedEnumContractTest` 가 있으면 값 집합 갱신.

## 10. 계약

- 새 매핑에 `AgentChatControllerDocsTest` 케이스: `POST /messages` 202 · `POST …/resolve` 202 · `GET …/turns/{turnId}/events`
  (200 SSE · 404 · 410 · 503) · `GET /messages` 의 `cursor` 문자열. `GET /events` 케이스 삭제.
- `./gradlew clean openapi3` 생성물을 docs `contracts/specs/openapi3-server.yml` 에 **통째로** 복사. 경로 수를 센다(53 → 53, `/events` 하나 빠지고 `/turns/{turnId}/events` 하나 들어온다).
- web 사본은 APP-551 이 받는다.
- `asyncapi-web-server.yml` 채팅 구간과 `asyncapi-server-ai.yml` 은 docs 가 이미 고쳐 뒀다. server 의 `asyncapi.yml` 은 STOMP 만이라 안 건드린다.

## 11. 테스트 — 먼저 쓴다. 복합 상황까지

Valkey 는 `ValkeyContainerInitializer`(`valkey/valkey:9.1`) 가 이미 `AbstractIntegrationTest` 에 붙어 있다. Postgres 도.
**테스트가 ai 노릇을 한다.** 프레임을 `XADD` 하는 것은 테스트다. ai HTTP 는 `MockServers.ai` 로 `202` 를 준다.
프레임 fixture 는 `support/fixture/` 에 한 벌(`AgentChatFrames`): `messageStart` · `token(delta)` · `thinking(text)` · `toolCallStart(toolCallId, tool, args, summary, target)` ·
`toolApprovalRequest(approvalId, toolCallId, tool, summary)` · `toolApprovalResolved(approvalId, decision)` · `toolCallResult(toolCallId, status, url, summary)` ·
`messageEnd(content, refs)` · `error(code, message)`. 명시적 entry id 로 `XADD` 하는 헬퍼(`xaddAt(turnId, epochMs, …)`)가 워치독 시각 테스트에 필요하다.

### 단위 (Kotest)

| 대상 | 케이스 |
|---|---|
| `StreamFrame.at` | `1735689600000-0` → 그 ms. `-` 뒤 무시 |
| 구간 계산 | 카드 없음 → 전부 · 카드 하나, 꼬리가 카드 → `[0, 카드]` · 카드 하나, 꼬리가 message_end → `(카드, 끝]` · 카드 둘, 꼬리가 둘째 카드 → `(첫째, 둘째]` |
| 부분 답 | token 셋 → 이어 붙임 · 공백만 → null · 구간 밖 token 은 안 붙는다 |
| 종료 판정 | 아홉 프레임 각각 → 상태 또는 없음 |

### 통합 (`IT`, `AbstractIntegrationTest`)

정산 `SettleAgentChatTurnServiceIT`

| # | 상황 | 기대 |
|---|---|---|
| 1 | 꼬리 `message_end` | `COMPLETED` · ASSISTANT 행 content·refs · THINKING 행 수 = thinking 프레임 수 · TOOL 행 = result 수 · 반환 true |
| 2 | 같은 스트림에 두 번 | 둘째 false. 행 수 그대로 |
| 3 | **동시에 둘** (스레드 둘, 래치) | 한쪽만 true. 행 한 벌 |
| 4 | 꼬리 `token`, forced 없음 | false. 상태 `IN_PROGRESS`. 행 0 |
| 5 | 꼬리 `token`, `Cancelled` | `CANCELLED` · ASSISTANT 행 = 델타 합 · 스트림 꼬리에 `turn_cancelled` |
| 6 | `Cancelled`, token 이 없다 | `CANCELLED` · ASSISTANT 행 없음 |
| 7 | 꼬리 `error` | `FAILED(UPSTREAM_ERROR)` · 부분 답 저장 · 꼬리에 `turn_failed {code, retryable}` |
| 8 | `message_end.content` 가 공백 | `FAILED(UPSTREAM_ERROR)` |
| 9 | 꼬리 `tool_approval_request` | `WAITING_APPROVAL` · 승인 행 PENDING (args 는 `tool_call_start` 것) · 카드까지의 THINKING 행 |
| 10 | 9 뒤 재개 프레임(`resolved`·`result`·`token`·`message_end`) 붙이고 다시 | `COMPLETED` · 승인 행 APPROVED · **THINKING 행이 늘지 않는다** · TOOL 행 둘(승인·결과) · 결과의 toolName 이 첫 구간의 `tool_call_start` 것 |
| 11 | 승인 둘인 턴 | 카드마다 한 번씩 `WAITING`, 마지막 `COMPLETED`. 각 구간 행이 한 번씩 |
| 12 | `tool_approval_request` 인데 `approvalId` 없음(등록 실패) | false. `IN_PROGRESS` 그대로. 승인 행 없음 |
| 13 | 이미 `CANCELLED` 인 턴에 꼬리 `message_end` | false. ASSISTANT 행 없음 (취소 뒤 ai 가 더 쓴 경우) |
| 14 | 정산 트랜잭션 안에서 행 쓰기가 던진다 (repository 더블) | 롤백. 상태 `IN_PROGRESS`. 스트림에 `turn_failed` 없음 |
| 15 | Redis 가 빈 스트림 (키 없음), `Failed(TURN_TIMEOUT)` | `FAILED` · 행 없음 · `turn_failed` 가 쓰여 키가 생긴다 |

워치독 `FailStaleAgentChatTurnsServiceIT`

| # | 상황 | 기대 |
|---|---|---|
| 1 | `IN_PROGRESS` + 꼬리 `message_end`, 리더 없음 | 한 tick 에 `COMPLETED` + 행 |
| 2 | 꼬리 `token` 의 id 가 6분 전 (명시 id) | `FAILED(TURN_TIMEOUT)` · 부분 답 · `turn_failed` |
| 3 | 꼬리 `token` 1분 전 | 그대로 |
| 4 | 키 없음, `updated_at` 6분 전 | `FAILED(TURN_TIMEOUT)` · `turn_failed` 가 새 키에 |
| 5 | 키 없음, `updated_at` 1분 전 | 그대로 |
| 6 | `WAITING_APPROVAL` 인 턴, 꼬리 카드 6분 전 | 그대로 (안 본다) |
| 7 | 꼬리 `tool_approval_request` | `WAITING_APPROVAL` + 승인 행 |
| 8 | 턴 셋 중 하나가 정산에서 던진다 | 나머지 둘은 정산된다 |
| 9 | 두 인스턴스 흉내(같은 tick 을 스레드 둘이) | 행 한 벌 |

### API (`ApiTest`, 컨트롤러별)

`AgentChatControllerApiTest`

| # | 상황 | 기대 |
|---|---|---|
| 1 | `POST /messages` (ai 202) | 202 `{turnId}` · 턴 행 `IN_PROGRESS` · USER 행 · MockWebServer `takeRequest` 본문에 `turnId`·`toolCredentials`·`noteIds` |
| 2 | `POST /messages`, ai 500 | 202 `{turnId}` · 턴 `FAILED(UPSTREAM_ERROR)` · 스트림에 `turn_failed` |
| 3 | `POST /messages`, ai 400 | `FAILED(UPSTREAM_REJECTED)` |
| 4 | `POST /messages`, ai 연결 거부 | `FAILED(UPSTREAM_ERROR)` |
| 5 | 도는 턴이 있는데 `POST /messages` | 409 `AGENT_CHAT_TURN_IN_PROGRESS` + `activeTurnId`. ai 호출 0 |
| 6 | 남의 대화 | 404, ai 호출 0 |
| 7 | `POST …/resolve` (WAITING, ai 202) | 202 `{turnId}` · 턴 `IN_PROGRESS` · 승인 행 RESOLVING(claim) · ai 본문 `decision` |
| 8 | `resolve`, ai 404 | 404 `APPROVAL_NOT_FOUND` · 승인 행 PENDING 으로 되돌아감 · 턴 `WAITING_APPROVAL` |
| 9 | `resolve`, ai 500 | 오류 응답 · claim 되돌아감 · 카드 살아 있음 |
| 10 | `resolve` 더블 클릭 (동시 둘) | 하나만 202, 하나는 404. ai 호출 1 |
| 11 | `cancel` 도는 턴 | 204 · `CANCELLED` · 부분 답 · 취소 키 존재 · `turn_cancelled` |
| 12 | `cancel` 두 번 | 둘 다 204. 행·프레임 한 벌 |
| 13 | `cancel` `WAITING_APPROVAL` 턴 | 204 · `CANCELLED` · 승인 행은 PENDING 그대로(지금 규칙) · `GET /messages` 에 `pendingApproval` 없음 |
| 14 | `GET /messages` 도는 턴, 카드 없음 | `cursor: null` · `activeTurn` |
| 15 | `GET /messages` 도는 턴, 카드 하나 뒤 재개 중 | `cursor` = 카드의 id |
| 16 | `GET /messages` 도는 턴 없음 | `cursor: null` |
| 17 | `GET /messages` Redis 예외 | 200, `cursor: null` |

`AgentChatTurnEventsControllerApiTest` (SSE 는 `MockMvc` 의 `asyncDispatch` 또는 `TestRestTemplate` 로 실제 소켓. 기존 SSE ApiTest 방식을 따른다)

| # | 상황 | 기대 |
|---|---|---|
| 1 | 프레임 셋 있고 `after` 없음 | 셋 전부, `id:` 가 entry id, 순서 |
| 2 | `after` = 둘째 id | 셋째만 |
| 3 | `after` = 셋째 id (마지막) | 아무것도 안 오고 하트비트 |
| 4 | `Last-Event-ID` 헤더 = 둘째 id | 셋째만. 쿼리와 헤더 둘 다면 쿼리 |
| 5 | 열어 둔 채 `XADD` 한 건 | 200ms 안에 온다 |
| 6 | `message_end` 가 온다 | 정산이 **보내기 전에** 됐다: 프레임을 받은 시점에 `GET /messages` 에 ASSISTANT 행 · 스트림이 닫힌다 |
| 7 | `error` 뒤 정산이 `turn_failed` 를 쓴다 | `error` 받고, 이어 `turn_failed` 받고, 닫힌다 |
| 8 | `tool_approval_request` | 받고 닫힌다. 턴 `WAITING_APPROVAL` |
| 9 | 키 없음, 턴 `IN_PROGRESS` | 200 열림, 하트비트, 뒤에 `XADD` 하면 온다 |
| 10 | 키 없음, 턴 `COMPLETED` | 410 `AGENT_CHAT_STREAM_GONE` |
| 11 | 키 있음, 턴 `COMPLETED` | 재생 후 `message_end` 에서 닫힘 |
| 12 | 남의 대화 · 다른 대화의 턴 | 404 |
| 13 | 하트비트 | 10초 무음에 `: keepalive` (간격을 줄여 검사) |
| 14 | 구독 상한 | 65번째 503 |
| 15 | 클라이언트가 끊는다 | 서버 스레드가 끝난다(executor 활성 수 0). 턴은 그대로 |
| 16 | 두 클라이언트 | 둘 다 전부 받는다 |
| 17 | 취소 프레임 | `turn_cancelled` 받고 닫힘 |

### 인수 (`AcceptanceTest`, 한글 Steps)

| 흐름 | 단계 |
|---|---|
| `답이_흐르는_중에_새로고침하면_이어받는다` | 질문한다 → (ai 노릇) 프레임 넷 쓴다 → 스트림을 연다 → 둘 받고 끊는다 → 프레임 둘 더 쓴다 → 마지막 id 로 다시 연다 → 뒤 둘만 받는다 → `message_end` 쓴다 → 닫힌다 → 히스토리에 답 |
| `탭을_닫아도_답이_남는다` | 질문한다 → 프레임 쓴다 → 아무도 안 연다 → `message_end` → 워치독 한 번 → 히스토리에 답 |
| `중지하면_그때까지의_답이_남는다` | 질문한다 → 토큰 셋 → 스트림 연 채 중지한다 → `turn_cancelled` 받고 닫힘 → 히스토리에 세 토큰 합 → 취소 키 |
| `승인을_건너_같은_턴으로_이어진다` | 질문한다 → 카드까지 쓴다 → 카드 받고 닫힘 → 히스토리에 `pendingApproval`·`cursor`=카드 id → 승인한다(ai 202) → `cursor` 로 연다 → 재개 프레임 쓴다 → 받는다 → 히스토리에 THINKING 중복 없음 |
| `ai_가_거절하면_턴이_실패로_굳고_프레임이_온다` | ai 500 → 질문한다 → 202 → 스트림 연다 → 첫 프레임 `turn_failed` |
| `다른_인스턴스에서_굳혀도_한_번이다` | 정산 둘을 동시에 → 행 한 벌 (통합 3 과 같지만 API 진입에서) |

### Docs (`AgentChatControllerDocsTest`)

새 매핑 셋 + 변경 둘. `./gradlew clean openapi3` 로 경로 53 확인.

게이트: `./gradlew spotlessCheck build`.

## 12. 순서

1. 브랜치 `feature/app-541-turn-stream` (base `pro-44`, 워크트리 `.worktrees/app-541`). V 번호 확인
2. `AgentChatStreamKeys` · `StreamFrame` · 리더·라이터 + 통합 테스트 (배타 range · tail · TTL · 취소 키)
3. 정산 단위 + 통합 테스트 15 → `SettleAgentChatTurnService`
4. 워치독 테스트 9 → 재작성, 주기 1초
5. `AgentChatAiClient` (MockWebServer) → 명령 셋 컨트롤러 + ApiTest 17
6. 리더 + ApiTest 17
7. 인수 6
8. 삭제 §8, 마이그레이션, DocsTest, `clean openapi3` → docs 미러 복사 (docs 저장소에 커밋·push)
9. `spotlessCheck build` → PR `[APP-541] …` base `pro-44` → squash merge

## 13. 안 하는 것

- consumer group · 컨트롤 스트림 · Pub/Sub
- ai → server 콜백 받기
- `Last-Event-ID` 로 `after` 를 대체하기. 둘 다 받는다
- 프레임마다 DB 쓰기
- `CANCELLING` 상태
- 부분 답의 `refs`

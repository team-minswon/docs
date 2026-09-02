# APP-541 — AgentChat 프레임을 Valkey Stream 으로 (server)

저장소 `heymoa-server` · 브랜치 `pro-44` · 설계 [../../설계.md](../../설계.md) · 계약 [../../계약-변경.md](../../계약-변경.md)
web 쪽은 [../web/spec.md](../web/spec.md). **server 를 먼저 배포하면 web 이 깨진다** — 같은 창에 나간다.

---

## 0. 한 줄

`AgentChatEventBuffer` + `InMemoryAgentChatEventLog` + `AgentChatSeqAllocator` 를 지우고,
프레임을 `heymoa:turn:{turnId}` Stream 에 쓴다. 읽는 쪽은 `XRANGE` 폴링.

---

## 1. 지금 구조 — 무엇이 어디를 부르나

```
발행부 넷 ──▶ AgentChatEventPublishHandler.publish(chatId, name, data)
  릴레이 RelayAgentChatMessageService:308         ├─ seqAllocator.next(chatId)   번호
  취소   CancelAgentChatTurnService:46            ├─ eventBuffer.publish        링 → 구독자 큐
  워치독 FailStaleAgentChatTurnsService:40        └─ flushPending → eventLog    굳히기
  컨트롤러 AgentChatController:127,215

읽는 쪽
  SubscribeAgentChatEventsService  ① eventBuffer.subscribe ② eventLog.readAfter ③ 계획(replay·drainThrough·keepOpen)
  AgentChatStreamPump.pump         subscription.poll(10s) → null 이면 keepalive 주석
  GetAgentChatMessagesService:55   cursor = activeTurn.startSeq ?: eventLog.maxSeq ?: 0
  AgentChatController:282          resolve 의 resumeFrom = eventLog.maxSeq
```

**바꾸는 것은 `publish` 뒤와 `subscribe` 뒤다.** 발행부 넷과 pump 는 시그니처만 바뀐다.

---

## 2. 키와 엔트리

```
heymoa:turn:{turnId}      Stream   TTL 600초   MAXLEN ~ 10000
```

| 필드 | 값 |
|---|---|
| `event` | `token` `thinking_delta` `tool_call` … `message_end` `turn_started` `turn_failed` `turn_cancelled` |
| `data` | ai 가 준 JSON 문자열 그대로. server 는 안 판다 |

한 턴이 승인으로 갈려도 **같은 키다.** `turnId` 가 같다 — `resolve` 가 `claimed.turnId` 로 같은 턴을 재개한다. 승인 카드 뒤에 재개 프레임이 이어 붙는다.

### 쓰기 — `AgentChatStreamWriter` (신규, `agentchat/infra/redis/`)

```kotlin
@Component
class AgentChatStreamWriter(private val redis: StringRedisTemplate) {
    /** 돌려주는 값이 곧 커서다. */
    fun append(turnId: String, name: String, data: String): AgentChatCursor {
        val key = key(turnId)
        val record = StreamRecords.string(mapOf("event" to name, "data" to data)).withStreamKey(key)
        val id = redis.opsForStream<String, String>()
            .add(record, XAddOptions.maxlen(MAXLEN).approximateTrimming(true))
            ?: throw IllegalStateException("XADD 가 id 를 안 돌려줬다: $turnId")
        // 🔴 XADD 는 TTL 을 안 갱신한다 (valkey 9.1.2 실측). 매번 건다.
        // 🔴 GT 는 TTL 없는 키에 실패한다. 첫 번은 GT 없이 — expire() 는 무조건 덮어쓴다.
        redis.expire(key, TTL)
        return AgentChatCursor(turnId, id.value)
    }

    fun lastId(turnId: String): String? =
        redis.opsForStream<String, String>().reverseRange(key(turnId), Range.unbounded(), Limit.limit().count(1))
            .firstOrNull()?.id?.value

    fun exists(turnId: String): Boolean = redis.hasKey(key(turnId))

    companion object {
        fun key(turnId: String) = "heymoa:turn:$turnId"
        const val MAXLEN = 10_000L
        val TTL: Duration = Duration.ofSeconds(600)
    }
}
```

`EXPIRE … GT` 를 **안 쓴다.** 매번 600 으로 덮어쓰는 것이 `GT` 분기보다 짧고, 결과가 같다 (항상 「마지막 쓰기 + 600초」).
`XADD` + `EXPIRE` 를 파이프라인으로 묶는 것은 **재고 나서** — p99 가 문제면 `executePipelined`.

### 읽기 — `AgentChatStreamReader` (신규, 같은 패키지)

```kotlin
@Component
class AgentChatStreamReader(private val redis: StringRedisTemplate) {
    /** (after, +] . after 가 null 이면 처음부터. */
    fun readAfter(turnId: String, after: String?, count: Long = 200): List<AgentChatEvent> {
        val lower = after?.let { Range.Bound.exclusive(it) } ?: Range.Bound.unbounded()
        return redis.opsForStream<String, String>()
            .range(AgentChatStreamWriter.key(turnId), Range.of(lower, Range.Bound.unbounded()), Limit.limit().count(count))
            .map { AgentChatEvent(AgentChatCursor(turnId, it.id.value), it.value["event"]!!, it.value["data"]!!) }
    }
}
```

---

## 3. 커서

```kotlin
/** "{turnId}-{entryId}". turnId 13자 고정, entryId 안에 '-' 가 있어 split 금지. */
data class AgentChatCursor(val turnId: String, val entryId: String) {
    override fun toString() = "$turnId-$entryId"
    companion object {
        fun parse(raw: String?): AgentChatCursor? =
            raw?.takeIf { it.length > 14 && it[13] == '-' }?.let { AgentChatCursor(it.substring(0, 13), it.substring(14)) }
    }
}
```

`parse` 실패는 **커서 없음**이다. 던지지 않는다 — 배포 순간 옛 페이지가 `after=128` 을 보낸다.

```kotlin
// AgentChatEvent — seq: Long 을 cursor 로
data class AgentChatEvent(val cursor: AgentChatCursor, val name: String, val data: String)
// frameOf: .id(event.cursor.toString())
```

---

## 4. 발행 — `AgentChatEventPublishHandler`

```kotlin
// 전
fun publish(chatId: String, name: String, data: String)
fun flushPending(chatId: String)
// 후
fun publish(turnId: String, name: String, data: String) = writer.append(turnId, name, data)
```

`flushPending` 은 사라진다. 호출부 넷:

| 자리 | 바꾸는 것 |
|---|---|
| `RelayAgentChatMessageService:308` `publish(chatId,…)` | `turnId` 로 |
| `RelayAgentChatMessageService:332` `flushPending(chatId)` | **줄 삭제.** `ProgressTicker` 는 `touch` 만 남는다 |
| `CancelAgentChatTurnService:46` | `turnId` 로 |
| `FailStaleAgentChatTurnsService:40` | `turn.id` 로. `:51` `evictIdle` · `:57` `deleteSettledBefore` **삭제** |
| `AgentChatController:127` `turn_started` | `turnId` 로. payload 에서 **`startSeq` 제거** → `{"turnId":"…"}` |
| `AgentChatController:215` `turn_failed` | `turnId` 로 |

---

## 5. 구독 — `SubscribeAgentChatEventsService`

```kotlin
operator fun invoke(userId: String, chatId: String, after: String?): AgentChatEventStream
```

```
① requireOwnedChatWithCurrentMembership          그대로
② live = turnRepository.findLiveByChatId(chatId)
③ cursor = AgentChatCursor.parse(after)
④ 판정
     live == null                          → resync
     cursor != null && cursor.turnId != live.id → resync
     !writer.exists(live.id)               → resync
     else                                  → 스트림 (live.id, cursor?.entryId)
```

**resync** = `stream_resync` 한 프레임 보내고 닫는다. `id:` 는 **비운다** — 「바닥」 개념이 없다. web 은 `GET /messages` 로 다시 읽는다.

`keepOpen` = `live.status == IN_PROGRESS`. **`WAITING_APPROVAL` 은 열어 두지 않는다** — 지금 규칙 그대로 (:63-66).

`AgentChatEventStream` 에서 **`replay` · `drainThrough` 를 뺀다.** 스트림은 「구독 먼저, 재생 나중」의 이음매가 없다 — 커서 뒤를 계속 읽으면 그것이 재생이자 실시간이다.

```kotlin
data class AgentChatEventStream(val turnId: String, val startAfter: String?, val keepOpen: Boolean, val resync: Boolean)
```

---

## 6. pump — `AgentChatStreamPump`

`Subscription.poll(timeout)` 을 `reader.readAfter` 폴링으로 바꾼다. **하트비트 규칙은 그대로**: 10초 동안 프레임이 없으면 keepalive 주석.

```kotlin
internal fun pump(reader: AgentChatStreamReader, stream: AgentChatEventStream, emitter: SseEmitter,
                  pollInterval: Duration = POLL_INTERVAL, heartbeatInterval: Duration = HEARTBEAT_INTERVAL) {
    if (stream.resync) { emitter.send(SseEmitter.event().name(EVENT_STREAM_RESYNC).data("{}")); emitter.complete(); return }
    var after = stream.startAfter
    var quietSince = Instant.now()
    while (true) {
        val batch = reader.readAfter(stream.turnId, after)
        for (event in batch) {
            if (runCatching { emitter.send(frameOf(event)) }.isFailure) return
            after = event.cursor.entryId
            if (event.name in STREAM_CLOSING_EVENTS) { emitter.complete(); return }
        }
        if (batch.isNotEmpty()) { quietSince = Instant.now(); continue }   // 더 있을 수 있다. 바로 다시
        if (!stream.keepOpen) { emitter.complete(); return }               // 도는 턴 없음 → 밀린 것만 주고 닫기
        if (Duration.between(quietSince, Instant.now()) >= heartbeatInterval) {
            if (runCatching { emitter.send(frameOf(null)) }.isFailure) return
            quietSince = Instant.now()
        }
        Thread.sleep(pollInterval.toMillis())
    }
}
val POLL_INTERVAL: Duration = Duration.ofMillis(200)
```

`XREAD BLOCK` 안 쓴다 — 연결마다 Redis 커넥션을 문다. Pub/Sub 안 쓴다 — 알림 유실 = 영구 정지.

📌 **폴링은 브라우저가 붙어 있는 동안만 돈다.** `subscriptionExecutor` 상한(지금 값 그대로)이 곧 동시 폴링 상한이다.

---

## 7. 컨트롤러

### `POST /messages` (:107)

```kotlin
// 전: eventBuffer.subscribe(chatId) → pump(subscription, emitter, drainThrough = started.startSeq)
// 후:
val stream = AgentChatEventStream(turnId = started.turnId, startAfter = null, keepOpen = true, resync = false)
subscriptionExecutor.execute { pump(reader, stream, emitter) }
```

`turn_started` 를 **릴레이보다 먼저** `XADD` 하는 규칙은 그대로 — 이 턴의 첫 엔트리여야 한다.

### `GET /events` (:181)

```kotlin
@RequestParam(required = false) @Size(max = 64) after: String?
```

### `POST …/resolve` (:256)

```kotlin
// 전: resumeFrom = eventLog.maxSeq(chatId); cursor = maxOf(after ?: 0, resumeFrom)
// 후:
val tail = writer.lastId(claimed.turnId)          // 승인 카드가 마지막 엔트리다
val stream = AgentChatEventStream(claimed.turnId, startAfter = tail, keepOpen = true, resync = false)
```

`after` 는 **받되 안 쓴다** — 승인 카드 뒤부터가 정의상 유일한 시작점이다. 계약에서 파라미터를 뺀다 ([계약 변경](../../계약-변경.md)).

`StartedTurn.startSeq` · `AgentChatTurn.startSeq` 컬럼 · `agent_chats.last_seq` 컬럼 · `AgentChatRepository.allocateSeqBlock` → **삭제.** Flyway 다음 번호로 두 컬럼 drop.

---

## 8. `GET /messages` 의 `cursor`

```kotlin
// GetAgentChatMessagesService:55
// 전: cursor = activeTurn?.startSeq ?: eventLog.maxSeq(chatId) ?: 0
// 후: cursor = activeTurn?.let { AgentChatCursor(it.id, writer.lastId(it.id) ?: "0-0").toString() }
```

`AgentChatMessagesResponse.cursor: Long` → `String?`. **도는 턴이 없으면 `null`** — 물을 스트림이 없다.

`"0-0"` 은 스트림이 아직 비었을 때 (턴 행은 있는데 `turn_started` 가 아직 안 찍힌 찰나). `XRANGE (0-0 +` 는 처음부터다.

---

## 9. 부분 답 저장

`RelayAgentChatMessageService.settleTurn` 에서, **`CANCELLED` · `FAILED` 로 실제로 굳혔을 때만**:

```kotlin
val partial = reader.readAfter(turnId, null, count = MAXLEN)
    .filter { it.name == "token" }
    .mapNotNull { agentChatEventPayloads.delta(it.data) }
    .joinToString("")
if (partial.isNotEmpty()) appendAgentChatMessageHandler.appendAssistant(chatId, turnId, partial, emptyList())
```

`settle` 이 `false` 면 남이 굳혔고 그쪽이 저장한다. 두 번 안 한다.
`refs` 는 빈 리스트 — `message_end` 가 없으니 참조가 없다.
**`COMPLETED` 는 지금 그대로** `finalContent` 를 쓴다. 재구성 안 한다.

취소 경로는 `CancelAgentChatTurnService` 가 굳히므로 **그쪽에서** 저장한다 — 릴레이는 0행을 받고 나갈 뿐 굳히지 않는다. 즉 부분 답 저장 자리는 **둘**이다: 취소 서비스, 릴레이의 실패 경로. 워치독(`failStale`)은 셋째 — 5분 동안 진전이 없었다는 뜻이라 부분 답이 있어도 저장한다.

📌 `agentChatEventPayloads.delta(data)` 는 없으면 만든다 (`{"delta":"…"}` 에서 꺼내기).

---

## 10. 지우는 것

```
application/AgentChatEventBuffer.kt              + Test
application/InMemoryAgentChatEventLog.kt         + Test
application/AgentChatEventLog.kt                 인터페이스도. 구현이 하나라 인터페이스가 거짓말
application/AgentChatSeqAllocator.kt             + IT
application/dto/AgentChatEventReplay.kt
AgentChatEventStream.replay · drainThrough
StartedTurn.startSeq · AgentChatTurn.startSeq · AgentChat.lastSeq · allocateSeqBlock
test/SubscribeAgentChatEventsGapTest.kt          링·로그 이음매 검사 — 이음매가 없어진다
```

`AgentChatTurnCreationHandler:55` 의 `agentChatRepository.touch(chatId)` 가 `updated_at` 을 이미 민다. SeqAllocator 의 「목록 정렬을 여기서 잡는다」는 주석은 **중복이었다.**

---

## 11. 테스트

`ValkeyContainerInitializer` 가 `AbstractIntegrationTest` 에 이미 붙어 있다. IT 는 그냥 Valkey 를 쓴다.

**구현 보고 쓰지 않는다. 기대를 먼저 쓰고 빨간 것을 본다.**

### `AgentChatCursorTest` (단위)

| | 기대 |
|---|---|
| `parse("01K4XABCDEFGH-1735689600000-0")` | `turnId="01K4XABCDEFGH"`, `entryId="1735689600000-0"` |
| `parse("128")` · `parse("")` · `parse(null)` | `null` |
| `parse("01K4XABCDEFGH-")` | `null` (길이 14) |
| `toString()` 왕복 | 원본과 같다 |

### `AgentChatStreamWriterIT`

| | 기대 |
|---|---|
| `append` 3회 → `readAfter(null)` | **정확히 3개**, 넣은 순서 |
| `append` 3회 → `readAfter(첫번째.entryId)` | **정확히 2개** |
| `append` 1회 → `redis.getExpire(key)` | `> 0` 이고 `≤ 600` |
| `append` 2회, 사이에 `expire(key, 10)` → `getExpire` | **다시 600 근처.** 갱신됐는지 |
| `lastId` | 마지막 `append` 가 돌려준 entryId 와 같다 |
| `exists` — 없는 turnId | `false` |

### `SubscribeAgentChatEventsServiceIT` (기존 파일 재작성)

| | 기대 |
|---|---|
| 남의 대화 | `AgentChatNotFoundException`. **스트림 열기 전** |
| 도는 턴 없음 | `resync=true` |
| 커서 turnId ≠ live | `resync=true` |
| 스트림 키 없음 (턴 행만) | `resync=true` |
| 커서 없음, 도는 턴 | `startAfter=null`, `keepOpen=true` |
| 낡은 숫자 커서 `"128"` | 커서 없음과 같다 |
| `WAITING_APPROVAL` | `keepOpen=false` |

### `AgentChatStreamPumpTest` (단위, reader 는 손으로 만든 가짜)

| | 기대 |
|---|---|
| 프레임 3개 뒤 `message_end` | 4개 보내고 `complete` |
| `keepOpen=false`, 프레임 0 | 즉시 `complete` |
| `keepOpen=true`, 프레임 0, heartbeat 50ms, poll 10ms | 60ms 안에 keepalive 주석 ≥ 1 |
| `resync=true` | `stream_resync` 하나, `id:` 없음, `complete` |
| `send` 가 던짐 | 조용히 return. `complete` 안 부름 |

> 가짜 reader 는 **호출 횟수를 센다.** 「프레임이 나갔다」만 보면 무한 루프를 못 잡는다.

### 🔴 두 인스턴스 — `AgentChatCrossInstanceIT`

**Spring 컨텍스트 두 개 안 띄운다.** `AgentChatStreamWriter` / `Reader` 를 **`StringRedisTemplate` 으로 손으로 두 벌 만든다** — 같은 컨테이너, 다른 객체.

| | 기대 |
|---|---|
| A.append × 3 → B.readAfter(null) | 3개 |
| A.append token, B.append `turn_cancelled`, A.append token | `readAfter` 가 **3개를 그 순서로** |
| 위 상황을 pump 로 | `turn_cancelled` 에서 닫힌다. **뒤의 token 은 안 나간다** |

### 부분 답 — `RelayAgentChatMessageServiceIT` · `CancelAgentChatTurnServiceIT` 에 추가

기존 IT 의 `MockServers.ai` + `sse(...)` 패턴을 쓴다.

| | 기대 |
|---|---|
| token 3 → 취소 (settle 성공) | `ASSISTANT` 행 **1개**, 내용 = delta 셋 이어 붙임 |
| token 0 → 취소 | `ASSISTANT` 행 **0개** |
| token 3 → 취소, `settle` 이 `false` | **0개** |
| token 3 → `message_end` | 지금과 같다. `content` 그대로 |
| token 3 → ai 가 `error` → `FAILED` | **1개**, delta 셋 |

### 하지 않는 것

- TTL 만료를 `sleep` 으로 안 기다린다. `getExpire` 를 본다
- entry id 리터럴을 안 단언한다. Redis 가 정한다
- 「비어 있지 않다」 대신 **개수**를 단언한다

---

## 12. 실패 모드

| | |
|---|---|
| Valkey 죽음 | 릴레이가 `XADD` 에서 던짐 → `FAILED`. **새 단일 장애점.** 기동은 안 막는다 (`StringRedisTemplate` 은 lazy) |
| 장애 조치 후 entry id 재발급 | 프레임 중복. 감수 — 정본은 Postgres |
| MAXLEN 초과 | 앞이 잘린다. 부분 답 저장이 앞을 잃는다. 1만 토큰 답은 현재 없다 (**안 쟀다**) |
| 배포 순간 낡은 커서 | `parse` null → 처음부터. 화면이 잠깐 두 벌 그릴 수 있다 — web 이 resync 로 정리 |

---

## 13. 완료 기준

- [ ] 2대에서 새로고침해도 답이 이어진다
- [ ] 2대에서 취소가 200ms 안에 화면에 닿는다
- [ ] 중지한 답이 새로고침 후 남아 있다
- [ ] §10 목록이 전부 지워졌다
- [ ] `./gradlew test` 초록. 스위트 건수가 **줄었다** (지운 테스트만큼) — 늘었으면 뭔가 안 지웠다
- [ ] 계약 미러 갱신: `openapi3-server.yml` · `asyncapi-web-server.yml` · `agent-chat-flow.md`

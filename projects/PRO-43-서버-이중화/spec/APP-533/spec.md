# 프로세스 메모리에 있던 상태 셋을 Valkey 로 옮긴다

- 이슈: [APP-533](https://linear.app/minswon/issue/APP-533) · **heymoa-server**
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 계약 변경: 없음 — **인터페이스가 이미 갈라져 있어 부르는 쪽은 한 줄도 안 바뀐다**
- 선행: ✅ [APP-527](../APP-527/spec.md) (2026-09-01 완료) · ✅ [APP-535](../APP-535/spec.md) (완료 — 스키마는 APP-454 가 이미 고쳐 둬서 할 일이 없었다)
- **ECS 를 안 기다린다.** 현재 EC2 두 대가 `sgr-039ba9662ee69b1b5` (`6379 ← heymoa-app-sg`) 로 Valkey 에 이미 닿는다

## 무엇이 문제인가

채팅 상태 둘이 프로세스 메모리에 있다. 커서는 DB 에서 오고 내용은 로그에서 오는데,
**2대가 되면 그 둘이 갈린다.**

```kotlin
// GetAgentChatMessagesService.kt:55
cursor = activeTurn?.startSeq ?: eventLog.maxSeq(chatId) ?: 0
```

| | 2대에서 |
|---|---|
| 턴이 **안** 도는 중 | ✅ 멀쩡하다. 완성된 답은 `agent_chat_messages` 에 있다 |
| 턴이 **도는** 중 | 🔴 커서는 DB 라 정상값, `running` 도 DB 라 true. 그런데 `readAfter` 가 보는 로그는 B 의 인메모리라 **비어 있다** |

**스트림이 열린 채 유지되는데 프레임이 한 장도 안 온다.** 하트비트만 나간다.
오류가 안 나서 더 나쁘다.

## 이렇게 만든다

**자원은 [APP-527](../APP-527/spec.md)가 만든다.** 이 이슈는 코드만 맡는다.

### 코드 둘 — 순서가 있다

**① `ValkeyAgentChatEventLog`** — `appendAll` · `readAfter` · `maxSeq` · `deleteSettledBefore` 넷.
`@Primary` 만 옮긴다. 인터페이스 주석이 *"Redis 로 갈아타는 자리가 여기이고, 부르는 쪽은
한 줄도 안 바뀐다"* 고 적어 뒀다.

**② SSE 교차 인스턴스 알림** — ①의 채널을 재사용한다. **Pub/Sub 은 알림만 나르고 내용은
ZSet 에서 읽는다.** 그래서 Pub/Sub 이 하나 놓쳐도 다음 알림에서 커서가 메운다.

> 🔴 **2026-09-01 정정 — 「`LOG_RETENTION` 은 `EXPIRE` 로 간다」가 틀렸다.**
> `deleteSettledBefore` 는 조용한 것만으로 안 지운다. **도는 턴이 있으면 조용해도 안 지운다**
> (`turnRepository.findLiveByChatId(chatId) != null`). TTL 은 그걸 모른다.
>
> 그리고 **그 둘이 겹치는 자리가 정확히 이 규칙이 지키려던 경우다** — 승인 카드를 띄운 채
> 오래 나갔다 온 사람. 턴은 살아 있고 프레임은 안 나오므로 **조용하다.** 순수 TTL 로 옮기면
> 그 사람의 재생이 사라진다. `InMemoryAgentChatEventLog` KDoc 이 이걸 명시해 뒀다.
>
> **그래서 TTL 은 정책이 아니라 안전망이다.** 프로세스가 죽어 청소부가 못 돈 키를 위해
> 길게(시간 단위) 걸어 두고, 5분 정책은 **청소부가 그대로 들고 간다.**

⚠️ **상한 셋 중 Valkey 가 대신할 수 있는 것이 없다.**

| 상한 | 인메모리 | Valkey 로 옮기면 |
|---|---|---|
| `LOG_RETENTION` 5분 | 조용함 **AND** 도는 턴 없음 | ⚠️ TTL 로 못 옮긴다 (위) |
| `SETTLED_EVENTS_KEPT` 2_000 | **굳은 프레임만** 앞에서 버린다 | ⚠️ `ZREMRANGEBYRANK` 로 개수는 되는데 **「굳은 데까지만」이 안 된다** |
| `SAFETY_VALVE_EVENTS` 20_000 | 살아 있는 것도 버린다 | ✅ `ZREMRANGEBYRANK` 로 그대로 |

가운데 것 때문에 **`settledThrough` 를 키로 들어야 한다.** 인메모리는 그것을 덱의 인덱스로
들고 있는데, ZSet 에는 인덱스가 없으므로 **마지막 종료 프레임의 seq** 를 따로 저장한다.

## 무엇을 포기했나

**Stream 을 안 쓴다.** 장점 다섯 중 넷은 쓸 자리가 없고(라이브 테일은 Pub/Sub 이, ID 는
`AgentChatSeqAllocator` 가, 소비자 그룹은 브라우저가 커서를 들어 논다), `MAXLEN` 트림은
**오히려 손해**다 — 긴 답이 자기 머리를 먹는다.

📌 **채팅 로그를 Postgres 테이블로 둘지는 열린 결정이다.** 테이블 하나면 되고 트랜잭션 정합도
공짜지만, 5분 뒤 버릴 프레임이 WAL·백업·복제에 다 실린다. **착수 시점에 정한다** —
Valkey 는 이 문서 때문에 어차피 서 있으므로 늦게 정해도 비용이 0이다.

## 🔴 넷째 자리 — 번호 발급 (2026-09-01 전수 스캔에서 나왔다)

**이 이슈가 만드는 버그다.** 프로세스 메모리를 전수로 훑다가 나왔고, 앞 판이 이 자리를
「✅ 이미 안전」으로 판정해 뒀었다.

`AgentChatSeqAllocator` 가 DB에서 1,000짜리 블록을 떼어 메모리에 든다. 상대 증가 UPDATE라
**블록은 안 겹친다** — 거기까지가 앞 판이 본 것이다. **겹침이 아니라 순서가 깨진다.**

블록이 **한 번도 안 비워지므로**(`blocks` 맵에 `remove` 가 없다) 두 인스턴스가 같은 대화에
대해 서로 다른 높이의 블록을 오래 든다.

```
A: [1..1000] 의 51 에 있다      B: [1001..2000] 의 1050 에 있다

턴 1 → B → 1001..1050
턴 2 → A → 51..100          ← 시간은 뒤인데 번호가 앞이다
```

공유 로그(ZSet)는 seq 로 정렬하므로 `readAfter(50)` 이 `[51..100, 1001..1050]` 을 준다.
브라우저는 **턴 2 뒤에 턴 1의 답이 이어 붙은 것**을 본다. 오류는 안 난다.

⚠️ **지금은 안 난다** — 로그가 인스턴스마다 따로라 안 섞인다. **①이 로그를 공유로 옮기는
순간 두 인스턴스의 번호가 한 정렬 축 위에 놓인다.** 그래서 ①과 **같은 이슈**여야 한다.

`AgentChatEventLog` 주석이 지킬 방법을 적어 뒀는데 그것이 인스턴스 안에서만 성립한다.

> *"번호 순서로만 커밋된다. … 지키는 방법은 **대화당 플러시 직렬화** 하나다."*

**고침: 턴마다 블록을 뗀다.** 그러면 턴 N+1 이 어느 인스턴스든 턴 N 보다 큰 번호를 받는다.
대가는 턴당 UPDATE 하나인데, 저장소가 턴 시작마다 `updated_at` 을 미는 UPDATE 를 **이미
하고 있다.** 캐시로 아끼려던 것은 「답 하나에 수백 UPDATE」이지 턴당 하나가 아니다.

🔴 **검증을 「seq 가 안 겹치나」로 쓰면 안 된다** — 겹침이 아니라 순서가 깨지므로 **버그가
있어도 통과한다.** 두 번째 답의 seq 가 첫 번째 답의 최대 seq 보다 **큰지**를 본다.

## 전수 스캔 — 프로세스 메모리에 사는 것 (2026-09-01)

| 자리 | 2대에서 | 이 이슈가 |
|---|---|---|
| `TranscriptionStreamHandler.contexts` | ✅ WebSocket 이 TCP 로 귀속 | — |
| `TranscriptionStompController.connections` | ✅ 같음 | — |
| `NoteTopicSubscriptionInterceptor.subscriptions` | ✅ 자기 구독만 재검증 | — |
| `InMemoryAgentChatEventLog.logs` | 🔴 재생이 빈다 | ① |
| `AgentChatEventBuffer.buffers` | 🔴 반만 닿는다 | ② |
| STOMP simple broker | 🔴 반만 닿는다 | ③ |
| **`AgentChatSeqAllocator.blocks`** | 🔴 **순서가 깨진다** | ④ (위) |

곁가지로 확인한 것: **Caffeine·`@Cacheable` 0건.** 스케줄러 여덟은 전부 안전하다 —
아웃박스는 `pg_try_advisory_xact_lock`, 워치독들은 행 잠금, keepalive 는 자기 `contexts`
만 돈다, 구독 재검증은 자기 구독만 훑는다.

## 범위 밖

- 노트 토픽 릴레이 — 이 문서
- AI↔Spring 을 Stream 으로 — 📌 [안 하는 것 A](../../docs/안-하는-것.md)

## 어떻게 실패하나

| | |
|---|---|
| `maxmemory-policy` 가 기본값 | `volatile-lru` 가 **TTL 붙은 우리 로그 키를 먼저 쫓아낸다.** 재생이 조용히 빈다 |
| reader endpoint 로 읽는다 | 복제 지연이 **재생 구멍**으로 보인다 |
| 장애 조치 후 DNS 를 안 다시 푼다 | 조치가 끝나도 옛 노드를 계속 부른다 |
| Valkey 가 죽는데 앱이 같이 죽는다 | 채팅은 열화되어야지 기동을 막으면 안 된다 |

## 다 됐다고 판단하는 기준

- **테스트를 먼저 쓴다.** 인메모리로 돌리면 통과하고 Valkey 구현으로 돌리면 **빨간불**인 것부터.
  특히 `deleteSettledBefore` 는 의미가 TTL 로 바뀌므로 구현을 보고 쓰면 거울이 된다
- **목을 만들지 않는다.** `valkey/valkey` 를 testcontainers 로 띄운다 — 발행자 자가 수신 같은
  성질은 실물이 아니면 존재조차 모른다. 상위 층 테스트는 **인메모리 그대로 둔다**
- 같은 컨테이너에 클라이언트 둘을 붙여 **「A 가 쓰고 B 가 읽는다」를 한 테스트 안에서** 본다
- 서버를 재시작하고 `GET /events?after=` 로 재생이 이어진다
- Valkey 를 **일부러 끊고** 앱이 안 죽는다

---

## 그리고 노트 토픽 — 같은 구멍의 셋째 면

STOMP 브로커가 **simple broker** 다.

```kotlin
// TranscriptionStompConfig.kt:31
registry.enableSimpleBroker("/queue", "/topic")
```

구독자 목록이 **JVM 안에만** 있다. 한 대일 땐 그것이 곧 전원이었지만, 둘이 되면
`/topic/notes/{id}` 로 나가는 이벤트가 **자기 JVM 에 붙은 절반에게만 닿는다.**

🔴 **오류가 안 난다.** 서버 #2 에 붙은 사람의 화면이 조용히 멈춘다.

⚠️ `/user/queue/...` 는 안전하다 — `convertAndSendToUser(connection.stompSessionId, ...)`
(`TranscriptionStompController.kt:192`) 라 **그 연결이 있는 JVM 에서만** 의미가 있고,
WebSocket 은 Upgrade 시점에 TCP 로 이미 그 인스턴스에 귀속된다.

⚠️ **web 이 아는 것은 여섯 종뿐이다.** 두 종이 조용히 버려지므로
[APP-535](../APP-535/spec.md)가 **이 이슈보다 먼저** 나가야 한다.

> 🔴 **2026-09-01 정정 — 이미 여덟 종이다.** `heymoa-web` 의 `note-topic-protocol.ts` 가
> `context-candidates/contract.ts` 의 `contextCandidateChangedSchema`·`contextBatchAppliedSchema`
> 를 가져와 union 에 넣고 있고, `reduceContextEvent` 가 그 본문을 실제로 소비한다.
> **APP-454(`7c6b75f`)가 고쳤다** — 이 묶음을 쓸 때는 6종이었고 그 뒤에 바뀌었다.
> 그래서 **web 쪽에 할 일이 없다.**


## 릴레이는 이렇게 만든다

### 손으로 짠 릴레이 — 약 50줄

`StompBrokerRelay` 는 못 쓴다. **Valkey 는 STOMP 를 말하지 않는다** — 그 설정은 RabbitMQ 나
ActiveMQ 같은 STOMP 브로커를 전제한다. simple broker 를 그대로 두고 발행/구독만 얹는다.

```
발행 → Valkey PUBLISH heymoa:note:{id}
구독 → 받으면 자기 JVM 의 simple broker 로 convertAndSend
```

> 🔴 **2026-09-01 정정 — 「자기 발행을 걸러야 한다」가 틀렸다. 안 거르는 쪽이 맞다.**
>
> 발행 자리가 **하나뿐이다** — `NoteTopicEventListener.publish` 의
> `messagingTemplate.convertAndSend("/topic/notes/{id}", message)` 한 줄
> (`NoteTopicEventListener.kt:34`). 그 한 줄을 `PUBLISH` 로 **바꾸면**(더하는 게 아니라)
> 로컬 전달이 사라지고, 구독 쪽이 **자기 것까지 포함해** 전부 배달한다.
>
> ```
> 걸러야 하는 설계:  로컬 convertAndSend + PUBLISH  → 구독자가 instanceId 로 자기 것 제외
> 안 걸러도 되는 설계:            PUBLISH          → 구독자가 전부 convertAndSend
> ```
>
> 아래가 `instanceId` 도, 필터도, 이중 수신 버그도 **없다.** 발행 자리가 여럿이었으면
> 이 선택지가 없었을 텐데 하나다.
>
> **대가:** Valkey 가 죽으면 **자기 인스턴스 뷰어도** 멈춘다. 위 설계면 절반은 살았다.
> 절반만 도는 화면이 더 낫다고 보지 않는다 — 어느 쪽 사용자가 보이고 안 보이는지가
> 붙은 인스턴스로 갈려서 **증상이 사람마다 다르다.** 그리고 **녹음하는 사람은 어느 쪽이든
> 무사하다**: `/user/queue` 는 `convertAndSendToUser` 라 이 경로를 안 탄다.
>
> ⚠️ 그래도 **한 대에서 프레임이 두 번 안 오는지는 본다.** 설계로 없앴다는 것과 실제로
> 없다는 것은 다르다.

⚠️ **`traceparent` 를 메시지에 실어 구독 쪽에서 컨텍스트를 복원한다.** 안 하면 트레이스가
서버 #1 의 발행에서 끝나고 서버 #2 가 새 트레이스를 연다 — 하필 「뷰어에게 전사가 안 갔다」를
쫓을 때 그 구간이 안 보인다. **이중화가 만드는 사각지대라 릴레이와 같은 이슈여야 한다**
([관측](../../docs/관측.md)). 나중에 붙이면 안 붙는다.

## 릴레이에서 포기한 것

**메시지 유실을 감수한다.** Pub/Sub 은 놓칠 수 있다. 전사 화면은 **다음 프레임이 덮으므로**
그래도 된다 — 이것이 채팅 로그(ZSet, 이 문서)와 갈리는 지점이다.

**구독 상한 100 을 안 건드린다.** JVM 마다라 2대면 실효 200 이다. 상한을 낮추는 것이 아니라
**근거를 다시 재는 것**이 맞는데, 안 쟀다.

## 릴레이 범위 밖

- 채팅 재생·SSE — 이 문서
- web 스키마 8종 — [APP-535](../APP-535/spec.md)
- `stomp-outbound` 스레드 4개 — vCPU 기준이라 Fargate 에서 근거가 낡는다. 별건
- 맥락 lane 을 켜는 것 — 이 이슈는 **스키마만** 맞춘다

## 릴레이가 어떻게 실패하나

| | |
|---|---|
| 🔴 자기 발행을 안 거른다 | 붙어 있는 브라우저가 프레임을 **두 번** 받는다 |
| [APP-535](../APP-535/spec.md) 를 나중에 낸다 | 그 사이 맥락 이벤트 둘이 **오류 없이** 사라진다 |
| `traceparent` 를 안 싣는다 | 팬아웃 구간이 트레이스에서 통째로 빈다 |
| Valkey 가 죽는다 | 뷰어 화면이 멈춘다. **녹음하는 사람은 무사해야 한다** — `/user/queue` 는 Valkey 를 안 탄다 |

## 릴레이 완료 기준

- **한 대에서 먼저**: 프레임이 두 번 안 온다 (자가 수신 함정)
- **2대에서**: 시크릿 창 둘로 같은 노트를 열어 한쪽에서 녹음하면 **다른 쪽 화면이 움직인다**
- 뷰어에게 전사가 가는 경로를 Tempo 에서 **한 트레이스로** 볼 수 있다

---

## 착수 계획 — 2026-09-01

**지금 시작할 수 있다.** Valkey 가 섰고(APP-527) 현재 EC2 가 이미 닿는다. ECS 를 안 기다린다.

### 순서 — 쉬운 것부터가 아니라 함정이 적은 것부터

```mermaid
flowchart LR
    P0["0. 붙는다<br/>Lettuce + testcontainers"] --> PA["1. A 릴레이<br/>발행 한 줄 + 구독"]
    P0 --> PC["2. C 채팅 로그<br/>Lua + 키 셋"]
    PC --> PD["3. D SSE 알림<br/>C 의 채널 재사용"]

    classDef s fill:#fff3e0,stroke:#e65100,color:#000
    class P0,PA,PC,PD s
```

⚠️ **이전 판은 C → D → A 였다(「A 가 가장 넓게 퍼지니 마지막」).** 뒤집는다. A 는 **파일
하나에 한 줄**이고 C 는 상태 셋을 Lua 로 옮기는 일이다. **A 를 먼저 내면 Valkey 배선
자체가 프로덕션에서 검증된 채로 C 를 시작한다.**

| | 무엇 | 크기 |
|---|---|---|
| **0** | 의존성·연결·`ValkeyContainerInitializer` | 배선만 |
| **1 · A** | 노트 토픽 릴레이 | 발행 **한 줄 교체** + 구독 리스너 |
| **2 · C** | `ValkeyAgentChatEventLog` | **여기가 이 이슈의 전부다.** 아래 함정 셋 |
| **3 · D** | SSE 교차 인스턴스 알림 | C 의 채널을 재사용 |

### C 의 함정 셋 — 코드를 읽고 찾았다

**① 키가 하나가 아니라 셋이다.**

`InMemoryAgentChatEventLog.ChatLog` 가 드는 상태가 넷인데 ZSet 하나로 안 접힌다.

| 인메모리 | Valkey |
|---|---|
| `events: ArrayDeque` | ZSet `heymoa:chat:{id}:log` (score = seq) |
| `floor` (버려진 마지막 번호) | String `…:floor` — **`readAfter` 가 목록과 같이 돌려준다** |
| `settledThrough` (덱 인덱스) | String `…:settled` — **인덱스가 아니라 seq 로** 바꿔 든다 |
| `lastAppendedAt` | ZSet 의 TTL 로 대신한다 (안전망용) |

**② `compute` 가 주던 원자성이 사라진다 — Lua 로 되산다.**

인메모리는 `ConcurrentHashMap.compute` 안에서 **넣고·트림하고·`floor` 를 올리는 셋을 한
임계 구역**에서 한다. KDoc 이 *"밖에서 읽는 상태가 하나도 없는 것이 그 성립 조건"* 이라고
못 박아 뒀다. Valkey 에서 명령 셋으로 흩으면:

```
append 가 트림하는 사이에 readAfter 가 끼어든다
→ 목록은 트림 전, floor 는 트림 후를 뜬다
→ 브라우저가 「floor 아래는 없다」고 믿고 이미 받은 것을 버린다
```

`appendAll` 과 `readAfter` **둘 다 Lua 스크립트**여야 한다. 명령이 몇 개냐가 아니라
**「목록과 바닥을 한 값으로 준다」는 인터페이스 계약**이 원자성을 요구한다.

**③ `deleteSettledBefore` 는 TTL 이 아니다.** 위 정정 참고. 청소부가 정책을 그대로 들고
가고 TTL 은 **프로세스가 죽어 청소부를 못 돈 키**를 위한 안전망(시간 단위)이다.
`logs.keys` 순회가 `SCAN` 이 된다.

### A 의 함정 하나 — 순서

`setPreservePublishOrder(true)` 가 켜져 있다 (`TranscriptionStompConfig.kt:36`). 그런데
Pub/Sub 을 끼우면 **구독 쪽 배달 순서가 새 변수**가 된다.

`RedisMessageListenerContainer` 에 풀을 물리면 같은 노트의 partial 둘이 **뒤바뀌어**
`convertAndSend` 될 수 있다. 그러면 화면의 글자가 **뒤로 간다.** 오류는 안 난다.

**구독 배달은 노트 단위로 순서를 지켜야 한다.** 가장 싼 답은 리스너를 단일 스레드로 두는
것이고, 그게 병목이면 노트 id 로 해싱한다. ⚠️ **어느 쪽이 필요한지 안 쟀다** — 지금
프레임 율(초당 partial 수)을 모른다.

### 무엇을 먼저 재나

- 프레임 율 — 릴레이 순서 설계가 여기 달렸다
- 턴 하나의 `eventCount` — `SETTLED_EVENTS_KEPT 2_000` 이 여태 **안 잰 값**이다
  (`InMemoryAgentChatEventLog` KDoc 이 재는 법까지 적어 뒀다: 릴레이가 턴마다 찍는다)

### 열린 결정 하나 — 채팅 로그를 Postgres 로 둘 수도 있다

⚠️ **위 함정 셋 중 둘(원자성·상한)이 Postgres 에서는 공짜다.** 트랜잭션이 있고 `DELETE
… WHERE` 가 「굳은 데까지만」을 그대로 쓴다. 대신 5분 뒤 버릴 프레임이 WAL·백업·복제에
다 실린다.

**A 를 먼저 내면 이 결정을 미룰 수 있다** — A 는 Postgres 로 못 하므로 Valkey 는 어차피
쓰이고, C 의 저장소 선택은 A 가 프로덕션에서 도는 것을 보고 정하면 된다.

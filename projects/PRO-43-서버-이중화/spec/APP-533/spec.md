# 프로세스 메모리에 있던 상태 셋을 Valkey 로 옮긴다

- 이슈: [APP-533](https://linear.app/minswon/issue/APP-533) · **heymoa-server**
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 계약 변경: 없음 — **인터페이스가 이미 갈라져 있어 부르는 쪽은 한 줄도 안 바뀐다**
- 선행: 🔴 [APP-527](../APP-527/spec.md) (Valkey) · [APP-535](../APP-535/spec.md) (스키마 8종이 **먼저**)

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

⚠️ **상한 셋 중 하나만 Valkey 가 대신한다.** `LOG_RETENTION 5분` 은 `EXPIRE` 로 가지만,
`SETTLED_EVENTS_KEPT 2_000` 은 「굳었고 조용하다」라 **개수로 표현이 안 되므로 앱에 남는다.**

## 무엇을 포기했나

**Stream 을 안 쓴다.** 장점 다섯 중 넷은 쓸 자리가 없고(라이브 테일은 Pub/Sub 이, ID 는
`AgentChatSeqAllocator` 가, 소비자 그룹은 브라우저가 커서를 들어 논다), `MAXLEN` 트림은
**오히려 손해**다 — 긴 답이 자기 머리를 먹는다.

📌 **채팅 로그를 Postgres 테이블로 둘지는 열린 결정이다.** 테이블 하나면 되고 트랜잭션 정합도
공짜지만, 5분 뒤 버릴 프레임이 WAL·백업·복제에 다 실린다. **착수 시점에 정한다** —
Valkey 는 이 문서 때문에 어차피 서 있으므로 늦게 정해도 비용이 0이다.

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

🔴 **발행자가 자기 메시지를 받는다.** 안 거르면 자기에게 붙은 브라우저가 **같은 프레임을 두 번**
받는다. 한 대에서도 재현되므로 이 문서 뒤 **한 대에서 먼저 검증한다.**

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


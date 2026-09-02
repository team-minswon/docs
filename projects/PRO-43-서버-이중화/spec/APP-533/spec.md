# 2대가 되면 절반의 화면이 오류 없이 멈춘다

- 이슈: [APP-533](https://linear.app/minswon/issue/APP-533) · **heymoa-server**
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 계약 변경: **없음** — web·ai 는 한 줄도 안 바뀐다
- 선행: ✅ [APP-527](../APP-527/spec.md) (Valkey 는 이미 서 있다)
- 뒤에 오는 것: [APP-537](../APP-537/spec.md). **이 이슈가 그 전제다**

> 🔴 **2026-09-02 범위 축소.** 이 문서는 「프로세스 메모리에 있는 상태 셋을 Valkey 로」였다.
> **채팅 재생·SSE 재생·번호 순서 셋을 [PRO-44]
> [APP-541](https://linear.app/minswon/issue/APP-541) 로 뗐다.**
>
> 가르는 선은 **「멈추나」와 「이어받나」**다. 멈추는 것을 막는 것이 이중화이고, 지나간
> 토큰을 되주는 것은 채팅 UX다.

## 무엇이 문제인가

**팬아웃이 JVM 안에서 끝난다.** 두 자리다.

### ① 노트 토픽 — simple broker

```kotlin
// TranscriptionStompConfig.kt:31
registry.enableSimpleBroker("/queue", "/topic")
```

구독자 목록이 그 JVM 안에만 있다. 2대가 되면 `/topic/notes/{id}` 가 **자기 JVM 에 붙은
절반에게만** 닿는다.

### ② 채팅 — 링

`AgentChatEventBuffer` 가 구독자에게 직접 민다. 턴이 A 에서 도는데 브라우저가 B 에 붙으면:

```
keepOpen   ← DB 를 보므로 true
프레임     ← 한 장도 안 온다
하트비트   ← 40초 유휴 타이머를 계속 리셋 → 재연결도 안 한다
message_end ← 이것마저 안 와서 본문 자가 치유가 안 걸린다
```

**새로고침해야 답이 보인다.**

🔴 **둘 다 오류가 안 난다.** 알아채는 데 오래 걸리는 종류다.

⚠️ `/user/queue/...` 는 안전하다 — `convertAndSendToUser(connection.stompSessionId, ...)` 라
그 연결이 있는 JVM 에서만 의미가 있고, WebSocket 은 Upgrade 시점에 TCP 로 이미 그
인스턴스에 귀속된다.

## 이렇게 만든다 — **전부 Pub/Sub 을 지난다**

```
발행 → PUBLISH heymoa:note:{noteId}  /  heymoa:chat:{chatId}
구독 → 받으면 자기 JVM 의 simple broker · 링으로 민다
```

`StompBrokerRelay` 는 못 쓴다 — **Valkey 는 STOMP 를 말하지 않는다.** simple broker 를
그대로 두고 발행·구독만 얹는다.

### 🔴 로컬 지름길을 안 만든다 (B안)

발행하는 인스턴스도 **자기 것을 Pub/Sub 으로 되받아서** 배달한다. 로컬로 먼저 주지 않는다.

| | A — 로컬 먼저 + 자기 것 필터 | **B — 전부 브로커 경유** |
|---|---|---|
| 예 | Socket.IO Redis 어댑터 (`uid` 로 자기 것 제외) | Spring `StompBrokerRelay` · ActionCable |
| 필터 | 🔴 **필요.** 빠뜨리면 프레임이 **두 번** 온다 | ✅ 없다 |
| 로컬 지연 | 없음 | Valkey 왕복 하나 (같은 VPC) |
| Valkey 장애 | 로컬 절반은 산다 | 🔴 **한 대에서도 멈춘다** |

**B 를 고른 이유 셋.**

1. **노트 토픽은 이미 B 로 강제된다.** 발행 자리가 `NoteTopicEventListener.kt:34` 한 줄이라
   그 줄을 `PUBLISH` 로 **바꾸면**(더하는 게 아니라) 로컬 전달이 사라진다. 채팅만 A 로 하면
   **한 리스너 안에 팬아웃 모델이 둘**이 된다
2. **Valkey 가 같은 VPC 안이라** A 가 사는 지연 이득이 거의 없다
3. **필터는 이 프로젝트가 계속 만난 종류의 위험이다** — 빠뜨리면 프레임이 두 번 오고
   **오류가 안 난다**

⚠️ **대가:** Valkey 가 죽으면 한 대에서도 화면이 멈춘다. 그래도 **절반만 도는 화면이 더
낫다고 보지 않는다** — 누가 보이고 안 보이는지가 붙은 인스턴스로 갈려 증상이 사람마다
다르다. **녹음하는 사람은 어느 쪽이든 무사하다**(`/user/queue` 는 Valkey 를 안 탄다).

## 🔴 제일 어려운 자리 — 번호 순서

`AgentChatEventBuffer.publish` 가 **번호를 임계 구역 안에서 뽑는다.** 주석이 이유를 적어 뒀다.

```kotlin
buffers.compute(chatId) { _, existing ->
    val event = AgentChatEvent(chatId, nextSeq(), name, data)   // ← 안에서 뽑는다
    (existing ?: ChatBuffer(...)).apply { append(event, ...) }
}
```

> 밖에서 뽑으면 「번호를 받았지만 아직 안 밀었다」는 창이 생기고, 그 사이에 다른 발행부가
> 더 큰 번호를 먼저 민다. … 발행부가 **넷**(릴레이·취소·워치독·컨트롤러)이라 실제로 겹치는
> 자리다.

**B 로 가면 「민다」가 `PUBLISH` 가 된다.** 그 창이 그대로 살아난다.

### 지키는 법 — 발급과 `PUBLISH` 를 같은 임계 구역에

```kotlin
buffers.compute(chatId) { _, existing ->
    val event = AgentChatEvent(chatId, nextSeq(), name, data)
    relay.publishAsync(event)          // ★ await 하지 않는다
    existing ?: ChatBuffer(clock.instant())
}
```

**`await` 하지 않는 것이 요점이다.** Lettuce 는 호출 시점에 커맨드를 채널에 쓰므로 **쓰기
순서가 락 안에서 정해진다.** 응답을 기다리면 대화당 락이 네트워크 왕복만큼 잡힌다.

⚠️ **구독 쪽도 순서를 지켜야 한다.** `RedisMessageListenerContainer` 에 풀을 물리면 같은
채널의 두 프레임이 뒤바뀌어 배달된다 — 전사면 **화면 글자가 뒤로 가고**, 채팅이면 로그가
역순으로 굳는다. **단일 스레드 executor 를 명시한다.**

🔴 **executor 를 아예 안 주면 더 나쁘다.** 기본이 `SimpleAsyncTaskExecutor` 라 **메시지마다
스레드를 새로 띄운다.** 토큰마다 알림이 오는 자리다.

## 💡 부수 효과 — 모든 인스턴스가 같은 로그를 갖게 된다

B 에서는 **발행 인스턴스도 리스너를 통해 받는다.** 리스너가 링에 넣고, 링에서 로그로 굳는
경로(`flushPending` → `appendAll`)가 그대로 도므로 — **모든 인스턴스가 모든 프레임을
자기 로그에 굳힌다.**

그래서 「도는 중간에 다른 인스턴스에 붙어도 재생이 된다」가 **공짜로 따라온다.**

⚠️ **PRO-44 를 대체하지 않는다.**

| | |
|---|---|
| ✅ 되는 것 | 프레임이 흐를 때 **떠 있던** 인스턴스는 재생을 갖는다 |
| ❌ 안 되는 것 | **재시작**하면 사라진다. 나중에 뜬 인스턴스는 그 앞을 모른다 |
| 대가 | 로그가 인스턴스 수만큼 복제된다. 상한(2,000·20,000)과 5분 TTL 이 있어 유계다 |

**이것을 완료 기준에 넣지 않는다.** 얻으면 좋은 것이지 이 이슈가 파는 것이 아니다.

## 무엇을 지우나

**기존 인터페이스를 유지할 이유가 없다** (2026-09-02 결정). 안 쓰게 되는 것을 남기지 않는다.

| | |
|---|---|
| `NoteTopicEventListener` 의 `convertAndSend` | `PUBLISH` 로 **교체**. 로컬 전달이 사라진다 |
| `AgentChatEventBuffer.publish` 의 로컬 append | 리스너 쪽으로 옮긴다 |
| 실패 로그의 이벤트별 분기 | ⚠️ `publish` 가 예외를 안 던지는 모양으로 바뀌면 그 `when` 이 죽는다. **같이 지운다** |

⚠️ **`InMemoryAgentChatEventLog` 는 안 지운다.** 로그는 이 이슈 범위 밖이고 테스트가 쓴다.

## 어떻게 실패하나

| | |
|---|---|
| 🔴 구독 배달이 여러 스레드로 | 같은 노트의 partial 둘이 뒤바뀌어 **글자가 뒤로 간다.** 오류가 안 난다 |
| 리스너에 executor 를 안 준다 | 메시지마다 스레드를 새로 띄운다 |
| 번호 발급을 `PUBLISH` 와 갈라 놓는다 | 로그가 `[101, 100]` 순으로 굳고 **재생이 조용히 건너뛴다** |
| `PUBLISH` 를 `await` 한다 | 대화당 락이 네트워크 왕복만큼 잡힌다 |
| `traceparent` 를 안 싣는다 | 트레이스가 발행에서 끝나고 구독 쪽이 새 트레이스를 연다 — 하필 「뷰어에게 전사가 안 갔다」를 쫓을 때 그 구간이 빈다 |
| Valkey 가 죽는데 앱이 같이 죽는다 | **기동을 막으면 안 된다.** 화면이 멈추는 것은 감수한다 |
| reader endpoint 로 읽는다 | Pub/Sub 은 primary 로만 |

## 접속 정보

| | |
|---|---|
| endpoint | `master.heymoa-valkey.d1trbd.apn2.cache.amazonaws.com:6379` |
| TLS | **필수** |
| AUTH | 시크릿 `heymoa/valkey/auth` |

⚠️ 장애 조치 때 primary DNS 가 바뀐다. 클라이언트가 DNS 를 다시 풀게 해 둔다.

## 테스트

**`valkey/valkey:9.1` 를 testcontainers 로 띄운다** — 프로덕션과 같은 판이다.
`PostgresContainerInitializer` 와 **같은 initializer 패턴**을 쓴다. 새 애노테이션을 달면
Spring 컨텍스트 캐시 키가 갈라져 컨텍스트가 한 벌 더 뜬다
([testing 규칙](../../../../heymoa-server/harness/rules/testing.md)).

**목을 만들지 않는다.** 자가 수신은 **실물이 아니면 존재조차 모른다.**

| 무엇을 | 어떻게 |
|---|---|
| 발행자가 자기 것을 받는다 | 한 컨테이너에 클라이언트 하나. 발행 → 자기 리스너가 받는지 |
| A 가 쓰고 B 가 읽는다 | **같은 컨테이너에 클라이언트 둘**을 붙여 한 테스트 안에서 |
| 배달 순서 | 프레임 여럿을 연달아 발행하고 **받은 순서가 발행 순서와 같은지** |
| Valkey 가 죽어도 안 죽는다 | 컨테이너를 멈추고 기동·요청이 사는지 |

## 다 됐다고 판단하는 기준

- **한 대에서 먼저**: 프레임이 **두 번 안 온다** (자가 수신 함정)
- **한 대에서**: 전사·채팅이 지금과 똑같이 흐른다 (회귀 없음)
- **2대에서**: 시크릿 창 둘로 같은 노트를 열어 한쪽에서 녹음하면 **다른 쪽 화면이 움직인다**
- **2대에서**: A 에서 턴을 시작하고 B 에 붙어도 **답이 흐른다**
- 뷰어에게 전사가 가는 경로를 Tempo 에서 **한 트레이스로** 볼 수 있다
- Valkey 를 **일부러 끊고** 앱이 안 죽는다

## 범위 밖

- 채팅 재생 로그·SSE 교차 재생·번호 순서 → [APP-541](https://linear.app/minswon/issue/APP-541) (PRO-44)
- 구독 상한 100 — JVM 마다라 2대면 실효 200 이다. 상한을 낮추는 것이 아니라 **근거를 다시 재는 것**이 맞는데 **안 쟀다**
- AI↔Spring 을 Stream 으로 → 📌 [안 하는 것](../../docs/안-하는-것.md)

## 안 잰 것

- **프레임 율** (초당 partial 수) — 단일 스레드 리스너로 충분한지가 여기 달렸다
- Valkey 왕복이 로컬 배달에 더하는 지연

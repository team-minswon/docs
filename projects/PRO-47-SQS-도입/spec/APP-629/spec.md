# 턴 스트림 커서 읽기를 XRANGE 에서 XREAD 로 바꾼다

> 커서 읽기에 `XRANGE` 를 쓰는데, 그 자리에 맞는 명령은 `XREAD` 다. **성능이 아니라 의미론을 고치는 변경이다.**

- 이슈: [APP-629](https://linear.app/minswon/issue/APP-629)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 스키마 변경: 없음
- 선행: **없다** — 혼자 선다

## 1. 지금 코드에 증거가 붙어 있다

```kotlin
// AgentChatStreamReader.kt
/** `XRANGE key (after + COUNT n`. [after] 는 **배타**다. 없으면 처음부터. */
fun range(turnId: String, after: String?, count: Int = DEFAULT_COUNT): List<StreamFrame> {
    val lower = after?.let { Range.Bound.exclusive(it) } ?: Range.Bound.unbounded()
    return redis.opsForStream<String, String>()
        .range(key, Range.of(lower, Range.Bound.unbounded()), Limit.limit().count(count))
        .orEmpty()
        // 드라이버가 배타 하한을 못 넘겼을 때의 마지막 방어다. 같은 프레임을 두 번 주면 안 된다.
        .dropWhile { it.id.value == after }
        .mapNotNull(::frameOf)
}
```

`XRANGE` 의 배타 하한은 **드라이버가 `(` 를 제대로 넘겨야** 성립한다. 그래서 클라이언트 방어가 한 줄 붙었다.

**`XREAD` 는 「이 id 보다 큰 것」이 명령 자체의 의미다.** 방어할 것이 없다.

## 2. 하는 것 — 함수 하나

```kotlin
fun range(turnId: String, after: String?, count: Int = DEFAULT_COUNT): List<StreamFrame> =
    redis.opsForStream<String, String>()
        .read(
            StreamReadOptions.empty().count(count.toLong()),
            StreamOffset.create(AgentChatStreamKeys.streamKey(turnId), ReadOffset.from(after ?: "0-0")),
        )
        .orEmpty()
        .mapNotNull(::frameOf)
```

- `dropWhile` 방어를 지운다
- `Range` · `Limit` import 가 여기서만 쓰이면 같이 정리한다

**호출자는 하나다** — `AgentChatStreamPump.kt:45`.

`after` 가 `null` 이면 `0-0` 이다. `XREAD` 는 하한이 필수라 「처음부터」를 그렇게 쓴다.

## 3. 그대로 두는 것

| | 왜 |
|---|---|
| `readAll()` | `XRANGE key - +`. 정산이 **전체**를 읽는다 — 커서 읽기가 아니다 |
| `tail()` | `XREVRANGE key + - COUNT 1`. `XREAD` 로는 뒤에서 못 읽는다 |
| `exists()` | `EXISTS`. 무관하다 |

## 4. 얻는 것 · 안 얻는 것

**얻는 것**

- 배타 판정이 **명령의 의미**가 된다. 드라이버 동작에 안 기댄다
- 클라이언트 방어 한 줄이 사라진다
- `$`(지금부터 새 것만)와 **한 호출로 여러 스트림**을 쓸 자리가 열린다 — 지금은 안 쓴다

**안 얻는 것 — 분명히 해 둔다**

- **지연은 그대로다.** 200ms 폴링이 남는다
- **Redis 왕복 수도 그대로다.** 연결당 초당 5회

기대를 여기 못박아 둔다. 이 변경으로 화면이 빨라지지 않는다.

## 5. 안 하는 것 — `BLOCK`

코드가 왜 안 쓰는지 이미 적어 뒀다.

```
블로킹 `XREAD` 를 안 쓴다. SSE 연결마다 Redis 커넥션을 물기 때문이다.
200ms 폴링은 사람 눈에 안 보인다.
```

**맞는 말이다.** `BLOCK` 을 붙이려면 **턴 하나에 reader 하나를 공유하고** 느린 구독자용 버퍼 상한을 둬야 한다 — 안 그러면 탭 수만큼 커넥션이 는다.

그리고 [APP-628](../APP-628/spec.md) 이 정산을 큐로 옮기고 나면 이 자리의 모양이 더 단순해진다(`readAll` 과 `cursorOf` 가 없어진다). **필요해지면 그때 새 이슈로 연다.**

> ⚠️ **`XREADGROUP` 은 답이 아니다.** consumer group 은 메시지를 소비자들에게 **나눈다.** 같은 턴을 보는 사용자가 인스턴스 A·B 에 각각 붙어 있으면 둘 다 받아야 하는데 group 은 한쪽만 준다. group 은 일을 나눌 때 쓰는 것이다.

## 6. 검사

배타는 `AgentChatStreamReaderIT.kt:36` 이 이미 덮는다.

> **배타다.** 포함이면 브라우저가 마지막으로 본 프레임을 재접속마다 한 번 더 받는다.

- [ ] 그 검사가 그대로 초록인가 — **방어를 지웠는데도** 배타면 `XREAD` 가 제 일을 한 것이다
- [ ] `after` 가 `null` 일 때 처음부터 읽는가
- [ ] `COUNT` 상한이 그대로 걸리는가

## 7. 성공 기준

- [ ] `dropWhile` 방어가 코드에서 사라진다
- [ ] `AgentChatStreamReaderIT` 가 손 안 대고 초록
- [ ] `./gradlew spotlessCheck build` 초록

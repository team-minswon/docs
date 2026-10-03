# 하트비트 검사가 CI에서 가끔 깨진다 — 세는 것과 단언하는 것이 다르다

> Linear APP-548 · Done · heymoa-server, Bug · 생성 2026-09-02 · 완료 2026-09-02
> 프로젝트: [PRO-43] 서버 이중화
> 연결: [APP-548] 하트비트 검사가 세는 것과 단언하는 것을 같게 맞춥니다 — https://github.com/team-minswon/heymoa-server/pull/187

`AgentChatStreamPumpTest > 아무것도 안 흘러도 하트비트가 반복해서 나간다` 가 self-hosted 러너에서 **두 번** 깨졌습니다.

| 실행 | sha |  |
| -- | -- | -- |
| `33595155353` | `7a32154b` | 1,556건 중 1건 |
| `33601376426` | `6fbbfeac` | 같은 줄 |

## 🔴 러너 탓이 아닙니다 — 검사가 원래 틀렸습니다

실패 메시지가 결정적입니다.

```
Verification failed: call 1 of 1: SseEmitter(#1659).send(any<SseEventBuilder>()).
  One matching call found, but needs at least 2 calls
```

`beats.await` **가 아니라** `verify` **가 깨졌습니다.** 355행이 `verify` 줄입니다. 즉 하트비트가 안 나간 게 아니라, **두 번째** `send` **전에 검증이 먼저 돌았습니다.**

### 왜 지는가

래치를 `poll` 안에서 내리는데, 실제 `send` 는 `poll` **이 리턴한 뒤**에 일어납니다 (`AgentChatStreamPump.kt` 주 루프).

```
poll#1: sleep(20ms) → countDown(2→1) → return null → send#1
poll#2: sleep(20ms) → countDown(1→0) ──────────────┐  ← 검사 스레드가 깨어남
                       ↓ (아직 리턴도 안 함)        │
                     return null → send#2          │  verify(atLeast=2) → send 1건 → ❌
```

**래치가 0이 되는 순간 보장되는** `send` **는 한 건뿐입니다.** 둘째는 펌프 스레드가 `Thread.sleep` 에서 깨어나 `send` 를 부르기까지의 몇 마이크로초를 검사 스레드보다 먼저 이겨야 나갑니다.

* 로컬(코어 여유) → 거의 항상 이깁니다
* 러너(2 vCPU, 다른 잡·Gradle 포크와 경합) → 워커가 디스케줄되면 집니다

**타임아웃(2초)을 늘려도 소용없습니다.** 래치는 40ms 에 풀리고 경합은 그 뒤에 벌어집니다.

### 덤으로 하나 더

검증이 도는 동안에도 펌프는 20ms 마다 `send` 를 계속 부릅니다. mockk 가 기록 목록을 순회하는 중에 append 가 끼어드는 `ConcurrentModificationException` 도 잠재적으로 가능합니다.

## 실측으로 확정했습니다

* **로컬 200회 반복 — 실패 0.** 창이 마이크로초라 부하 없이는 안 걸립니다
* `poll` 의 `countDown` 뒤에 **80ms 를 넣으니 매번 실패**합니다. 창을 벌리면 결정적으로 재현됩니다

## 이렇게 고칩니다

**세는 것과 단언하는 것을 같게** 만듭니다.

```kotlin
val frames = CopyOnWriteArrayList<SseEmitter.SseEventBuilder>()

every { emitter.send(any<SseEmitter.SseEventBuilder>()) } answers {
    frames += firstArg<SseEmitter.SseEventBuilder>()   // 먼저 담고
    beats.countDown()                                  // 그다음 센다
}
every { subscription.poll(any()) } answers {
    Thread.sleep(firstArg<Duration>().toMillis())
    null                                               // 여기서 안 센다
}

assertThat(beats.await(2, TimeUnit.SECONDS)).isTrue()
assertThat(frames.take(2)).hasSize(2)
```

**타임아웃을 늘리는 게 아닙니다 — 창이 사라집니다.** 래치가 0이 되는 순간 `frames` 에 두 건이 이미 들어가 있습니다. 구조로 막히므로 얼마나 느리든 통과합니다.

목을 다시 조회하지 않고 **떠 둔 프레임**으로 단언하므로 동시 순회 위험도 같이 없어집니다.

## ⚠️ 왜 지금 급한가

CI 와 CD 를 한 워크플로로 합치면서 `needs: build` 가 걸렸습니다([APP-532](https://linear.app/minswon/issue/APP-532/빌드가-프로덕션-박스에서-돌고-되돌릴-이미지가-없다)). **이 검사가 깨지면 ECR 이미지가 안 구워집니다** — `6fbbfeac` 이 지금 그 상태입니다. 전에는 CD 가 신경 안 썼습니다.

## 범위 밖

같은 파일의 다른 검사에 같은 모양이 더 있는지는 **안 봤습니다.**

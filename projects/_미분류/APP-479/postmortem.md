# 테스트는 이 결함이 존재할 수 없는 조건에서 돌고 있었다

`TranscriptionStreamHandler` 에는 테스트가 25개 있다. 종료 경로도 넷을 덮는다. 그런데
**하나도 이 결함을 볼 수 없었다.** 테스트가 없어서가 아니다.

> [사고 조사](error.md) · [설계 검토](design.md)

---

## 왜 못 잡았나

### 1. 적재가 기본으로 꺼져 있다

테스트 fixture 의 기본값이 이렇다.

```kotlin
fun fixture(drainTimeout: Duration = Duration.ofSeconds(10), ingestOn: Boolean = false): Fixture
```

25개 중 `ingestOn = true` 는 **하나**다(종료 훅 테스트). 나머지 24개에서는 적재가 꺼져
`context.audioBuffer` 가 `null` 로 남고, `drainAudio` 는 첫 줄에서 즉시 반환한다.

```kotlin
private fun drainAudio(context: RuntimeContext) {
    val pending = context.lock.withLock {
        val buffer = context.audioBuffer ?: return   // ← 여기서 끝난다
        ...
```

**그래서 `stop`·`disconnect`·`failLocked` 테스트는 `drainAudio` 가 있든 없든 결과가 똑같다.**
결함이 존재할 수 없는 조건에서 돌고 있었다.

### 2. 봉인 단언이 하필 그 자리를 비웠다

이 결함의 관측 가능한 증상은 정확히 `sealAudio` 의 두 번째 인자다. 그런데 전 테스트가 —

```kotlin
verify { fixture.lifecycle.sealAudio(sessionId, any(), any(), null, RecordingSeal.TRUNCATED) }
//                                              ↑ audioSamples · 이 결함이 드러나는 유일한 자리
```

**seal 값만 보고 길이는 안 본다.** `audioSamples` 가 0 이든 480,000 이든 전부 통과한다.

### 3. 통합·인수 층은 구조적으로 불가능하다

`application.yml` 이 `bucket: ${AUDIO_S3_BUCKET:}` 이고 `application-test.yml` 에는
`transcription:` 블록 자체가 없다. `S3AudioObjectStore.enabled` 가 `bucket.isNotBlank()` 이므로
**모든 IT · API · 인수 테스트에서 오디오 적재가 통째로 꺼져 있다.** localstack 도 MinIO 도
없다. 이 층에서는 어떤 테스트를 더 써도 이 결함을 못 본다.

### 4. 408 은 테스트 부재가 아니라 표본 부족이다

분기를 확인하는 테스트가 있다 — 「업체가 보낸 오류는 재연결하지 않고 중단한다」. 그런데
표본이 `"401"` **하나**다.

401 은 실제로 치명이 맞다. 그래서 **테스트가 통과하면서 동시에 틀린 분류를 고정한다.**
코드 하나짜리 표본은 「이 허용 목록이 옳은가」를 물을 수 없다.

```mermaid
flowchart TD
    T["테스트 25개"] --> A["적재 켠 것 1개"]
    T --> B["적재 끈 것 24개"]
    B --> B1["drainAudio 가 첫 줄에서 반환<br/>있든 없든 결과 동일"]
    A --> A1["종료 훅만 확인"]
    T --> C["봉인 단언 4곳"]
    C --> C1["audioSamples 자리가 전부 any()"]
    T --> D["공급자 오류 분기 1개"]
    D --> D1["표본이 401 하나<br/>통과하면서 틀린 분류를 고정"]

    style B1 fill:#e8a0a0
    style C1 fill:#e8a0a0
    style D1 fill:#e8a0a0
```

---

## 무엇을 썼어야 했나

### T1 — 종료 경로별 배수구 (가장 작고 확실함)

```kotlin
// failLocked 는 drainAudio 를 안 부른다. 세션이 죽는 순간 서버 메모리의 최대 30초가
// S3 에 못 가고 사라지며, gaps 로도 안 드러난다 — 세션이 끝나서 「다음」이 없다.
it("provider 치명 오류로 끝나도 안 나간 버퍼를 마저 올린다") {
    val fixture = fixture(ingestOn = true)
    fixture.connect()
    fixture.audio(ByteArray(3_200))
    fixture.audio(ByteArray(3_200))
    fixture.order.none { it.startsWith("ingest:") } shouldBe true

    fixture.callback.captured(SonioxRealtimeTranscriptionEvent.Error("401", "invalid api key"))

    fixture.order.filter { it.startsWith("ingest:") } shouldContainExactly listOf("ingest:6400")
}

// 봉인은 「소리가 얼마나 남았나」를 적는 유일한 줄이다. 여기가 0 이면 화자 분리가
// 「소리가 없어 건너뜁니다」로 지나간다.
it("치명 오류로 봉인해도 올라간 샘플 수를 그대로 적는다") {
    val fixture = fixture(ingestOn = true)
    fixture.connect()
    fixture.audio(ByteArray(3_200))

    fixture.callback.captured(SonioxRealtimeTranscriptionEvent.Error("401", "invalid api key"))

    // 3_200 byte = 1_600 sample. any() 가 아니라 값을 박는다
    verify { fixture.lifecycle.sealAudio(sessionId, 1_600L, any(), null, RecordingSeal.TRUNCATED) }
}
```

두 번째 테스트가 **`drainAudio` 를 봉인 앞에 두어야 한다는 순서까지 지킨다** — 뒤에 두면
그대로 실패한다.

### T2 — 종료 경로를 표로 묶는다

**경로마다 따로 고치면 다음에 늘어나는 경로가 또 샌다.** 표로 묶어야 「경로를 하나 더 만들면
여기 줄을 하나 더 쓴다」가 강제된다.

```kotlin
it("어느 종료 경로로 끝나든 안 나간 버퍼를 마저 올린다") {
    val 경로 = listOf(
        "stop" to { f: Fixture -> f.callback.captured(Finished); f.handler.stop(sessionId, 1) },
        "disconnect" to { f: Fixture -> f.handler.disconnect(sessionId) },
        "shutdown" to { f: Fixture -> f.handler.flushOnShutdown() },
        "fail-provider" to { f: Fixture -> f.callback.captured(Error("401", "fatal")) },
        "fail-invalidFrame" to { f: Fixture -> f.handler.receiveAudio(sessionId, 99, 0, byteArrayOf(0)) },
    )
    경로.forEach { (이름, 종료) ->
        val fixture = fixture(ingestOn = true)
        fixture.connect()
        fixture.audio(ByteArray(3_200))
        종료(fixture)
        withClue(이름) {
            fixture.order.filter { it.startsWith("ingest:") } shouldContainExactly listOf("ingest:3200")
        }
    }
}
```

`failLocked` 로 들어가는 길은 여섯이다.

| 유발 지점 | 테스트에서 부르는 법 |
|---|---|
| 잘못된 frame | `fixture.audio(byteArrayOf(0))` |
| 오디오 전송 실패 | `every { connection.sendAudio(any()) } throws IOException()` |
| **공급자 치명 오류** | `callback.captured(Error("401", …))` ← **가장 짧다** |
| 재연결 상한 초과 | `repeat(4) { reconnectTo(); callback.captured(Closed(1011, "")) }` |
| 발화 저장 실패 | `every { persistence(any()) } throws IllegalStateException()` + `<end>` |
| stop drain 타임아웃 | `fixture(drainTimeout = 50ms)` 후 `stop` |

### T3 — 408 분류를 표로

```kotlin
// 재연결 대상인지는 「업체가 보냈나」가 아니라 「다시 열면 답이 달라지나」다.
it("다시 열면 답이 달라지는 provider 오류는 세션을 죽이지 않는다") {
    listOf("408", "429", "500", "503").forEach { code -> ... }
}
it("다시 열어도 같은 답이 오는 provider 오류만 중단한다") {
    listOf("401", "403", PROTOCOL_ERROR_CODE).forEach { code -> ... }
}
```

이러면 `if (code == CONNECTION_ERROR_CODE)` 한 줄은 통과할 수 없고, **「재시도 가능 코드
집합」을 명시적으로 두게 강제된다.**

---

## 네트워크 단절을 자동 테스트로 만들 수 있나

**heymoa-web 의 e2e 로는 못 잡는다.** playwright 가 MSW 를 켜고 dev 서버만 띄운다. 서버가
없다. 거기서 소켓을 끊어 봐야 브라우저 쪽 재전송 큐만 보이고, 그건 이미 단위 테스트가 덮는다.

**서버 쪽에서는 부분적으로 가능하다.** `MockSonioxRealtimeServer` 에 `closeSocket` 과
`emitError` 가 이미 있어 실제 STOMP 로 「공급자 소켓 죽음 → 세션 중단」을 유발할 수 있다.
다만 적재가 꺼져 있어 **오디오 유실은 여전히 안 보인다.**

여기까지 가려면 **작은 쪽**으로 충분하다 — `application-test.yml` 에
`transcription.audio.bucket: test-bucket` 을 넣고 `AudioObjectStore` 를 in-memory fake 로
`@Primary` 교체. 기존 `AudioIngestHandlerTest` 의 fake 를 `support/` 로 올리면 그대로 쓴다.
**localstack 은 이 결함 하나에는 과하다.**

---

## 불변식은 어디에 둘 것인가

세우고 싶은 문장은 이것이다.

```mermaid
stateDiagram-v2
    [*] --> 수신중
    수신중 --> 버퍼: append
    버퍼 --> S3: flush 성공
    버퍼 --> 축출: 상한 5MB 초과
    버퍼 --> 증발: 종료 시 안 비움
    S3 --> [*]
    축출 --> [*]: chunk_seq 구멍으로 남는다
    증발 --> [*]: 아무 흔적도 안 남는다

    note right of 축출
        설계된 손실 — 세어진다
    end note
    note right of 증발
        설계 안 된 손실 — 안 세어진다
    end note
```

**「받은 것 == 남긴 것」으로 못 박는 이유가 이 그림에 있다** — 축출과 적재 실패는 **설계된
손실**이라 등식이 애초에 성립하지 않는다. 증발만 잡아야 한다.

```
세션 종료 후:  받은 바이트 − 상한으로 버린 바이트 − 적재 실패 바이트  ==  audio_samples × 2
```

「받은 것 == 남긴 것」으로는 못 박는다. 버퍼 상한 축출과 S3 실패 삼킴이 **둘 다 설계된
손실**이라 등식이 성립하지 않는다. 세 층으로 나눈다.

| 무엇 | 어디 | 왜 |
|---|---|---|
| 버퍼에 넣은 바이트 == 나간 바이트 합 | **테스트** | 이 결함의 정확한 부정형. `SessionAudioBuffer` 가 순수 계산이라 값이 결정적이다 |
| 종료 시 `audioBuffer?.isEmpty == true` | **런타임 — 단 `log.error` + 카운터** | 종료를 막으면 안 되므로 예외는 금물. 「종료를 막는 것이 더 나쁘다」는 기존 판단과 같은 결 |
| `받은 것 > 0 && 남긴 것 == 0` 인 세션 | **알람** | 재료가 이미 다 있다 |

**런타임 `assert` 는 두지 마라.** 이 경로는 전부 종료 처리 중이고, 여기서 던지면 리스너
체인이 끊겨 구독 맵에 유령이 남는다.

---

## 관측 — 새 로그 줄 없이 필드 셋

```mermaid
flowchart LR
    subgraph H["서버가 이미 알고 있던 것"]
        H1["lastCaptureSamples<br/>적재와 무관하게 갱신"]
        H2["totalAudioBytes<br/>중단 로그에 있음"]
        H3["captureSpanSamples<br/>봉인 로그에 있음"]
    end
    subgraph W["그런데 로그에 없던 것"]
        W1["받은 길이"]
        W2["<b>흘린 길이</b>"]
        W3["마지막 조각 이후 경과"]
    end
    H1 --> W1
    H2 -.->|"다른 줄 · 다른 단위"| W2
    H3 -.->|"손으로 빼야 나온다"| W2
    H1 --> W3
    style W2 fill:#e8a0a0
    style W3 fill:#f4c5a8
```

**서버는 답을 들고도 안 적었다.** `lastCaptureSamples` 는 적재 성공과 무관하게 조각마다
오르므로 봉인 시점에 **진짜 캡처 길이**를 알고 있었다.


이 레포는 「세션당 한 줄 집계」 기조를 쓴다. 그 기조를 지키면서 **봉인 줄에 필드 셋**만
더하면 이번 진단의 대부분이 사라진다.

```
capturedSamples=58336000     # 받은 것 — lastCaptureSamples 로 이미 알고 있다
lostSamples=401600           # 흘린 것 — 뺄셈을 서버 안에서 끝낸다
lastChunkAgeMs=20700         # 마지막 조각 이후 경과 — 클라 침묵인지 가른다
```

- **`lostSamples`** 하나가 「유실량이 어디에도 안 남는다」와 「봉인 기록이 정상으로 보인다」를
  동시에 없앤다. `objectsFailed` 와 나란히 있어 **「버퍼째 버림」과 「적재 실패」가 자동으로
  갈린다.**
- **`lastChunkAgeMs`** 가 「wifi 를 끊었는데 STT 공급자 오류로 기록된다」를 없앤다.
  `reason=STT_PROVIDER_ERROR` 옆에 `lastChunkAgeMs=20700` 이 있으면 **「업체가 죽은 게 아니라
  우리가 21초간 아무것도 안 보냈다」가 한눈에 읽힌다.**

새 상태는 하나뿐이다 — 조각마다 갱신하는 `lastChunkAtNanos`. 기존 `lastTouchedAtNanos` 는
DB 쓰기용 15초 스로틀이라 손대면 안 된다.

### 0인 카운터를 기동 시 등록해야 한다

Micrometer 카운터는 **첫 increment 때 생성된다.** 그래서 한 번도 안 난 이벤트는 시리즈 자체가
없고, `rate(...) > 0` 같은 알람은 **영원히 평가되지 않는다.** 「0 이라 안전」과 「계측이 안
붙어 있다」가 구분되지 않는다.

기동 시 카운터를 미리 등록하면 0 이 실재하는 값이 된다. **APP-405 를 열흘 못 잡은 것과 같은
함정**이라 같은 장치로 막는다.

### 알람 둘부터

| 조건 | 심각도 | 왜 |
|---|---|---|
| 봉인 로그의 `lostSamples > 0` | **P1** | 되돌릴 수 없는 유실. sessionId 가 알람에 그대로 실린다 |
| `absent_over_time(transcription_audio_bytes_total[6h])` | P2 | **계측 파이프 자체의 죽음.** APP-405 가 열흘 안 보인 그 사고의 유일한 재발 방지 |

나머지(적재 실패·조각 버림)는 **카운터 사전 등록이 들어간 뒤에** 켜야 한다. 그 전에는 규칙만
있고 평가는 영원히 안 된다.

---

## 포스트모템

### 타임라인

```mermaid
timeline
    title 세션 0RD725789VRZH — 마지막 20분
    04:03 : 세션 활성화
    04:03~05:03 : 정상 전사 · 오브젝트 120개 · 발화 1,404행
    05:03:46 : wifi 끊김 · 마지막 조각 도착 · 서버 로그 없음
    05:03:46~05:04:08 : 버퍼에 25.1초 누적 · 로그 0줄
    05:04:08 : Soniox 408 → failLocked → 버퍼를 안 비우고 봉인
    05:04:54 : wifi 복구 · 브라우저가 HTTP 로 회의 종료
```

| 시각 (UTC) | 사건 |
|---|---|
| 04:03 | 세션 활성화 |
| 04:03~05:03 | 정상 전사. 오브젝트 120개, 발화 1,404행 |
| 05:03:46 | **wifi 끊김.** 마지막 조각 도착. **서버 로그 없음** |
| 05:03:46~05:04:08 | 조각 유입 정지. 버퍼에 25.1초 누적. **로그 0줄** |
| 05:04:08 | Soniox 가 `error_code=408` 전송 → `failLocked` → **버퍼를 밀지 않고** 봉인 |
| 05:04:54 | wifi 복구. 브라우저가 HTTP 로 회의 종료 |

### 영향

- 이 회의 녹음의 **마지막 25.1초가 영구 유실.** 브라우저 사본은 되보낼 경로가 없었다.
- 전사 텍스트는 대부분 보존(1,404행). `accumulator.drain` 이 마지막 발화를 건졌다.
- `captureSpanSamples` 가 25.1초 짧게 봉인 — **이 노트에 세션을 더 열면 좌표가 밀린다.**
- 화자 분리가 25.1초 짧은 오디오를 정상으로 간주하고 조립 → [APP-478](../APP-478/error.md)
  의 NULL 8건.
- 사고가 `STT_PROVIDER_ERROR` 로 기록 → **업체 SLA 판단과 비용 분석의 입력이 오염.**

### 근본 원인

`failLocked` 가 봉인은 하면서 버퍼 배출은 하지 않는다. 다른 세 종료 경로에는 전부 있는 호출이
실패 경로에만 빠져 있다. 그 배경은 [설계 검토](design.md) 에 있다 — **30초를 정당화한 「죽는
원인」 열거에 「애플리케이션이 스스로 세션을 끝내는 경로」가 없었다.**

두 번째 기회도 닫혀 있었다. `failLocked` 가 컨텍스트를 맵에서 먼저 지우기 때문에 뒤이어
도착한 WebSocket 종료가 `disconnect` 의 배출 호출에 닿지 못했다.

### 어떻게 발견됐나 — 그리고 그게 문제다

**사람이 에러 로그를 직접 열어 봐서 알았다.** 알람도, 지표도, 화면의 경고도 없었다.

```mermaid
flowchart LR
    A["유실 발생<br/>05:04:08"] --> B{"무엇이 알려 주나"}
    B -->|"알람"| X1["없음"]
    B -->|"지표"| X2["프로세스 누적 카운터뿐<br/>세션을 못 짚는다"]
    B -->|"화면"| X3["회의가 멈춘 것만 보인다"]
    B -->|"로그"| Y["<b>사람이 직접 열어야</b><br/>그것도 두 줄을 손으로 빼야"]
    style X1 fill:#e8a0a0
    style X2 fill:#f4c5a8
    style X3 fill:#f4c5a8
    style Y fill:#f6e2bd
```

**로그를 안 열었으면 영영 몰랐다.** 그리고 열어 봐도 바로 안 보인다 — 받은 양과 남긴 양이
**서로 다른 줄에 다른 단위로** 있어서 손으로 빼야 25.1초가 나온다.

### 왜 늦게 발견됐나

1. **유실을 세는 값이 없었다.** 받은 양과 남긴 양이 서로 다른 줄에 다른 단위로 있어, 사람이
   두 줄을 찾아 단위를 맞추고 빼야 25.1초가 나온다.
2. **정상처럼 보이는 기록이 남았다.** 두 값이 둘 다 적재 성공에만 오르므로 끝이 잘려도 항상
   같다. `objectsFailed=0` 과 함께 놓이면 「받은 건 다 남겼다」로 읽힌다.
3. **21초가 통째로 비어 있었다.** 조각 수신 정상 경로에 INFO 로그가 없고, 적재 로그는
   DEBUG(prod 는 INFO)이며, 워치독은 5분이라 어느 것도 이 창 안에서 뜨지 않는다.
4. **원인이 잘못 이름 붙었다.** 클라이언트 침묵을 업체가 먼저 신고했고, 그 경로가 세션을
   죽이면서 `CLIENT_DISCONNECTED` 기록 경로를 차단했다.
5. **서버가 답을 들고도 안 적었다.** `lastCaptureSamples` 는 적재와 무관하게 갱신되므로 봉인
   시점에 진짜 캡처 길이를 알고 있었다. 로그에 싣지 않았을 뿐이다.
6. **테스트가 결함이 존재할 수 없는 조건에서 돌았다** (이 문서 앞부분).

### 재발 방지

```mermaid
flowchart TD
    A["코드<br/>sealAudio 에 배수구"] --> B["테스트<br/>적재를 켜고 종료 경로를 표로"]
    B --> C["관측<br/>lostSamples · lastChunkAgeMs"]
    C --> D["알람<br/>lostSamples > 0 → 즉시"]
    D --> E["후속<br/>공급자 오류와 클라 침묵의 이름 분리"]
    C -.->|"선행 조건"| E
    style A fill:#bfe0c8
    style C fill:#f6e2bd
```

**순서가 있다.** `lastChunkAgeMs` 가 없으면 「공급자가 죽은 것」과 「클라이언트가 조용한 것」을
가를 근거가 없으므로, 이름 분리는 관측 다음이다.

| 층 | 무엇 |
|---|---|
| **코드** | `sealAudio` 에 배수구. `runCatching` 으로 감싼다 |
| **테스트** | T1·T2·T3. `application-test.yml` 에 in-memory store 를 붙여 적재를 켠다 |
| **관측** | 봉인 줄에 `capturedSamples`·`lostSamples`·`lastChunkAgeMs`. 0 카운터 사전 등록 |
| **알람** | `lostSamples > 0` → 즉시. 계측 파이프 침묵 감지 |
| **후속** | 공급자 오류와 클라이언트 침묵의 이름 분리. **`lastChunkAgeMs` 가 선행 조건**이라 순서가 정해져 있다 |

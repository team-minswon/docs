# 22초 동안 아무 일도 안 일어났다

브라우저에서 **wifi 를 일부러 끊는 테스트**를 했다. 46초 뒤에 다시 붙였다. 그 사이 회의는
죽었고 소리 25.1초가 사라졌다.

로그에는 **「STT 공급자 오류」**로 남았다. wifi 를 끊었는데 기록은 남 탓을 하고 있다.
그 어긋남이 이 문서의 출발점이다.

파 보니 **결함이 둘이었고, 둘째가 더 크다.** 하나는 버퍼를 안 비운 것이고, 다른 하나는
**되살릴 수 있는 오류를 못 되살리는 오류로 분류한 것**이다. 둘째가 없었으면 첫째는 영영
안 드러났을 것이다 — 회의가 안 죽었을 테니까.

> 이슈: [APP-479](https://linear.app/minswon/issue/APP-479) · 나온 곳: [APP-478](../APP-478/error.md)
> 대상: note `0RD724Z0SVRZV` · session `0RD725789VRZH` · 2026-08-24 (UTC)

---

## 한 장으로

```mermaid
flowchart TD
    W["브라우저 wifi 끊김<br/>05:03:46"] --> S["오디오가 서버에 안 온다"]
    S --> T1["Soniox 유휴 타이머<br/>약 22초"]
    S --> T2["WebSocket idle-timeout<br/>60초"]

    T1 -->|"먼저 울린다"| E["408 Request timeout<br/>05:04:08"]
    T2 -.->|"울릴 기회가 없다"| D["disconnect()<br/>drainAudio 있음"]

    E --> C{"이 오류는<br/>재시도할 수 있나"}
    C -->|"아니오 라고 분류됨"| F["failProviderLocked()<br/>세션 종료"]
    C -.->|"실제로는 예"| R["재연결했어야"]

    F --> L1["결함 1 · drainAudio 없음<br/>25.1초 증발"]
    F --> L2["결함 2 · 회의가 죽는다<br/>46초 뒤 wifi 가 돌아왔는데도"]

    style E fill:#f4c5a8
    style F fill:#e8a0a0
    style L1 fill:#e8a0a0
    style L2 fill:#e8a0a0
    style R fill:#bfe0c8
    style D fill:#d0d0d0
```

---

## 실제로 일어난 일

Loki 에서 이 세션의 전 구간을 훑으면 **가장 눈에 띄는 것이 「아무것도 없다」**는 것이다.

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant S as 서버
    participant X as Soniox
    participant O as S3

    Note over B,O: 정상 구간 — 이 순환이 한 시간 돌았다
    B->>S: 오디오 조각 (100ms 마다)
    S->>X: 그대로 릴레이
    X-->>S: 토큰
    S->>O: 30초 모아 PUT
    O-->>S: 완료
    S-->>B: ACK → 브라우저가 그 조각을 버린다

    Note over B,O: 05:03:46 — wifi 끊김
    B--xS: 조각이 안 온다
    Note right of B: ResendBuffer 에 25.1초 보관<br/>(상한 10 MiB ≈ 5.5분)
    Note right of S: 메모리에 25.1초 보관<br/>아직 S3 에 없음

    rect rgba(232,160,160,.18)
    Note over S,X: 22초 · 로그가 한 줄도 없다
    end

    X-->>S: 05:04:08 error_code=408 Request timeout
    S->>S: failProviderLocked() → 세션 종료
    S->>O: sealAudio — 이미 올린 것만 봉인
    Note right of S: 메모리의 25.1초는 아무도 안 부른다

    Note over B,O: 05:04:54 — wifi 복구
    B->>S: HTTP 회의 종료 (같은 IP · 같은 Chrome)
    Note right of B: 손에 25.1초가 남았지만<br/>보낼 세션이 이미 없다
```

### 로그가 말하는 것

| 시각 (UTC) | 남은 기록 |
|---|---|
| 05:03:46.006 | `last_chunk_at` — 마지막 조각이 닿은 시각 |
| 05:03:46 ~ 05:04:08 | **아무것도 없음.** 재연결 시도도, `disconnect()` 도, DEGRADED 통지도 |
| 05:04:08.052 | `세션 오디오 봉인: seal=TRUNCATED, audioSamples=57934400, objectsStored=120, objectsFailed=0` |
| 05:04:08.053 | `전사 stream 중단: reason=STT_PROVIDER_ERROR, providerCode=408, audioBytes=116672000` |
| 05:04:54.396 | `회의 종료·분석 접수` — `clientIp=115.22.60.18`, Chrome 151 |

**`objectsFailed=0` 이 핵심이다.** 업로드가 실패한 것이 아니다. **올릴 기회를 안 준 것이다.**

그리고 `audioBytes`(서버가 받은 것)와 `audioSamples`(S3 에 올린 것)를 나란히 놓으면 —

| | 값 | 초 |
|---|---|---|
| 서버가 받은 오디오 `audioBytes ÷ 2` | 58,336,000 샘플 | **3646.0** |
| S3 적재분 `audio_samples` | 57,934,400 샘플 | **3620.9** |
| **차이** | 401,600 샘플 | **25.1** |

**확인 사살.** pyannote 가 돌려준 `speech_probability` 배열이 길이 181,045 × 0.02s = **3620.9초**다.
합본 길이와 소수점까지 같고 그 뒤는 배열 범위 밖이다. 화자 분리가 볼 소리 자체가 없었다.

---

## 두 타이머의 경주

여기가 이 사고의 심장이다.

브라우저의 wifi 가 끊겨도 **TCP FIN 이 안 간다.** 케이블을 뽑은 것과 같아서 서버는 「끊겼다」는
신호를 못 받는다. 그래서 **두 개의 타이머가 경주를 시작한다.**

```mermaid
gantt
    dateFormat mm:ss
    axisFormat %M:%S
    title wifi 끊긴 뒤 무엇이 먼저 울리나

    section 실제로 울린 것
    Soniox 유휴 타이머 (약 22초)      :crit, a, 03:46, 22s
    failLocked · drainAudio 없음       :crit, b, after a, 3s

    section 울릴 기회가 없던 것
    WebSocket idle-timeout (60초)      :done, c, 03:46, 60s
    disconnect · drainAudio 있음        :done, d, after c, 3s

    section 사용자
    wifi 복구                          :milestone, m, 04:54, 0s
```

| 타이머 | 값 | 가는 길 | `drainAudio` |
|---|---|---|---|
| **Soniox 유휴** | **약 22초** | `failProviderLocked()` | **없음** |
| WebSocket idle | 60초 | `disconnect()` | 있음 |

**고쳐진 길이 지고, 안 고쳐진 길이 이긴다.** 그것도 **거의 세 배 차이로** 이긴다.

이것이 누적 집계를 설명한다.

| `end_reason` | 세션 수 | `drainAudio` |
|---|---|---|
| `STT_PROVIDER_ERROR` | **40** | **없음** |
| `CLIENT_DISCONNECTED` | 18 | 있음 |

「브라우저가 끊기면 `disconnect()` 로 간다」는 전제가 **실전에서는 거의 성립하지 않는다.**
20초 넘는 네트워크 단절은 대부분 STT 쪽 타이머가 먼저 잡는다.

---

## 결함 1 — 실패 경로만 버퍼를 안 비운다

세션이 끝나는 길은 다섯인데, **오디오를 비우는 처리가 한 곳에만 없다.**

```mermaid
flowchart LR
    subgraph OK["소리를 지키는 길"]
        A["stop()<br/>정상 종료"] --> A1["drainAudio :364"]
        B["disconnect()<br/>브라우저 끊김"] --> B1["drainAudio :446"]
        C["@PreDestroy<br/>배포 SIGTERM"] --> C1["drainAudio :346"]
    end
    subgraph NG["소리를 잃는 길"]
        D["failLocked()<br/>STT · 내부 오류"] --> D1["없음"]
        E["SIGKILL · OOM<br/>인스턴스 사망"] --> E1["없음"]
    end
    A1 & B1 & C1 --> S["sealAudio"]
    D1 --> S
    style D fill:#e8a0a0
    style D1 fill:#e8a0a0
    style E1 fill:#f4c5a8
```

**결정이 아니라 누락이다.** 근거가 셋 있다.

1. `disconnect()` 에 이미 주석이 있다 — **"끊긴 것을 알자마자 남은 소리를 낸다. 여기서 안
   내면 그 30초는 아무도 안 낸다."** 규칙을 알고 있었다.
2. 다섯 경로 중 **셋에는** 있고 `failLocked` 에만 없다.
3. `failLocked` 은 **발화는** 마저 저장한다 — APP-476 에서 50초짜리 발화를 잃고 넣은 줄이다.
   **같은 반사를 텍스트에는 적용하고 오디오에는 안 했다.**

### 숫자에 안 남는다

`captureSpanSamples` 는 **업로드에 성공했을 때만** 오른다.

```kotlin
// TranscriptionStreamHandler.upload() 성공 분기
context.audioSamples += MeetingAxis.samplesOf(stored.bytes)
val spanFromOrigin = stored.captureEndSamples - context.captureOriginSamples
context.captureSpanSamples = maxOf(context.captureSpanSamples, spanFromOrigin)
```

그래서 끝이 잘려도 `audio_samples == capture_span_samples` 가 유지되고, 제약
`capture_span_samples >= audio_samples` 도 만족한다. **봉인 기록만 보면 「갭 없이 잘 받았다」로
보인다.** 로그의 `audioBytes` 와 대조하기 전에는 안 드러난다.

---

## 결함 2 — 되살릴 수 있는 오류를 못 되살리는 쪽으로 분류했다

이쪽이 더 크다. 결함 1 은 25초를 잃게 하지만, **결함 2 는 회의를 죽인다.**

```kotlin
// TranscriptionStreamHandler — 공급자 오류 처리
// transport가 죽은 것만 재연결합니다. provider가 보낸 오류(인증·한도 등)는
// 다시 열어도 같은 답이 오므로 치명 처리합니다.
if (event.code == SonioxRealtimeTranscriptionClient.CONNECTION_ERROR_CODE) {
    reconnectOrFailLocked(context, detail = detail)
} else {
    failProviderLocked(context, detail = detail)   // ← 408 이 여기로 온다
}
```

`CONNECTION_ERROR` 는 **우리 client 가** transport 가 죽었을 때 붙이는 코드다. Soniox 가 직접
보낸 `408` 은 「공급자가 보낸 오류」로 분류돼 치명 처리된다.

**그 분류 근거가 408 에는 안 맞는다.** 주석이 든 예는 인증 실패와 한도 초과인데, 그것들은
다시 열어도 같은 답이 온다. 그러나 **408 은 「오디오가 안 와서 기다리다 끊었다」는 뜻이고,
오디오가 다시 오면 새 연결은 멀쩡히 작동한다.** 재시도하면 답이 달라지는 오류인데 안 달라지는
쪽에 들어갔다.

```mermaid
flowchart TD
    E["Soniox 오류 도착"] --> Q{"code == CONNECTION_ERROR"}
    Q -->|예| R["재연결 · 최대 3회<br/>DEGRADED 통지"]
    Q -->|아니오| F["치명 · 세션 종료"]

    subgraph N["「아니오」에 함께 들어 있는 것들"]
        N1["인증 실패<br/>다시 열어도 같다"]
        N2["한도 초과<br/>다시 열어도 같다"]
        N3["408 유휴 타임아웃<br/>오디오가 오면 달라진다"]
    end
    F -.-> N
    style N3 fill:#f4c5a8
    style F fill:#e8a0a0
    style R fill:#bfe0c8
```

### 재연결 경로는 이 상황을 위해 만들어져 있었다

`reconnectOrFailLocked` 안의 주석이 정확히 이 사고를 예견하고 있다.

> **소리는 계속 쌓이는데 글자만 멈춘다.** 안 알리면 사용자는 녹음이 고장난 줄 알고 멀쩡한
> 회의를 중단한다 — 서버만 아는 사실이라 서버가 말해야 한다.

**오디오 경로와 STT 경로는 원래 독립이어야 한다.** STT 가 잠깐 죽어도 소리는 계속 S3 로
가야 하고, 회의는 계속돼야 한다. 그 설계가 이미 있는데 **408 만 그 문으로 못 들어갔다.**

### 만약 408 이 재연결 대상이었다면

재연결은 최대 3회다. 시도마다 Soniox 유휴 타임아웃(약 22초)을 다시 기다리므로 **약 60초의
유예**가 생긴다. **이번 wifi 는 46초 만에 돌아왔다.**

```mermaid
timeline
    title 408 을 재연결 대상으로 뒀다면
    03:46 : wifi 끊김 · 서버 메모리에 25.1초
    04:08 : 408 → 재연결 1회 · DEGRADED 통지
    04:30 : 408 → 재연결 2회
    04:52 : 408 → 재연결 3회
    04:54 : wifi 복구 · 브라우저가 ResendBuffer 25.1초 재전송
    04:54 : 회의 계속 · 유실 0초
```

**유실 0 초, 회의도 안 끊긴다.** 브라우저가 이미 그 25.1초를 들고 있었기 때문이다.

---

## 왜 애초에 메모리에 담는가

이 질문부터 답해야 대안을 고를 수 있다.

브라우저는 조각을 **100ms 마다** 보낸다 — 초당 10개, 하나에 3,200바이트.

| 1시간 회의 | 조각마다 PUT | 30초씩 모아 PUT |
|---|---|---|
| S3 오브젝트 수 | **36,000** | 120 |
| 오브젝트 하나 크기 | 3.2 KB | 960 KB |
| 합본 조립 때 GET | **36,000** | 120 |

**300배다.** 모으는 것은 선택이 아니고, 진짜 질문은 **「어디에 모을 것이냐」**다.

메모리를 고른 근거는 둘이다. 양이 작고(세션당 960KB), 그리고 —

```mermaid
flowchart LR
    B["브라우저<br/>ResendBuffer<br/>≈ 5.5분 보관"] -->|"조각"| S["서버 메모리<br/>SessionAudioBuffer<br/>30초"]
    S -->|"PUT"| O["S3"]
    O -->|"성공"| S
    S -->|"ACK"| B
    B -->|"ACK 받은 것만 버린다"| B

    style B fill:#bfe0c8
```

**내구성을 브라우저에 맡겼다.** 서버는 **S3 에 쓴 뒤에만** ACK 를 보내고, 브라우저는 ACK 안
온 조각을 상한 10 MiB(PCM 기준 **약 5.5분**)까지 들고 있다가 재연결하면 다시 보낸다.

그러니 「메모리에 담는다」는 게으름이 아니다. **ACK 프로토콜과 짝을 이룬 설계**이고, 사본이
항상 둘이라는 전제 위에 서 있다.

### 안전망이 둘이었는데 같은 순간에 꺼졌다

```mermaid
stateDiagram-v2
    [*] --> 정상: 사본 2개
    정상 --> 단절: wifi 끊김
    단절 --> 종료: 408 이 치명으로 분류됨

    state 정상 {
        [*] --> 브라우저사본
        [*] --> 서버사본
    }
    state 종료 {
        서버사본_소멸: drainAudio 가 안 불림
        브라우저사본_고아: 보낼 세션이 없음
    }
    종료 --> [*]: 25.1초 유실
```

서버가 안 비운 것이 첫째, 브라우저가 되보낼 곳을 잃은 것이 둘째다. **세션 종료라는 한 사건이
두 안전망을 동시에 무력화했다.** 그래서 이 결함이 지금까지 안 드러났다 — 재연결이 있는
실패에서는 브라우저가 조용히 메워 왔다.

---

## 대안 검토

### 1. failLocked 에서 버퍼를 비운다 · **해야 한다**

```
 context.accumulator.drain(...)?.let { persistUtterance(context, it) }
 runCatching { context.connection?.close() }
+drainAudio(context)                          // 봉인이 audioSamples 를 읽으므로 그 앞
 sealAudio(context, finalChunkSeq = null)
```

그 상황에서 **서버 프로세스는 멀쩡히 살아 있다** — 오류 로그를 스스로 남겼으니까. 올릴 수
있었는데 안 올렸을 뿐이다.

**걸리는 것 하나.** `failLocked` 은 락을 쥔 채 돌고 `upload()` 는 S3 I/O 를 한다. 다만 이 락은
**세션 하나짜리**이고 그 세션은 어차피 죽는 중이며, 같은 경로가 이미 `sealAudio` 에서 DB 쓰기를
락 안에서 한다. 새로 만드는 위험이 아니다.

### 2. 408 을 재연결 대상으로 옮긴다 · **해야 한다**

결함 2 의 수정이다. 코드는 조건 하나지만 **「어떤 공급자 오류가 재시도 가능한가」를 정하는
일**이라 공급자 문서 확인이 필요하다. 최소한 유휴 타임아웃 계열은 재시도 대상이 맞다.

1번보다 이쪽이 이득이 크다 — **회의 자체가 안 죽는다.**

### 3. flush 주기를 줄인다 · 싼 완화책

설정 한 줄(`transcription.audio.flush-interval`). 1·2번이 못 막는 것(**SIGKILL · 인스턴스
사망**)의 피해를 줄인다. PUT 요금은 어느 값에서도 1센트 미만이라 비용이 제약이 아니다.
**진짜 대가는 합본 조립**이다 — 5초로 줄이면 1시간 회의가 720조각이 된다.

### 4. 메모리 대신 파일에 먼저 쓴다 · 지금은 아님

조각이 오는 즉시 로컬 파일에 붙이고 S3 에 올린 뒤 지운다. 프로세스가 죽어도 파일이 남아
재시작 후 회수할 수 있다. **이 레포에 이미 같은 패턴이 있다** — 합본 임시 파일이
`/var/tmp/diarization` 전용 볼륨을 쓴다.

**그런데 이득이 실행 환경에 통째로 달려 있다.**

| | EC2 + docker (지금) | ECS Fargate |
|---|---|---|
| 컨테이너가 죽으면 | 호스트 EBS 에 파일이 남는다 | 태스크와 함께 사라진다 |
| 회수 | **가능** | 회수할 대상이 없음 |
| 이득 | 있음 | **거의 없음** |

Fargate 로 옮기면 EFS 를 붙이거나(지연·비용) 설계를 다시 짜야 한다. **지금 이 방식을 택하면
배포 형태에 설계를 묶는 셈**이라, 1·2번을 먼저 하고 SIGKILL 유실이 실제로 관측될 때 다시
꺼내는 것이 맞다.

### 5. Fluentd / Fluent Bit · 도구가 아니다

로그 수집기다. **줄 단위 텍스트 레코드**를 모아 전달하고 재시도한다. 오디오는 레코드가 아니라
바이너리 스트림이고, base64 로 감싸면 **33% 부풀고** 레코드 크기 제한에 걸린다. Fargate 의
FireLens 도 컨테이너 stdout 전용이다.

다만 **발상 하나는 가져올 만하다** — Fluentd 의 file buffer 는 메모리 대신 디스크에 쌓고
목적지가 받았다고 확인한 뒤에만 지운다. 그것이 정확히 4번이고, **우리는 ACK 구조를 이미
갖고 있다.**

### 6. S3 멀티파트 업로드 · 규격이 안 맞음

마지막 파트를 빼면 **파트 하나가 최소 5MB** 다. 16kHz 16bit 기준 5MB ≈ **160초**. 지금 30초보다
유실 창이 오히려 **다섯 배 넓어진다.**

---

## 난이도

**진단이 수정보다 훨씬 어려웠다.**

| | 난이도 | 왜 |
|---|---|---|
| **진단** | **높음** | 증상(화자 안 붙음)과 원인(오디오 유실)이 두 단계 떨어져 있다. 로그에는 22초 공백만 있고 단서가 없다. 봉인 기록은 `span == samples` 라 정상으로 보인다. **wifi 를 끊었는데 기록은 「STT 공급자 오류」라고 말한다** |
| 수정 1 · `drainAudio` | **낮음** | 한 줄. 순서(봉인 앞)와 락만 확인 |
| 수정 2 · 408 재분류 | **낮음~중간** | 조건 하나지만 「어떤 오류가 재시도 가능한가」 판단이 필요. 공급자 문서 확인 |
| 수정 3 · 세션 재개 | **높음** | 죽은 뒤 남은 것을 넘기는 프로토콜. 서버·웹 양쪽. **지금은 불필요** — 1·2번이면 이 시나리오가 산다 |
| **위험도** | **높음** | 소리 유실은 되돌릴 수 없다. 이미 40 세션이 이 경로로 끝났다 |

**고치는 것은 쉽고 찾는 것이 어려웠던 결함**이다. 그리고 그 어려움의 대부분은 **기록이 원인을
가리키지 않았다**는 데서 왔다 — wifi 단절이 「공급자 오류」로 남고, 잘린 오디오가 「갭 없음」으로
남았다.

---

## 권고 순서

```mermaid
flowchart LR
    F2["2 · 408 을 재연결 대상으로<br/>회의가 안 죽는다"] --> F1["1 · failLocked 에 drainAudio<br/>그래도 죽으면 소리는 지킨다"]
    F1 --> OB["관측 · 잘린 사실을 기록에 남긴다"]
    OB --> F3["3 · flush 주기 · 파일 WAL<br/>SIGKILL 유실이 관측되면"]
    style F2 fill:#bfe0c8
    style F1 fill:#bfe0c8
```

**2번이 먼저다.** 이번 사고에서 실제로 잃은 것은 25.1초가 아니라 **한 시간짜리 회의의 마지막
46초와 그 뒤의 진행**이다. 1번은 그래도 죽었을 때를 위한 안전망이다.

그리고 **관측을 같이 넣어야 한다.** 지금은 잘렸다는 사실이 어디에도 안 남는다. `sealAudio`
로그에 「받았는데 안 올린 양」을 찍으면 다음번에는 이 문서만큼 파지 않아도 된다.

---

## 남은 질문

- **Soniox 유휴 타임아웃이 정확히 몇 초인가.** 이번엔 약 22초로 관측됐지만 문서로 확인 못 했다.
  이 값이 WebSocket idle-timeout(60초)과의 경주를 결정하므로 알아야 한다.
- **재연결 3회가 적당한가.** 약 60초의 유예를 준다. 지하철·엘리베이터를 생각하면 짧을 수 있다.
- **다른 공급자 오류 중 재시도 가능한 것이 더 있나.** 408 만 옮기면 같은 종류를 또 만난다.

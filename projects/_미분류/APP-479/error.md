# 22초 동안 아무 일도 안 일어났다

회의 중 **브라우저의 wifi 가 끊겼다.** 46초 뒤에 돌아왔다. 그 사이 회의는 죽었고 소리
25.1초가 사라졌다.

로그에는 **「STT 공급자 오류」**로 남았다. 끊긴 것은 wifi 인데 기록은 남 탓을 하고 있다.
**그 어긋남이 이 문서의 출발점이다.**

### 어떻게 알았나

**아무것도 안 알려 줬다.** 알람도, 화면의 경고도 없었다. 회의가 멈춘 것을 보고 **에러 로그를
직접 열어 본 것**이 시작이었다.

```mermaid
flowchart LR
    A["회의 중 wifi 끊김"] --> B["회의가 멈춤"]
    B --> C["에러 로그를 직접 열어 봄"]
    C --> D["reason=STT_PROVIDER_ERROR<br/><b>「우리가 뭘 잘못했지?」</b>"]
    D --> E["audioBytes 와 audio_samples 를<br/>손으로 빼 봄"]
    E --> F["<b>25.1초가 안 맞는다</b>"]
    style C fill:#f6e2bd
    style F fill:#e8a0a0
```

**이 경로가 이 사고의 성격을 말해 준다.** 사람이 로그를 안 열었으면 **25.1초가 사라진 것을
영영 몰랐다.** 유실은 어떤 지표에도 안 잡히고(→ 포스트모템), 화면에는
그냥 회의가 멈춘 것으로만 보인다.

파 보니 **결함이 둘이었고, 둘째가 더 크다.** 하나는 버퍼를 안 비운 것이고, 다른 하나는
**되살릴 수 있는 오류를 못 되살리는 오류로 분류한 것**이다. 둘째가 없었으면 첫째는 영영
안 드러났을 것이다 — 회의가 안 죽었을 테니까.

> 이슈: [APP-479](https://linear.app/minswon/issue/APP-479) · 나온 곳: [APP-478](../APP-478/error.md)
> 함께 읽을 것: [공급자 계약](soniox.md) · [왜 못 잡았나](gaps.md)
>
> **⚠️ 갱신** — 공식 문서를 확인해 **유휴 타임아웃 20초가 확정**됐고, **공급자가 제공하는
> `keepalive` 를 우리가 안 쓰고 있다**는 것이 드러났다. 대응 순서가 바뀐다 → [soniox.md](soniox.md)
> 대상: session `0RD725789VRZH` · 2026-08-24 (UTC)

---

## 한 장으로

```mermaid
flowchart TD
    W["브라우저 wifi 끊김<br/>05:03:46"] --> S["오디오가 서버에 안 온다"]
    S --> T1["Soniox 유휴 타이머 20초<br/>공식 문서값"]
    S --> T2["STOMP heartbeat 만료<br/>30초"]
    S --> T3["WebSocket idle-timeout<br/>60초"]

    T1 -->|"가장 먼저 울린다"| E["408 Request timeout<br/>05:04:08"]
    T2 -.->|"울릴 기회가 없다"| D["disconnect()<br/>drainAudio 있음"]
    T3 -.-> D

    E --> C{"이 오류는<br/>재시도할 수 있나"}
    C -->|"아니오 로 분류됨"| F["failProviderLocked()<br/>세션 종료"]
    C -.->|"실제로는 예"| R["재연결 또는<br/>CLIENT_DISCONNECTED"]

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

## 왜 25초가 큰 문제인가

### 회의록에서 소리가 하는 일은 넷이다

```mermaid
flowchart TD
    A["🎙 오디오"] -->|"실시간"| B["전사<br/>소리 → 글자"]
    A -->|"회의 후 · 합본"| C["화자 분리<br/>누가 언제 말했나"]
    A -.->|"필요할 때"| D["재전사<br/>모델을 바꾸면"]
    A -.->|"필요할 때"| E["다시 듣기<br/>「진짜 그렇게 말했나」"]

    B --> F["회의록 본문"]
    C --> G["이름표"]
    F --> H["AI 분석<br/>액션 아이템 · 결정"]
    G --> H

    style A fill:#f6e2bd
    style C fill:#cfe3ee
    style H fill:#c9e6e0
```

넷 중 **셋이 소리가 없으면 아예 불가능**하다. 전사만 실시간에 이미 끝나 있다.

| 하는 일 | 소리가 없으면 |
|---|---|
| 전사 | **이미 끝났다.** 글자는 남는다 |
| **화자 분리** | **불가능.** 유일한 입력이 오디오다 |
| 재전사 | 불가능. 돌릴 원본이 없다 |
| 다시 듣기 | 불가능 |

**그래서 「글자는 남았으니 괜찮다」가 성립하지 않는다.** 남은 것은 넷 중 하나뿐이고,
나머지 셋은 그 시간대에 대해 **영원히 답을 못 한다.**

---

### 왜 하필 마지막이 위험한가

이건 우연이 아니라 **구조적이다.**

```mermaid
flowchart LR
    subgraph M["회의의 시간 구조"]
        S["도입"] --> D["논의"] --> C["정리 · 결론 · 담당자"]
    end
    subgraph R["유실이 나는 자리"]
        X["세션이 끝나는 순간<br/>= 버퍼에 남아 있던 최대 30초"]
    end
    C -.->|"겹친다"| X
    style C fill:#f6e2bd
    style X fill:#e8a0a0
```

버퍼에 남는 것은 **항상 「가장 최근 30초」**다. 그리고 세션은 회의가 끝날 무렵에 끝난다.
**회의에서 가장 밀도 높은 30초와, 잃을 위험이 가장 큰 30초가 같은 구간이다.**

그래서 「0.7% 유실」이라는 비율이 실제 피해를 심하게 과소평가한다.

---

### 텍스트 유실과 소리 유실은 비대칭이다

같은 파이프라인에서 난 사고라도 **되돌릴 수 있느냐가 완전히 다르다.**

| | 텍스트가 틀렸을 때 | 소리를 잃었을 때 |
|---|---|---|
| 원본이 남아 있나 | **남는다** (S3 오디오) | 없다 |
| 다시 만들 수 있나 | **재전사·재분석** | 불가능 |
| 사람이 고칠 수 있나 | 화면에서 편집 | 못 한다 |
| 시간이 지나면 | 그대로 | 그대로 |

[APP-478](APP-478/error.md) 의 화자 매핑 결함은 **고치고 재실행하면 채워졌다.** 같은 조사에서
나온 이 결함은 **고쳐도 이미 잃은 것은 안 돌아온다.**

**그래서 우선순위가 다르다.** 텍스트 결함은 「고치면 소급된다」, 소리 결함은
**「고치는 시점 이후만 지켜진다」.** 하루 늦으면 하루치를 영구히 잃는다.

---

### 이 사고가 남긴 일반론

**1. 「지나가면 끝인 데이터」는 다르게 다뤄야 한다.**
텍스트·메타데이터는 재생성할 수 있다. 원본 신호는 아니다. 같은 파이프라인 안에서도
**되돌릴 수 있는 것과 없는 것의 경계**를 긋고, 없는 쪽에 방어를 몰아야 한다.

**2. 버퍼는 「가장 최근 것」을 들고 있고, 그건 대개 「가장 중요한 것」이다.**
유실 창을 시간 비율(0.7%)로 재면 실제 피해를 과소평가한다. **무엇이 그 창에 들어 있느냐**로
재야 한다.

**3. 실패 경로에도 정상 경로와 같은 뒷정리가 필요하다.**
이 코드는 실패 경로에서 **발화는** 마저 저장했다. 같은 반사가 오디오에는 없었다.
「종료 경로마다 손으로 짝을 맞추는」 구조가 원인이라, 고칠 때는 **한 곳을 지나게 만드는**
쪽이 맞다.

**4. 유실을 재는 도구가 유실에 오염되면 안 된다.**
`audioSamples` 와 `captureSpanSamples` 의 차이가 「잃은 소리」인데, 둘 다 업로드 성공에만
올라서 **유실이 있으면 차이가 0 이 된다.** 재는 도구는 재야 할 것과 다른 경로에서 와야 한다.

---

## 실제로 일어난 일

이 세션의 Loki 기록을 훑으면 **가장 눈에 띄는 것이 「아무것도 없다」**는 것이다.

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
    S-->>B: ACK

    Note over B,O: 05:03:46 — wifi 끊김. TCP FIN 은 안 간다
    B--xS: 조각이 안 온다
    Note right of S: 메모리에 25.1초 보관<br/>아직 S3 에 없음

    rect rgba(232,160,160,.18)
    Note over S,X: 20초 · 로그가 한 줄도 없다
    end

    X-->>S: 05:04:08 error_code=408 Request timeout
    S->>S: failProviderLocked() → 세션 종료
    S->>O: sealAudio — 이미 올린 것만 봉인
    Note right of S: 메모리의 25.1초는 아무도 안 부른다

    Note over B,O: 05:04:54 — wifi 복구
    B->>S: HTTP 회의 종료 (같은 IP · 같은 Chrome)
    Note right of B: 브라우저에 사본이 있었지만<br/>되보낼 경로가 없다 (아래)
```

### 로그가 말하는 것

| 시각 (UTC) | 남은 기록 |
|---|---|
| 05:03:46.006 | `last_chunk_at` — 마지막 조각이 닿은 시각 (**15초 스로틀이 걸린 값이라 오차를 안는다**) |
| 05:03:46 ~ 05:04:08 | **아무것도 없음.** 재연결 시도도, `disconnect()` 도, DEGRADED 통지도 |
| 05:04:08.052 | `세션 오디오 봉인: seal=TRUNCATED, audioSamples=57934400, captureSpanSamples=57934400, finalChunkSeq=null, highestChunkSeq=36459, objectsStored=120, objectsFailed=0` |
| 05:04:08.053 | `전사 stream 중단: reason=STT_PROVIDER_ERROR, providerCode=408, providerMessage=Request timeout., durationMs=3666685, audioBytes=116672000, segmentCount=1404` |
| 05:04:54.396 | `회의 종료·분석 접수` — `clientIp=115.22.60.18`, Chrome 151 |

**`objectsFailed=0` 이 핵심이다.** 업로드가 실패한 것이 아니다. **올릴 기회를 안 준 것이다.**

메트릭으로 역산한 실제 침묵은 **약 20.7초**다 — `durationMs=3666685` 에서 받은 오디오
`116,672,000 B ÷ 32,000 B/s = 3646.0s` 를 빼면 나온다. `last_chunk_at` 은 15초 스로틀이
걸려 있어 그보다 정밀하다.

### 유실량

| | 값 | 초 |
|---|---|---|
| 서버가 받은 오디오 `audioBytes ÷ 2` | 58,336,000 샘플 | **3646.0** |
| S3 적재분 `audio_samples` | 57,934,400 샘플 | **3620.9** |
| **차이** | 401,600 샘플 | **25.1** |

**확인 사살.** pyannote 가 돌려준 `speech_probability` 배열이 길이 181,045 × 0.02s =
**3620.9초**다. 합본 길이와 소수점까지 같고 그 뒤는 배열 범위 밖이다 — 화자 분리가 볼 소리
자체가 없었다.

이 유실이 [APP-478](../APP-478/error.md) 의 NULL 23건 중 8건을 만들었다.

---

## 타이머 경주

여기가 이 사고의 심장이다.

브라우저의 wifi 가 끊겨도 **TCP FIN 이 안 간다.** 케이블을 뽑은 것과 같아서 서버는 「끊겼다」는
신호를 못 받는다. 그래서 **세 개의 타이머가 경주를 시작한다.**

```mermaid
gantt
    dateFormat mm:ss
    axisFormat %M:%S
    title wifi 가 끊긴 뒤 무엇이 먼저 울리나

    section 이긴 것 · 배수구 없음
    Soniox 유휴 20초 (문서값)        :crit, a, 03:46, 22s
    failProviderLocked           :crit, b, after a, 4s

    section 진 것 · 배수구 있음
    STOMP heartbeat (30초)       :done, c, 03:46, 30s
    WebSocket idle (60초)        :done, d, 03:46, 60s

    section 사용자
    wifi 복구                    :milestone, m, 04:32, 0s
```

| 타이머 | 값 | 가는 길 | `drainAudio` |
|---|---|---|---|
| **Soniox 유휴** | **20초** (공식 문서) | `failProviderLocked()` | **없음** |
| STOMP heartbeat 만료 | 30초 | `disconnect()` | 있음 |
| WebSocket idle-timeout | 60초 | `disconnect()` | 있음 |

**고쳐진 길이 지고, 안 고쳐진 길이 이긴다.**

STOMP heartbeat 는 `10s/10s` 로 설정돼 있지만 Spring 의 `SimpleBrokerMessageHandler` 가
`HEARTBEAT_MULTIPLIER = 3` 을 **private static final 로 박아 두어** 감지 하한이 30초다.
설정으로 못 내린다. heartbeat 를 7초 이하로 내리면 Soniox 를 이길 수 있지만 **여전히
경주**이고, 소켓이 멀쩡한 채 `failLocked` 로 가는 다른 경로(인증 오류·쿼터 소진)는 하나도
못 막는다.

그리고 **이긴 쪽이 `contexts.remove` 를 먼저 한다.** 그래서 뒤늦게 도착한 STOMP 종료는
`disconnect()` 의 `contexts[sessionId] ?: return` 에서 튕겨 나가고, **진짜 원인인
`CLIENT_DISCONNECTED` 는 영영 기록되지 않는다.**

---

## 결함 1 — 실패 경로만 버퍼를 안 비운다

세션이 끝나는 길 중 **오디오를 비우는 처리가 한 곳에만 없다.**

```mermaid
flowchart LR
    subgraph OK["소리를 지키는 길"]
        A["stop()<br/>정상 종료"] --> A1["drainAudio :364"]
        B["disconnect()<br/>브라우저 끊김"] --> B1["drainAudio :446"]
        C["@PreDestroy<br/>배포 SIGTERM"] --> C1["drainAudio :346"]
    end
    subgraph NG["소리를 잃는 길"]
        D["failLocked()<br/>STT · 내부 오류 · 프레임 오류"] --> D1["없음"]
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
2. 세 경로에는 있고 `failLocked` 에만 없다.
3. `failLocked` 은 **발화는** 마저 저장한다 — APP-476 에서 50초짜리 발화를 잃고 넣은 줄이다.
   **같은 반사를 텍스트에는 적용하고 오디오에는 안 했다.**

`failLocked` 로 들어오는 길은 여섯이다 — 잘못된 프레임, 오디오 전송 실패, 공급자 치명 오류,
재연결 상한 초과, 발화 저장 실패, stop drain 타임아웃. **여섯 전부가 소리를 흘린다.**

### 숫자에 안 남는다

`captureSpanSamples` 는 **업로드에 성공했을 때만** 오른다. 그래서 끝이 잘려도
`audio_samples == capture_span_samples` 가 유지된다.

`seal=TRUNCATED` 가 찍히긴 한다. 다만 **그 값의 분해능이 0** 이다 — 브라우저 종료·워치독·
공급자 오류가 전부 같은 값이 되고, 정작 `objectsFailed=0` 이 **깨끗하다고 말한다.** 읽는
사람은 "브라우저가 끝을 안 알려줬을 뿐, 받은 건 다 남겼다"로 읽는다.

**게다가 서버는 답을 이미 알고 있었다.** `receiveAudio` 가 조각마다 `lastCaptureSamples` 를
올린다 — 업로드와 무관하다. 봉인 시점의 그 값이 「받은 길이」의 정본이고, `captureSpanSamples`
에서 빼면 유실량이다. **메모리에 있는데 안 찍는다.**

부작용 하나 더: `captureSpanSamples` 는 **다음 세션의 `noteOffsetMs` 원점**이다. 25.1초 짧게
봉인됐으므로 이 노트에 세션을 하나 더 열면 그 전사 좌표가 통째로 25.1초 당겨진다.

---

## 30초는 틀린 값이 아니었다

### 왜 모으는가 — 이건 선택이 아니다

브라우저는 조각을 **100ms 마다** 보낸다. 초당 10개, 하나에 3,200바이트.

| 1시간 회의 | 조각마다 PUT | 30초씩 모아 PUT |
|---|---|---|
| S3 오브젝트 수 | **36,000** | 120 |
| 오브젝트 하나 크기 | 3.2 KB | 960 KB |
| 합본 조립 때 GET | **36,000** | 120 |

**300배다.** 진짜 질문은 「모을 것이냐」가 아니라 **「어디에, 얼마나 모을 것이냐」**다.

---

### 30초를 정한 근거 넷

APP-416 spec 의 「정한 것」 표에서 그대로 옮긴다.

| 결정 | 근거 |
|---|---|
| **flush 는 크기가 아니라 타이머** · 30초 · 설정값 | 바이트 임계면 **조용한 회의가 영영 안 밀린다** |
| **종료할 때 전부 민다** · SIGTERM 훅 | **죽는 원인의 대부분이 배포다.** 밀면 그 유실이 0이 된다 |
| **버퍼에 상한** · 5MB · 넘으면 앞에서 버린다 | **S3 때문에 전사가 멈추면 안 된다** |
| **멀티파트 안 쓴다** · 30초 조각 | 5MiB 최소 제한 = **2분 44초.** 죽으면 통째로 사라진다 |

그리고 **유실 창에 대한 판단이 명시적으로 적혀 있다.**

> **이게 간격을 줄이는 것보다 크다.** 30 → 10초로 줄여도 배포 유실은 3분의 1로 줄 뿐인데,
> 훅 하나면 그 원인이 통째로 사라진다. **남는 것은 SIGKILL · OOM · EC2 정지뿐이고 그것은
> 드물다.**

**이 추론에는 흠이 없다.** 「죽는 원인」을 열거하고, 가장 큰 것(배포)을 훅으로 없애고, 남은
것이 드물다는 것을 확인하고, 그래서 30초를 감수한다 — 정확히 해야 할 일이다.

---

### 전제 목록이 불완전했다

그 열거에 **한 칸이 비어 있다.**

```mermaid
flowchart TD
    Q["세션이 죽는 원인은?"] --> A["배포 SIGTERM"]
    Q --> B["SIGKILL · OOM · EC2 정지"]
    Q --> C["애플리케이션이 스스로<br/>세션을 끝내는 실패 경로"]

    A --> A1["@PreDestroy 훅으로 해결<br/>유실 0"]
    B --> B1["드물다 — 감수"]
    C --> C1["열거에 없었다"]

    C1 --> C2["failLocked 여섯 갈래<br/>전부 소리를 흘린다"]

    style C fill:#f4c5a8
    style C1 fill:#e8a0a0
    style C2 fill:#e8a0a0
    style A1 fill:#bfe0c8
```

「죽는 원인」을 **프로세스가 죽는 것**으로만 셌다. 그런데 **프로세스는 멀쩡한데 세션만 죽는
경로**가 여섯이나 있다 — 잘못된 프레임, 오디오 전송 실패, 공급자 치명 오류, 재연결 상한
초과, 발화 저장 실패, stop drain 타임아웃.

이번 사고가 정확히 그 칸이다. **서버는 살아 있었다.** 오류 로그를 스스로 남겼으니까.
SIGTERM 훅도, SIGKILL 도 아니었다. 열거에 없던 세 번째 종류였다.

그리고 이 종류는 **드물지 않다.** 네트워크가 21초 넘게 끊기면 타이머 경주에서 거의 항상
이쪽이 이긴다([사고 조사](error.md) 참조).

**그래서 30초를 바꿀 이유가 없다.** 빠진 칸을 메우면 된다 — `failLocked` 에도 배수구를 달면
그 원인이 통째로 사라지고, 남는 것은 다시 「SIGKILL · OOM · EC2 정지뿐」이 된다. **원래
계산이 성립하는 상태로 돌아간다.**

---


---

## 결함 2 — 되살릴 수 있는 오류를 못 되살리는 쪽으로 분류했다

이쪽이 더 크다. 결함 1 은 25초를 잃게 하지만 **결함 2 는 회의를 죽인다.**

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

`CONNECTION_ERROR` 는 **우리 client 가** transport 가 죽었을 때 붙이는 문자열이다. Soniox 가
직접 보낸 숫자 코드는 **전부** 치명으로 간다.

```mermaid
flowchart TD
    E["Soniox 오류 도착"] --> Q{"code == CONNECTION_ERROR"}
    Q -->|예| R["재연결 · 최대 3회<br/>DEGRADED 통지"]
    Q -->|아니오| F["치명 · 세션 종료"]

    subgraph N["「아니오」에 함께 들어 있는 것들"]
        N1["401 인증 실패<br/>다시 열어도 같다"]
        N2["429 한도 초과<br/>기다리면 달라진다"]
        N3["408 유휴 타임아웃<br/>오디오가 오면 달라진다"]
        N4["5xx 일시 장애<br/>다시 열면 달라진다"]
    end
    F -.-> N
    style N3 fill:#f4c5a8
    style N2 fill:#f4c5a8
    style N4 fill:#f4c5a8
    style F fill:#e8a0a0
    style R fill:#bfe0c8
```

주석의 근거는 인증 실패와 한도 초과다. **그 예에는 맞지만 분기는 그보다 넓다.** 408·429·5xx
는 전부 「다시 열면 달라지는」 쪽인데 같은 칸에 있다.

### 재연결 경로는 이 상황을 위해 만들어져 있었다

`reconnectOrFailLocked` 안의 주석이 정확히 이 사고를 예견하고 있다.

> **소리는 계속 쌓이는데 글자만 멈춘다.** 안 알리면 사용자는 녹음이 고장난 줄 알고 멀쩡한
> 회의를 중단한다 — 서버만 아는 사실이라 서버가 말해야 한다.

**오디오 경로와 STT 경로는 원래 독립이어야 한다.** 그 설계가 이미 있는데 **408 만 그 문으로
못 들어갔다.**

### 다만 408 은 재연결도 정답이 아닐 수 있다

408 = 「우리 클라이언트가 21초간 조용했다」이지 「공급자가 고장났다」가 아니다. 재연결해도
오디오가 여전히 안 오면 3회를 헛돌고 결국 같은 자리에 온다.

의미대로 하면 **408 → `drainAudio` + `CLIENT_DISCONNECTED` 종료**, 즉 `disconnect()` 와 같은
처리가 맞다. 그러면 지표 오염도 같이 정상화된다 — 지금은 클라이언트 침묵이
`STT_PROVIDER_ERROR` 로 남고, `logFailure` 가 그것을 **「우리 잘못」으로 분류해 ERROR 로
올린다.**

어느 쪽을 고르든 **먼저 정리할 것이 둘** 있다. 설계 검토 에 적었다.

---

## 브라우저에 사본이 있었지만 되보낼 길이 없다

이 조사에서 **가장 크게 틀렸던 전제**다. 처음에는 "브라우저가 ACK 안 온 조각을 5.5분까지
들고 있다가 재연결하면 다시 보낸다"고 읽었다. **코드에 그 경로가 없다.**

| 확인한 것 | 결과 |
|---|---|
| `socket.ts` 의 `reconnectDelay` | **`0`** — stompjs 에서 0 은 자동 재연결 **끔** |
| `ResendBuffer.rewind()` 호출부 | 프로덕션 **0건** (테스트 파일에만) |
| `requireConnectable` | **`READY` 만 통과** — 죽은 세션에 다시 못 붙는다 |

`ResendBuffer` 는 **살아 있는 소켓 안의 백프레셔 재시도 큐**로만 동작한다(`unsent`/`markSent`
만 쓰인다). 즉 **서버 메모리의 25.1초가 유일한 사본이었다.**

이것이 결함 1 의 우선순위를 올린다. 그리고 **서버가 죽는 경우에는 결함 1 의 수정조차 소용이
없다** — 그 답은 설계 검토 에 있다.

---

## 다른 끊김에서는 어떻게 되나

```mermaid
stateDiagram-v2
    [*] --> READY: 세션 생성
    READY --> ACTIVE: activate
    READY --> INTERRUPTED: READY_TIMEOUT

    ACTIVE --> COMPLETED: stop() — 배수구 O
    ACTIVE --> INTERRUPTED: disconnect() — 배수구 O
    ACTIVE --> INTERRUPTED: failLocked() — 배수구 X
    ACTIVE --> INTERRUPTED: 워치독 5분 — 버퍼는 살아 있음

    COMPLETED --> [*]
    INTERRUPTED --> [*]

    note right of ACTIVE
        여기서만 소리가 쌓인다
        나가는 문이 넷인데
        하나만 배수구가 없다
    end note
```

**`requireConnectable` 은 `READY` 만 통과시킨다.** 즉 `INTERRUPTED` 로 내려간 세션에는
**다시 붙을 수 없다** — 브라우저 손에 남은 조각이 고아가 되는 이유다.

---

### 시나리오 전체

각 행에서 **소리(S3)·글자(DB)·회의 상태·이어할 수 있나**를 코드로 확인했다.

| # | 무엇이 끊기나 | 가는 길 | 소리 | 글자 | 회의 | 이어지나 |
|---|---|---|---|---|---|---|
| 1 | STT 소켓 죽음 (`CONNECTION_ERROR`) | `reconnectOrFailLocked` → 재연결 | **정상 계속** | 재연결 동안 빔 | 계속 · `DEGRADED` 통지 | **자동** |
| 2 | 재연결 3회 실패 | `failProviderLocked` | **최대 30초 유실** | 마지막 발화 저장 | `PAUSED` | 수동 재시작 |
| 3 | **STT 오류 코드 (408·413·429·5xx)** | `failProviderLocked` **즉시** | **최대 30초 유실** | 마지막 발화 저장 | `PAUSED` | 수동 재시작 |
| 4 | STT 오류 코드 (401·403) | `failProviderLocked` | 최대 30초 유실 | 마지막 발화 저장 | `PAUSED` | 재시작해도 같음 |
| 5 | **브라우저 단절 < 21초** | 아무 일 없음 | **정상** | 정상 | 계속 | **자동** — 아래 참조 |
| 6 | **브라우저 단절 ≥ 21초** | 3번과 같은 길 | **최대 30초 유실** | 저장 | `PAUSED` | 수동 재시작 |
| 7 | 브라우저 탭 닫음 · 소켓 close | `disconnect()` | **정상** | 저장 | `PAUSED` | 수동 재시작 |
| 8 | 잘못된 PCM 프레임 | `failLocked(CLIENT_PROTOCOL_ERROR)` | **최대 30초 유실** | 저장 | `PAUSED` | 수동 재시작 |
| 9 | 발화 저장 실패 (DB) | `failLocked(INTERNAL_ERROR)` | **최대 30초 유실** | 그 발화 유실 | `PAUSED` | 수동 재시작 |
| 10 | S3 장애 (일시) | `ingest` 가 삼킴 · 재시도 | **`UPLOAD` 공백** | 정상 | 계속 | 회의는 안 끊김 |
| 11 | S3 장애 (2.5분 초과) | 버퍼 상한 축출 | **앞에서부터 버림** | 정상 | 계속 | 버린 구간 영구 유실 |
| 12 | 정상 종료 | `stop()` | **정상** | 정상 | `ENDED` | — |
| 13 | 배포 (SIGTERM) | `@PreDestroy` | **정상** | 진행 중 발화 유실 | `PAUSED` | 수동 재시작 |
| 14 | **SIGKILL · OOM · 인스턴스 사망** | 없음 | **진행 중 전 세션 × 30초** | 진행 중 발화 유실 | 재시작 시 `PAUSED` | 수동 재시작 |
| 15 | 워치독 (5분 무응답) | `CloseStale` — DB 만 | 버퍼는 살아 있음 | — | `PAUSED` | **뒤늦은 오브젝트 위험** |

**3·6·8·9 가 같은 구멍이다** — `failLocked` 로 가는 여섯 갈래. 표에서 소리를 잃는 칸이 이
넷과 14번뿐이고, **넷은 한 줄로 막힌다.**

---


---

## 함께 나온 별건 셋

이 조사에서 딸려 나왔다. 이 이슈에서 고칠 것은 아니지만 기록해 둔다.

| 무엇 | 무슨 일이 나나 |
|---|---|
| `receiveAudio` 가 재연결 중 프레임을 **버퍼에 넣기도 전에** 버린다 | 재연결 1회당 최대 5초(`connectTimeout`)의 소리가 사라진다. 주석은 전사 축만 근거로 대고 있고 APP-416 의 오디오 적재를 고려하지 않았다 |
| `reconnectAttempts` 가 **한 번도 리셋되지 않는다** | "확정 전사가 하나라도 오면 0으로 되돌아갑니다"라는 주석이 **사실과 다르다.** 세션 수명 전체의 누적 카운터라, 긴 회의에서 순단 3번이면 4번째에 회의가 죽는다 |
| 워치독이 세션을 닫아도 스트림 컨텍스트의 버퍼는 산다 | `CloseStaleTranscriptionSessionsService` 는 DB 만 만진다. 나중에 소켓이 끊겨 `disconnect` 가 `drainAudio` 를 부르면 **이미 봉인된 세션에 오브젝트가 뒤늦게 들어간다** |

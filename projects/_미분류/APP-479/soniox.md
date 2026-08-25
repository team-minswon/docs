# 공급자가 준 것을 안 쓰고 있었다

이 사고를 「우리 코드의 누락」으로만 읽었는데, **공식 문서를 확인하니 그것보다 앞선 것이
있었다.** Soniox 는 정확히 이 상황을 위한 메커니즘을 제공하고 그것을 문서에 적어 두었다.
**우리는 안 쓴다.**

그리고 오류를 분기하는 방법도 문서가 명시하는데, **우리는 그 필드를 파싱조차 안 한다.**

> 출처: [Connection keepalive](https://soniox.com/docs/stt/rt/connection-keepalive) ·
> [Error handling](https://soniox.com/docs/stt/rt/error-handling) ·
> [Errors reference](https://soniox.com/docs/api-reference/errors) ·
> [Limits & quotas](https://soniox.com/docs/stt/rt/limits-and-quotas) (2026-08-25 확인)
>
> [사고 조사](error.md) · [설계 검토](design.md) · [끊어짐의 지도](scenarios.md)

---

## ① 유휴 타임아웃 20초 — 추정이 아니라 문서값이다

[사고 조사](error.md) 에서 「약 21초」로 관측했던 값이 **문서에 그대로 있다.**

> **"If no keepalive or audio is received for >20s, the connection may be closed."**

| | 값 |
|---|---|
| **공식 문서** | **20초** |
| 우리 실측 | **20.7초** |

**거의 정확히 맞는다.** 이제 [타이머 경주](error.md#타이머-경주)의 숫자가 추정이 아니다.

```mermaid
gantt
    dateFormat mm:ss
    axisFormat %M:%S
    title 세 타이머 — 이제 전부 확정값이다

    section 공급자가 정한 값
    Soniox 유휴 20초 (문서)      :crit, a, 00:00, 20s

    section 우리가 정한 값
    STOMP heartbeat 30초 (10s x 3) :done, b, 00:00, 30s
    WebSocket idle 60초            :done, c, 00:00, 60s
```

**가장 짧은 타이머를 우리가 안 정했다.** 그리고 그 타이머가 이기는 경로에만 배수구가 없다.

---

## ② keepalive — 애초에 죽지 않게 하는 방법이 있었다

문서가 **정확히 우리 상황**을 설명한다.

> 실시간 전사 중 오디오 프레임이 없는 구간(클라이언트 VAD, 발화 중 침묵, 의도적 중단)에는
> **keepalive 제어 메시지**로 세션을 유지한다.

```json
{"type": "keepalive"}
```

| 항목 | 문서값 |
|---|---|
| 보내는 주기 | **20초에 최소 한 번** (오디오를 안 보낼 때) |
| 더 자주 보내도 되나 | **된다** — 5~10초 권장 범위로 언급 |
| 안 보내면 | 20초 초과 시 **연결이 닫힐 수 있다** |
| 유지되는 것 | 연결 + **세션 문맥**(화자 라벨·언어 추적·프롬프트) |
| 과금 | **스트림 전체 길이로 과금.** 처리한 오디오 기준이 아니다 |

### 우리 코드에는 없다

```
$ grep -rn "keepalive" src/main/kotlin/com/heymoa/transcription/
(없음)
```

**그래서 이 사고의 첫 도미노는 「죽은 것을 되살리기」가 아니라 「죽이지 않기」다.**

```mermaid
flowchart TD
    A["브라우저 오디오 정지 · wifi 끊김"] --> B{"서버가 keepalive 를 보내나"}
    B -->|"지금 · 안 보냄"| C["20초 후 Soniox 가 닫음"]
    C --> D["408 → failLocked()<br/><b>배수구 없음</b>"]
    D --> E["세션 사망 + 25.1초 유실"]
    B -->|"보내면"| F["Soniox 연결 유지"]
    F --> G{"단절이 30초를 넘나"}
    G -->|"아니오"| H["복구 · 회의 계속 · 유실 0"]
    G -->|"예"| I["STOMP heartbeat 만료<br/>→ disconnect()<br/><b>배수구 있음</b>"]
    I --> J["세션 사망 · <b>소리는 지킴</b>"]

    style C fill:#f4c5a8
    style E fill:#e8a0a0
    style F fill:#bfe0c8
    style H fill:#bfe0c8
    style J fill:#f6e2bd
```

### keepalive 가 회의까지 지켜 주지는 않는다

**여기를 잘못 읽기 쉽다.** keepalive 는 **서버↔Soniox** 연결만 유지한다. **브라우저↔서버**
연결은 여전히 끊긴 상태이고, 그쪽에는 **우리가 건 타이머**가 따로 돈다.

`setHeartbeatValue(10_000, 10_000)` 에 Spring 이 `HEARTBEAT_MULTIPLIER = 3` 을 곱해
**30초**에 감지한다. 그 상수는 private static final 이라 설정으로 못 내린다.

| 단절 길이 | 지금 | keepalive 만 | keepalive + 배수구 |
|---|---|---|---|
| 20초 미만 | 정상 | 정상 | 정상 |
| **20~30초** | **사망 + 유실** | **정상** | **정상** |
| 30초 이상 | 사망 + 유실 | 사망 · **소리는 지킴** | 사망 · **소리는 지킴** |

**keepalive 가 버는 것은 20초 → 30초, 딱 10초다.** 무한이 아니다.

이번 사고는 **46초** 단절이었으므로 keepalive 만으로는 **회의가 30초에 여전히 죽는다.**
대신 그때 가는 길이 `disconnect()` 라 **배수구가 있어 25.1초는 살아남는다.**

```mermaid
gantt
    dateFormat mm:ss
    axisFormat %M:%S
    title 이번 사고(46초 단절)에 keepalive 를 넣었다면

    section 지금
    Soniox 20초 → failLocked (배수구 없음)  :crit, a, 00:00, 20s
    소리 25.1초 유실                         :crit, b, after a, 3s

    section keepalive 를 보내면
    Soniox 연결 유지                         :active, c, 00:00, 46s
    STOMP 30초 → disconnect (배수구 있음)    :done, d, 00:00, 30s
    소리 보존                                :done, e, after d, 3s

    section 사용자
    wifi 복구                                :milestone, m, 00:46, 0s
```

### 그럼 무엇이 회의를 지키나

**30초를 넘는 단절에서 회의를 살리려면 다른 것이 필요하다.**

| 무엇 | 어디까지 |
|---|---|
| keepalive | **30초** 단절까지 |
| STOMP heartbeat·idle 을 늘린다 | 늘린 만큼. 다만 **진짜 끊김 감지도 같이 늦어진다** |
| **세션 재개** | 브라우저 보관함이 버티는 **약 5.5분**까지 |

**이번 46초는 두 번째나 세 번째가 있어야 회의까지 살았다.**

### 이긴 타이머가 바뀐다

[설계 검토](design.md) 에서 **「경주에서 이기려 하지 말고 경주를 없애야 한다」**고 적었다.
**정확히는 「가장 짧은, 배수구 없는 타이머를 빼는 것」**이다.

| | 20초 · Soniox | 30초 · heartbeat | 60초 · idle |
|---|---|---|---|
| 정한 사람 | **공급자** | 우리 | 우리 |
| 가는 길 | `failProviderLocked()` | `disconnect()` | `disconnect()` |
| 배수구 | **없음** | 있음 | 있음 |
| 지금 | **이긴다** | 못 울림 | 못 울림 |
| keepalive 를 보내면 | **안 울림** | **이긴다** | — |

**경주가 사라지는 게 아니라, 이기는 쪽이 안전한 경로로 바뀐다.**

> **그래도 keepalive 가 0번인 이유** — 20~30초 단절은 흔하고, 그 구간에서 **지금은 회의가
> 죽는데 keepalive 만으로 완전히 산다.** 그리고 30초를 넘겨도 **가는 길이 배수구 있는 쪽으로
> 바뀐다.** 한 번에 둘을 얻는다.

### 대가 — 과금과 상한

> **"You are charged for the full stream duration, not just the audio processed."**

침묵 구간도 과금된다. **그러니 무한정 보내면 안 된다.** 끊긴 회의가 영원히 과금되는 것을
막을 상한이 필요하다.

```mermaid
flowchart LR
    S["오디오 멈춤"] --> K["keepalive 전송 시작"]
    K --> W{"상한 안에<br/>오디오가 돌아왔나"}
    W -->|"예"| R["정상 복귀"]
    W -->|"아니오"| T["keepalive 중단<br/>배수구 + 정상 종료"]
    style R fill:#bfe0c8
    style T fill:#f6e2bd
```

상한을 얼마로 둘지는 **제품 결정**이다. 참고할 값이 둘 있다.

| 근거 | 값 |
|---|---|
| 워치독이 죽은 세션을 닫는 기준 | **5분** (`stale-after`) |
| 브라우저 보관함이 버티는 시간 | **약 5.5분** (10 MiB) |

**둘이 비슷하다.** 브라우저가 5.5분을 넘겨 보관 못 하므로, 그보다 오래 keepalive 를 보내도
되받을 것이 없다. **5분 근처가 자연스러운 상한**으로 보인다.

---

## ③ 오류 분기 — 문서가 지정한 필드를 안 읽는다

[Error handling](https://soniox.com/docs/stt/rt/error-handling) 이 명시한다.

> **"Branch your client code on `error_type` (stable across releases), not on `error_message`"**

응답에는 `error_code` · `error_type` · `error_message` · `more_info` · `request_id` 가 온다.

### 우리가 읽는 것

```kotlin
// SonioxRealtimeMessageCodec
code    = root.path("error_code").asText()          // "408"
message = root.path("error_message").asText(...)    // "Request timeout."
// error_type 은 읽지 않는다                          ← 문서가 지정한 필드
```

`error_type` 을 **파싱조차 안 한다.** 그리고 분기는 이렇게 한다.

```kotlin
if (event.code == CONNECTION_ERROR_CODE) 재연결 else 치명
//                ↑ "CONNECTION_ERROR" — 우리 client 가 transport 죽음에 붙이는 문자열
```

**공급자가 보낸 코드는 이 조건을 절대 만족할 수 없다.** 숫자 코드이기 때문이다. 즉
**Soniox 가 보내는 모든 오류가 치명 처리된다.**

### 문서가 재시도를 지시하는 것들

| 코드 | `error_type` | 문서의 지시 | 우리 처리 |
|---|---|---|---|
| **408** | `request_timeout` | 재시도 · 오디오를 실시간 이상으로 보내라 | **치명** |
| **413** | `max_duration_reached` | **"새 WebSocket 연결을 열어 계속 스트리밍하라"** | **치명** |
| **503** | `service_unavailable` | **"즉시 새 요청을 시작하라"** | **치명** |
| 401·403 | 인증 계열 | — | 치명 (**맞다**) |

**넷 중 셋이 잘못 분류돼 있다.** 특히 **413 은 5시간 상한**(스트림 300분)에 닿았다는 뜻이라,
긴 회의에서 반드시 만난다 — 그때 문서는 「새 연결을 열라」고 하는데 우리는 회의를 죽인다.

```mermaid
flowchart TD
    E["Soniox 오류"] --> Q{"우리 분기<br/>code == CONNECTION_ERROR"}
    Q -->|"참 · 우리가 만든 오류만"| R["재연결"]
    Q -->|"거짓 · 공급자 오류 전부"| F["치명 · 세션 사망"]

    subgraph W["거짓 칸에 잘못 들어간 것"]
        W1["408 request_timeout<br/>문서: 재시도"]
        W2["413 max_duration_reached<br/>문서: 새 연결"]
        W3["503 service_unavailable<br/>문서: 즉시 새 요청"]
    end
    F -.-> W
    style F fill:#e8a0a0
    style W1 fill:#f4c5a8
    style W2 fill:#f4c5a8
    style W3 fill:#f4c5a8
```

### 고치는 방향

**`error_type` 을 파싱해서 그것으로 분기한다.** 문서가 「릴리스 간 안정적」이라고 보증한
필드이고, 숫자 코드보다 의미가 분명하다.

```
재시도 가능:  request_timeout · max_duration_reached · service_unavailable
치명:        인증·권한 계열
모르는 값:    보수적으로 치명 + 로그 (다음에 표를 넓힐 근거가 된다)
```

---

## ④ 덤으로 확인한 한도

[Limits & quotas](https://soniox.com/docs/stt/rt/limits-and-quotas)

| 항목 | 값 | 우리에게 |
|---|---|---|
| **동시 연결** | **10** | **동시 회의 10개가 상한이다.** 콘솔에서 상향 요청 가능 |
| 분당 요청 | 100 | 여유 |
| **스트림 최대** | **300분 (5시간)** | **상향 불가.** 넘으면 413 → 새 연결 필요 |

**동시 연결 10개**는 별도로 확인할 값이다. 회의 열 개가 동시에 돌면 열한 번째가 연결에
실패하는데, 그때 어떤 오류가 나고 화면에 무엇이 뜨는지 확인하지 않았다.

**300분 상한**은 위 ③과 이어진다. 5시간짜리 회의는 413 을 만나고, 지금 그것은 회의를 죽인다.

---

## 정리 — 대응 순서가 바뀐다

```mermaid
flowchart LR
    N0["0 · keepalive 전송<br/><b>408 이 애초에 안 난다</b>"] --> N1["1 · error_type 분기<br/>413 · 503 도 같이 산다"]
    N1 --> N2["2 · sealAudio 배수구<br/>그래도 죽으면 소리는 지킨다"]
    N2 --> N3["3 · 유실을 숫자로"]
    style N0 fill:#bfe0c8
    style N1 fill:#bfe0c8
```

| # | 무엇 | 왜 이 순서 |
|---|---|---|
| **0** | **오디오가 멈추면 keepalive** | **원인 제거.** 20초 타이머가 안 울려 경주 자체가 사라진다 |
| **1** | **`error_type` 으로 분기** | keepalive 가 못 막는 오류(413·503)를 살린다 |
| 2 | `sealAudio` 배수구 | 0·1 이 못 막는 종료에서 소리를 지킨다 |
| 3 | 유실 계측 | 다음에 같은 일이 나면 로그만 보고 안다 |

**0 번이 새로 생겼고, 그게 제일 앞이다.** 앞서 1번으로 두었던 「408 재분류」는 **0번이
들어가면 이 사고에 대해서는 발동할 일이 없어진다** — 다만 413·503 때문에 여전히 필요하다.

### 이 조사에서 배운 것

**공급자 문서를 먼저 읽었으면 절반은 안 났을 사고다.** keepalive 는 별도 페이지에 있고,
「오디오가 없는 구간」이라는 우리 상황이 그 페이지 첫 문단에 그대로 적혀 있다.

그리고 오류 분기는 **문서가 어느 필드로 분기하라고 지정까지 해 두었는데** 그 필드를 파싱조차
안 했다. 통합할 때 **「보내는 법」만 보고 「끊길 때의 규약」은 안 본 것**이다.

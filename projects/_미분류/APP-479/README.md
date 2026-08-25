# APP-479 — 사라진 25초

브라우저에서 **wifi 를 일부러 끊는 테스트**를 했다. 46초 뒤에 다시 붙였다. 그 사이 회의는
죽었고 소리 25.1초가 사라졌다. 로그에는 **「STT 공급자 오류」**로 남았다 — wifi 를 끊었는데
기록은 남 탓을 하고 있다.

> 이슈: [APP-479](https://linear.app/minswon/issue/APP-479) · 나온 곳: [APP-478](../APP-478/error.md)
> 대상: session `0RD725789VRZH` · note `0RD724Z0SVRZV` · 2026-08-24 (UTC)

---

## 한 장으로

```mermaid
flowchart TD
    W["wifi 끊김 · 05:03:46<br/>TCP FIN 은 안 간다"] --> R["타이머 셋이 경주"]

    R --> T1["Soniox 유휴 20초 · 공식 문서값<br/><b>drainAudio 없음</b>"]
    R --> T2["STOMP heartbeat · 30초<br/>drainAudio 있음"]
    R --> T3["WebSocket idle · 60초<br/>drainAudio 있음"]

    T1 -->|"이긴다"| F["failProviderLocked()<br/>05:04:08"]
    T2 -.->|"울릴 기회 없음"| X["disconnect()"]
    T3 -.-> X

    F --> D1["결함 1<br/>버퍼를 안 비운다<br/><b>25.1초 증발</b>"]
    F --> D2["결함 2<br/>408 이 치명으로 분류<br/><b>회의가 죽는다</b>"]

    D1 --> I["APP-478 의 NULL 8건<br/>재생 막대 밖의 마지막 8줄"]
    D2 --> J["46초 뒤 wifi 복구<br/>돌아왔는데 붙을 세션이 없다"]

    style T1 fill:#f4c5a8
    style F fill:#e8a0a0
    style D1 fill:#e8a0a0
    style D2 fill:#e8a0a0
    style X fill:#d0d0d0
```

**결함이 둘이고 둘째가 더 크다.** 하나는 소리를 잃게 하고, 하나는 회의를 죽인다.

---

## 어떤 경로로 읽나

목적에 따라 순서가 다르다. **네 갈래 중 하나를 고르면 된다.**

```mermaid
flowchart LR
    R(("README<br/>지금 여기"))

    R --> A1["error.md"] --> A2["why.md"]
    R --> B1["error.md "] --> B2["design.md<br/>선택지"] --> B3["postmortem.md<br/>테스트"]
    R --> C1["design.md"] --> C2["presigned.md"] --> C3["industry.md"]
    R --> D1["why.md "] --> D2["error.md  "] --> D3["industry.md "]

    A2 --- LA(["① 무슨 일인지만 알고 싶다 · 15분"])
    B3 --- LB(["② 고칠 사람 · 40분"])
    C3 --- LC(["③ 설계를 판단할 사람 · 50분"])
    D3 --- LD(["④ 블로그 · 포트폴리오 · 30분"])

    style R fill:#c9e6e0
    style LA fill:#f0efed
    style LB fill:#bfe0c8
    style LC fill:#f6e2bd
    style LD fill:#cfe3ee
```

### ① 무슨 일인지만 알고 싶다 · 15분

[error.md](error.md) → [why.md](why.md)

사고와 두 결함을 보고, 그게 회의록 서비스에서 왜 큰 문제인지까지. **잘린 8줄이 무엇이었는지**
보면 바로 이해된다.

### ② 코드를 고칠 사람 · 40분

[error.md](error.md) → [design.md 「대안 검토」](design.md) → [postmortem.md 「무엇을 썼어야」](postmortem.md)

무엇이 깨졌는지 → 어디를 어떻게 고치는지(자리·락·순서) → 어떤 테스트를 같이 넣는지.
**[scenarios.md 의 15종 표](scenarios.md)** 는 회귀 범위를 잡을 때 옆에 두면 좋다.

### ③ 설계를 판단할 사람 · 50분

[soniox.md](soniox.md) → [design.md](design.md) → [presigned.md](presigned.md) → [industry.md](industry.md)

왜 30초였고 그 전제가 어디서 깨졌는지 → 브라우저 직접 업로드가 왜 안 맞는지 → 남들은
어떻게 하는지. **서버 장애 대응**이 궁금하면 `design.md` 의 「그다음 질문」과 `presigned.md`
의 「D」를 이어서 본다.

### ④ 블로그 · 포트폴리오 · 30분

[why.md](why.md) → [error.md](error.md) → [industry.md](industry.md)

**「왜 문제인가」로 열고** 사고를 보여준 뒤 업계 비교로 닫는다. 이 순서가 읽는 사람에게
가장 자연스럽다 — 기술 세부보다 **잃은 것이 무엇이었나**가 먼저다.

---

## 문서 지도

```mermaid
mindmap
  root(("APP-479"))
    ["**무슨 일이 났나**"]
      ["error.md · 289줄 — 타이머 경주 · 결함 둘 · 별건 셋"]
      ["scenarios.md · 371줄 — 끊어짐 15종 · 재연결 3층 · 버퍼 수명"]
    ["**공급자 계약**"]
      ["soniox.md — 20초 · keepalive · error_type"]
    ["**왜 그렇게 설계했나**"]
      ["design.md — 왜 30초였나 · 대안 8개"]
      ["presigned.md · 310줄 — 네 모양 · 여덟 각도"]
      ["industry.md · 225줄 — Zoom · Riverside · 부가 작업"]
    ["**무엇이 문제인가**"]
      ["why.md · 203줄 — 회의록에서 소리의 뜻"]
      ["postmortem.md · 300줄 — 테스트 · 관측 · 재발 방지"]
```

| 파일 | 답하는 질문 |
|---|---|
| [error.md](error.md) | 정확히 무슨 일이 났나. 왜 하필 안 고쳐진 경로로 갔나 |
| [scenarios.md](scenarios.md) | 다른 끊김에서는 어떻게 되나. 재연결하면 이어지나. 버퍼는 얼마나 버티나 |
| **[soniox.md](soniox.md)** | **공급자가 준 것을 우리가 쓰고 있나.** 20초 · keepalive · `error_type` |
| [design.md](design.md) | 왜 메모리에 30초씩 뒀나. 서버가 죽으면. 대안은 |
| [presigned.md](presigned.md) | 브라우저가 S3 에 직접 올렸다면 |
| [industry.md](industry.md) | Zoom·Discord·Riverside 는 어떻게 하나. 부가 작업이 있으면 |
| [why.md](why.md) | 25초가 왜 큰 문제인가. 회의록에서 소리는 무엇인가 |
| [postmortem.md](postmortem.md) | 왜 테스트가 못 잡았나. 다음엔 어떻게 아나 |

---

## 사실 요약

| | 값 |
|---|---|
| 서버가 받은 오디오 | **3646.0s** (`audioBytes=116672000`) |
| S3 에 남은 것 | **3620.9s** (`audio_samples=57934400`) |
| **사라진 것** | **25.1s** |
| 침묵 구간 | 약 20.7초 · **로그 0줄** |
| 네트워크 복구까지 | **46초** |
| 업로드 실패 | **0건** — 올릴 기회를 안 준 것 |

**확인 사살** — pyannote 의 `speech_probability` 배열이 길이 181,045 × 0.02s = **3620.9초**다.
합본 길이와 소수점까지 같고 그 뒤는 배열 범위 밖이다.

---

## 결론 — 무엇을 어떤 순서로

```mermaid
flowchart LR
    K["0 · keepalive 전송<br/>20초 타이머가 안 울린다"] --> E["1 · error_type 분기<br/>408 · 413 · 503"]
    E --> D["2 · sealAudio 배수구<br/>죽어도 소리는 지킨다"]
    D --> M["3 · 유실을 숫자로"]
    M --> R["4 · 세션 재개<br/>30초 넘는 단절까지"]
    style K fill:#bfe0c8
    style E fill:#bfe0c8
    style D fill:#bfe0c8
```

**0번이 먼저다.** Soniox 공식 문서가 유휴 타임아웃 **20초**와 `{"type": "keepalive"}` 를
명시하는데 **우리 코드에 한 줄도 없다.** 오디오가 멈춘 구간에 keepalive 를 보내면 20초
타이머가 안 울리고, **20~30초 단절에서 회의가 완전히 산다.**

**다만 keepalive 가 회의를 무한정 지키지는 않는다.** 브라우저↔서버 타이머는 별개다.

| 단절 길이 | 지금 | 0번 후 | 0+2번 후 | 4번까지 |
|---|---|---|---|---|
| 20초 미만 | 정상 | 정상 | 정상 | 정상 |
| **20~30초** | **사망 + 유실** | **정상** | 정상 | 정상 |
| 30초 ~ 5.5분 | 사망 + 유실 | 사망 + 유실 | 사망 · **소리 보존** | **재개** |
| 5.5분 초과 | 사망 + 유실 | 사망 + 유실 | 사망 · **소리 보존** | 사망 · 소리 보존 |

**이번 사고는 46초 단절**이었으므로 세 번째 행이다 — 0번만으로는 회의가 죽고, 2번이 있어야
소리를 지키며, 회의까지 살리려면 4번이 필요하다.

---

## 이 조사에서 정정한 것

기록으로 남긴다 — **틀린 채로 두 번 말했던 것들**이다.

| 처음에 쓴 것 | 확인 결과 |
|---|---|
| "브라우저가 재연결하면 다시 보낸다" | **경로가 없다.** `reconnectDelay: 0` · `rewind()` 호출부 0건 · `requireConnectable` 은 `READY` 만. **서버 메모리가 유일한 사본이었다** |
| "같은 경로로 끝난 세션 40건" | 39건이 S3 적재를 켜기 전 세션이라 **시점이 다르다.** 이 로그의 사고만 본다 |
| "브라우저 탓이 아니라 Soniox 타임아웃" | **wifi 단절이 원인이고 408 은 결과다** |
| "파일 WAL 은 Fargate 라 무의미" | 배포는 EC2 + docker compose 다. **진짜 근거는 「프로세스가 살아 있었으니 WAL 이 못 막는다」** |
| "Soniox 유휴 타임아웃은 약 21초" | **공식 문서 20초로 확정.** 그리고 **공급자가 `keepalive` 를 제공하는데 우리가 안 쓰고 있었다** |
| "keepalive 면 타이머 경주가 사라진다" | **아니다.** 경주는 남고 **이기는 쪽이 배수구 있는 경로로 바뀐다.** 회의는 30초까지만 지킨다 |
| "captureSpanSamples 가 다음 세션 좌표를 민다" | 다음 세션 원점은 **벽시계**(`sumEndedDurationMs`)다. 좌표는 안 밀린다 — 대신 **화면의 녹음 길이**가 짧아진다 |

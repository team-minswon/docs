# PRO-31 실시간 전사

갱신: 2026-08-18 · 상태: **구현 완료 · dev 머지됨 · 운영 미배포**

> **무엇을 바꾸는가**: 회의 음성이 지나가면 사라진다 → **소리가 남고, 중지·재연결·배포를 건너서도 회의록의 시각이 안 어긋난다**

- 닿는 곳: **heymoa-web · heymoa-server**
- 다음: **[PRO-32 화자 분리](../PRO-32-화자-분리/prd.md)** — 여기서 남긴 소리를 받는다

> **아직 운영 중이 아니다.** 기존 데이터·계약을 지키느라 설계를 굽히지 않는다.
> `contracts/`·`architecture/`·`adr/`는 이 프로젝트에 맞춰 그때그때 고치지 않는다.
>
> **표기** — 〔미정〕은 안 정한 것 · **🔴는 짓기 전에 실측으로 닫아야 하는 것**
> 1절의 사실은 **2026-08-17에 코드에서 직접 확인**했다.

---

## 목차

**무엇을 왜**

- [왜 지금](#왜-지금) · [용어](#용어--이-문서를-읽기-위한-최소한)
- [1. 지금 이렇게 되어 있다](#1-지금-이렇게-되어-있다)
- [2. 이렇게 바뀐다](#2-이렇게-바뀐다)
- [3. 전체 흐름과 PRO-32와의 경계](#3-전체-흐름과-pro-32와의-경계)

**어떻게**

- [4. 형식 — 전송·저장·제출](#4-형식--전송저장제출을-따로-정한다)
- [5. 소리를 남기는 방법](#5-소리를-남기는-방법)
- [6. 시간축이 둘이다](#6-시간축이-둘이다) ★
- [7. 공백 — 표를 만들지 않는다](#7-공백--표를-만들지-않는다) ★
- [8. 잃지 않는다는 것을 증명한다](#8-잃지-않는다는-것을-증명한다) ★
- [9. 데이터 모델과 계약](#9-데이터-모델과-계약) ★ — DDL · STOMP · `GET /transcript`
- [10. Soniox 계약](#10-soniox-계약) · [11. 흐름에 따른 표시](#11-흐름에-따른-표시)
- [12. PRO-32에게 넘기는 것](#12-pro-32에게-넘기는-것) · [13. 화면](#13-화면)

**어디까지 · 언제 끝나나**

- [하는 것](#하는-것) · [안 하는 것](#안-하는-것) · [다 됐다고 판단하는 기준](#다-됐다고-판단하는-기준)

**아직 안 정해진 것**

- [문제와 대안](#문제와-대안) · [먼저 답해야 하는 제품 질문](#먼저-답해야-하는-제품-질문)
- [실측 먼저](#실측-먼저) ★ · [열린 것](#열린-것)

**착수**

- [인프라](#인프라--pro-32와-공유한다) ([실행 순서](#실행-순서--무엇이-무엇을-막나)) · [일의 덩어리 — 여기서 이슈를 자른다](#일의-덩어리--여기서-이슈를-자른다)

> **먼저 읽을 것이 셋** — [6절 시간축](#6-시간축이-둘이다) · [7절 공백](#7-공백--표를-만들지-않는다) · [8절 증명](#8-잃지-않는다는-것을-증명한다).

---

## 왜 지금

**회의에서 오간 소리가 어디에도 안 남는다.** 마이크에서 받은 음성을 곧장 전사 업체로 흘리고 돌아온 문장만 저장한다. 소리는 그 자리에서 버려진다.

| 못 하는 것 | 왜 |
|---|---|
| **누가 말했는지 안다** | 화자를 나누려면 소리가 필요한데 없다 |
| **놓친 구간을 되살린다** | 끊긴 동안의 소리가 없다 |
| **전사가 맞는지 확인한다** | 원본과 대조할 방법이 없다 |

그리고 **지금 업체의 실시간 API에는 화자 분리가 없다.**

동시에 **회의는 한 번에 이어지지 않는다.** 중지했다 켜고, 업체 연결이 끊겼다 붙고, 서버가 배포로 교체된다. 지금은 그때마다 **전사 세션이 새로 열리고 시각이 0부터 다시 시작한다.** 여러 번 끊긴 회의는 **회의록의 시각이 실제와 안 맞는다.**

> 〔미정〕 이 절에 실제 관측을 붙일 수 있나.

---

## 용어 — 이 문서를 읽기 위한 최소한

| 말 | 뜻 |
|---|---|
| **PCM** | 소리를 **압축 없이** 숫자로 적은 것 |
| **Opus** | 사람 목소리에 강한 **압축 방식** |
| **컨테이너** | 압축된 소리를 담는 **포장 상자**(WebM·Ogg). 맨 앞에 **헤더**가 붙는다 |
| **샘플** | 소리를 재는 **가장 작은 눈금.** 16kHz면 1초가 16,000개 |
| **`MediaRecorder`** | 브라우저가 소리를 **압축해** 조각으로 내주는 표준 기능. **안 쓴다** — 4절 참조 |
| **AudioWorklet** | 브라우저가 **압축 안 된 원시 소리**를 내주는 기능. 지금 쓰는 것 |
| **파싱 / 디코딩** | 파싱은 **상자와 라벨을 읽는 것**, 디코딩은 **소리를 푸는 것**. 다르다 |
| **STOMP** | WebSocket 위에서 쓰는 메시지 규약. 지금 쓰는 것 |
| **ACK** | "받았다"는 확인 응답 |

**이 프로젝트가 새로 만드는 말**

| 말 | 뜻 |
|---|---|
| **전사 세션** | **소켓이 붙어 있던 한 번.** 끊기면 끝나고, 재개하면 새로 열린다 |
| **`audio_object`** | **S3에 올라간 30초 조각.** 어디서 잘라도 유효한 PCM이다 |
| **봉인** | 회의가 끝났을 때 **"이 회의는 이렇게 구성됐다"**를 굳힌 것 |

---

## 1. 이렇게 되어 있었다 (PRO-31 이전, 2026-08-17 기준)

**이 절이 먼저 있는 이유** — 초안은 기준선을 안 보고 썼고, **이미 있는 것을 신설하자고 여섯 번 적었다.**

> **여기 그려진 것은 PRO-31 착수 시점의 모습이다.** 지금은 아니다 — 업체가 Soniox 로 바뀌었고
> 좌표가 회의 축으로 옮겨졌다. 아래 그림의 `ElevenLabs` 와 「세션 기준 좌표」가 그 흔적이다.
> **고치지 않고 둔다.** 무엇에서 무엇으로 갔는지가 이 문서의 값이다.

```mermaid
flowchart LR
    MIC["마이크"] --> AW["AudioWorklet"] --> RS["리샘플 24kHz"] --> PCM["PCM16"] --> BAT["100ms 배처"]
    BAT -->|"STOMP binary"| SRV["server"]
    SRV -->|"WebSocket"| EL["ElevenLabs"]
    EL -.->|"partial · final"| SRV
    SRV --> DB[("transcript_segments<br/>세션 기준 좌표")]
    SRV -.-> WEB["화면"]

    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class MIC,AW,RS,PCM,BAT,WEB web
    class SRV srv
    class DB db
    class EL ext
```

**소리가 저장되는 곳이 어디에도 없다.**

**브라우저** — `heymoa-web/lib/transcription/`

| | |
|---|---|
| **`MediaRecorder`를 안 쓴다** | AudioWorklet + 수동 PCM 변환 (`audio.ts`) |
| 샘플레이트·채널 | 24,000 Hz · **`channelCount: 1`이 이미 있다** |
| 배치 | 40~100 ms 강제, 기본 100 ms |
| 전송 | STOMP over WebSocket. **자동 재연결 꺼짐**(`reconnectDelay: 0`) |
| 버퍼 상한 | `MAX_BUFFERED_BYTES = 96_000` |
| 정체 판정 | `MAX_CONGESTION_MS = 10_000` |
| **ACK가 없다** | 서버가 받았는지 브라우저가 모른다 |

**계약** — `/app/transcription-sessions/{id}/connect · audio · commit · stop`, 이벤트 `connected` · `partial`(저장 안 함) · `final` · `completed` · `error`. **`final`에 `utteranceId`가 이미 있다.**

**서버** — **노트가 회의다. `meeting` 테이블은 없다.**

| 테이블 | 열 |
|---|---|
| `notes` | `id` · `project_id` · `title` · **`meeting_status`** · `meeting_started_by_user_id` |
| `transcription_sessions` | `id` · **`note_id`** · `status` · `ready_expires_at` · `started_at` · `ended_at` · `end_reason` |
| `transcript_segments` | `id` · `transcription_session_id` · `sequence` · `text` · `started_at_ms` · `ended_at_ms` |
| `note_participants` | `id` · `note_id` · `user_id` |

| 이미 있는 것 | 어디 |
|---|---|
| `MeetingStatus` = `NOT_STARTED`·`IN_PROGRESS`·`PAUSED`·`ENDED` | `note/domain/MeetingStatus.kt` |
| **시작한 사람만 종료할 수 있다** | `Note.endMeetingBy()` |
| **노트당 열린 세션 1개** (부분 유니크 인덱스) | `uk_transcription_sessions_note_open` |
| 종료 사유 5종 (공급자 이름 없음) | `STT_PROVIDER_ERROR` 등 |
| 세션 정리·복구 핸들러 | `OpenTranscriptionSessionCleanupHandler` · `RecoverTranscriptionSessionsHandler` |
| **잡 행 + 워치독 비동기 패턴** | `analysis_jobs` · `AnalysisDispatchHandler` · 워치독 **10분** |
| 회의 종료 → **분석이 곧장 dispatch** | `AnalysisController` |

> **마지막 둘이 중요하다.** 이 저장소는 **SQS 없이 잡 행과 워치독으로** 비동기 일을 처리한다. PRO-32도 그 패턴을 쓴다.

**지금 없는 것** — 소리 저장 · 회의 전체의 시간축 · 유실 관측 · ACK · 동의 게이트.

---

## 2. 이렇게 바뀐다

```mermaid
flowchart LR
    MIC["마이크"] --> MR["AudioWorklet<br/>PCM16 16 kHz"]
    MR -->|"조각 + chunk_seq"| RT["server"]
    RT -->|"ACK"| MR
    RT -->|"바이트 그대로"| SN["Soniox"]
    SN -.->|"확정 문장"| RT
    RT -->|"30초마다"| S3[("S3 소리 조각")]
    RT --> PARSE["바이트 ÷ 2 ÷ 16000<br/>샘플 수"]
    PARSE --> DB[("전사 · 공백")]
    RT -.-> WEB["화면 + 연결 상태 · 빈 구간"]

    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class MIC,MR,WEB web
    class RT,PARSE srv
    class S3,DB db
    class SN ext
```

| | 지금 | 바뀐 뒤 | 크기 |
|---|---|---|---|
| 브라우저 캡처 | AudioWorklet + 리샘플 + PCM + 배처 | **그대로** | — |
| 전송 포맷 | PCM16 **24 kHz** (약 394 kbps) | PCM16 **16 kHz** (약 266 kbps) | 상수 변경 |
| 조각에 붙는 것 | 바이트만 | **`chunk_seq` + `capture_samples`** | 계약 변경 |
| 전사 저장 단위 | 오는 대로 | **발화 하나** (경계에서 한 번) | 의미 변경 |
| **ACK** | 없다 | **내구 쓰기 뒤 확인 응답** | **신설** |
| 재전송 버퍼 | 없다 | **ACK 안 온 조각을 들고 있는다** | **신설** |
| 업체 | ElevenLabs | **Soniox** (`pcm_s16le` 명시) | 어댑터 교체 |
| 소리 저장 | 없음 | **S3 30초 조각** | 신설 |
| `transcription_sessions` | 그대로 | **열 추가** (오프셋·앵커·하트비트·샘플레이트) | 확장 |
| `transcript_segments` 좌표 | 세션 기준 | **노트 기준** | 의미 변경 |
| 재연결 | 서버만 | 서버만 | — |

### 재연결이 왜 단순한가

Soniox의 `audio_format: "auto"`는 **컨테이너 포맷만** 헤더를 보고 판별한다. 우리는
`pcm_s16le` + `sample_rate` + `num_channels`를 **명시**하므로 판별할 헤더가 없다.

> **어느 바이트에서 시작해도 유효한 스트림이다.** 업체가 끊기면 새 연결을 열고 계속 밀어 넣는다.

브라우저 쪽에서는 아무 일도 안 일어난다. 인코더가 없으니 재시작할 것도 없다.

---

## 3. 전체 흐름과 PRO-32와의 경계

```mermaid
flowchart TB
    WEB["heymoa-web"]

    subgraph P31["PRO-31 — 이번 범위"]
        RT["server<br/>중계 · 적재 · ACK"]
        SN["Soniox"]
        S3[("S3 소리 조각")]
        PG[("세션 · 오브젝트<br/>전사 · 공백")]
        WD["워치독"]
        SEAL["봉인<br/>완전 또는 truncated"]
    end

    subgraph P32["PRO-32 — 다음"]
        ASM["server가 조립"]
        PY["pyannote"]
        MAP["화자 붙이기"]
    end

    WEB -->|"PCM + chunk_seq"| RT
    RT -->|"ACK"| WEB
    RT -->|"그대로"| SN
    SN -.-> RT
    RT -->|"30초"| S3
    RT --> PG
    WD --> PG
    PG --> SEAL
    SEAL ==>|"잡 행"| ASM
    ASM --> PY --> MAP

    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    classDef next fill:#faf6ec,stroke:#b58b00,color:#1c1917
    class WEB web
    class RT,WD,SEAL srv
    class S3,PG db
    class SN ext
    class ASM,PY,MAP next
```

**PRO-31은 큐에 아무것도 넣지 않는다.** 노트를 봉인하고 **화자 분리 준비됨**으로 전이시킬 뿐이고, PRO-32가 잡 행으로 가져간다.

---

## 4. 형식 — 전송·저장·제출을 따로 정한다

**지금 브라우저는 이미 PCM을 보낸다. 그걸 유지한다.**

셋을 하나로 묶어 생각한 것이 초안의 오류였다. 구간마다 소비자가 다르고, 민감한 지점도 다르다.

| 구간 | 포맷 | 소비자 | 무엇에 민감한가 |
|---|---|---|---|
| 브라우저 → 서버 | **PCM16 16 kHz mono** | — | 대역폭 |
| 서버 → S3 | **PCM 그대로** | [PRO-32](../PRO-32-화자-분리/prd.md) 조립 | 조립 단순성 · 원본 보존 |
| 서버 → Soniox | **PCM 그대로** (`pcm_s16le`) | 음성 인식 | 없다 — 원본이다 |
| 서버 → pyannote | **FLAC (무손실)** | 화자 임베딩 | 크기 상한 · 품질 |

```
getUserMedia({ audio: { channelCount: 1, echoCancellation, noiseSuppression, autoGainControl } })
AudioContext + AudioWorklet  →  PCM16 16 kHz  →  100 ms 배치
```

지금 코드와 다른 것은 **샘플레이트 하나**다. 24 kHz에서 16 kHz로 내리면 상행이
**394 → 266 kbps로 오히려 준다.**

> **이 절은 한 번 뒤집혔다.** 직전 판(`51604de`)은 「PCM에서 Opus로」였고, 브라우저가
> WebM/Opus를 만드는 전제로 `media_epochs`·인코더 재시작·`epoch_end`·컨테이너 파싱이 전부
> 딸려 있었다. **되돌린 이유가 아래다** — 같은 안을 다시 들고 오지 않게 남긴다.

### 왜 Opus로 안 가나

초안은 브라우저가 WebM/Opus를 만들게 했다. 대역폭이 8배 작아서인데, **대가가 대역폭 하나로
끝나지 않았다.**

근본 차이는 하나다.

> **PCM은 값의 나열이고, Opus는 파일이다.**

PCM은 상태가 없다 — 바이트 둘이 샘플 하나고 어디서 잘라도 유효하다. WebM/Opus는 맨 앞 헤더가
뒤 전부의 해석을 정한다. 아래가 전부 이 한 줄에서 나온다.

| | PCM 16 kHz | Opus 32 kbps |
|---|---|---|
| 상행 (100 ms 배치) | 266 kbps | **34 kbps** |
| 시간당 | 119 MB | **15 MB** |
| 프레임 입도 | **100 ms** (원하는 대로) | 250~500 ms — `timeslice`가 못 내려간다 |
| **조각 하나 유실** | **그 자리만 빈다** | **뒤가 전부 못 쓴다** |
| 바이트 → 시각 | `오프셋 ÷ 2 ÷ 16000` | 컨테이너 파싱 · CodecDelay·DiscardPadding 보정 |
| 이어붙이기 | **바이트 concat** | `-c copy` + 경계 실측 |
| 브라우저 차이 | **없다** | 컨테이너·CodecDelay가 다르다 · Safari 18.4+ |
| 클라이언트 | **지금 그대로** | `MediaRecorder` 전환 · epoch · 재시작 대응 |
| 신설 테이블 | 2 | 3 (`media_epochs`) |
| 프로토콜 | `chunk_seq` · ACK | + `encoder_restart` · `epoch_end` |
| **화자 분리 입력** | **원본** | 손실 압축된 것 — **영구히** |

마지막 줄이 결정적이다. 초안은 「업체로 보낸 **같은 바이트**를 쌓는다」였는데, 그러면
**32 kbps로 뭉개진 소리가 그대로 화자 분리 입력**이 된다. 음성 인식은 코덱 아티팩트에 강하지만
화자 구분은 음색을 보고, 회의실 오디오는 원거리·잔향이라 압축이 가장 아픈 조건이다.
**틀렸다는 걸 나중에 알아도 원본이 없어 되돌릴 수 없다.**

### Opus가 실제로 주는 것

한쪽만 적으면 다음 사람이 같은 안을 다시 들고 온다. **Opus의 장점을 그대로 적어 둔다.**

| Opus가 이기는 것 | 크기 |
|---|---|
| **상행 대역폭 8배** | 266 → 34 kbps |
| **모바일 데이터 8배** | 시간당 119 → 15 MB. **셀룰러 사용자에게 눈에 보이는 숫자다** |
| **S3 저장 8배** | 월 100시간이면 11.5 GB → 1.4 GB |
| **재전송 버퍼가 오래 버틴다** | 같은 상한에서 8배 긴 단절을 흡수한다 |
| **혼잡한 망에서 덜 밀린다** | `UPLOAD` 공백이 덜 생긴다 — **이 프로젝트의 주제와 정면으로 관련 있다** |
| 서버가 인코딩할 필요 없다 | 브라우저가 이미 했다 |

마지막에서 둘째 줄이 무겁다. 「잃지 않는다」가 이 PRD의 주제인데, **8배 무거운 형식은 나쁜
망에서 더 자주 잃는다.** 그게 이 결정의 진짜 대가다.

**그럼에도 PCM으로 가는 이유는 셋이다.**

| | |
|---|---|
| **① 화자 분리 입력이 영구히 손실 압축된다** | 되돌릴 수 없다. 나머지는 전부 되돌릴 수 있다 |
| **② 절대값이 작다** | 266 kbps는 Zoom 영상 통화의 1/3이다. 8배는 비율일 뿐이다 |
| **③ 복잡도가 한쪽으로 몰린다** | 테이블 하나·프로토콜 둘·실측 티켓 둘·브라우저별 차이가 Opus 쪽에만 붙는다 |

**②가 틀리면 결정이 뒤집힌다.** 그래서 **②에서 대역폭을 그것만 따로 잰다.**

### 그런데 대역폭은 진짜 비용이다

Opus가 얻는 것 하나는 실재한다. 특히 **모바일 데이터** — 셀룰러로 1시간이면 119 MB다.

다만 절대값으로 보면 다르게 읽힌다.

```
Opus 32k          34 kbps
Zoom 음성 통화    60~80 kbps
PCM 16 kHz       266 kbps   ← 여기
Zoom 영상 통화   600~1500 kbps
```

**영상 통화를 하는 회의실이면 여유롭다.** 그래도 이건 재 봐야 하고, 그것이 실측이다.

### 캡처 설정값 — 계약과 튜닝을 가른다

값이 코드에 흩어져 있으면 하나를 바꿀 때 나머지가 어긋난 채 남는다. **실제로 지금 워크릿
40 ms와 배치 100 ms가 안 나눠떨어져 프레임 간격이 100/120으로 흔들린다.**

**계약은 못 바꾸고 튜닝값은 언제든 바꾼다.**

| 계약 — 서버와 합의한 값 | 지금 | 어디 |
|---|---|---|
| **샘플레이트** | `16000` | Soniox `sample_rate` · `transcription_sessions.sample_rate` |
| **채널** | `1` (mono) | Soniox `num_channels` · `transcription_sessions.channel_count` |
| **인코딩** | `pcm_s16le` — signed 16-bit little-endian | Soniox `audio_format` |
| **프레임 최소** | 2 byte | 샘플 하나. 홀수 byte는 잘린 샘플이라 오류다 |
| **프레임 최대** | 32,000 byte (1초분) | `asyncapi.yml`. **지금 코드가 1 MiB라 계약과 갈라져 있다** |
| **`chunk_seq`** | 세션 안에서 0부터 1씩 | 연속성이 **유실 판정의 유일한 근거** |

| 튜닝 — 브라우저 안에서만 뜻이 있다 | 지금 | 왜 이 값인가 |
|---|---|---|
| **워크릿 프레임** | 20 ms | 배치의 **약수**여야 한다. 지금 40 ms가 그 문제다 |
| **배치** | 100 ms | **수확 체감 지점.** 아래 표 |
| **재전송 버퍼 상한** | 10 MB (약 5분) | 예전 96 KB는 PCM에서 **2.9초**다 — 잠깐만 밀려도 유실 판정이 났다. 실측이 값을 준다 |
| **정체 판정** | 10초 연속 | 회복 불가로 보는 시간 |

오디오 자체는 배치와 무관하게 초당 32,000 byte다. **배치가 바꾸는 것은 STOMP 프레임 개수뿐이다.**

| 배치 | 프레임 | 초당 | 오버헤드 | 총 상행 | 비율 |
|---|---|---|---|---|---|
| 8 ms | 256 B | 125 | 127 kbps | 383 kbps | **40%** |
| 20 ms | 640 B | 50 | 51 kbps | 307 kbps | 17% |
| 40 ms | 1,280 B | 25 | 25 kbps | 281 kbps | 9% |
| **100 ms** | 3,200 B | 10 | 10 kbps | **266 kbps** | **4%** |
| 200 ms | 6,400 B | 5 | 5 kbps | 261 kbps | 2% |

STOMP 헤더 약 105 byte + TLS 레코드 약 22 byte 기준이다. **100 ms에서 이미 수확이 끝난다** —
200 ms로 늘려도 5 kbps 더 아끼는데 지연이 두 배가 되고 **조각 하나를 잃으면 200 ms가 빈다**
(단어 여러 개다).

> **8 ms 무배칭을 안 하는 이유가 이 표 첫 줄이다.** 헤더가 페이로드의 40%가 되고, 우리에게
> 그 지연이 필요 없다.

**샘플레이트는 브라우저가 정하게 두고 실제 값을 읽어 보낸다.** `new AudioContext({ sampleRate:
16000 })`으로 열면 브라우저 리샘플러가 처리한다 — 지금의 `linearResample`은 안티에일리어싱이
없어 나이퀴스트 위 성분이 접혀 들어온다. 다만 **모든 기기가 임의 레이트를 지원하지는 않아**
실패하면 기본 레이트로 열리므로, `audioContext.sampleRate`를 읽어 서버에 알린다. 계약의
`sample_rate`가 세션 열에 저장되는 이유가 이것이다.

마이크 처리(`echoCancellation` · `noiseSuppression` · `autoGainControl`)는 **켠 채로 둔다.**
회의실 원거리 오디오라 끄면 전사가 확실히 나빠진다. **화자 임베딩에 어떤 영향인지는 모른다** —
화자 정확도 실측에서 함께 보면 좋다.

### 대안

| 대안 | 왜 안 하나 |
|---|---|
| **브라우저 Opus** | 위. 되돌릴 수 없는 쪽에 손실을 넣는다 |
| **서버가 Opus로 인코딩해 저장** | 저장만 줄고 **화자 분리 입력은 여전히 손실**이다. 아끼는 것이 월 몇 달러다 |
| **`pcm_mulaw` 128 kbps** | 바이트 오프셋 = 샘플이 유지되면서 대역폭이 절반. **8비트가 화자 임베딩에 어떤지 모른다** — ②의 대역폭 실측이 나쁘게 나오면 Opus보다 먼저 잰다 |
| **8 kHz** | 전화 품질. 전사도 화자 분리도 눈에 띄게 나빠진다 |
| **WebCodecs** | Opus를 쓸 때만 필요한 이야기다. 안 쓴다 |

### 업계는 아키텍처로 갈린다

| 어떤 구조 | 포맷 |
|---|---|
| 봇 인프라 (Recall.ai 계열) | **PCM 약 200 ms** — 프레임에 화자 id를 태그해 준다 |
| 브라우저 탭 캡처 확장 | WebM/Opus 250~500 ms |
| 데스크톱 앱 (CoreAudio·WASAPI) | PCM 내부 → 저장 시 압축 |

**소리를 되꺼내야 하는 쪽이 전부 PCM이다.** 컨테이너의 복잡도는 소리를 다시 조립할 때만
청구되고, 흘려보내고 버리는 제품은 그 값을 안 낸다. PRO-32가 있는 한 우리는 위쪽이다.

## 5. 소리를 남기는 방법

```mermaid
flowchart LR
    IN["조각<br/>chunk_seq"] --> BUF["서버 버퍼"]
    BUF -->|"30초 타이머"| PUT["조건부 PutObject"]
    PUT --> OBJ[("notes/noteId/sessions/sessionId/objectSeq")]
    OBJ --> ACK["ACK: chunk_seq까지 내구 저장됨"]
    ACK -.-> IN
    BUF -.->|"동시에"| SN["Soniox"]

    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class IN,BUF,PUT,ACK srv
    class OBJ db
    class SN ext
```

| | 규칙 |
|---|---|
| **flush 기준** | **크기가 아니라 타이머.** 바이트 임계면 조용한 회의가 영영 안 밀린다 |
| **재생 단위** | **어디서 잘라도 유효하다.** 오브젝트 하나가 그대로 들을 수 있는 소리다 |
| **키** | `objectSeq`를 **고정 폭 zero-padding.** S3 나열은 문자열 순서다 |
| **불변** | **조건부 PUT**(`If-None-Match: *`). 409/412면 **기존 오브젝트의 checksum을 대조**하고 같으면 성공으로 친다 |
| **ACK** | **S3 쓰기가 끝난 뒤** "chunk_seq N까지 안전"을 브라우저에 알린다 |
| **브라우저 버퍼** | ACK 안 온 조각을 들고 있다가 **재연결하면 다시 보낸다** 〔상한 미정〕 |

### 왜 멀티파트가 아닌가

멀티파트는 마지막을 뺀 파트가 5 MiB 이상이어야 한다. PCM 16 kHz면 5 MiB를 채우는 데
**약 2분 44초**가 걸리고, 그동안 죽으면 그만큼이 통째로 사라진다.

30초 조각은 **잃는 최대치가 30초**다. 기각 근거는 **crash recovery**이지 꼬리가 아니다 —
마지막 파트에는 5 MiB 최소 제한이 없다.

---

## 6. 시간축이 둘이다

**하나로는 표현이 안 된다.** 소리가 **있는** 시간과 **흘러간** 시간이 다르기 때문이다.

| 축 | 무엇 | 정확도 |
|---|---|---|
| **오디오 축** | 우리가 실제로 가진 소리. **16kHz 정수 샘플** | **정확하다** — 바이트를 2로 나누면 된다 |
| **회의 축** | 회의록에 보이는 시간 | **구간에 따라 다르다** — 아래 |

```
회의 축   ├──세션1──┤ capture공백 ├─세션1 계속─┤  [중지]  ├──세션2──┤
          정확       정확           정확        제외       정확
오디오 축 ├──샘플───┤             ├───샘플────┤          ├──샘플──┤
                    소리 없음                  소리 없음
```

| 구간 | 오디오 축 | 회의 축 | 왜 |
|---|---|---|---|
| **소리가 있는 구간** | 샘플 수 | 샘플 수 ÷ 16,000 | 둘 다 정확 |
| **`capture` 공백** | **0** | **`capture_samples` 차이** | 소리가 없어 셀 게 없다. **조각이 자기 자리를 말한다**(7절) |
| **`upload` 공백** | **0** | **양옆 조각의 `capture_samples`** | 못 받은 구간을 앞뒤가 집어 준다 |
| **`pause` 공백** | 0 | **제외** | 자리 비운 시간은 회의록에 안 남는다 |

> **초안은 이 자리를 시계로 쟀고 그래서 오차가 붙었다.** `capture_samples`를 실으면서 세
> 종류가 전부 샘플 단위로 정확해졌다. **회의 축에 남는 불확실성은 원점 하나뿐이다** —
> 회의가 실제로 시작한 시각과 첫 샘플을 잡은 시각의 차이(`anchor_uncertainty_ms`).

### 오디오 축의 정본 — 16kHz 샘플 수

**나눗셈이다.**

```
샘플 수 = 바이트 ÷ 2          (PCM16 mono)
시각    = 샘플 수 ÷ 16,000
```

파싱도 실측도 없다. **바이트 오프셋이 곧 샘플 오프셋**이고, 그래서 회의 축으로 되짚는 것이
결정적이다 — 같은 입력이면 항상 같은 답이 나온다.

> 초안은 여기서 Opus 패킷의 TOC를 읽고 CodecDelay(pre-skip)와 DiscardPadding을 걷어내야 했다.
> **그것이 「파싱으로 샘플 수를 못 얻으면」이라는 최대 위험의 출처였고, 형식을 유지하면서 통째로 사라졌다.**

### 층 구조

```mermaid
flowchart TB
    N["note<br/>meeting_status"]
    S["transcription_session<br/>연속 PCM 스트림 · 샘플레이트"]
    O["audio_object<br/>30초 조각 · capture_start_samples"]
    ST["Soniox 스트림<br/>업체 연결 · 표가 아니다"]

    N -->|"중지 · 배포 교체 · 크래시"| S
    S -->|"30초 타이머 · 캡처 점프"| O
    S -->|"업체 재연결 (300분 상한 포함)"| ST

    classDef exist fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef new fill:#fff6e0,stroke:#b58b00,color:#1c1917
    classDef mem fill:#f0efed,stroke:#777169,color:#1c1917
    class N,S exist
    class O new
    class ST mem
```

**Soniox 스트림만 표가 아니다.** 끊긴 구간을 기록 안 하기로 해서 남길 것이 없다(7절) —
초안이 이 층에 두려던 `stt_stream` 표가 여기서 사라졌다.

**세션 안에서만 좌표가 선형이다.** 세션 사이에는 중지가 끼므로, 경계를 넘는 구간은
**먼저 경계에서 쪼갠 뒤** 각각 변환한다.

```
회의 축 ms = session.note_offset_ms + 샘플수 × 1000 / 16000
```

### 실제 시각

```
실제 시각 ≈ session.started_at + (회의 축 위치 − session.note_offset_ms)
```

**정확도를 약속하지 않는다.** 서버가 세션 행을 만든 시각과 브라우저가 첫 샘플을 잡은 시각은 다르다. `anchor_uncertainty_ms`를 저장하고 표시할 때 숨기지 않는다.

---

## 7. 공백 — 표를 만들지 않는다

**공백은 세 종류이고 셋 다 유도값이다.** 공백을 위한 표가 없다.

| 종류 | 무슨 일 | 어디서 나오나 |
|---|---|---|
| **`pause`** | 사람이 중지했다 | **세션 사이의 빈 구간.** 세션마다 `note_offset_ms`·`audio_samples`가 있으니 몇 번이든 정확하다 |
| **`upload`** | 서버에 못 닿았다 | `audio_objects`의 **`chunk_seq` 구멍** |
| **`capture`** | 브라우저가 소리를 못 만들었다 | **조각의 `capture_samples` 점프.** 아래 |

셋의 공통점이 이 절의 전부다 — **그 구간에 샘플이 없다.** 없다는 것 자체가 흔적이라
어디에도 적어 둘 필요가 없다.

> **유도되는 것을 저장하면 두 곳이 갈라진다.** `audio_objects`에서 `audio_samples`를 뺀 것과
> 같은 이유다.

### `capture`를 어떻게 유도하나 — 조각이 자기 자리를 말한다

`chunk_seq`만으로는 못 잡는다. 탭이 백그라운드로 가서 20초를 못 잡아도 번호는 12, 13으로
멀쩡히 이어진다. **번호는 몇 번째 조각인지만 말하지 언제인지를 말하지 않는다.**

그래서 조각마다 **캡처 시계**를 함께 싣는다.

```
capture_samples: 320000   ← 이 조각의 첫 샘플이 세션에서 몇 번째인가
```

AudioWorklet이 `currentFrame`으로 이 값을 정확히 준다. 앞 조각의 `capture_samples + 샘플 수`와
다음 조각의 `capture_samples`가 벌어져 있으면 그 사이가 `capture` 공백이고, **길이가 정확하다.**

이것이 RTP가 시퀀스 번호와 타임스탬프를 굳이 둘 다 싣는 이유와 같다 — **몇 번째인가와
언제인가는 다른 질문이다.** 컨테이너를 안 쓰기로 하면서 잃은 타임스탬프를 헤더 하나로 되돌린다.

> **재전송과 헷갈리지 않는다.** 버퍼가 20초 뒤 몰아 보내도 그 조각들은 자기 `capture_samples`를
> 갖고 있어 제자리에 꽂힌다. 도착 시각이 아니라 **캡처 시각**이 좌표를 정한다.

### 업체가 죽은 구간은 기록하지 않는다

Soniox가 죽어도 **소리는 정상으로 쌓인다.** 그래서 이 구간에는 「샘플이 없다」는 흔적이 없고,
글이 빈 것은 **아무도 말을 안 한 것과 바이트로 구분되지 않는다.**

기록하려면 표가 필요한데, **만들지 않기로 했다.**

| 왜 | |
|---|---|
| **소리가 S3에 남는다** | 못 받아쓴 구간도 **나중에 다시 전사할 수 있다.** 영구 손실이 아니다 |
| **양이 작다** | 재연결 한 번당 1.4~16.1초다 (APP-265 관측). 재연결 자체가 드물다 |
| **살아 있는 동안은 보인다** | 끊긴 동안 `capture_state: DEGRADED`가 개인 큐로 나가 화면이 그 자리에 행을 세운다. **기록을 안 할 뿐 실시간으로는 알린다** |

**감수하는 것** — 업체가 죽어 있던 구간은 회의가 끝난 뒤 **침묵과 구분되지 않는다.**
사람은 그 시간에 아무도 말을 안 한 것으로 읽는다.

> **되돌릴 신호.** `capture_state`가 `DEGRADED`로 머문 시간이 관측에서 유의미하게 잡히면
> 그때 구간을 남긴다. 자리는 `notes`의 jsonb 컬럼 하나면 되고, 표를 만들 일은 아니다.

### 자리 비운 시간과 잃어버린 시간은 정반대로 다룬다

```mermaid
flowchart TB
    G["공백 — 셋 다 유도"]
    G --> P["pause<br/>사용자가 중지"]
    G --> U["upload<br/>서버가 못 받음"]
    G --> C["capture<br/>브라우저가 못 잡음"]

    P --> P2["회의 축에서 제외<br/>자리 비운 시간은 회의록에 안 남는다"]
    C --> C2["회의 축에는 남는다<br/>회의는 그동안 돌아가고 있었다"]
    U --> C2

    classDef none fill:#f0efed,stroke:#777169,color:#1c1917
    classDef has fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    class P2 none
    class C2 has
```

**`pause`만 축에서 빠진다.** 나머지 둘은 회의가 진행 중이었는데 우리가 못 받은 것이라
그 길이가 회의록에 남아야 한다. 셋 다 소리는 없다.

**셋은 독립이다.** 캡처·업로드·전사가 각각 따로 살아 있거나 죽는다.

```mermaid
stateDiagram-v2
    direction LR
    state "캡처" as C {
        [*] --> 잡는중
        잡는중 --> 멈춤: 백그라운드 · 권한 회수
        멈춤 --> 잡는중
    }
    state "업로드" as U {
        [*] --> 보내는중
        보내는중 --> 끊김: 소켓
        끊김 --> 보내는중: 재연결 + 미ACK 재전송
    }
    state "전사" as T {
        [*] --> 도는중
        도는중 --> 끊김2: 업체
        끊김2 --> 도는중
    }
```

**복합 장애는 겹친 공백으로 나온다.** 캡처가 끊긴 동안 업로드도 끊긴다. 둘을 억지로
하나로 뭉치지 않고 겹친 채로 주며, 화면이 합쳐 한 행으로 그린다.

### 화면과 PRO-32는 셋을 유도값인 줄 모른다

**저장이 없다고 계약이 비지는 않는다.** `GET /transcript`의 `gaps[]`는 조회 시점에 서버가
세션·오브젝트·`capture_samples`에서 만들어 준다. 화면도 PRO-32도 「어디서 나온 값인가」를
몰라도 된다.

주는 것 — `{ 종류, 회의 시작, 회의 끝, 사유 }`. **오차 자리가 없다** — 6절에서 사라졌다.

**이 계약이 [PRO-32](../PRO-32-화자-분리/prd.md)와 공유하는 정본이다.**

---

## 8. 잃지 않는다는 것을 증명한다

**"미커밋 조각 0개"로는 부족하다.** 브라우저가 마지막 조각을 보내기 전에 죽으면 **행조차 안 생기고**, 서버가 S3에 밀기 전에 죽어도 **못 받은 뒷부분이 있었는지 모른다.** 그런데도 봉인하고 준비 완료로 넘어갈 수 있다.

### 세 가지를 더한다

**① ACK** — 서버가 S3 쓰기를 끝낸 뒤 "`chunk_seq` N까지 안전"을 알린다. 브라우저는 그때까지 조각을 들고 있다.

**② 종료 시 마지막 `chunk_seq`** — 정상 종료 때 브라우저가 `stop`과 함께 **마지막 `chunk_seq`**를 보낸다. 서버가 받은 것과 대조한다. **총 샘플 수는 안 보낸다** — 서버가 바이트를 세면 되고, 브라우저에게 물으면 추측이 계약으로 굳는다.

**③ 봉인 상태를 둘로 가른다**

| 상태 | 언제 | PRO-32가 |
|---|---|---|
| `complete` | **마지막 `chunk_seq`를 받았고** 모든 `chunk_seq`가 연속이며 오브젝트가 전부 `committed` | 그대로 진행 |
| `truncated` | 그러지 못한 채 워치독이 닫았다 | **진행하되 잘렸음을 표시** 〔정책 미정〕 |

```mermaid
flowchart LR
    A["기록 중"] -->|"stop + 연속 + committed"| B["complete"]
    A -->|"워치독이 닫음"| C["truncated"]
    B --> D["화자 분리 준비됨"]
    C --> D

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef bad fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    class B ok
    class C bad
```

> **잘린 것을 완전한 것처럼 넘기지 않는 것**이 이 절의 전부다. 잘려도 진행은 하되 **사용자와 PRO-32가 그 사실을 안다.**

### 세대 펜싱을 두지 않는다 (2026-08-18 철회)

초안은 세션에 **세대 번호**를 두고 쓰기마다 검사하려 했다. **안 만든다 — 펜싱할 대상이 없다.**

**한 세션을 쓰는 사람은 처음부터 끝까지 하나다.** 세션은 그 브라우저의 WebSocket에 묶여 있고, 서버가 죽으면 소켓이 끊기고, 브라우저에는 세션 내 재연결이 없어 **새 세션을 연다.** 옛 서버가 살아서 늦게 쓰더라도 그것은 **자기 세션**이고, 새 세션은 다른 행·다른 S3 접두어다.

인계가 생기는 곳은 **워치독이 세션을 대신 닫을 때**(§10)뿐인데, 거기서 쓰는 것은 종료 상태 하나라 **상태가 곧 토큰**이다.

```sql
UPDATE transcription_sessions
   SET status = 'INTERRUPTED', ended_at = ?
 WHERE id = ? AND status = 'ACTIVE'   -- 0행이면 남이 이미 닫았다
```

**읽고 비교하고 쓰면 그 사이가 비어 TOCTOU다.** 단일 조건부 UPDATE 하나여야 한다 — 그 원칙은 그대로다.

---

## 9. 데이터 모델과 계약

**신설 1 · 확장 3.** 초안의 9개에서 계속 줄었다 — **형식을 유지하니 `media_epochs`가 통째로
없어졌고**, 공백은 셋 다 세션·오브젝트에서 유도된다는 것을 뒤늦게 알아 `media_gaps`가
**통째로 사라졌다.** 신설은 `audio_objects` 하나뿐이다.

```mermaid
erDiagram
    NOTE ||--o{ TRANSCRIPTION_SESSION : "1..N"
    TRANSCRIPTION_SESSION ||--o{ AUDIO_OBJECT : "1..K"
    NOTE ||--o{ TRANSCRIPT_SEGMENT : "1..G"

    NOTE {
        string id PK
        string meeting_status "기존"
        string recording_seal "추가 · complete truncated"
    }
    TRANSCRIPTION_SESSION {
        string id PK
        string note_id FK "기존"
        string status "기존"
        int sample_rate "추가 · 16000"
        int channel_count "추가 · 1"
        bigint note_offset_ms "추가 · 회의 축 원점"
        bigint audio_samples "추가 · 바이트 나누기 2"
        int final_chunk_seq "추가 · 정상 종료 때"
        timestamptz anchor_at "추가"
        bigint anchor_uncertainty_ms "추가"
        timestamptz last_chunk_at "추가 · 워치독"
    }
    AUDIO_OBJECT {
        string id PK
        int object_seq "zero-padded"
        string s3_key "세션당 하나뿐"
        bigint bytes
        string checksum
        int first_chunk_seq
        int last_chunk_seq
        string state "pending uploaded committed"
    }
    TRANSCRIPT_SEGMENT {
        string id PK
        string note_id FK "변경"
        bigint sequence "노트 내 순번"
        string utterance_id "신설 · partial 을 이어 붙일 키"
        string speaker_label "PRO-32 또는 Soniox"
        bigint started_at_ms "회의 축 · 첫 토큰"
        bigint ended_at_ms "회의 축 · 마지막 토큰"
        text text
        jsonb tokens "원본 토큰 · 단어별 시각과 confidence"
    }
```

### DDL

위 ERD를 실제로 옮기면 이렇게 된다. **여기가 정본이다** — 컬럼 하나가 왜 있는지는 위 표에,
무엇인지는 여기 있다.

```sql
-- 확장 ─────────────────────────────────────────────
ALTER TABLE notes
  ADD COLUMN recording_seal VARCHAR(16);   -- NULL(판정 전) | COMPLETE | TRUNCATED
ALTER TABLE notes ADD CONSTRAINT ck_notes_recording_seal
  CHECK (recording_seal IS NULL OR recording_seal IN ('COMPLETE','TRUNCATED'));
-- recording_manifest 를 두지 않는다 — 아래 「봉인은 판정이지 스냅샷이 아니다」

ALTER TABLE transcription_sessions
  ADD COLUMN sample_rate           INT,           -- 16000
  ADD COLUMN channel_count         INT,           -- 1
  ADD COLUMN note_offset_ms        BIGINT,        -- 회의 축에서 이 세션이 시작한 자리
  ADD COLUMN audio_samples         BIGINT,        -- ★ 좌표 정본. 받은 바이트 ÷ 2
  ADD COLUMN final_chunk_seq       INT,           -- 정상 종료 때 클라이언트가 준 값
  ADD COLUMN anchor_at             TIMESTAMPTZ,   -- 회의 축 원점의 실제 시각
  ADD COLUMN anchor_uncertainty_ms BIGINT,
  ADD COLUMN last_chunk_at         TIMESTAMPTZ;   -- 워치독이 읽는다

ALTER TABLE transcript_segments
  ADD COLUMN note_id      VARCHAR(13),   -- 소속이 세션 → 노트로 옮겨진다
  ADD COLUMN utterance_id VARCHAR(13),   -- 신설. 지금은 WebSocket 이벤트에만 있다
  ADD COLUMN tokens       JSONB;         -- 원본 토큰. 10절
-- started_at_ms · ended_at_ms 의 의미가 세션 기준 → 회의 기준으로 바뀐다.
-- sequence 의 범위도 세션 내 → 노트 내로 바뀐다.
-- uncertainty_ms 를 두지 않는다 — capture_samples 로 좌표가 정확해졌다(6절).

-- 신설 ─────────────────────────────────────────────
CREATE TABLE audio_objects (
  id                       VARCHAR(13) PRIMARY KEY,
  transcription_session_id VARCHAR(13) NOT NULL REFERENCES transcription_sessions(id),
  object_seq               INT    NOT NULL,
  s3_key                   TEXT   NOT NULL UNIQUE,
  bytes                    BIGINT NOT NULL,
  checksum                 TEXT   NOT NULL,
  first_chunk_seq          INT    NOT NULL,
  last_chunk_seq           INT    NOT NULL,
  capture_start_samples    BIGINT NOT NULL,          -- ★ 이 조각 뭉치가 캡처 축에서 시작한 자리
  state                    VARCHAR(16) NOT NULL,     -- PENDING | UPLOADED | COMMITTED
  UNIQUE (transcription_session_id, object_seq)
);
```

**공백을 위한 표가 없다.** 위 두 표만으로 셋이 다 나온다.

### 오브젝트는 끊긴 자리에서 잘린다

`capture_samples`가 뛰면 **거기서 오브젝트를 닫고 새로 연다.** 30초 타이머에 더해지는
두 번째 flush 조건이다.

이유가 좌표만이 아니다 — **오브젝트 하나는 그대로 들을 수 있는 소리여야 한다.** 20초
구멍을 사이에 두고 앞뒤를 한 오브젝트에 이어 붙이면 그 오브젝트 자체가 거짓말이 되고,
PRO-32가 이어 붙일 때 구멍이 안 보인다.

그러면 오브젝트마다 캡처 축이 연속이므로 공백이 **오브젝트 사이의 빈칸**으로 떨어진다.

```
공백 길이 = 다음.capture_start_samples − (이전.capture_start_samples + 이전.bytes ÷ 2)

  chunk_seq 가 이어져 있다  →  capture   (브라우저가 못 잡았다)
  chunk_seq 에 구멍이 있다  →  upload    (우리가 못 받았다)
```

### 세션의 길이가 둘이다

| 값 | 무엇 | 쓰는 곳 |
|---|---|---|
| `audio_samples` | **소리가 있는** 샘플 수 = 받은 바이트 ÷ 2 | S3·조립·과금 |
| `capture_span_samples` | 캡처 시작부터 끝까지 = 위 + 그 안의 공백 | **회의 축 길이** |

`capture_span_samples ≥ audio_samples`이고 **차이가 곧 그 세션이 잃은 소리**다. 다음 세션의
`note_offset_ms`는 앞선 세션들의 `capture_span_samples` 합에서 나온다 — `audio_samples`로
더하면 잃은 만큼 뒤가 당겨진다.

```sql
ALTER TABLE transcription_sessions
  ADD COLUMN capture_span_samples BIGINT;   -- 세션을 닫을 때 확정
```

좌표 변환은 이 한 줄이다.

```
세션 내 캡처 샘플 s  ↦  회의 축 ms  =  session.note_offset_ms + s × 1000 / session.sample_rate
```

**`s`가 오디오 샘플이 아니라 캡처 샘플이다.** 역변환은 항상 `floor`로 내려 같은 지점이 두 번
세지지 않게 한다.

### `media_epochs`가 어디로 갔나

`media_epoch`은 「인코더가 한 번 돌아간 것」인데 **PCM엔 인코더가 없다.** 세션 하나가 연속된
샘플 스트림 하나이고, 그건 `transcription_sessions`가 원래 하던 일이다.

| 초안의 컬럼 | 어디로 |
|---|---|
| `note_start_ms` | `transcription_sessions.note_offset_ms` — **이미 있었다** |
| `audio_samples` | `transcription_sessions.audio_samples` — **이미 있었다** |
| `seal_state` | `notes.recording_seal` — 봉인은 원래 노트 단위다 |
| `channel_count` · `final_chunk_seq` | `transcription_sessions`로 이동 |
| `mime_type` · `bitrate_bps` | **삭제** |
| `codec_delay_samples` · `discard_padding_samples` | **삭제** |
| `epoch_seq` | **삭제** — 세션 순서가 곧 그것 |

`audio_objects`도 얇아진다. `audio_samples`가 사라지는 것이 상징적이다 —
**저장할 값이 아니라 나눗셈**이 됐다.

### 왜 이렇게 두나

| 결정 | 이유 |
|---|---|
| **`transcription_sessions`를 확장** | 이미 `note_id`·상태·종료 사유를 갖고 노트당 열린 세션 1개를 강제한다 |
| **세대 펜싱을 안 만든다** | 한 세션의 쓰는 사람이 **처음부터 끝까지 하나**다. 인계가 없으니 펜싱할 대상도 없다 (2026-08-18) |
| **`sample_rate`를 세션에 둔다** | 나중에 값을 바꿔도 **옛 세션의 좌표가 안 밀린다** |
| **공백 표를 안 만든다** | 셋 다 유도된다 — `pause`는 **세션 사이**, `upload`·`capture`는 **오브젝트 사이의 빈칸**에서 |
| **업체가 죽은 구간을 안 남긴다** | 재생이 대부분 메우고, 못 메워도 **소리가 S3에 있어 다시 전사할 수 있다.** 감수하는 것은 7절에 |
| **유실량을 저장 안 함** | `chunk_seq` 구멍에서 유도한다 |
| **봉인이 열 하나** | 스냅샷을 안 남긴다 — **아래** |
| **확정 토큰 저널을 안 만든다** | **아래** |

### 봉인은 판정이지 스냅샷이 아니다

초안은 `recording_manifest` jsonb를 뒀다. **PRO-32가 재시도할 때 첫 실행과 같은 입력을 봐야
멱등이라서**였는데, 그건 **이미 보장된다** — `audio_objects`는 조건부 PUT으로 만들어지고
커밋 뒤에 안 바뀌며 봉인 뒤에는 행이 늘지도 않는다. **불변인 행을 다시 읽으면 같은 답이 나온다.**
담을 내용도 끝내 안 정해졌다.

**그런데 `recording_seal`은 남는다.** 이건 조회 결과를 캐시한 것이 아니다.

> **「S3에 다 들어갔나」만으로는 부족하다.** 브라우저가 마지막 조각을 보내기 전에 죽으면
> **행조차 안 생긴다.** 오브젝트는 전부 커밋됐고 S3는 깨끗한데 뒤가 잘려 있다.
> 그래서 `COMPLETE`는 **클라이언트가 「여기가 끝이다」(`finalChunkSeq`)라고 말해야** 붙는다.

```
COMPLETE    stop {finalChunkSeq} 를 받았고 · 0..finalChunkSeq 를 다 받았다
TRUNCATED   둘 중 하나라도 아니다
NULL        아직 판정 안 함
```

**열이어야 하는 이유는 「아직 아니다」와 「이제 그만 기다린다」를 갈라야 하기 때문이다.**
조회로만 판정하면 `PENDING` 오브젝트가 하나 남은 노트는 영원히 「안 끝남」으로 읽히고,
PRO-32가 영영 안 집어가는데 **아무도 그걸 모른다.** 어느 시점에 「충분히 기다렸다. 잘린 것으로
친다」는 결정을 내려야 하고, **그 결정은 쓰기다.**

### 확정 토큰 저널을 뺀 이유

초안은 발화 경계 전에 크래시하면 확정 토큰을 잃는 것을 막으려고 저널 표를 뒀다. **그런데 같은 문서 안에서 기준이 어긋났다.**

> 5절 — 프로세스가 죽으면 **버퍼의 30초**가 사라진다 (감수한다)
> 저널 — 확정 토큰 **몇 초**를 잃지 않으려고 표를 만든다

**소리 30초는 버려도 되고 글 5초는 안 된다**는 게 앞뒤가 안 맞는다. 그리고 **그 구간의 소리는 S3에 남아 있어서 나중에 다시 전사할 수 있다.**

토큰마다 INSERT하는 것도 아니다. 그건 쓰기가 발화 하나에 수십 번 나가고, 읽을 때
조립해야 하며, 발화 저장과 **같은 뜻의 데이터를 두 곳에 두게** 된다.

**잃는 것** — 크래시 시 「확정됐지만 아직 발화가 안 된 토큰」, 발화 하나 분량.

**모자라면 저널이 아니라 체크포인트다.** 진행 중인 발화 행 하나를 2~5초마다 UPSERT하면
잃는 양이 그만큼으로 줄고 표는 안 는다(10절). **지금은 안 넣는다** — 복잡도가 먼저 오고
값은 관측 뒤에 정해진다.

### STOMP 계약 — 지금 채널에서 바뀌는 것만

`asyncapi.yml`이 원본이다.

**클라이언트 → 서버 · `/app/transcription-sessions/{sessionId}/audio`**

조각마다 헤더가 **둘** 붙는다.

| 헤더 | 타입 | 무엇 |
|---|---|---|
| `chunkSeq` | int ≥ 0 | 세션 안에서 0부터 1씩. **몇 번째 조각인가** — 유실 판정의 근거 |
| `captureSamples` | int ≥ 0 | 이 조각의 첫 샘플이 세션에서 몇 번째인가. **언제인가** — 공백 판정의 근거 |

**둘 다 필요하다.** 번호만으로는 백그라운드로 못 잡은 20초를 못 잡아낸다 — 번호는 12, 13으로
멀쩡히 이어지기 때문이다(7절). RTP가 시퀀스와 타임스탬프를 둘 다 싣는 것과 같은 이유다.

`captureSamples`는 AudioWorklet의 `currentFrame`에서 나온다. **컨텍스트가 16 kHz를 못 주면
16 kHz로 환산해서 싣는다** — 서버는 언제나 16 kHz 샘플로 읽는다.

본문은 PCM16 little-endian 바이트다. **짝수 바이트 제약이 살아 있다** — 샘플이 2바이트라
홀수면 잘린 샘플이 있다는 뜻이고, 그건 버그다.

**클라이언트 → 서버 · `/app/transcription-sessions/{sessionId}/stop`** — 본문이 생긴다.

```json
{ "finalChunkSeq": 421 }
```

**총 샘플 수를 안 받는다.** 서버가 받은 바이트를 세면 되고, 브라우저가 계산한 값을 받으면
그 추측이 계약이 된다.

**서버 → 클라이언트 · `/user/queue/transcription-sessions/{replyId}/events`** — 둘을 더한다.

```json
{ "type": "ack",           "throughChunkSeq": 300 }
{ "type": "capture_state", "state": "LIVE", "gapKind": null }
```

`throughChunkSeq`까지 **내구 쓰기가 끝났다.** 누적값이라 조각마다 안 보내도 된다.
**ACK는 소리의 내구성만 증명한다** — 그 구간의 전사가 저장됐다는 뜻이 아니다.

`state`는 `LIVE` · `DEGRADED` **둘**이다. `DEGRADED`는 소리는 남고 전사만 끊긴 것이고,
회복하면 `LIVE`로 돌아온다. **상태가 바뀔 때만** 나간다.

~~`LOST`(소리까지 못 받음)~~ 는 **2026-08-18 뺐다.** 조각을 안 보내고 있는 당사자가 그
브라우저라 이미 알고 있고, 정말 네트워크가 끊긴 경우엔 그 말이 닿지도 않는다 — 보낼 수
있을 때는 필요 없고 필요할 때는 못 보내는 알림이다. 끊긴 사실은 조회의 `gaps[]`가 길이까지
정확히 말한다.

**`DEGRADED`는 살아 있는 동안만 존재한다.** 회복하면 사라지고 조회 응답에는 안 남는다 —
`gaps[]`에 그 종류가 없기 때문이다(7절). 그래서 이 이벤트가 그 구간을 알리는 **유일한
수단**이고, 관전자는 못 받는다.

`final` 이벤트도 바뀐다.

| 필드 | 변화 |
|---|---|
| `transcriptionSessionId` | **제거.** 화면이 세션을 알 필요가 없어진다 |
| `startedAtMs` · `endedAtMs` | 의미가 **세션 기준 → 회의 기준** |
| `sequence` | 범위가 **세션 내 → 노트 내** |
| `speakerLabel` | **추가.** PRO-32가 채운다. `null` 허용 |

**`encoder_restart`와 `epoch_end`는 없다.** 인코더가 없어서 재시작할 것이 없고, 세션 종료가
곧 `epoch_end`다.

### `GET /v1/notes/{noteId}/transcript` — 화면이 읽는 유일한 조회

**원본은 server의 DocsTest**이고 아래는 그 목표 모양이다. `heymoa-web/openapi3.yml`은 미러라
손으로 고치지 않는다.

응답 하나에 다 담는 이유는 화면이 필요한 것이 **한 회의의 시간축 전체**이기 때문이다.
발화·공백·화자·봉인을 따로 조회하면 네 응답의 시각이 서로 어긋난 순간이 화면에 그려진다.
그리고 web 규칙이 **같은 query를 여러 자식이 각각 구독하는 것을 금지**한다.

| 필드 | 지금 | 개정 |
|---|---|---|
| `segments[].transcriptionSessionId` | 있다 | **제거.** 그 필드가 있는 동안 web이 세션 경계로 타임라인을 이어 붙였다 |
| `segments[].startedAtMs` · `endedAtMs` | **세션 시작 기준** | **회의 시작 기준** |
| `segments[].sequence` | 세션 내 순서 | **노트 내 순서** |
| `segments[].speakerLabel` | — | 신설 |
| `gaps[]` · `recording` · `diarization` | — | 신설 |

```yaml
data:
  required: [recording, diarization, segments, gaps]
  properties:

    recording:
      required: [startedAt, seal, durationMs, audioRetained]
      properties:
        startedAt:     { type: string, format: date-time }   # 회의 축의 원점
        seal:          { type: string, enum: [OPEN, COMPLETE, TRUNCATED] }
        durationMs:    { type: integer, format: int64 }      # OPEN 이면 "지금까지"
        audioRetained: { type: boolean }                     # false 면 PRO-32 가 조립 못 한다

    diarization:
      required: [status, speakers]
      properties:
        status:
          type: string
          # **다섯이다.** AWAITING_CONFIRMATION · CONFIRMED 가 빠졌다 —
          # 요약이 화자 확정을 안 기다리므로 그 두 상태에 매달리는 것이 없다.
          # 「몇 명 남았나」는 아래 speakers[].confirmed 를 세면 나온다
          enum: [NOT_REQUESTED, ASSEMBLING, SUBMITTED, MAPPED, FAILED]
        speakers:                        # MAPPED 이전에는 빈 배열
          type: array
          items:
            required: [label, speakingMs, segmentCount, representativeSegmentId, confirmed]
            properties:
              label:                   { type: string, example: "A" }
              speakingMs:              { type: integer, format: int64 }
              segmentCount:            { type: integer }
              representativeSegmentId: { type: string, minLength: 13, maxLength: 13 }
              assignedUserId:   { type: string, nullable: true }
              assignedName:            { type: string, nullable: true }
              confirmed:               { type: boolean }
              # assignedUserId 가 null 인데 confirmed=true 면
              # "이 화자는 참석자 중에 없다"로 사람이 확정한 것이다.
              # **아무것도 이 값에 막히지 않는다** — 「아직 안 봤다」와
              # 「봤는데 모르는 사람이다」를 가르는 표시일 뿐이다

    segments:                            # 회의 축 오름차순. 한 행이 발화 하나다(10절)
      type: array
      items:
        required: [segmentId, sequence, text, startedAtMs, endedAtMs]
        properties:
          segmentId:    { type: string, minLength: 13, maxLength: 13 }
          sequence:     { type: integer, format: int64, minimum: 1 }
          text:         { type: string, minLength: 1 }
          startedAtMs:  { type: integer, format: int64, minimum: 0 }  # 첫 토큰
          endedAtMs:    { type: integer, format: int64, minimum: 0 }  # 마지막 토큰
          speakerLabel: { type: string, nullable: true }
          # 겹침이 0 이면 null. diarization.speakers[].label 과 이어진다
          # tokens 는 저장하되 **여기로 안 내보낸다** — 단어별 하이라이트가 생기면 그때.
          # 응답 크기가 몇 배가 되므로 쓰는 화면이 생기기 전에 실을 이유가 없다

    gaps:
      type: array
      # 소리가 빈 구간. **겹칠 수 있다** — 캡처가 끊긴 동안 업로드도 끊긴다.
      # 셋 다 표가 아니라 유도값이다. 응답에서는 구분되지 않는다
      items:
        required: [gapId, kind, startedAtMs, endedAtMs, startedAt, endedAt]
        properties:
          gapId:       { type: string, minLength: 13, maxLength: 13 }
          # 저장된 행이 없으므로 유도한 구간에서 **결정적으로** 만든다.
          # 같은 회의를 두 번 조회하면 같은 값이어야 화면의 key 가 안 흔들린다
          kind:        { type: string, enum: [PAUSE, CAPTURE, UPLOAD] }
          startedAtMs: { type: integer, format: int64 }
          endedAtMs:   { type: integer, format: int64 }   # 진행 중이면 지금까지 확인된 끝
          startedAt:   { type: string, format: date-time }
          endedAt:     { type: string, format: date-time, nullable: true }  # 진행 중이면 null
          reason:      { type: string, nullable: true }
```

**`uncertaintyMs`와 `audioRetained`가 없다.** 앞의 것은 `captureSamples`로 좌표가
정확해져서 언제나 0이고, 뒤의 것은 **셋 다 거짓**이라 값이 아니라 상수다 — 소리가 남는
공백(`STT`)을 안 남기기로 했기 때문이다(7절).

**오류 코드를 새로 만들지 않는다.** `400` · `401` · `404 NOTE_NOT_FOUND` ·
`404 WORKSPACE_NOT_FOUND` 그대로이고, 봉인 안 된 회의도 `seal: OPEN`으로 정상 응답한다.

**web은 `sequence`의 연속성으로 유실을 판정하지 않는다.** 그 판정은 서버가 `gaps`로 이미 했다.

---

## 10. Soniox 계약

> 조사일 2026-08-17. [WebSocket API](https://soniox.com/docs/api-reference/stt/websocket-api) · [발화 경계](https://soniox.com/docs/stt/rt/endpoint-detection) · [한도](https://soniox.com/docs/stt/rt/limits-and-quotas) · [오류 처리](https://soniox.com/docs/stt/rt/error-handling)

| 설정 | 값 |
|---|---|
| `audio_format` | **`"pcm_s16le"`** — 명시한다. `auto`는 **컨테이너 포맷만** 헤더로 판별하므로 PCM에 안 맞는다(4절) |
| `sample_rate` · `num_channels` | `16000` · `1` |
| `model` | 실시간 모델 (예: `stt-rt-v5`) 〔버전 미정〕 |
| `language_hints` | **한영 혼용은 둘 다 넣는다** |
| `enable_language_identification` | 자동 언어 판별 |
| `enable_endpoint_detection` | **`true`** — 켜야 `<end>`가 나온다 |
| `enable_speaker_diarization` | **`false`** — 안 켠다. 화자는 PRO-32가 회의 뒤에 채운다 |

| 응답 | 뜻 |
|---|---|
| `is_final` | **이 토큰은 안 바뀐다** |
| `<end>` | **여기가 발화 끝이다** |
| `total_audio_proc_ms` | 업체가 어디까지 따라왔는지. 지연 관측용이지 좌표가 아니다 |
| `final_audio_proc_ms` | **확정 토큰이 어디까지 나왔는지.** 체크포인트를 넣게 되면 이 값이 기준 |
| `finished` | 스트림 종료 |

**종료** — 빈 WebSocket 프레임 → 잔여 응답 → `finished` → 닫힘.

> **`start_ms`는 스트림마다 0부터 시작한다.** 재연결로 스트림이 바뀌면 같은 값이 반복되므로
> **그 스트림이 회의 축 어디서 시작했는지를 함께 들고** 있어야 한다.

### `is_final`과 `<end>`는 다른 질문이다

**둘을 같은 것으로 보면 저장 구조가 틀어진다.**

| | 무엇을 답하나 |
|---|---|
| `is_final` | **이 토큰은 안 바뀐다** — 내구성 |
| `<end>` | **여기가 발화 끝이다** — 묶는 단위 |

`is_final=false` 토큰은 계속 교체된다. 화면에는 보여야 하지만 **저장하면 안 된다** — 값이
바뀔 때마다 UPDATE가 나가고, 그중 어느 것도 최종이 아니다.

```
확정      "오늘 배포"
비확정            " 일정을"      ← 다음 응답에서 통째로 바뀔 수 있다
화면      "오늘 배포 일정을"
저장      "오늘 배포"만 메모리에 · DB 아직 없음
```

### 토큰은 실시간 단위, 발화는 저장 단위

**Soniox가 토큰으로 준다고 우리가 토큰으로 저장할 이유는 없다.**

```
비확정 토큰  →  메모리에서 교체  →  화면으로 (partial)   ·  저장 안 함
확정 토큰    →  메모리에 누적                             ·  아직 저장 안 함
발화 경계    →  누적분을 발화 하나로 묶어  ────────────→   INSERT 한 번
```

세션마다 서버가 드는 상태는 이 둘뿐이다.

```
confirmed : 확정 토큰 목록   (누적)
partial   : 비확정 토큰 목록 (통째로 교체)

화면으로 나가는 것 = confirmed + partial
```

발화 하나가 `transcript_segments` 한 행이 된다.

| 열 | 어디서 |
|---|---|
| `text` | 확정 토큰을 이어 붙인 것 |
| `started_at_ms` · `ended_at_ms` | **첫 토큰의 시작**과 **마지막 토큰의 끝** |
| `tokens` | 토큰 원본 그대로 — 단어별 시각·`confidence` |
| `speaker_label` | 아래 |

`tokens`를 **별도 표로 만들지 않는다.** 단어별 하이라이트·클릭 탐색·품질 분석이 언젠가
필요하면 그때 읽을 값인데, 행마다 토큰 수십 개를 쓰면 쓰기가 그만큼 늘고 읽을 때 조립해야
한다. 발화 행 안의 jsonb면 **한 번에 같이 온다.**

### 발화 경계는 `<end>` 하나다 — 그리고 그게 완벽하지 않다

**실시간 화자 분리를 안 켜기로 했다.** 그래서 저장 시점에 우리가 아는 경계는 `<end>`뿐이고,
화자는 PRO-32가 회의가 끝난 뒤 채운다.

대가가 있다. 한 `<end>` 안에 두 사람이 들어 있을 수 있다.

```
speaker A  "배포 일정은 다음 주로"
speaker B  "저는 괜찮습니다"          ← 같은 <end> 구간
```

이러면 **행 하나에 두 사람 몫이 들어가고 `speaker_label`은 하나뿐**이다. PRO-32가 겹침이
큰 쪽을 붙이므로 **나머지 한 사람의 말이 남의 이름 아래 남는다.**

**지금은 감수한다.** 발화 경계는 침묵에서 나고 화자가 바뀔 때는 대개 한 박자 쉬므로 둘이
자주 겹칠 것으로 보지만, **그건 아직 재 본 값이 아니다.**

> **재는 것은 공짜다.** PRO-32가 화자 구간을 이미 갖고 있으니, **한 발화 안에서 화자
> 구간이 갈리는 비율**을 그때 세면 된다. 별도 실험이 필요 없다.

**모자라면 `tokens`가 답이다.** 저장해 둔 토큰마다 시각이 있으므로 PRO-32가 화자 경계를
넘는 토큰에서 **행을 쪼갤 수 있다.** 실시간 분리를 켜지 않고도 나중에 고칠 길이 열려 있는
것이 이 열을 남기는 두 번째 이유다.

> **PRO-32의 업체 비교는 이 결정과 무관하다.** 여기서 끄는 것은 **실시간** 분리이고,
> 그쪽이 재는 것은 회의 뒤 일괄 분리다.

### 스트림마다 원점을 들고 있어야 한다

`start_ms`는 **스트림에서 0부터**다. 재연결로 스트림이 바뀌면 같은 값이 다시 나오므로,
그 스트림이 회의 축 어디서 시작했는지를 함께 들고 있어야 좌표가 안 겹친다.

되밀기를 안 하므로 **원점은 항상 앞으로만 간다** — 뒤로 돌아가지 않고 중복 토큰도 안 온다.

| 한도 | 값 | 상향 |
|---|---|---|
| 동시 연결 | **10** | 콘솔에서 요청 가능 |
| 분당 요청 | **100** | 콘솔에서 요청 가능 |
| **스트림 최대** | **300분** | **불가** |

**선제 회전을 안 한다 (2026-08-18).** 상한에 닿으면 업체가 스트림을 닫는데, 그것은 소켓이
죽은 것과 같은 사건이라 **이미 있는 재연결이 그대로 받는다** — 녹음이 5시간에 멈추지 않는다.
사는 것은 이음매의 1초뿐이고, 그 값으로 소켓 둘을 동시에 드는 코드를 낼 이유가 없다.

---

## 11. 흐름에 따른 표시

### 정상

```mermaid
sequenceDiagram
    autonumber
    participant W as web
    participant S as server
    participant SN as Soniox
    participant DB as PostgreSQL
    participant S3 as S3

    W->>S: 기록 시작
    S->>DB: 세션 (READY → ACTIVE)
    W->>W: AudioWorklet 시작
    S->>SN: 스트림 열기

    loop timeslice마다
        W->>S: 조각 + chunk_seq + captureSamples
        S->>S: chunk_seq 연속성 · captureSamples 점프
        S->>S: 바이트 ÷ 2 → 샘플 누적
        S->>SN: 바이트 그대로
    end

    SN-->>S: 비확정 토큰
    S->>S: partial 버퍼 교체
    S-->>W: partial (저장 안 함)
    SN-->>S: 확정 토큰
    S->>S: confirmed 버퍼에 누적 (아직 저장 안 함)
    SN-->>S: end (발화 경계)
    S->>DB: 발화 한 행 INSERT (text · 첫·끝 시각 · tokens jsonb)
    S->>S: confirmed 비우기
    S-->>W: final

    Note over S,S3: 30초 타이머 · 또는 captureSamples 점프
    S->>S3: 조건부 PutObject
    S->>DB: audio_object committed (capture_start_samples 포함)
    S-->>W: ACK (chunk_seq N까지 안전)
```

**DB 쓰기가 발화당 한 번이다.** 토큰마다 쓰지 않고, 비확정은 아예 안 쓴다.

### 업체가 끊겼을 때 — 알리고 그냥 이어 간다

```mermaid
sequenceDiagram
    autonumber
    participant W as web
    participant S as server
    participant SN as Soniox
    participant DB as PostgreSQL

    SN--xS: 소켓 종료
    S-->>W: capture_state DEGRADED (기록은 안 한다)
    Note over S: 적재는 안 멈춘다 · 소리는 그대로 S3로

    S->>SN: 새 스트림 (pcm_s16le 명시)
    Note over W,SN: 브라우저는 아무것도 안 한다<br/>보내던 대로 계속 보낸다
    SN-->>S: 새 토큰 (지금부터)
    S->>DB: 발화 저장
    S-->>W: capture_state LIVE
```

**끊긴 동안의 글은 빈다.** 그건 기록하지 않는다 — 이유와 감수하는 것은
[7절](#7-공백--표를-만들지-않는다)에 있다.

> **되밀기를 안 한다 (2026-08-18 철회).** 초안은 버퍼의 바이트를 새 스트림에 다시 밀어
> 넣어 메우려 했다. **되밀리는 동안에도 새 소리는 계속 온다** — 업체가 실시간보다 빠르게
> 먹지 못하면 영원히 못 따라잡고 회의 끝까지 뒤처진다. 그 위험을 지던 이유는 「그 구간이
> 영영 사라진다」였는데, S3 적재가 생기면서 없어졌다.

### 중지 → 재개

```mermaid
sequenceDiagram
    autonumber
    participant W as web
    participant S as server
    participant SN as Soniox
    participant DB as PostgreSQL

    W->>S: 중지
    W->>S: stop (final_chunk_seq)
    S->>S: 받은 chunk_seq 와 대조
    S->>SN: 빈 프레임 → 잔여 토큰 → finished
    S->>DB: 봉인 complete · 세션 COMPLETED

    Note over W,DB: 20분 경과

    W->>S: 재개
    S->>DB: 새 세션 (note_offset = 앞선 세션들의 회의 축 합)
    S->>DB: gap(pause) — 회의 축에서 제외
```

### 배포로 서버가 교체될 때

```mermaid
sequenceDiagram
    autonumber
    participant W as web
    participant S1 as server (구)
    participant S2 as server (신)
    participant DB as PostgreSQL
    participant WD as 워치독

    Note over S1: 배포로 종료
    S1--xW: 소켓 끊김
    W->>S2: 재연결 + 미ACK 조각 재전송
    S2->>DB: 한 트랜잭션 — 이전 세션 INTERRUPTED · 새 세션
    Note over S1,DB: 옛 서버는 자기 세션에만 쓴다<br/>새 세션은 건드리지 못한다

    Note over WD,DB: 아무도 안 돌아오면
    WD->>DB: last_chunk_at 무갱신 → 세션 INTERRUPTED
    WD->>DB: final_chunk_seq 없음 → 봉인 truncated
    WD->>DB: 열린 세션 0개 → 노트 ENDED → 준비됨
```

---

## 12. PRO-32에게 넘기는 것

**PRO-32는 같은 DB를 읽는다.** 봉인을 통째로 실어 보내지 않는다 — 조립을 같은 서버가 하기 때문이다.

| 넘기는 것 | 어디에 |
|---|---|
| 봉인 상태 (`complete` / `truncated`) | `notes.recording_seal` |
| 세션별 샘플레이트·채널 (조립 입력) | `transcription_sessions` |
| 세션별 회의 축 원점과 샘플 수 | `transcription_sessions.note_offset_ms` · `audio_samples` · `capture_span_samples` |
| 오브젝트 키·순서·checksum·캡처 시작 | `audio_objects` |
| 공백 3종 (**전부 유도**) | 세션·오브젝트에서. 표가 없다 |
| 회의 축 좌표가 찍힌 문장과 원본 토큰 | `transcript_segments` |

**PRO-32는 입력 행을 하나도 안 고친다.** 조립이 계산할 오프셋이 없기 때문이다 —
바이트 오프셋이 곧 샘플 오프셋이라 나눗셈으로 나온다. 재시도가 항상 같은 입력을 본다.

---

## 13. 화면

### 지금 이렇게 보인다

| 표면 | 무엇 | 어디 |
|---|---|---|
| **녹음 독** | 하단 알약. `idle`(빨간 원) / 준비중(스피너) / `recording`(경과 `mm:ss` + 막대 5개 + 중지) / `failed`(다시 시도·닫기) / 차단 사유 | `recording-dock.tsx` |
| **전사 목록** | **`[시각] [텍스트]` 2열.** 블록 묶기 — 최대 6세그먼트·30초·260자, 1.5초 넘게 벌어지면 끊음 | `transcript-view.tsx` |
| **갱신 중 문장** | 별도 행. 빨간 점 + **「실시간 · 확정 전」** | 같은 파일 |
| **빈 상태 3종** | 시작 전 / 발화 대기 / 종료됐는데 없음 | 같은 파일 |
| **오류** | **토스트** — 사라진다 | `recording-error-toast.tsx` |

> **확정과 잠정의 지위는 화면이 이미 갈라 놨다.** 이 프로젝트가 새로 만들 것이 아니다.

### 🔴 지금 시각이 이미 밀려 있다

`presentation.ts`의 **`withContinuousTimeline`이 이 프로젝트가 서버로 옮기려는 계산을 브라우저에서 이미 하고 있다.**

```
timelineStartedAtMs = 앞선 세션들의 duration 합 + segment.startedAtMs
세션 duration = max(endedAtMs)          ← 마지막 발화의 끝
```

**구조적으로 틀린다.**

| 무엇이 사라지나 | 왜 |
|---|---|
| **세션 끝의 침묵** | `max(endedAtMs)`는 마지막 발화의 끝이지 세션 길이가 아니다. 끝에 2분 침묵이 있으면 **그 2분이 증발**하고 다음 세션이 당겨진다 |
| **벤더 단절 구간** | 전사가 없으니 세그먼트도 없다. **존재 자체를 모른다** |
| **캡처 공백** | 화면 잠금으로 놓친 시간도 같다 |

**「왜 지금」이 추측이 아니다.** 지금 화면의 시각은 이미 어긋나 있고 **아무도 모른다.** 서버가 준 회의 축 좌표로 바꾸면 이 계산이 통째로 사라진다.

### 무엇을 더하나

| 더하는 것 | 지금 |
|---|---|
| **연결 상태** — 끊김 / 재연결 중 | 없다. `failed`는 세션이 죽은 뒤고 독·토스트에만 뜬다 |
| **빈 구간** | 없다 |
| 회의 축 좌표 | 브라우저가 계산한다 → **서버가 준 것으로 교체** |

### 공백 표시 — 행으로 그린다. 접지 않는다

**기록은 무조건 하고, 표시도 한다.** 없는 것을 없다고 말하지 않으면 사용자는 **연속인 줄로
읽는다** — 그것이 이 프로젝트가 고치려는 오류의 사용자 쪽 증상이다. 10분이 빈 회의록을
완전한 것으로 읽으면 **틀린 근거로 일한다.**

```
┌──────────────────────────────────────────────────┐
│ 00:00  김민수  이번 주 제품 진행 상황을 공유하겠습니다. │
│ 00:04  김민수  첫 번째 안건은 온보딩 개선입니다.       │
│                                                  │
│ ┈┈┈ 10:04 – 10:20 · 16초 · 소리가 없습니다 ┈┈┈   │  ← CAPTURE
│                                                  │
│ 10:22  화자 B  사용자 테스트 결과를 보면             │
│                                                  │
│ ┈┈┈ 10:22 · 9분 48초 쉬었습니다 ┈┈┈┈┈┈┈┈┈┈┈┈ │  ← PAUSE
│         09:10에 멈추고 09:20에 재개했습니다          │
│                                                  │
│ 10:22  김민수  재개했습니다. 다음 안건으로 갑니다.     │
└──────────────────────────────────────────────────┘
```

**세 종류를 그대로 안 보인다** — 내부 구현이 새어 나간다. **두 부류**로 접는다.

| 화면 문구 | 어느 종류 | 사용자가 알아야 하는 것 |
|---|---|---|
| **「중지했습니다」** | `PAUSE`만 | 자기가 눌렀다. **사고가 아니다** |
| **「소리가 없습니다」** | `CAPTURE` · `UPLOAD` · 겹친 것 | 기기나 망이 끊겼다. 다음 회의에 자리를 옮기거나 화면을 켜 둔다 |

**가르는 기준은 하나다 — 자기가 멈췄나.** 그 밖은 전부 사고이고, 사고끼리는 사용자가 할
일이 같아서 나눌 이유가 없다.

### 중지 행만 구간이 아니라 점이다

위 그림에서 **중지 앞뒤 발화가 둘 다 `10:22`**다. 오타가 아니다 — [6절](#6-시간축이-둘이다)이
`pause`를 **회의 축에서 제외**로 정했기 때문이다. 축이 안 나아갔으니 끝 좌표가 없다.

| | 시각 열 | 길이가 어디서 오나 |
|---|---|---|
| `capture` · `upload` | **구간** `10:04 – 10:20` | 회의 축. `capture_samples` 차 |
| **`pause`** | **점** `10:22` | **회의 축 밖.** `anchor_at` 두 개의 벽시계 차 |

초안 목업은 중지에도 `10:22 – 20:10`을 줬는데, 그러면 **축이 9분 48초 나아간 것**이 되어
6절과 완료 기준 T1(「50분 지점. 70분이 아니다」)이 동시에 거짓이 된다.

> 초안에는 「소리는 남았습니다」가 있었다. 업체만 끊긴 구간이었는데 **그 구간을 안 남기기로
> 하면서**(7절) 문구도 같이 사라졌다.

**겹친 공백은 행 하나로 합친다.** `gaps`는 겹친다 — 캡처가 끊기면 업로드도 끊긴다. 겹친 것마다
행을 만들면 같은 20분에 세 줄이 쌓여 **회의록이 장애 로그처럼 보인다.**

진행 중 회의에서 **아직 안 끝난 공백**은 길이를 모른다. `02:20 – 진행 중`으로 열어 두고
회복하면 닫는다.

**열려 있을 수 있는 것은 `CAPTURE` 뿐이다.** `UPLOAD` 는 조각 번호에 구멍이 났다는 뜻인데
그것은 구멍 **다음** 번호가 도착해야 알 수 있어서 — 13이 안 온 것은 14가 와야 안다 —
발견되는 순간 이미 닫혀 있다.

**오차를 화면에 안 그린다.** 다만 **값이 없어서가 아니다.**

`capture`·`upload`는 `captureSamples`로 정확해져 실제로 붙일 값이 없다. 그런데 **중지 길이는
여전히 벽시계**(`anchor_at` 두 개의 차)라 오차가 남는다. 안 그리는 이유는 **9분 48초에 ±2초가
사용자가 할 일을 안 바꾸기 때문**이다.

**봉인은 예외만 말한다.** `TRUNCATED`면 목록 끝에 한 줄. `OPEN`·`COMPLETE`는 아무것도 안 그린다 —
정상이라 배지를 달 이유가 없다.

### 상대 시각인가 절대 시각인가 — 행은 상대, 공백은 절대

업계는 거의 다 **상대 시각**이다(Otter · Fireflies · Zoom 전사). 그 숫자가 **재생 좌표**이기
때문이다 — 누르면 그 지점의 소리가 난다. **그런데 우리는 재생이 없다**(「안 하는 것」).
상대 시각의 본래 용도가 통째로 빠진다.

| | 상대 (`20:10`) | 절대 (`14:52`) |
|---|---|---|
| 좋은 것 | 회의 안에서의 **위치·길이 감각** · 시계 오차와 무관 | 캘린더·다른 기록과 맞춰진다 |
| 나쁜 것 | **중지가 끼면 거짓말처럼 느껴진다** — 20분 쉬면 `20:10`인데 실제로는 40분 뒤 | 회의 원점(`anchor_at`)의 **오차를 그대로 노출한다** · 타임존·hydration을 진다 |

**행은 상대, 공백은 절대로 간다.** 절대 시각이 필요한 자리가 정확히 공백이기 때문이다 —
「9분 48초 비었다」는 **얼마나** 빈지만 말하고 「09:10에 멈췄다」가 **왜** 비었는지를 말한다.

그리고 **두 끝이 같은 분으로 반올림되면 그 줄을 숨긴다.** 「09:10에 멈추고 09:10에
재개했습니다」가 실제로 나왔고, 우스꽝스러웠다.

### 화면이 좌표를 계산하지 않는다

`presentation.ts`에서 **`withContinuousTimeline`을 지운다.** `segment.startedAtMs`를 그대로 쓴다 —
브라우저는 중지한 시간과 끊긴 구간의 길이를 모르고, 알 수 있는 쪽은 서버다. 필드
(`transcriptionSessionId`)를 지우면 그 코드가 **컴파일되지 않아 되살아날 수 없다.**

블록 묶기(6세그먼트·30초·1.5초·260자)는 남긴다. **묶기는 표시 판단이고 좌표와 무관하다.**
다만 **화자가 다르면 블록을 가른다** — 한 덩어리에 두 사람의 말이 섞이면 화자 라벨이 거짓이 된다.

> ⚠️ **종료된 회의의 전사는 `TranscriptView`가 아니라 `NoteArchive`가 그린다.** 공백과 화자를
> `TranscriptView`에만 넣으면 **정작 볼 사람이 못 본다** — 봉인과 화자 분리가 다 끝난 회의를
> 여는 자리가 아카이브다. 공백 행은 공용 컴포넌트로 빼서 두 면이 같이 쓴다.

**라벨이 아니라 연결된 이름을 보인다.** `diarization.speakers[]`로 `label → assignedName`을
풀어 그린다. 연결 안 됐으면 `화자 A`로 남는다 — 「참석자 아님」으로 확정한 경우도 같다.
그 사람이 누구인지 우리가 모른다는 것이 사실이고, 그걸 다른 말로 꾸미면 거짓이 된다.

**`formatOffset`은 `h:mm:ss`다.** 지금은 `mm:ss`뿐이라 **90분 회의의 마지막 발화가 `90:00`으로
나온다.** 한 시간 넘는 회의가 흔하니 그대로 두면 계속 틀린다.

---

## 하는 것

**web**

1. `getUserMedia`로 `channelCount: 1`을 요청하고 실제 설정을 확인한다
2. 워크릿 프레임과 배치를 **정렬한다** — 지금 40 ms/100 ms가 안 나눠떨어져 간격이 100/120으로 흔들린다
3. **샘플레이트를 16 kHz로 내리고** 조각마다 **`chunk_seq`**를 붙인다
4. **ACK 안 온 조각을 들고 있다가 재연결하면 다시 보낸다** — 버퍼 상한을 지금(96 KB)보다 올린다
5. 정상 종료 시 **마지막 `chunk_seq`**를 보낸다
7. 갱신 중 문장 · 끝난 문장 · 연결 상태 · **빈 구간**을 표시한다
8. **캡처·업로드·전사를 독립 상태로** 다룬다

**server**

9. 조각을 **그대로 Soniox로 통과**시키고 같은 바이트를 버퍼에 쌓는다
10. 샘플 수를 **바이트에서 센다** (`바이트 ÷ 2`)
11. Soniox 스트림을 **`pcm_s16le` 명시 + 한영 혼용 + `enable_endpoint_detection`**으로 열고, **스트림의 회의 축 원점**을 저장한다
12. **비확정은 안 쌓고 확정만 모아**, `<end>`(또는 화자 변경)에서 **발화 한 행**으로 저장한다 — 토큰 원본은 같은 행의 jsonb로
13. **30초 타이머로 조건부 PutObject** 후 **ACK**를 보낸다
14. `chunk_seq`와 `capture_samples`로 **공백을 유도한다.** 공백 표가 없고 조회 시 **셋으로 합쳐 준다**
15. 업체가 끊기면 **재연결로 잇는다.** 300분 상한도 같은 경로로 처리된다
16. **워치독**이 세션을 닫고, 마지막 `chunk_seq` 유무로 **`complete`/`truncated`** 봉인을 정한 뒤 준비됨으로 전이
17. **동의 게이트** 〔범위는 질문 1〕

## 안 하는 것

| 뺀 것 | 왜 |
|---|---|
| **화자** | [PRO-32](../PRO-32-화자-분리/prd.md) |
| **조립·화자 분리 제출** | PRO-32 |
| **소리 재생 화면** | 남기지만 들려주지 않는다 |
| **끊긴 구간의 사후 전사** | 소리는 남지만 그 구간의 문장을 새로 만들지 않는다 |
| **확정 토큰 저널** | 9절 참조. 크래시 시 발화 하나를 감수한다 |
| **요약·결정·할 일** | 전사 다음의 전부 |
| **온라인 회의** | 마이크 트랙만 잡는다 |
| **실시간 번역** | 한영 혼용을 **하나로 보존**하는 것까지다 |
| **기존 데이터 백필** | **아래** |
| **손실 압축** | 전송·저장 어디에도 안 넣는다. pyannote 제출만 **무손실 FLAC** |
| **공급자 추상화 계층** | 하나에 붙여 짜고 바꿀 때 고친다 |

### 기존 데이터를 어떻게 하나

`transcript_segments.started_at_ms`의 의미가 **세션 기준 → 노트 기준**으로 바뀌고, 소속도 세션에서 노트로 옮긴다. 그리고 **지금 데이터에는 오디오가 아예 없다.**

| | 어떻게 | 대가 |
|---|---|---|
| **A** | **전부 지운다** | ~~운영 전이라 테스트 데이터뿐~~ — **틀렸다. 아래 실측** |
| **B** | `max(endedAtMs)`로 백필한다 | **틀린 계산을 영구화한다** — 그게 이 프로젝트가 고치려는 오류다 |
| **C** | 구 형식으로 남기고 새 기능을 안 붙인다 | 데모 데이터가 산다. **화면이 두 경로를 평생 진다** |
| **D** | **벽시계로 좌표를 재구성한다** | 세션 경계에 서버 왕복만큼 오차가 남는다 |

**D로 간다.** 초안은 A였는데 **기각 근거 둘이 다 사실이 아니었다.**

### 실측 — 2026-08-17, 운영 RDS

| | |
|---|---|
| notes · sessions | 43 · 102 (COMPLETED 55 · **INTERRUPTED 47**) |
| transcript_segments | **11,240** |
| meeting_items · **meeting_item_evidence** | 370 · **718** |
| users · workspaces | 11 · 21 |
| DB 크기 | 15 MB |

**「운영 전이라 테스트 데이터뿐」이 아니었다.** 그리고 A는 `meeting_item_evidence` **718건**을
CASCADE로 지운다 — 분석 산출물이 통째로 사라진다. 그 비용이 초안에 안 적혀 있었다.

**B의 기각 근거도 좁았다.** 「쓸 수 있는 방법이 `max(endedAtMs)`뿐」이라고 했는데,
`transcription_sessions`에 **`started_at`·`ended_at`이 있다.**

```
note_offset_ms(N) =  Σ  (session_i.ended_at − session_i.started_at)
                    i<N
```

세션 길이만 더하고 **사이는 안 더한다** — 그게 「중지는 회의 축에서 제외」와 같다.
세션 안의 좌표는 그대로 두고 **오프셋만 더하면** 된다.

**입력이 깨끗하다** — `started_at`·`ended_at` NULL **0건**, 역전 **0건**, 세션 간 겹침 **0건**.

### 왜 지금 화면이 틀려 있나

전사가 있는 노트 **37개 중 21개가 다세션**이고, 그 21개는 **세션마다 시각이 00:00으로 되돌아간다.**

세션 10개짜리 최악 노트를 재구성해 본 결과다.

| seq | status | 길이 ms | `note_offset_ms` | 발화 | **꼬리 ms** |
|---|---|---|---|---|---|
| 3 | INTERRUPTED | 3,599,951 | 1,282 | 246 | 5,951 |
| 7 | INTERRUPTED | 2,131,725 | 3,940,638 | 135 | **20,325** |
| 8 | INTERRUPTED | 745,721 | 6,072,363 | 46 | **27,621** |

세션 3(1시간·246발화)과 세션 7(35분·135발화)이 **지금 화면에서 둘 다 00:00부터 겹쳐 그려진다.**
재구성하면 1시간 59분짜리 하나로 펴진다.

**「꼬리」가 B를 기각한 근거이자 D를 지지하는 근거다.** 세션 길이에서 마지막 발화 끝을 뺀
값인데, 20.3초·27.6초짜리가 있다. `max(endedAtMs)`였으면 **정확히 그만큼 잃었을** 시간이고,
벽시계는 그걸 포함한다.

### 이것으로 닫힌 것 — APP-398

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

[APP-398](https://linear.app/minswon/issue/APP-398)(세션이 둘 이상이면 시각이 어긋나고 AI 입력 순서가 뒤섞인다)은 자체 작업 없이 APP-414·APP-418 이 `V25` 로 닫았다(2026-08-26 dev 코드 대조). 정본을 server 로 올렸고 `transcript_segments.started_at_ms` 가 노트 전역 좌표가 됐다. ai `Transcript.__post_init__` 의 `(start_ms, end_ms)` 정렬과 server `TranscriptQueryDaoImpl` 의 `startedAtMs asc, sequence asc` 가 같은 순서를 보고, web `lib/transcription/presentation.ts` 의 자체 연속 타임라인 계산은 없어졌다.

남은 오차: `note_offset_ms` 를 앞선 세션들의 벽시계 뺄셈으로 구해 반올림되어 세션마다 최대 ±500 ms 어긋난다. 노트 `0RDJ2CMGE7GZH` 실측에서 셋째 세션이 5,340 ms 밀렸다. 원점 계산식 문제라 APP-499 가 들고 있다.

### 옛 노트에는 공백 행을 안 만든다

세션 사이 공백 64건의 분포다.

| | 건수 | |
|---|---|---|
| 1분 미만 | 26 | 재연결·재시도. **중지가 아니다** |
| 1~10분 · 10~60분 | 21 · 8 | 중지로 보인다 |
| 1~24시간 | 6 | ⚠️ 같은 노트에 다른 자리에서 이어 녹음 |
| **하루 이상** | **3** | ⚠️ 최대 **2.5일** |

옛 데이터는 `end_reason`이 있어도 **「사람이 눌러 멈춤」과 「끊겨서 죽음」이 안 갈린다**
(INTERRUPTED가 47건). 원인을 모르는 채 행을 만들면 「2일 12시간 쉬었습니다」가 회의록에 박힌다.

**좌표는 안전하다.** 중지는 어차피 회의 축에서 빠지므로 2.5일이 좌표를 안 부풀린다.

### 옮기는 것과 안 옮기는 것

| | |
|---|---|
| **좌표 · `sequence`** | 재계산. **`id`는 안 건드린다** → `meeting_item_evidence` 718건이 산다 |
| `anchor_at` | `session_0.started_at` |
| **공백** | 안 만든다 (위) |
| **오디오 · 화자** | 없다. `audioRetained=false` · `diarization=NOT_REQUESTED` |
| `tokens` · `utterance_id` | NULL |
| 봉인 | `COMPLETE` + `audioRetained=false`. 「전사는 있고 소리는 없다」 |

**되돌릴 수 있다.** `transcript_segments.transcription_session_id`가 남으므로
`옛 좌표 = 새 좌표 − session.note_offset_ms`로 역산된다. 되돌리는 SQL을 마이그레이션 주석에
같이 적는다.

### 어떻게 돌리나 — Flyway `V25`

`build.gradle.kts`에 `flyway-core`가 있고 `db/migration/`이 `V24`까지 와 있다. 다음이 `V25`다.

```
1. 열 추가                (9절 DDL)
2. 세션마다 note_offset_ms 계산
3. 세그먼트 좌표 이동 + 노트 내 sequence 재번호
```

**11,240행이라 UPDATE 한 방이면 끝난다** — 앱 기동을 안 막는다.

| 조심할 것 | |
|---|---|
| **undo가 없다** | Flyway 커뮤니티판이다. 대신 위의 역산 SQL을 주석에 남긴다 |
| **체크섬이 고정된다** | 한 번 돌면 파일을 못 고친다. **스냅샷을 복원해 먼저 돌려 본다** |

### 배포 직전에 스냅샷을 찍는다

**지금이 아니라 `V25`를 배포하는 날이다.** 미리 찍으면 그때까지 데이터가 바뀌어 쓸모가 없다.

```bash
aws rds create-db-snapshot \
  --db-instance-identifier heymoa-postgres \
  --db-snapshot-identifier heymoa-pre-pro31-v25
```

| | |
|---|---|
| 어디로 | **AWS 관리 S3.** 우리 버킷에 안 보이고 **다운로드도 안 된다** — 복원 전용 |
| 비용 | 할당 20 GB의 100%까지 무료인데 **DB가 15 MB**다. 사실상 0원 |
| **지울 것** | 수동 스냅샷은 **지울 때까지 남는다.** 마이그레이션이 안정되면 지운다 |
| 로컬로 받으려면 | 스냅샷이 아니라 `pg_dump`다. SSM 포트 포워딩으로 RDS에 붙는다 |

> **자동 백업 보존이 1일이다.** 운영 데이터가 있는 DB치고 짧다 — 이 프로젝트 밖의 문제지만
> 여기 적어 둔다.

---

## 다 됐다고 판단하는 기준

`[값]`은 [실측](#실측-먼저) 전에 못 정한다.

### T. 회의록의 시각이 맞는다

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| T1 | 20분 → 중지 → **20분 자리 비움** → 재개 → 30분 | 마지막 문장이 **50분 지점**. 70분이 아니다 |
| T2 | T1의 회의록을 훑는다 | **자리 비운 20분이 안 보인다** |
| T3 | 업체 연결을 5초 끊었다 붙인다 | 그 뒤 문장이 **5초 당겨지지 않는다** |
| T4 | 중지·재연결·배포 교체가 **모두 일어난** 회의 | 어느 문장이든 오차 `[값]`ms 이내 |
| T5 | 5시간 회의 | 마지막 문장도 `[값]`ms 이내. **누적되지 않는다** |
| T6 | 캡처 공백이 있던 회의를 본다 | 공백 행의 길이가 **끊긴 실제 길이와 같다.** 어림값이 아니다 |

### S. 소리가 남는다

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| S1 | 5분 기록 | **한 epoch을 순서대로 이으면 재생된다** |
| S2 | 재생한 소리와 회의록을 대조 | **같은 시각에 같은 말** |
| S3 | 전사 업체를 죽인다 | **소리는 계속 쌓인다** |
| S4 | 저장을 실패시킨다 | **전사는 계속 나온다** |
| S5 | 보낸 바이트와 저장된 것을 비교 | **같다** |
| S6 | 같은 키로 PUT 두 번 | 거부되고 **checksum 대조로 성공 처리된다** |
| S7 | S3 키를 나열 | `1, 2, 10`이 **제 순서로** |
| S8 | 동의 없이 시작 | 막기로 한 것이 **전부 막힌다** |

### D. 잃지 않는다는 것을 증명한다

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| D1 | 조각을 보낸 직후 서버를 죽인다 | 브라우저가 **ACK 못 받은 조각을 재전송**한다 |
| D2 | 정상 종료한다 | 마지막 `chunk_seq`가 **서버가 받은 것과 일치**하고 봉인이 `complete` |
| D3 | 브라우저를 강제 종료한다 | 마지막 `chunk_seq`를 못 받아 **봉인이 `truncated`** |
| D4 | D3 회의를 PRO-32가 가져간다 | **잘렸다는 사실이 전달된다** |
| D5 | 옛 서버가 뒤늦게 쓰기를 시도한다 | **자기 세션에만 쓴다.** 새 세션은 안 건드려진다 |
| D6 | 배포 교체 뒤 회의록을 본다 | 직전까지의 **끝난 문장**이 남아 있다 |

### R. 끊겨도 이어진다

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| R1 | 업체 연결이 끊긴다 | 화면에 `[값]`초 이내로 보인다 |
| R2 | 복구된다 | 문장이 이어지고 **빈 구간과 마지막 지점**이 보인다 |
| R3 | R1 구간의 소리를 찾는다 | **S3에 있다.** 업체만 끊겼으므로 적재는 안 멈춘다 |
| R4 | R1 구간의 글을 찾는다 | **비어 있다.** 소리는 S3에 있어 나중에 다시 전사할 수 있다 |
| R5 | 5시간 넘게 기록 | 업체가 닫아도 **재연결이 받아** 세션이 안 끝난다. 이음매 1초가 빈다 |
| R6 | 아무도 안 돌아온다 | 회의가 **스스로 종료**되고 봉인까지 간다 |

### O. 관측된다

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| O1 | 정상 회의 | `chunk_seq` 구멍이 **0개** |
| O2 | 소켓을 끊었다 붙인다 | 구멍과 **그 시간 범위**가 나온다 |
| O3 | 업체를 느리게 만든다 | **"업체가 늦다"로 잡히고 구멍은 0** |
| O4 | 저장된 문장의 `tokens`를 본다 | **원본 토큰이 있다** (PRO-32가 쓴다) |

### G. 대역폭

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| G1 | 회의실 와이파이·LTE에서 1시간 기록 | 재전송 버퍼가 상한에 닿는 횟수 `[값]` 이하 |
| G2 | 셀룰러 1시간 회의의 데이터 소비를 잰다 | 약 119 MB. **제품이 감수할지 결정한다** |

**초안의 착수 관문(Opus 정확도)이 없어졌다.** 형식을 안 바꾸니 허가받을 것이 없다.
대신 대역폭이 새 관문이고, 통과 못 하면 `pcm_mulaw`를 먼저 잰다.

---

## 문제와 대안

### 🔴 문제 1 — 상행 266 kbps를 못 버티는 자리가 있나

**형식을 유지하면서 남은 유일한 큰 위험이다.** 초안의 🔴 문제 1·2(컨테이너 파싱·인코더 재시작
경계)는 원인이 사라져 함께 없어졌다.

| | 어떻게 | 대가 |
|---|---|---|
| **A** | 그대로 간다 (지금 안) | 단순. **혼잡한 회의실 와이파이·셀룰러에서 밀릴 수 있다** |
| **B** | `pcm_mulaw` 128 kbps | 절반. **바이트 오프셋 = 샘플이 유지된다.** 8비트가 화자 임베딩에 어떤지 모른다 |
| **C** | 브라우저 Opus로 되돌린다 | 34 kbps. **4절의 대가를 전부 다시 진다** |

**중단 기준** — **R1**에서 회의실 와이파이·LTE·혼잡 환경으로 재고, 지속 실패하면 **B를
먼저 잰다.** C는 마지막이다.

모바일 데이터도 같은 티켓에서 판단한다 — 셀룰러 1시간이 **119 MB**다. 이건 기술이 아니라
제품 결정이라 숫자를 먼저 낸다.

### 문제 3 — 브라우저 버퍼가 무한할 수 없다

ACK 안 온 조각을 들고 있다가 재전송하는데, **오래 끊기면 메모리가 찬다.**

지금 상한은 **96 KB**인데, PCM 266 kbps에서는 **2.9초**밖에 못 버틴다(Opus 32 kbps면 24초였다).
**형식을 유지하기로 한 순간 이 값은 반드시 올려야 한다.** 10 MB면 5분이고 브라우저에서 문제가 아니다.

> 〔미정〕 정확한 상한. 넘치면 **`upload` 공백으로 기록하고 버린다**가 기본이다.

### 문제 4 — 모바일에서 조용히 멈춘다

`visibilitychange` · 트랙 `mute`/`ended` · 장시간 무조각을 감지해 **`capture` 공백으로 기록**하는 것까지는 설계에 넣는다. **막을지 경고할지는 제품 질문**이다 → [질문 3](#질문-3--모바일에서-화면을-끄면-어떻게-되나)

---

## 먼저 답해야 하는 제품 질문

### 질문 1 — 동의를 어디까지 이번에 만드나 ★

| 게이트 | 무엇을 막나 | 사용자에게 하는 약속 |
|---|---|---|
| 마이크 | 아예 안 켠다 | "당신 소리를 안 듣는다" |
| 외부 전송 | 전사 업체로 안 보낸다 | "밖으로 안 나간다" |
| 보관 | 저장을 안 한다 | "안 남긴다" |

**보관만 막으면 동의 없이도 소리가 외부 업체로 나간다.** 그리고 **동의는 UI 표시가 아니라 서버가 외부 호출 직전에 검증하는 게이트**여야 한다.

**[PRO-32 질문 1](../PRO-32-화자-분리/prd.md#질문-1--소리를-외부에-보내는-동의를-어떻게-받나-)과 같은 결정의 일부다.**

### 질문 2 — `truncated` 회의를 어떻게 다루나

잘린 채 봉인된 회의를 **화자 분리까지 보낼지**, **사용자에게 먼저 알릴지**를 정해야 한다. 보내면 잘린 뒷부분이 회의록에 영영 없고, 안 보내면 앞부분의 화자도 못 얻는다.

### 질문 3 — 모바일에서 화면을 끄면 어떻게 되나

**브라우저가 조용히 멈춘다.** 지원하면 정상 경로이고, 안 하면 **미리 막고 알려야 한다.**

### 질문 4 — 중지 경계를 회의록에 보이나

자리 비운 시간은 회의 축에서 사라진다. **"여기서 끊었다"**를 행으로 표시할지는 별개다. 표시하면 정직하고, 안 하면 매끄럽다.

> **오차를 보일지는 이 질문에서 빠졌다.** `capture_samples`로 좌표가 정확해져 보일 값이 없다(6절).

---

## 실측 먼저

| # | 무엇을 재나 | 무엇이 갈리나 |
|---|---|---|
| M1 | **회의실 와이파이·LTE·혼잡 환경에서 266 kbps 상행이 유지되나.** 재전송 버퍼가 얼마나 자주 차나 | 🔴 문제 1의 **중단 기준** · 버퍼 상한 |
| M2 | 셀룰러 1시간 회의의 **실제 데이터 소비** | 제품 판단 (모바일 지원 범위) |
| M3 | 화면 잠금·백그라운드 동작 (브라우저별) | 문제 3의 지원 범위 |
| M4 | 업로드 각 단계에서 **강제 종료**해 누락이 절대 `complete`로 안 봉인되는지 | 8절 증명 |
| M5 | Soniox 언어 설정 조합별 **한영 혼용 보존** | `language_hints` |
| M6 | 끊김 표시 지연 · 확정 문장 지연 p50/p95 | 완료 기준의 `[값]` |

**착수 관문이 없어졌다.** 초안은 「Opus가 PCM만큼 정확한가」가 통과해야 시작할 수 있었는데,
**형식을 안 바꾸니 물을 것이 없다** — 오늘 돌고 있는 것이 PCM이다.

대신 M1이 나쁘게 나오면 `pcm_mulaw`를 먼저 잰다. 그것도 안 되면 그때 Opus를 다시 꺼낸다.

---

## 열린 것

| 무엇 | 언제 |
|---|---|
| 🔴 상행 266 kbps가 버티나 | M1 |
| ~~🔴 Soniox가 실시간보다 빠르게 먹나~~ | **2026-08-18 닫힘** — 되밀기를 안 하기로 해서 이 값이 필요 없어졌다 |
| ~~재연결 뒤 중복 토큰 폐기 기준~~ | **2026-08-18 닫힘** — 되밀기가 없으면 겹칠 토큰이 안 온다 |
| **업체 끊김이 얼마나 잦나** | `DEGRADED` 체류 시간 관측. 잦으면 되밀기를 다시 본다 |
| 발화가 안 끝난 채 크래시했을 때 **잃는 양** | 관측 뒤 — 크면 진행 중 발화 UPSERT 체크포인트(9절) |
| **한 발화 안에서 화자가 갈리는 비율** | PRO-32가 분리 결과를 낼 때 세면 된다 — 별도 실험이 없다(10절). 크면 `tokens`로 행을 쪼갠다 |
| ~~브라우저 재전송 버퍼 상한~~ | **2026-08-18 닫힘** — 10 MB(약 5분)로 두고 넘으면 앞에서 버린다. 실측으로 조인다 |
| 모바일 지원 범위 | M2 · M3 · **질문 3** |
| 완료 기준의 `[값]` | M1 · M6 |
| 세션 워치독 타임아웃 | 워치독 |
| 재연결 재시도 정책 (백오프·지터) | 중계 구현 |
| `truncated` 정책 | **질문 2** |
| **동의 게이트 범위** | **PRD 확정 전** |
| Soniox 동시 연결 상향 | 문의 — 지금 10이고, 동시 회의가 그만큼 될 때 |
| **서버 오디오 버퍼 상한 5 MB가 맞나** | 동시 회의 수 실측. 세션당 5 MB가 힙에 앉는다 |
| **오디오 보존 기간** | 수명주기 규칙을 걸기 전. 지금 켜면 무기한 쌓인다 |

**되돌리기 어려운 것** — 두 좌표축 · 조각 경계와 포맷 · 동의 이전에 처리한 데이터 · 토큰 보존 범위.

---

## 결정이 바뀐 자리

**초안에 있었는데 구현하면서 접은 것들이다.** 접은 이유가 남아 있어야 다음 사람이 같은 것을
다시 제안하지 않는다. 본문은 이미 결론으로 고쳐져 있고, 여기는 **왜 바뀌었나**만 시간순으로 적는다.

| 날짜 | 무엇을 | 왜 |
|---|---|---|
| 08-18 | **세대 펜싱(`generation`)을 통째로 철회** | 한 세션을 쓰는 사람이 처음부터 끝까지 하나다. 세션은 그 브라우저의 WebSocket 에 묶여 있고, 서버가 죽으면 브라우저는 **새 세션**을 연다 — 인계가 없으니 펜싱할 대상도 없다. V25 가 아직 운영에 안 올라가서 컬럼째로 걷어냈다 |
| 08-18 | **종료 훅을 추가** (spec 에 없던 것) | 30초 간격이면 최대 30초의 **소리**를 잃는데, 죽는 원인의 대부분이 배포다. `stop_grace_period: 30s` 가 이미 있어 SIGTERM 에 버퍼를 밀면 그 유실이 0 이 된다 — 간격을 30 → 10초로 줄이는 것보다 크다 |
| 08-18 | **`capture_state` 에서 `LOST` 제거** | 조각을 **안 보내고 있는 당사자**에게 「조각이 안 온다」고 말하는 구조였다. 보낼 수 있을 때는 필요 없고 필요할 때는 못 보낸다. 끊긴 사실은 조회의 `gaps[]` 가 길이까지 정확히 말한다. `DEGRADED` 는 반대라 남겼다 — **서버만 아는 것**이고, 안 알리면 사용자가 멀쩡한 녹음을 중단한다 |
| 08-18 | **되밀기 철회** | 되밀리는 동안에도 새 소리는 계속 온다. 업체가 실시간보다 빠르게 먹지 못하면 영원히 못 따라잡고 회의 끝까지 뒤처진다. 그 위험을 지던 이유는 「그 구간이 영영 사라진다」였는데 **S3 적재가 생기면서 없어졌다**. 잃는 것은 재연결 한 번당 1.4~16.1초다 |
| 08-18 | **선제 회전(290분) 제거** | 300분 상한에 닿으면 업체가 스트림을 닫고, 그것은 소켓이 죽은 것과 **같은 사건**이라 이미 있는 재연결이 받는다. 녹음이 5시간에 멈추지 않는다. 선제 회전이 사는 것은 이음매의 1초뿐이고, 그 값으로 소켓 둘을 동시에 드는 코드를 낼 이유가 없다 |
| 08-18 | **봉인 조건을 넷 → 둘로** | 「`chunk_seq` 가 연속인가」는 구멍을 보는 것인데 구멍은 `gaps[]` 가 말하고, 「오브젝트가 전부 `COMMITTED` 인가」는 PUT 성공 뒤에만 INSERT 하므로 항상 참이다. **봉인은 「끝까지 받았나」이지 「완벽한가」가 아니다** — 섞으면 구멍 하나로 `TRUNCATED` 가 되어 PRO-32 가 멀쩡한 회의를 잘린 것으로 읽는다 |

### 구현하면서 드러난 것

spec 에 없었는데 코드가 요구한 것들이다.

| 무엇 | |
|---|---|
| **업체 샘플레이트 정합** | APP-415 가 web 을 16 kHz 로 내렸는데 서버가 24 kHz 로 남아 있었다. 그대로 두면 업체가 다른 속도로 읽어 음정과 시각이 통째로 어긋난다 |
| **`final` 이벤트를 sealed 로** | 평평한 DTO 에 `@JsonInclude(NON_NULL)` 로는 「값이 `null`」과 「그 이벤트에 없음」을 못 가른다. `speakerLabel: null` 이 사라져 web 의 `z.strictObject` 가 거절한다 |
| **캡처 축의 원점이 0 이 아니다** | AudioWorklet 의 `currentFrame` 은 컨텍스트가 만들어진 뒤로 계속 오르는 값이라 세션의 첫 조각이 이미 큰 수를 싣고 온다. 원점을 안 잡으면 세션 길이가 그만큼 부풀려진다 |
| **재번호 전에 옛 유니크를 내려야 한다** | Postgres 는 비-deferrable 유니크를 **행마다** 검사한다. spec 의 SQL 그대로 돌리면 V25 가 실패한다 |
| **적재가 꺼져도 봉인 정보는 남겨야 한다** | 「소리를 안 남긴다」와 「어디까지 받았는지 모른다」는 다른 문제다. 적재가 꺼지면 `finalChunkSeq` 도 안 남던 것을 고쳤다 |

**손실 압축이 이 목록에서 빠졌다.** 원본을 남기기로 했기 때문이고, 그게 이번 번복의 핵심이다.

---

## 인프라 — PRO-32와 공유한다

**지금 없는 것만 적는다.** 이미 도는 것(EC2 · Docker Compose · PostgreSQL · Grafana Cloud
OTLP · SES)은 그대로 쓴다. **사람이 만들어야 하는 것**과 **코드가 만드는 것**을 갈라 둔다 —
앞은 티켓이 막히는 자리다.

| # | 무엇 | 누가 | 언제까지 | 상태 |
|---|---|---|---|---|
| 1 | **S3 버킷** | 사람 | 적재 착수 전 | ✅ `heymoa-audio` (2026-08-18) |
| 2 | **IAM 정책** (인스턴스 Role에 인라인) | 사람 | 〃 | ✅ `heymoa-s3-audio` |
| 3 | **Soniox API 키** | 사람 | Soniox 개정 착수 전 | ✅ |
| 4 | **pyannote API 키 + webhook 시크릿** | 사람 | PRO-32 조립 착수 전 | ✅ |
| 5 | ~~webhook 수신 경로 공개~~ | — | — | ✅ **할 일이 아니었다.** APP-422 가 edge 를 ALB 로 옮긴 뒤로 이미 열려 있다 |
| 6 | **ffmpeg를 이미지에 넣기** | 코드 | 〃 | ❌ |
| 7 | **수명주기 규칙** | 사람 | 보류 (2026-08-18) — 보존 기간이 제품 결정이다 | ⏸ |
| 8 | **임시 디스크 여유** | 사람 | 조립 착수 전 | ✅ 캐시를 지워 확보 (2026-08-18) |

**pyannote webhook 주소는 등록하는 것이 아니라 제출 요청의 `webhook` 파라미터로 매번 준다.**
벤더 쪽에 미리 등록할 것이 없고, 우리 쪽 수신 경로만 밖에서 닿으면 된다.

### 1. S3 버킷 — `heymoa-audio`

**2026-08-18에 만들었다.** 아래는 실제로 들어간 값이다(`get-bucket-*` 로 확인).

| 설정 | 값 | 왜 |
|---|---|---|
| 리전 | **서버와 같은 리전** | 교차 리전 전송은 느리고 돈이 든다 |
| 퍼블릭 접근 | **전부 차단** | 브라우저가 S3를 직접 안 부른다. pyannote는 **presigned URL**로 받는다 |
| 버전 관리 | **끈다** | 조건부 PUT(`If-None-Match: *`)이 불변을 보장한다. 버전이 겹치면 오히려 헷갈린다 |
| 암호화 | **SSE-S3** + 버킷 키 | 회의 음성이다. KMS는 요청마다 과금인데 우리 규모에 이득이 없다 |
| 객체 소유권 | **BucketOwnerEnforced** (ACL 끔) | 권한 판단 경로를 IAM 하나로 둔다 |
| 버킷 정책 | **TLS 강제 Deny 하나** | 비암호화 전송을 막는다. 프라이빗 버킷에 거의 항상 맞는 유일한 정책이다 |
| CORS | **불필요** | 브라우저가 안 부른다 |

```
notes/{noteId}/sessions/{sessionId}/{objectSeq:000000}.pcm
notes/{noteId}/merged/{jobId}.flac                    ← 객체 태그 kind=merged
```

**`notes/{noteId}/` 하나가 삭제 뿌리다.** 노트를 지울 때 그 접두어만 쓸면 되고, **나중에
무엇을 더 넣어도 삭제가 자동으로 따라온다.** 이 성질이 아래 태그 결정의 이유다.

| | |
|---|---|
| **패딩 6자리** | S3 나열이 문자열 순서라 `10`이 `9`보다 앞에 온다. 6자리면 100만 개 = 8,300시간이라 한 세션이 절대 못 넘는다 |
| **`.pcm` 확장자** | S3가 쓰지는 않지만 콘솔에서 사람이 보고 안다 |
| **세대 구분자 없음** | 세션당 쓰는 사람이 하나뿐이라 같은 키를 둘이 쓸 일이 없다. 조건부 PUT은 남긴다 — **412가 나면 그게 곧 버그 신호다** |
| **`kind=merged` 태그** | 수명주기 필터의 `Prefix`는 **순수 접두어 매칭**이라 `notes/*/merged/` 같은 중간 와일드카드를 못 쓴다. 합본만 만료시키려면 태그여야 한다 |

#### 수명주기 — **아직 안 걸었다. APP-419 전까지**

지금 버킷에 아무것도 안 올라간다. 적재 코드가 없으므로 **규칙이 지킬 대상이 없다.**

| 규칙 | 필터 | 언제 |
|---|---|---|
| 미완료 멀티파트 1일 뒤 정리 | 없음(버킷 전체) | **조립 착수 전** |
| 합본 7일 뒤 만료 | `Tag: kind=merged` | 〃 — 태그를 붙이는 코드가 그때 생긴다 |
| 조각 | — | **안 만든다** |

**미완료 멀티파트가 실제로 생긴다.** 30초 조각은 멀티파트를 안 쓰지만 **합본 FLAC(시간당
60 MB)은 SDK가 자동으로 멀티파트로 올린다.** 조립 중 컨테이너가 죽으면 조각난 업로드가 남고,
그건 **콘솔에 안 보이면서 과금된다.**

합본은 **재생성 가능하다**(조각이 원본). 잡을 재시도하면 새 `jobId`로 새 파일이 생겨 옛 것은
아무도 안 읽는다.

**조각에 보존 기간이 아직 없다**(질문 1·동의 게이트와 함께 정한다). **잘못 지우는 것이 안
지우는 것보다 나쁘다.** 다만 **버킷을 만드는 순간 시계가 돈다** — 적재를 켜기 전까지는
지우는 방법을 정해야 한다.

**스토리지 클래스 전환은 안 한다.** 조각은 조립 뒤 거의 안 읽혀 Standard-IA가 솔깃한데,
IA는 최소 30일 과금과 검색 비용이 붙는다. 월 $0.4 수준에서 아낄 것이 없다.

**노트를 지우면 오디오도 지워야 한다.** DB는 CASCADE가 있지만 S3는 없다 — 삭제 연쇄를 적재
티켓이 같이 만든다.

용량은 문제가 아니다. PCM 16 kHz mono가 **시간당 115 MB**, FLAC 합본이 **시간당 약 60 MB**라
월 100시간이면 조각 11.5 GB + 합본 6 GB ≈ **월 $0.4** 수준이다.

### 2. IAM — `heymoa-s3-audio`

**SES와 같은 방식이다** — 인스턴스 Role(`heymoa-ec2-role`)에 인라인 정책을 하나 더 단다.
자격증명을 compose에 넣지 않는다.

| 액션 | 리소스 | 왜 |
|---|---|---|
| `s3:PutObject` | `arn:aws:s3:::heymoa-audio/*` | 조각 적재 |
| **`s3:PutObjectTagging`** | 〃 | 업로드할 때 `x-amz-tagging` 헤더로 태그를 같이 보내려면 **`PutObject`만으로 부족하다.** 둘 다 있어야 한다 |
| `s3:GetObject` | 〃 | 조립이 읽고, presigned URL도 이 권한을 위임한다 |
| `s3:DeleteObject` | 〃 | 노트 삭제 연쇄 |
| `s3:ListBucket` | `arn:aws:s3:::heymoa-audio` | 삭제할 때 접두어를 나열한다. **버킷 ARN에 걸린다**(`/*` 없음) |

**`s3:GetObjectTagging`은 안 넣었다.** 태그는 올릴 때 붙이고 수명주기 평가는 S3가 하므로
앱이 읽을 일이 없다. 콘솔에서 태그를 확인하고 싶을 때만 아쉽다.

**2026-08-18에 인스턴스에서 왕복을 확인했다** — `PutObject`(태그 포함) · `GetObject` ·
`DeleteObject` · `ListBucket` 전부 통과.

**조건부 PUT에 별도 권한이 필요 없다** — `If-None-Match`는 요청 헤더다. presigned URL 서명도
같은 Role의 임시 자격증명으로 하는데, **그 자격증명이 만료되면 서명한 URL도 함께 죽으므로
유효 기간을 자격증명 수명보다 짧게** 잡는다.

### 3·4. 벤더 키

`compose.yml`의 환경 변수다. **`ELEVENLABS_API_KEY` 가 있던 자리를 그대로 쓴다** — 그 키는
APP-417 에서 코드와 함께 지웠다.

```yaml
SONIOX_API_KEY:          ${SONIOX_API_KEY:?SONIOX_API_KEY is required}
PYANNOTE_API_KEY:        ${PYANNOTE_API_KEY:-}
PYANNOTE_WEBHOOK_SECRET: ${PYANNOTE_WEBHOOK_SECRET:-}
AUDIO_S3_BUCKET:         ${AUDIO_S3_BUCKET:-}
```

**pyannote 쪽 둘은 기본값을 비워 둔다** — PRO-32의 분기점(Soniox 자체 분리 비교) 결과에 따라
아예 안 쓸 수 있다. **`SONIOX_API_KEY`는 필수다** — 없으면 전사가 아예 안 되므로 기동 때
알아야 한다.

### 5. webhook 수신 경로 — 이미 열려 있다

**초안이 「보안 그룹에 막혀 있다」고 썼는데 그것은 틀렸다.** edge 가 EC2 의 nginx·certbot 이던
시절 이야기고, **APP-422 가 ALB + ACM 으로 옮긴 뒤로 경로가 이미 공개다.** (2026-08-18 실측)

```
heymoa-alb (internet-facing) :443 HTTPS
  └ default rule → forward → heymoa-app-tg :8080     ← 경로 조건이 없다. 전부 넘어간다
```

리스너 규칙도, 보안 그룹도, 새 리소스도 **필요 없다.** 초안이 A/B/C 로 재던 선택지 자체가
사라졌다 — A 는 이미 되어 있고 B 는 애초에 권하지 않았다.

**C(폴링만)를 버리는 것은 아니다.** 워치독 조회 복구는 그대로 남는다 — webhook 은 빠른
경로이고 조회는 **그것이 유실됐을 때의 바닥**이다. 둘 중 하나만 두면 결과 보존 24시간 안에
못 받는 경우가 생긴다.

남는 것은 **앱 안의 일**이라 인프라 승인이 필요 없다.

| | |
|---|---|
| 인증 예외 | Spring Security 에서 그 경로만 인증 없이 통과. JWT 가 없는 요청이다 |
| **서명 검증이 유일한 문지기** | 경로가 공개라 아무나 POST 할 수 있다 |
| raw body | Jackson 이 파싱한 뒤 다시 직렬화하면 바이트가 달라져 서명이 안 맞는다 |
| 재전송 방어 | `X-Request-Timestamp` 가 오래되면 거절 |

**webhook 주소는 등록하는 값이 아니라 제출 요청 본문의 `webhook` 필드다.** 잡마다 바꿀 수 있다.

### 6·7. ffmpeg와 임시 디스크

**ffmpeg를 서버 이미지에 넣는다** — 조립(PRO-32)이 FLAC 인코딩에 쓴다. 이미지가 약
100~150 MB 늘고 ffmpeg는 CVE가 잦지만, **입력이 우리가 만든 PCM뿐**이라 노출은 작다.

> **PCM으로 가면서 ffmpeg 의존이 줄었다.** 초안은 컨테이너 remux와 재인코딩 판정에 썼는데
> 지금은 **마지막 FLAC 인코딩 한 번**뿐이다.

조립이 EC2 디스크를 쓴다. **root 볼륨이 차면 API도 멈춘다** — 조립만 실패하는 게 아니다.

```
필요량 ≈ 동시 실행 수 × 회의 시간당 약 290 MB
```

#### 🔴 2026-08-18 실측 — 여유가 없다

```
/dev/root   19G   14G 사용   5.1G 남음   (73%)      gp3 20 GiB

/home                 3.6G
Docker Build Cache    3.9G   ← 3.2G 가 회수 가능
Docker Images         1.2G
```

**지금 당장 도는 데는 문제가 없지만 여유가 없다.** ffmpeg가 이미지에 들어가면 100~150 MB가
더 붙고, 빌드 캐시는 빌드할 때마다 다시 쌓인다.

| 언제 | 무엇 |
|---|---|
| 아무 때나 | `sudo docker builder prune -f` — **3.2 GB 회수.** 쓰레기다 |
| **조립 착수 전** | 볼륨을 키우거나(20 → 30 GiB) **별도 볼륨을 붙여** `/var/tmp/heymoa-assembly` 로 마운트 |

전용 디렉터리를 쓰고 root와 섞지 않는다. 성공·실패 모두 작업 후 삭제하고 워치독이 고아
디렉터리도 치운다. **캐시 정리는 임시방편이다** — 별도 볼륨이 답이다.

### 배포 유예 — 조립이 잘린다

`compose.yml`이 `stop_grace_period: 30s`, Spring이 graceful shutdown 20초다. **조립이 그보다
길면 반드시 중단된다.** 인프라를 바꾸는 게 아니라 **설계로 푼다** — 외부 작업 전에 잡 lease를
영속화하고 워치독이 재개한다. 유예를 늘리는 것은 답이 아니다. 배포가 그만큼 느려지고 긴 회의는
어차피 넘긴다.

### 실행 순서 — 무엇이 무엇을 막나

**전부 먼저 할 필요가 없다.** 착수를 막는 것과 아직 먼 것이 갈린다. 각 단계는 **그 이슈에
착수하기 전**에 끝나 있으면 된다.

```mermaid
flowchart LR
    S0["0. S3 버킷 · IAM<br/>EBS 여유 확인"] --> A416["APP-416<br/>적재"]
    S1["1. Soniox 키"] --> A417["APP-417<br/>전사·봉인"]
    A416 --> A417
    S2["2. pyannote 키<br/>webhook 경로 공개 (A)<br/>ffmpeg · 전용 볼륨"] --> A419["APP-419<br/>조립·제출"]
    A417 --> A419
    S3["3. RDS 스냅샷"] --> V25["V25 적용"]

    style S2 fill:#fbeef1,stroke:#b06a7e
    style V25 fill:#fff6e0,stroke:#b58b00
```

| 단계 | 무엇 | 무엇을 막나 | 무게 |
|---|---|---|---|
| **0** | S3 버킷 + IAM 인라인 정책 + `AUDIO_S3_BUCKET` · **EBS 여유 확인** | APP-416 | 콘솔 |
| **1** | Soniox 계정·키 (`SONIOX_API_KEY`) | APP-417 | 콘솔 |
| **2** | pyannote 키·시크릿 · **webhook 경로 공개(A)** · ffmpeg 이미지 · 전용 볼륨 | APP-419 | **새 리소스** |
| **3** | RDS 스냅샷 | V25 적용 | 명령 하나 |

**0과 1은 지금 해 두면 코드와 병렬로 간다.** 2는 APP-419 착수 때 한 번에 묶는 편이 낫다 —
넷이 같은 맥락이라 흩어 놓으면 무엇이 왜 필요했는지가 흐려진다.

#### 각 단계에서 무엇을 보고 됐다고 하나

| | 확인 |
|---|---|
| **0** | EC2에서 `aws s3 ls s3://heymoa-audio` 가 **권한 오류 없이** 돈다. 빈 목록이 정상이다 |
| **0** | `df -h` 로 root 볼륨 여유. **회의 시간당 약 290 MB × 동시 실행 수**를 감당하나 |
| **1** | 앱이 `SONIOX_API_KEY` 없이 뜨면 **기동에 실패해야 한다** — 필수 변수다 |
| **2** | 밖에서 webhook 경로에 POST가 닿는다. **서명 없는 요청은 401**로 떨어진다 |
| **2** | 컨테이너 안에서 `ffmpeg -version` |
| **3** | 스냅샷을 **복원해 V25를 먼저 돌려 본다.** 체크섬이 굳으면 파일을 못 고친다 |

#### 되돌리는 법

| | |
|---|---|
| S3 버킷 | 비우고 지운다. 조각이 쌓이기 시작한 뒤면 **삭제 규칙을 먼저 정한다** |
| IAM 인라인 정책 | 떼면 즉시 막힌다. 코드가 먼저 죽는다 |
| webhook 공개 경로 | 리스너 규칙을 내린다. **폴링이 바닥으로 남아 있어 결과는 계속 들어온다** |
| V25 | 마이그레이션 파일 주석의 역산 SQL. Flyway 커뮤니티판에 undo가 없다 |

#### ⚠️ 버킷을 만드는 순간 시계가 돈다

**보존 기간이 아직 없다**(위). 버킷을 만들고 적재가 돌기 시작하면 **지우는 방법을 안 정한 채
회의 음성이 쌓인다.** 용량과 돈은 문제가 아니지만(월 $0.4 수준) **개인정보가 무기한 남는 것은
제품 질문이다.**

0단계를 지금 하더라도 **APP-416이 실제로 적재를 시작하기 전까지는 보존 기간을 정해야 한다.**
버킷 생성과 적재 시작 사이가 그 유예다.

### 안 필요한 것

확인해 두면 나중에 다시 안 묻는다.

| | 왜 |
|---|---|
| **SQS·Lambda** | 잡 행 + 워치독으로 충분하다. 되돌릴 신호는 [PRO-32 PRD](../PRO-32-화자-분리/prd.md#서버냐-lambda냐--장단점)에 |
| **CloudFront** · **S3 CORS** | 브라우저가 S3를 직접 안 부른다 |
| **Redis** | 큐도 캐시도 안 쓴다 |
| **별도 워커 인스턴스** | 같은 서버가 한다. 「되돌릴 신호」를 밟으면 그때 |
| **전용 VPC 엔드포인트** | **이미 있다**(`vpce-0881f772011e57dd1`) — 아래 |

### ⚠️ S3 게이트웨이 엔드포인트가 앱 서브넷에 안 걸려 있다

**2026-08-18 실측.** 엔드포인트는 이미 있는데 라우트 테이블이 어긋난다.

```
엔드포인트가 걸린 곳   rtb-01713391…, rtb-009d23f8…   ← private 서브넷 (RDS 쪽)
앱 인스턴스의 서브넷   rtb-0c40256d…                  ← 없다
```

**앱의 S3 트래픽은 인터넷 게이트웨이로 나간다.** 고치는 것은 엔드포인트에 앱 라우트 테이블을
**추가**하는 것 하나이고 무료·무중단이다.

**다만 이득이 크지 않다.** 같은 리전 EC2→S3는 IGW로 나가도 전송비가 0이고(NAT가 없어 절감할
것도 없다), 얻는 것은 트래픽이 공용 인터넷을 안 탄다는 것과 나중에 버킷 정책을
`aws:sourceVpce` 로 조일 수 있다는 것뿐이다. **공짜라 안 할 이유가 없는 정도**지 급하지 않다.

### 인프라에서 확인 못 한 것

| 무엇 | 누가 |
|---|---|
| **보존 기간** | 동의 게이트 결정과 함께. **제품 질문이다** |
| 동시 실행 상한 · 임시 디스크 상한 | PRO-32 실측 |
| **동시 조립 상한을 몇으로 두나** | 디스크 여유가 정한다. 실측이 5.1 GB 였다 |
| Soniox 동시 연결 10 / 분당 100이 충분한가 | 사용량을 보고 상향 문의 |

---

## 일의 덩어리 — 여기서 이슈를 자른다

**2026-08-17에 Linear 이슈 다섯을 만들었다** — `APP-414`~`APP-418`. 아래 문단 하나가
이슈 하나이고, 각 이슈의 설계는 [`spec/APP-N/spec.md`](spec/)에 있다.

### 어떤 크기로 자르나

**기능 단위다.** 「소리를 만든다」·「남기고 글로 만든다」·「보여준다」처럼 한 사람이 한 흐름을
끝낼 수 있는 덩어리로 자른다. 파일이나 계층으로 자르지 않는다 — 마이그레이션 따로, 펜싱 따로,
계약 따로 두면 **셋이 다 병합돼야 아무것도 안 도는** 이슈 세 개가 된다.

일부러 합친 자리를 적어 둔다.

| 합친 것 | 왜 |
|---|---|
| 마이그레이션 + STOMP 계약 → **①** | 계약이 새 컬럼을 참조한다 |
| 조각 통과 + 파싱 + S3 적재 + 공백 판정 → **④** | **공백은 적재 결과로만 판정된다.** `chunk_seq` 연속성을 보는 코드가 곧 적재 코드다 |
| Soniox 개정 + 봉인 → **⑤** | 봉인이 마지막 `chunk_seq`와 세션 종료를 함께 읽는다 |

### 조사를 이슈로 안 자른다

초안은 실측 둘(대역폭·모바일 범위)을 별도 이슈로 뒀는데, **만들면서 재는 것이 자연스러워
②에 합쳤다.** 잴 것 자체는 안 없어졌다.

| 무엇 | 어디서 |
|---|---|
| **회의실 와이파이·LTE에서 266 kbps 상행이 버티나** · 재전송 버퍼가 차는 빈도 → 상한 값 | ② |
| **모바일·백그라운드** — 화면을 끄면 워크릿이 멈추는 조건, 16 kHz `AudioContext`를 못 여는 기기 | ② |

**대역폭은 관문이 아니다.** 나쁘면 형식을 바꾸는 게 아니라 `pcm_mulaw` 128 kbps로 내리거나
모바일 지원 범위를 좁힌다(질문 3).

### 구현

| | 이슈 | 무엇 | 안에 무엇이 들어가나 |
|---|---|---|---|
| **①** | [**APP-414**](spec/APP-414/spec.md) | **데이터 모델과 계약** | 신설 1 테이블(`audio_objects`) + 확장 3 + **기존 데이터 좌표 재구성**(Flyway `V25` · 배포 직전 스냅샷) · **STOMP 계약 개정**(`chunk_seq`·`captureSamples`·ACK·`capture_state`) · `GET /transcript` 개정 — §9 |
| **②** | [**APP-415**](spec/APP-415/spec.md) | **소리를 만든다** · web | **샘플레이트 16 kHz** · 워크릿 20 ms와 배치 100 ms 정렬 · `chunk_seq` + **`captureSamples`** · **ACK 재전송 버퍼**(96 KB → 상향) — §4 |
| **③** | [**APP-416**](spec/APP-416/spec.md) | **남기고 글로 만든다** · server | 조각 통과 · **바이트로 샘플 수 확정** · 30초 **또는 캡처 점프**에서 조건부 `PutObject` + **ACK** · **공백 유도**(겹침 허용) |
| **④** | [**APP-417**](spec/APP-417/spec.md) | **Soniox 개정과 봉인** · server | **`pcm_s16le` 명시** + 한영 혼용 + `enable_endpoint_detection` · **발화 단위 저장** · **회의 축 원점** · 마지막 `chunk_seq`로 **봉인** · 워치독 |
| **⑤** | [**APP-418**](spec/APP-418/spec.md) | **회의록을 보여준다** · web | `withContinuousTimeline` 폐기 · 서버 좌표 · **공백 행·봉인 상태·화자 이름** — §13 |

착수 전에 짚어야 하는 것 하나 — **APP-417의 `enable_endpoint_detection`이 화자 분리 정확도를
낮출 수 있다.** PRO-32의 pyannote 매핑([APP-420](../PRO-32-화자-분리/spec/APP-420/spec.md))과
**함께 봐야 한다.**

**②가 초안보다 훨씬 작아졌다.** `MediaRecorder` 전환·인코더 재시작 대응이 통째로 빠지고
**상수 변경과 재전송 버퍼만** 남았다.

### 이슈로 못 자른 것

| 무엇 | 왜 |
|---|---|
| **동의 게이트** | **질문 1**(범위)이 안 닫혔다. PRO-32 질문 1과 **같은 결정**이고, **소리를 pyannote로 보내기로 확정**됐으므로 범위가 안 줄어든다 |

### 순서

```mermaid
flowchart TD
    T1["① APP-414<br/>데이터 모델과 STOMP 계약"]
    T2["② APP-415<br/>PCM 캡처와 재전송 버퍼 · web"]
    T3["③ APP-416<br/>S3 적재와 공백 판정 · server"]
    T4["④ APP-417<br/>Soniox 전사와 봉인 · server"]
    T5["⑤ APP-418<br/>회의록 화면 개편 · web"]
    P32["PRO-32 · APP-419<br/>합본 조립과 제출"]

    T1 ==> T2
    T1 ==> T3
    T1 ==> T5
    T3 ==> T4
    T3 --> T5
    T4 ==>|"봉인이 PRO-32의 입력"| P32
    T4 -.->|"endpoint detection 충돌"| P32

    style T1 fill:#fee,stroke:#c00,stroke-width:3px
    style P32 fill:#eef,stroke:#66f
```

**관문은 ①(계약)이다.** 초안은 실측이 관문이었는데, 형식을 안 바꾸니 실측이 ②에 흡수되고
계약이 앞을 막는다.

### 지금 착수할 수 있는 것

**①만 된다.** 나머지 넷이 계약을 기다린다.

구현은 ①이 열려야 한다. codex 4회차의 P0 다섯 중 **둘이 형식 유지로 사라졌다** — 끊긴 epoch
조립 보장과 `epoch_end` 생산자는 **성립 자체를 안 한다.** 남은 셋은 봉인 불변성 · 회의 축
관측 계약 · 펜싱 원자성이고, §9가 뒤 둘을 이미 정했다.

### 프로토타입은 이미 돌렸다

`heymoa-web`에 목(MSW)만으로 도는 화면을 먼저 만들어 봤다. **버린 코드**이고 병합하지 않았다.
거기서 뒤집힌 것이 이 PRD에 이미 들어와 있다.

| 처음 정한 것 | 실제로 보니 | 어디에 반영됐나 |
|---|---|---|
| 공백을 `audioRetained` 하나로 **둘**로 가른다 | 사용자가 스스로 멈춘 9분이 **「소리가 없습니다」로 사고처럼 읽혔다** | §13 — 「중지했습니다」를 더해 **셋**으로 |
| 오차를 공백 행에 **항상** 보인다 | 14초 공백의 **`±0.1초`가 소음**이었다 | §13 — 1초 이상만 → 그다음 **아예 없앴다**(6절) |
| 절대 시각을 **항상** 보인다 | 「**09:10에 멈추고 09:10에 재개**했습니다」가 나왔다 | §13 — 두 끝이 같은 분이면 숨긴다 |
| 응답 하나로 화면이 다 그려진다 | **절대 시각이 없어서 못 그렸다** | §9 — `recording.startedAt` · `gaps[].startedAt`·`endedAt` 추가 |
| 종료된 회의도 `TranscriptView`가 그린다 | **아카이브(`NoteArchive`)가 그린다** — 공백을 거기 안 넣으면 정작 볼 사람이 못 본다 | §13 |
| 사람을 연결하면 화면에 반영된다 | **전사 행이 라벨로 남았다** — 매핑이 화면에서 증발했다 | §13 — `label → assignedName`을 풀어 그린다 |

확인된 것도 적어 둔다 — **20분 공백은 접지 않아도 읽힌다.** 점선 행 하나가 화면을 지배하지
않았고, 접었다면 다시 「연속인 줄」로 읽혔을 것이다.

목으로는 **원리적으로 못 보는 것**도 갈라 둔다. 좌표가 실제로 맞는지(목이 정답을 만들어 준다),
공백 판정이 맞는지, 20분 공백이 실제로 흔한지, 화자 정확도 — 넷 다 실측의 몫이다.

# APP-417 — STT 업체 Soniox 전환과 봉인

> [PRO-31 실시간 전사](../../prd.md) · 담당 heymoa-server · 선행 [APP-416](../APP-416/spec.md)(적재)
> · 세부 구조는 [architecture.md](architecture.md)

**저장 단위가 바뀐다.** 지금은 업체가 주는 대로 저장하는데, 이제 **토큰은 실시간 단위이고
발화가 저장 단위**다. 그리고 이 이슈가 **봉인을 찍어 [PRO-32](../../../PRO-32-화자-분리/prd.md)를 연다.**

## 정한 것

| 무엇 | 어떻게 | 왜 |
|---|---|---|
| **`audio_format`을 명시한다** | `pcm_s16le` | `auto`는 **컨테이너 헤더로만** 판별한다. PCM에 헤더가 없다 |
| **실시간 화자 분리를 안 켠다** | `enable_speaker_diarization: false` | 화자는 PRO-32가 회의 뒤에 채운다 |
| **`is_final`과 `<end>`를 가른다** | 내구성 vs 묶는 단위 | 같은 것으로 보면 **저장 구조가 틀어진다** |
| **비확정은 저장 안 한다** | 메모리에서 교체 | 값이 바뀔 때마다 UPDATE가 나가고 **어느 것도 최종이 아니다** |
| **발화 하나 = 행 하나** | `<end>`에서 INSERT | 토큰마다 저장할 이유가 없다 |
| **`tokens`는 jsonb** | 별도 표 안 만든다 | 발화 행 안에 있으면 **한 번에 같이 온다** |
| **재연결 중복 토큰을 버린다** | 마지막 저장 위치보다 앞서 끝나면 폐기 | 없으면 같은 문장이 두 번 들어간다 |
| **300분을 회전으로 넘긴다** | 미리 열고 갈아탄다 | 상한 상향이 **불가**다 |
| **되밀기를 안 한다** | 새 스트림은 「지금」부터 듣는다 | **소리가 S3 에 남아 다시 전사할 수 있다** (2026-08-18 철회) |

## Soniox 설정

> 조사일 2026-08-17. [WebSocket API](https://soniox.com/docs/api-reference/stt/websocket-api) ·
> [발화 경계](https://soniox.com/docs/stt/rt/endpoint-detection) ·
> [한도](https://soniox.com/docs/stt/rt/limits-and-quotas)

| 설정 | 값 |
|---|---|
| `audio_format` | **`"pcm_s16le"`** |
| `sample_rate` · `num_channels` | `16000` · `1` — **세션 열에서 읽는다.** 상수로 박지 않는다 |
| `model` | 실시간 모델 (예: `stt-rt-v5`) 〔버전 미정〕 |
| `language_hints` | **한영 혼용은 둘 다 넣는다** |
| `enable_language_identification` | `true` |
| `enable_endpoint_detection` | **`true`** — 켜야 `<end>`가 나온다 |
| `enable_speaker_diarization` | **`false`** |

⚠️ **`enable_endpoint_detection`이 화자 분리 정확도를 낮출 수 있다.** 발화 경계가 침묵에서
나는데 화자 전환이 침묵과 겹치지 않으면 한 발화에 두 사람이 들어간다.
[APP-420](../../../PRO-32-화자-분리/spec/APP-420/spec.md)과 **함께 봐야 한다.**

## `is_final`과 `<end>`는 다른 질문이다

| | 무엇을 답하나 |
|---|---|
| `is_final` | **이 토큰은 안 바뀐다** — 내구성 |
| `<end>` | **여기가 발화 끝이다** — 묶는 단위 |

```
확정      "오늘 배포"
비확정            " 일정을"      ← 다음 응답에서 통째로 바뀔 수 있다
화면      "오늘 배포 일정을"
저장      "오늘 배포"만 메모리에 · DB 아직 없음
```

세션마다 서버가 드는 상태는 둘뿐이다.

```
confirmed : 확정 토큰 목록   (누적)
partial   : 비확정 토큰 목록 (통째로 교체)

화면으로 나가는 것 = confirmed + partial
<end> 가 오면    = confirmed 를 발화 하나로 INSERT, 둘 다 비운다
```

| `transcript_segments` 열 | 어디서 |
|---|---|
| `text` | 확정 토큰을 이어 붙인 것 |
| `started_at_ms` · `ended_at_ms` | **첫 토큰의 시작**과 **마지막 토큰의 끝** — 회의 축 |
| `tokens` | 토큰 원본 그대로 (단어별 시각 · `confidence`) |
| `speaker_label` | `NULL`. PRO-32가 채운다 |

**`tokens`를 별도 표로 만들지 않는다.** 행마다 토큰 수십 개를 쓰면 쓰기가 그만큼 늘고
읽을 때 조립해야 한다. 발화 행 안의 jsonb면 한 번에 같이 온다.

## 좌표 — `start_ms`가 스트림마다 0부터다

> **재연결로 스트림이 바뀌면 같은 값이 반복된다.**

그래서 **그 스트림이 회의 축 어디서 시작했는지를 함께 들고** 있어야 한다.

```
회의 축 ms = 스트림의 회의 축 원점 + token.start_ms
스트림 원점 = session.note_offset_ms + (그 스트림이 시작한 캡처 샘플) × 1000 / sample_rate
```

`total_audio_proc_ms`는 **지연 관측용이지 좌표가 아니다.**
`final_audio_proc_ms`는 확정 토큰이 어디까지 나왔는지다 — 체크포인트를 넣게 되면 이 값이 기준.

## 300분 회전

| 한도 | 값 | 상향 |
|---|---|---|
| 동시 연결 | 10 | 콘솔에서 요청 가능 |
| 분당 요청 | 100 | 콘솔에서 요청 가능 |
| **스트림 최대** | **300분** | **불가** |

**상한이 가까워지면 새 스트림을 미리 열고 갈아탄다.** 끊겨서 여는 것과 **같은 경로**라
새로 만들 것이 없다 — 재연결 로직 하나가 둘을 다 처리한다.

여유를 둔다: 290분에 새 스트림을 열고, 다음 `<end>`에서 갈아탄다. 발화 중간에 자르지 않는다.

## 봉인 — 이 이슈가 찍는다

```mermaid
flowchart LR
    A["기록 중"] -->|"stop.finalChunkSeq 도달<br/>+ chunk_seq 연속<br/>+ 오브젝트 전부 COMMITTED"| B["COMPLETE"]
    A -->|"워치독이 닫음"| C["TRUNCATED"]
    B --> D["PRO-32 진행"]
    C --> D

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef bad fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    class B ok
    class C bad
```

| 상태 | 언제 | PRO-32가 |
|---|---|---|
| `COMPLETE` | 셋 다 참 | 그대로 진행 |
| `TRUNCATED` | 워치독이 닫았다 | **진행하되 잘렸음을 표시** 〔정책 미정〕 |

**「미커밋 조각 0개」로는 부족하다.** 브라우저가 마지막 조각을 보내기 전에 죽으면 **행조차
안 생긴다.** `finalChunkSeq`가 그 구멍을 막는다 — 브라우저가 「내가 421번까지 보냈다」고
말하고 서버가 대조한다.

**총 샘플 수는 안 받는다.** 서버가 바이트를 세면 되고, 브라우저에게 물으면 추측이 계약으로 굳는다.

워치독은 `last_chunk_at`을 읽는다. 상세는 [architecture.md](architecture.md#워치독).

## 업체가 끊겼을 때

```mermaid
sequenceDiagram
    participant W as web
    participant S as server
    participant X as Soniox
    W->>S: 조각 (계속 온다)
    S->>S: 버퍼 · S3 적재 (안 멈춘다)
    S-xX: 끊김
    S->>W: capture_state DEGRADED
    S->>X: 재연결 (지금부터 듣는다)
    X-->>S: 토큰
    S->>W: capture_state LIVE
```

**소리는 안 끊긴다.** 끊긴 것은 글뿐이고, 그 구간은 [기록하지 않는다](../APP-416/spec.md#업체가-죽은-구간은-기록하지-않는다).

### 되밀기를 안 한다 (2026-08-18 철회)

초안은 버퍼의 바이트를 새 스트림에 다시 밀어 넣어 그 구간을 메우려 했다.

**되밀리는 동안에도 새 소리는 계속 온다.** 업체가 실시간보다 빠르게 먹지 못하면 영원히 못
따라잡고, 회의 끝까지 뒤처진 채로 간다 — 자막이 계속 늦게 뜬다. **지금보다 나빠질 수 있다.**

그 위험을 지던 이유는 「그 구간이 영영 사라진다」였는데, [APP-416](../APP-416/spec.md) 이
소리를 S3 에 남기면서 **없어졌다.** 필요하면 나중에 그 구간만 다시 전사하면 된다.

잃는 것은 재연결 한 번당 **1.4~16.1초**(APP-265 관측)이고, 재연결 자체가 드물다.
`lastSavedEndMs` 중복 폐기도 같이 사라진다 — 겹칠 토큰이 안 온다.

## 하는 것

1. ElevenLabs → Soniox 클라이언트 교체 (`pcm_s16le` · 세션 열에서 레이트 읽기)
2. `confirmed`/`partial` 2상태 누적기 + `<end>`에서 발화 INSERT
3. `tokens` jsonb 저장
4. 스트림 원점 관리 + 회의 축 변환
5. 290분 선제 회전
6. 봉인 판정 (`COMPLETE`/`TRUNCATED`) + 워치독

## 안 하는 것

- **공급자 추상화** — Soniox에 붙여 짜고 바꿀 때 고친다. 지금 인터페이스를 만들면 **구현이 하나뿐인 인터페이스**가 된다
- **확정 토큰 저널** — 소리가 S3에 남아 다시 전사할 수 있다
- **실시간 화자 분리** — PRO-32가 회의 뒤에
- **`is_final=false` 저장** — 위
- **업체 끊김 구간 기록** — [APP-416](../APP-416/spec.md)
- **되밀기** — 위
- **`capture_state` 발행** — [APP-416](../APP-416/spec.md) 이 이미 재연결 경로에서 보낸다
- **`final` 이벤트 개정** — APP-416 이 이미 했다

## 다 됐다고 판단하는 기준

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| D1 | `<end>` 없이 토큰 20개 | **INSERT 0건** · 화면엔 partial |
| D2 | `<end>` 도착 | 발화 **1행** · `tokens`에 20개 |
| D3 | 비확정이 바뀐다 | UPDATE **0건** |
| D4 | 세션 2개짜리 회의 | 두 번째 발화 좌표가 첫 세션 길이만큼 밀려 있다 |
| D5 | 끊고 다시 붙인다 | 끊긴 동안의 글은 **비고**, 앞뒤 문장이 안 겹친다 |
| D6 | 290분 도달 | 새 스트림으로 갈아타고 **발화가 안 잘린다** |
| D7 | `finalChunkSeq`와 받은 것이 같다 | `COMPLETE` |
| D8 | 마지막 조각을 빠뜨리고 stop | `TRUNCATED` |
| D9 | `./gradlew spotlessCheck build` | 통과 |

## 확인 못 한 것

| 무엇 | 어떻게 닫나 |
|---|---|
| **모델 버전** | `stt-rt-v5`가 맞나. 콘솔 확인 |
| **한 발화에 두 화자가 섞이는 비율** | [APP-420](../../../PRO-32-화자-분리/spec/APP-420/spec.md)에서 **공짜로 잰다** |
| `TRUNCATED` 회의를 조립하나 | PRO-32 정책. 〔미정〕 |
| ~~되밀기가 실시간을 따라가나~~ | **2026-08-18 닫힘 — 되밀기를 안 한다.** 위 |
| 업체 끊김이 얼마나 잦나 | `DEGRADED` 체류 시간 관측. 잦으면 되밀기를 다시 본다 |

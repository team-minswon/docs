# STT 벤더 비교 — Soniox vs ElevenLabs (+ 후보 5종)

조사일: 2026-08-01
성격: **구현 판단용 조사**. 벤더 선택은 [S-014](../../../pm/DECISIONS.md)(STT는 외부 API) 아래의 구현 결정이며, 이 문서는 결정이 아니다.
범위: [FR-2](../../../pm/2-product/functional-requirements.md) 실시간 전사 파이프라인의 STT 공급자 교체 검토

> **출처 규칙**: 표기 없는 것은 **1차 출처(벤더 공식 문서·가격 페이지)**. 벤더가 경쟁사를 평가한 것은 **[벤더 주장]**, 제3자는 **[3차]**로 표기했다.
> **확인하지 못한 것은 "미확인"으로 남겼다. 추정치는 "우리 계산"으로 표기했고 근거 수식을 붙였다.**

---

## 0. 한 줄 결론

**교체할 이유는 가격이 아니라 화자 분리다.** Soniox는 실시간 스트리밍에서 화자 분리를 플래그 하나(`enable_speaker_diarization: true`)로, **추가 비용 없이** 제공한다. 현재 쓰는 ElevenLabs 실시간 API는 **문서상 화자 분리 파라미터가 없다**. 우리는 화자 분리를 "8~12 사람·일"로 추정해 [S-002](../../../pm/DECISIONS.md)로 MVP 3에 이월해 뒀는데, 벤더를 바꾸면 그 일감의 상당 부분이 사라진다. 가격은 1/3.25로 내려가지만 우리 규모에서 절대 금액이 작아 **가격만으로는 교체 근거가 되지 않는다**(S-014의 재검토 트리거는 "비용이 감당 불가 수준으로 오를 때"인데, 지금은 그 반대 방향의 변화다).

---

## A. Soniox 기본 스펙

### A-1. 가격 (1차: [soniox.com/pricing](https://soniox.com/pricing/), 페이지 표기 "Updated June 2026")

Soniox는 **토큰 기반 과금**이고, 시간 단가는 그 환산값이다.

| 항목 | Async (파일) | Real-time (스트리밍) |
|---|---|---|
| Input audio tokens (오디오·세션 길이) | **$1.50 / 1M** | **$2.00 / 1M** |
| Input text tokens (custom instructions·context) | $3.50 / 1M | $4.00 / 1M |
| Output text tokens (전사문 + **선택 시 번역문**) | $3.50 / 1M | $4.00 / 1M |
| **환산 시간 단가** | **약 $0.10/hr** | **약 $0.12/hr** |

환산 기준(공식 페이지 "Usage reference" 원문):
- `1 hour of audio is ~30,000 input audio tokens`
- `1 hour of speech is ~15,000 output text tokens`
- `1 character of output is ~0.3 tokens`

검산(우리 계산): 실시간 = 30,000 × $2/1M + 15,000 × $4/1M = $0.06 + $0.06 = **$0.12/hr** ✅ 공식 표기와 일치.

**무료 티어: 없다.** 과거 신규 가입 시 $200 크레딧(≈2,000시간)을 줬으나 **2025-10-27부로 폐지**됐다 — "We will no longer offer free credits going forward" ([공지](https://soniox.com/blog/2025-10-27-free-credits-update-for-soniox-api)). 기존 계정의 잔여 크레딧만 유지. **→ PoC 비용을 우리가 낸다.**

**Enterprise**: "Enterprise discounts and committed-use contracts may differ"만 표기, 구체적 조건 **미확인**.

### A-2. 실시간 스트리밍 (1차: [real-time-transcription](https://soniox.com/docs/stt/rt/real-time-transcription))

- 프로토콜: **WebSocket**, `wss://stt-rt.soniox.com/transcribe-websocket`
- 모델: `stt-rt-v5` (구 `stt-rt-v4`는 alias로 v5에 라우팅). Async는 `stt-async-v5`, 파일 최대 5시간
- 오디오: `audio_format: "auto"`(aac/aiff/amr/asf/flac/mp3/ogg/wav/webm) 또는 raw PCM·float PCM·mulaw·alaw + sample rate + channels
- 토큰 스트림: `is_final: false`(잠정) → `is_final: true`(확정, "Once marked final, it will never change"). 우리 STOMP partial/final 세그먼트 모델과 **1:1 대응**한다
- 확정 가속 2종: **endpoint detection**(의미 기반 종결 감지, `<end>` 토큰) / **manual finalization**(`{"type":"finalize"}`, `<fin>` 토큰)

**한도 (1차: [limits-and-quotas](https://soniox.com/docs/stt/rt/limits-and-quotas)) — 반드시 읽을 것**

| 한도 | 값 | 비고 |
|---|---|---|
| Requests per minute | **100** | 초과 시 rate limit |
| **Concurrent requests** | **10** | 동시 활성 WebSocket 연결 수. Console에서 상향 요청 가능 |
| Stream duration | **300분** | **"This limit is fixed and cannot be increased"** — 5시간 초과 회의는 새 세션 필요 |

> ⚠️ **동시 10개는 우리 베타 규모에서 바로 걸린다.** [실사용자 500명 목표](../../../pm/6-sprints/user-acquisition-plan.md)에서 동시 회의 10개는 현실적인 수치다. 교체를 진행한다면 **상향 승인을 사전에 받아야 한다**(승인 소요 시간·상한선 **미확인**).

### A-3. 한국어 지원 등급

- **한국어 지원 O** — 공식 지원 언어 표에 `Korean / ko` 등재. 전사·번역 모두, Real-time·Async 모두 ([supported-languages](https://soniox.com/docs/stt/concepts/supported-languages))
- **언어별 품질 등급 구분은 하지 않는다.** 60+ 언어 전부를 "a single, unified AI model"로 처리한다고만 명시. **ElevenLabs가 공개하는 언어별 WER 등급 표에 해당하는 자료가 Soniox에는 없다** → 한국어 정확도를 문서로 검증할 방법이 없다
- 마케팅 페이지([platform/korean](https://soniox.com/platform/korean))는 "native-speaker accuracy in Korean (한국어)", "unmatched accuracy"라고 주장하지만 **수치·데이터셋 없음** → 근거로 쓸 수 없다

### A-4. 화자 분리 — **여기가 핵심** (1차: [speaker-diarization](https://soniox.com/docs/stt/concepts/speaker-diarization))

| 항목 | 내용 |
|---|---|
| 지원 범위 | **Real-time · Async 둘 다** |
| 활성화 | `{"enable_speaker_diarization": true}` — **플래그 하나** |
| 출력 | 토큰마다 `speaker` 필드(`"1"`, `"2"`, …) |
| 최대 화자 수 | **15명** ("Accuracy may decrease when many speakers have similar voice characteristics") |
| 추가 비용 | **없음.** 가격 FAQ 원문: "Speaker diarization, language identification, and smart formatting are bundled into the hourly rate" |
| 언어 제약 | 없음 — 전 지원 언어 |

**실시간 정확도 경고 (원문)**: "Higher speaker attribution errors compared to async mode", "Temporary speaker switches that stabilize as more context is available". 최고 정확도는 async 권장.

**⚠️ 우리 파이프라인과 직접 충돌하는 경고 2건**
1. `enable_endpoint_detection`을 켜면 **화자 분리 정확도가 떨어진다** — "For the highest speaker diarization accuracy, do not use endpoint detection." 즉 **저지연 확정 ↔ 화자 정확도가 트레이드오프**다. 우리가 partial/final을 빠르게 밀어내는 UX를 유지하면 화자 라벨 품질을 깎는다
2. manual finalization도 같은 방향 — 충분한 오디오 컨텍스트 후에만 finalize할 것

**3~6인 오프라인 대면 회의에서의 실질**: 15명 상한은 충분. 그러나 **단일 마이크로 여러 명이 겹쳐 말하는 대면 회의**가 diarization에 가장 불리한 조건이고, Soniox 문서는 이 조건의 정확도를 수치로 제시하지 않는다 → **실측 필요**. 이 항목은 "된다"가 아니라 "실측 대상"으로 취급해야 한다.

### A-5. 지연(latency)

- **Soniox 공식 문서에 ms 단위 지연 스펙 없음 — 미확인.** v5 릴리스 노트도 "faster semantic endpointing", "lower endpoint latency"라는 정성 표현만 사용
- 대신 **튜닝 파라미터**가 공개돼 있다 ([endpoint-detection](https://soniox.com/docs/stt/rt/endpoint-detection)):
  - `endpoint_latency_adjustment_level`: `0`(기본)~`3`(가장 공격적)
  - `endpoint_sensitivity`: `-1.0`~`1.0` (기본 `0.0`)
  - `max_endpoint_delay_ms`: 발화 종료 후 endpoint 최대 지연 보장값
- 제3자 측정치는 §C-3 참조 (**영어 데이터셋 기준**)

### A-6. 커스텀 어휘 · 용어집 (1차: [context](https://soniox.com/docs/stt/concepts/context))

`context` 객체 4개 섹션. **Real-time·Async 모두 지원**, 번역에도 적용.

| 섹션 | 타입 | 용도 |
|---|---|---|
| `general` | key-value 배열 | domain·topic·참가자 이름·조직 등. 문서 권장 "10개 이하" |
| `text` | string | 배경 문서·이전 회의 노트 등 자유 텍스트. "less influential than general or terms" |
| `terms` | string 배열 | **프로젝트 고유 용어·제품명·희귀어** ← 우리가 원하는 것 |
| `translation_terms` | `{source, target}` 배열 | 번역 시 특정 용어의 번역 고정 |

- 상한: **8,000 토큰(~10,000자)**
- 비용: `context`는 **input text token으로 과금**된다($4.00/1M, 실시간). 8,000 토큰 fully 채우면 세션당 $0.032 추가 — 회의 1건 기준 무시 가능 (우리 계산)

> ⚠️ **미해결 버그 — 우리 용법을 정면으로 때린다.**
> [soniox-js#17](https://github.com/soniox/soniox-js/issues/17) (2026-06-14 등록, **2026-08-01 기준 open**): `context.text`가 ~3,000자면 `enable_speaker_diarization: true`가 **조용히 무력화**되어 모든 토큰이 `speaker: null`이 된다. 문서상 8,000토큰 한도 안인데도 발생하고 **에러도 없다**. 보고자 워크어라운드는 `context.text`를 소스당 ~400자로 제한.
> → **프로젝트 문서를 context로 밀어넣으면서 동시에 화자 분리를 쓰는 것이 현재 불가능할 수 있다.** 이건 우리가 하려던 조합 그 자체다. PoC에서 최우선 확인 항목.

---

## B. 번역 기능

### B-1. 무엇을 번역하나 (1차: [stt-translation](https://soniox.com/docs/translation/stt-translation), [rt-translation](https://soniox.com/docs/translation/stt-translation/rt-translation))

- **후처리가 아니라 실시간이다.** 전사와 번역이 **같은 WebSocket, 같은 토큰 스트림**으로 나온다
- **원문과 번역문을 동시에 준다.** 토큰마다 `translation_status` 필드:
  - `"original"` — 번역 대상이 된 발화 원문
  - `"translation"` — 번역 결과
  - `"none"` — 전사만 되고 번역되지 않은 발화
  - 번역 토큰에는 `source_language`가 붙는다
- **문장이 끝나기 전에 번역이 시작된다** — "producing translation tokens mid-sentence, word by word"
- **항상 전사는 된다** — "Always transcribes speech: every spoken word is transcribed, regardless of translation settings"

⚠️ **타임스탬프 비대칭**: 원문 토큰(`none`/`original`)에는 `start_ms`/`end_ms`가 있지만 **번역 토큰에는 타임스탬프가 없다**. 또 "tokens are not 1-to-1 mapped and may not align".
→ **[P-006](../../../pm/DECISIONS.md) evidence(원문 근거) 연결은 반드시 원문 토큰 기준으로 해야 한다.** 번역문을 근거로 저장하면 timestamp 소실 + 정렬 불가로 근거 체인이 끊긴다.

### B-2. 모드와 언어쌍

| 모드 | 설정 | 동작 |
|---|---|---|
| One-way | `{"type":"one_way","target_language":"ko"}` | 감지된 모든 발화 → 지정 1개 언어 |
| Two-way | `{"type":"two_way","language_a":"ko","language_b":"en"}` | 두 언어 간 양방향. 그 **밖의 언어는 전사만 되고 번역 안 됨**(`translation_status: "none"`) |

- **한↔영 지원 O.** 60+ 언어, 3,600+ 언어쌍. Korean은 source·target 모두 등재 ([translation/supported-languages](https://soniox.com/docs/translation/supported-languages))
- 공식 문서의 two-way 예시 자체가 `{"language_a":"ja","language_b":"ko"}`로 한국어를 쓴다
- 한계: `one_way`는 **target 1개만** — 다국어 동시 자막 불가 ([soniox-js issue](https://github.com/soniox/soniox-js/issues) 다수 요청, closed)

### B-3. 한영 코드스위칭 — **핵심 질문**

여기가 이 조사에서 가장 중요한 지점이므로 **문서가 실제로 말하는 것과 말하지 않는 것을 분리**한다.

**문서가 명시적으로 말하는 것**

1. 혼용 발화를 **전사한다**. [language-hints](https://soniox.com/docs/stt/concepts/language-hints) 원문: "handles multilingual speech seamlessly, **even when multiple languages are mixed within a single sentence or conversation**"
2. `language_hints`는 **제약이 아니라 편향**이다 — "Language hints **do not restrict** recognition to those languages — they only **bias** the model toward them". 즉 `["ko","en"]`을 줘도 다른 언어가 나오면 그대로 전사된다
3. **언어 식별은 토큰 단위지만 문장 단위 일관성을 유지한다** ([language-identification](https://soniox.com/docs/stt/concepts/language-identification)). 공식 예시가 정확히 우리 케이스다:

   > **Example 1: embedded foreign word**
   > `[en] Hello, my dear amigo, how are you doing?`
   > "All tokens are labeled as English (`en`), even though "amigo" is Spanish."

   → **"이 API 리팩터링하고 QA 돌리시죠"는 전체가 `ko`로 라벨링될 것으로 읽힌다.** 문장이 쪼개지지 않는다. 이것이 [MS Facilitator의 단일 언어 강제](../../../pm/5-research/competitive/2026-08-01/01-microsoft.md)(불일치 시 노트 미생성, 혼용 시 선택 언어 구간만 기록)와 **구조적으로 다른 지점**이다
4. `language_hints_strict: true`로 단일 언어 강제도 가능하지만 문서는 **"Best results are achieved when specifying a single language"**, 복수 지정 시 "accuracy can degrade"라고 경고한다 → **우리는 strict를 쓰면 안 된다**(한영 혼용이 기본이므로)

**문서가 말하지 않는 것 (= 미확인)**

- 한국어 문장 안에 영어 기술 용어가 섞였을 때 **영어 단어를 알파벳으로 쓰는지, 한글 음차("에이피아이")로 쓰는지** — 규칙 미기재. 우리 제품 품질에 직결되는데 **문서에 답이 없다**
- 혼용 문장에 **번역을 켰을 때**의 동작. two-way `ko`↔`en`에서 한 문장에 둘이 섞여 있으면 어느 쪽으로 번역되는지, 문장이 `ko`로 라벨링되면 안의 영어 단어까지 영어로 재번역되는지 — **문서에 없음. 미확인**
- 코드스위칭 정확도의 **수치·벤치마크 전무** (Soniox·제3자 모두)

> **판정: "지원한다고 문서가 명시"까지가 확인된 전부다. "잘한다"는 확인되지 않았다.** 이 구분이 [3차 red-team](../../../pm/6-sprints/insights/2026-08-01-independent-review-3.md)이 P-012에 요구한 것과 정확히 같은 구분이다.

### B-4. 번역 비용

- FAQ 원문: "**Included.** Soniox transcribes and translates across 60+ languages in the same real-time API call at **no extra cost**"
- 다만 **가격표는 다르게 읽힌다**: Output text tokens 항목 설명이 "Transcription **and optionally translation** or other text returned by the model"이다. 즉 **별도 서비스 요금은 없지만 번역문도 output text token으로 과금된다**
- **우리 계산**: 1시간 회의 + 한↔영 번역 = 오디오 30,000 × $2/1M + 출력 (전사 15,000 + 번역 ~15,000) × $4/1M = $0.06 + $0.12 = **약 $0.18/hr** (전사만일 때 $0.12/hr 대비 +50%)
- ⚠️ 이 계산은 "1시간 발화 ≈ 15,000 output text token"이라는 공식 평균에 기댄 것이고, **한국어의 문자당 토큰 비율은 공식 문서에 없다**("1 character of output is ~0.3 tokens"는 언어 무관 평균으로 보임). **한국어 실측 필요 — 미확인**

---

## C. 비교

### C-1. Soniox vs ElevenLabs (현재 벤더) — 정면 대조

| 축 | **Soniox `stt-rt-v5`** | **ElevenLabs Scribe v2 Realtime** (현재) |
|---|---|---|
| **실시간 단가** | **$0.12/hr** | **$0.39/hr** ([pricing/api](https://elevenlabs.io/pricing/api)) |
| 배치 단가 | $0.10/hr | $0.22/hr (Scribe v2) |
| 무료 티어 | **없음** (2025-10-27 폐지) | STT 무료 할당 **미확인** |
| 프로토콜 | WebSocket `wss://stt-rt.soniox.com/transcribe-websocket` | WebSocket `wss://api.elevenlabs.io/v1/speech-to-text/realtime` (현재 우리 코드) |
| 지원 언어 수 | 60+ | 90+ |
| **한국어 등급** | **등급 체계 없음** (전 언어 단일 모델) | **"High Accuracy" 등급, WER > 5% ~ 10%** ([공식](https://elevenlabs.io/docs/overview/capabilities/speech-to-text.md)) |
| **실시간 화자 분리** | ✅ `enable_speaker_diarization: true`, **최대 15명, 추가 비용 0** | ❌ **실시간 API 파라미터 목록에 없음** ([API ref](https://elevenlabs.io/docs/api-reference/speech-to-text/v-1-speech-to-text-realtime)) |
| 배치 화자 분리 | ✅ (async가 정확도 더 높음) | ✅ 최대 32명 (Scribe v2 배치) |
| **번역** | ✅ **실시간, 원문+번역 동시 스트림, 별도 서비스 요금 없음** | ❌ STT 문서에 번역 없음 |
| 코드스위칭 | ✅ 문서 명시 ("mixed within a single sentence") | **미확인** — `language_code` 지정 또는 `include_language_detection`은 있으나 **문장 내 혼용 처리에 대한 문서 서술 없음** |
| 커스텀 어휘 | `context` 4섹션, 8,000토큰(~10,000자), **비용은 input text token** | `keyterms` (실시간 파라미터). 배치는 Keyterm prompting **+$0.05/hr** |
| 지연 | **공식 수치 없음** / 제3자 측정 §C-3 | **"~150ms"** (공식 pricing 페이지 표기) |
| 단어 타임스탬프 | ✅ 토큰별 `start_ms`/`end_ms` (번역 토큰 제외) | ✅ word-level |
| 동시 연결 한도 | **10** (상향 요청 가능) | **미확인** |
| 세션 최대 길이 | **300분 (상향 불가)** | **미확인** |
| 부가 | 신뢰도 점수, 언어 식별, `<end>`/`<fin>` 제어 토큰 | `no_verbatim`(필러 제거), `entity_detection`, `filter_background_audio`, VAD 파라미터, 리전 선택(US/EU/India/Singapore) |

**우리 규모에서의 실제 절감 (우리 계산)**
125팀 × 월 4회 × 1시간 = **월 500시간** 가정 시
- ElevenLabs: 500 × $0.39 = **$195/월**
- Soniox 전사만: 500 × $0.12 = **$60/월**
- Soniox 전사+번역: 500 × ~$0.18 = **$90/월**
→ 절감 **월 $105~135**. **이 금액은 교체 근거가 아니다.** 개발자 1인 1일치도 안 된다.

> ⚠️ **현재 우리가 실제로 무슨 모델·무슨 단가를 쓰는지 확인 필요.** 코드의 엔드포인트는 `/v1/speech-to-text/realtime`인데 ElevenLabs 가격 페이지는 **Scribe v2 계열만** 게시한다. Scribe v1 realtime 단가는 페이지에 없음 — **미확인. ElevenLabs 대시보드 실제 청구액으로 검증할 것.**

### C-2. 다른 후보 (한국어 지원 · 가격 중심)

| 벤더 / 모델 | 실시간 단가 | 배치 단가 | 한국어 | 실시간 화자분리 | 한영 혼용 |
|---|---|---|---|---|---|
| **Soniox** `stt-rt-v5` | **$0.12/hr** | $0.10/hr | ✅ (등급 미공개) | ✅ 무료 포함, 15명 | ✅ 문서 명시 |
| **ElevenLabs** Scribe v2 RT | $0.39/hr | $0.22/hr | ✅ High Accuracy (5~10% WER) | ❌ | 미확인 |
| **Deepgram** Nova-3 | $0.0048/min = **$0.288/hr** (mono) / $0.0058/min = $0.348/hr (multi) | $0.0077/min = $0.462/hr | ✅ `ko`, `ko-KR` (Nova-3 streaming·batch) | ✅ **별도 과금 +$0.0020/min = +$0.12/hr** | ❌ **Nova-3 multilingual code-switching 지원 언어에 한국어 없음** (en/es/fr/de/hi/ru/pt/ja/it/nl) ([docs](https://developers.deepgram.com/docs/models-languages-overview)) |
| **AssemblyAI** | Universal-Streaming $0.15/hr · Universal-3.5 Pro Realtime $0.45/hr | Universal-2 $0.15/hr · U3.5 Pro $0.21/hr | ⚠️ **Universal-2(99개어)에는 있으나 Universal-3.5 Pro(18개어)에는 없음.** 스트리밍 한국어 지원 **미확인** | 별도 과금 (async +$0.02/hr, streaming +$0.12/hr) | 미확인 |
| **Google STT V2** | **$0.016/min = $0.96/hr** (0~50만분 구간, 이후 체감) | Dynamic batch $0.003/min = $0.18/hr | ✅ | 미확인 (V2 가격표에 diarization 별도 항목 없음) | 미확인 |
| **OpenAI** | `gpt-4o-transcribe` **$0.006/min = $0.36/hr** (배치). Realtime은 오디오 토큰 과금($32/1M) | whisper-1 $0.006/min = $0.36/hr | ✅ | ❌ (미제공) | 미확인 |
| **NAVER CLOVA Speech** | gRPC 스트리밍 (`clovaspeech-gw.ncloud.com:50051`) | REST 장문 인식 | ✅ | ❌ (**장문 인식에만** `diarization.enable`, speakerCountMin/Max) | ⚠️ **장문 인식만 `enko`(한/영 동시 인식) 지원. 실시간 스트리밍은 `ko`\|`en`\|`ja` 중 1개 강제** ([docs](https://api.ncloud-docs.com/docs/ai-application-service-clovaspeech-grpc.md)) |

**CLOVA Speech 가격: 미확인.** ncloud 제품 페이지가 클라이언트 렌더링이라 WebFetch·curl로 요금표를 얻지 못했다. [요금 계산기](https://www.ncloud.com/charge/calc)에서 직접 확인 필요.

**이 표에서 나오는 중요한 사실 3가지**

1. **한영 코드스위칭을 실시간으로 문서상 지원하는 곳은 Soniox뿐이다.** Deepgram Nova-3의 multilingual code-switching 목록에 한국어가 없고, CLOVA는 실시간에서 단일 언어를 강제하며(= [MS Facilitator와 같은 구조적 제약](../../../pm/5-research/competitive/2026-08-01/01-microsoft.md)), CLOVA의 `enko` 모드는 **파일 업로드에서만** 쓸 수 있다
2. **실시간 화자 분리를 추가 비용 없이 주는 곳도 Soniox뿐이다.** Deepgram·AssemblyAI는 별도 과금, ElevenLabs·OpenAI·CLOVA는 실시간에 아예 없음
3. **Soniox는 이 두 가지를 하면서 가장 싸다.** Deepgram에 diarization을 붙이면 $0.408/hr로 Soniox의 3.4배

### C-3. 한국어 정확도의 독립 벤치마크 — **3차 red-team의 판정은 여전히 유효한가**

**결론: 여전히 맞다. 한국어 독립 벤치마크는 확보하지 못했다.**

확인한 것:

| 벤치마크 | 성격 | 한국어 |
|---|---|---|
| [Artificial Analysis STT](https://artificialanalysis.ai/speech-to-text) | **[3차] 독립.** 55+ 모델, Soniox·ElevenLabs 모두 포함. AA-WER v2 = AA-AgentTalk 50% + VoxPopuli-Cleaned 25% + Earnings22-Cleaned 25% | ❌ **영어 전용. 언어별 결과 없음** |
| [Pipecat STT benchmark](https://github.com/pipecat-ai/stt-benchmark) (Soniox가 [/benchmarks](https://soniox.com/benchmarks)에서 호스팅) | **[3차] 오픈소스**, Pipecat AI 관리. 1,000 샘플 `pipecat-ai/smart-turn-data-v3.1-train`, ground truth는 Gemini 생성 + 사람 검토. Semantic WER + TTFS | ❌ **영어. 한국어·코드스위칭 항목 없음** |
| [Soniox compare-stt](https://soniox.com/compare-stt/soniox-vs-elevenlabs/korean) | **[벤더 주장]** 언어별 비교 페이지가 한국어 포함 존재 | ⚠️ **페이지가 HTTP 500 / 클라이언트 렌더링으로 내용 확보 실패. 확보했더라도 벤더 자체 자료** |

**참고 — Pipecat 벤치마크 실측치 (영어. 한국어 아님)**

| 모델 | Semantic WER | TTFS P50 | TTFS P95 |
|---|---|---|---|
| Azure | 1.21% | 1016ms | 1345ms |
| **Soniox `stt-rt-v4`** | **1.25%** | **249ms** | **281ms** |
| Speechmatics | 1.40% | 495ms | 676ms |
| Cartesia `ink-2` | 1.47% | 299ms | 328ms |
| AWS | 1.68% | 1136ms | 1527ms |
| Deepgram `nova-3-general` | 1.71% | 247ms | 298ms |
| **ElevenLabs `scribe_v2_realtime`** | **3.16%** | **281ms** | **348ms** |

> 이 표는 **영어**다. 한국어 우위의 근거로 인용하면 안 된다. 다만 "Soniox가 영어에서 ElevenLabs보다 WER 절반 이하, 지연도 더 낮다"는 사실은 **모델 자체의 체급을 가늠하는 약한 신호**로는 쓸 수 있다. 또한 표에 나오는 것은 `stt-rt-v4`이고 우리가 쓸 것은 `v5`다(v4는 v5로 라우팅되는 alias) — **v5의 제3자 측정치는 미확인**.

**→ [S-014](../../../pm/DECISIONS.md)의 근거 ②("한국어 STT는 상향 평준화되어 독립 벤치마크조차 없다")와 [3차 red-team의 P-012 사망 판정](../../../pm/6-sprints/insights/2026-08-01-independent-review-3.md) 근거는 이번 조사로 뒤집히지 않았다. 오히려 재확인됐다.**

---

## D. 실사용 근거

### D-1. 한국어 사용 후기 · 벤치마크

**미확보.** WebSearch 예산이 소진돼(200/200) 커뮤니티·블로그 탐색을 수행하지 못했다. WebFetch로 접근 가능한 1차 출처 범위에서는 한국어 실사용 후기·독립 측정치를 찾지 못했다.

확인한 것은 다음뿐이다:
- Soniox는 2023-09-19에 [한국어 모델 출시 블로그](https://soniox.com/blog/2023-09-19-korean)를 냈다 (내용 미확인 — 3년 전 자료라 현행 v5와 무관할 가능성 높음)
- 마케팅 페이지의 "native-speaker accuracy in Korean" 주장은 **수치 없음**

> **후속 조사 필요**: WebSearch 예산 복구 후 ① 한국 개발자 커뮤니티(GeekNews·velog·Reddit r/speechtech) Soniox 후기 ② `KsponSpeech`·`Zeroth-Korean` 기반 공개 평가에 Soniox가 포함된 사례.

### D-2. 알려진 제약 · 장애 · 불만 (GitHub Issues 1차 확인, 2026-08-01 기준)

| 심각도 | 항목 | 상태 | 출처 |
|---|---|---|---|
| 🔴 **높음** | **`context.text` ~3,000자 시 화자 분리가 조용히 무력화** (`speaker: null`, 에러 없음). 문서상 8,000토큰 한도 이내인데도 발생 | **open** (2026-06-14~) | [soniox-js#17](https://github.com/soniox/soniox-js/issues/17) |
| 🟡 중 | 동일 결과에 대한 **final 메시지 중복 수신** | **open** (2026-02-26~) | [soniox-js#7](https://github.com/soniox/soniox-js/issues/7) |
| 🟡 중 | SDK 기동 시 오디오 버퍼 오버플로 · STARTING 상태 고착 | **open** (2026-02-26~) | [soniox-js#3](https://github.com/soniox/soniox-js/issues/3) |
| 🟡 중 | **동시 10 연결 · 세션 300분 상한** (300분은 상향 불가) | 사양 | [limits-and-quotas](https://soniox.com/docs/stt/rt/limits-and-quotas) |
| 🟢 낮음 | `@soniox/react`에 **자동 재연결 없음** → 직접 구현 필요 | closed | soniox-js issues |
| 🟢 낮음 | `one_way` 번역이 **target 1개로 제한** | closed | soniox-js issues |
| 🟢 낮음 | 마이크가 muted여도 전사가 계속됨 | closed | [speech-to-text-web](https://github.com/soniox/speech-to-text-web/issues) |
| 🟢 낮음 | 화자 분리 정확도가 **endpoint detection·manual finalization으로 저하** | 사양(문서 경고) | [speaker-diarization](https://soniox.com/docs/stt/concepts/speaker-diarization) |

**성숙도 신호**: SDK 저장소 star 수가 6~39로 작고(soniox-js 5, soniox-python 10, speech-to-text-web 22), 미해결 이슈가 소수지만 그중 하나가 **우리 핵심 조합(context + diarization)을 깬다**. ElevenLabs 대비 **생태계·문서 성숙도는 낮다**고 봐야 한다.

---

## E. 판정 — 교체할 것인가

### E-1. 교체 근거 (강한 순)

1. **실시간 화자 분리를 얻는다.** [S-002](../../../pm/DECISIONS.md)는 화자 분리를 "계약 갱신 선행 + 품질 불확실(8~12 사람·일)"로 MVP 3에 이월했다. Soniox는 이 중 **모델 부분을 플래그 하나로 대체**한다. 남는 일은 계약(`speaker` 필드) + UI뿐이다. **가장 큰 이득은 돈이 아니라 일감 소멸이다**
2. **한영 혼용 회의에서 전사가 끊기지 않는다는 것이 문서로 보장된다.** 우리 1차 사용자(3~6인 한국 개발팀)의 기본 발화 형태에 대한 벤더 차원의 명시적 지원은 이번 조사 대상 7개 벤더 중 Soniox뿐
3. **번역이 공짜로 딸려온다** — 별도 서비스 요금 없이 원문+번역 동시 스트림 (§F 참조)
4. 가격 1/3.25 (**부차적**. 우리 규모에서 월 $105~135)

### E-2. 교체를 막는 근거

1. **한국어 정확도가 ElevenLabs보다 낫다는 증거가 없다.** ElevenLabs는 한국어를 "High Accuracy (5~10% WER)"로 **공식 등급 공개**하고, Soniox는 **언어별 등급 자체를 공개하지 않는다.** 영어 벤치마크의 우위가 한국어로 전이된다는 보장은 없다
2. **`context` + `diarization` 동시 사용이 깨지는 미해결 버그** — 우리가 하려던 조합 그 자체
3. **동시 10 연결 한도** — 베타 확산 시 즉시 병목. 상향 승인 조건 미확인
4. **화자 분리 ↔ 저지연이 트레이드오프** — endpoint detection을 끄면 화자는 정확해지지만 partial/final UX가 느려진다. 우리 FR-2 UX 설계와 충돌
5. **무료 크레딧 폐지** — PoC 비용을 우리가 낸다 (다만 실측 20시간이면 $2.4, 무시 가능)

### E-3. 판정

> **조건부 교체 권고 — 단, 지금 결정하지 말고 4시간짜리 실측을 먼저 한다.**

**교체할 이유는 있다. 그러나 문서로는 판단이 끝나지 않는다.** 결정적 항목 3개가 전부 "문서에 없거나 버그로 막혀 있다":
- 한국어 정확도 (등급 미공개)
- 한영 혼용 실제 출력 형태 (영어 단어를 알파벳으로 쓰는가 음차하는가 — 미기재)
- context + diarization 동시 동작 (open 버그)

**PoC 설계 (반나절, 비용 ~$5)**
1. **동일 오디오 1개** — 실제 우리 팀 회의 30~60분(3~6인, 한영 혼용, 오프라인 단일 마이크). ✅ 이게 있어야 나머지가 성립한다
2. 3개 구성으로 돌린다: ① ElevenLabs 현행 ② Soniox 전사만 ③ Soniox + diarization + context(`terms`에 프로젝트 용어 20개)
3. **측정**: (a) 한영 혼용 구간의 영어 단어 표기 형태 (b) 화자 라벨 정확도 — 3~6인 단일 마이크에서 (c) `context.text`를 3,000자로 키웠을 때 `speaker`가 `null`이 되는가 (d) partial→final 체감 지연 (e) 프로젝트 고유 용어 인식률
4. **판정 기준**: (c)가 재현되면 **교체 보류** (context를 포기하거나 벤더가 고칠 때까지). (b)가 3~6인에서 쓸 만하면 **교체 권고**

**교체 시 순서**: STT 인터페이스를 벤더 중립으로 먼저 분리한다. Soniox의 미해결 버그·연결 한도를 보면 **되돌아올 수 있는 상태를 유지하는 것이 필수**다.

---

## F. 별도 보고 — 번역·화자분리가 열어주는 제품 가능성

> **여기부터는 구현 판단이 아니라 PM 입력이다.** [S층](../../../pm/DECISIONS.md) 결정이 필요한 항목이므로 이 문서에서 결정하지 않는다.

### F-1. 화자 분리가 열어주는 것 — **[P-003] 결정 1급 객체의 빠진 필드를 채운다**

[FR-8 프로젝트 기억](../../../pm/2-product/functional-requirements.md)은 "이전·현재 결정 + **제안자/승인자** + 원문 + 영향 업무"를 요구한다. **제안자·승인자는 화자 분리 없이는 채울 수 없다.** 지금은 사람이 입력하거나 비워야 한다.

- [P-015 확인 부담](../../../pm/DECISIONS.md)과 직결: "누가 말했는지"를 사람이 매번 입력하는 것은 확인 부담의 큰 부분이다. 자동으로 채워지면 확정률이 오를 수 있다
- [MS Facilitator의 3중 공백 중 3번](../../../pm/5-research/competitive/2026-08-01/01-microsoft.md) — "대면 회의 화자 식별 1명"이 우리가 이미 지목한 공백이다. 벤더가 15명까지 준다
- ⚠️ 단, [3차 red-team](../../../pm/6-sprints/insights/2026-08-01-independent-review-3.md)의 경고가 그대로 적용된다: **화자 오귀속은 "누가 결정했는가"를 틀리게 만든다.** 결정 원장의 ground truth를 오염시키는 방향이므로, 화자 라벨은 **AI 제안(origin=ai)으로만** 넣고 [P-006](../../../pm/DECISIONS.md) evidence 규칙을 그대로 적용해야 한다

### F-2. 번역이 열어주는 것 — **다만 P-002·P-008과 충돌 여부를 먼저 판정해야 한다**

가능성:
1. **한영 혼용 회의의 단일 언어 정규화** — 한 회의록 안에 한/영이 섞여 있으면 검색·LLM 요약 품질이 떨어진다. `one_way` 번역으로 **검색·추론용 정규화 텍스트**를 원문과 별도로 얻을 수 있다. 이건 열람용 번역이 아니라 **FR-8 검색 인덱스의 품질 문제**다 → [P-008](../../../pm/DECISIONS.md)(열람 UI 축소)과 충돌하지 않는다
2. **외국인 팀원이 있는 팀** — 실시간 자막. 다만 [P-011](../../../pm/DECISIONS.md) 타깃(소규모 개발자·학생 팀)에서 이 수요가 있는지 **근거 없음**
3. **글로벌 확장 시의 옵션** — 지금은 [P-012](../../../pm/DECISIONS.md)(한국어 축)와 방향이 반대

**주의 3가지**
- 번역문에는 **타임스탬프가 없고 원문과 1:1 정렬되지 않는다** → [P-006](../../../pm/DECISIONS.md) evidence는 **반드시 원문 토큰 기준**
- 비용 +50% (우리 계산 $0.12 → ~$0.18/hr)
- **[P-002](../../../pm/DECISIONS.md)는 A1~A3(캡처·이해·압축)를 "패리티만"으로 정했다.** 번역은 A1~A2 영역이다. **차별화 서사에 넣으면 P-002 위반**이다. 쓸 거면 §F-2-1(검색 품질) 용도로 조용히 쓰는 것이 P와 정합적이다

### F-3. P-012 부활 가능성 — **아니다. 아직 죽어 있다**

[3차 red-team이 제시한 부활 조건](../../../pm/6-sprints/insights/2026-08-01-independent-review-3.md)은 명확했다: *"한영 code-switching, 한국 개발 용어, 이름·숫자, 화자분리에서 동일 오디오 blind benchmark로 우위를 증명하면 새 결정으로 부활할 수 있다."*

이번 조사가 준 것과 주지 못한 것:

| 부활 조건 | 이번 조사 결과 |
|---|---|
| 한영 code-switching 우위 | ⚠️ **Soniox가 문서상 지원**하고 MS Facilitator·CLOVA 실시간·Deepgram Nova-3 multilingual은 **구조적으로 못 한다**는 것까지 확인. 그러나 **정확도 수치 0건** |
| 한국 개발 용어 | ❌ `context.terms` 기능이 있다는 것만 확인. 인식률 **미확인** |
| 이름·숫자 | ❌ **미확인** |
| 화자분리 우위 | ⚠️ ElevenLabs 실시간에 없고 Soniox에 있다는 **기능 유무 차이**만 확인. 품질 비교 **미확인** |
| **동일 오디오 blind benchmark** | ❌ **수행되지 않음** |

**그리고 더 중요한 반론**: **Soniox를 붙이는 것은 우리만 할 수 있는 일이 아니다.** tiro도, tl;dv도 같은 API 키를 발급받으면 된다. 벤더 교체는 **우리 제품의 moat가 아니라 벤더의 moat**다. red-team이 "증명 전에는 moat가 아니라 로컬라이제이션 비용"이라고 한 판정은 **벤더를 바꿔도 그대로다**.

> **판정: P-012는 이번 조사로 부활하지 않는다.** 다만 §E-3의 PoC를 **6개 제품 blind benchmark로 확장**하면(red-team 2순위 과제) 그때 판정할 재료가 생긴다. **벤더 교체 PoC와 blind benchmark를 같은 오디오로 한 번에 돌리는 것이 가장 싸다** — 필요한 것은 어차피 "실제 우리 팀 회의 오디오 1개"로 동일하다.

---

## G. 미확인 항목 (판단 전 반드시 채워야 하는 것)

| # | 항목 | 왜 중요한가 | 확인 방법 |
|---|---|---|---|
| 1 | **Soniox 한국어 정확도(WER)** | 교체의 가장 큰 리스크. 벤더가 언어별 등급을 공개하지 않음 | 자체 실측 (§E-3) |
| 2 | **한영 혼용 시 영어 단어의 표기 형태** (알파벳 vs 한글 음차) | 전사 품질·검색 품질에 직결. 문서에 규칙 없음 | 자체 실측 |
| 3 | **혼용 문장 + 번역 동시 사용 시 동작** | two-way ko↔en에서 한 문장에 둘이 섞이면? | 자체 실측 |
| 4 | **`context` + `diarization` 동시 동작** ([soniox-js#17](https://github.com/soniox/soniox-js/issues/17)) | 우리가 하려던 조합. open 버그 | 자체 재현 테스트 + Soniox 문의 |
| 5 | **3~6인 단일 마이크 대면 회의의 화자 분리 정확도** | 우리 1차 사용 시나리오. 문서에 수치 없음 | 자체 실측 |
| 6 | **동시 연결 10 상향 조건·상한·소요 시간** | 베타 확산의 병목 | Soniox Console / 영업 문의 |
| 7 | **한국어 output text token 비율** | 번역 비용 계산의 전제. 공식 수치는 언어 무관 평균 | 실측 시 사용량 로그 확인 |
| 8 | **우리가 현재 실제로 쓰는 ElevenLabs 모델·단가** | 비교의 기준선 자체가 불확실 | ElevenLabs 대시보드 청구 내역 |
| 9 | **ElevenLabs 실시간 동시 연결·세션 길이 한도** | 대칭 비교 불가 | ElevenLabs 문서/지원 |
| 10 | **ElevenLabs 실시간의 한영 혼용 처리** | 현행 벤더가 이미 되고 있을 수도 있다 | 자체 실측 (§E-3 ①) |
| 11 | **CLOVA Speech 가격** | 국내 대안 비교 불가 | [ncloud 요금 계산기](https://www.ncloud.com/charge/calc) |
| 12 | **AssemblyAI Universal-Streaming의 한국어 지원** | 후보 탈락 여부 | AssemblyAI 문서/지원 |
| 13 | **한국어 STT 독립 벤치마크·실사용 후기** | [S-014](../../../pm/DECISIONS.md)·P-012 판정의 근거 | WebSearch 예산 복구 후 재조사 |
| 14 | **Soniox `stt-rt-v5`의 제3자 측정치** | 공개된 Pipecat 수치는 `v4` | Pipecat 벤치마크 갱신 확인 |

---

## 출처

**1차 (Soniox 공식)**
- [Pricing](https://soniox.com/pricing/) · [Docs 개요](https://soniox.com/docs/) · [llms.txt](https://soniox.com/docs/llms.txt)
- [STT Models](https://soniox.com/docs/stt/models) · [Real-time transcription](https://soniox.com/docs/stt/rt/real-time-transcription) · [Limits & quotas](https://soniox.com/docs/stt/rt/limits-and-quotas) · [Endpoint detection](https://soniox.com/docs/stt/rt/endpoint-detection)
- [Supported languages](https://soniox.com/docs/stt/concepts/supported-languages) · [Language hints](https://soniox.com/docs/stt/concepts/language-hints) · [Language restrictions](https://soniox.com/docs/stt/concepts/language-restrictions) · [Language identification](https://soniox.com/docs/stt/concepts/language-identification)
- [Speaker diarization](https://soniox.com/docs/stt/concepts/speaker-diarization) · [Context](https://soniox.com/docs/stt/concepts/context)
- [Speech-to-text translation](https://soniox.com/docs/translation/stt-translation) · [Real-time translation](https://soniox.com/docs/translation/stt-translation/rt-translation) · [Translation languages](https://soniox.com/docs/translation/supported-languages)
- [무료 크레딧 폐지 공지 (2025-10-27)](https://soniox.com/blog/2025-10-27-free-credits-update-for-soniox-api) · [v5 real-time 릴리스](https://soniox.com/blog/soniox-v5-real-time)
- GitHub Issues: [soniox-js](https://github.com/soniox/soniox-js/issues) · [speech-to-text-web](https://github.com/soniox/speech-to-text-web/issues)

**1차 (경쟁 벤더 공식)**
- [ElevenLabs API pricing](https://elevenlabs.io/pricing/api) · [ElevenLabs STT 문서](https://elevenlabs.io/docs/overview/capabilities/speech-to-text.md) · [ElevenLabs 실시간 STT API ref](https://elevenlabs.io/docs/api-reference/speech-to-text/v-1-speech-to-text-realtime)
- [Deepgram pricing](https://deepgram.com/pricing) · [Deepgram models & languages](https://developers.deepgram.com/docs/models-languages-overview)
- [AssemblyAI pricing](https://www.assemblyai.com/pricing) · [AssemblyAI 지원 언어](https://www.assemblyai.com/docs/speech-to-text/pre-recorded-audio/supported-languages)
- [Google Cloud STT pricing](https://cloud.google.com/speech-to-text/pricing) · [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)
- [CLOVA Speech 실시간 스트리밍 인식](https://api.ncloud-docs.com/docs/ai-application-service-clovaspeech-grpc.md) · [CLOVA Speech 장문 인식](https://api.ncloud-docs.com/docs/ai-application-service-clovaspeech-longsentence.md)

**3차 (독립 벤치마크)**
- [Artificial Analysis — Speech to Text](https://artificialanalysis.ai/speech-to-text) (영어 전용)
- [Pipecat STT benchmark](https://github.com/pipecat-ai/stt-benchmark) (영어 전용) · [Soniox 호스팅 결과 페이지](https://soniox.com/benchmarks)

**벤더 주장 (검증 안 됨)**
- [Soniox platform/korean](https://soniox.com/platform/korean) · [Soniox compare-stt](https://soniox.com/compare-stt) (한국어 페이지 접근 실패)

---

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-08-01 | 최초 작성. Soniox 1차 문서 전수 조사 + ElevenLabs·Deepgram·AssemblyAI·Google·OpenAI·CLOVA 대조. WebSearch 예산 소진으로 커뮤니티 후기(§D-1)·CLOVA 가격 미확보 |

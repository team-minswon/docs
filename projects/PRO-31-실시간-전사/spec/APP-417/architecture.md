# APP-417 — 전사 세션의 수명과 봉인 판정

> [APP-417 spec](spec.md) · 담당 heymoa-server

spec이 「무엇을」이라면 이 문서는 **「어느 객체가 무엇을 들고 있나」**다.
세션 하나에 **스트림이 여럿**이고 그 관계가 좌표를 정하므로, 여기가 틀리면 시각이 밀린다.

## 층

```mermaid
flowchart TD
    WS["STOMP 엔드포인트<br/>presentation/ws"]
    SES["TranscriptionSessionHandler<br/>세션 하나의 수명"]
    BUF["AudioBuffer<br/>APP-416 소유"]
    STR["SonioxStream<br/>스트림 하나 = 소켓 하나"]
    ACC["UtteranceAccumulator<br/>confirmed · partial"]
    SEAL["SealJudge"]
    DB[("transcript_segments<br/>audio_objects")]

    WS --> SES
    SES --> BUF
    SES --> STR
    STR --> ACC
    ACC --> DB
    BUF --> DB
    SES --> SEAL
    SEAL --> DB

    classDef own fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef other fill:#f0efed,stroke:#777169,color:#1c1917
    class SES,STR,ACC,SEAL own
    class BUF other
```

**`AudioBuffer`는 [APP-416](../APP-416/spec.md)의 것이다.** 여기서는 되밀기 때 읽기만 한다.

## 세션 : 스트림 = 1 : N

이 관계가 이 문서의 전부다.

```
전사 세션 (소켓이 붙어 있던 한 번)
├── 스트림 #0   회의 축 원점 = note_offset_ms + 0
├── 스트림 #1   ← 업체가 끊겨서 다시 열었다
└── 스트림 #2   ← 290분 회전
```

| | 언제 새로 생기나 | `start_ms`가 |
|---|---|---|
| **세션** | 사람이 재개 · 소켓 재연결 | — |
| **스트림** | 업체 끊김 · 290분 회전 | **0부터 다시** |

**스트림마다 회의 축 원점을 들고 있어야 한다.** 안 그러면 두 번째 스트림의 `start_ms: 0`이
회의 시작으로 해석된다.

```kotlin
class SonioxStream(
  val streamOriginMs: Long,   // 이 스트림의 첫 샘플이 회의 축 어디인가
  val sampleRate: Int,        // 세션 열에서 읽는다. 상수로 박지 않는다
)

fun toMeetingAxis(tokenStartMs: Long) = streamOriginMs + tokenStartMs
```

`streamOriginMs`는 **스트림을 열 때 확정**된다.

```
스트림 #0:  session.note_offset_ms
스트림 #N:  session.note_offset_ms + (되밀기 시작 캡처 샘플) × 1000 / sample_rate
```

되밀기를 하면 **이미 지나온 자리**부터 다시 시작하므로 `streamOriginMs`가 앞으로 돌아간다.
그래서 중복이 생기고, `lastSavedEndMs`가 그것을 거른다.

## 누적기의 상태 전이

```mermaid
stateDiagram-v2
    [*] --> 비어있음
    비어있음 --> 누적중: is_final=true 토큰
    누적중 --> 누적중: 확정 토큰 추가
    누적중 --> 비어있음: <end> → INSERT
    누적중 --> 비어있음: 스트림 종료 → INSERT (잔여)
    비어있음 --> 비어있음: is_final=false (partial 교체만)
    누적중 --> 누적중: is_final=false (partial 교체만)
```

**`partial`은 어느 상태에서든 통째로 교체된다.** 상태를 안 바꾸고 화면으로만 나간다.

**스트림이 끝날 때 잔여 확정 토큰을 버리지 않는다.** `<end>` 없이 끊기면 그 발화가
사라지므로, 남은 것을 발화 하나로 INSERT하고 닫는다.

## 중복 폐기 — 어디서 거르나

```
토큰 하나가 도착
  ↓
회의 축 끝 = streamOriginMs + token.end_ms
  ↓
≤ lastSavedEndMs ?  ──예──▶ 버린다 (누적기에 안 넣는다)
  ↓ 아니오
누적
```

**토큰 단위로 거른다.** 발화 단위로 거르면 경계에 걸친 발화의 앞부분이 중복으로 들어간다.

다만 **한 발화 안에서 일부만 걸러지면 그 발화를 통째로 버린다** — 반쪽 텍스트는
읽는 사람에게 오류로 보인다.

```
발화 = [t0 t1 t2 t3 t4]
       버림 버림 살림 살림 살림   →  이 발화 전체를 버린다
```

`lastSavedEndMs`는 **세션 단위**로 든다. 스트림이 바뀌어도 이어진다.

## 봉인 판정

```mermaid
flowchart TD
    START["세션이 닫혔다"] --> Q1{"stop 을 받았나"}
    Q1 -->|"아니오"| T["TRUNCATED"]
    Q1 -->|"예"| Q2{"finalChunkSeq 까지<br/>다 받았나"}
    Q2 -->|"아니오"| T
    Q2 -->|"예"| Q3{"chunk_seq 가<br/>연속인가"}
    Q3 -->|"아니오"| T
    Q3 -->|"예"| Q4{"오브젝트가 전부<br/>COMMITTED 인가"}
    Q4 -->|"아니오"| W["잠시 기다린다"]
    W --> Q4
    Q4 -->|"예"| C["COMPLETE"]

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef bad fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    class C ok
    class T bad
```

**`Q4`만 기다린다.** 나머지 셋은 즉시 판정된다 — 기다려도 안 바뀐다.

봉인은 **노트 단위**다. 세션이 여럿이면 **전부 닫힌 뒤** 한 번 찍는다.

```sql
UPDATE notes SET recording_seal = ? WHERE id = ? AND recording_seal IS NULL
```

**`IS NULL` 조건이 있어야** 워치독과 정상 종료가 경합해도 먼저 찍은 쪽이 이긴다.

### 워치독

| | |
|---|---|
| 읽는 값 | `transcription_sessions.last_chunk_at` |
| 판정 | 지금 − `last_chunk_at` > 임계 → 세션을 닫고 `TRUNCATED` 후보로 |
| 임계 | 〔미정〕 브라우저 재연결 시간보다 넉넉해야 한다 |

**워치독이 닫아도 `COMPLETE`가 될 수 있다.** `stop`을 받았고 조각이 다 왔는데 마지막
오브젝트 커밋만 늦은 경우다 — 위 흐름도의 `Q4` 대기가 그 자리다.

## 되밀기 — 어디까지 되미나

```
끊긴 시점의 lastSavedEndMs 를 캡처 샘플로 환산
  ↓
그 샘플을 품고 있는 오브젝트/버퍼 구간부터 다시 민다
```

**정확히 그 샘플부터가 아니라 그 구간의 처음부터** 민다. 문장 중간에서 시작하면 업체가
앞 문맥 없이 전사해 품질이 떨어진다. 중복은 어차피 걸러진다.

**버퍼가 이미 flush됐으면 S3에서 안 읽는다.** 30초 조각 하나를 GET하는 왕복이 실시간
스트림을 더 밀리게 한다. 그 구간은 포기하고 `lastSavedEndMs` 이후부터 민다 —
**소리는 남아 있으므로 나중에 다시 전사할 수 있다.**

## 설정 키

```yaml
heymoa:
  stt:
    soniox:
      api-key: ${SONIOX_API_KEY:}      # 비워 둔다. 사람이 넣는다
      model: stt-rt-v5
      endpoint: wss://stt-rt.soniox.com/transcribe-websocket
      rotate-after-minutes: 290
      language-hints: [ko, en]
```

**기본값을 비워 둔다.** 키 없이 뜨면 전사만 안 되고 나머지는 돈다 — 로컬 개발에서
전사를 안 쓰는 사람이 막히지 않는다.

## 테스트 방법

| 무엇 | 어떻게 |
|---|---|
| 토큰 → 발화 | `UtteranceAccumulator` 단위 테스트. 업체 없이 돈다 |
| 좌표 변환 | 스트림 원점을 주고 순수 함수로 |
| 중복 폐기 | 겹치는 토큰 열을 주입 |
| 스트림 회전 | 시계를 주입해 290분을 흉내 |
| 업체 왕복 | 공유 `MockWebServer` — `@DynamicPropertySource`를 쓰면 **컨텍스트가 갈라진다** |
| 봉인 | `AbstractIntegrationTest` + `Fixtures` |

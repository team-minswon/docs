# 실시간 전사 · 화자 분리에서 실제로 터진 것들

PRO-31·32를 운영에 올린 **첫날(2026-08-18~19)** 무엇이 어떻게 깨졌는지, 무엇이 그것을
가리고 있었는지를 남긴다. 고친 방법보다 **왜 안 보였나**가 이 문서의 주제다.

> 이슈: [APP-427](https://linear.app/minswon/issue/APP-427) · 앞선 것들은 APP-419·420·421

---

## 한 장으로

```mermaid
flowchart TD
    subgraph 전사["PRO-31 실시간 전사"]
        S1["① finalize 로는<br/>스트림이 안 끝난다"]
        S2["② 종료 메시지의 tokens 를<br/>먼저 보고 finished 를 놓친다"]
        S3["③ 실패 경로가<br/>봉인을 건너뛴다"]
        S4["④ 실패 경로가<br/>남은 발화를 버린다"]
    end
    subgraph 분리["PRO-32 화자 분리"]
        D1["⑤ webhook 서명 대상<br/>문자열이 틀렸다"]
        D2["⑥ 서명 인코딩이<br/>base64 가 아니라 hex 다"]
        D3["⑦ 타임스탬프가<br/>초가 아니라 밀리초다"]
        D4["⑧ SUBMITTED 를 다시 집어<br/>중복 제출한다"]
        D5["⑨ 구간 끝이 배타적이라<br/>마지막 turn 을 버린다"]
        D6["⑩ 라벨 00 을<br/>지정 API 가 거부한다"]
    end

    S1 --> T["중지할 때마다<br/>10초 뒤 실패"]
    S2 --> T
    T --> S3 --> R["S3 에 소리가 있는데<br/>「소리가 없어 건너뜁니다」"]
    T --> S4 --> L["쉬지 않고 말한 구간이<br/>통째로 사라진다"]

    D1 --> W["정상 webhook 을<br/>전부 401 로 튕긴다"]
    D2 --> W
    D3 --> W
    W --> G["워치독이 대신 주워 와<br/>기능은 멀쩡해 보인다"]

    style T fill:#f4c5a8
    style R fill:#e8b8c4
    style L fill:#e8b8c4
    style W fill:#f4c5a8
    style G fill:#c8b8e0
```

---

## 왜 안 보였나 — 반복된 세 가지

### 가림막 1. 목이 코드와 **같이** 틀렸다

세 번 나왔다. 목이 실물보다 관대하면 테스트는 전부 초록인데 운영만 깨진다.

| 어디 | 목이 뭐라고 했나 | 실물은 |
|---|---|---|
| `MockSonioxRealtimeServer` | `{"type":"finalize"}` 를 받으면 `finished` 를 준다 | **빈 frame** 을 받아야 준다 |
| 같은 목 | `{"finished":true}` 만 보낸다 | `{"tokens":[], …, "finished":true}` — **tokens 가 같이 온다** |
| `PyannoteWebhookVerifierTest` | base64 로 서명해 검증한다 | **hex** 로 온다 |

**목을 실물 계약에 맞추는 순간 인수 테스트 6건이 먼저 빨개졌다.** 그게 정상 반응이다.

> 교훈 — 외부 계약을 흉내 내는 목은 **문서의 예시 payload를 그대로** 넣는다.
> 「우리 코드가 읽을 수 있는 모양」으로 쓰면 목이 코드의 거울이 되어 아무것도 안 지킨다.

### 가림막 2. 안전망이 결함을 덮었다

`RecoverStaleDiarizationJobsService`(워치독)는 webhook 이 안 올 때 `provider_job_id` 로
조회해 결과를 가져온다. **그 덕에 화자 분리는 멀쩡히 동작했다.**

```mermaid
sequenceDiagram
    participant P as pyannote
    participant S as heymoa-server
    participant W as 워치독

    S->>P: diarize 제출
    P-->>S: webhook (서명 hex, 타임스탬프 ms)
    S--xP: 401 — 우리가 못 읽는다
    Note over P,S: 백오프로 4회 재시도, 전부 401
    W->>P: GET /jobs/{id} (제출 10분 뒤)
    P-->>W: 결과
    Note over W: 화자 분리 완료 — 아무도 결함을 모른다
```

**로그에는 「결과가 안 온 화자 분리 잡 N건」이 매번 찍혔다.** 그게 정상인지 이상인지
아는 사람이 없으면 그냥 지나간다.

> 교훈 — 폴백이 도는 것 자체가 **신호**다. 폴백 발동 횟수를 「0이어야 정상」으로 보고
> 있어야 한다. 안 그러면 폴백은 결함 은폐 장치가 된다.

### 가림막 3. 로그가 거짓말을 했다

```
전사 stream 중단: …, audioBytes=1962880, uncommittedAudioBytes=16, pendingCommits={}, segmentCount={}
```

플레이스홀더 10개에 인자 8개였다. **`uncommittedAudioBytes=16` 은 실제로 `segmentCount=16`**
이었고 뒤 둘은 리터럴 `{}` 였다. `pendingCommits` 는 ElevenLabs 시절의 유물이라 이제
가리키는 것 자체가 없었다.

> 교훈 — SLF4J 는 인자가 모자라도 **안 죽는다.** 조용히 자리만 밀린다.
> 그 로그를 읽고 원인을 잘못 짚을 뻔했다.

---

## ① ~ ④ 전사 (PRO-31)

### ① `finalize` 로는 스트림이 안 끝난다

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant S as heymoa-server
    participant X as Soniox

    B->>S: stop
    rect rgb(255, 235, 235)
    S->>X: {"type":"finalize"}
    X-->>S: <fin> 토큰
    Note over S,X: 스트림은 그대로 열려 있다 —<br/>finished 는 영영 안 온다
    end
    Note over S: 10초 대기 → 실패
```

`finalize` 는 **「여기까지 확정하라」**이고 mid-stream 제어다. 끝내려면 **빈 WebSocket
frame**(binary 또는 text)을 보내야 하고, 그때 업체가 남은 응답과 `finished` 를 보내고
소켓을 닫는다.

- 계약: <https://soniox.com/docs/stt/api-reference/websocket-api>
- 고침: `SonioxRealtimeTranscriptionConnection.finish()` — `sendText("", true)`

### ② 종료 메시지의 `tokens` 를 먼저 보고 `finished` 를 놓친다

**①을 고친 뒤에도 증상이 그대로였다.** 빈 frame 은 잘 나갔고 `finished` 도 잘 왔는데,
우리가 그것을 「토큰 0개」로 읽고 버렸다.

```json
{ "tokens": [], "final_audio_proc_ms": 1560, "total_audio_proc_ms": 1680, "finished": true }
```

```kotlin
// 틀린 것 — tokens 를 먼저 보고 거기서 끊는다
root.path("tokens").isArray -> Tokens(...)     // 빈 배열도 여기 걸린다
root.path("finished")...    -> Finished        // 영영 도달 못 함
```

한 메시지가 **이벤트 둘**일 수 있다. `decode` 가 리스트를 돌려주도록 바꾸고, 토큰을 먼저
낸 뒤 `finished` 를 낸다 — 남은 확정 토큰이 종료보다 먼저 발화로 나가야 한다.

### ③ 실패 경로가 봉인을 건너뛴다

```mermaid
flowchart LR
    A["조각 9개가<br/>S3 에 올라감"] --> B["stop 타임아웃"]
    B --> C["failLocked"]
    C -.->|"sealAudio 를<br/>안 부른다"| D["audio_retained = false<br/>recording_seal = NULL"]
    D --> E["CreateDiarizationJobOnMeetingEnd<br/>「소리가 없어 건너뜁니다」"]
    style D fill:#e8b8c4
```

소리는 S3 에 **7.1 MiB** 가 멀쩡히 있었다. `audio_objects` 행도 9개 다 있었다.
빠진 것은 **봉인 셋**(`audio_samples`·`capture_span_samples`·`final_chunk_seq`)뿐이었고,
화자 분리는 `audio_retained` 하나만 본다.

`failLocked` 가 `sealAudio(finalChunkSeq = null)` 를 부르게 했다. 정상 종료가 아니므로
`TRUNCATED` 가 맞다 — 브라우저가 「몇 번까지 보냈다」고 말한 숫자가 영영 없다.

### ④ 실패 경로가 남은 발화를 버린다

`<end>` 는 **침묵에서 나온다.** 쉬지 않고 이어 말하면 안 온다. 그동안 확정 토큰은
`UtteranceAccumulator` 에 쌓이는데, 실패 경로에 drain 이 없어 **통째로 사라졌다.**

실측: 50초를 이어 말한 구간에서 마지막 한 줄만 남았다.

`stop()` 에는 drain 이 있었지만 **타임아웃이면 그 줄에 도달하지 못한다.** `failLocked` 와
`disconnect` 에도 넣었다.

---

## ⑤ ~ ⑩ 화자 분리 (PRO-32)

### ⑤⑥⑦ webhook 서명 — 문서가 세 번 틀렸다

| # | 문서가 뭐라고 하나 | 실물 | 어떻게 드러났나 |
|---|---|---|---|
| ⑤ | (초안이 형식을 잘못 읽음) | `v0:{timestamp}:{body}` | codex 리뷰가 공식 문서와 대조 |
| ⑥ | 설명 문장: "**Base64 encode** the result" | **hex** (`.hexdigest()`) — 코드 예시 2곳이 그렇다 | 실물 401 |
| ⑦ | 헤더 설명: "Unix epoch timestamp in **seconds**" | **밀리초** | 진단 로그 |

⑦이 가장 지독했다. 초로 읽으면 **서기 58,600년**이 되어 창 검사에서 즉시 탈락하고,
**HMAC 은 맞는데도 401** 이 된다 — 서명을 비교할 기회조차 없다.

```
signatureLength=64                    ← hex 다 (⑥은 이미 고쳐진 상태)
timestampSkewSec=-1785291080054       ← 여기서 ⑦이 드러났다
```

**진단 로그를 넣은 그 배포에서 바로 잡혔다.** 서명도 본문도 안 싣고 **모양만** 남긴다 —
「형식이 다르다」와 「비밀이 다르다」를 가르는 데 그것으로 충분하다.

부수 실측: **업체 시계가 우리보다 299초 앞선다.** 창이 300초였으니 1초 남았다.
그건 여유가 아니라서 15분으로 넓혔다.

### ⑧ `SUBMITTED` 를 다시 집어 중복 제출한다

```mermaid
flowchart LR
    A["제출 완료<br/>stage=SUBMITTED"] --> B["lease 15분 만료"]
    B -.->|"재획득 조건에<br/>SUBMITTED 가 있으면"| C["다시 조립 · 다시 제출"]
    C --> D["과금 2배<br/>provider_job_id 덮임"]
    D --> E["먼저 보낸 잡의 결과는<br/>영영 못 받는다"]
    style D fill:#e8b8c4
    style E fill:#e8b8c4
```

워치독은 「도는 중」이면 그대로 두므로, 업체가 lease 보다 오래 걸리면 그 잡이 조립 큐로
돌아온다. 재획득 조건은 `READY` 와 **`ASSEMBLING` + lease 만료**뿐이어야 한다.
제출 뒤의 복구는 워치독 조회의 몫이다.

### ⑨ 구간 끝이 배타적이라 마지막 turn 을 버린다

구간의 끝은 배타적이라 **합본 길이와 같을 수 있다.** `toMeetingMs` 가 그것을 「합본 밖」
으로 보고 거절해 마지막 turn 이 조용히 사라졌다. `toMeetingMsAtEnd` 를 따로 뒀다.

### ⑩ 라벨 `00` 을 지정 API 가 거부한다

pyannote 는 `SPEAKER_00` 을 준다. 그대로 저장하면 라벨이 `00` 이 되는데, 지정 API 의
경로 변수 패턴이 그것을 거부해 **「분리는 됐는데 사람이 이름을 못 다는」** 상태가 됐다.

**인수 테스트가 잡았다.** 단위 테스트는 각자 자기 몫을 통과하고 있었다.

지금은 `SpeakerLabel` 이 결과 수신 시점에 `A`·`B` 로 옮긴다. 패턴은
`^[A-Z0-9]{1,8}$` 로 넓혀 뒀다 — 모르는 모양이 와도 받아낼 수 있어야 같은 일이 안 생긴다.

---

## 마이그레이션은 리허설로 지켰다

운영 덤프(V24, 발화 11,276 / 근거 722 / 세션 105)를 복원해 **실제 Flyway** 로 V25~V27 을
태웠다. 여기서 깨진 것은 **없었다.**

| 검사 | 결과 |
|---|---|
| 근거가 가리키던 발화가 끊겼나 | 0 |
| 좌표가 정확히 `note_offset_ms` 만큼 밀렸나 | 어긋남 0 |
| 역산이 원본으로 정확히 돌아오나 | 불일치 0 |
| 회의 축에서 세션 구간이 겹치나 | 0쌍 |
| 시간 역행 | 0 |
| `ddl-auto: validate` 로 앱 기동 | 통과 |

> 되돌릴 수 없는 것을 나가기 전에 **실제 데이터로 한 번 돌려 보는 것**이 가장 싸다.

---

## 회수 — 피해 회의를 되살린 방법

`0RBEXZVHHBMZS` 는 세션 셋이 전부 ③으로 죽어 화자 분리를 못 돌았다.

**`MergePlanFactory` 가 `audio_samples` 를 안 보고 `audio_objects` 에서 직접 계산**하므로,
합본 계획은 이미 만들어질 수 있는 상태였다. 막고 있던 것은 `audio_retained` 게이트뿐이다.

1. 세션 셋의 봉인 값을 `audio_objects` 에서 계산해 채움 (원본이 불변이라 앱이 쓰던 값과 동일)
2. `notes`: `audio_retained = true`, `recording_seal = 'TRUNCATED'`
3. `diarization_jobs` 1행을 `READY` 로 INSERT

스케줄러가 집어 갔고 전 구간이 실물로 통과했다 — 합본 3,717,440 샘플(손 계산과 일치),
turn 65건, 발화 35건 전부 매핑.

---

## 남은 것

| 무엇 | 왜 남았나 |
|---|---|
| **webhook 실물 검증** | ⑦ 수정 뒤 아직 정상 통과를 못 봤다. 다음 회의에서 확인 |
| `failLocked` 의 버퍼 flush | 최대 30초치를 S3 에 안 올린다. provider 이벤트 핸들러가 락을 쥔 채 부르는 경로라 그 안에서 S3 를 때리는 것이 더 위험하다 |
| 제출↔저장 사이의 죽음 | pyannote 에 멱등 키도 잡 목록 조회도 없다. 워치독이 못 줍는 유일한 구간 |
| `contested = 23/35` (66%) | **겹쳐 말해서가 아니다** — 발화(평균 6.0초)가 turn(평균 3.6초)보다 길어서다. 진짜 겹침은 232초 중 11.3초(4.9%)뿐. 지렛대는 endpointing 튜닝이나 토큰 시각으로 행 쪼개기(APP-420 이 미룬 것) |

---

## 다음에 같은 것을 안 밟으려면

1. **외부 계약은 문서의 예시 payload 를 목에 그대로 넣는다.** 우리 코드가 읽기 좋은 모양으로 쓰면 목이 코드의 거울이 된다
2. **문서가 스스로 어긋나면 코드 예시를 믿는다.** pyannote 는 설명과 예시가 세 번 갈렸고 매번 예시가 맞았다
3. **폴백 발동은 0이어야 정상인 지표로 본다.** 워치독이 도는 것 자체가 webhook 이 샌다는 신호다
4. **로그 플레이스홀더와 인자 개수를 센다.** SLF4J 는 안 죽고 조용히 자리만 민다
5. **실패 경로도 정상 경로와 같은 것을 남긴다.** 봉인·발화 저장이 성공 경로에만 있으면, 실패하는 순간 데이터가 사라진다

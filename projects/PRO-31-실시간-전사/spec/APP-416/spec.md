# APP-416 — S3 30초 조각 적재와 ACK

> [PRO-31 실시간 전사](../../prd.md) · 담당 heymoa-server · 선행 [APP-414](../APP-414/spec.md)(스키마)

**소리를 처음으로 남긴다.** 지금은 마이크에서 받은 바이트를 업체로 흘리고 그 자리에서 버린다.
이 이슈가 끝나야 [PRO-32](../../../PRO-32-화자-분리/prd.md)가 조립할 원본이 생긴다.

**공백 판정이 같은 이슈에 들어 있다.** 공백은 적재 결과로만 판정되고,
`chunk_seq` 연속성을 보는 코드가 곧 적재 코드다.

## 정한 것

| 무엇 | 어떻게 | 왜 |
|---|---|---|
| **flush는 크기가 아니라 타이머** | 30초 · **설정값** | 바이트 임계면 **조용한 회의가 영영 안 밀린다** |
| **종료할 때 전부 민다** | SIGTERM 훅 | 죽는 원인의 대부분이 **배포**다. 밀면 그 유실이 0이 된다 |
| **버퍼에 상한을 둔다** | 5 MB · 넘으면 앞에서 버린다 | **S3 때문에 전사가 멈추면 안 된다** |
| **캡처 점프에서도 flush** | `capture_samples`가 벌어지면 | 오브젝트가 공백을 품으면 「어디서 잘라도 유효」가 깨진다 |
| **조건부 PUT** | `If-None-Match: *` | 재시도가 기존 것을 안 덮는다 |
| **409/412면 checksum 대조** | 같으면 성공으로 친다 | 우리가 이미 쓴 것이다 |
| **키에 세대 구분자 없음** | `notes/{noteId}/sessions/{sessionId}/{objectSeq}` | 세션당 쓰는 사람이 **하나뿐**이라 갈릴 일이 없다 |
| **`objectSeq`는 zero-padding** | 고정 폭 | **S3 나열은 문자열 순서다** |
| **멀티파트 안 쓴다** | 30초 조각 | 5 MiB 최소 제한 = **2분 44초**. 죽으면 통째로 사라진다 |
| **ACK는 S3 쓰기 뒤에** | `throughChunkSeq` 누적값 | 「보냈다」와 「내구 저장했다」는 다르다 |
| **공백 표를 안 만든다** | 셋 다 유도 | 유도되는 것을 저장하면 두 곳이 갈라진다 |

## 흐름

```mermaid
flowchart LR
    IN["조각<br/>chunkSeq · captureSamples"] --> BUF["서버 버퍼"]
    BUF -->|"30초 또는 캡처 점프"| PUT["조건부 PutObject"]
    PUT --> OBJ[("note/session/g{gen}/{objectSeq}")]
    OBJ --> ROW["audio_objects INSERT<br/>state=COMMITTED"]
    ROW --> ACK["ack: throughChunkSeq"]
    ACK -.-> IN
    BUF -.->|"동시에"| SN["Soniox · APP-417"]

    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class IN,BUF,PUT,ACK,ROW srv
    class OBJ db
    class SN ext
```

**버퍼가 두 소비자를 먹인다.** S3와 Soniox가 같은 바이트를 본다 — 업체가 죽어도 소리는
정상으로 쌓인다. 업체가 붙으면 **거기서부터** 이어 간다 — 되밀기는
[APP-417](../APP-417/spec.md) 에서 철회했다.

## 조각을 받으면 무엇을 하나

```
1. 헤더 검증 — chunkSeq ≥ 0, captureSamples ≥ 0, 본문 짝수 바이트, ≤ 32,000
2. 버퍼에 append (chunkSeq, captureSamples, bytes)
3. flush 조건인가?
     - 버퍼의 첫 조각으로부터 30초가 지났다
     - 또는 방금 조각의 captureSamples 가 이어지지 않는다 (점프)
4. flush → PutObject → audio_objects INSERT → ack
```

### 왜 캡처 점프에서 자르나

오브젝트 하나가 공백을 품으면 **그 오브젝트를 그대로 들었을 때 소리가 튄다.**
`capture_start_samples`는 오브젝트의 **시작** 위치 하나뿐이라 안쪽 공백을 표현할 자리가 없다.

```
자르지 않으면:  [ 10초 소리 | 20초 공백 | 10초 소리 ]  ← bytes ÷ 2 = 20초인데 span 은 40초
자르면:        [ 10초 ]  (공백)  [ 10초 ]              ← 각각 bytes ÷ 2 = span
```

**오브젝트 안에서는 `bytes ÷ 2`가 곧 그 오브젝트의 길이여야 한다.** 그게 유도의 전제다.

### 조건부 PUT이 409/412로 튕기면

```
1. 기존 오브젝트의 checksum 을 읽는다
2. 우리가 쓰려던 것과 같으면 → 성공으로 친다 (재시도였다)
3. 다르면 → **버그다.** 이 키를 쓰는 사람은 하나뿐이어야 한다. 오류로 올린다
```

## 공백 셋을 어떻게 유도하나

**표가 없다.** 셋 다 세션과 오브젝트에서 나온다.

```
오브젝트 사이의 빈칸
  = 다음.capture_start_samples − (이전.capture_start_samples + 이전.bytes ÷ 2)

  chunk_seq 가 이어져 있다  →  CAPTURE   (브라우저가 못 잡았다)
  chunk_seq 에 구멍이 있다  →  UPLOAD    (우리가 못 받았다)

세션과 세션 사이         →  PAUSE     (사람이 중지했다)
```

| 종류 | 어디서 | 왜 정확한가 |
|---|---|---|
| `CAPTURE` | `capture_samples` 점프 | AudioWorklet의 `currentFrame`이 정수 샘플로 준다 |
| `UPLOAD` | `chunk_seq` 구멍 | 번호가 유실 판정의 유일한 근거 |
| `PAUSE` | 세션 사이 | 세션마다 `note_offset_ms`가 있으니 몇 번이든 정확하다 |

**재전송과 헷갈리지 않는다.** 버퍼가 20초 뒤 몰아 보내도 그 조각들은 자기 `captureSamples`를
갖고 있어 **제자리에 꽂힌다.** 도착 시각이 아니라 캡처 시각이 좌표를 정한다.

### `gapId`는 결정적이어야 한다

저장된 행이 없으므로 **유도한 구간에서 결정적으로** 만든다. 같은 회의를 두 번 조회하면
같은 값이어야 화면의 key가 안 흔들린다.

```
gapId = short_hash("{sessionId}:{kind}:{startSamples}")
```

TSID가 아니므로 **13자 제약을 안 건다**([api.md](../APP-414/api.md#gaps는-겹칠-수-있다)).

### 겹침을 허용한다

캡처가 끊기면 업로드도 끊긴다. **겹친 채로 내보내고** 화면이 합친다([APP-418](../APP-418/spec.md)).
서버가 미리 합치면 어느 원인이었는지가 사라진다.

## 세션의 길이가 둘이 되는 자리

```
audio_samples        = Σ (오브젝트.bytes ÷ 2)        ← 소리가 있는 샘플
capture_span_samples = 마지막.capture_start_samples + 마지막.bytes ÷ 2

capture_span_samples ≥ audio_samples
차이 = 그 세션이 잃은 소리
```

**다음 세션의 `note_offset_ms`는 `capture_span_samples` 합에서 나온다.**
`audio_samples`로 더하면 잃은 만큼 뒤가 당겨진다.

세션이 끝날 때 둘을 같이 확정한다.

## 죽으면 얼마나 잃나

버퍼에 있고 아직 S3에 없는 것이 날아간다. **최대 30초 · 평균 15초.**

**잃는 것은 소리지 전사가 아니다.** 버퍼가 두 소비자를 먹이고, Soniox 쪽은 발화마다 이미
DB 에 들어가 있다.

| | |
|---|---|
| 회의록 텍스트 | **남는다** |
| 화면 | 그 구간이 `UPLOAD` 공백으로 보인다 (`chunk_seq` 구멍) |
| PRO-32 | 합본에 구멍 → 그 구간 발화는 겹침 0 → **화자가 안 붙는다** |
| 재생 | 그 30초는 다시 못 듣는다 |

### 흔한 원인은 배포다 — 종료 훅으로 막는다

`stop_grace_period: 30s` · Spring graceful shutdown 20초가 **이미 있다.** SIGTERM 을 받으면
열린 세션의 버퍼를 전부 flush 하고 나간다.

```
SIGTERM → 새 조각 수신 중단 → 모든 세션 버퍼 flush → PutObject → INSERT → 종료
```

**이게 간격을 줄이는 것보다 크다.** 30 → 10초로 줄여도 배포 유실은 3분의 1로 줄 뿐인데,
훅 하나면 그 원인이 통째로 사라진다. 남는 것은 SIGKILL · OOM · EC2 정지뿐이고 그것은 드물다.

> flush 가 유예 시간을 넘기면 그때는 잘린다. 세션당 1 MB 미만이라 정상 상황에서는 안 넘지만,
> **유예 안에 못 끝내면 미련 없이 나간다** — 종료를 막는 것이 더 나쁘다.

### S3 가 죽으면 버퍼가 무한히 커진다

PUT 이 실패하면 재시도하는데, S3 가 5분 나가면 **세션당 9.6 MB** 다. 동시 회의 10개면 100 MB.

**세션당 5 MB(약 2.5분)에서 앞에서부터 버린다.** 버린 조각은 `chunk_seq` 구멍으로 남아
`UPLOAD` 공백이 된다.

**소리를 잃는 것은 열화지만 전사가 멈추는 것은 장애다.** S3 사고가 회의를 죽이면 안 된다.

## ACK 주기 — 여기서 정한다

[APP-414가 미정으로 남긴 것](../APP-414/spec.md#확인-못-한-것)이다.

**적재 성공 직후에만 보낸다.** 30초마다 한 번이고, 캡처 점프가 있으면 더 자주다.

| 대안 | 왜 안 하나 |
|---|---|
| 조각마다 | 초당 10개. 하행이 늘고 **의미가 없다** — 아직 S3에 없다 |
| 주기적 타이머 | 적재와 무관한 시각에 보내면 **거짓말이 될 수 있다** |

**누적값이라 web은 어느 주기든 돈다.** 재전송 버퍼가 `throughChunkSeq` 이하를 버릴 뿐이다.

브라우저 버퍼가 10 MB(약 5분)이고 ACK가 30초마다면 **여유는 10배**다.

## `capture_state`

살아 있는 동안만 존재한다. **회복하면 사라지고 조회 응답에 안 남는다.**

| 값 | 언제 |
|---|---|
| `LIVE` | 정상 |
| `DEGRADED` | 소리는 쌓이는데 전사만 끊김 ([APP-417](../APP-417/spec.md)이 트리거) |

## 세대 펜싱을 두지 않는다 (2026-08-18)

[APP-414가 미정으로 남긴 것](../APP-414/spec.md#확인-못-한-것)을 **여기서 닫는다 — 안 만든다.**

> **한 세션을 쓰는 사람은 처음부터 끝까지 하나다.**

세션은 그 브라우저의 WebSocket 에 묶여 있다. 서버가 죽으면 소켓이 끊기고, web 에는 세션 내
재연결이 없어 브라우저는 **새 세션을 연다**([APP-415](../APP-415/spec.md)). 인계가 없으니
펜싱할 대상도 없다. `transcription_sessions.generation` 컬럼과 S3 키의 `g{gen}` 을 둘 다 뺐다.

**나중에 워치독이 세션을 대신 닫게 되어도**([APP-417](../APP-417/spec.md)) 카운터는 안 필요하다.
워치독이 쓰는 것은 종료 상태뿐이라 **상태가 곧 토큰**이다.

```sql
UPDATE transcription_sessions
   SET status = 'INTERRUPTED', ended_at = ?
 WHERE id = ? AND status = 'ACTIVE'   -- 0행이면 남이 이미 닫았다
```

읽고 비교하고 쓰면 그 사이가 비어 TOCTOU 다. **어느 쪽이든 단일 조건부 UPDATE 하나여야 한다** —
그 부분은 안 바뀐다.

혼동하기 쉬운 것: 메모리의 `providerStreamSeq`(옛 이름 `connectionGeneration`)는 **다른 것**이다.
STT 소켓 재연결마다 오르고, 교체된 옛 소켓의 늦은 이벤트를 버리는 데만 쓴다. DB 와 무관하다.

## 봉인 — 판정이지 스냅샷이 아니다

```mermaid
flowchart LR
    A["기록 중"] -->|"stop 의 finalChunkSeq 도달<br/>+ chunk_seq 연속<br/>+ 전부 COMMITTED"| B["COMPLETE"]
    A -->|"워치독이 닫음"| C["TRUNCATED"]
    B --> D["PRO-32 진행"]
    C --> D

    classDef ok fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef bad fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    class B ok
    class C bad
```

**`recording_manifest`를 안 만든다.** `audio_objects`가 불변이라 다시 읽으면 같은 답이다.
봉인은 「이제 그만 기다린다」는 **마감 시한 판정**이지 불변 행의 사본이 아니다.

**잘린 것을 완전한 것처럼 넘기지 않는 것**이 전부다. 잘려도 진행은 하되 사용자와 PRO-32가
그 사실을 안다.

> 실제 봉인 판정 코드는 세션 종료와 함께 도므로 [APP-417](../APP-417/spec.md)이 진다.
> 여기서는 **판정에 필요한 값**(`chunk_seq` 연속성 · 오브젝트 상태)을 만든다.

## 업체가 죽은 구간은 기록하지 않는다

Soniox가 죽어도 **소리는 정상으로 쌓인다.** 그래서 이 구간에는 「샘플이 없다」는 흔적이 없고,
글이 빈 것이 **아무도 말을 안 한 것과 바이트로 구분되지 않는다.**

| 왜 안 남기나 | |
|---|---|
| **소리가 S3 에 남는다** | 못 받아쓴 구간도 **나중에 다시 전사할 수 있다.** 영구 손실이 아니다 |
| **소리가 S3에 남는다** | 못 메운 구간도 **나중에 다시 전사할 수 있다.** 영구 손실이 아니다 |
| **살아 있는 동안은 보인다** | `capture_state: DEGRADED`가 나간다 |

**감수하는 것** — 업체가 죽어 있던 구간은 끝난 뒤 침묵과 구분되지 않는다. 재연결 한 번당
1.4~16.1초(APP-265 관측)이고, 되밀기로 메우려던 계획은 [APP-417](../APP-417/spec.md) 에서
철회했다 — 따라잡지 못하면 회의 끝까지 뒤처진다.

> **되돌릴 신호.** `DEGRADED` 체류 시간이 관측에서 유의미하게 잡히면 그때 구간을 남긴다.
> 자리는 `notes`의 jsonb 컬럼 하나면 되고, 표를 만들 일은 아니다.

## 하는 것

1. 세션 버퍼 — 30초(설정값) 타이머 + 캡처 점프 flush · **5 MB 상한**
2. 조건부 `PutObject` + checksum 대조 재시도
3. `audio_objects` INSERT (`capture_start_samples` 포함)
4. `ack` 발행 (적재 직후, 누적 `throughChunkSeq`)
5. 공백 유도 쿼리 + 결정적 `gapId`
6. 세션 종료 시 `audio_samples` · `capture_span_samples` 확정
7. `capture_state` 발행 (`DEGRADED`↔`LIVE` — 업체 재연결 경로에서)
8. `GET /transcript`의 `gaps[]` 채우기
9. **종료 훅** — SIGTERM 에 모든 세션 버퍼 flush

## 안 하는 것

- **멀티파트 업로드** — 위
- **공백 표** — 유도한다
- **업체 끊김 구간 기록** — 위
- **`recording_manifest`** — 위
- **세대 펜싱** — 위. 쓰는 사람이 하나뿐이다
- **유실량을 열로 저장** — `chunk_seq` 구멍에서 유도한다

## 다 됐다고 판단하는 기준

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| D1 | 조각을 60초 흘린다 | 오브젝트 **2개** · `bytes`가 각각 960,000 |
| D2 | 20초 캡처 점프를 넣는다 | 점프 자리에서 **잘리고** `CAPTURE` 공백이 정확히 20초 |
| D3 | `chunk_seq` 5개를 빠뜨린다 | `UPLOAD` 공백. `CAPTURE`가 아니다 |
| D4 | 같은 오브젝트를 두 번 PUT | 두 번째가 409 → checksum 같음 → **성공** |
| D5 | 종료된 세션에 조각을 보낸다 | 거절되고 오브젝트가 안 생긴다 |
| D6 | 같은 회의를 두 번 조회 | `gapId`가 **동일** |
| D7 | 캡처 점프가 있는 세션 | `capture_span_samples > audio_samples` |
| D8 | 30초 적재 뒤 | `ack.throughChunkSeq`가 그 구간의 마지막 번호 |
| D9 | 적재 15초 시점에 SIGTERM | **오브젝트가 생기고** 15초치가 들어 있다 |
| D10 | S3 를 막고 6분 흘린다 | 전사는 계속되고, 버퍼가 5 MB 에서 멈추고, `UPLOAD` 공백이 생긴다 |

## 확인 못 한 것

| 무엇 | 어떻게 닫나 |
|---|---|
| 버퍼 상한 5 MB 가 맞나 | 동시 회의 N개 × 5 MB 가 힙에 앉는다. 동시 회의 수를 실측해서 조인다 |
| S3 PUT 지연이 ACK를 얼마나 늦추나 | 관측 |
| 캡처 점프 임계 | 1샘플 차이로 자르면 오브젝트가 파편화된다. **최소 점프 크기**를 정해야 한다 |

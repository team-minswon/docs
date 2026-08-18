# APP-419 — 합본 FLAC 조립과 pyannote 제출

> [PRO-32 화자 분리](../../prd.md) · 담당 heymoa-server
> · 선행 [APP-417](../../../PRO-31-실시간-전사/spec/APP-417/spec.md)(봉인)
> · 세부 구조는 [architecture.md](architecture.md)

**소리를 처음으로 밖에 보낸다.** 지금까지는 우리 안에서만 돌았다.

**운영 격리가 같은 이슈에 들어 있다.** ffmpeg 없이 조립을 켜면 **첫 배포에서 잘린다** —
나중에 붙이는 것이 아니라 같은 이슈다.

## 정한 것

| 무엇 | 어떻게 | 왜 |
|---|---|---|
| **바이트 concat** | 세션 순서대로 이어 붙인다 | PCM은 **어디서 잘라도 유효**하다. 실측 단계가 없다 |
| **FLAC 무손실** | `ffmpeg -f s16le -ar 16000 -ac 1 -i - -c:a flac` | pyannote가 압축을 권한다. 1시간 115 MB → **60 MB** |
| **무음을 안 넣는다** | 세션별 원점으로 되짚는다 | 파일이 커지고 **업체 과금이 는다** |
| **재인코딩 판정이 없다** | 파라미터가 우리 것이다 | 세션 간 레이트가 다를 때만 리샘플 |
| **`provider_job_id`를 즉시 저장** | 응답 받자마자 | **결과 보존이 24시간**이다. 없으면 복구 불가 |
| **webhook은 raw body로 검증** | 파싱 전에 | 파싱 뒤 재직렬화하면 서명이 안 맞는다 |
| **잡이 큐다** | `diarization_jobs` | `analysis_jobs`와 같은 패턴. SQS를 안 쓴다 |
| **turn을 회의 축으로 저장** | 변환해서 넣는다 | 조인마다 변환하면 한 번 빠뜨렸을 때 **조용히 틀린다** |
| **조립 전에 lease를 영속화** | 외부 작업 전에 | Spring 20초 · Docker 30초라 **장시간 조립은 반드시 중단된다** |

## 조립

```mermaid
flowchart TB
    subgraph S1["세션 1"]
        A1["0000"] --> A2["0001"] --> A3["0002"]
    end
    subgraph S2["세션 2"]
        B1["0000"] --> B2["0001"]
    end

    S1 -->|"① 바이트 연결"| C["② 세션 순서대로 concat"]
    S2 -->|"① 바이트 연결"| C
    C --> RAW[("합본 PCM")]
    RAW --> FL["③ FLAC 인코딩 (무손실)"]
    FL --> OUT[("제출용 파일")]

    classDef seg fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef op fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef file fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    class A1,A2,A3,B1,B2 seg
    class C,FL op
    class RAW,OUT file
```

```
합본 오프셋 N 바이트  →  샘플 N/2  →  시각 N/2/16000 초
```

**실측 단계가 없다.** 초안의 「경계별 샘플 실측」은 PCM에서 잴 것이 없어 사라졌다.

### 크기 검산

```
기대 = Σ (세션.audio_samples) × 2 byte
실제 = concat 결과 바이트 수

다르면 중단한다 — 조립이 조각을 빠뜨렸다는 뜻이다
```

**이 검산이 없으면 짧은 합본을 정상으로 제출**하고, 뒤의 turn 좌표가 통째로 밀린다.

### 왜 무음을 안 넣나

> **PCM에서는 무음 채우기가 공짜다.** `new Int16Array(n)`이고 FLAC이 0을 극단적으로 잘
> 압축한다. 넣으면 **합본 오프셋 = 회의 축 시각**이 되어 좌표 변환이 통째로 사라진다.

그래서 이건 **엔지니어링이 아니라 비용 판단**이다. **pyannote 과금이 오디오 길이 기준인지만
확인하면 정할 수 있고, 이 이슈에서 함께 본다.**

길이 기준이 아니면 **무음을 넣는 쪽이 단순하다** — [APP-420](../APP-420/spec.md)의 변환이 없어진다.

### 업체만 죽었던 구간은 구멍이 아니다

소리는 정상이라 합본에 그대로 들어간다. PRO-31이 그 구간을 아예 안 남기므로
**여기서는 보이지도 않는다.**

## 좌표 — `file_offset_samples`

```
세션 N의 file_offset_samples = Σ (세션_i.audio_samples)  for i < N
```

**표를 안 만든다.** 앞선 세션들의 `audio_samples` 누적합이라 계산으로 나온다.
초안의 `span_offsets`가 그래서 사라졌다.

> **회의 축까지의 변환을 이 이슈가 가져왔다 (2026-08-18).** 초안은 [APP-420](../APP-420/spec.md)에
> 뒀는데, **결과를 받아 turn 을 저장하는 쪽이 회의 축으로 쓴다.** 변환이 저장하는 자리에
> 없으면 그 값을 읽는 모든 곳이 각자 변환하게 되고, 그것이 「조인마다 변환하면 조용히
> 틀린다」로 이미 금지한 모양이다.
>
> 되짚기가 **다섯 단계**이고 그중 둘이 빠뜨리기 쉽다.
>
> ```
> 합본 샘플 → 세션 찾기 → 세션 안 소리 샘플
>          → 캡처 샘플 (조각 사이 공백을 되돌린다)      ← ①
>          → 세션 캡처 원점을 뺀다 (0 이 아니다)         ← ②
>          → note_offset_ms 를 더한다
> ```
>
> ①을 빼먹으면 공백 뒤가 전부 당겨지고, ②를 빼먹으면 회의가 통째로 뒤로 밀린다.
> `MergePlan` 단위 테스트 9건이 둘 다 못박는다.

**조립이 입력 행을 하나도 안 고친다.** 오프셋이 누적합이라 계산으로 나오고, 그래서
**재시도가 항상 같은 입력을 본다.**

## pyannote 계약

> 조사일 2026-08-17. [제출](https://docs.pyannote.ai/api-reference/diarize) ·
> [webhook 검증](https://docs.pyannote.ai/webhooks/verifying-webhooks) ·
> [데이터 보존](https://docs.pyannote.ai/data-retention)

**제출** — `POST https://api.pyannote.ai/v1/diarize` (Bearer)

| 파라미터 | 우리 값 |
|---|---|
| `url` | 합본의 presigned URL |
| `webhook` | 결과 수신 주소 |
| `model` | `precision-2` 또는 `community-1` 〔미정〕 |
| `numSpeakers` / `minSpeakers` / `maxSpeakers` | **참석자 수 힌트** 〔질문 4〕 |
| `exclusive` | 겹친 발화 제거 〔질문 5〕 |
| `confidence` · `turnLevelConfidence` | 신뢰도 |
| `transcription` | **안 쓴다** — 우리가 이미 전사한다 |

**응답** — `{ jobId, status }`. `pending`·`created`·`running`·`succeeded`·`failed`·`canceled`.

> **`jobId`를 받는 즉시 저장한다.** webhook이 유실되면 이것으로만 복구할 수 있다.

| 한도 | 값 |
|---|---|
| 파일 크기 | **1 GiB** (5시간 ≈ 72 MB) |
| 오디오 길이 | 24시간 |
| **결과 보존** | **24시간** — 조회 fallback을 이 안에 둬야 한다 |

## webhook

| | |
|---|---|
| 언제 오나 | **터미널 상태만** — `succeeded`·`failed`·`canceled` |
| 검증 | `X-Signature`(base64) · `X-Request-Timestamp`(unix 초) |
| `webhookStatusOnly` | `true`면 `jobId`·`status`만 → **결과를 다시 조회** |

**raw body로 서명을 검증한다.** Spring이 JSON을 객체로 바꾼 뒤 다시 문자열로 만들면
공백·키 순서가 달라져 **서명이 절대 안 맞는다.**

**타임스탬프 허용 창**을 둔다 — 오래된 요청을 재생 공격으로 거른다.

### 결과가 두 번 오면

```mermaid
sequenceDiagram
    autonumber
    participant PY as pyannote
    participant S as server
    participant DB as PostgreSQL

    PY-->>S: webhook (job A)
    S->>DB: turn 저장 · 화자 배정
    Note over DB: 사람이 화자1을 김철수로 고친다
    PY-->>S: webhook (job A · 재전송)
    S->>DB: 같은 job_id → turn 그대로
    Note over S,DB: 사람 정정은 안 건드린다
    S-->>PY: 200
```

**`job_id`가 멱등 키다.** turn이 `job_id`를 가리키므로 재시도로 새 잡이 돌아도
**옛 turn과 안 섞인다.**

### 워치독 조회 복구

```mermaid
sequenceDiagram
    autonumber
    participant WD as 워치독
    participant DB as PostgreSQL
    participant PY as pyannote

    WD->>DB: submitted_at 초과 + provider_job_id 있음
    WD->>PY: 상태 조회
    alt succeeded
        PY-->>WD: 결과
        WD->>DB: turn 저장 · 매핑 · 확인대기
    else 아직 running
        WD->>DB: 다음 주기로
    else 24시간 지남 · failed
        WD->>DB: outcome = 실패 · 확인대기 (화자 없이)
    end
```

⚠️ **「확인 대기」는 지연 지표·알람에서 뺀다.** 안 그러면 사용자가 안 들어온 회의가
전부 장애로 잡힌다.

## 상태 — 두 열로 가른다

```mermaid
stateDiagram-v2
    [*] --> 준비됨
    준비됨 --> 조립중
    조립중 --> 분리중
    조립중 --> 확인대기: 조립 실패
    분리중 --> 확인대기
    분리중 --> 확인대기: 업체 실패 · 시간 초과
    확인대기 --> 확정됨: 이름을 단다
    확인대기 --> 확정됨: 건너뛴다
    확정됨 --> [*]
```

**진행 단계와 결과를 두 열로 가른다.** 업체가 실패해도 확인 대기까지 가야 하는데,
한 열이면 **실패했다는 사실이 사라진다.** `확인대기 + 실패`가 **정상 조합**이다.

## 운영 격리 — 같은 이슈다

| 무엇 | 왜 |
|---|---|
| **ffmpeg를 이미지에 넣는다** | 없으면 첫 배포에서 조립이 통째로 실패한다 |
| **디스크 쿼터** | 합본 임시 파일이 **root overlay를 채우면 API도 같이 멈춘다** |
| **배포 유예** | 조립 중 컨테이너가 죽으면 lease가 남는다. graceful shutdown |
| **lease를 외부 작업 전에 영속화** | **Spring 20초 · Docker 30초라 장시간 조립은 반드시 중단된다.** 워치독이 재개해야 한다 |

**임시 파일은 전용 볼륨에.** root overlay를 쓰면 조립 하나가 서버 전체를 멈춘다.

## 여기서 함께 재는 것

이슈로 안 자른다. **만들면서 재는 것이 자연스럽다.**

| 무엇 | 왜 지금 |
|---|---|
| **pyannote 과금이 오디오 길이 기준인가** | 무음 채우기 판단이 여기 달렸다. **자동 실행을 재검토할 트리거** |
| **presigned URL fetch 지연** — 합본이 크면 느린가 | 제출이 도는 순간 값이 나온다 |
| **경계 무음의 화자 섞임** — 넣을지, 넣으면 길이 | 세션 경계에서 두 사람이 이어지면 임베딩이 섞인다 |
| **Soniox vs pyannote 화자 정확도** | [판정의 숫자가 남아 있지 않다](../../prd.md#-분기가-닫혔다--pyannote로-간다). 같은 회의로 다시 재는 유일한 기회 |

## 하는 것

1. `diarization_jobs` · `diarization_turns` 스키마 (Flyway) — **`speaker_assignments` 는 [APP-421](../APP-421/spec.md)로 옮겼다.** 화자 지정이 그 표를 쓰는 유일한 주체다
2. ~~`notes`에 `merged_*` · `diarization_*`~~ → **`diarization_jobs` 에 뒀다 (2026-08-18).**
   조립 산출물은 **잡의 상태**이지 노트의 속성이 아니다 — 재시도하면 바뀌는 값이라 노트에
   두면 「어느 잡이 만든 것인가」가 사라지고, 노트를 읽는 화면들이 조립 중간 상태를 본다
3. 잡 행 생성(한 트랜잭션) + CAS 집기
4. 세션별 바이트 concat + FLAC + **크기 검산**
5. presigned URL 발급 + 제출 + **`provider_job_id` 즉시 저장**
6. webhook 엔드포인트 — **raw body 서명 검증** + 타임스탬프 창 + 멱등
7. 워치독 조회 복구 (24시간 상한)
8. `webhookStatusOnly` 대응 — 결과 재조회
9. **운영 격리** — ffmpeg 이미지 · 전용 볼륨 · graceful shutdown

## 안 하는 것

- **무음 채우기** — 위. 과금 확인 뒤 뒤집을 수 있다
- **손실 압축** — 아끼는 46 MB가 전송으로 **3초**다
- **`transcription` 파라미터** — 우리가 이미 전사한다
- **큐 인프라(SQS 등)** — DB 행이 큐다
- **Lambda로 빼기** — [ADR 0023](../../../../adr/0023-assembly-as-vpc-less-lambda.md) 참조. 서버로 간다
- **재인코딩 전략 판정** — 파라미터가 우리 것이다

## 다 됐다고 판단하는 기준

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| D1 | 세션 3개짜리 회의를 조립 | 바이트 수 = `Σ audio_samples × 2` |
| D2 | 조각 하나를 지우고 조립 | **크기 검산에서 중단** |
| D3 | FLAC을 디코드 | 샘플 수가 합본 PCM과 **동일** |
| D4 | 같은 webhook을 두 번 | turn이 **안 늘고** 사람 정정이 살아 있다 |
| D5 | 서명을 틀리게 | **401** · turn 안 생김 |
| D6 | webhook을 안 보낸다 | 워치독이 **조회로 가져온다** |
| D7 | 24시간 넘김 | `outcome = 실패` + **확인대기** |
| D8 | 조립 중 컨테이너를 죽인다 | lease가 남고 워치독이 **재개** |
| D9 | 발화 0건 회의 | `outcome = 성공` + turn **0개** |

## 확인 못 한 것

| 무엇 | 어떻게 닫나 |
|---|---|
| `model` — `precision-2` vs `community-1` | 가격·정확도를 콘솔에서 |
| `numSpeakers` 힌트를 줄까 | 질문 4. 참석자 수가 정확하지 않을 수 있다 |
| `exclusive` | 질문 5. **원래 결과를 바꾸는 게 아니라 별도 결과를 추가**한다 — 어느 쪽을 APP-420 입력으로 쓸지 |
| `TRUNCATED` 회의를 조립하나 | PRO-31 질문 2 |
| 구간 겹침 질의 인덱스 | 실제 질의와 데이터량을 보고 |

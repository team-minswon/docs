# APP-419 — 조립 파이프라인과 운영 격리

> [APP-419 spec](spec.md) · 담당 heymoa-server

spec이 「무엇을」이라면 이 문서는 **「죽어도 이어지나」**다.
조립은 **몇 분짜리 외부 작업**이고 컨테이너는 30초 만에 죽을 수 있다.

## 왜 이게 어려운가

| | 값 |
|---|---|
| Spring graceful shutdown | **20초** |
| Docker `SIGKILL` | **30초** |
| 1시간 회의 조립 + FLAC | 수십 초 ~ 몇 분 |
| pyannote diarization | **몇 분** |

> **장시간 조립은 반드시 중단된다.** 「가끔 죽는다」가 아니라 **배포할 때마다** 죽는다.

그래서 설계의 중심이 「빠르게 하기」가 아니라 **「어디까지 갔는지 남기기」**다.

## 층

```mermaid
flowchart TD
    SCHED["DiarizationScheduler<br/>DB 행을 집는다"]
    LEASE["JobLease<br/>CAS 로 집고 하트비트"]
    ASM["Assembler<br/>concat + FLAC"]
    SUB["PyannoteSubmitter"]
    HOOK["webhook 엔드포인트"]
    WD["Watchdog<br/>조회 복구"]
    DB[("diarization_jobs<br/>diarization_turns")]
    S3[("S3")]
    PY["pyannote"]

    SCHED --> LEASE --> ASM --> S3
    ASM --> SUB --> PY
    SUB -->|"provider_job_id 즉시"| DB
    PY -.->|"터미널 상태"| HOOK --> DB
    WD -->|"webhook 유실"| PY
    WD --> DB

    classDef own fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    class SCHED,LEASE,ASM,SUB,HOOK,WD own
    class PY,S3 ext
```

## 잡을 집는 법 — CAS 하나

`analysis_jobs`와 같은 패턴이다. [ADR 0006 — DB 행이 큐](../../../../adr/0006-db-row-as-queue.md).

```sql
UPDATE diarization_jobs
   SET stage = '조립중', lease_owner = ?, lease_expires_at = now() + interval '5 minutes'
 WHERE id = (SELECT id FROM diarization_jobs
              WHERE stage = '조립대기'
                 OR (lease_expires_at < now() AND stage IN ('조립중','제출됨'))
              ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
RETURNING *;
```

**`SKIP LOCKED`가 있어야** 서버 두 대가 같은 잡을 안 집는다.
**만료된 lease를 다시 집는 조건**이 재개 경로다 — 죽은 서버의 잡이 여기로 돌아온다.

## 죽어도 이어지는 순서

**모든 외부 작업 전에 상태를 먼저 쓴다.**

```mermaid
sequenceDiagram
    autonumber
    participant J as Job
    participant DB as PostgreSQL
    participant S3 as S3
    participant PY as pyannote

    J->>DB: stage = 조립중 (lease)
    J->>S3: 조각 GET → concat → FLAC
    J->>S3: 합본 PUT
    J->>DB: merged_s3_key 저장 ← 여기서 죽으면 조립만 다시
    J->>PY: POST /diarize
    PY-->>J: { jobId }
    J->>DB: provider_job_id 저장 · stage = 제출됨 ← 최우선
    Note over J,DB: 여기서 죽어도 워치독이 jobId 로 복구한다
```

| 죽는 지점 | 재개하면 |
|---|---|
| 조립 중 | lease 만료 → **처음부터 다시 조립.** 입력이 불변이라 같은 결과 |
| 합본 PUT 뒤, `merged_s3_key` 저장 전 | 다시 조립. **S3에 고아 객체가 남는다** — 수명주기로 청소 |
| 제출 뒤, `provider_job_id` 저장 전 | **가장 나쁘다.** 잡이 도는데 우리가 모른다 → 다시 제출(중복 과금) |
| `provider_job_id` 저장 뒤 | 워치독이 조회로 복구 |

> **세 번째 줄이 `provider_job_id`를 즉시 저장하는 이유다.** HTTP 응답을 받은 다음 줄에서 쓴다.

## 조립을 어떻게 스트리밍하나

**합본 전체를 메모리에 안 올린다.** 1시간이면 115 MB이고 동시 회의가 여럿이면 그대로 OOM이다.

```
S3 조각 GET (스트림)
   → 순서대로 OutputStream 에 write
   → ffmpeg stdin 으로 파이프
   → ffmpeg stdout → 임시 파일 (전용 볼륨)
   → 임시 파일을 S3 PUT
```

**임시 파일이 필요한 이유** — S3 PUT은 길이를 미리 알아야 한다. FLAC 인코딩 결과 크기는
인코딩이 끝나야 안다.

⚠️ **임시 파일을 root overlay에 두지 않는다.** 채우면 **API도 같이 멈춘다.**
전용 볼륨 + 디스크 쿼터.

```yaml
# docker-compose / task definition
volumes:
  - diarization-tmp:/var/tmp/diarization    # 전용
environment:
  HEYMOA_DIARIZATION_TMP_DIR: /var/tmp/diarization
```

**끝나면 지운다.** `finally` 블록이지 스케줄러가 아니다 — 스케줄러에 맡기면
그 사이에 디스크가 찬다.

## ffmpeg

```
ffmpeg -f s16le -ar 16000 -ac 1 -i - -c:a flac -
```

| | |
|---|---|
| 이미지에 넣는다 | 없으면 **첫 배포에서 조립이 통째로 실패한다** |
| 버전을 고정한다 | FLAC 인코더가 바뀌면 결과 크기가 달라진다 |
| stderr를 읽는다 | 실패 원인이 거기 있다. 안 읽으면 「exit 1」만 남는다 |
| 타임아웃 | 실시간의 수십 배로 도는데 안 끝나면 뭔가 잘못된 것이다 |

**세션 간 샘플레이트가 다르면** 그 세션만 `-af aresample=16000`으로 통과시키고
`merged_resampled = true`를 남긴다.

## webhook 검증

```kotlin
// raw body 여야 한다. @RequestBody String 로 받고 파싱은 그 뒤에
fun verify(rawBody: String, signature: String, timestamp: String): Boolean {
  if (abs(now - timestamp) > TOLERANCE) return false      // 재생 공격
  val expected = hmacSha256(secret, "$timestamp.$rawBody")
  return constantTimeEquals(expected, base64Decode(signature))
}
```

| 함정 | |
|---|---|
| **객체로 받으면 안 된다** | Spring이 파싱 후 재직렬화하면 공백·키 순서가 달라져 **서명이 절대 안 맞는다** |
| **`==` 비교** | 타이밍 공격. 상수 시간 비교를 쓴다 |
| **타임스탬프 창 없음** | 옛 요청을 재생할 수 있다 |
| **`/internal/**` 필터** | webhook은 **외부가 부른다.** 내부 인증 체인에 걸리면 안 된다 ([rule `api-contract`](../../../../adr/0015-internal-filter-chain.md)) |

## 설정 키

```yaml
heymoa:
  diarization:
    pyannote:
      api-key: ${PYANNOTE_API_KEY:}          # 비워 둔다
      webhook-secret: ${PYANNOTE_WEBHOOK_SECRET:}
      base-url: https://api.pyannote.ai/v1
      model: precision-2
    tmp-dir: /var/tmp/diarization
    lease-minutes: 5
    watchdog-interval: 1m
    result-ttl-hours: 24                     # pyannote 보존 한도. 넘기면 복구 불가
```

**키가 비면 조립을 시작하지 않는다.** 조립까지 하고 제출에서 실패하면
디스크만 쓰고 아무것도 안 남는다.

## 관측

| 무엇 | 왜 |
|---|---|
| 조립 소요 · 합본 크기 | 타임아웃과 쿼터를 정하는 근거 |
| 제출 → webhook 지연 | 워치독 주기를 정한다 |
| **워치독 복구 건수** | 0이 아니면 webhook이 새고 있다 |
| lease 만료 재개 건수 | 배포마다 튀는 것이 정상 |
| **`확인대기` 체류 시간** | ⚠️ **알람에서 뺀다.** 사람을 기다리는 상태다 |

## 테스트 방법

| 무엇 | 어떻게 |
|---|---|
| concat + 크기 검산 | 조각을 fixture로. ffmpeg 없이 바이트만 |
| FLAC 왕복 | ffmpeg 있는 환경에서만. 없으면 skip |
| 제출·webhook | 공유 `MockWebServer` |
| 서명 검증 | 순수 함수 단위 테스트 |
| lease 경합 | `AbstractIntegrationTest` 두 스레드 |
| 워치독 복구 | `submitted_at`을 과거로 밀어 넣는다 |

# Image Detection Rate Limit Architecture

이 문서는 RealIllust Open API의 `POST /v1/detections` 및 `PUT /v1/detections/{detectionId}`에 적용할 image detection 전용 rate limit 정책과 시스템 구조를 정리한다. 전체 API 사용 흐름은 `docs/architecture/웹-사용자-개발자-API-사용-흐름.md`, 사용량과 quota 원장은 [Quota-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/Quota-아키텍처.md) 및 [구조도.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/구조도.md)를 기준으로 한다.

본 아키텍처는 [현재-ERD.md](file:///Users/kms/Desktop/realillust/docs/architecture/현재-ERD.md)의 서비스 기반 스키마(ORGANIZATIONS, ORGANIZATION_ENTITLEMENTS, API_KEYS)를 부모 데이터 구조로 삼아 설계되었다.

핵심 원칙은 다음과 같다.

- rate limit은 짧은 시간 동안의 API 호출 속도를 제한한다.
- quota는 월간 또는 계약 기간 동안의 총 사용 가능 detection 수를 제한한다.
- rate limit 실패는 재시도 가능한 `429 Too Many Requests`로 응답한다.
- quota 소진은 상품 계약 한도 초과이므로 `403 QUOTA_EXCEEDED`로 응답한다.

## Product Policy

초기 상품 정책은 다음 형태가 가장 단순하다.

| 항목 | 권장 정책 | 이유 |
| --- | --- | --- |
| 기본 과금 단위 | `1 image = 1 detection = 1 usage unit` | 개발자와 시스템 모두 계산이 단순함 |
| 기본 quota | `1,000 detections/month` | 월간 상품 제한으로 이해하기 쉬움 |
| 기본 rate limit | API key 기준 `10 requests/second` (10 RPS) | 짧은 burst와 실수성 loop를 게이트웨이 단계에서 방어 |
| 이미지 탐지 특정 rate limit | `900 requests/15 minutes` (평균 60 RPM) | GPU 리소스 보호 및 큐 적체 예방을 위한 단독 API 레이트 리밋 |
| batch API | Phase 2 이후 검토 | batch는 부분 성공, 부분 예약, 응답 모델이 복잡함 |

이미지 detection 요청은 병렬 접수가 가능해야 한다. rate limit이 있다는 것은 하나씩 순차 처리만 허용한다는 뜻이 아니라, 허용된 속도 안에서 여러 detection job을 동시에 비동기 대기열에 적재할 수 있다는 뜻이다.

## Developer Contract

개발자가 봐야 하는 계약은 예측 가능해야 한다. RealIllust Open API는 멱등성 보장을 위해 2가지 호출 방식을 제공한다.

1. **Header-based Idempotency (기본형)**: HTTP 헤더에 `Idempotency-Key`를 실어 `POST` 요청을 보낸다.

```http
POST /v1/detections
Authorization: Bearer sk_live_...
Idempotency-Key: 8d9d6a0e-8e16-4b24-baf9-7a15c6a7b0ad
Content-Type: application/json

{
  "assetId": "asset_123"
}
```

2. **Path-based Idempotency (Copyleaks 모델)**: 개발자가 직접 고유 UUID를 발급하여 URL 경로 파라미터로 전송한다. 이 경우 `{detectionId}`가 멱등성 판단 키이자 최종 발급될 작업 ID가 된다.

```http
PUT /v1/detections/8d9d6a0e-8e16-4b24-baf9-7a15c6a7b0ad
Authorization: Bearer sk_live_...
Content-Type: application/json

{
  "assetId": "asset_123"
}
```

정상 접수 시:

```http
HTTP/1.1 202 Accepted
X-RateLimit-Limit: 900
X-RateLimit-Remaining: 887
X-RateLimit-Reset: 2026-06-29T05:45:00Z

{
  "detectionId": "det_123",
  "status": "queued"
}
```

rate limit 초과 시 (기본 초당 10회 혹은 15분당 900회 제한 초과 시):

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 900
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2026-06-29T05:45:00Z

{
  "code": "DETECTION_RATE_LIMIT_EXCEEDED",
  "message": "Too many detection requests. Retry after 12 seconds."
}
```

월 quota 초과 시:

```http
HTTP/1.1 403 Forbidden

{
  "code": "QUOTA_EXCEEDED",
  "message": "Monthly detection quota has been exhausted."
}
```

## Rate Limit Dimensions

image detection은 단일 counter로 제한하지 않는다. 호출 단위의 시간 윈도우와 quota를 분리한다.

| 제한 | 범위 | 저장소 | 실패 응답 | 목적 |
| --- | --- | --- | --- | --- |
| Default rate limit | API key 또는 organization | Phase 1 PostgreSQL, Phase 3 Redis | `429 DETECTION_RATE_LIMIT_EXCEEDED` | burst와 client loop 방지 (초당 10회) |
| Detection Specific limit | API key 또는 organization | Phase 1 PostgreSQL, Phase 3 Redis | `429 DETECTION_RATE_LIMIT_EXCEEDED` | 15분 단위의 장기 대기열 및 GPU 보호 (15분당 900회) |
| Daily safety cap | organization | usage counter | `429` 또는 `403` | 비정상 사용량 차단 |
| Monthly quota | organization_entitlement/organization | usage reservation/counter | `403 QUOTA_EXCEEDED` | 상품 계약 한도 |
| Global admission control | 전체 서비스 | Redis/config/feature flag | `503 SERVICE_OVERLOADED` | 장애 상황에서 시스템 보호 |

권장 검사 순서는 다음과 같다.

1. API key와 scope를 확인한다.
2. 멱등 키(헤더 `Idempotency-Key` 또는 경로 파라미터 `detectionId`)를 확인한다.
3. 같은 key와 같은 body면 기존 detection을 반환한다.
4. 신규 요청이면 초당 10회 및 15분당 900회 rate limit을 확인한다.
5. organization_entitlements와 monthly quota를 확인하고 usage reservation을 생성한다.
6. detection job을 생성한다.

idempotency 확인을 rate limit보다 먼저 두는 이유는 네트워크 재시도 때문에 같은 요청이 다시 들어왔을 때, 이미 접수된 job 조회까지 rate limit으로 막지 않기 위해서다. 단, 악의적인 idempotency key 남발을 막기 위한 저비용 auth-level limit은 별도로 둘 수 있다.

## Architecture Evolution

### Phase 1. Initial: API Server Local Admission Control

초기에는 `api-server` 하나가 API key 인증, idempotency, rate limit, quota reservation 갱신을 모두 담당한다. 저장소는 PostgreSQL만 사용하고, 오래된 reservation 정리는 Spring Scheduler로 처리한다.

```mermaid
flowchart LR
    Client["Customer Server"] -->|"POST /v1/detections"| API["api-server"]

    subgraph APIApp["api-server"]
        Auth["API Key Auth"]
        Idem["Idempotency Check"]
        Limit["Detection Admission<br/>rate + quota"]
        Detection["Detection API"]
        Cleanup["Spring Scheduler<br/>stale job cleanup"]
    end

    DB[("PostgreSQL")]
    Worker["AI Worker"]

    API --> Auth
    Auth --> Idem
    Idem --> Limit
    Limit --> Detection
    Limit --> DB
    Detection --> DB
    Detection -->|"run detection"| Worker
    Worker -->|"result callback"| API
    Cleanup --> DB

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class API,Worker boot
    class Auth,Idem,Limit,Detection,Cleanup internal
    class DB storage
```

#### Phase 1 Flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer Server
    participant API as API Server
    participant DB as PostgreSQL
    participant W as AI Worker

    C->>API: POST /v1/detections
    API->>DB: api key, organization, entitlement 조회
    API->>DB: idempotency key 조회
    alt same key and same body
        DB-->>API: existing detection
        API-->>C: 200 OK or previous 202 response
    else new request
        API->>DB: request rate bucket increment (1s & 15m buckets)
        API->>DB: quota counter lock and reserve
        API->>DB: detection create status=queued
        API-->>C: 202 Accepted
        API->>W: detection request
    end

    W-->>API: succeeded or failed
    alt succeeded
        API->>DB: usage reservation commit
    else failed
        API->>DB: usage reservation release
    end
```

#### Phase 1 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| PostgreSQL rate bucket hot row | API key 하나가 짧은 시간에 많은 요청을 보냄 | window를 second와 15분 단위로 나누고 organization/API key별 row를 분산 |
| worker crash로 대기열 방치 | worker가 처리 중 비정상 죽음 | detection `queued/processing` 상태와 `updated_at` 기준 cleanup scheduler 운영 |
| idempotent retry가 429로 막힘 | rate limit을 idempotency보다 먼저 검사 | idempotency 조회 후 신규 요청에만 rate limit 적용 |
| PostgreSQL 디스크 I/O 임계치 도달 | 초당 수십 건 이상의 API 요청마다 DB 쓰기 발생 | 메모리/Redis 기반의 빠른 rate limit 도입 검토 |

### Phase 2. Intermediate: Core Module and Usage Worker Separation

중간 단계부터는 멀티모듈 구조로 분리한다. `core`에는 공통 metering/admission policy와 entity를 두고, `api-server`는 동기 admission gate를 계속 담당한다. `usage-worker`는 scheduler로 stale detection 정리, counter reconcile, threshold notification을 담당한다.

```mermaid
flowchart TD
    Client["Customer Server"] --> APIApp

    subgraph APIApp["api-server"]
        API["Detection REST API"]
        Gate["Admission Gate<br/>rate + quota"]
        CoreA["core module"]
    end

    subgraph UsageApp["usage-worker"]
        Scheduler["Spring Scheduler"]
        Reconcile["Counter Reconcile<br/>stale detection cleanup"]
        CoreB["core module"]
    end

    DB[("PostgreSQL")]
    Worker["AI Worker"]

    API --> Gate
    Gate --> CoreA
    CoreA --> DB
    API --> Worker
    Worker --> API
    Scheduler --> Reconcile
    Reconcile --> CoreB
    CoreB --> DB

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class Worker boot
    class API,Gate,Scheduler,Reconcile,CoreA,CoreB internal
    class DB storage
```

Phase 2에서 중요한 점은 rate limit 판단을 usage-worker로 넘기지 않는 것이다. `POST /v1/detections`의 허용/거절은 API 요청 중 동기적으로 끝나야 한다. worker는 cleanup과 정합성 보정에 집중한다.

| 모듈 | 책임 |
| --- | --- |
| `core` | rate limit policy, quota policy, admission result, counter entity, reservation state |
| `api-server` | API key 인증, idempotency, admission gate, detection job 생성 |
| `usage-worker` | stale reservation cleanup, counter reconcile, threshold notification, usage summary |

### Phase 3. Final: Redis Fast Limit and Queue-based Webhook Service

최종 단계에서는 짧은 window rate limit을 Redis로 이동하고, durable quota/reservation 원장은 PostgreSQL에 둔다. detection job은 queue로 전달하고, queue depth 또는 GPU worker capacity를 모니터링한다.

> [!NOTE]
> RealIllust는 데이터베이스 분리로 인한 외래키(FK) 유실 및 분산 트랜잭션 관리 오버헤드를 예방하기 위해, SQS/SNS MQ 및 Redis 캐시를 도입하는 Phase 3 최종 단계에서도 데이터베이스 물리 분리를 배제하고 단일 데이터베이스(Shared DB) 구조를 유지하여 강력한 데이터 정합성(ACID)을 확보합니다. (자세한 단계별 흐름은 [구조도.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/구조도.md) 참조)

```mermaid
flowchart LR
    Client["Customer Server"] --> API["API Server"]

    API --> Redis[("Redis<br/>short-window rate limit")]
    API --> PG[("PostgreSQL<br/>quota + reservation")]
    API --> JobQ["SQS<br/>detection-jobs"]

    JobQ --> Worker["AI Worker"]
    Worker -->|"result event"| ResultQ["SQS<br/>detection-results"]
    ResultQ --> API

    API --> EventTopic["SNS<br/>detection-events"]
    EventTopic --> UsageQ["SQS<br/>usage-events"]
    EventTopic --> WebhookQ["SQS<br/>webhook-events"]

    UsageQ --> UsageSvc["Usage Service"]
    UsageSvc --> PG

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef queue fill:#ffedd5,stroke:#f97316,color:#7c2d12

    class API,Worker,UsageSvc boot
    class Redis,PG storage
    class JobQ,ResultQ,EventTopic,UsageQ,WebhookQ queue
```

Phase 3의 admission gate는 다음 신호를 조합한다.

| 신호 | 저장소 | 동기 판단 여부 | 설명 |
| --- | --- | --- | --- |
| Default request rate limit | Redis | Yes | 초당 10회 검사 (`INCR` + TTL) |
| Detection specific limit | Redis | Yes | 15분당 900회 검사 (`INCR` + TTL) |
| Monthly quota reservation | PostgreSQL | Yes | 초과 접수 방지용 durable gate |
| queue depth | Queue metric/cache | Optional | 전체 시스템 과부하 시 admission 조절 |

#### Phase 3 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| Redis 성공 후 PostgreSQL reservation 실패 | fast limit과 durable gate가 분리됨 | 최종 허용 여부는 PostgreSQL reservation 성공으로 결정 |
| Redis 장애로 모든 요청이 막힘 | rate limit 저장소 의존도가 커짐 | fail-closed/fail-open 정책을 plan별로 정의하고 circuit breaker 운영 |
| queue backlog가 커져도 API가 계속 접수 | rate limit이 대기열 적체 상황을 실시간 반영 못 함 | queue-aware admission과 global overload switch 도입 |
| SQS 중복 메시지 정보로 결과 중복 처리 | at-least-once delivery | detection status transition과 idempotent result handling |

## Data Model

```mermaid
erDiagram
    API_KEYS ||--o{ DETECTION_RATE_LIMIT_BUCKETS : limits
    ORGANIZATIONS ||--o{ DETECTION_RATE_LIMIT_POLICIES : configures
    DETECTIONS ||--o| USAGE_RESERVATIONS : reserves
    DETECTIONS ||--o| DETECTION_ADMISSION_LOGS : records

    API_KEYS {
        bigint id PK
        varchar key_id UK
        bigint organization_id FK
        varchar secret_key_hash UK
        varchar secret_suffix
        varchar status
        timestamptz revoked_at
        timestamptz created_at
    }

    ORGANIZATIONS {
        bigint id PK
        varchar public_id UK
        varchar name
        timestamptz created_at
    }

    DETECTION_RATE_LIMIT_POLICIES {
        bigint id PK
        bigint organization_id FK
        int requests_per_second
        int requests_per_15_minutes
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }

    DETECTION_RATE_LIMIT_BUCKETS {
        bigint id PK
        bigint api_key_id FK
        varchar dimension
        timestamptz window_start
        timestamptz window_end
        int request_count
        timestamptz created_at
        timestamptz updated_at
    }

    DETECTIONS {
        bigint id PK
        bigint organization_id FK
        bigint asset_id FK
        varchar status
        varchar idempotency_key UK
        varchar request_hash
        timestamptz queued_at
        timestamptz started_at
        timestamptz completed_at
        timestamptz updated_at
    }

    USAGE_RESERVATIONS {
        bigint id PK
        varchar reservation_id UK
        bigint organization_id FK
        bigint detection_id FK
        varchar status
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }

    DETECTION_ADMISSION_LOGS {
        bigint id PK
        bigint detection_id FK
        bigint organization_id FK
        bigint api_key_id FK
        varchar decision
        varchar reason_code
        int retry_after_seconds
        jsonb snapshot
        timestamptz created_at
    }
```

### Table Roles

| 테이블 | 역할 |
| --- | --- |
| `detection_rate_limit_policies` | organization별 detection rate limit 정책 (RPS 및 15분 단위 제한) |
| `detection_rate_limit_buckets` | PostgreSQL 기반 short-window request counter |
| `detections` | detection job의 상태와 idempotency 기준 |
| `usage_reservations` | quota를 선점하고 성공/실패에 따라 commit/release하는 원장 |
| `detection_admission_logs` | 왜 허용/거절됐는지 감사와 CS 확인용으로 남기는 기록 |

## Admission Decision Flow

```mermaid
flowchart TD
    Start["POST /v1/detections<br/>or PUT /v1/detections/{detectionId}"] --> Auth{"API key valid?"}
    Auth -->|"No"| Invalid["401 INVALID_API_KEY"]
    Auth -->|"Yes"| Scope{"Scope allows detection?"}
    Scope -->|"No"| Denied["403 PERMISSION_DENIED"]
    Scope -->|"Yes"| Idem{"Idempotency key exists?"}

    Idem -->|"same key + same body"| Existing["Return existing detection"]
    Idem -->|"same key + different body"| Conflict["409 IDEMPOTENCY_CONFLICT"]
    Idem -->|"new key"| Rate{"Request rate OK?<br/>(10 RPS & 900/15m)"}

    Rate -->|"No"| Rate429["429 DETECTION_RATE_LIMIT_EXCEEDED"]
    Rate -->|"Yes"| Quota{"Monthly quota reservation OK?"}
    Quota -->|"No"| Quota403["403 QUOTA_EXCEEDED"]
    Quota -->|"Yes"| Create["Create detection status=queued"]
    Create --> Enqueue["Enqueue detection job"]
    Enqueue --> Accepted["202 Accepted"]
```

## Counter State Flow

```mermaid
stateDiagram-v2
    [*] --> Requested
    Requested --> RejectedByRateLimit
    Requested --> RejectedByQuota
    Requested --> Accepted

    Accepted --> Queued
    Queued --> Processing
    Processing --> Succeeded: reservation commit
    Processing --> Failed: reservation release
    Queued --> Expired: cleanup timeout
    Processing --> Expired: heartbeat timeout
    Expired --> Released: reservation release

    RejectedByRateLimit --> [*]
    RejectedByQuota --> [*]
    Succeeded --> [*]
    Failed --> [*]
    Released --> [*]
```

## Recommended Initial Values

실제 값은 인프라 성능에 따라 조정할 수 있지만, 기본 운영값은 다음과 같이 규격화합니다.

| Plan | Monthly quota | Default Rate Limit | Detection Rate Limit | Daily safety cap |
| --- | ---: | ---: | ---: | ---: |
| Free/Test | 100/month | 10 requests / sec | 900 requests / 15 min | 50/day |
| Basic | 1,000/month | 10 requests / sec | 900 requests / 15 min | 300/day |
| Pro | 10,000/month | 20 requests / sec | 1,800 requests / 15 min | 2,000/day |
| Enterprise | Contract | Custom | Custom | Contract |

## Batch Request Policy

초기에는 batch API를 만들지 않는다.

```text
Phase 1: POST /v1/detections = image 1장만 허용
Phase 2: POST /v1/detection-batches 검토
Phase 3: batch 내부 item별 partial success와 item별 usage reservation 지원
```

batch API가 도입되면 rate limit 계산은 `request count`와 `image count`를 분리해야 한다. 예를 들어 `1 batch request + 50 images`는 request rate로는 1회지만, usage quota 기준으로는 50개를 차감한다.

## Eventual Consistency Handling

event 기반 구조로 확장하더라도, 사용 가능 여부는 비동기 usage event 집계로 판단하지 않는다.

```mermaid
flowchart LR
    API["API request path"] --> Gate["Synchronous admission gate"]
    Gate --> Counters[("Durable counters<br/>reservation")]
    Gate --> Job["Detection job accepted"]

    Job --> Event["Async detection event"]
    Event --> Usage["Usage aggregation"]
    Event --> Webhook["Webhook delivery"]
    Event --> Dashboard["Dashboard summary"]

    Counters --> Decision["Allow or reject next request"]
    Usage -. delayed .-> Dashboard
```

이 구조에서 dashboard 집계가 늦어져도 다음 요청의 허용/거절 판단은 영향을 받지 않는다. API gate는 durable counter와 reservation을 기준으로 판단하고, event stream은 사용량 표시, 청구, 감사, webhook fan-out을 담당한다.

## Operational Considerations

| 항목 | 운영 기준 |
| --- | --- |
| Rate limit header | `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After` 제공 |
| Retry guidance | `429`는 재시도 가능, `403 QUOTA_EXCEEDED`는 plan 변경 또는 reset 필요 |
| Monitoring | 429 비율, queue wait time, stale cleanup count, quota reservation failure |
| Alert | global 429 급증, 특정 organization hot key, cleanup release 급증, queue wait time 증가 |
| CS/debug | request id, api key suffix, organization id, admission decision, retry-after snapshot 저장 |
| Abuse 대응 | API key revoke, organization rate policy override, organization block, global admission switch |

## Implementation Order

1. `POST /v1/detections`에 idempotency first 흐름을 고정한다.
2. monthly quota reservation을 동기 gate로 붙인다.
3. PostgreSQL 기반 1초 및 15분 단위 request rate bucket을 추가한다.
4. Spring Scheduler로 stale queued/processing detection cleanup을 추가한다.
5. rate limit response header와 error code를 문서화한다.
6. Phase 2에서 `core`, `api-server`, `usage-worker` 멀티모듈 구조로 분리한다.
7. Phase 3에서 rate limit을 Redis로 이전하고 queue-aware admission을 추가한다.

# Usage Metering, Quota, and Rate Limit Architecture

이 문서는 RealIllust Open API에서 이미지 detection 사용량을 어떻게 검사, 예약, 확정, 집계할지 초기 단계에서 최종 단계까지 정리한다. 핵심은 개발자에게는 예측 가능한 API 제한을 제공하고, 시스템 내부에서는 비동기 worker와 이벤트 fan-out이 도입되어도 quota 초과 사용을 허용하지 않는 것이다.

관련 문서는 `docs/architecture/오픈-API-플랫폼-아키텍처.md`, `docs/architecture/웹-사용자-개발자-API-사용-흐름.md`, `docs/architecture/웹훅-발행-전송-아키텍처.md`를 기준으로 한다.

## Goals

- `POST /v1/detections` 요청 시점에 quota와 rate limit을 검사한다.
- 비동기 worker 처리 구조에서도 quota 초과 접수를 막는다.
- idempotency key 재시도 때문에 사용량과 과금이 중복 발생하지 않게 한다.
- 사용량의 원장 역할은 append-only `usage_events`로 남기고, quota 판단은 counter와 reservation으로 빠르게 처리한다.
- 초기와 중간 단계는 PostgreSQL과 Spring Scheduler로 시작하고, 최종 단계에서 Redis, SNS/SQS, usage worker로 확장한다.
- 고객 대시보드와 Public API에서 현재 사용량, 남은 quota, reset 시각을 설명 가능하게 만든다.

## Core Principle

```text
Rate limit = 짧은 시간 동안의 호출 속도 제한
Quota = 일/월 같은 계약 기간 동안의 사용 가능량 제한
Usage reservation = 비동기 작업을 접수하기 전에 quota를 선점하는 것
Usage event = 과금, 감사, 대시보드 집계를 위한 불변 원장
```

사용량 제한은 event 집계가 아니라 요청 접수 시점의 reservation으로 판단한다. 비동기 usage event 처리는 대시보드, 청구, 감사의 source of truth를 만들기 위한 흐름이지, API gate 자체가 아니다.

## Developer Perspective

외부 개발자가 보는 계약은 단순해야 한다.

| 상황 | 개발자가 기대할 동작 | 권장 응답 |
| --- | --- | --- |
| 정상 접수 | detection job이 생성되고 quota가 예약됨 | `202 Accepted` |
| 같은 멱등 키(헤더 `Idempotency-Key` 또는 경로 `detectionId`) 및 같은 body 재시도 | 새 quota를 쓰지 않고 기존 detection 반환 | `200 OK` 또는 기존 `202 Accepted` 응답 재사용 |
| 같은 멱등 키 및 다른 body | 중복 요청이 아니라 충돌로 처리 | `409 IDEMPOTENCY_CONFLICT` |
| 짧은 시간에 너무 많이 호출 | 잠시 후 재시도 가능 | `429 RATE_LIMIT_EXCEEDED`, `Retry-After` |
| 월 quota 소진 | 다음 reset 또는 plan 변경 전까지 새 billable detection 불가 | `403 QUOTA_EXCEEDED` |
| 결제 실패 또는 구독 중지 | quota가 남아도 live 요청 차단 가능 | `402 PAYMENT_REQUIRED` 또는 `403 SUBSCRIPTION_INACTIVE` |

기본 사용량 제한은 `1,000/month`처럼 월 quota로 잡는 편이 낫다. `1,000/day`는 월 최대 약 30,000건을 허용하므로 같은 상품 제한이 아니다. abuse 방지와 시스템 보호는 별도 rate limit, 예를 들어 분당 요청 수, 시간당 요청 수, 동시 in-flight detection 수로 제어한다.

이미지 detection 요청은 병렬 접수가 가능해야 한다. API 계약은 job 기반이므로 여러 `POST /v1/detections`를 동시에 받을 수 있고, 각 요청은 독립적인 detection job과 usage reservation을 가진다. 다만 초기 Public API는 `1 request = 1 image = 1 detection`으로 시작하는 편이 단순하다. batch API가 필요해지면 한 batch 안의 이미지 수만큼 detection과 reservation을 생성한다.

## System Perspective

시스템 내부에서는 다음 순서가 중요하다.

1. API key 인증과 project 권한을 확인한다.
2. 멱등 키(헤더 `Idempotency-Key` 또는 경로 파라미터 `detectionId`)를 먼저 확인한다.
3. 같은 요청의 재시도라면 기존 detection을 반환하고 quota를 새로 예약하지 않는다.
4. 신규 요청이면 rate limit을 검사한다.
5. quota counter를 lock 또는 atomic operation으로 검사하고 reservation을 생성한다.
6. detection job을 생성한다.
7. worker 성공 시 reservation을 commit하고 `usage_events`를 남긴다.
8. worker 실패, 취소, 만료 시 reservation을 release한다.

이 구조에서는 eventual consistency 문제가 quota gate로 전파되지 않는다. usage event와 dashboard counter 반영이 늦어져도, 접수 가능 여부는 reservation counter가 이미 동기적으로 결정했기 때문이다.

## Architecture Evolution

다이어그램에서는 하나의 Spring Boot 애플리케이션으로 단독 실행할 수 있는 컴포넌트를 파란색으로 표시한다. 내부 package 또는 library module은 회색, 저장소는 초록색, queue/topic은 주황색으로 구분한다.

### Phase 1. Initial: API Server Internal Metering

초기에는 `api-server` 하나에서 quota check, rate limit check, reservation, usage event 저장, 만료 reservation cleanup을 모두 처리한다. 별도 Redis나 queue 없이 PostgreSQL을 기준으로 시작한다.

```mermaid
flowchart LR
    Client["Customer Server"] -->|"POST /v1/detections"| API["api-server application<br/>REST + Detection"]

    subgraph APIApp["api-server"]
        DetectionAPI["Detection API"]
        MeteringPackage["api-server.metering package<br/>Quota + Reservation + Rate Limit"]
        CleanupScheduler["Spring Scheduler<br/>reservation cleanup"]
    end

    DB[("PostgreSQL")]
    Worker["AI Worker"]

    API --> DetectionAPI
    DetectionAPI --> MeteringPackage
    MeteringPackage --> DB
    CleanupScheduler --> DB
    DetectionAPI -->|"create detection job"| Worker
    Worker -->|"result callback"| API
    API -->|"commit or release reservation"| DB

    subgraph DBTables["Metering tables"]
        Plans["plans"]
        Subs["subscriptions"]
        Counters["usage_counters"]
        Reservations["usage_reservations"]
        Events["usage_events"]
        Buckets["rate_limit_buckets"]
    end

    DB --- Plans
    DB --- Subs
    DB --- Counters
    DB --- Reservations
    DB --- Events
    DB --- Buckets

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class API,Worker boot
    class MeteringPackage internal
    class DB,Plans,Subs,Counters,Reservations,Events,Buckets storage
```

초기 단계의 책임은 다음과 같다.

| 컴포넌트 | 책임 |
| --- | --- |
| API Server | API key 인증, idempotency 확인, quota/rate limit 검사, detection job 생성 |
| Metering Package | reservation 생성, counter 갱신, commit/release 정책 |
| Cleanup Scheduler | 오래된 `reserved` reservation 만료 및 release |
| PostgreSQL | plan, subscription, counter, reservation, usage event 저장 |

#### Phase 1 Request Flow

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer Server
    participant API as API Server
    participant DB as PostgreSQL
    participant W as AI Worker

    C->>API: POST /v1/detections<br/>Idempotency-Key
    API->>DB: idempotency key 조회 또는 생성
    alt same key and same body
        DB-->>API: existing detection
        API-->>C: existing response without new usage
    else new request
        API->>DB: rate limit bucket increment
        API->>DB: usage counter lock and quota check
        API->>DB: usage_reservation insert<br/>reserved_count += 1
        API->>DB: detection create status=queued
        API-->>C: 202 Accepted
        API->>W: analysis request
    end

    W-->>API: succeeded or failed
    alt succeeded
        API->>DB: reservation commit<br/>committed_count += 1
        API->>DB: usage_event insert billable=true
    else failed
        API->>DB: reservation release<br/>released_count += 1
        API->>DB: usage_event insert billable=false
    end
```

#### Phase 1 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| quota check와 reservation 생성 사이 race condition | 동시에 여러 요청이 같은 counter를 읽음 | `usage_counters` row lock 또는 atomic update 조건문 사용 |
| idempotent retry가 사용량을 중복 예약 | idempotency 확인보다 reservation을 먼저 수행 | idempotency key와 request hash를 quota check 전에 확인 |
| worker crash로 reservation이 계속 잡힘 | 요청은 접수됐지만 성공/실패 callback이 오지 않음 | `expires_at`과 cleanup scheduler로 expired reservation release |
| PostgreSQL rate limit이 hot row가 됨 | API key 하나가 짧은 window에 많은 요청을 보냄 | 초기에는 window key를 잘게 나누고, 증가하면 Redis로 이전 |
| dashboard 사용량이 실제 gate와 다르게 보임 | usage event 집계가 지연되거나 실패 | gate 기준은 counter, 원장 기준은 event라고 명확히 분리하고 reconcile job 운영 |

### Phase 2. Intermediate: Multi-module Metering and Usage Worker

중간 단계부터 사용량 관련 코드를 `core` 모듈의 metering package로 옮긴다. `api-server`는 quota reservation을 계속 동기 트랜잭션으로 처리하고, `usage-worker`는 usage event 기반 집계, threshold 알림, reconcile을 담당한다. 이 단계에서도 cleanup과 집계는 Spring Scheduler로 시작할 수 있다.

```mermaid
flowchart TD
    subgraph APIApp["api-server"]
        APIBoundary["REST API<br/>quota gate + detection creation"]
        APICore["core module<br/>metering package"]
    end

    subgraph UsageApp["usage-worker"]
        UsageBoundary["Spring Scheduler<br/>aggregate + reconcile + alerts"]
        UsageCore["core module<br/>metering package"]
    end

    DB[("PostgreSQL")]
    Dashboard["Dashboard / Usage API"]

    APIBoundary --> APICore
    UsageBoundary --> UsageCore
    APICore --> DB
    UsageCore --> DB
    Dashboard --> DB

    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class APICore,UsageCore internal
    class DB storage

    style APIApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    style UsageApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
```

| 모듈 | 책임 |
| --- | --- |
| `core` | metering entity, repository, quota policy, rate limit policy, reservation state machine |
| `api-server` | API gate, idempotency, reservation 생성, detection job 생성 |
| `usage-worker` | usage event 집계, daily/monthly summary, threshold 알림, reservation cleanup/reconcile |

이 단계의 기준은 다음과 같다.

| 항목 | 초기 단계 | 중간 단계 |
| --- | --- | --- |
| 코드 구조 | `api-server` 내부 metering package | `api-server`, `usage-worker`, `core` 멀티모듈 |
| quota 판단 | API 서버 동기 트랜잭션 | API 서버 동기 트랜잭션 유지 |
| 집계 | API 서버 또는 scheduler가 직접 처리 | usage-worker가 scheduler로 처리 |
| rate limit 저장소 | PostgreSQL | PostgreSQL 유지, 필요 시 Redis 도입 준비 |
| 장애 영향 | 집계 부하가 API와 같은 프로세스에 있음 | 집계와 reconcile 부하를 API에서 분리 |

#### Phase 2 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| API 서버와 usage-worker의 상태 enum 불일치 | 멀티모듈 배포 중 contract가 어긋남 | `core`에 reservation status와 event type 정의 |
| usage-worker 중복 실행으로 집계 중복 | 여러 scheduler가 같은 event를 처리 | processed marker, unique key, idempotent upsert 사용 |
| threshold 알림이 중복 발송 | 같은 counter 상태를 여러 worker가 감지 | `usage_threshold_notifications` 같은 dedupe table 또는 unique key |
| quota gate가 느려짐 | counter lock 경합이 커짐 | organization/project/api-key 단위 counter 분리, Redis atomic counter 검토 |
| reservation cleanup이 정상 작업을 release | worker 처리 시간이 예상보다 길거나 clock skew 존재 | `expires_at`을 충분히 길게 두고 detection status를 확인한 뒤 release |

### Phase 3. Final: Strong Gate with Event Fan-out

최종 단계에서는 detection 완료 event를 usage, webhook, audit consumer로 fan-out한다. usage event 집계와 analytics 저장은 비동기로 확장하되, quota gate는 API 요청 경로에 남긴다. 짧은 window rate limit은 Redis 같은 atomic counter에 두고, 장기 quota와 reservation 원장은 PostgreSQL에 둔다.

```mermaid
flowchart LR
    Client["Customer Server"] --> API["API Server"]
    API --> Redis[("Redis<br/>rate limit + optional fast quota")]
    API --> PG[("PostgreSQL<br/>quota counters + reservations")]
    API --> JobQ["SQS<br/>detection-jobs"]

    JobQ --> Worker["AI Worker"]
    Worker -->|"result callback"| API
    API --> Topic["SNS<br/>detection-events"]

    Topic --> UsageQ["SQS<br/>usage-events"]
    Topic --> WebhookQ["SQS<br/>webhook-events"]
    Topic --> AuditQ["SQS<br/>audit-events"]

    UsageQ --> UsageService["Usage Service"]
    UsageService --> PG
    UsageService --> Analytics[("Analytics Store<br/>daily/monthly usage")]

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef queue fill:#ffedd5,stroke:#f97316,color:#7c2d12

    class API,Worker,UsageService boot
    class Redis,PG,Analytics storage
    class JobQ,Topic,UsageQ,WebhookQ,AuditQ queue
```

최종 단계의 원칙은 다음과 같다.

| 처리 | 동기/비동기 | 이유 |
| --- | --- | --- |
| API key 인증 | 동기 | 요청 허용 여부 결정 |
| idempotency 확인 | 동기 | 중복 GPU 실행과 중복 reservation 방지 |
| rate limit check | 동기 | 순간 트래픽 보호 |
| quota reservation | 동기 | quota 초과 접수 방지 |
| detection processing | 비동기 | GPU 대기열과 장시간 처리 분리 |
| usage event aggregation | 비동기 | dashboard, billing, analytics 확장 |
| webhook delivery | 비동기 | 고객 endpoint 장애 격리 |

#### Phase 3 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| Redis counter와 PostgreSQL reservation이 어긋남 | fast path와 durable ledger가 분리됨 | PostgreSQL을 quota 원장으로 두고 Redis는 짧은 TTL rate limit 또는 cache로 제한 |
| event fan-out 지연으로 dashboard가 늦게 갱신 | usage consumer backlog 발생 | API 응답의 remaining quota는 gate counter 기준, dashboard는 last updated 시각 표시 |
| queue 메시지 중복으로 usage event가 중복 집계 | SQS는 at-least-once delivery | `usage_events.event_id` unique, aggregation idempotent upsert |
| reservation commit event publish 실패 | DB commit과 SNS publish가 다른 시스템 | outbox pattern으로 event publish 보장 |
| quota 변경 중 race condition | plan upgrade/downgrade와 요청 접수가 동시에 발생 | subscription version을 counter/reservation에 기록하고 plan 변경 transaction 정책 정의 |

## Data Model

```mermaid
erDiagram
    PLANS ||--o{ SUBSCRIPTIONS : defines
    SUBSCRIPTIONS ||--o{ USAGE_COUNTERS : has
    SUBSCRIPTIONS ||--o{ USAGE_RESERVATIONS : reserves
    USAGE_RESERVATIONS ||--o| USAGE_EVENTS : produces
    API_KEYS ||--o{ RATE_LIMIT_BUCKETS : limits
    API_KEYS ||--o{ USAGE_RESERVATIONS : creates
    DETECTIONS ||--o| USAGE_RESERVATIONS : consumes

    PLANS {
        bigint id PK
        varchar code UK
        varchar name
        int monthly_detection_quota
        int daily_safety_quota
        int rate_limit_per_minute
        int max_in_flight_detections
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }

    SUBSCRIPTIONS {
        bigint id PK
        bigint organization_id FK
        bigint project_id FK
        bigint plan_id FK
        varchar status
        timestamptz current_period_start
        timestamptz current_period_end
        int version
        timestamptz created_at
        timestamptz updated_at
    }

    USAGE_COUNTERS {
        bigint id PK
        bigint subscription_id FK
        bigint organization_id FK
        bigint project_id FK
        varchar metric
        varchar period_type
        date period_start
        date period_end
        int reserved_count
        int committed_count
        int released_count
        timestamptz created_at
        timestamptz updated_at
    }

    USAGE_RESERVATIONS {
        bigint id PK
        varchar reservation_id UK
        bigint subscription_id FK
        bigint organization_id FK
        bigint project_id FK
        bigint api_key_id FK
        bigint detection_id FK
        varchar idempotency_key
        varchar metric
        int unit_count
        varchar status
        timestamptz reserved_at
        timestamptz committed_at
        timestamptz released_at
        timestamptz expires_at
        text release_reason
    }

    USAGE_EVENTS {
        bigint id PK
        varchar event_id UK
        bigint reservation_id FK
        bigint organization_id FK
        bigint project_id FK
        bigint api_key_id FK
        bigint detection_id FK
        varchar event_type
        varchar metric
        int unit_count
        boolean billable
        jsonb metadata
        timestamptz occurred_at
        timestamptz created_at
    }

    RATE_LIMIT_BUCKETS {
        bigint id PK
        varchar bucket_key UK
        bigint organization_id FK
        bigint project_id FK
        bigint api_key_id FK
        varchar window_type
        timestamptz window_start
        int request_count
        timestamptz expires_at
        timestamptz updated_at
    }

    API_KEYS {
        bigint id PK
        varchar key_id
    }

    DETECTIONS {
        bigint id PK
        varchar detection_id
    }
```

### Table Roles

| 테이블 | 역할 |
| --- | --- |
| `plans` | 상품별 월 quota, optional daily safety cap, rate limit, 동시 처리 제한 정의 |
| `subscriptions` | 조직 또는 프로젝트가 현재 어떤 plan을 어떤 기간에 사용하는지 저장 |
| `usage_counters` | quota gate가 빠르게 읽고 갱신하는 기간별 counter |
| `usage_reservations` | detection 요청 1건에 대해 quota를 선점한 상태 원장 |
| `usage_events` | 과금, 감사, 대시보드 집계의 append-only 이벤트 원장 |
| `rate_limit_buckets` | API key, project, organization 단위의 짧은 window 호출량 제한 |

### Column Notes

| 컬럼 | 의미 |
| --- | --- |
| `plans.monthly_detection_quota` | 기본 상품 quota. 초기 무료/기본 플랜은 `1000`을 권장 |
| `plans.daily_safety_quota` | abuse 방지용 optional cap. 상품의 주 제한으로 쓰지 않는다 |
| `plans.rate_limit_per_minute` | 짧은 순간 트래픽 제한 |
| `plans.max_in_flight_detections` | `reserved` 상태로 동시에 떠 있을 수 있는 detection 수 |
| `usage_counters.reserved_count` | 접수됐지만 아직 성공/실패가 확정되지 않은 수량 |
| `usage_counters.committed_count` | 성공 등 billable 기준을 만족해 확정된 수량 |
| `usage_counters.released_count` | 실패, 취소, 만료로 반환된 수량 |
| `usage_reservations.status` | `reserved`, `committed`, `released`, `expired` |
| `usage_reservations.expires_at` | worker callback이 오지 않을 때 cleanup 대상이 되는 시각 |
| `usage_events.billable` | 청구 대상 여부. 실패 관측 event는 `false`로 저장 가능 |
| `rate_limit_buckets.bucket_key` | 예: `api_key:{id}:minute:202606291230` |

## Reservation State Machine

```mermaid
stateDiagram-v2
    [*] --> reserved
    reserved --> committed: detection succeeded
    reserved --> released: detection failed or canceled
    reserved --> expired: expires_at passed
    expired --> released: cleanup reconciled
    committed --> [*]
    released --> [*]
```

상태 의미:

| 상태 | 의미 |
| --- | --- |
| `reserved` | quota를 선점했고 detection 처리 결과를 기다리는 상태 |
| `committed` | billable 사용량으로 확정된 상태 |
| `released` | 실패, 취소, 중복 처리 등으로 quota를 반환한 상태 |
| `expired` | callback이 없어 cleanup 대상이 된 상태 |

## Quota Gate Algorithm

```mermaid
flowchart TD
    A["POST /v1/detections<br/>or PUT /v1/detections/{detectionId}"] --> B["Authenticate API key"]
    B --> C["Check idempotency key"]
    C --> D{"Existing same request?"}
    D -->|"Yes"| E["Return existing detection<br/>no new reservation"]
    D -->|"No"| F["Check rate limit bucket"]
    F --> G{"Rate limit OK?"}
    G -->|"No"| H["429 RATE_LIMIT_EXCEEDED"]
    G -->|"Yes"| I["Lock usage_counter row"]
    I --> J{"committed + reserved + unit <= quota?"}
    J -->|"No"| K["403 QUOTA_EXCEEDED"]
    J -->|"Yes"| L["Insert usage_reservation<br/>reserved_count += unit"]
    L --> M["Create detection job"]
    M --> N["202 Accepted"]
```

PostgreSQL에서 시작할 때는 counter row를 lock하는 방식이 가장 명확하다.

```sql
select *
from usage_counters
where subscription_id = :subscriptionId
  and metric = 'detection'
  and period_type = 'month'
  and period_start = :periodStart
for update;
```

트래픽이 늘면 atomic conditional update로 바꿀 수 있다.

```sql
update usage_counters
set reserved_count = reserved_count + :unit,
    updated_at = now()
where id = :counterId
  and committed_count + reserved_count + :unit <= :quota;
```

영향 row 수가 1이면 reservation 가능, 0이면 quota 초과다.

## Commit and Release Flow

```mermaid
flowchart TD
    A["Detection finished"] --> B{"Result"}
    B -->|"Succeeded"| C["reservation status=committed"]
    C --> D["reserved_count -= unit<br/>committed_count += unit"]
    D --> E["usage_event insert<br/>billable=true"]

    B -->|"Failed / Canceled"| F["reservation status=released"]
    F --> G["reserved_count -= unit<br/>released_count += unit"]
    G --> H["usage_event insert<br/>billable=false"]

    B -->|"No callback until expires_at"| I["cleanup scheduler"]
    I --> J["mark expired then release<br/>after detection status check"]
```

## Rate Limit Policy

Rate limit은 quota와 같이 검사하지만, 같은 저장 모델로 묶어 생각하면 안 된다.

| 구분 | Rate limit | Quota |
| --- | --- | --- |
| 목적 | 시스템 보호, abuse 방지, 공정성 | 상품 계약, 과금 기준 |
| 기간 | 초, 분, 시간 | 일, 월, 청구 기간 |
| 초과 응답 | `429 RATE_LIMIT_EXCEEDED` | `403 QUOTA_EXCEEDED` |
| 재시도 | `Retry-After` 이후 가능 | reset, plan 변경, 추가 구매 전까지 불가 |
| 저장소 | PostgreSQL로 시작, Redis로 확장 | PostgreSQL durable ledger 중심 |

초기 권장값 예시:

```text
Free / Basic plan
- monthly detection quota: 1,000
- per-minute rate limit: 60
- max in-flight detections: 20
- optional daily safety cap: 500
```

`daily_safety_quota`는 상품의 주 quota가 아니라 비정상 폭주를 막는 보호 장치다. 고객에게 판매하는 기본 단위는 월 quota가 더 이해하기 쉽고 청구 주기와도 맞다.

## Eventual Consistency Handling

최종 단계에서 usage event aggregation을 queue로 분리하면 다음 지연이 생긴다.

```mermaid
flowchart LR
    Request["API request"] --> Gate["Synchronous quota reservation"]
    Gate --> Job["Detection job"]
    Job --> Result["Detection result"]
    Result --> Event["usage_event"]
    Event --> Queue["SQS usage-events"]
    Queue --> Aggregate["Usage worker aggregation"]
    Aggregate --> Dashboard["Dashboard / Billing view"]

    Gate -.strong.-> Counter[("quota counter")]
    Event -.audit.-> Ledger[("append-only usage_events")]
```

이때 제한 판단과 집계 표현을 분리한다.

| 항목 | 기준 데이터 | 정합성 요구 |
| --- | --- | --- |
| 새 detection 접수 가능 여부 | `usage_counters.reserved_count + committed_count` | 강한 정합성 |
| 과금 원장 | `usage_events` | append-only, idempotent |
| dashboard chart | 집계 테이블 또는 analytics store | eventual consistency 허용 |
| invoice | `usage_events`와 reconcile 결과 | 최종 정합성 |

따라서 이벤트 방식으로 확장해도 quota 판단을 비동기로 밀면 안 된다. 비동기화할 대상은 집계, 알림, 청구 보조 데이터, 분석 저장소다.

## API Surface

고객 대시보드와 Public API에서 제공할 최소 endpoint:

```http
GET /v1/usage
GET /v1/usage/daily
GET /v1/usage/monthly
GET /v1/rate-limits
```

`GET /v1/usage` 응답 예시:

```json
{
  "period": {
    "type": "month",
    "start": "2026-06-01T00:00:00Z",
    "end": "2026-07-01T00:00:00Z"
  },
  "metric": "detection",
  "quota": 1000,
  "committed": 430,
  "reserved": 12,
  "remaining": 558,
  "resetAt": "2026-07-01T00:00:00Z",
  "lastUpdatedAt": "2026-06-29T12:00:00Z"
}
```

Rate limit 초과 응답 예시:

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please retry after 30 seconds.",
    "retryAfterSeconds": 30
  }
}
```

Quota 초과 응답 예시:

```json
{
  "error": {
    "code": "QUOTA_EXCEEDED",
    "message": "Monthly detection quota has been exhausted.",
    "resetAt": "2026-07-01T00:00:00Z"
  }
}
```

## Operational Concerns

| 문제 | 대응 |
| --- | --- |
| counter와 event 불일치 | scheduled reconcile job으로 `usage_reservations`, `usage_events`, `usage_counters` 비교 |
| 대량 병렬 요청 | idempotency, rate limit, max in-flight, quota reservation을 모두 API gate에 둠 |
| plan upgrade | subscription version 증가, 현재 period quota 재계산, counter limit 즉시 반영 |
| plan downgrade | 다음 billing period부터 적용하거나 현재 사용량 이하로 quota를 낮추지 않음 |
| test key 사용량 | `usage_events`는 남기되 `billable=false`, live quota와 분리 |
| 무료 체험 abuse | organization, project, api key, IP 기준 rate limit을 조합 |
| cleanup 오판 | detection 상태 확인 후 release하고, 장시간 처리 모델은 reservation TTL을 모델별로 설정 |
| 환불/수동 조정 | 음수 usage event보다 adjustment event type을 별도로 두고 감사 이력을 남김 |

## Implementation Order

```mermaid
flowchart TD
    A["1. plans / subscriptions 정의"] --> B["2. usage_counters 생성<br/>monthly detection metric"]
    B --> C["3. idempotency check를 quota gate 앞에 배치"]
    C --> D["4. usage_reservations 생성<br/>reserved_count 갱신"]
    D --> E["5. detection success/failure commit-release"]
    E --> F["6. usage_events append-only 저장"]
    F --> G["7. rate_limit_buckets 추가"]
    G --> H["8. cleanup scheduler<br/>expired reservation release"]
    H --> I["9. usage-worker 분리<br/>aggregate + reconcile"]
    I --> J["10. Redis rate limit<br/>SNS/SQS usage fan-out"]
```

## Summary

초기에는 `api-server` 내부 package에서 `PostgreSQL + quota reservation + usage event + cleanup scheduler`로 시작한다. 기본 상품 quota는 `1,000/month`로 두고, `1,000/day` 같은 제한은 별도 상품이 아니라 daily safety cap 또는 rate limit으로 취급한다. 이미지 detection은 병렬 요청을 허용하되, idempotency, rate limit, max in-flight, quota reservation으로 접수량을 제어한다.

중간 단계에서는 `core` 모듈을 추출하고 `usage-worker`를 별도 Spring Boot 애플리케이션으로 분리한다. 최종 단계에서는 Redis로 짧은 window rate limit을 처리하고 SNS/SQS로 usage event를 fan-out하지만, quota 판단은 API 요청 경로의 동기 reservation으로 유지한다. 이 구조가 eventual consistency와 quota 초과 접수 문제를 가장 명확하게 분리한다.

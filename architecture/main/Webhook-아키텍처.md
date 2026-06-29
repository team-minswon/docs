# Webhook Delivery Architecture

이 문서는 RealIllust webhook을 초기 단계에서 최종 단계까지 어떻게 발행, 저장, 재시도, 확장할지 정리한다. Webhook은 단순히 HTTP 요청을 한 번 보내는 기능이 아니라, 고객 서버가 일시적으로 실패해도 이벤트를 잃지 않도록 관리하는 **durable delivery system**이다.

본 아키텍처는 [현재-ERD.md](file:///Users/kms/Desktop/realillust/docs/architecture/현재-ERD.md)의 서비스 기반 스키마(ORGANIZATIONS, ORGANIZATION_ENTITLEMENTS, API_KEYS)를 부모 데이터 구조로 삼아 설계되었다.

전체 Open API 플랫폼 구조는 [오픈-API-플랫폼-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/오픈-API-플랫폼-아키텍처.md), 도메인 모델과 메시징 선택 기준은 [목표-도메인-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/목표-도메인-아키텍처.md) 및 [구조도.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/구조도.md)를 기준으로 한다.

## Goals

- `detection.succeeded`, `detection.failed` 이벤트를 고객 webhook endpoint로 발송한다.
- 이벤트 payload, endpoint별 delivery, HTTP attempt 이력을 분리해 저장한다.
- 고객 서버 장애, timeout, 5xx, 429에 대해 지수적 백오프와 jitter로 재시도한다.
- API 요청 처리와 외부 webhook HTTP 전송을 분리한다.
- 초기와 중간 단계는 모두 Spring Scheduler 기반 polling으로 시작하고, Phase 2부터 webhook dispatcher 모듈을 분리한 뒤 queue 기반 fan-out으로 확장한다.
- 고객 대시보드에서 delivery 상태, attempt 이력, 수동 replay를 제공할 수 있게 한다.

## Core Principle

```text
Webhook 발행 = webhook_delivery row를 durable하게 생성하는 것
Webhook 전송 = dispatcher가 due delivery를 claim해서 HTTP POST를 시도하는 것
```

이 둘을 분리해야 API 서버 재시작, 고객 서버 장애, dispatcher scale-out, 수동 replay를 안정적으로 처리할 수 있다.

## Architecture Evolution

다이어그램에서는 하나의 Spring Boot 애플리케이션으로 단독 실행할 수 있는 컴포넌트를 파란색으로 표시한다. 내부 package 또는 library module은 회색, 저장소는 초록색, queue/topic은 주황색으로 구분한다.

### Phase 1. Initial: API Server Internal Scheduler

초기에는 배포 단위와 코드 모듈을 모두 `api-server` 하나로 둔다. webhook 코드는 `api-server` 내부 package로 시작하고, API 서버 애플리케이션 안에서 Spring Scheduler와 dispatcher bean을 함께 띄운다. 별도 queue 없이 PostgreSQL의 `webhook_deliveries`를 durable queue처럼 사용한다.

```mermaid
flowchart LR
    API["api-server application<br/>REST + Detection"]
    WebhookPackage["api-server.webhook package<br/>Scheduler + Dispatcher + Retry Policy"]
    DB[("PostgreSQL")]
    Customer["Customer Webhook URL"]

    API --> DB
    API --> WebhookPackage
    WebhookPackage --> DB
    WebhookPackage -->|"POST webhook"| Customer

    subgraph DBTables["Webhook tables"]
        Endpoint["webhook_endpoints"]
        Event["webhook_events"]
        Delivery["webhook_deliveries"]
        Attempt["webhook_attempts"]
    end

    DB --- Endpoint
    DB --- Event
    DB --- Delivery
    DB --- Attempt

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class API boot
    class WebhookPackage internal
    class DB,Endpoint,Event,Delivery,Attempt storage
```

초기 단계의 책임은 다음과 같다.

| 컴포넌트 | 책임 |
| --- | --- |
| API Server | detection 완료 처리, event 생성, endpoint 조회, delivery 생성 |
| Webhook Scheduler | `next_attempt_at <= now()` delivery polling |
| Webhook Dispatcher | HMAC 서명 생성, 고객 endpoint로 HTTP POST |
| PostgreSQL | 이벤트 원본, 발송 작업, 시도 이력, 재시도 시각 저장 |

장점은 구현과 운영이 단순하다는 점이다. 단점은 webhook 전송 부하나 고객 endpoint timeout이 API 서버 프로세스 리소스를 함께 사용한다는 점이다.

#### Phase 1 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| 고객 webhook endpoint timeout이 API 서버 thread pool을 점유 | 같은 애플리케이션 안에서 API 요청 처리와 외부 HTTP 전송이 함께 실행됨 | webhook HTTP client timeout을 짧게 두고 dispatcher concurrency를 제한 |
| API 서버 재시작 중 발송 지연 | scheduler도 API 서버 생명주기를 따라감 | `next_attempt_at` 기준 polling이므로 재시작 후 due delivery를 다시 claim |
| 특정 고객 endpoint 실패가 전체 발송 지연으로 번짐 | endpoint별 격리 없이 due delivery를 순차 처리하면 느린 endpoint가 worker를 오래 점유 | endpoint별 concurrency cap과 timeout 설정 |
| scheduler 중복 실행 위험 | API 서버 replica를 여러 대 띄우면 각 replica scheduler가 동시에 polling | `FOR UPDATE SKIP LOCKED`, `locked_until` lease, idempotent attempt 기록 사용 |
| DB polling 부하 증가 | delivery row가 많아질수록 due delivery 조회가 잦아짐 | `(status, next_attempt_at)` index와 batch size 제한 적용 |

### Phase 2. Intermediate: Separate Dispatcher Application

중간 단계부터 webhook 코드를 멀티모듈로 분리한다. Phase 1의 `api-server.webhook` package에서 검증된 entity, repository, signer, retry policy를 서비스 공통 `core` 모듈로 옮기고, 실제 전송 loop는 `webhook-dispatcher` 애플리케이션으로 분리한다. 이 단계에서도 `webhook-dispatcher`는 Spring Scheduler로 PostgreSQL을 polling한다.

```mermaid
flowchart TD
    subgraph APIApp["api-server"]
        APIBoundary["REST API<br/>detection result, delivery creation"]
        APICore["core module<br/>webhook package"]
    end

    subgraph DispatcherApp["webhook-dispatcher"]
        DispatcherBoundary["scheduler, claim<br/>HTTP delivery"]
        DispatcherCore["core module<br/>webhook package"]
    end

    APIBoundary --> APICore
    DispatcherBoundary --> DispatcherCore

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827

    class APICore,DispatcherCore internal

    style APIApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    style DispatcherApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
```

| 모듈 | 책임 |
| --- | --- |
| `core` | 공통 domain, repository, policy. webhook package에 webhook entity, payload schema, HMAC signer, retry/backoff policy 포함 |
| `api-server` | 고객 API, detection 결과 저장, event와 delivery 생성 |
| `webhook-dispatcher` | Spring Scheduler polling, due delivery claim, HTTP POST, attempt 기록 |

```mermaid
flowchart LR
    subgraph APIApp["api-server application"]
        API["REST + Detection"]
        APICore["core module<br/>webhook package"]
    end

    subgraph DispatcherApp["webhook-dispatcher application"]
        Dispatcher["Spring Scheduler<br/>claim + POST webhook"]
        DispatcherCore["core module<br/>webhook package"]
    end

    DB[("PostgreSQL")]
    Customer["Customer Webhook URL"]

    API --> APICore
    Dispatcher --> DispatcherCore
    API --> DB
    Dispatcher --> DB
    Dispatcher -->|"POST webhook"| Customer

    API -->|"create event + delivery rows"| DB
    Dispatcher -->|"claim due deliveries<br/>FOR UPDATE SKIP LOCKED"| DB

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef internal fill:#f3f4f6,stroke:#6b7280,color:#111827
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d

    class APICore,DispatcherCore internal
    class DB storage

    style APIApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    style DispatcherApp fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
```

이 단계의 기준은 다음과 같다.

| 항목 | 초기 단계 | 중간 단계 |
| --- | --- | --- |
| 코드 구조 | `api-server` 내부 `webhook` package | `api-server`, `webhook-dispatcher`, `core` 멀티모듈 |
| 프로세스 | API 서버 애플리케이션 하나 | API 서버와 dispatcher 애플리케이션 분리 |
| scheduler | API 서버 프로세스 내부 scheduler | dispatcher 애플리케이션 내부 scheduler |
| 스케일 단위 | API와 webhook이 함께 증가 | dispatcher만 별도 scale-out 가능 |
| 장애 영향 | webhook timeout이 API 리소스에 영향 | webhook 장애가 API 처리와 더 잘 격리됨 |
| queue | PostgreSQL polling | PostgreSQL polling 유지 |

예시 실행 방식:

```bash
java -jar api-server/build/libs/api-server.jar
java -jar webhook-dispatcher/build/libs/webhook-dispatcher.jar
```

#### Phase 2 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| dispatcher를 여러 대 띄웠을 때 같은 delivery를 중복 claim | 여러 scheduler instance가 같은 due row를 동시에 조회 | `FOR UPDATE SKIP LOCKED`와 `locked_until`을 필수로 사용 |
| dispatcher crash 후 `sending` 상태가 남음 | HTTP 전송 중 프로세스가 죽으면 결과 갱신이 수행되지 않음 | `locked_until < now()` recovery scheduler가 `retry_scheduled`로 되돌림 |
| dispatcher scale-out이 DB에 과한 polling 부하를 만듦 | 각 dispatcher가 짧은 주기로 같은 테이블을 조회 | polling interval, batch size, jitter, partial index로 조정 |
| API 서버와 dispatcher 버전 불일치 | 멀티모듈을 따로 배포하면서 payload schema나 enum이 어긋남 | `core`의 webhook package에 payload contract와 상태 enum을 두고 호환성 우선 배포 |
| 특정 고객 endpoint 실패가 dispatcher worker를 잠식 | 실패 endpoint가 재시도 backlog를 계속 생성 | endpoint별 rate limit, circuit breaker, 자동 비활성화 정책 검토 |

### Phase 3. Final: Event Fan-out and Queue-based Webhook Service

최종 단계에서는 detection 완료 event를 usage, webhook, audit consumer로 fan-out한다. AWS 기준으로는 SNS + SQS 조합이 현실적이다. AI Worker는 PostgreSQL을 직접 알지 않고, 분석 결과를 API Server 또는 Detection Service로 callback한다. DB 저장과 event publish는 API Server 쪽 책임으로 둔다.

> [!NOTE]
> RealIllust는 데이터베이스 분리로 인한 외래키(FK) 유실 및 분산 트랜잭션 관리 오버헤드를 예방하기 위해, SQS/SNS MQ 및 Redis 캐시를 도입하는 Phase 3 최종 단계에서도 데이터베이스 물리 분리를 배제하고 단일 데이터베이스(Shared DB) 구조를 유지하여 강력한 데이터 정합성(ACID)을 확보합니다. (자세한 단계별 흐름은 [구조도.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/구조도.md) 참조)

```mermaid
flowchart LR
    API["API Server"] --> DetectionDB[("PostgreSQL<br/>detections")]
    API -->|"analysis request"| Worker["AI Worker"]
    Worker -->|"result callback"| API
    API --> Topic["SNS<br/>detection-events"]

    Topic --> WebhookQ["SQS<br/>webhook-events"]
    Topic --> UsageQ["SQS<br/>usage-events"]
    Topic --> AuditQ["SQS<br/>audit-events"]

    WebhookQ --> WebhookService["Webhook Service"]
    WebhookService --> WebhookDB[("PostgreSQL<br/>webhook tables")]
    WebhookService --> Customer["Customer Webhook URL"]
    WebhookService --> DLQ["SQS DLQ"]

    classDef boot fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef storage fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef queue fill:#ffedd5,stroke:#f97316,color:#7c2d12

    class API,Worker,WebhookService boot
    class DetectionDB,WebhookDB storage
    class Topic,WebhookQ,UsageQ,AuditQ,DLQ queue
```

최종 단계에서도 `webhook_events`, `webhook_deliveries`, `webhook_attempts` 저장은 유지한다. Queue 메시지는 전체 payload를 모두 담기보다 `eventId`, `deliveryId`, `organizationId` 같은 참조를 담는 편이 좋다. 그래야 replay, dashboard 조회, 장애 분석의 기준 데이터가 DB에 남는다. 물리 DB는 운영 규모에 따라 분리할 수 있지만, 논리적으로는 webhook table의 source of truth를 유지한다.

#### Phase 3 Problem Situations

| 문제 상황 | 왜 발생하는가 | 대응 |
| --- | --- | --- |
| queue 메시지와 DB 상태가 어긋남 | event 저장과 queue publish가 다른 시스템에 걸쳐 있음 | outbox pattern 또는 queue publish 실패 보상 job 적용 |
| poison message가 반복 재처리됨 | 특정 payload나 endpoint가 계속 실패 | max receive count, DLQ, dead delivery 상태 연결 |
| webhook service가 queue 처리량을 따라가지 못함 | event fan-out 이후 순간 트래픽이 커짐 | consumer auto scaling, endpoint별 concurrency, backlog metric 운영 |
| 재시도 지연 처리 방식이 복잡해짐 | SQS delay, visibility timeout, DB `next_attempt_at`이 함께 존재 | 재시도 기준은 DB delivery 상태로 유지하고 queue는 wake-up signal로 제한 |
| 운영자가 실패 원인을 추적하기 어려움 | queue, DB, HTTP attempt 로그가 분산됨 | delivery ID를 queue message, attempt, log, metric의 correlation key로 사용 |

## End-to-End Flow

```mermaid
sequenceDiagram
    autonumber
    participant Worker as AI Worker
    participant API as API Server
    participant DB as PostgreSQL
    participant D as Webhook Dispatcher
    participant C as Customer Server

    Worker->>API: detection complete / failed
    API->>DB: detection result 저장
    API->>DB: usage_event 저장
    API->>DB: webhook_event 생성
    API->>DB: subscribed endpoint 조회
    API->>DB: endpoint별 webhook_delivery 생성

    D->>DB: due delivery claim
    DB-->>D: delivery + event + endpoint
    D->>C: POST webhook with HMAC signature
    C-->>D: 2xx / 4xx / 5xx / timeout
    D->>DB: webhook_attempt 저장
    D->>DB: delivery 상태 갱신
```

## Data Model

```mermaid
erDiagram
    WEBHOOK_ENDPOINTS ||--o{ WEBHOOK_DELIVERIES : receives
    WEBHOOK_EVENTS ||--o{ WEBHOOK_DELIVERIES : dispatches
    WEBHOOK_DELIVERIES ||--o{ WEBHOOK_ATTEMPTS : records

    WEBHOOK_ENDPOINTS {
        bigint id PK
        varchar public_id UK
        bigint organization_id FK
        text url
        text secret_encrypted
        jsonb event_types
        boolean enabled
        varchar http_method
        boolean is_direct_upload
        text description
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    WEBHOOK_EVENTS {
        bigint id PK
        varchar event_id UK
        bigint organization_id FK
        varchar resource_type
        varchar resource_id
        varchar event_type
        jsonb payload
        timestamptz occurred_at
        timestamptz created_at
    }

    WEBHOOK_DELIVERIES {
        bigint id PK
        varchar delivery_id UK
        bigint webhook_event_id FK
        bigint webhook_endpoint_id FK
        varchar status
        int attempt_count
        timestamptz next_attempt_at
        timestamptz locked_until
        timestamptz last_attempt_at
        timestamptz delivered_at
        timestamptz failed_at
        text last_error
        varchar developer_payload
        timestamptz created_at
        timestamptz updated_at
    }

    WEBHOOK_ATTEMPTS {
        bigint id PK
        bigint webhook_delivery_id FK
        int attempt_number
        text request_url
        jsonb request_headers
        int response_status
        jsonb response_headers
        text response_body_excerpt
        varchar error_type
        text error_message
        int latency_ms
        timestamptz created_at
    }
```

### `webhook_endpoints`

고객이 등록한 수신 URL과 구독 설정이다.

| 컬럼 | 의미 |
| --- | --- |
| `id` | 내부 PK |
| `public_id` | 외부 노출 ID, 예: `wep_01J...` |
| `organization_id` | 소유 조직 |
| `url` | 고객 webhook 수신 URL |
| `secret_encrypted` | HMAC 서명용 secret 암호화 값 |
| `event_types` | 구독 이벤트 목록, 예: `["detection.succeeded", "detection.failed"]` |
| `enabled` | 발송 활성화 여부 |
| `description` | 사용자가 붙인 설명 |
| `deleted_at` | soft delete 시각 |

`secret_encrypted`는 단방향 hash가 아니어야 한다. RealIllust가 매 전송마다 HMAC 서명을 생성해야 하므로 원문 secret을 복호화할 수 있어야 한다.

### `webhook_events`

도메인에서 발생한 불변 이벤트 원본이다. 같은 event는 여러 endpoint로 delivery될 수 있다.

| 컬럼 | 의미 |
| --- | --- |
| `event_id` | 외부 노출 event ID, 예: `evt_01J...` |
| `resource_type` | 이벤트 대상 리소스, 예: `detection` |
| `resource_id` | 대상 리소스 public ID, 예: `det_01J...` |
| `event_type` | 이벤트 타입, 예: `detection.succeeded` |
| `payload` | 고객에게 전송할 JSON payload |
| `occurred_at` | 실제 도메인 이벤트 발생 시각 |

`payload`는 불변으로 취급한다. 과거 event replay 결과가 시점에 따라 달라지면 고객 디버깅과 감사 추적이 어려워진다.

### `webhook_deliveries`

이벤트 하나를 endpoint 하나로 보내야 하는 발송 작업이다. endpoint가 3개면 같은 event에 대해 delivery가 3개 생긴다.

| 컬럼 | 의미 |
| --- | --- |
| `delivery_id` | 외부 노출 delivery ID, 예: `whd_01J...` |
| `status` | `pending`, `sending`, `delivered`, `retry_scheduled`, `failed`, `dead` |
| `attempt_count` | 지금까지 실제 HTTP 전송을 시도한 횟수 |
| `next_attempt_at` | 다음 발송 가능 시각 |
| `locked_until` | dispatcher가 claim한 lease 만료 시각 |
| `last_attempt_at` | 마지막 전송 시도 시각 |
| `delivered_at` | 성공 완료 시각 |
| `failed_at` | permanent failure 또는 dead 처리 시각 |
| `last_error` | 마지막 오류 요약 |

### `webhook_attempts`

실제 HTTP 요청 한 번의 이력이다. retry할 때마다 row가 추가된다.

| 컬럼 | 의미 |
| --- | --- |
| `attempt_number` | 해당 delivery의 몇 번째 시도인지 |
| `request_url` | 전송 당시 endpoint URL snapshot |
| `request_headers` | 전송 당시 주요 header metadata |
| `response_status` | 고객 서버 HTTP status |
| `response_headers` | 응답 header 일부 |
| `response_body_excerpt` | 응답 body 일부, 길이 제한 |
| `error_type` | `timeout`, `connection_error`, `dns_error`, `tls_error`, `http_error` 등 |
| `error_message` | 오류 메시지 요약 |
| `latency_ms` | 요청 소요 시간 |

## Delivery State Machine

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> sending: dispatcher claim
    retry_scheduled --> sending: next_attempt_at due
    sending --> delivered: HTTP 2xx
    sending --> retry_scheduled: retryable failure
    sending --> failed: permanent failure
    sending --> dead: max attempts exceeded
    failed --> pending: manual replay
    dead --> pending: manual replay
    delivered --> pending: manual replay optional
```

상태 의미:

| 상태 | 의미 |
| --- | --- |
| `pending` | 즉시 또는 예약된 시각에 전송해야 하는 작업 |
| `sending` | dispatcher가 claim했고 HTTP 전송 중인 작업 |
| `retry_scheduled` | 실패 후 `next_attempt_at`까지 대기 중 |
| `delivered` | 2xx 응답을 받아 성공 처리됨 |
| `failed` | 4xx 등 자동 재시도하지 않는 실패 |
| `dead` | 최대 재시도 횟수 초과 |

## Claim and Dispatch Flow

외부 HTTP 호출은 DB transaction 밖에서 실행한다. 고객 서버가 느리거나 timeout이 나도 DB lock을 오래 잡지 않기 위해서다.

```mermaid
sequenceDiagram
    autonumber
    participant S as Scheduler / Poller
    participant DB as PostgreSQL
    participant D as Dispatcher
    participant C as Customer Server

    S->>DB: due delivery 조회<br/>FOR UPDATE SKIP LOCKED
    S->>DB: status=sending, locked_until 설정
    S-->>DB: commit

    S->>D: delivery 전달
    D->>C: POST webhook
    C-->>D: response or timeout

    D->>DB: webhook_attempt insert
    D->>DB: delivery delivered / retry_scheduled / failed / dead 갱신
```

PostgreSQL polling query:

```sql
select *
from webhook_deliveries
where status in ('pending', 'retry_scheduled')
  and next_attempt_at <= now()
order by next_attempt_at asc
limit :limit
for update skip locked;
```

Scale-out과 장애 복구를 위해 `locked_until`을 함께 둔다. dispatcher가 죽어서 `sending` 상태가 방치되면 별도 recovery job이 `locked_until < now()`인 row를 다시 `retry_scheduled` 또는 `pending`으로 돌린다.

## Backoff and Retry

초기 권장 정책:

```text
max attempts: 5
base schedule: 1m -> 5m -> 30m -> 2h -> 12h
jitter: delay의 0~10%, 최대 5분
```

처리 기준:

| 상황 | 기본 처리 |
| --- | --- |
| HTTP 2xx | 성공, `delivered` |
| HTTP 429 | `Retry-After` 우선, 없으면 backoff |
| HTTP 5xx | backoff retry |
| timeout | backoff retry |
| connection refused / DNS / TLS temporary error | backoff retry |
| HTTP 400 | permanent failure |
| HTTP 401 / 403 | permanent failure |
| HTTP 404 / 410 | permanent failure |

계산 방식:

```text
base_delay = retry_delays[attempt_count]
jitter = random(0, min(base_delay * 0.1, 5 minutes))
next_attempt_at = now + base_delay + jitter
```

`attempt_count`는 실제 HTTP 시도를 기록한 뒤 증가시킨다. 예를 들어 첫 시도 실패 후 `attempt_count=1`이 되고, 다음 delay는 1분을 사용한다.

```mermaid
flowchart TD
    A["HTTP attempt finished"] --> B["webhook_attempt insert"]
    B --> C{"2xx?"}
    C -->|"Yes"| D["delivery status=delivered"]
    C -->|"No"| E{"retryable?"}
    E -->|"No"| F["status=failed"]
    E -->|"Yes"| G{"attempt_count >= max?"}
    G -->|"Yes"| H["status=dead"]
    G -->|"No"| I["calculate next_attempt_at<br/>with backoff + jitter"]
    I --> J["status=retry_scheduled"]
```

## HMAC Signature

발송 요청에는 다음 header를 포함한다.

```http
X-RealIllust-Event-Id: evt_01J...
X-RealIllust-Delivery-Id: whd_01J...
X-RealIllust-Timestamp: 1782530000
X-RealIllust-Signature: v1=...
```

서명 대상은 raw body를 기준으로 고정한다.

```text
timestamp + "." + rawBody
```

서명 방식:

```text
HMAC-SHA256(webhookSecret, timestamp + "." + rawBody)
```

재시도 시 event ID와 payload는 유지하되 timestamp와 signature는 새로 만든다. 고객은 timestamp 허용 범위, 예를 들어 5분, 안에서만 서명을 검증해 replay attack을 줄인다.

## Event Payload

초기 이벤트 타입:

```text
detection.succeeded
detection.failed
```

성공 payload:

```json
{
  "id": "evt_01J...",
  "type": "detection.succeeded",
  "createdAt": "2026-06-28T12:00:00Z",
  "data": {
    "detectionId": "det_01J...",
    "status": "succeeded",
    "result": {
      "aiGenerated": true,
      "confidence": 0.94,
      "regions": []
    }
  }
}
```

실패 payload:

```json
{
  "id": "evt_01J...",
  "type": "detection.failed",
  "createdAt": "2026-06-28T12:00:00Z",
  "data": {
    "detectionId": "det_01J...",
    "status": "failed",
    "error": {
      "code": "IMAGE_PROCESSING_FAILED",
      "message": "The image could not be processed."
    }
  }
}
```

## Operational Concerns

| 문제 | 대응 |
| --- | --- |
| 고객 endpoint가 느림 | HTTP timeout을 짧게 설정하고 dispatcher concurrency 제한 |
| 고객 서버 복구 직후 재시도 폭주 | jitter, endpoint별 rate limit, concurrency cap |
| dispatcher crash | `locked_until` recovery |
| 중복 전송 | event ID와 delivery ID 제공, 고객에게 idempotent handler 권장 |
| payload 변경 | `webhook_events.payload` 불변 저장 |
| secret 유출 | secret 원문 1회 노출, 암호화 저장, rotation 지원 |
| SSRF | URL scheme 제한, private IP 차단, DNS rebinding 방어 |
| 대시보드 디버깅 | delivery 상태와 attempt response excerpt 제공 |
| 장기 보관 비용 | attempts body excerpt 길이 제한, retention 정책 |

## API Surface

고객 대시보드와 Public API에서 제공할 최소 endpoint:

```http
POST   /v1/webhook-endpoints
GET    /v1/webhook-endpoints
GET    /v1/webhook-endpoints/{endpointId}
PATCH  /v1/webhook-endpoints/{endpointId}
DELETE /v1/webhook-endpoints/{endpointId}

GET    /v1/webhook-deliveries
GET    /v1/webhook-deliveries/{deliveryId}
POST   /v1/webhook-deliveries/{deliveryId}/replay
```

Endpoint 생성 응답의 `secret`은 한 번만 반환한다.

```json
{
  "id": "wep_01J...",
  "url": "https://example.com/webhooks/realillust",
  "eventTypes": ["detection.succeeded", "detection.failed"],
  "enabled": true,
  "secret": "whsec_..."
}
```

## Implementation Order

```mermaid
flowchart TD
    A["1. webhook_endpoints CRUD<br/>secret 암호화 저장"] --> B["2. detection 완료 시 webhook_events 생성"]
    B --> C["3. endpoint별 webhook_deliveries 생성"]
    C --> D["4. API 내부 scheduler + dispatcher"]
    D --> E["5. webhook_attempts 기록"]
    E --> F["6. backoff + jitter + max attempts"]
    F --> G["7. HMAC signature + timestamp 검증 문서"]
    G --> H["8. delivery 조회 + manual replay"]
    H --> I["9. core 모듈 추출<br/>webhook-dispatcher 애플리케이션 분리"]
    I --> J["10. SNS/SQS fan-out + DLQ"]
```

## Expansion Options

| 확장안 | 도입 시점 | 비고 |
| --- | --- | --- |
| Separate dispatcher application | 고객 endpoint timeout이 API 서버에 영향을 줄 때 | `api-server`, `webhook-dispatcher`, `core` 멀티모듈로 분리 |
| Dispatcher horizontal scale-out | due delivery backlog가 지속될 때 | `FOR UPDATE SKIP LOCKED`와 endpoint별 concurrency 필요 |
| SQS webhook queue | DB polling이 부담되거나 AWS 운영 표준으로 옮길 때 | DB는 source of truth로 유지 |
| DLQ | 재시도 실패 이벤트를 운영자가 별도로 처리해야 할 때 | dead delivery와 연결 |
| Redis ZSet delayed queue | PostgreSQL polling 부하가 커질 때 | 운영 복잡도가 증가하므로 초기에는 비권장 |
| Kafka retry topic | replay 가능한 대량 stream이 필요할 때 | webhook retry만 위해서는 과함 |
| Circuit breaker | 특정 고객 endpoint가 지속적으로 실패할 때 | endpoint 자동 비활성화 정책과 연결 |

## Recommended Decision

초기에는 `api-server` 내부 package에서 `PostgreSQL + Spring Scheduler + Webhook Dispatcher + HMAC Signature + Backoff with Jitter`로 시작한다. 중간 단계에서 `core` 모듈을 추출하고 `api-server`, `webhook-dispatcher`, `core` 멀티모듈 구조를 도입해 dispatcher를 별도 애플리케이션 또는 container로 실행한다. Phase 1과 Phase 2는 모두 scheduler polling을 사용하고, 최종 단계에서 detection event를 SNS/SQS로 fan-out한다. 최종 단계에서도 event, delivery, attempt의 영구 이력은 계속 DB에 남긴다.

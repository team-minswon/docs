# AI Image Detection Open API Platform Architecture

이 문서는 RealIllust를 외부 개발자와 기업이 연동하는 AI 이미지 탐지 Open API 서비스로 확장했을 때의 최종 상태를 정리한다. 목표는 단순한 모델 호출 API가 아니라, 고객이 API key를 발급하고, 이미지를 분석 요청으로 제출하고, 결과를 조회하거나 webhook으로 받고, 사용량과 과금 근거가 정확히 남는 API 플랫폼이다.

기존 목표 도메인 모델은 `docs/architecture/target-domain-architecture.md`에 있다. 웹 사용자와 개발자가 API를 사용하는 흐름은 `docs/architecture/web-user-developer-api-flow.md`, webhook 발행/저장/재시도 아키텍처는 `docs/architecture/webhook-delivery-architecture.md`에 따로 정리한다. 이 문서는 그 모델을 제품/API/운영 관점으로 확장한다.

## 설계 원칙

- 공개 API의 리소스 이름은 개발자가 이해하기 쉬운 `assets`, `detections`, `webhook-endpoints`, `usage`를 사용한다.
- 내부 도메인에서는 기존 문서와 맞춰 `InspectionRequest`, `InspectionResult`를 사용할 수 있다. 즉 public `Detection`은 internal `InspectionRequest`의 API 표현이다.
- API 서버는 대용량 이미지 트래픽과 GPU 처리 시간을 직접 오래 붙잡지 않는다.
- 비용이 발생하는 분석 요청은 반드시 idempotency, usage event, request id를 가진다.
- 사용량 집계는 access log와 분리한다. access log는 디버깅 자료이고 usage event는 과금 근거다.
- Webhook은 best-effort 알림이 아니라 이력, 재시도, 서명, replay를 가진 제품 기능이다.
- PostgreSQL 중심으로 시작하되, queue, event fan-out, analytics store는 부하와 운영 요구가 생기는 순서대로 도입한다.

## 최종 시스템 개요

```mermaid
flowchart LR
    Customer["Customer Server"] -->|"Bearer API Key"| API["Spring Kotlin API Server"]

    subgraph APIPlatform["API Platform"]
        Auth["API Key Auth"]
        Assets["Asset API"]
        Detections["Detection API"]
        UsageAPI["Usage API"]
        WebhookAPI["Webhook Endpoint API"]
        ErrorLayer["Error / Request ID / Audit"]
    end

    API --> Auth
    API --> Assets
    API --> Detections
    API --> UsageAPI
    API --> WebhookAPI
    API --> ErrorLayer

    Assets --> Storage[("Object Storage")]
    Detections --> DB[("PostgreSQL")]
    Detections --> JobQ[("Detection Job Queue")]

    JobQ --> Worker["AI Detection Worker"]
    Worker --> Storage
    Worker --> DB
    Worker --> EventBus["Inspection Event Fan-out"]

    EventBus --> UsageQ[("Usage Queue")]
    EventBus --> WebhookQ[("Webhook Queue")]
    EventBus --> AuditQ[("Audit Queue")]

    UsageQ --> UsageWorker["Usage Worker"]
    UsageWorker --> UsageStore[("Usage Events / Counters")]

    WebhookQ --> Dispatcher["Webhook Dispatcher"]
    Dispatcher --> CustomerWebhook["Customer Webhook URL"]
    Dispatcher --> WebhookStore[("Webhook Deliveries / Attempts")]

    AuditQ --> AuditStore[("Audit Logs")]
```

최종 상태에서는 API 서버, AI worker, usage worker, webhook dispatcher가 분리된다. 초기에는 같은 애플리케이션 안의 모듈과 PostgreSQL polling으로 시작할 수 있지만, 제품의 최종 구조는 비동기 작업과 이벤트 소비자를 분리하는 방향이다.

## 핵심 사용자 흐름

```mermaid
sequenceDiagram
    autonumber
    participant Dev as Customer Developer
    participant API as RealIllust API
    participant S3 as Object Storage
    participant Q as Detection Queue
    participant Worker as AI Worker
    participant WH as Webhook Dispatcher
    participant Customer as Customer Webhook

    Dev->>API: Create API key in dashboard
    API-->>Dev: sk_test_... or sk_live_...

    Dev->>API: POST /v1/assets
    API-->>Dev: assetId, uploadUrl
    Dev->>S3: PUT image binary
    S3-->>Dev: 200 OK

    Dev->>API: POST /v1/detections<br/>Idempotency-Key: ...
    API->>API: authenticate, authorize, validate, reserve idempotency key
    API->>Q: enqueue detection job
    API-->>Dev: 202 Accepted, detectionId, status=queued

    Worker->>Q: consume job
    Worker->>S3: read image
    Worker->>Worker: run AI detection model
    Worker->>API: persist result and emit event

    WH->>Customer: POST webhook event with HMAC signature
    Customer-->>WH: 2xx OK

    Dev->>API: GET /v1/detections/{detectionId}
    API-->>Dev: status=succeeded, result
```

작은 이미지나 빠른 모델은 동기처럼 보이는 응답을 줄 수 있지만, API 계약은 항상 job 기반으로 유지한다. 이렇게 해야 GPU 대기열, 모델 교체, batch 처리, webhook 재전송을 자연스럽게 수용할 수 있다.

## Public API Surface

### Authentication

```http
Authorization: Bearer sk_live_xxxxx
```

API key는 생성 시 한 번만 원문을 보여준다. DB에는 원문을 저장하지 않고 `key_id`, `secret_key_hash`, `secret_suffix`, `revoked_at`, `last_used_at`만 저장한다.

권장 key prefix는 다음과 같다.

```text
sk_test_...
sk_live_...
```

테스트 key는 실제 과금과 운영 webhook을 발생시키지 않는다. Live key는 과금, quota, audit, webhook 전송 대상이 된다.

### Assets

```http
POST   /v1/assets
GET    /v1/assets/{assetId}
DELETE /v1/assets/{assetId}
```

`POST /v1/assets`는 presigned upload URL을 발급한다.

```json
{
  "filename": "sample.png",
  "contentType": "image/png",
  "contentLength": 1823912
}
```

```json
{
  "id": "asset_01J...",
  "uploadUrl": "https://storage.example.com/...",
  "expiresAt": "2026-06-28T12:10:00Z"
}
```

초기 개발 편의를 위해 `multipart/form-data` 업로드를 병행할 수 있지만, 최종 권장 경로는 object storage 직접 업로드다. Base64 JSON 업로드는 payload 증가와 API 서버 메모리 부담 때문에 제공하지 않는 편이 낫다.

### Detections

```http
POST /v1/detections
GET  /v1/detections/{detectionId}
```

```http
POST /v1/detections
Authorization: Bearer sk_live_xxx
Idempotency-Key: 8f4f5c3a-1f4b-4a1b-9d4e-...
```

```json
{
  "assetId": "asset_01J...",
  "model": "ai-image-detector-v1",
  "webhookEndpointId": "wep_01J..."
}
```

```json
{
  "id": "det_01J...",
  "status": "queued",
  "assetId": "asset_01J...",
  "createdAt": "2026-06-28T12:00:00Z"
}
```

완료 결과는 다음처럼 반환한다.

```json
{
  "id": "det_01J...",
  "status": "succeeded",
  "result": {
    "aiGenerated": true,
    "confidence": 0.94,
    "modelVersion": "ai-image-detector-v1.3.0",
    "regions": [
      {
        "x": 120,
        "y": 80,
        "width": 300,
        "height": 240,
        "confidence": 0.88
      }
    ]
  }
}
```

### Webhook Endpoints

```http
POST   /v1/webhook-endpoints
GET    /v1/webhook-endpoints
GET    /v1/webhook-endpoints/{endpointId}
PATCH  /v1/webhook-endpoints/{endpointId}
DELETE /v1/webhook-endpoints/{endpointId}
```

### Webhook Deliveries

```http
GET  /v1/webhook-deliveries
GET  /v1/webhook-deliveries/{deliveryId}
POST /v1/webhook-deliveries/{deliveryId}/replay
```

### Usage

```http
GET /v1/usage
GET /v1/usage/daily
GET /v1/usage/monthly
```

Usage API는 운영자가 보는 dashboard와 외부 고객이 보는 API를 모두 고려한다. 과금 기준은 organization 단위이며, project와 api key는 breakdown 기준이다.

## Image Upload Strategy

```mermaid
flowchart TD
    A{"이미지 제출 방식"} --> B["Base64 JSON"]
    A --> C["multipart/form-data"]
    A --> D["Presigned URL + assetId"]

    B --> B1["비권장<br/>payload 증가, memory 부담, gateway 제한에 취약"]
    C --> C1["초기 호환 경로<br/>구현은 쉽지만 API 서버가 파일 트래픽을 받음"]
    D --> D1["최종 권장 경로<br/>대용량 처리, 재분석, storage lifecycle에 유리"]
```

최종 구조에서 `Asset`은 단순 파일이 아니라 분석 가능한 입력 리소스다. `assetId`, `organizationId`, `projectId`, `storageKey`, `contentType`, `contentLength`, `checksum`, `status`, `expiresAt`를 가진다. 분석 완료 후 원본 보관 기간은 플랜과 고객 설정에 따라 달라질 수 있다.

## Detection Job State

```mermaid
stateDiagram-v2
    [*] --> created
    created --> queued
    queued --> processing
    processing --> succeeded
    processing --> failed
    created --> canceled
    queued --> canceled
    processing --> cancel_requested
    cancel_requested --> canceled
    cancel_requested --> succeeded
    failed --> retrying
    retrying --> queued
```

상태 의미는 다음과 같다.

| 상태 | 의미 |
| --- | --- |
| `created` | 요청은 검증됐지만 queue enqueue 전이다. |
| `queued` | worker 처리 대기 중이다. |
| `processing` | worker가 이미지를 읽고 모델을 실행 중이다. |
| `succeeded` | 결과가 저장됐고 usage/webhook event가 발행됐다. |
| `failed` | 분석이 실패했다. 실패 원인과 retry 가능 여부를 저장한다. |
| `retrying` | 일시 실패 후 재시도 예약 상태다. |
| `cancel_requested` | 처리 중 취소 요청이 들어왔다. |
| `canceled` | 취소가 완료됐다. |

사용자에게 노출하는 public 상태는 단순하게 유지한다.

```text
queued | processing | succeeded | failed | canceled
```

내부 상태는 운영과 재시도를 위해 더 세밀해질 수 있다.

## Idempotency

비용이 발생하는 이미지 탐지 API는 `Idempotency-Key` 헤더를 포함한 `POST /v1/detections` 또는 개발자가 생성한 `{detectionId}`가 URI 경로에 바인딩된 `PUT /v1/detections/{detectionId}`를 통해 멱등성을 보장받는다. 네트워크 timeout이나 고객 서버 retry 때문에 같은 요청이 반복되더라도 GPU 비용과 과금이 중복 발생하면 안 된다.

```mermaid
flowchart TD
    A["POST /v1/detections<br/>or PUT /v1/detections/{detectionId}"] --> B{"Idempotency key/ID present?"}
    B -->|"No"| C["400 INVALID_REQUEST<br/>or allow only for test mode"]
    B -->|"Yes"| D{"Existing key for project?"}
    D -->|"No"| E["Store request hash"]
    E --> F["Create detection job"]
    F --> G["Store first response"]
    G --> H["Return detection"]
    D -->|"Yes"| I{"Same request hash?"}
    I -->|"Yes"| J["Return stored resource/response"]
    I -->|"No"| K["409 IDEMPOTENCY_CONFLICT"]
```

권장 테이블은 다음과 같다.

```text
idempotency_keys
- id
- organization_id
- project_id
- idempotency_key
- request_hash
- resource_type
- resource_id
- response_status
- response_body
- status
- expires_at
- created_at
```

제약조건은 `unique(project_id, idempotency_key)`로 시작한다. 트래픽이 증가하면 Redis lock을 추가할 수 있지만, 영구적인 idempotency 기록은 PostgreSQL에 남기는 편이 안전하다.

## Usage Metering

단계별 quota, rate limit, reservation, usage event 설계는 `docs/architecture/사용량-체크-쿼터-레이트리밋-아키텍처.md`를 기준으로 한다.

사용량은 append-only event로 남긴다. counter는 event에서 파생되는 조회 최적화 데이터다.

```mermaid
flowchart LR
    Detection["Detection Result"] --> Event["usage_events append-only"]
    Event --> Counter["usage_counters"]
    Event --> Billing["Billing Aggregation"]
    Event --> Dashboard["Customer Dashboard"]

    Event -.scale.-> Kafka["Kafka or Managed Stream"]
    Kafka -.analytics.-> ClickHouse["ClickHouse"]
    ClickHouse -.query.-> Dashboard
    ClickHouse -.invoice.-> Billing
```

초기 `usage_events`는 PostgreSQL에 저장한다.

```text
usage_events
- event_id
- organization_id
- project_id
- api_key_id
- detection_id
- event_type
- image_bytes
- model
- billable
- unit_count
- created_at
```

집계 기준은 다음을 포함한다.

| 지표 | 용도 |
| --- | --- |
| detection 요청 수 | 기본 과금 단위 |
| 성공/실패 수 | 품질, 장애, SLA 추적 |
| 이미지 크기 | 비용 추정과 abuse 탐지 |
| 모델 종류와 버전 | 모델별 단가와 품질 비교 |
| 처리 시간 | GPU 비용 추정 |
| api key별 사용량 | 고객 디버깅과 key rotation 판단 |
| project별 사용량 | test/live 환경 분리 |
| organization별 사용량 | 청구 기준 |

과금 이벤트는 `detection.succeeded` 시점에 남기는 것을 기본으로 한다. 실패도 관측을 위해 event는 남기되 `billable=false`로 둔다. 모델 실행 비용이 이미 발생한 실패까지 과금할지는 약관과 상품 정책으로 별도 결정한다.

## Webhook Design

상세한 webhook 단계별 아키텍처, ERD, retry/backoff, dispatcher 분리, 최종 queue fan-out 설계는 `docs/architecture/webhook-delivery-architecture.md`를 기준으로 한다.

Webhook은 `detection.succeeded`, `detection.failed`부터 시작한다. 이후 `detection.processing`, `asset.ready`, `usage.threshold_exceeded` 같은 이벤트를 확장할 수 있다. 전송 요청에는 HMAC 서명을 포함하고, event, delivery, attempt를 분리해 저장한다.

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
      "confidence": 0.94
    }
  }
}
```

```http
X-RealIllust-Event-Id: evt_01J...
X-RealIllust-Delivery-Id: whd_01J...
X-RealIllust-Timestamp: 1782530000
X-RealIllust-Signature: v1=...
```

서명 대상은 다음으로 고정한다.

```text
timestamp + "." + rawBody
```

권장 retry schedule은 다음으로 시작한다. 실제 계산은 jitter와 `Retry-After` 처리를 포함한다.

```text
1m -> 5m -> 30m -> 2h -> 12h
max 5 attempts
```

Webhook 저장 모델은 event, delivery, attempt를 분리한다. event는 불변 payload이고, delivery는 endpoint별 전송 상태이며, attempt는 HTTP 시도 이력이다.

## Error Response and Request ID

모든 응답에는 request id를 제공한다.

```http
X-Request-Id: req_01J...
```

에러 응답은 다음 형태로 고정한다.

```json
{
  "code": "INVALID_API_KEY",
  "message": "The provided API key is invalid.",
  "requestId": "req_01J...",
  "docsUrl": "https://docs.realillust.com/errors/INVALID_API_KEY"
}
```

주요 에러 코드는 다음과 같다.

| HTTP | code | 상황 |
| ---: | --- | --- |
| 400 | `INVALID_REQUEST` | 요청 형식 오류 |
| 401 | `INVALID_API_KEY` | API key 없음, 잘못됨, 폐기됨 |
| 403 | `PERMISSION_DENIED` | 권한 또는 scope 부족 |
| 404 | `RESOURCE_NOT_FOUND` | 리소스 없음 |
| 409 | `IDEMPOTENCY_CONFLICT` | 같은 key로 다른 요청 body 제출 |
| 413 | `PAYLOAD_TOO_LARGE` | 이미지 크기 초과 |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 지원하지 않는 이미지 타입 |
| 422 | `IMAGE_PROCESSING_FAILED` | 분석 불가 이미지 또는 처리 실패 |
| 429 | `RATE_LIMIT_EXCEEDED` | 호출량 제한 초과 |
| 500 | `INTERNAL_SERVER_ERROR` | 서버 오류 |

로그에는 다음 정보를 남긴다.

```text
requestId
organizationId
projectId
apiKeyId
endpoint
method
statusCode
latencyMs
detectionId
errorCode
```

API key 원문, 이미지 원본, webhook secret, 민감한 개인정보는 로그에 남기지 않는다.

## Target Data Model

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ API_KEYS : issues
    PROJECTS ||--o{ ASSETS : uploads
    PROJECTS ||--o{ DETECTIONS : creates
    PROJECTS ||--o{ IDEMPOTENCY_KEYS : reserves
    PROJECTS ||--o{ WEBHOOK_ENDPOINTS : configures
    DETECTIONS ||--|| DETECTION_RESULTS : produces
    DETECTIONS ||--o{ USAGE_EVENTS : emits
    DETECTIONS ||--o{ WEBHOOK_EVENTS : triggers
    WEBHOOK_EVENTS ||--o{ WEBHOOK_DELIVERIES : dispatches
    WEBHOOK_DELIVERIES ||--o{ WEBHOOK_ATTEMPTS : records

    ORGANIZATIONS {
        bigint id PK
        varchar public_id UK
        varchar name
        varchar billing_status
        timestamptz created_at
    }

    PROJECTS {
        bigint id PK
        bigint organization_id FK
        varchar public_id UK
        varchar name
        varchar environment
        timestamptz created_at
    }

    API_KEYS {
        bigint id PK
        bigint project_id FK
        varchar key_id UK
        varchar secret_key_hash UK
        varchar secret_suffix
        jsonb scopes
        timestamptz revoked_at
        timestamptz last_used_at
    }

    ASSETS {
        bigint id PK
        bigint project_id FK
        varchar public_id UK
        varchar storage_key
        varchar content_type
        bigint content_length
        varchar checksum
        varchar status
        timestamptz expires_at
    }

    DETECTIONS {
        bigint id PK
        bigint project_id FK
        bigint api_key_id FK
        bigint asset_id FK
        varchar public_id UK
        varchar status
        varchar model
        varchar idempotency_key
        timestamptz requested_at
        timestamptz completed_at
    }

    DETECTION_RESULTS {
        bigint id PK
        bigint detection_id FK
        varchar verdict
        decimal ai_probability
        decimal confidence
        varchar model_version
        jsonb model_outputs
        timestamptz created_at
    }

    IDEMPOTENCY_KEYS {
        bigint id PK
        bigint project_id FK
        varchar idempotency_key
        varchar request_hash
        varchar resource_type
        varchar resource_id
        int response_status
        jsonb response_body
        timestamptz expires_at
    }

    USAGE_EVENTS {
        bigint id PK
        varchar event_id UK
        bigint project_id FK
        bigint api_key_id FK
        bigint detection_id FK
        varchar event_type
        bigint image_bytes
        varchar model
        boolean billable
        timestamptz created_at
    }

    WEBHOOK_ENDPOINTS {
        bigint id PK
        bigint project_id FK
        varchar public_id UK
        varchar url
        varchar secret_encrypted
        boolean enabled
        jsonb event_types
        timestamptz created_at
    }

    WEBHOOK_EVENTS {
        bigint id PK
        varchar event_id UK
        bigint project_id FK
        bigint detection_id FK
        varchar event_type
        jsonb payload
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
        timestamptz delivered_at
    }

    WEBHOOK_ATTEMPTS {
        bigint id PK
        bigint webhook_delivery_id FK
        int attempt_number
        int response_status
        int latency_ms
        text response_body_excerpt
        text error_message
        timestamptz created_at
    }
```

현재 `target-domain-architecture.md`에는 organization 바로 아래 `api_keys`, `inspection_requests`, `webhook_endpoints`가 있다. 최종 Open API 제품에서는 `Project`를 명시적으로 도입해 test/live 환경과 고객의 여러 서비스 연동을 분리하는 편이 좋다. 구현 과정에서는 기존 organization-level API key를 project-level로 마이그레이션하는 단계를 둔다.

## Messaging Evolution

```mermaid
flowchart TD
    A["Phase 1<br/>PostgreSQL + in-process service"] --> B["Phase 2<br/>DB-backed job table / polling worker"]
    B --> C["Phase 3<br/>SQS detection job queue"]
    C --> D["Phase 4<br/>SNS + SQS fan-out for usage/webhook/audit"]
    D --> E["Phase 5<br/>Kafka or stream + ClickHouse for analytics"]
```

각 단계의 판단 기준은 다음과 같다.

| 단계 | 구조 | 도입 조건 |
| --- | --- | --- |
| Phase 1 | API 서버가 request/result/usage/webhook row를 직접 관리 | 도메인 모델 검증, 낮은 트래픽 |
| Phase 2 | PostgreSQL job table과 worker polling | 비동기 처리 필요, 외부 queue 운영 전 |
| Phase 3 | Detection job queue | worker scale-out, visibility timeout, DLQ 필요 |
| Phase 4 | Event fan-out | usage, webhook, audit consumer를 서로 독립시켜야 함 |
| Phase 5 | Stream + analytics store | replay, 대량 집계, 고객별 분석 dashboard 요구가 커짐 |

AWS 기준 최종 권장 조합은 SQS + SNS다. Kafka는 event replay와 대량 analytics가 명확해질 때 도입한다. RabbitMQ는 cloud independence나 broker-side routing이 AWS managed 운영성보다 중요할 때 검토한다.

## Development Order

최종 상태를 기준으로 하되 개발은 다음 순서로 진화시키는 것이 가장 자연스럽다.

```mermaid
flowchart TD
    A["1. Organization / API Key hardening"] --> B["2. Project model + test/live keys"]
    B --> C["3. Asset upload contract"]
    C --> D["4. Detection job create/get"]
    D --> E["5. Idempotency for POST /detections"]
    E --> F["6. Worker result persistence"]
    F --> G["7. Usage event append-only log"]
    G --> H["8. Webhook endpoint management"]
    H --> I["9. Webhook delivery/retry/replay"]
    I --> J["10. Standard errors + request id + audit logs"]
    J --> K["11. Queue separation and DLQ"]
    K --> L["12. Usage aggregation + billing dashboard"]
    L --> M["13. SDK, sandbox, API docs, operational runbooks"]
```

### 1. Organization / API Key hardening

현재 구현된 organization과 API key 모델을 기준으로 secret 원문 1회 노출, hash 저장, suffix 표시, 폐기, `last_used_at` 업데이트, scope 필드를 정리한다.

### 2. Project model + test/live keys

`Project`를 도입해 test/live 환경을 분리한다. 현재 organization-level API key는 기본 project로 귀속하는 마이그레이션을 둔다.

### 3. Asset upload contract

`POST /v1/assets`로 presigned URL을 발급하고, storage object metadata와 asset 상태를 저장한다. 초기에는 multipart 업로드를 보조 경로로 둘 수 있다.

### 4. Detection job create/get

`POST /v1/detections`, `GET /v1/detections/{id}`를 만든다. 내부적으로는 `InspectionRequest`와 `InspectionResult`를 사용해도 public contract는 `Detection`으로 유지한다.

### 5. Idempotency

`Idempotency-Key`와 request hash를 저장한다. 같은 key와 같은 body는 기존 detection을 반환하고, 같은 key와 다른 body는 `409 IDEMPOTENCY_CONFLICT`를 반환한다.

### 6. Worker result persistence

AI worker가 storage에서 이미지를 읽고 결과를 저장한다. worker 실패는 request 상태와 error payload에 남긴다.

### 7. Usage event append-only log

분석 완료 시 `usage_events`를 남긴다. counter와 dashboard는 event에서 파생한다.

### 8. Webhook endpoint management

고객이 endpoint URL, event types, enabled status를 관리할 수 있게 한다. secret은 암호화 저장하고, hash만으로는 서명 생성이 불가능하므로 webhook secret에는 encryption at rest가 필요하다.

### 9. Webhook delivery/retry/replay

event, delivery, attempt를 분리하고 retry schedule과 수동 replay를 제공한다.

### 10. Standard errors + request id + audit logs

외부 연동 안정성을 위해 에러 형식, request id, audit log를 API 전반에 적용한다.

### 11. Queue separation and DLQ

worker, webhook, usage 처리를 queue로 분리한다. 실패를 DLQ와 runbook으로 운영 가능하게 만든다.

### 12. Usage aggregation + billing dashboard

일/월 집계를 만들고 plan, quota, billing 상태와 연결한다.

### 13. SDK, sandbox, API docs, operational runbooks

Quick Start, authentication, assets, detections, webhook verification, idempotency, error codes, usage 문서를 외부 개발자용으로 제공한다. Test key에서는 고정 fixture 응답과 비과금 동작을 제공한다.

## Final Architecture Decision Summary

- 공개 API는 `Detection`, 내부 도메인은 기존 `Inspection` 용어를 유지할 수 있다.
- 이미지 입력은 presigned URL 기반 `Asset`을 최종 권장 경로로 둔다.
- 분석 요청은 job 모델로 설계하고, 동기 처리처럼 빠른 경우에도 같은 상태 모델을 사용한다.
- 비용이 발생하는 `POST /v1/detections`는 idempotency를 기본 요구사항으로 둔다.
- 사용량은 access log가 아니라 append-only usage event로 기록한다.
- Webhook은 HMAC 서명, delivery 이력, attempt 이력, retry, replay를 가진다.
- PostgreSQL로 시작하되, detection worker queue, event fan-out, analytics store 순서로 확장한다.
- Project는 최종 상태에서 필요하다. test/live key, 여러 제품 연동, 사용량 breakdown을 위해 organization 아래 독립 리소스로 둔다.

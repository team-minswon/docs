# 전체 방향

초기 버전에서 중요한 건 이거야.

```text
1. API Key로 고객을 인증한다.
2. 이미지를 검사 요청할 수 있다.
3. Detection Job을 만든다.
4. 결과를 조회할 수 있다.
5. Webhook endpoint를 등록할 수 있다.
6. 분석 완료 시 Webhook을 보낸다.
7. 실패한 Webhook은 재시도한다.
8. 사용량을 기록한다.
```

Rate Limit, 복잡한 Billing, ClickHouse, Kafka, 대시보드 차단 기능은 뒤로 미뤄도 된다.

---

# Phase 0. 내부 MVP: 동기 검사 API

가장 먼저 만들 버전은 **내부 테스트용 API**다.

## 목표

```text
이미지를 보내면 AI 검사 결과를 바로 받는다.
```

## API

```http
POST /v1/detections
```

요청은 처음에는 단순하게 `multipart/form-data`로 받아도 된다.

```http
POST /v1/detections
Content-Type: multipart/form-data
Authorization: Bearer sk_test_xxx
```

응답:

```json
{
  "id": "det_01J...",
  "status": "succeeded",
  "result": {
    "aiGenerated": true,
    "confidence": 0.94,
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

## 아키텍처

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant API as API Server
    participant Worker as AI Worker
    participant DB as PostgreSQL

    Dev->>API: POST /v1/detections image
    API->>Worker: 이미지 분석 요청
    Worker-->>API: 분석 결과
    API->>DB: detection 저장
    API-->>Dev: 200 OK + result
```

## 이 단계에서 만들 것

```text
API Key 인증
이미지 업로드
AI Worker 호출
Detection 결과 저장
표준 에러 응답
Request ID
```

이 단계에서는 Webhook이 없어도 된다.
목표는 **AI 검사 API의 기본 계약을 확정하는 것**이다.

---

# Phase 1. Job-first API: 결과 조회 가능하게 만들기

그다음은 내부 처리가 동기여도, 외부 API는 **Job 기반**으로 바꾸는 단계다.

## 목표

```text
모든 검사 요청은 detectionId를 가진다.
개발자는 detectionId로 결과를 다시 조회할 수 있다.
```

## API

```http
POST /v1/detections
GET  /v1/detections/{detectionId}
```

동기 완료된 경우:

```http
200 OK
```

```json
{
  "id": "det_01J...",
  "status": "succeeded",
  "result": {
    "aiGenerated": true,
    "confidence": 0.94
  }
}
```

처리가 길어질 수 있는 경우:

```http
202 Accepted
```

```json
{
  "id": "det_01J...",
  "status": "queued",
  "statusUrl": "/v1/detections/det_01J..."
}
```

조회 API:

```http
GET /v1/detections/det_01J...
```

응답:

```json
{
  "id": "det_01J...",
  "status": "processing"
}
```

완료 후:

```json
{
  "id": "det_01J...",
  "status": "succeeded",
  "result": {
    "aiGenerated": true,
    "confidence": 0.94,
    "regions": []
  }
}
```

## 상태 모델

```text
queued
processing
succeeded
failed
```

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> processing
    processing --> succeeded
    processing --> failed
```

## 아키텍처

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant API as API Server
    participant DB as PostgreSQL
    participant Worker as AI Worker

    Dev->>API: POST /v1/detections
    API->>DB: detection 생성 status=processing
    API->>Worker: 이미지 분석 요청
    Worker-->>API: 분석 결과
    API->>DB: detection 결과 저장
    API-->>Dev: 200 OK + result

    Dev->>API: GET /v1/detections/{id}
    API->>DB: detection 조회
    API-->>Dev: detection result
```

## 이 단계에서 중요한 점

이 단계부터는 **동기/비동기 전환이 쉬운 구조**가 된다.

즉, 처음에는 API Server가 Worker를 동기로 호출해도 되지만, 외부 계약은 이미 `detectionId` 기반이므로 나중에 Queue를 붙여도 API가 크게 바뀌지 않는다.

---

# Phase 2. 비동기 검사 API: Queue 도입

이제 AI 분석을 Queue로 분리한다.

## 목표

```text
API Server는 요청을 접수하고 바로 detectionId를 반환한다.
AI Worker는 Queue에서 작업을 가져가 분석한다.
개발자는 GET API로 결과를 조회한다.
```

## API

```http
POST /v1/detections
```

항상 또는 조건부로 `202 Accepted` 반환:

```json
{
  "id": "det_01J...",
  "status": "queued",
  "statusUrl": "/v1/detections/det_01J..."
}
```

결과 조회:

```http
GET /v1/detections/{detectionId}
```

## 아키텍처

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant API as API Server
    participant DB as PostgreSQL
    participant Q as Detection Queue
    participant Worker as AI Worker

    Dev->>API: POST /v1/detections
    API->>DB: detection 생성 status=queued
    API->>Q: detection job enqueue
    API-->>Dev: 202 Accepted + detectionId

    Q->>Worker: job consume
    Worker->>API: POST /internal/detections/{id}/processing
    API->>DB: status=processing

    Worker->>Worker: AI 이미지 분석
    Worker->>API: POST /internal/detections/{id}/complete
    API->>DB: status=succeeded, result 저장

    Dev->>API: GET /v1/detections/{id}
    API-->>Dev: result
```

## 왜 Worker가 DB에 직접 접근하지 않게 하나?

초기에는 이 구조를 추천한다.

```text
AI Worker는 DB를 모른다.
AI Worker는 이미지를 분석하고 결과만 API Server에 전달한다.
DB 상태 변경은 API Server가 담당한다.
```

그러면 도메인 로직이 API Server에 모인다.

```text
Detection 상태 변경
Usage Event 생성
Webhook Event 생성
Idempotency 처리
```

이 구조가 Spring Kotlin + Clean Architecture에 더 잘 맞다.

---

# Phase 3. Webhook 초기 버전

이제 개발자가 결과를 Polling하지 않아도 되도록 Webhook을 붙인다.

## 목표

```text
개발자가 Webhook URL을 등록한다.
분석이 완료되면 우리 서버가 고객 서버로 결과를 POST한다.
실패하면 재시도한다.
```

## API

Webhook endpoint 등록:

```http
POST /v1/webhook-endpoints
```

요청:

```json
{
  "url": "https://example.com/webhooks/realillust",
  "eventTypes": [
    "detection.succeeded",
    "detection.failed"
  ]
}
```

응답:

```json
{
  "id": "we_01J...",
  "url": "https://example.com/webhooks/realillust",
  "eventTypes": [
    "detection.succeeded",
    "detection.failed"
  ],
  "status": "active",
  "secret": "whsec_..."
}
```

주의: `secret`은 생성 시 한 번만 보여준다.

Webhook endpoint 목록:

```http
GET /v1/webhook-endpoints
```

삭제:

```http
DELETE /v1/webhook-endpoints/{endpointId}
```

Webhook delivery 조회:

```http
GET /v1/webhook-deliveries
GET /v1/webhook-deliveries/{deliveryId}
```

수동 재전송:

```http
POST /v1/webhook-deliveries/{deliveryId}/replay
```

---

# Webhook 이벤트

초기에는 두 개면 충분하다.

```text
detection.succeeded
detection.failed
```

성공 이벤트:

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

실패 이벤트:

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

---

# Webhook 발송 흐름

```mermaid
sequenceDiagram
    participant Worker as AI Worker
    participant API as API Server
    participant DB as PostgreSQL
    participant Scheduler as Webhook Scheduler
    participant Customer as Customer Server

    Worker->>API: complete detection
    API->>DB: detection result 저장
    API->>DB: usage_event 저장
    API->>DB: webhook_event 생성

    API->>DB: active webhook_endpoints 조회
    API->>DB: webhook_delivery 생성 status=pending

    Scheduler->>DB: pending delivery 조회
    Scheduler->>Customer: POST webhook
    Customer-->>Scheduler: 200 OK

    Scheduler->>DB: delivery status=delivered
```

초기에는 별도 Kafka나 RabbitMQ 없이, **DB + Scheduler**로 충분하다.

```text
webhook_deliveries 테이블 = durable queue
```

기존 리서치 자료에서도 Webhook은 이벤트를 큐에 넣고 Dispatcher가 별도로 전송하며, 실패 시 재시도와 이력을 관리하는 구조가 권장되어 있었다. 

---

# Phase 4. Webhook 재시도 구현

## 목표

```text
고객 서버가 일시적으로 실패해도 Webhook 이벤트를 잃지 않는다.
```

## 테이블

```mermaid
erDiagram
    WEBHOOK_ENDPOINT ||--o{ WEBHOOK_DELIVERY : receives
    WEBHOOK_DELIVERY ||--o{ WEBHOOK_ATTEMPT : has

    WEBHOOK_ENDPOINT {
        uuid id
        uuid project_id
        string url
        string secret_encrypted
        string status
        json event_types
    }

    WEBHOOK_DELIVERY {
        uuid id
        uuid endpoint_id
        uuid event_id
        string status
        int attempt_count
        datetime next_attempt_at
        datetime delivered_at
        datetime dead_at
        string last_error
    }

    WEBHOOK_ATTEMPT {
        uuid id
        uuid delivery_id
        int attempt_no
        int status_code
        int latency_ms
        string response_body
        string error_message
        datetime created_at
    }
```

## 상태

```text
pending
processing
delivered
failed
dead
```

## 재시도 정책

초기에는 단순하게 가면 된다.

```text
1분 → 5분 → 30분 → 2시간 → 12시간
최대 5회
```

실패하면:

```text
attempt_count 증가
next_attempt_at 계산
status = pending
```

최대 재시도 초과:

```text
status = dead
```

---

# Scheduler 구현 방식

Spring에서는 처음에는 `@Scheduled`로 충분하다.

```kotlin
@Component
class WebhookDeliveryScheduler(
    private val webhookDeliveryService: WebhookDeliveryService,
) {
    @Scheduled(fixedDelay = 10_000)
    fun dispatch() {
        webhookDeliveryService.dispatchPendingDeliveries(limit = 100)
    }
}
```

DB 조회는 이런 식이다.

```sql
SELECT *
FROM webhook_deliveries
WHERE status = 'pending'
  AND next_attempt_at <= now()
ORDER BY next_attempt_at ASC
LIMIT :limit
FOR UPDATE SKIP LOCKED;
```

중요한 점은 **외부 HTTP 호출은 DB 트랜잭션 밖에서 해야 한다**는 것.

흐름은 이렇게 잡는다.

```mermaid
flowchart TD
    A[Scheduler 실행] --> B[전송 대상 claim]
    B --> C[pending -> processing]
    C --> D[트랜잭션 종료]
    D --> E[고객 서버로 POST]
    E --> F{2xx 응답?}

    F -->|예| G[status=delivered]
    F -->|아니오| H{재시도 가능?}

    H -->|예| I[next_attempt_at 계산 status=pending]
    H -->|아니오| J[status=dead]
```

---

# Phase 5. Webhook 보안

초기 버전이라도 Webhook 서명은 넣는 게 좋다.

## 발송 헤더

```http
X-Realillust-Event-Id: evt_01J...
X-Realillust-Timestamp: 1782530000
X-Realillust-Signature: v1=...
```

## 서명 대상

```text
timestamp + "." + rawBody
```

## 서명 방식

```text
HMAC-SHA256(secret, timestamp + "." + rawBody)
```

고객은 같은 secret으로 서명을 계산해서 검증한다.

이건 결제 API가 아니어도 필요하다. 고객 서버는 “이 이벤트가 진짜 Realillust에서 온 것인지” 확인해야 하기 때문이다. 기존 자료에서도 Webhook에는 HMAC-SHA256 서명, timestamp 기반 replay 방어, raw payload 기반 검증이 필요하다고 정리되어 있었다. 

---

# Phase 6. Idempotency

Webhook 다음 또는 동시에 넣을 수 있다.

## 목표

```text
고객이 같은 detection 생성 요청을 재시도해도 중복 분석하지 않는다.
```

대상 API:

```http
POST /v1/detections
```

헤더:

```http
Idempotency-Key: 8f4f5c3a-...
```

처리 규칙:

| 상황             | 처리              |
| -------------- | --------------- |
| 처음 들어온 key     | 새 detection 생성  |
| 같은 key + 같은 요청 | 기존 detection 반환 |
| 같은 key + 다른 요청 | 409 Conflict    |

## 테이블

```text
idempotency_keys
- id
- project_id
- idempotency_key
- request_hash
- resource_type
- resource_id
- response_status
- response_body
- expires_at
```

Unique constraint:

```text
unique(project_id, idempotency_key)
```

흐름:

```mermaid
flowchart TD
    A[POST /v1/detections] --> B{Idempotency-Key 있음?}
    B -->|없음| C[일반 처리]
    B -->|있음| D{기존 key 있음?}

    D -->|없음| E[request_hash 저장]
    E --> F[detection 생성]
    F --> G[response 저장]
    G --> H[응답 반환]

    D -->|있음| I{request_hash 동일?}
    I -->|동일| J[기존 response/detection 반환]
    I -->|다름| K[409 Conflict]
```

AI Detection API에서도 멱등성이 필요한 이유는 기존 리서치 자료에서 말한 것처럼 **GPU 연산 중복 실행과 사용량 중복 집계**를 막기 위함이다. 

---

# Phase 7. Usage Event

초기부터 최소한의 사용량 이벤트는 남기는 게 좋다.

## 언제 기록하나?

```text
detection.succeeded
detection.failed
```

보통은 **분석 완료 시점**에 기록한다.

## 테이블

```text
usage_events
- id
- organization_id
- project_id
- api_key_id
- detection_id
- event_type
- image_bytes
- model
- billable
- created_at
```

예시:

```json
{
  "eventType": "detection.completed",
  "projectId": "proj_01J...",
  "apiKeyId": "key_01J...",
  "detectionId": "det_01J...",
  "imageBytes": 1823912,
  "model": "realillust-detector-v1",
  "billable": true
}
```

초기에는 PostgreSQL append-only로 충분하다.

나중에 트래픽이 커지면:

```text
PostgreSQL usage_events
→ Kafka
→ ClickHouse
→ Billing/Usage Dashboard
```

---

# 초기 버전 최종 아키텍처

초기 Open API + Webhook 버전은 이렇게 가면 된다.

```mermaid
flowchart LR
    Dev[Developer Server] --> API[Spring Kotlin API Server]

    API --> Auth[API Key Auth]
    API --> DB[(PostgreSQL)]
    API --> JobQ[Detection Job Queue]

    JobQ --> Worker[AI Worker]
    Worker --> Storage[(Object Storage)]
    Worker --> Internal[API Internal Complete Endpoint]

    Internal --> DB
    Internal --> Usage[Usage Event]
    Internal --> Event[Webhook Event]

    Event --> Delivery[Webhook Delivery]
    Delivery --> Scheduler[Webhook Scheduler]
    Scheduler --> Customer[Developer Webhook URL]
```

초기에는 이렇게 단순화 가능하다.

```text
API Server만 DB 접근
AI Worker는 DB 접근 안 함
Webhook Scheduler는 API Server 내부 컴포넌트
Webhook Delivery는 DB 테이블로 관리
Queue는 처음에 Redis/RabbitMQ/SQS 중 하나
Usage는 PostgreSQL에 append-only
```

---

# 추천 개발 순서

실제로 구현한다면 이 순서가 좋아.

## 1단계: API Key

```text
organizations
projects
api_keys
```

기능:

```text
API Key 생성
API Key 해시 저장
API Key 인증 필터
API Key revoke
sk_test / sk_live prefix
```

---

## 2단계: Detection API

```text
detections
assets
```

기능:

```text
POST /v1/detections
GET /v1/detections/{id}
이미지 업로드
AI Worker 호출
Detection status 저장
표준 결과 포맷
```

처음에는 동기 처리 가능.

---

## 3단계: 비동기 Job

기능:

```text
Detection Queue
AI Worker consume
Internal complete/fail API
202 Accepted 응답
GET으로 결과 조회
```

---

## 4단계: Webhook Endpoint 관리

```text
webhook_endpoints
```

API:

```http
POST /v1/webhook-endpoints
GET /v1/webhook-endpoints
DELETE /v1/webhook-endpoints/{id}
```

---

## 5단계: Webhook Event/Delivery

```text
webhook_events
webhook_deliveries
webhook_attempts
```

기능:

```text
detection.succeeded 이벤트 생성
detection.failed 이벤트 생성
endpoint별 delivery 생성
Scheduler로 발송
2xx 성공 처리
실패 시 next_attempt_at 계산
```

---

## 6단계: Webhook 서명

기능:

```text
endpoint별 secret 발급
HMAC-SHA256 서명
timestamp 헤더
고객 검증 문서 작성
```

---

## 7단계: Idempotency

기능:

```text
POST /v1/detections Idempotency-Key 지원
request_hash 저장
중복 요청 시 기존 detection 반환
다른 body면 409
```

---

## 8단계: Usage Event

기능:

```text
detection 완료 시 usage_event 저장
project별 사용량 조회
apiKey별 사용량 조회
일별 집계
```

---

# 초기 API 목록

최소 Open API는 이 정도면 된다.

```http
POST /v1/detections
GET  /v1/detections/{detectionId}

POST /v1/webhook-endpoints
GET  /v1/webhook-endpoints
DELETE /v1/webhook-endpoints/{endpointId}

GET  /v1/webhook-deliveries
GET  /v1/webhook-deliveries/{deliveryId}
POST /v1/webhook-deliveries/{deliveryId}/replay

GET  /v1/usage
```

대시보드용 API까지 포함하면:

```http
POST /v1/api-keys
GET  /v1/api-keys
DELETE /v1/api-keys/{apiKeyId}
```

---

# 초기에는 빼도 되는 것

```text
고급 Rate Limit
Kafka
ClickHouse
OAuth2 Client Credentials
SDK 자동 생성
Presigned URL 전용 업로드
Webhook Circuit Breaker
고급 Billing
대시보드 moderation 차단/허용
이미지 장기 보관
```

---

# 최종 추천

너희 초기 버전은 이렇게 잡는 게 가장 현실적이야.

```text
Phase 1:
API Key + 동기 Detection API + GET 조회

Phase 2:
Detection Job Queue + 202 Accepted

Phase 3:
Webhook Endpoint 등록 + detection.succeeded/failed 발송

Phase 4:
Webhook Retry + Delivery Log + HMAC Signature

Phase 5:
Idempotency-Key + Usage Event
```


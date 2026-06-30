**고객사 서버가 개발자 API를 호출하는 순간부터 → AI 분석 → 웹훅 전달 → 고객사 서버가 2xx 응답 → 고객사 내부 처리 완료**까지의 전체 흐름

---

# 1. 전체 흐름 요약

```mermaid
flowchart TD
    A["고객사 서버<br/>Partner App Server"] -->|"1. POST /v1/analyses<br/>API Key + Idempotency-Key"| B["RealIllust API Server"]

    B --> C["API Key 인증"]
    C --> D["Idempotency-Key 검사"]
    D --> E["Rate Limit 검사"]
    E --> F["Quota Reservation"]

    F --> G["analysis 생성<br/>status=RECEIVED"]
    G --> H["usage_reservation 생성<br/>status=RESERVED"]
    H --> I["analysis_job 생성<br/>status=PENDING"]
    I --> J["202 Accepted 반환<br/>analysisId"]

    I --> K["AnalysisJobScheduler"]
    K -->|"PENDING job claim"| L["AI Worker"]
    L -->|"AI 분석 수행"| M["Worker Result Callback"]

    M --> N["analysis 결과 저장<br/>status=SUCCEEDED"]
    N --> O["usage commit<br/>RESERVED → COMMITTED"]
    O --> P["webhook_event 생성"]
    P --> Q["webhook_delivery 생성<br/>status=PENDING"]

    Q --> R["WebhookDeliveryScheduler"]
    R -->|"HMAC 서명 후 POST"| S["고객사 Webhook Endpoint"]

    S --> T["HMAC 검증"]
    T --> U["eventId 멱등 처리"]
    U --> V["고객사 내부 Queue/DB 저장"]
    V --> W["2xx 빠른 응답"]

    W --> X["RealIllust delivery SUCCEEDED"]
    V --> Y["고객사 내부 Worker 처리"]
    Y --> Z["고객사 비즈니스 처리 완료"]
```

---

# 2. 1단계: 고객사 서버가 분석 요청 생성

고객사 서버는 RealIllust API로 분석 요청을 보낸다.

```http
POST /v1/analyses
Authorization: Bearer sk_live_xxx
Idempotency-Key: 018f7c2e-...
Content-Type: application/json
```

예시 body:

```json
{
  "imageUrl": "https://cdn.customer.com/images/sample.png",
  "metadata": {
    "source": "user_upload",
    "userId": "user_123"
  }
}
```

이때 고객사 서버 입장에서는 **분석 결과를 바로 받는 게 아니라 `analysisId`만 받는다.**

```http
202 Accepted
```

```json
{
  "analysisId": "ana_01J...",
  "status": "RECEIVED"
}
```

문서에서도 고객사 서버가 `POST /v1/detections`를 보내면 API key, idempotency, rate limit 검사 후 DB transaction 안에서 detection, usage reservation, job, idempotency response를 만들고 `202 Accepted + detection_id`를 반환하는 흐름으로 정리되어 있어. 

---

# 3. API Server 내부 Admission Flow

```mermaid
sequenceDiagram
    participant Customer as 고객사 서버
    participant API as RealIllust API Server
    participant DB as PostgreSQL

    Customer->>API: POST /v1/analyses
    API->>API: 1. API Key 인증
    API->>API: 2. Idempotency-Key 검사
    API->>API: 3. Rate Limit 검사
    API->>DB: 4. Quota Reservation

    API->>DB: Transaction 시작
    API->>DB: analyses 생성 status=RECEIVED
    API->>DB: usage_reservations 생성 status=RESERVED
    API->>DB: usage_counters.reserved_count += 1
    API->>DB: analysis_jobs 생성 status=PENDING
    API->>DB: idempotency_keys 완료 응답 연결
    API->>DB: Commit

    API-->>Customer: 202 Accepted + analysisId
```

여기서 핵심은 **API 요청을 받는 시점에는 분석을 끝내지 않는다**는 점이야.

API Server가 하는 일은:

```text
1. 요청을 검증한다.
2. 중복 요청인지 확인한다.
3. 호출 제한을 확인한다.
4. 사용량을 예약한다.
5. 분석 작업을 DB에 만든다.
6. 고객사 서버에는 analysisId를 반환한다.
```

---

# 4. Admission Flow의 분기

```mermaid
flowchart TD
    A["POST /v1/analyses"] --> B{"API Key 유효?"}

    B -- "No" --> E401["401 API_KEY_AUTHENTICATION_FAILED"]
    B -- "Yes" --> C{"Idempotency-Key 있음?"}

    C -- "같은 key + 같은 body" --> R1["기존 analysis 반환<br/>quota/rate 추가 차감 없음"]
    C -- "같은 key + 다른 body" --> E409["409 IDEMPOTENCY_CONFLICT"]
    C -- "새 key 또는 key 없음" --> D{"Rate Limit 허용?"}

    D -- "No" --> E429["429 RATE_LIMIT_EXCEEDED"]
    D -- "Yes" --> E{"Quota 남음?"}

    E -- "No" --> E402["402 or 429<br/>QUOTA_EXCEEDED"]
    E -- "Yes" --> F["Quota RESERVED"]
    F --> G["analysis 생성"]
    G --> H["analysis_job 생성"]
    H --> I["202 Accepted"]
```

중요한 점은 **멱등성 재응답은 rate limit/quota를 다시 차감하지 않아야 한다**는 거야. 업로드 문서에도 멱등성 검사는 기존 응답을 반환하고 추가적인 rate limit 및 quota 차감을 방지하기 위한 단계로 정리되어 있어. 

---

# 5. 2단계: Analysis Job Scheduler가 Worker로 작업 전달

API Server는 `analysis_jobs`를 만들고 바로 끝난다.
그 후 Scheduler가 DB에서 `PENDING` job을 읽어서 AI Worker에 전달한다.

```mermaid
sequenceDiagram
    participant Scheduler as AnalysisJobScheduler
    participant DB as PostgreSQL
    participant Worker as AI Worker
    participant API as RealIllust API Server

    Scheduler->>DB: PENDING analysis_jobs 조회
    Scheduler->>DB: PROCESSING으로 claim
    Scheduler->>Worker: 작업 시작 요청

    Worker-->>Scheduler: 202 Accepted
    Scheduler->>DB: job DISPATCHED/PROCESSING 처리

    Worker->>Worker: 이미지 다운로드
    Worker->>Worker: AI 생성 여부 분석
    Worker->>Worker: 국소 영역 탐지

    Worker->>API: POST /internal/v1/analyses/{id}/result
    API->>DB: analysis 결과 저장
```

문서에서도 DetectionJobScheduler는 `detection_jobs`를 polling하고 Worker에 작업을 전달하지만, **AI 탐지 결과가 나올 때까지 기다리면 안 된다**고 정리되어 있어. Worker가 작업을 접수하면 Scheduler는 상태만 바꾸고, 실제 결과는 Worker callback으로 들어오는 구조야. 

---

# 6. 3단계: Worker Callback 수신 후 결과 확정

AI Worker가 분석을 끝내면 내부 API로 callback을 보낸다.

```http
POST /internal/v1/analyses/ana_01J.../result
Authorization: Bearer internal_xxx
Content-Type: application/json
```

성공 예시:

```json
{
  "status": "SUCCEEDED",
  "result": {
    "aiGenerated": true,
    "confidence": 0.94,
    "detections": [
      {
        "type": "ai_generated",
        "detected": true,
        "confidence": 0.94
      }
    ],
    "regions": [
      {
        "x": 120,
        "y": 80,
        "width": 240,
        "height": 180,
        "confidence": 0.91
      }
    ]
  }
}
```

이 callback을 받으면 API Server는 DB transaction 안에서 처리한다.

```mermaid
sequenceDiagram
    participant Worker as AI Worker
    participant API as RealIllust API Server
    participant DB as PostgreSQL

    Worker->>API: POST /internal/v1/analyses/{id}/result

    API->>DB: Transaction 시작
    API->>DB: analyses.status = SUCCEEDED
    API->>DB: analyses.result_payload 저장
    API->>DB: usage_reservations RESERVED → COMMITTED
    API->>DB: usage_counters.reserved_count -= 1
    API->>DB: usage_counters.committed_count += 1
    API->>DB: usage_events 생성
    API->>DB: webhook_events 생성
    API->>DB: webhook_endpoints 조회
    API->>DB: webhook_deliveries 생성
    API->>DB: Commit

    API-->>Worker: 200 OK
```

이 단계에서 중요한 점:

```text
분석 성공
→ usage commit
→ webhook event 생성
→ endpoint별 webhook delivery 생성
```

실패라면:

```text
분석 실패
→ analysis.status = FAILED
→ usage reservation RELEASED 또는 COMMITTED 정책 결정
→ detection.failed / analysis.failed webhook event 생성
```

문서상 usage reservation은 요청 시 `RESERVED`로 잡고, 성공하면 `reserved_count -= 1`, `committed_count += 1`, 실패하면 `reserved_count -= 1`로 정리하는 구조야. Worker callback이 오지 않으면 cleanup scheduler가 오래된 reservation을 정리한다. 

---

# 7. 4단계: Webhook Event와 Delivery 생성

Worker 결과가 저장되면 바로 고객사 서버로 HTTP 요청을 보내는 게 아니라, 먼저 DB에 이벤트와 발송 작업을 만든다.

```text
webhook_events
- eventId
- organizationId
- type = analysis.succeeded
- payload

webhook_deliveries
- deliveryId
- webhookEventId
- webhookEndpointId
- status = PENDING
- attemptCount = 0
- nextAttemptAt = now()
```

Fan-out 구조:

```mermaid
flowchart TD
    A["analysis.succeeded 발생"] --> B["webhook_events 생성"]
    B --> C["organization의 enabled webhook_endpoints 조회"]

    C --> D{"endpoint가 0개?"}
    D -- "Yes" --> E["웹훅 발송 없음<br/>GET /v1/analyses/{id}로 조회 가능"]
    D -- "No" --> F["endpoint별 webhook_deliveries 생성"]

    F --> G["endpoint A delivery"]
    F --> H["endpoint B delivery"]
    F --> I["endpoint C delivery"]
```

Webhook은 **결과 전달 알림**이고, 최종 source of truth는 여전히 `GET /v1/analyses/{analysisId}`다.

---

# 8. 5단계: WebhookDeliveryScheduler가 due delivery claim

WebhookDeliveryScheduler는 `webhook_deliveries`에서 보낼 시점이 된 row를 가져온다.

```sql
SELECT *
FROM webhook_deliveries
WHERE status IN ('PENDING', 'RETRYABLE')
  AND next_attempt_at <= now()
ORDER BY next_attempt_at
LIMIT 100
FOR UPDATE SKIP LOCKED;
```

그리고 claim한다.

```text
status = PROCESSING
locked_until = now() + 30s
attempt_count += 1
```

Mermaid:

```mermaid
sequenceDiagram
    participant Scheduler as WebhookDeliveryScheduler
    participant DB as PostgreSQL

    Scheduler->>DB: due webhook_deliveries 조회
    DB-->>Scheduler: PENDING/RETRYABLE deliveries

    Scheduler->>DB: FOR UPDATE SKIP LOCKED
    Scheduler->>DB: status=PROCESSING
    Scheduler->>DB: attempt_count += 1
    Scheduler->>DB: locked_until 설정
    Scheduler->>DB: Commit
```

문서에서도 WebhookDeliveryScheduler는 due `webhook_deliveries`를 조회하고, `PROCESSING`으로 claim한 뒤 고객사 endpoint로 `POST webhook + HMAC signature`를 보내는 흐름으로 정리되어 있어. 

---

# 9. 6단계: HMAC 서명 후 고객사 Webhook Endpoint로 전송

RealIllust는 고객사 webhook secret으로 서명한 뒤 요청을 보낸다.

```http
POST https://customer.com/webhooks/realillust
Content-Type: application/json

X-Realillust-Event-Id: evt_01J...
X-Realillust-Delivery-Id: whd_01J...
X-Realillust-Timestamp: 1782530000
X-Realillust-Signature: v1=...
```

Payload:

```json
{
  "id": "evt_01J...",
  "type": "analysis.succeeded",
  "createdAt": "2026-06-30T12:00:00Z",
  "data": {
    "analysisId": "ana_01J...",
    "status": "SUCCEEDED",
    "result": {
      "aiGenerated": true,
      "confidence": 0.94
    }
  }
}
```

서명 대상:

```text
timestamp + "." + rawBody
```

서명 방식:

```text
HMAC-SHA256(webhookSecret, timestamp + "." + rawBody)
```

---

# 10. 7단계: 고객사 서버가 Webhook 수신

고객사 Webhook Endpoint는 오래 처리하면 안 된다.
받자마자 검증하고 내부 DB/Queue에 저장한 뒤 빠르게 `2xx`를 반환해야 한다.

```mermaid
sequenceDiagram
    participant RealIllust as RealIllust Webhook Dispatcher
    participant CustomerAPI as 고객사 Webhook Endpoint
    participant CustomerDB as 고객사 DB
    participant CustomerQueue as 고객사 내부 Queue
    participant Worker as 고객사 Worker

    RealIllust->>CustomerAPI: POST /webhooks/realillust + HMAC
    CustomerAPI->>CustomerAPI: timestamp 확인
    CustomerAPI->>CustomerAPI: rawBody 기반 HMAC 검증
    CustomerAPI->>CustomerDB: eventId 중복 여부 확인

    alt 이미 처리한 eventId
        CustomerAPI-->>RealIllust: 200 OK
    else 신규 event
        CustomerAPI->>CustomerDB: event 저장
        CustomerAPI->>CustomerQueue: 내부 처리 작업 enqueue
        CustomerAPI-->>RealIllust: 200 OK
    end

    CustomerQueue->>Worker: event consume
    Worker->>CustomerDB: analysisId 기준 업무 처리
```

고객사 서버의 핵심 원칙:

```text
1. HMAC 검증
2. eventId 기준 멱등 처리
3. 내부 DB/Queue에 저장
4. 5초 이내 2xx 반환
5. 무거운 처리는 내부 worker가 수행
```

---

# 11. 고객사 Webhook 처리 내부 순서

고객사 서버 기준으로 더 구체적으로 쓰면 이렇다.

```text
1. POST /webhooks/realillust 요청 수신
2. X-Realillust-Timestamp 읽기
3. 현재 시각과 timestamp 차이 확인
   - 예: ±5분 초과면 거부
4. rawBody 확보
5. 고객사에 저장된 webhook secret 조회
6. HMAC-SHA256(secret, timestamp + "." + rawBody) 계산
7. X-Realillust-Signature와 constant-time comparison
8. signature 불일치면 401 또는 400 반환
9. JSON payload 파싱
10. eventId 확인
11. 이미 처리한 eventId면 바로 200 OK
12. 처음 보는 eventId면 customer_webhook_events 테이블에 저장
13. 내부 queue에 processing job enqueue
14. RealIllust에 200 또는 202 반환
15. 고객사 내부 worker가 analysisId 기준으로 후속 처리
16. 필요하면 GET /v1/analyses/{analysisId}로 최종 결과 재조회
17. 고객사 서비스 DB에 결과 반영
```

---

# 12. 8단계: RealIllust가 고객사 2xx 응답을 받고 delivery 성공 처리

고객사가 `2xx`를 반환하면 RealIllust는 해당 delivery를 성공 처리한다.

```mermaid
sequenceDiagram
    participant Dispatcher as WebhookDeliveryScheduler
    participant Customer as 고객사 Webhook Endpoint
    participant DB as PostgreSQL

    Dispatcher->>Customer: POST webhook

    alt 고객사 2xx 응답
        Customer-->>Dispatcher: 200 OK
        Dispatcher->>DB: webhook_attempts 성공 기록
        Dispatcher->>DB: webhook_deliveries.status = SUCCEEDED
        Dispatcher->>DB: completed_at = now()
    else timeout or 5xx
        Customer--xDispatcher: timeout / 5xx
        Dispatcher->>DB: webhook_attempts 실패 기록
        Dispatcher->>DB: next_attempt_at 계산
        Dispatcher->>DB: status = RETRYABLE
    end
```

문서에서도 webhook attempt 성공/실패 로그를 저장하고, 실패나 timeout이면 `RETRYABLE + next_attempt_at`을 갱신하는 구조로 잡혀 있어. 

---

# 13. 실패 시 재시도 흐름

너가 정한 정책 기준:

```text
timeout 또는 5xx
→ 자동 재시도
→ 최대 17회
→ exponential backoff
→ 1s, 2s, 4s, 8s ...
→ at-least-once delivery
```

```mermaid
flowchart TD
    A["Webhook POST"] --> B{"응답 결과"}

    B -- "2xx" --> C["delivery SUCCEEDED"]
    B -- "timeout" --> D["webhook_attempts 실패 저장"]
    B -- "5xx" --> D
    B -- "429" --> D

    B -- "400/401/403/404" --> E["정책에 따라 FAILED 또는 DEAD<br/>재시도 비권장"]

    D --> F{"attempt_count < 17?"}
    F -- "Yes" --> G["next_attempt_at = now + backoff"]
    G --> H["status = RETRYABLE"]
    H --> I["Scheduler가 나중에 재전송"]

    F -- "No" --> J["status = DEAD"]
    J --> K["대시보드에서 수동 replay 가능"]
```

재시도 간격은 예를 들어:

```text
1s
2s
4s
8s
16s
32s
64s
128s
...
```

단, 운영에서는 여기에 jitter를 넣는 게 좋다.

```text
delay = baseDelay + random jitter
```

---

# 14. At-least-once 때문에 고객사도 멱등 처리해야 함

Webhook은 **정확히 한 번 exactly-once** 전달이 아니다.

이 상황이 가능하다.

```mermaid
sequenceDiagram
    participant RealIllust as RealIllust
    participant Customer as 고객사 서버
    participant DB as 고객사 DB

    RealIllust->>Customer: POST event evt_123
    Customer->>DB: event 저장 및 처리
    Customer--xRealIllust: 200 응답 중 네트워크 끊김

    Note over RealIllust: 응답을 못 받았으므로 실패로 판단

    RealIllust->>Customer: POST event evt_123 재전송
    Customer->>DB: eventId evt_123 이미 있음
    Customer-->>RealIllust: 200 OK
```

따라서 고객사는 반드시:

```text
eventId unique 저장
이미 처리한 eventId면 재처리하지 않음
```

을 해야 한다.

고객사 DB 예시:

```text
realillust_webhook_events
- event_id unique
- event_type
- analysis_id
- status
- received_at
- processed_at
- raw_payload
```

---

# 15. 고객사 내부 처리까지 포함한 최종 흐름

```mermaid
sequenceDiagram
    participant CustomerApp as 고객사 애플리케이션 서버
    participant RealAPI as RealIllust API Server
    participant RealDB as RealIllust PostgreSQL
    participant JobScheduler as AnalysisJobScheduler
    participant AIWorker as AI Worker
    participant WebhookScheduler as WebhookDeliveryScheduler
    participant CustomerWebhook as 고객사 Webhook Endpoint
    participant CustomerQueue as 고객사 내부 Queue
    participant CustomerWorker as 고객사 Worker
    participant CustomerDB as 고객사 DB

    CustomerApp->>RealAPI: 1. POST /v1/analyses
    RealAPI->>RealAPI: 2. API Key 인증
    RealAPI->>RealAPI: 3. Idempotency-Key 검사
    RealAPI->>RealAPI: 4. Rate Limit 검사

    RealAPI->>RealDB: 5. quota reserve
    RealAPI->>RealDB: 6. analysis 생성
    RealAPI->>RealDB: 7. usage_reservation 생성
    RealAPI->>RealDB: 8. analysis_job 생성
    RealAPI-->>CustomerApp: 9. 202 Accepted + analysisId

    JobScheduler->>RealDB: 10. PENDING analysis_job claim
    JobScheduler->>AIWorker: 11. 작업 시작 요청
    AIWorker-->>JobScheduler: 12. 202 Accepted

    AIWorker->>AIWorker: 13. 이미지 분석 수행
    AIWorker->>RealAPI: 14. result callback
    RealAPI->>RealDB: 15. analysis result 저장
    RealAPI->>RealDB: 16. usage RESERVED → COMMITTED
    RealAPI->>RealDB: 17. webhook_event 생성
    RealAPI->>RealDB: 18. webhook_delivery 생성

    WebhookScheduler->>RealDB: 19. due webhook_delivery claim
    WebhookScheduler->>WebhookScheduler: 20. HMAC signature 생성
    WebhookScheduler->>CustomerWebhook: 21. POST webhook

    CustomerWebhook->>CustomerWebhook: 22. timestamp 검증
    CustomerWebhook->>CustomerWebhook: 23. HMAC 검증
    CustomerWebhook->>CustomerDB: 24. eventId 중복 확인
    CustomerWebhook->>CustomerDB: 25. webhook event 저장
    CustomerWebhook->>CustomerQueue: 26. 내부 처리 작업 enqueue
    CustomerWebhook-->>WebhookScheduler: 27. 200 OK

    WebhookScheduler->>RealDB: 28. webhook_attempts 성공 저장
    WebhookScheduler->>RealDB: 29. delivery SUCCEEDED 처리

    CustomerQueue->>CustomerWorker: 30. event consume
    CustomerWorker->>RealAPI: 31. 필요 시 GET /v1/analyses/{analysisId}
    RealAPI-->>CustomerWorker: 32. analysis result
    CustomerWorker->>CustomerDB: 33. 고객사 비즈니스 DB 반영
    CustomerWorker->>CustomerDB: 34. event processed 처리
```

---

# 16. 상태 전이 모음

## Analysis 상태

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: API 요청 접수
    RECEIVED --> QUEUED: analysis_job 생성
    QUEUED --> PROCESSING: scheduler가 worker에 dispatch
    PROCESSING --> SUCCEEDED: worker 성공 callback
    PROCESSING --> FAILED: worker 실패 callback
    RECEIVED --> EXPIRED: 오래 처리 안 됨
    QUEUED --> EXPIRED: job timeout
    PROCESSING --> EXPIRED: callback timeout

    SUCCEEDED --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
```

## Usage Reservation 상태

```mermaid
stateDiagram-v2
    [*] --> RESERVED: API 요청 시 quota 예약
    RESERVED --> COMMITTED: 분석 성공 / 과금 대상
    RESERVED --> RELEASED: 분석 실패 / 과금 제외
    RESERVED --> EXPIRED: worker callback timeout
    COMMITTED --> [*]
    RELEASED --> [*]
    EXPIRED --> [*]
```

## Webhook Delivery 상태

```mermaid
stateDiagram-v2
    [*] --> PENDING: delivery 생성
    PENDING --> PROCESSING: scheduler claim
    PROCESSING --> SUCCEEDED: 고객사 2xx 응답
    PROCESSING --> RETRYABLE: timeout 또는 5xx
    RETRYABLE --> PROCESSING: next_attempt_at 도래
    PROCESSING --> DEAD: max attempts 초과
    DEAD --> PENDING: manual replay
    SUCCEEDED --> [*]
```

---

# 17. 핵심 문제 상황별 처리

```mermaid
flowchart TD
    A["문제 상황"] --> B["API 응답 timeout"]
    A --> C["Worker callback 없음"]
    A --> D["Webhook endpoint timeout"]
    A --> E["Webhook 중복 수신"]
    A --> F["고객사 내부 처리 실패"]

    B --> B1["고객사 같은 Idempotency-Key로 재시도"]
    B1 --> B2["기존 analysis 반환<br/>quota 중복 예약 방지"]

    C --> C1["UsageCleanupScheduler"]
    C1 --> C2["RESERVED → EXPIRED<br/>reserved_count 감소"]

    D --> D1["webhook_attempts 실패 저장"]
    D1 --> D2["exponential backoff 재시도"]

    E --> E1["고객사 eventId unique 확인"]
    E1 --> E2["이미 처리한 event면 200 OK 후 무시"]

    F --> F1["고객사 내부 Queue 재시도"]
    F1 --> F2["RealIllust는 이미 delivery 성공 처리"]
    F2 --> F3["필요 시 GET /v1/analyses/{id}로 복구"]
```

---

# 18. 최종 정리

전체 과정은 이렇게 이해하면 돼.

```text
고객사 서버
→ POST /v1/analyses
→ RealIllust가 요청 검증
→ quota 예약
→ analysis/job 생성
→ 202 Accepted 반환

그 뒤 비동기 처리:
→ Scheduler가 job을 AI Worker로 전달
→ Worker가 분석 완료 callback
→ RealIllust가 결과 저장
→ usage 확정
→ webhook event/delivery 생성

웹훅 전달:
→ Scheduler가 delivery claim
→ HMAC 서명 후 고객사 endpoint로 POST
→ 고객사는 HMAC 검증
→ eventId 멱등 저장
→ 내부 Queue에 넣고 빠르게 2xx 반환
→ RealIllust는 delivery 성공 처리
→ 고객사 내부 worker가 최종 비즈니스 처리
```

한 문장으로 줄이면:

> **RealIllust는 분석 요청을 동기적으로 끝내지 않고, `analysisId`를 먼저 반환한 뒤 DB 기반 job/delivery 상태를 따라 비동기 처리하며, 고객사 서버는 webhook을 검증·저장·ACK한 뒤 내부적으로 멱등 처리하는 구조가 가장 안전하다.**

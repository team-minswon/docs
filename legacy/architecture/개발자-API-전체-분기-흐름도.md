# 개발자 API 전체 분기 흐름도

현재 `realillust-server` 기준의 개발자 API 실행 흐름이다. 핵심 admission 순서는 다음과 같다.

```text
API Key 인증 Filter
-> Rate Limit Filter
-> Idempotency Filter
-> Controller
-> 사용량 quota reserve
-> analysis / analysis_job 생성
-> 202 Accepted
```

`Idempotency-Key`는 선택 헤더다. 헤더가 없으면 멱등성 필터는 요청을 그대로 통과시키고, 헤더가 있으면 Stripe 방식에 가깝게 요청 fingerprint와 첫 응답을 저장한다.

---

## 1. 전체 End-to-End Flow

```mermaid
flowchart TD
    %% =========================
    %% Public Developer API Admission
    %% =========================
    Start["고객사 서버<br/>POST /v1/analyses"] --> ApiChain["SecurityFilterChain<br/>/v1/analyses/**"]

    ApiChain --> ApiKeyFilter["ApiKeyAuthenticationFilter<br/>Authorization: Bearer API_KEY"]
    ApiKeyFilter --> ApiKeyValid{"API Key 인증 성공?"}

    ApiKeyValid -- "No<br/>missing / malformed / invalid / revoked" --> ApiKeyFail["401 API_KEY_AUTHENTICATION_FAILED<br/>SecurityContext 없음<br/>rate limit / idempotency / quota 미실행"]
    ApiKeyValid -- "Yes" --> Principal["ApiKeyPrincipal 설정<br/>organizationId, apiKeyId, keyId"]

    Principal --> RateLimitFilter["RateLimitingFilter<br/>Caffeine in-memory counter"]
    RateLimitFilter --> RateLimitAllowed{"Rate Limit 허용?<br/>초당 10회<br/>10분 600회"}

    RateLimitAllowed -- "No" --> RateLimitFail["429 RATE_LIMIT_EXCEEDED<br/>idempotency row 없음<br/>analysis/job 없음<br/>quota reserve 없음"]
    RateLimitAllowed -- "Yes" --> IdempotencyFilter["IdempotencyFilter<br/>POST /v1/analyses -> operationId: analysis.create"]

    IdempotencyFilter --> HasIdempotencyKey{"Idempotency-Key 있음?"}
    HasIdempotencyKey -- "No" --> Controller["AnalysisV1Controller<br/>request JsonNode 수신"]
    HasIdempotencyKey -- "Yes" --> KeyValid{"key 길이 <= 255?"}

    KeyValid -- "No" --> InvalidKey["400 IDEMPOTENCY_INVALID_KEY<br/>endpoint 실행 전 차단"]
    KeyValid -- "Yes" --> Fingerprint["요청 body 캐싱<br/>method + operationId + body fingerprint 생성"]

    Fingerprint --> Claim{"idempotency claim 결과"}
    Claim -- "COMPLETED<br/>same fingerprint" --> Replay["저장된 status/body replay<br/>analysis 중복 생성 없음<br/>quota 재차감 없음"]
    Claim -- "same key<br/>different fingerprint" --> Conflict["409 IDEMPOTENCY_CONFLICT<br/>endpoint 실행 안 함"]
    Claim -- "PROCESSING<br/>locked_until 유효" --> InProgress["409 IDEMPOTENCY_IN_PROGRESS<br/>동시 실행 중"]
    Claim -- "new key<br/>or expired processing lock" --> Claimed["PROCESSING row 선점<br/>별도 REQUIRES_NEW transaction"]

    Claimed --> Controller

    %% =========================
    %% Admission Application Transaction
    %% =========================
    Controller --> PayloadValid{"요청 body 유효?"}
    PayloadValid -- "No" --> ValidationFail["400 INVALID_REQUEST<br/>GlobalExceptionHandler가<br/>idempotency persist skip 표시"]
    PayloadValid -- "Yes" --> AdmissionTx["AnalysisReceiptService<br/>DB Transaction 시작"]

    AdmissionTx --> FindPeriod["현재 usage_period 조회/생성<br/>organization + 월 기간 unique"]
    FindPeriod --> ReserveCounter{"조건부 quota reserve 성공?<br/>used_count + reserved_count + 1 <= limit_count"}

    ReserveCounter -- "No" --> QuotaFail["402 QUOTA_EXCEEDED<br/>analysis/job 생성 안 함<br/>idempotency 결과 저장 제외"]
    ReserveCounter -- "Yes" --> CounterUpdate["usage_periods.reserved_count += 1<br/>원자적 conditional update"]

    CounterUpdate --> CreateAnalysis["analysis 생성<br/>source = API<br/>status = RECEIVED<br/>request_payload 저장"]
    CreateAnalysis --> CreateReservation["analysis_usage_reservation 생성<br/>status = RESERVED<br/>expires_at = now + reservation_ttl"]
    CreateReservation --> CreateJob["analysis_job 생성<br/>status = AVAILABLE<br/>available_at = now"]
    CreateJob --> AdmissionCommit["DB Commit"]

    AdmissionCommit --> Accepted["202 Accepted<br/>analysisId, status 반환"]
    Accepted --> CompleteIdempotency{"Idempotency-Key 있었나?"}
    CompleteIdempotency -- "No" --> ResponseDone["고객사에 응답 완료"]
    CompleteIdempotency -- "Yes" --> PersistResponse["idempotency row COMPLETED<br/>status code/body/content-type 저장<br/>별도 REQUIRES_NEW transaction"]
    PersistResponse --> ResponseDone

    %% =========================
    %% Analysis Job Scheduler
    %% =========================
    ResponseDone --> JobScheduler["AnalysisJobScheduler<br/>fixed-delay = 10s<br/>batch-size = 20"]
    JobScheduler --> DueJob{"AVAILABLE job 있음?<br/>available_at <= now"}

    DueJob -- "No" --> WaitJob["다음 scheduler tick 대기"]
    WaitJob --> JobScheduler

    DueJob -- "Yes" --> ClaimJob["analysis_job lock 조회<br/>findDueWithLock"]
    ClaimJob --> StaleJob{"job stale?<br/>available_at <= now - 10m"}

    StaleJob -- "Yes" --> ExpireAnalysis["analysis EXPIRED<br/>job EXPIRED"]
    ExpireAnalysis --> ExpireUsage["usage reservation EXPIRED<br/>reserved_count -= 1"]
    ExpireUsage --> ExpiredWebhook["analysis.expired delivery 생성"]

    StaleJob -- "No" --> MarkProcessing["analysis QUEUED -> PROCESSING<br/>job PROCESSING"]
    MarkProcessing --> WorkerCall["ImageAnalysisWorkerClient.analyze<br/>worker HTTP 호출"]
    WorkerCall --> WorkerResult{"worker 호출 결과"}

    WorkerResult -- "Success response" --> AnalysisSucceeded["analysis SUCCEEDED<br/>job SUCCEEDED"]
    AnalysisSucceeded --> CommitUsage["usage reservation COMMITTED<br/>reserved_count -= 1<br/>used_count += 1"]
    CommitUsage --> SucceededWebhook["analysis.succeeded delivery 생성"]

    WorkerResult -- "Non-retryable error" --> NonRetryableFail["analysis FAILED<br/>job FAILED"]
    NonRetryableFail --> CommitFailedUsage["현재 구현: usage COMMITTED<br/>reserved_count -= 1<br/>used_count += 1"]
    CommitFailedUsage --> FailedWebhookCommitted["analysis.failed delivery 생성"]

    WorkerResult -- "Retryable/unknown error" --> RetryPossible{"job attempts < maxAttempts?"}
    RetryPossible -- "Yes" --> RetryJob["job AVAILABLE 재전환<br/>available_at = now + backoff<br/>5s / 15s / 45s"]
    RetryJob --> JobScheduler
    RetryPossible -- "No" --> RetryFailed["analysis FAILED<br/>job FAILED"]
    RetryFailed --> ReleaseUsage["usage reservation RELEASED<br/>reserved_count -= 1"]
    ReleaseUsage --> FailedWebhookReleased["analysis.failed delivery 생성"]

    %% =========================
    %% Usage Cleanup
    %% =========================
    ResponseDone --> UsageCleanupScheduler["AnalysisUsageCleanupScheduler<br/>fixed-delay = 5m<br/>batch-size = 100"]
    UsageCleanupScheduler --> StaleReserved{"expires_at 지난<br/>RESERVED reservation 있음?"}
    StaleReserved -- "No" --> WaitUsageCleanup["다음 cleanup tick 대기"]
    WaitUsageCleanup --> UsageCleanupScheduler
    StaleReserved -- "Yes" --> ExpireReservation["AnalysisUsageHandler.expire<br/>RESERVED일 때만 EXPIRED<br/>reserved_count -= 1"]

    %% =========================
    %% Webhook Delivery
    %% =========================
    SucceededWebhook --> CreateDelivery
    FailedWebhookCommitted --> CreateDelivery
    FailedWebhookReleased --> CreateDelivery
    ExpiredWebhook --> CreateDelivery

    CreateDelivery["활성 webhook endpoint 조회<br/>endpoint별 webhook_delivery 생성<br/>status = PENDING<br/>next_attempt_at = now"] --> HasDelivery{"생성된 delivery 있음?"}

    HasDelivery -- "No" --> NoWebhook["Webhook endpoint 없음<br/>고객사는 GET /v1/analyses/{id}로 조회 가능"]
    HasDelivery -- "Yes" --> WebhookScheduler["WebhookDeliveryScheduler<br/>fixed-delay = 10s<br/>batch-size = 20"]

    WebhookScheduler --> DueDelivery{"PENDING/RETRYABLE delivery 있음?<br/>next_attempt_at <= now"}
    DueDelivery -- "No" --> WaitWebhook["다음 webhook tick 대기"]
    WaitWebhook --> WebhookScheduler

    DueDelivery -- "Yes" --> Delivering["delivery DELIVERING/PROCESSING 표시<br/>attempt number 증가 기준 계산"]
    Delivering --> Sign["payload JSON 생성<br/>timestamp + rawBody HMAC 서명<br/>secret이 있으면 X-RealIllust-Signature 포함"]
    Sign --> SendWebhook["고객사 Webhook Endpoint로 POST"]

    SendWebhook --> CustomerResponse{"고객사 응답"}
    CustomerResponse -- "2xx" --> AttemptSuccess["webhook_attempt 저장<br/>status code / latency 기록"]
    AttemptSuccess --> DeliverySuccess["webhook_delivery SUCCEEDED"]

    CustomerResponse -- "timeout / network / 408 / 5xx" --> AttemptRetryableFail["webhook_attempt 실패 저장"]
    AttemptRetryableFail --> WebhookRetryPossible{"attemptsAfterFailure < maxAttempts?"}
    WebhookRetryPossible -- "Yes" --> DeliveryRetry["delivery RETRYABLE<br/>next_attempt_at = now + exponential backoff<br/>최대 backoff 6h"]
    DeliveryRetry --> WebhookScheduler
    WebhookRetryPossible -- "No" --> DeliveryAbandonedByRetry["webhook_delivery ABANDONED"]

    CustomerResponse -- "non-retryable 4xx" --> AttemptNonRetryableFail["webhook_attempt 실패 저장"]
    AttemptNonRetryableFail --> DeliveryAbandoned["webhook_delivery ABANDONED<br/>endpoint 설정 오류 가능"]

    %% =========================
    %% Customer-side Recommendation
    %% =========================
    DeliverySuccess --> CustomerHandling["고객사 권장 처리<br/>eventId / deliveryId 기준 중복 수신 대비<br/>필요 시 GET /v1/analyses/{id} 재조회"]

    %% =========================
    %% Styles
    %% =========================
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
    classDef wait fill:#fef3c7,stroke:#d97706,color:#78350f;
    classDef process fill:#dbeafe,stroke:#2563eb,color:#1e3a8a;
    classDef db fill:#f3e8ff,stroke:#7e22ce,color:#581c87;
    classDef filter fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e;

    class Accepted,ResponseDone,Replay,AnalysisSucceeded,CommitUsage,DeliverySuccess,CustomerHandling success;
    class ApiKeyFail,RateLimitFail,InvalidKey,Conflict,InProgress,ValidationFail,QuotaFail,DeliveryAbandoned,DeliveryAbandonedByRetry error;
    class WaitJob,WaitUsageCleanup,WaitWebhook,RetryJob,DeliveryRetry wait;
    class Start,ApiChain,Controller,JobScheduler,UsageCleanupScheduler,WebhookScheduler,WorkerCall,SendWebhook process;
    class FindPeriod,CounterUpdate,CreateAnalysis,CreateReservation,CreateJob,AdmissionCommit,CreateDelivery,ExpireReservation db;
    class ApiKeyFilter,RateLimitFilter,IdempotencyFilter filter;
```

---

## 2. Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    participant Customer as 고객사 서버
    participant Security as Security Filter Chain
    participant ApiKey as ApiKeyAuthenticationFilter
    participant RateLimit as RateLimitingFilter
    participant Idem as IdempotencyFilter
    participant API as AnalysisV1Controller
    participant Usage as AnalysisUsageHandler
    participant DB as PostgreSQL
    participant JobScheduler as AnalysisJobScheduler
    participant Worker as Image Analysis Worker
    participant WebhookScheduler as WebhookDeliveryScheduler
    participant CustomerWebhook as 고객사 Webhook Endpoint

    Customer->>Security: POST /v1/analyses
    Security->>ApiKey: Authorization: Bearer API_KEY

    alt API key invalid
        ApiKey-->>Customer: 401 API_KEY_AUTHENTICATION_FAILED
    else API key valid
        ApiKey->>Security: ApiKeyPrincipal 저장
        Security->>RateLimit: organizationId + apiKeyId

        alt rate limit exceeded
            RateLimit-->>Customer: 429 RATE_LIMIT_EXCEEDED
        else rate limit allowed
            RateLimit->>Idem: request 전달

            alt Idempotency-Key 없음
                Idem->>API: request 전달
            else completed same request
                Idem->>DB: idempotency row 조회
                Idem-->>Customer: 저장된 첫 응답 replay
            else same key different request
                Idem-->>Customer: 409 IDEMPOTENCY_CONFLICT
            else same key still processing
                Idem-->>Customer: 409 IDEMPOTENCY_IN_PROGRESS
            else new/reclaimable key
                Idem->>DB: PROCESSING row claim
                Idem->>API: cached body request 전달
            end

            API->>DB: Transaction begin
            API->>Usage: quota reserve
            Usage->>DB: usage_period 조회/생성
            Usage->>DB: conditional update reserved_count += 1

            alt quota exceeded
                Usage-->>API: QuotaExceededException
                API-->>Customer: 402 QUOTA_EXCEEDED
            else quota reserved
                API->>DB: analysis RECEIVED 생성
                API->>DB: analysis_usage_reservation RESERVED 생성
                API->>DB: analysis_job AVAILABLE 생성
                API->>DB: Commit
                API-->>Customer: 202 Accepted
                opt Idempotency-Key 있음
                    Idem->>DB: COMPLETED row에 status/body 저장
                end
            end
        end
    end

    loop every analysis.job.fixed-delay
        JobScheduler->>DB: due job 조회 및 lock

        alt stale job
            JobScheduler->>DB: analysis/job EXPIRED
            JobScheduler->>DB: usage reservation EXPIRED, reserved_count 감소
            JobScheduler->>DB: webhook_delivery 생성
        else worker success
            JobScheduler->>Worker: analyze(request)
            Worker-->>JobScheduler: success response
            JobScheduler->>DB: analysis/job SUCCEEDED
            JobScheduler->>DB: usage COMMITTED, reserved_count 감소, used_count 증가
            JobScheduler->>DB: webhook_delivery 생성
        else non-retryable worker failure
            JobScheduler->>Worker: analyze(request)
            Worker-->>JobScheduler: non-retryable error
            JobScheduler->>DB: analysis/job FAILED
            JobScheduler->>DB: 현재 구현은 usage COMMITTED
            JobScheduler->>DB: webhook_delivery 생성
        else retryable worker failure
            JobScheduler->>Worker: analyze(request)
            Worker-->>JobScheduler: retryable error
            alt attempts 남음
                JobScheduler->>DB: job AVAILABLE + 다음 available_at 설정
            else attempts 초과
                JobScheduler->>DB: analysis/job FAILED
                JobScheduler->>DB: usage RELEASED, reserved_count 감소
                JobScheduler->>DB: webhook_delivery 생성
            end
        end
    end

    loop every webhook.delivery.fixed-delay
        WebhookScheduler->>DB: due delivery 조회
        WebhookScheduler->>CustomerWebhook: POST payload + signature headers

        alt 2xx
            WebhookScheduler->>DB: webhook_attempt 저장
            WebhookScheduler->>DB: delivery SUCCEEDED
        else timeout / 408 / 5xx and attempts remain
            WebhookScheduler->>DB: webhook_attempt 저장
            WebhookScheduler->>DB: delivery RETRYABLE + next_attempt_at
        else non-retryable or max attempts exceeded
            WebhookScheduler->>DB: webhook_attempt 저장
            WebhookScheduler->>DB: delivery ABANDONED
        end
    end
```

---

## 3. 상태 전이

### Analysis 상태

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: POST /v1/analyses accepted
    RECEIVED --> QUEUED: scheduler starts processing
    QUEUED --> PROCESSING: worker call begins
    PROCESSING --> SUCCEEDED: worker success
    PROCESSING --> FAILED: worker non-retryable failure or retry exhausted
    RECEIVED --> EXPIRED: stale job timeout
    QUEUED --> EXPIRED: stale job timeout
    PROCESSING --> EXPIRED: stale job timeout

    SUCCEEDED --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
```

### Analysis Job 상태

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE: job created
    AVAILABLE --> PROCESSING: scheduler claim
    PROCESSING --> SUCCEEDED: worker success
    PROCESSING --> FAILED: non-retryable failure or retry exhausted
    PROCESSING --> AVAILABLE: retryable failure and attempts remain
    AVAILABLE --> EXPIRED: stale timeout
    PROCESSING --> EXPIRED: stale timeout

    SUCCEEDED --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
```

### Usage Reservation 상태

```mermaid
stateDiagram-v2
    [*] --> RESERVED: quota reserve
    RESERVED --> COMMITTED: worker success or current non-retryable failure policy
    RESERVED --> RELEASED: retry exhausted failure
    RESERVED --> EXPIRED: stale reservation cleanup or stale job
    COMMITTED --> [*]
    RELEASED --> [*]
    EXPIRED --> [*]
```

### Idempotency Key 상태

```mermaid
stateDiagram-v2
    [*] --> PROCESSING: new key claim
    PROCESSING --> COMPLETED: endpoint executed and response captured
    PROCESSING --> PROCESSING: locked_until expired and same request reclaims
    COMPLETED --> [*]: replay until retention cleanup
```

### Webhook Delivery 상태

```mermaid
stateDiagram-v2
    [*] --> PENDING: delivery created
    PENDING --> PROCESSING: scheduler delivery attempt
    PROCESSING --> SUCCEEDED: customer 2xx
    PROCESSING --> RETRYABLE: timeout / 408 / 5xx and attempts remain
    RETRYABLE --> PROCESSING: next_attempt_at reached
    PROCESSING --> ABANDONED: non-retryable response or max attempts exceeded
    SUCCEEDED --> [*]
    ABANDONED --> [*]
```

---

## 4. 장애/분기 중심 압축

```mermaid
flowchart TD
    A["문제 상황"] --> B["API Key 없음/오류"]
    A --> C["Rate Limit 초과"]
    A --> D["Idempotency-Key 재사용"]
    A --> E["Quota 초과"]
    A --> F["Worker 호출 실패"]
    A --> G["Job/Reservation stale"]
    A --> H["Webhook endpoint timeout/5xx"]
    A --> I["Webhook endpoint 4xx"]
    A --> J["고객사 중복 webhook 수신"]

    B --> B1["401 API_KEY_AUTHENTICATION_FAILED<br/>후속 filter/application 미실행"]

    C --> C1["429 RATE_LIMIT_EXCEEDED<br/>멱등성/사용량 처리 전 차단"]

    D --> D1{"저장된 fingerprint와 동일?"}
    D1 -- "Yes + COMPLETED" --> D2["첫 응답 replay"]
    D1 -- "No" --> D3["409 IDEMPOTENCY_CONFLICT"]
    D1 -- "Yes + PROCESSING" --> D4["409 IDEMPOTENCY_IN_PROGRESS<br/>lock 만료 후에는 reclaim 가능"]

    E --> E1["402 QUOTA_EXCEEDED<br/>usage_period conditional update 실패<br/>analysis/job 생성 안 함"]

    F --> F1{"재시도 가능?"}
    F1 -- "Yes" --> F2["analysis_job AVAILABLE 재전환<br/>backoff 후 scheduler 재처리"]
    F1 -- "No or attempts exhausted" --> F3["analysis FAILED<br/>usage commit/release 정책 적용<br/>webhook delivery 생성"]

    G --> G1["AnalysisJobScheduler stale check<br/>또는 UsageCleanupScheduler"]
    G1 --> G2["RESERVED -> EXPIRED<br/>reserved_count 감소"]

    H --> H1["webhook_attempt 저장"]
    H1 --> H2["RETRYABLE + exponential backoff"]
    H2 --> H3["17회 초과 시 ABANDONED"]

    I --> I1["webhook_attempt 저장"]
    I1 --> I2["ABANDONED<br/>endpoint 설정 오류 가능"]

    J --> J1["고객사에서 eventId/deliveryId 기준 멱등 처리"]
    J1 --> J2["이미 처리한 event면 2xx 응답만 반환"]
```

---

## 5. 현재 구현 기준 요약

- `/v1/analyses/**`는 별도 `SecurityFilterChain`으로 분리되어 있고, API key 인증이 먼저 수행된다.
- rate limit은 인증된 `ApiKeyPrincipal`의 `organizationId`, `apiKeyId` 기준으로 Caffeine cache에서 검사한다.
- idempotency는 `POST /v1/analyses`만 대상으로 하며, route path 자체보다 `operationId = analysis.create` fingerprint를 사용한다.
- 사용량 quota는 filter가 아니라 `AnalysisReceiptService` 트랜잭션 안에서 처리된다.
- quota reserve는 `usage_periods`의 `used_count + reserved_count + units <= limit_count` 조건부 update로 원자성을 확보한다.
- analysis 생성, usage reservation 생성, analysis job 생성은 같은 admission transaction 안에서 처리된다.
- 현재 worker 처리는 callback 기반이 아니라 `AnalysisJobScheduler`가 worker client를 호출하고, 그 결과에 따라 analysis/job/usage/webhook delivery를 확정한다.
- webhook은 event 테이블을 별도로 두기보다 `webhook_delivery`와 `webhook_attempt` 중심으로 동작한다.
- 고객사 webhook 전달은 at-least-once 성격이므로 고객사도 `eventId` 또는 `deliveryId` 기준 중복 처리를 해야 한다.

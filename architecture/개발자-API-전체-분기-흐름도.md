**고객사 서버가 `/v1/analyses`를 호출한 뒤, 분석 작업 생성 → Worker 처리 → 결과 확정 → Webhook 전달 → 고객사 ACK/내부 처리**까지를 **분기 포함**해서 시각화한 Mermaid

---

## 1. 전체 End-to-End Flow

```mermaid
flowchart TD
    %% =========================
    %% Customer Request
    %% =========================
    Start["고객사 서버<br/>POST /v1/analyses"] --> Auth{"API Key 유효?"}

    Auth -- "No" --> AuthFail["401 API_KEY_AUTHENTICATION_FAILED<br/>analysis 생성 안 함<br/>quota 차감 없음"]
    Auth -- "Yes" --> Idem{"Idempotency-Key 검사"}

    Idem -- "같은 key + 같은 body" --> ReturnExisting["기존 analysis 반환<br/>중복 생성 없음<br/>quota 재차감 없음"]
    Idem -- "같은 key + 다른 body" --> IdemConflict["409 IDEMPOTENCY_CONFLICT<br/>analysis 생성 안 함"]
    Idem -- "새 key 또는 key 없음" --> Rate{"Rate Limit 허용?"}

    Rate -- "No" --> RateFail["429 RATE_LIMIT_EXCEEDED<br/>analysis 생성 안 함<br/>quota 차감 없음"]
    Rate -- "Yes" --> Quota{"Quota 남음?<br/>used + reserved + 1 <= limit"}

    Quota -- "No" --> QuotaFail["402/429 QUOTA_EXCEEDED<br/>analysis 생성 안 함"]
    Quota -- "Yes" --> TxStart["DB Transaction 시작"]

    %% =========================
    %% Admission Transaction
    %% =========================
    TxStart --> Reserve["usage_reservation 생성<br/>status = RESERVED"]
    Reserve --> Counter["usage_periods.reserved_count += 1"]
    Counter --> Analysis["analysis 생성<br/>status = RECEIVED / QUEUED"]
    Analysis --> Job["analysis_job 생성<br/>status = AVAILABLE / PENDING"]
    Job --> IdemSave["idempotency row 완료<br/>resource_id = analysisId"]
    IdemSave --> Commit["DB Commit"]
    Commit --> Accepted["202 Accepted<br/>analysisId 반환"]

    %% =========================
    %% Job Dispatch
    %% =========================
    Accepted --> JobScheduler["AnalysisJobScheduler<br/>또는 detection-dispatcher"]
    JobScheduler --> JobDue{"처리할 job 있음?"}

    JobDue -- "No" --> WaitJob["다음 scheduler tick 대기"]
    WaitJob --> JobScheduler

    JobDue -- "Yes" --> ClaimJob["analysis_job claim<br/>FOR UPDATE SKIP LOCKED<br/>status = PROCESSING"]
    ClaimJob --> WorkerStart{"AI Worker 접수 성공?"}

    WorkerStart -- "No<br/>network/timeout/5xx" --> JobRetry{"job 재시도 가능?"}
    JobRetry -- "Yes" --> JobRetryWait["job.next_attempt_at 갱신<br/>status = RETRYABLE"]
    JobRetryWait --> JobScheduler
    JobRetry -- "No" --> JobDead["analysis/job FAILED 또는 EXPIRED"]
    JobDead --> UsageReleaseFromJobFail["usage RELEASED/EXPIRED<br/>reserved_count -= 1"]
    UsageReleaseFromJobFail --> FailWebhookEvent["analysis.failed/expired<br/>webhook_event 생성"]

    WorkerStart -- "Yes<br/>202 Accepted" --> WorkerProcess["AI Worker 이미지 분석 수행"]

    %% =========================
    %% Worker Result
    %% =========================
    WorkerProcess --> WorkerResult{"Worker 결과 callback 도착?"}

    WorkerResult -- "No<br/>callback timeout" --> Cleanup["UsageCleanupScheduler<br/>stale RESERVED 조회"]
    Cleanup --> ExpireReservation["usage_reservation EXPIRED<br/>reserved_count -= 1"]
    ExpireReservation --> ExpireWebhookEvent["analysis.expired<br/>webhook_event 생성"]

    WorkerResult -- "Yes" --> ResultType{"분석 성공?"}

    ResultType -- "No<br/>worker/model/server error" --> AnalysisFailed["analysis.status = FAILED"]
    AnalysisFailed --> UsageRelease["usage_reservation RELEASED<br/>reserved_count -= 1"]
    UsageRelease --> FailedEvent["analysis.failed<br/>webhook_event 생성"]

    ResultType -- "Yes" --> AnalysisSucceeded["analysis.status = SUCCEEDED<br/>result 저장"]
    AnalysisSucceeded --> UsageCommit["usage_reservation COMMITTED<br/>reserved_count -= 1<br/>used_count += 1"]
    UsageCommit --> UsageEvent["usage_event 생성"]
    UsageEvent --> SucceededEvent["analysis.succeeded<br/>webhook_event 생성"]

    %% =========================
    %% Webhook Fanout
    %% =========================
    SucceededEvent --> FindEndpoints
    FailedEvent --> FindEndpoints
    ExpireWebhookEvent --> FindEndpoints
    FailWebhookEvent --> FindEndpoints

    FindEndpoints["활성 webhook_endpoints 조회"] --> HasEndpoint{"보낼 endpoint 있음?"}

    HasEndpoint -- "No" --> NoWebhook["Webhook 없음<br/>고객사는 GET /v1/analyses/{id}로 조회 가능"]
    HasEndpoint -- "Yes" --> CreateDelivery["endpoint별 webhook_delivery 생성<br/>status = PENDING<br/>next_attempt_at = now"]

    %% =========================
    %% Webhook Delivery
    %% =========================
    CreateDelivery --> WebhookScheduler["WebhookDeliveryScheduler<br/>또는 webhook-dispatcher"]
    WebhookScheduler --> DueDelivery{"due delivery 있음?<br/>next_attempt_at <= now"}

    DueDelivery -- "No" --> WaitWebhook["다음 scheduler tick 대기"]
    WaitWebhook --> WebhookScheduler

    DueDelivery -- "Yes" --> ClaimDelivery["webhook_delivery claim<br/>FOR UPDATE SKIP LOCKED<br/>status = PROCESSING"]
    ClaimDelivery --> Sign["HMAC signature 생성<br/>timestamp + rawBody"]
    Sign --> SendWebhook["고객사 Webhook Endpoint로 POST"]

    %% =========================
    %% Customer Webhook Handling
    %% =========================
    SendWebhook --> CustomerReceive{"고객사 서버가 요청 수신?"}

    CustomerReceive -- "No<br/>timeout/network error" --> WebhookFailure["webhook_attempt 실패 기록"]
    CustomerReceive -- "Yes" --> VerifyHmac{"HMAC 검증 성공?"}

    VerifyHmac -- "No" --> CustomerReject["400/401 응답"]
    CustomerReject --> WebhookFailure

    VerifyHmac -- "Yes" --> EventDuplicate{"eventId 이미 처리됨?"}

    EventDuplicate -- "Yes" --> CustomerAckDuplicate["중복 event로 판단<br/>재처리 없이 200 OK"]
    EventDuplicate -- "No" --> StoreEvent["고객사 DB에 event 저장<br/>eventId unique"]
    StoreEvent --> EnqueueInternal["고객사 내부 Queue enqueue"]
    EnqueueInternal --> CustomerAck["빠르게 200/202 응답"]

    CustomerAckDuplicate --> WebhookSuccess
    CustomerAck --> WebhookSuccess

    %% =========================
    %% Webhook Result Handling
    %% =========================
    WebhookSuccess["RealIllust가 2xx 수신"] --> AttemptSuccess["webhook_attempt 성공 기록"]
    AttemptSuccess --> DeliverySuccess["webhook_delivery SUCCEEDED<br/>completed_at 기록"]

    WebhookFailure --> Retryable{"재시도 가능한 실패?<br/>timeout / 408 / 429 / 5xx"}

    Retryable -- "No<br/>400/401/403/404 등" --> DeliveryAbandoned["webhook_delivery FAILED/ABANDONED<br/>설정 오류 가능"]
    Retryable -- "Yes" --> RetryCount{"attempt_count < max_attempts?"}

    RetryCount -- "Yes" --> Backoff["exponential backoff 계산<br/>next_attempt_at 갱신<br/>status = RETRYABLE"]
    Backoff --> WebhookScheduler

    RetryCount -- "No" --> DeliveryDead["webhook_delivery DEAD/FAILED<br/>manual replay 가능"]

    %% =========================
    %% Customer Internal Processing
    %% =========================
    CustomerAck --> CustomerWorker["고객사 내부 Worker"]
    CustomerWorker --> NeedFetch{"결과 재조회 필요?"}

    NeedFetch -- "Yes" --> FetchResult["GET /v1/analyses/{analysisId}"]
    FetchResult --> ApplyBusiness["고객사 비즈니스 DB 반영"]
    NeedFetch -- "No" --> ApplyBusiness

    ApplyBusiness --> InternalSuccess{"내부 처리 성공?"}
    InternalSuccess -- "Yes" --> CustomerDone["고객사 처리 완료<br/>event processed"]
    InternalSuccess -- "No" --> CustomerInternalRetry["고객사 내부 Queue 재시도<br/>RealIllust delivery는 이미 성공"]

    %% =========================
    %% Styles
    %% =========================
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
    classDef wait fill:#fef3c7,stroke:#d97706,color:#78350f;
    classDef process fill:#dbeafe,stroke:#2563eb,color:#1e3a8a;
    classDef db fill:#f3e8ff,stroke:#7e22ce,color:#581c87;

    class Accepted,AnalysisSucceeded,UsageCommit,DeliverySuccess,CustomerDone,WebhookSuccess success;
    class AuthFail,IdemConflict,RateFail,QuotaFail,JobDead,DeliveryDead,DeliveryAbandoned,CustomerReject error;
    class WaitJob,WaitWebhook,Backoff,JobRetryWait,CustomerInternalRetry wait;
    class Start,Auth,Idem,Rate,Quota,JobScheduler,WebhookScheduler,WorkerProcess,SendWebhook,CustomerWorker process;
    class TxStart,Reserve,Counter,Analysis,Job,Commit,CreateDelivery,ClaimDelivery,StoreEvent db;
```

---

## 2. Sequence Diagram 버전

위 flowchart가 전체 분기를 한 번에 보여주는 용도라면, 아래는 **시간 순서**로 보는 버전이야.

```mermaid
sequenceDiagram
    autonumber
    participant CustomerApp as 고객사 서버
    participant API as RealIllust API Server
    participant DB as PostgreSQL
    participant JobScheduler as AnalysisJobScheduler
    participant Worker as AI Worker
    participant WebhookScheduler as WebhookDeliveryScheduler
    participant CustomerWebhook as 고객사 Webhook Endpoint
    participant CustomerQueue as 고객사 Queue
    participant CustomerWorker as 고객사 Worker

    CustomerApp->>API: POST /v1/analyses + API Key + Idempotency-Key

    alt API Key invalid
        API-->>CustomerApp: 401 API_KEY_AUTHENTICATION_FAILED
    else Same idempotency key + same body
        API->>DB: 기존 idempotency/resource 조회
        API-->>CustomerApp: 기존 analysis 반환
    else Same idempotency key + different body
        API-->>CustomerApp: 409 IDEMPOTENCY_CONFLICT
    else Rate limit exceeded
        API-->>CustomerApp: 429 RATE_LIMIT_EXCEEDED
    else Quota exceeded
        API-->>CustomerApp: 402/429 QUOTA_EXCEEDED
    else Accepted
        API->>DB: Transaction begin
        API->>DB: usage_reservation RESERVED 생성
        API->>DB: usage_periods.reserved_count += 1
        API->>DB: analysis 생성
        API->>DB: analysis_job 생성
        API->>DB: idempotency resource 저장
        API->>DB: Commit
        API-->>CustomerApp: 202 Accepted + analysisId
    end

    JobScheduler->>DB: due analysis_job 조회
    JobScheduler->>DB: job PROCESSING claim

    alt Worker dispatch failed
        JobScheduler->>DB: job RETRYABLE or FAILED
    else Worker accepted
        JobScheduler->>Worker: 분석 작업 시작 요청
        Worker-->>JobScheduler: 202 Accepted
        Worker->>Worker: 이미지 다운로드 및 AI 분석

        alt Worker callback timeout
            API->>DB: UsageCleanupScheduler가 stale RESERVED 만료
            API->>DB: usage EXPIRED + analysis.expired webhook_event 생성
        else Worker failed
            Worker->>API: result callback FAILED
            API->>DB: analysis FAILED
            API->>DB: usage RELEASED
            API->>DB: analysis.failed webhook_event/delivery 생성
        else Worker succeeded
            Worker->>API: result callback SUCCEEDED
            API->>DB: analysis SUCCEEDED + result 저장
            API->>DB: usage COMMITTED
            API->>DB: usage_event 생성
            API->>DB: analysis.succeeded webhook_event/delivery 생성
        end
    end

    WebhookScheduler->>DB: due webhook_delivery 조회
    WebhookScheduler->>DB: delivery PROCESSING claim
    WebhookScheduler->>WebhookScheduler: HMAC signature 생성
    WebhookScheduler->>CustomerWebhook: POST webhook

    alt 고객사 timeout / network error
        WebhookScheduler->>DB: webhook_attempt 실패 저장
        WebhookScheduler->>DB: RETRYABLE + next_attempt_at 갱신
    else HMAC invalid at customer
        CustomerWebhook-->>WebhookScheduler: 400/401
        WebhookScheduler->>DB: FAILED/ABANDONED or retry policy 적용
    else Duplicate eventId
        CustomerWebhook-->>WebhookScheduler: 200 OK
        WebhookScheduler->>DB: delivery SUCCEEDED
    else New event
        CustomerWebhook->>CustomerWebhook: timestamp + HMAC 검증
        CustomerWebhook->>CustomerWebhook: eventId 멱등성 확인
        CustomerWebhook->>CustomerQueue: 내부 처리 enqueue
        CustomerWebhook-->>WebhookScheduler: 200/202 OK
        WebhookScheduler->>DB: webhook_attempt 성공 저장
        WebhookScheduler->>DB: delivery SUCCEEDED

        CustomerQueue->>CustomerWorker: event consume
        alt 결과 재조회 필요
            CustomerWorker->>API: GET /v1/analyses/{analysisId}
            API-->>CustomerWorker: analysis result
        end

        alt 고객사 내부 처리 성공
            CustomerWorker->>CustomerWorker: event processed
        else 고객사 내부 처리 실패
            CustomerWorker->>CustomerQueue: 내부 retry
        end
    end
```

---

## 3. 상태 전이만 따로 보기

### Analysis 상태

```mermaid
stateDiagram-v2
    [*] --> RECEIVED: POST /v1/analyses accepted
    RECEIVED --> QUEUED: analysis_job created
    QUEUED --> PROCESSING: scheduler claim
    PROCESSING --> SUCCEEDED: worker success callback
    PROCESSING --> FAILED: worker failure callback
    RECEIVED --> EXPIRED: stale timeout
    QUEUED --> EXPIRED: job not processed
    PROCESSING --> EXPIRED: callback timeout

    SUCCEEDED --> [*]
    FAILED --> [*]
    EXPIRED --> [*]
```

### Usage Reservation 상태

```mermaid
stateDiagram-v2
    [*] --> RESERVED: quota reserve
    RESERVED --> COMMITTED: analysis succeeded
    RESERVED --> RELEASED: analysis failed non-billable
    RESERVED --> EXPIRED: worker callback timeout
    COMMITTED --> [*]
    RELEASED --> [*]
    EXPIRED --> [*]
```

### Webhook Delivery 상태

```mermaid
stateDiagram-v2
    [*] --> PENDING: delivery created
    PENDING --> PROCESSING: scheduler claim
    PROCESSING --> SUCCEEDED: customer 2xx
    PROCESSING --> RETRYABLE: timeout / 408 / 429 / 5xx
    RETRYABLE --> PROCESSING: next_attempt_at reached
    PROCESSING --> FAILED: non-retryable 4xx
    PROCESSING --> DEAD: max attempts exceeded
    FAILED --> PENDING: manual replay
    DEAD --> PENDING: manual replay
    SUCCEEDED --> [*]
```

---

## 4. 장애/분기 중심으로만 압축한 버전

```mermaid
flowchart TD
    A["문제 상황"] --> B["고객사 POST 응답 timeout"]
    A --> C["같은 Idempotency-Key 다른 body"]
    A --> D["Rate Limit 초과"]
    A --> E["Quota 초과"]
    A --> F["Worker dispatch 실패"]
    A --> G["Worker callback 없음"]
    A --> H["Webhook endpoint timeout"]
    A --> I["Webhook HMAC 실패"]
    A --> J["Webhook 중복 수신"]
    A --> K["고객사 내부 처리 실패"]

    B --> B1["고객사 같은 Idempotency-Key로 재시도"]
    B1 --> B2["기존 analysis 반환<br/>중복 quota/job 방지"]

    C --> C1["409 IDEMPOTENCY_CONFLICT"]

    D --> D1["429 RATE_LIMIT_EXCEEDED<br/>DB 작업 최소화"]

    E --> E1["402/429 QUOTA_EXCEEDED<br/>analysis/job 생성 안 함"]

    F --> F1["analysis_job RETRYABLE"]
    F1 --> F2["next_attempt_at 이후 재시도"]
    F2 --> F3["최대 초과 시 FAILED/EXPIRED"]

    G --> G1["UsageCleanupScheduler"]
    G1 --> G2["RESERVED → EXPIRED<br/>reserved_count 감소"]
    G2 --> G3["analysis.expired webhook 생성"]

    H --> H1["webhook_attempt 실패 저장"]
    H1 --> H2["exponential backoff"]
    H2 --> H3["max attempts 초과 시 DEAD"]

    I --> I1["고객사 400/401 반환"]
    I1 --> I2["설정 오류로 FAILED/ABANDONED 처리 가능"]

    J --> J1["고객사 eventId unique 확인"]
    J1 --> J2["이미 처리한 event면 200 OK만 반환"]

    K --> K1["RealIllust delivery는 이미 SUCCEEDED"]
    K1 --> K2["고객사 내부 Queue에서 자체 retry"]
    K2 --> K3["필요 시 GET /v1/analyses/{id} 재조회"]
```

---

핵심만 보면 이 구조야.

```text
API 요청 실패/중복
→ Idempotency / Rate Limit / Quota 단계에서 차단

Worker 실패/누락
→ analysis_job retry 또는 usage cleanup으로 복구

Webhook 실패
→ webhook_delivery retry + attempts 기록

고객사 내부 실패
→ RealIllust가 해결하는 영역이 아니라 고객사 내부 queue retry로 처리
```


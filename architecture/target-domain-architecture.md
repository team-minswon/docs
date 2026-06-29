# 목표 도메인 아키텍처

이 문서는 RealIllust를 API 중심 이미지 디텍션 서비스로 확장했을 때의 목표 도메인 모델을 정리한다. 현재 운영 스키마가 아니라 목표 설계 초안이다. 현재 구현된 스키마는 `docs/architecture/current-erd.md`에 정리되어 있다.

Open API 제품 관점의 최종 아키텍처, API surface, 사용량 집계, 개발 진화 순서는 `docs/architecture/open-api-platform-architecture.md`에 정리되어 있다. Webhook 발행/저장/재시도 아키텍처는 `docs/architecture/webhook-delivery-architecture.md`에 따로 정리한다.

핵심 방향은 다음과 같다.

- API 리소스의 소유권 경계는 `organization_id`다.
- DDD bounded context는 같은 PostgreSQL 데이터베이스를 공유하더라도 도메인 책임 기준으로 분리한다.
- 메시지 브로커는 DDD를 사용하기 때문에 도입하는 것이 아니라, 비동기 작업과 context 간 이벤트 전달이 필요할 때 도입한다.
- AWS 배포를 전제로 할 때 1차 선택지는 SQS + SNS가 가장 현실적이다.

## Bounded Context

```mermaid
flowchart LR
    subgraph Identity["Identity Context"]
        U["User"]
        A["OAuth Account"]
        S["Session"]
        OP["Onboarding Profile"]
    end

    subgraph Tenant["Organization Context"]
        O["Organization"]
        M["Organization Member"]
        E["Organization Entitlement"]
    end

    subgraph Access["API Access Context"]
        K["API Key"]
        P["API Principal"]
    end

    subgraph Detection["Image Detection Context"]
        IR["Inspection Request"]
        RS["Inspection Result"]
        DP["Detection Policy"]
        IE["Inspection Event"]
    end

    subgraph Metering["Metering Context"]
        UC["Usage Counter"]
        QP["Quota Policy"]
        RB["Rate Limit Bucket"]
    end

    subgraph Webhooks["Webhook Context"]
        WE["Webhook Endpoint"]
        EVT["Webhook Event"]
        WD["Webhook Delivery"]
    end

    Identity --> Tenant
    Tenant --> Access
    Tenant --> Detection
    Tenant --> Metering
    Tenant --> Webhooks
    Access --> Detection
    Detection --> Metering
    Detection --> Webhooks
```

각 context의 책임은 다음과 같이 잡는다.

- `Identity`: OAuth 계정, 사용자, 브라우저 세션, 온보딩 완료 상태.
- `Organization`: tenant 소유권, 멤버십, 역할 검사, 플랜 entitlement.
- `API Access`: API key 생성, 원문 secret 1회 노출, 해시 저장, 폐기, 인증 principal 생성.
- `Image Detection`: 이미지 검사 요청 생명주기, worker 호출, 결과 해석, detection policy 적용.
- `Metering`: quota, 월간 사용량 counter, rate limit bucket, usage event 처리.
- `Webhook`: endpoint 등록, event 생성, delivery 시도, retry, dead-letter 처리.

`Organization`은 소유권 경계지만 API key, inspection, usage, webhook delivery를 모두 내부 컬렉션으로 가지는 거대한 aggregate가 되면 안 된다. 각 객체는 생명주기와 일관성 요구사항이 다르다. 각 context는 `organizationId`를 참조하고, application service에서 접근 권한을 검사하는 구조가 더 적절하다.

## Aggregate 방향

```mermaid
flowchart TD
    User["User aggregate"] --> Membership["OrganizationMember"]
    Org["Organization aggregate"] --> Entitlement["OrganizationEntitlement"]

    ApiKey["ApiKey aggregate"] --> OrgId1["organizationId"]
    Inspection["InspectionRequest aggregate"] --> OrgId2["organizationId"]
    Policy["DetectionPolicy aggregate"] --> OrgId3["organizationId"]
    Usage["UsageCounter aggregate"] --> OrgId4["organizationId"]
    Endpoint["WebhookEndpoint aggregate"] --> OrgId5["organizationId"]
    Delivery["WebhookDelivery aggregate"] --> Endpoint

    ApiKey --> Principal["ApiPrincipal"]
    Principal --> Inspection
    Inspection --> Result["InspectionResult"]
    Inspection --> WebhookEvent["WebhookEvent"]
    WebhookEvent --> Delivery
```

실용적인 aggregate 경계는 다음과 같다.

- `Organization`: 이름, public id, 멤버십 관점의 동작, entitlement 조회 기준.
- `ApiKey`: secret 생명주기, 폐기, 마지막 사용 시각 추적.
- `InspectionRequest`: 요청 상태, source, 적용된 policy, 이미지 메타데이터, 완료/실패 처리.
- `InspectionResult`: 하나의 inspection에 대한 결과 payload. MVP에서는 `InspectionRequest`와 1:1로 둔다.
- `DetectionPolicy`: inspection에 적용되는 threshold와 판정 규칙.
- `UsageCounter`: quota 검사를 위한 기간별 counter.
- `WebhookEndpoint`: URL, 활성화 상태, 구독 event, signing secret 메타데이터.
- `WebhookEvent`: delivery 대상이 되는 불변 event payload.
- `WebhookDelivery`: endpoint별 전송 시도 상태, retry schedule, 응답 요약.

## 목표 ERD

```mermaid
erDiagram
    USERS ||--o{ ACCOUNTS : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o| ONBOARDING_PROFILES : completes
    USERS ||--o{ ORGANIZATION_MEMBERS : joins
    USERS ||--o{ API_KEYS : creates

    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
    ORGANIZATIONS ||--|| ORGANIZATION_ENTITLEMENTS : has
    ORGANIZATIONS ||--o{ API_KEYS : owns
    ORGANIZATIONS ||--o{ WEBHOOK_ENDPOINTS : owns
    ORGANIZATIONS ||--o{ INSPECTION_REQUESTS : owns
    ORGANIZATIONS ||--o{ USAGE_COUNTERS : tracks
    ORGANIZATIONS ||--o{ RATE_LIMIT_BUCKETS : limits
    ORGANIZATIONS ||--o{ DETECTION_POLICIES : defines

    API_KEYS ||--o{ INSPECTION_REQUESTS : authenticates

    DETECTION_POLICIES ||--o{ INSPECTION_REQUESTS : applies
    INSPECTION_REQUESTS ||--|| INSPECTION_RESULTS : produces
    INSPECTION_REQUESTS ||--o{ INSPECTION_EVENTS : records
    INSPECTION_REQUESTS ||--o{ WEBHOOK_EVENTS : triggers

    WEBHOOK_ENDPOINTS ||--o{ WEBHOOK_DELIVERIES : receives
    WEBHOOK_EVENTS ||--o{ WEBHOOK_DELIVERIES : dispatches

    USERS {
        BIGINT id PK
        VARCHAR name
        VARCHAR email
        BOOLEAN email_verified
        VARCHAR image
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ACCOUNTS {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR account_id
        VARCHAR provider_id
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    SESSIONS {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR token
        TIMESTAMPTZ expires_at
        TIMESTAMPTZ revoked_at
        VARCHAR ip_address
        VARCHAR user_agent
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ONBOARDING_PROFILES {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR acquisition_source
        VARCHAR user_type
        VARCHAR primary_use_case
        TIMESTAMPTZ completed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATIONS {
        BIGINT id PK
        VARCHAR public_id
        VARCHAR name
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATION_MEMBERS {
        BIGINT id PK
        BIGINT organization_id FK
        BIGINT user_id FK
        VARCHAR role
        TIMESTAMPTZ joined_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATION_ENTITLEMENTS {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR plan_code
        INT monthly_inspection_limit
        INT api_key_limit
        INT webhook_endpoint_limit
        BOOLEAN webhook_enabled
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    API_KEYS {
        BIGINT id PK
        VARCHAR key_id
        BIGINT organization_id FK
        VARCHAR name
        VARCHAR secret_key_hash
        VARCHAR secret_suffix
        TIMESTAMPTZ revoked_at
        TIMESTAMPTZ last_used_at
        BIGINT created_by_user_id FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    DETECTION_POLICIES {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR name
        DECIMAL ai_threshold
        DECIMAL review_threshold
        BOOLEAN enabled
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    INSPECTION_REQUESTS {
        BIGINT id PK
        VARCHAR public_id
        BIGINT organization_id FK
        BIGINT api_key_id FK
        BIGINT detection_policy_id FK
        VARCHAR source
        VARCHAR status
        VARCHAR image_url
        VARCHAR image_hash
        BIGINT image_size_bytes
        VARCHAR content_type
        TIMESTAMPTZ requested_at
        TIMESTAMPTZ completed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    INSPECTION_RESULTS {
        BIGINT id PK
        BIGINT inspection_request_id FK
        VARCHAR verdict
        DECIMAL ai_probability
        DECIMAL confidence
        VARCHAR model_version
        JSONB model_outputs
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    INSPECTION_EVENTS {
        BIGINT id PK
        BIGINT inspection_request_id FK
        VARCHAR event_type
        JSONB payload
        TIMESTAMPTZ created_at
    }

    USAGE_COUNTERS {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR period
        INT inspection_count
        INT failed_count
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    RATE_LIMIT_BUCKETS {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR bucket_key
        VARCHAR window_key
        INT request_count
        TIMESTAMPTZ expires_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    WEBHOOK_ENDPOINTS {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR url
        VARCHAR secret_hash
        BOOLEAN enabled
        VARCHAR event_types
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    WEBHOOK_EVENTS {
        BIGINT id PK
        VARCHAR event_id
        BIGINT organization_id FK
        BIGINT inspection_request_id FK
        VARCHAR event_type
        JSONB payload
        TIMESTAMPTZ created_at
    }

    WEBHOOK_DELIVERIES {
        BIGINT id PK
        VARCHAR delivery_id
        BIGINT webhook_event_id FK
        BIGINT webhook_endpoint_id FK
        VARCHAR status
        INT attempt_count
        TIMESTAMPTZ next_attempt_at
        INT response_status
        TEXT response_body_excerpt
        TEXT last_error
        TIMESTAMPTZ delivered_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
```

예상 unique 제약조건과 주요 index는 다음과 같다.

- `users.email` unique.
- `accounts(provider_id, account_id)` unique.
- `sessions.token` unique.
- `onboarding_profiles.user_id` unique.
- `organizations.public_id` unique.
- `organization_members(organization_id, user_id)` unique.
- `organization_entitlements.organization_id` unique.
- `api_keys.key_id`, `api_keys.secret_key_hash` unique.
- `detection_policies(organization_id, name)`은 활성 정책 이름 중복을 막아야 하면 unique.
- `inspection_requests.public_id` unique.
- `inspection_requests(organization_id, created_at desc)`는 dashboard 이력 조회용.
- `inspection_requests(api_key_id, created_at desc)`는 API key별 사용 이력 조회용.
- `usage_counters(organization_id, period)` unique.
- `rate_limit_buckets(bucket_key, window_key)` unique.
- `webhook_events.event_id` unique.
- `webhook_deliveries.delivery_id` unique.
- `webhook_deliveries(status, next_attempt_at)`는 retry worker polling용.

## 메시징이 필요한 지점

DDD를 사용한다고 해서 SQS, SNS, Kafka, RabbitMQ가 반드시 필요한 것은 아니다. 메시징은 한 context가 다른 context에 작업 또는 사실을 전달해야 하지만, 호출자를 오래 붙잡거나 실패를 전파하고 싶지 않을 때 유용하다.

RealIllust에서 메시징 후보가 되는 지점은 다음과 같다.

- `API Access`가 API key를 인증하고 inspection request를 시작한다.
- `Image Detection`이 오래 걸리거나 비용이 큰 이미지 검사 작업을 worker로 보낸다.
- `Image Detection`이 `inspection.completed`, `inspection.failed` event를 발행한다.
- `Webhook`이 inspection event를 소비해 delivery와 retry를 관리한다.
- `Metering`이 inspection event를 소비해 사용량 counter를 갱신한다.

반대로 다음 기능은 동기 호출이 더 적절하다.

- 로그인과 session 발급.
- organization membership 검사.
- API key 생성과 폐기.
- dashboard 조회.
- inspection 접수 전에 필요한 단순 entitlement 검사.

## 권장 AWS 메시징 구조

```mermaid
flowchart TD
    API["Spring API Server"] --> DB1["PostgreSQL<br/>inspection_requests"]
    API --> JobQ["SQS<br/>image-detection-jobs"]

    JobQ --> Worker["Image Detection Worker"]
    Worker --> DB2["PostgreSQL<br/>inspection_results"]
    Worker --> Topic["SNS<br/>inspection-events"]

    Topic --> WebhookQ["SQS<br/>webhook-deliveries"]
    Topic --> UsageQ["SQS<br/>usage-events"]
    Topic --> AuditQ["SQS<br/>audit-events"]

    WebhookQ --> WebhookWorker["Webhook Worker"]
    UsageQ --> UsageWorker["Usage Worker"]
    AuditQ --> AuditWorker["Audit Worker"]

    WebhookWorker --> DLQ["SQS DLQ<br/>failed-webhook-deliveries"]
```

이 구조의 장점은 느리거나 실패 가능성이 높은 consumer를 분리할 수 있다는 점이다.

- detection worker가 실패해도 API 요청 thread를 오래 점유하지 않는다.
- webhook delivery 실패가 usage 집계를 막지 않는다.
- usage 집계 실패가 webhook delivery를 막지 않는다.
- 각 queue마다 retry 정책과 dead-letter queue를 따로 둘 수 있다.

## SQS/SNS vs Kafka vs RabbitMQ

| 선택지 | 적합한 용도 | 장점 | 단점 |
| --- | --- | --- | --- |
| SQS | 작업 queue, retry가 필요한 job, webhook delivery queue | AWS 운영 부담이 낮음, visibility timeout, DLQ, IAM 연동, ECS/Lambda 연동이 쉬움 | AWS 종속성, event replay에는 덜 자연스러움, 강한 순서 보장은 FIFO 설계 필요 |
| SNS | SQS, Lambda, HTTP target으로 pub/sub fan-out | 단순 event broadcast에 적합, SQS와 조합이 좋음, 운영 부담 낮음 | 그 자체로 durable event log는 아님, event streaming 기능은 제한적 |
| Kafka | 대량 event stream, replay, analytics, 여러 consumer group | durable event log, replay, partitioning, streaming ecosystem이 강함 | 운영 난이도와 비용이 큼, 단순 retry queue에는 과함, schema/offset/partition 설계 부담 |
| RabbitMQ | broker routing, work queue, exchange 기반 routing | routing model이 유연함, Spring AMQP와 궁합 좋음, 로컬 개발이 쉬움, cloud-agnostic | managed를 쓰지 않으면 broker 운영 부담, Kafka보다 replay story가 약함, AWS에서는 SQS/SNS보다 native 이점이 작음 |

## 선택 기준

```mermaid
flowchart TD
    A{"AWS가 주 배포 환경인가?"}
    A -->|"Yes"| B{"대규모 replay 가능한 event stream이 필요한가?"}
    A -->|"No"| C{"broker routing이 필요한가, event streaming이 필요한가?"}

    B -->|"No"| D["SQS + SNS 사용"]
    B -->|"Yes"| E["Kafka 또는 AWS MSK 고려"]

    C -->|"routing과 work queue 중심"| F["RabbitMQ 고려"]
    C -->|"replay 가능한 stream과 analytics 중심"| G["Kafka 고려"]
    C -->|"운영 부담 최소화"| H["managed queue/pub-sub 서비스 사용"]
```

RealIllust 기준 추천은 다음과 같다.

1. transactional domain behavior는 PostgreSQL과 application service로 시작한다.
2. inspection 처리가 비동기가 되는 시점에 이미지 검사 작업용 SQS를 추가한다.
3. inspection 완료 event를 webhook, usage, audit consumer가 독립적으로 받아야 할 때 SNS + SQS fan-out을 추가한다.
4. event replay, analytics pipeline, 매우 큰 event stream 처리가 명확한 제품 요구사항이 되기 전까지 Kafka는 미룬다.
5. cloud independence나 복잡한 broker-side routing이 AWS managed 운영성보다 중요해지기 전까지 RabbitMQ는 미룬다.

## 구현 순서

```mermaid
flowchart TD
    A["현재 Auth / Organization / API Key"] --> B["InspectionRequest + InspectionResult"]
    B --> C["DetectionPolicy"]
    C --> D["UsageCounter + quota checks"]
    D --> E["WebhookEndpoint"]
    E --> F["WebhookEvent + WebhookDelivery"]
    F --> G["SQS image detection queue"]
    G --> H["SNS inspection-events fan-out"]
    H --> I["SQS webhook and usage queues"]
    I --> J["DLQ, runbooks, metrics, dashboard"]
```

처음으로 의미 있는 메시징 경계는 기본 organization/API key CRUD가 아니라 `Image Detection -> Webhook/Metering` 구간이다.

## 남은 설계 결정

- 이미지 파일을 URL, multipart upload, object storage key 중 어떤 형태로 받을지.
- `InspectionResult`를 `InspectionRequest`와 계속 1:1로 둘지, 여러 model run을 지원할지.
- 사용량을 요청 접수 시점, worker 완료 시점, billable 성공 완료 시점 중 언제 증가시킬지.
- webhook endpoint secret을 암호화할지, 해시만 저장할지, managed secret service를 사용할지.
- rate limit을 PostgreSQL에서 시작할지, 바로 Redis로 갈지.

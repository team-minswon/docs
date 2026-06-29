# Web User and Developer API Flow

이 문서는 RealIllust Open API를 사용하는 흐름을 웹 사용자 관점과 개발자 관점으로 나눠 정리한다. 상세한 API 플랫폼 아키텍처는 `docs/architecture/오픈-API-플랫폼-아키텍처.md`, webhook 발행/재시도 구조는 `docs/architecture/웹훅-발행-전송-아키텍처.md`, image detection rate limit 정책은 `docs/architecture/이미지-detection-rate-limit-아키텍처.md`, 사용량과 quota 원장은 `docs/architecture/사용량-체크-쿼터-레이트리밋-아키텍처.md`를 기준으로 한다.

핵심 구분은 다음과 같다.

- 웹 사용자는 브라우저에서 로그인하고 조직, 프로젝트, API key, webhook endpoint, 사용량을 관리한다.
- 개발자는 고객 서버에서 API key를 사용해 이미지 asset을 만들고 detection job을 요청한다.
- RealIllust API는 브라우저 세션 인증과 외부 API key 인증을 분리한다.
- 결과 수신은 polling과 webhook을 모두 지원하되, 제품 계약은 job 기반으로 유지한다.

## End-to-End Flow

```mermaid
flowchart TD
    User["웹 사용자<br/>Owner / Admin"] --> Web["RealIllust Web Dashboard"]
    Web -->|"Google OAuth / HttpOnly cookie"| API["RealIllust API Server"]

    API --> Org["Organization / Project 관리"]
    API --> Key["API Key 발급<br/>원문 1회 노출"]
    API --> WebhookConfig["Webhook Endpoint 등록"]
    API --> UsageView["Usage / Billing 조회"]

    Key --> Dev["개발자"]
    WebhookConfig --> Dev

    Dev --> CustomerServer["고객 서버 / 백엔드"]
    CustomerServer -->|"Authorization: Bearer sk_live_..."| PublicAPI["Public Open API"]

    PublicAPI --> Asset["POST /v1/assets<br/>uploadUrl 발급"]
    Asset --> Storage[("Object Storage")]
    CustomerServer -->|"PUT image binary"| Storage

    PublicAPI --> Detection["POST /v1/detections (with Header)<br/>or PUT /v1/detections/{detectionId} (with Path ID)"]
    Detection --> Queue[("Detection Queue")]
    Queue --> Worker["AI Detection Worker"]
    Worker --> Storage
    Worker --> Result[("Detection Result")]

    Result --> Usage[("Usage Event")]
    Result --> Webhook["Webhook Dispatcher"]
    Webhook -->|"HMAC signed event"| CustomerWebhook["고객 Webhook URL"]

    CustomerServer -->|"GET /v1/detections/{id}"| PublicAPI
    PublicAPI --> Result
```

## Roles and Responsibility

| 주체 | 인증 방식 | 주요 행동 | 소유하는 정보 |
| --- | --- | --- | --- |
| 웹 사용자 | OAuth 로그인 후 HttpOnly cookie session | 조직 생성, 프로젝트 설정, API key 발급, webhook 등록, 사용량 확인 | 계정, 조직 멤버십, 결제/권한 |
| 개발자 | 웹 사용자가 전달한 API key 또는 대시보드 권한 | 서버 코드에 API 연동, idempotency 처리, webhook 검증 | API key suffix, endpoint URL, integration 코드 |
| 고객 서버 | Bearer API key | asset 생성, 이미지 업로드, detection 요청, 결과 조회 | 원본 이미지, request id, detection id |
| RealIllust API | 내부 인증/인가 | key 검증, quota 확인, job 생성, 결과 저장, usage 기록 | secret hash, detection 상태, usage event |
| AI Worker | 내부 service credential | 이미지 읽기, 모델 실행, 결과 저장 | 모델 출력, 처리 실패 원인 |

## Web Dashboard Setup Flow

웹 대시보드는 API를 호출하기 위한 운영 준비 공간이다. 브라우저 세션은 사용자 인증에만 쓰이고, 외부 고객 서버가 호출하는 Public API에는 전달되지 않는다.

```mermaid
sequenceDiagram
    autonumber
    actor User as 웹 사용자
    participant Web as Next.js Dashboard
    participant API as RealIllust API Server
    participant DB as PostgreSQL

    User->>Web: Google 로그인
    Web->>API: OAuth authorize / callback
    API->>DB: user, account, session 저장
    API-->>Web: Set-Cookie access_token, refresh_token

    User->>Web: 조직 또는 프로젝트 선택
    Web->>API: GET /v1/organizations/me (cookie)
    API-->>Web: organization, role, entitlement

    User->>Web: API key 생성
    Web->>API: POST /v1/projects/{projectId}/api-keys (cookie)
    API->>DB: secret hash, suffix, scope 저장
    API-->>Web: sk_live_... 원문 1회 반환

    User->>Web: Webhook endpoint 등록
    Web->>API: POST /v1/webhook-endpoints (cookie)
    API->>DB: URL, event types, signing secret 저장
    API-->>Web: endpoint id, signing secret 원문 1회 반환

    User->>User: API key와 webhook secret을 개발자/서버 환경변수에 전달
```

## Developer Integration Flow

개발자 관점의 최소 성공 경로는 `asset 생성 -> 이미지 업로드 -> detection 요청 -> 결과 수신`이다. 비용이 발생하는 detection 요청에는 idempotency key를 붙인다.

```mermaid
sequenceDiagram
    autonumber
    participant Dev as 개발자
    participant App as 고객 서버
    participant API as RealIllust Public API
    participant Storage as Object Storage
    participant Q as Detection Queue
    participant Worker as AI Worker
    participant WH as Webhook Dispatcher

    Dev->>App: REALILLUST_API_KEY, WEBHOOK_SECRET 설정

    App->>API: POST /v1/assets<br/>Authorization: Bearer sk_live_...
    API-->>App: assetId, uploadUrl, expiresAt
    App->>Storage: PUT image binary
    Storage-->>App: 200 OK

    App->>API: POST /v1/detections (with Header) or PUT /v1/detections/{detectionId}<br/>assetId
    API->>API: API key 인증, project 권한, quota, 멱등성 검증
    API->>Q: detection job enqueue
    API-->>App: 202 Accepted<br/>detectionId, status=queued

    Worker->>Q: job consume
    Worker->>Storage: 이미지 읽기
    Worker->>Worker: AI detection model 실행
    Worker->>API: 결과 저장, usage event 생성

    WH->>App: POST /webhooks/realillust<br/>X-RealIllust-Signature
    App->>App: raw body + timestamp로 HMAC 검증
    App-->>WH: 2xx OK

    App->>API: GET /v1/detections/{detectionId}
    API-->>App: status=succeeded, result
```

## Authentication Boundary

브라우저 인증과 Public API 인증은 같은 API 서버를 통과할 수 있지만, 보안 경계는 다르게 둔다.

```mermaid
flowchart LR
    subgraph BrowserAuth["웹 대시보드 인증"]
        Browser["Browser"] -->|"HttpOnly Cookie"| SessionFilter["Session / JWT Cookie Auth"]
        SessionFilter --> UserPrincipal["User Principal"]
        UserPrincipal --> DashboardAPI["Dashboard API"]
    end

    subgraph ApiKeyAuth["Public API 인증"]
        CustomerServer["Customer Server"] -->|"Bearer API Key"| ApiKeyFilter["API Key Auth"]
        ApiKeyFilter --> ApiPrincipal["API Principal<br/>organizationId, projectId, keyId, scopes"]
        ApiPrincipal --> OpenAPI["Open API<br/>assets, detections, usage"]
    end

    DashboardAPI --> AdminActions["key 발급, webhook 설정, usage 조회"]
    OpenAPI --> RuntimeActions["asset 업로드, detection 생성, 결과 조회"]
```

브라우저 cookie는 고객 서버에 전달하지 않는다. 고객 서버는 API key만 사용하고, API key 원문은 생성 시 한 번만 보여준 뒤 서버 환경변수나 secret manager에 저장하는 것을 전제로 한다.

## Runtime Decision Flow

`POST /v1/detections`의 rate limit은 단순 요청 수만 보지 않는다. 상세 정책은 `docs/architecture/이미지-detection-rate-limit-아키텍처.md`를 기준으로 하며, runtime gate에서는 request rate, monthly quota reservation, project별 in-flight detection 수를 함께 검사한다.

```mermaid
flowchart TD
    Start["POST /v1/detections<br/>or PUT /v1/detections/{detectionId}"] --> Auth{"API key 유효?"}
    Auth -->|"No"| InvalidKey["401 INVALID_API_KEY"]
    Auth -->|"Yes"| Scope{"scope / project 권한 OK?"}
    Scope -->|"No"| Denied["403 PERMISSION_DENIED"]
    Scope -->|"Yes"| Quota{"quota / rate limit OK?"}
    Quota -->|"No"| Limited["429 RATE_LIMIT_EXCEEDED"]
    Quota -->|"Yes"| Idem{"멱등 키 확인"}
    Idem -->|"없음(Header/Path 모두 무효)"| BadRequest["400 INVALID_REQUEST"]
    Idem -->|"기존 key + 다른 body"| Conflict["409 IDEMPOTENCY_CONFLICT"]
    Idem -->|"기존 key + 같은 body"| Existing["기존 detection 응답 반환"]
    Idem -->|"신규"| Create["detection 생성<br/>status=queued"]
    Create --> Enqueue["job enqueue"]
    Enqueue --> Accepted["202 Accepted<br/>detectionId 반환"]
```

## Result Delivery Flow

결과 수신은 두 경로를 동시에 지원한다. 고객 서버는 webhook을 기본 수신 경로로 두되, 장애나 재전송 확인을 위해 `GET /v1/detections/{id}` polling을 사용할 수 있다.

```mermaid
flowchart TD
    Result["Detection result saved"] --> Event["detection.succeeded / detection.failed event"]
    Event --> Usage["usage_events append-only 저장"]
    Event --> Delivery["webhook_delivery 생성"]
    Delivery --> Send["고객 endpoint로 HMAC signed POST"]
    Send --> Response{"고객 응답"}
    Response -->|"2xx"| Delivered["delivered"]
    Response -->|"429 / 5xx / timeout"| Retry["backoff 후 retry"]
    Response -->|"4xx permanent"| Failed["failed"]
    Retry --> Send

    Result --> Polling["GET /v1/detections/{id}"]
    Polling --> ApiResponse["현재 status/result 반환"]
```

## Implementation Notes

- 웹 사용자의 session principal과 API key principal은 타입을 분리한다.
- API key는 `key_id`, `secret_key_hash`, `secret_suffix`, `revoked_at`, `last_used_at`, `scopes`를 가진다.
- `POST /v1/detections`는 idempotency key와 request hash를 저장해 중복 과금과 중복 GPU 실행을 막는다.
- image detection rate limit은 `request rate`, `in-flight detection`, `monthly quota reservation`을 분리해서 판단한다.
- usage는 access log가 아니라 append-only usage event로 남긴다.
- webhook secret은 HMAC 서명 생성이 필요하므로 단방향 hash가 아니라 암호화 저장이 필요하다.
- 대시보드에서 보이는 사용량은 usage event 또는 counter의 조회 표현이고, 외부 API 계약과 분리한다.

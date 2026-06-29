# Copyleaks API 아키텍처 및 상세 메커니즘 분석 보고서 (copyleaks-analysis.md)

이 문서는 Copyleaks REST API의 핵심 기술 메커니즘(인증 세션 모델, 지수 백오프 기반 호출 한도 관리, 동적/서버리스 웹훅 통합, 표준 오류 구조)을 분석 정리한 기술 보고서이다.

---

## 1. 통신 및 콘텐츠 제출 모델 (Overview & Submission)

Copyleaks API는 HTTPS 보안 채널 상에서 JSON 포맷(`Content-Type: application/json`)으로 상호작용한다. 비동기 작업에 최적화된 콘텐츠 제출 인터페이스를 가진다.

### 1.1 콘텐츠 제출 타입 (Payload Input Types)
Copyleaks는 미디어 및 도메인 요구사항에 따라 3가지 제출 타입을 구분하여 처리한다.
- **원시 텍스트 (Raw Text)**: JSON Request Body에 분석할 평문을 UTF-8 인코딩 문자열로 직접 적재하여 전송한다.
- **Base64 파일 인코딩 (Base64 Encoded File)**: PDF, DOCX, HWP 등 바이너리 문서를 Base64 문자열로 변환하여 JSON 페이로드에 포함한다. 이때 `filename` 속성에 전달된 확장자를 식별자로 활용하여 파서 엔진을 매핑한다.
- **공개 주소 (URL Crawling)**: 공개된 웹상의 문서 URL을 인풋으로 제공한다. Copyleaks 내부 크롤링 엔진이 타깃 URL에 접근하여 문서를 긁어온 뒤 비동기로 분석 파이프라인에 주입한다.

```mermaid
flowchart TD
    Start([요청 인입]) --> Mode{샌드박스 여부}
    Mode -->|is_sandbox = true| Mock[Mock 결과 생성]
    Mode -->|is_sandbox = false| Type{제출 타입}
    Type -->|Raw Text| ProcessText[텍스트 파싱]
    Type -->|Base64 File| ProcessBase64[파일 디코딩 및 식별]
    Type -->|URL Crawling| Crawl[웹 크롤러 다운로드]
    ProcessText & ProcessBase64 & Crawl --> Engine[분석 엔진 처리]
    Engine --> Webhook[완료 웹훅 발송]
    Mock --> Webhook
```

### 1.2 샌드박스 모드 (Sandbox Mode)
API 통합 및 기능 검증 단계를 위해 `"sandbox": true` 플래그를 지원한다.
- 샌드박스 상태로 인입된 요청은 **분석 크레딧(과금)을 차단**하고, 내부 GPU/CPU 스캔 모듈을 바이패스한다.
- 대신 실제 분석이 성공한 것처럼 구조화된 모조 데이터(Mock Response)를 응답하고 웹훅을 정상 발송함으로써 개발 단계의 테스트 사이클을 앞당긴다.

### 1.3 멱등성 및 식별자 (Idempotency & Scan ID)
Copyleaks는 대다수 결제/결과 연동 API에서 널리 쓰이는 `Idempotency-Key` HTTP 헤더 방식 대신, 클라이언트가 직접 고유 식별자인 **`scanId`를 생성하여 URI 경로 파라미터(Path Parameter)로 전달**하는 방식을 사용한다.
- **예시 엔드포인트**:
  - `PUT /v3/scans/submit/file/{scanId}`
  - `POST /v1/ai-image-detector/{scanId}/check`
- **역할 및 멱등성 보장**:
  - 이 `scanId`는 3~36자 범위의 고유 식별자(예: UUID 또는 데이터베이스 PK 연계 문자열)로 전달되며, 서버 데이터베이스 수준의 Unique 제약 조건을 통해 동일 ID의 중복 제출을 원천 차단한다.
  - 이를 통해 네트워크 실패나 재시도 시 크레딧(과금)이 중복 차감되거나 연산이 중복으로 시작되는 문제를 원활하게 방어한다.

---

## 2. 2단계 인증 및 토큰 캐싱 (Authentication Model)

Copyleaks는 노출 빈도가 높은 리소스 API 상에서 영구 API Key가 직접 전송되지 않도록 **2단계 인증 메커니즘(Two-part Authentication)**을 강제한다.

```mermaid
sequenceDiagram
    autonumber
    actor Client as 고객 애플리케이션
    participant Auth as Copyleaks 인증 서버
    participant Resource as Copyleaks 리소스 서버

    Client->>Auth: POST /v3/account/login/api (Email & API Key)
    Note over Auth: 로그인 속도 한도 체크 (15분당 12회)
    Auth-->>Client: access_token 발급 (48시간 유효 JWT)
    Note over Client: 로컬 캐시/Redis에 토큰 저장
    Client->>Resource: API 요청 (Bearer access_token 헤더 제공)
    Resource->>Resource: JWT 자체 서명 검증 (Stateless)
    Resource-->>Client: 202 Accepted (작업 접수 완료)
```

### 2.1 토큰 갱신 프로토콜
1. **토큰 교환 엔드포인트**: `POST https://id.copyleaks.com/v3/account/login/api`
2. **필수 페이로드**: 가입 이메일(`email`) 및 API Dashboard에서 생성한 128비트 UUID 포맷의 API Key(`key`)
3. **요율 제한 및 차단**:
   - 로그인 엔드포인트는 비인가 세션 공격을 차단하기 위해 **15분당 최대 12회**로 호출이 대단히 엄격히 제한된다.
   - 따라서 API를 호출할 때마다 매번 로그인을 호출하는 설계는 API 차단(429 Block)을 유발하므로 절대 금지된다.

### 2.2 클라이언트 캐싱 베스트 프랙티스
- 발급되는 JWT Access Token의 유효 수명은 **48시간**이다.
- 클라이언트는 획득한 JWT 토큰을 메모리, Redis, 로컬 캐시 스토어에 보존하고 만료 시간 직전(예: 만료 1시간 전)까지 모든 후속 API의 `Authorization: Bearer <token>` 헤더로 재사용해야 한다.

---

## 3. 요율 한도 보호 및 대기열 전략 (Rate Limit Management)

시스템 전체의 안정성 및 인프라 과부하 차단을 위해 엄격한 다계층 호출 제어를 수행한다.

### 3.1 세부 한도 명세 (Rate Limits)
- **기본 시스템 제한**: 계정당 **초당 10회 (10 requests per second)**로 제한된다.
- **분당 가이드라인**: 계정당 안정적인 최대 인입 용량은 분당 300개의 스캔 요청(부속 API 호출 포함 시 분당 600회)으로 가이드된다.
- **엔드포인트별 고도 차단**:
  - `Login API`: 15분당 12회
  - `Export PDF/Report API`: 분당 10회
  - `AI Image Detector Check API`: 15분당 900회

### 3.2 429 Too Many Requests 대응 프로세스
1. **지수 백오프 (Exponential Backoff with Jitter)**:
   - 429 응답 수신 시 무작정 재시도하면 서버 측 블록 강도가 높아진다.
   - 재시도 주기를 지수 배수 형태로 증가시키며(`Delay = BaseDelay * 2^attempt`), 여기에 난수 버퍼(Jitter)를 섞어 분산 재호출해야 한다.
2. **클라이언트 측 속도 제한 버퍼 (Client Queue)**:
   - 스캔 요청량이 버스트하게 치솟을 경우 즉시 API로 방출하지 않고, 클라이언트 내부 큐(Queue)에 적재한 뒤 분당 300회 미만으로 요청 속도(Throttling)를 스무딩(Smoothing)하여 흘려보내는 처리를 강력히 권장한다.

```mermaid
flowchart TD
    Request[API 요청 송출] --> Response{HTTP Status?}
    Response -->|2xx Succeeded| Done([성공 완료])
    Response -->|429 Rate Limit| Wait[지수 백오프 대기 시간 계산]
    Wait --> Backoff[BaseDelay * 2^attempt + Jitter 대기]
    Backoff --> RetryAttempt{최대 재시도 횟수 초과?}
    RetryAttempt -->|No| Request
    RetryAttempt -->|Yes| Fail([최종 에러 반환])
    Response -->|기타 에러| Fail
```

---

## 4. 웹훅 발송 아키텍처 (Asynchronous Webhooks)

스캔 검출, 분석 작업은 무거운 GPU/CPU 파이프라인을 타므로 **비동기 접수(Async Acceptance)** 후 결과 완료 웹훅(Webhook Push) 방식으로 완결된다.

### 4.1 `{STATUS}` 동적 경로 라우팅
웹훅 수신 URL 설정 시 `{STATUS}` 포맷 토큰을 주입할 수 있는 유연성을 제공한다.
- **치환 구조**: `https://client.com/webhooks/{STATUS}/scans` 형태로 웹훅 주소를 제공하면, 발송 엔진이 런타임에 이 토큰을 `completed`, `error`, `credits-checked` 등으로 동적 변환하여 전송한다.
- **장점**: 클라이언트 게이트웨이(예: Nginx, Spring Gateway) 및 컨트롤러 레벨에서 URI 패턴에 따라 수신 라우팅 및 전담 리스너 클래스를 물리적으로 격리하여 코딩할 수 있다.

### 4.2 수신 신뢰 검증 장치 (Webhook Security)
공개 인터넷 상에 노출된 웹훅 수신 엔드포인트를 보호하기 위해 3중 검증 체계를 제공한다.
1. **developerPayload 에코**: 스캔 요청 시 전달한 임의 문자열(고객 내부 식별 정보)을 웹훅 응답 본문에 그대로 반환하여 위변조 탐지 및 매핑에 활용하도록 돕는다.
2. **사용자 정의 인증 헤더 (Custom Headers)**: 웹훅 구독 등록 시 고유 Bearer 보안 토큰 등을 커스텀 헤더에 세팅하여, 웹훅 전송 시 항상 포함시켜 보내어 수신 시 토큰 매칭 여부로 필터링한다.
3. **HTTPS 클라이언트 인증서 및 고정 IP 대역**: 엔터프라이즈 레벨 통합 시 쌍방향 TLS(mTLS)를 구현하기 위한 클라이언트 인증서 적용을 허용하고, 고정된 발송 IP 대역을 방화벽 화이트리스트에 추가할 수 있도록 지원한다.

### 4.3 서버리스 스토리지 직송 (Direct-to-Storage Target)
클라이언트가 웹훅 수신용 API 서버를 직접 운영하는 리소스 부담을 줄여주는 **클라우드 스토리지 직배송 아키텍처**를 제공한다.

```mermaid
sequenceDiagram
    autonumber
    participant Webhook as Copyleaks 웹훅 엔진
    participant Cloud as Cloud Storage (S3/GCS/Azure)

    Webhook->>Cloud: HTTP PUT /bucket/object (Signed URL)
    Note over Webhook: 결과 JSON 또는 PDF 오브젝트 직접 전송
    Cloud-->>Webhook: 200 OK (업로드 성공)
```

- **메커니즘**: 웹훅 타깃 주소 자체를 AWS S3, Google Cloud Storage, Azure Blob Storage의 **서명된 URL(Signed URL / Shared Access Signature)**로 설정한다.
- **동작**: 작업 성공 시 Copyleaks 웹훅 엔진이 파일 저장소가 기대하는 HTTP Verb(`PUT` 또는 `POST`)와 인증 헤더를 활용해 저장소 버킷으로 직접 오브젝트를 쓰기 수행한다. 클라이언트는 파일 전송 및 스트리밍을 위한 웹서버 인프라를 전혀 구축할 필요가 없어진다 (Zero-Server Architecture).

### 4.4 신뢰성 전송 및 재시도 스펙
- **타임아웃 임계치**: 클라이언트 수신 엔드포인트는 호출 인입 시 **70초 이내**에 HTTP 200/202 응답을 반환해야 하며, 무거운 로직은 응답 이후 비동기 처리하도록 설계해야 한다.
- **17회 재처리 백오프**: 웹훅 전송 타임아웃 또는 5xx 계열 장애 발생 시, **최대 17회**에 걸쳐 점진적으로 확장되는 지수 대기 간격으로 자동 재시도를 수행한다.
- **멱등성 설계 (Idempotency)**: 재시도로 인해 클라이언트에 동일 이벤트가 두 번 이상 중복 배달(At-Least-Once Delivery)될 수 있으므로, 클라이언트는 `scanId` 또는 `developerPayload`를 PK로 활용하여 유일하게 처리하도록 설계해야 한다.

```mermaid
stateDiagram-v2
    [*] --> Pending : 웹훅 이벤트 생성
    Pending --> Sending : Dispatcher Claim
    Sending --> Delivered : HTTP 2xx 수신 (성공)
    Sending --> RetryScheduled : HTTP 5xx 또는 Timeout (실패)
    RetryScheduled --> Sending : 지수 백오프 대기 시간 경과 (재시도)
    RetryScheduled --> Failed : 17회 재시도 초과 (영구 실패)
    Sending --> Failed : HTTP 4xx (클라이언트 에러)
    Delivered --> [*]
    Failed --> [*]
```

---

## 5. 구조화된 에러 규격 (API Error Structure)

API 오류 상태를 단순히 HTTP 상태 코드로만 표현하지 않고, 구조화된 단일 JSON 규격으로 상세히 묘사하여 응답 신뢰도를 높인다.

### 5.1 공통 예외 페이로드 스키마
오류 발생 시 클라이언트는 예외 처리를 정밀화할 수 있도록 일련의 구조화된 상세 목록을 획득한다.

```json
{
  "error": {
    "type": "invalid_request_error",
    "id": "image_too_small",
    "code": 61,
    "message": "Image is too small. Please upload an image at least 200x200 pixels.",
    "url": "https://docs.copyleaks.com/using-the-apis/api-errors/#error-reference",
    "details": [
      {
        "param": "imageFile",
        "message": "Dimensions found: 150x120 pixels."
      }
    ]
  }
}
```

### 5.2 핵심 메타 속성 분석
- **`type` (에러 성격 대분류)**:
  - `invalid_request_error`: 클라이언트의 잘못된 페이로드 포맷, 규칙 누락.
  - `authentication_error`: API 키 문제, 누적 로그인 오류, 만료된 세션 토큰.
  - `payment_error`: 크레딧 잔액 부족, 결제 대금 미납, 라이선스 플랜 초과.
  - `api_error`: Copyleaks 플랫폼 내부 일시적 다운, DB 타임아웃, 점검 모드.
- **`id` (기계 친화적 코드)**: 예외 발생 원인을 명시하는 `snake_case` 형태의 영문 식별자로, 프론트엔드 다국어 번역 키나 비즈니스 분기 조건문으로 활용 가능하다.
- **`code` (에러 일련번호)**: 에러 데이터베이스 상의 고유 식별 번호 (1번부터 64번 이상까지 1:1 매핑).
- **`details` (상세 검증 예외 목록)**: 폼 필드나 JSON 파라미터가 유효성 검증을 통과하지 못한 경우, 어떤 파라미터(`param`)가 왜 거절되었는지 배열 형태로 개별 제공하여 클라이언트가 폼 에러로 렌더링하기 편리한 구조를 제공한다.

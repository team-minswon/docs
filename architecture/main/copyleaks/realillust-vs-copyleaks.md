# Copyleaks 아키텍처 비교 및 RealIllust 적용 설계 보고서 (realillust-vs-copyleaks.md)

이 문서는 Copyleaks API의 설계 사상을 분석하고, 이를 RealIllust의 Open API 플랫폼 아키텍처(AS-IS)와 정밀 비교하여 보완/개선한 최종 통합 아키텍처 설계 제안(TO-BE)을 기술한다.

## 관련 아키텍처 문서
- [인증-인가-흐름.md](file:///Users/kms/Desktop/realillust/docs/auth/인증-인가-흐름.md)
- [Quota-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/Quota-아키텍처.md)
- [Rate-Limit-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/Rate-Limit-아키텍처.md)
- [Webhook-아키텍처.md](file:///Users/kms/Desktop/realillust/docs/architecture/main/Webhook-아키텍처.md)

---

## 1. 아키텍처 핵심 비교 분석

RealIllust Open API 아키텍처(AS-IS)와 Copyleaks 방식의 차이점을 파악하고, 이를 바탕으로 플랫폼 보안 및 확장 성능을 보완하기 위한 적용 설계 방안(TO-BE)을 정의한다.

| 아키텍처 차원 | Copyleaks 설계 사상 | RealIllust 제안 방식 (AS-IS) | 개선 및 적용 방안 (TO-BE) |
| :--- | :--- | :--- | :--- |
| **인증 모델 (Authentication)** | API Key로 JWT Access Token을 발급받아 캐싱해 사용 (Stateless 인가) | API Key 직접 송출 및 게이트 동기 검증 방식 (`Bearer sk_live_...`) | **하이브리드 인증 모델 도입**<br/>- 기본: API Key 게이트웨이 동기 검증<br/>- 대용량 트래픽 노드: API Key 기반 24~48h 유효 JWT 발급 및 자체 서명 검증 |
| **호출 제어 (Rate & Concurrency Limit)** | 계정당 초당 호출 수(Default 10 rps) 제어 및 클라이언트 자체 큐잉 권장 | 분당 호출 수(60 rpm) 및 **동시 처리 수(in-flight limit)** 제어 | **동시성 및 버스트 이중 차단**<br/>- GPU 자원 보호용 `max_in_flight` 제한 유지<br/>- 순간 폭주(Burst) 방어용 Redis 초당 한도(rps) 레이어 추가 |
| **비동기 웹훅 (Webhooks)** | - `{STATUS}` dynamic URL 치환<br/>- `developerPayload` 에코백<br/>- 스토리지 직송 (S3/GCS direct PUT)<br/>- 17회 exponential backoff 재시도 | - 고정 URL 발송<br/>- 내부 DB 매핑 키 위주 식별<br/>- API 서버 거쳐 저장소 저장<br/>- 5회 백오프 재시도 | **비동기 통보 고도화**<br/>- `{status}` 템플릿 토큰 치환 지원<br/>- `developerPayload` 파라미터 에코백 구현<br/>- Signed URL 기반 고객 스토리지 직송 설계<br/>- 백오프 재시도 주기 연장 (17회 수용) |
| **오류 스펙 (Errors)** | 대분류(`type`), 기계식별 코드(`id`), 정수 코드(`code`), 검증 세부정보(`details`) 구조화 | 단순 에러 코드 및 텍스트 응답 | **표준화된 에러 JSON 스펙 적용**<br/>- 파라미터 필드 검증 예외 배열(`details`) 스펙 표준화 |
| **테스트 유연성 (Testing)** | `"sandbox": true` 요청 시 과금 없이 모조 웹훅 발송 | 별도 Sandbox 정책 부재 | **샌드박스 탐지 프로토콜 설계**<br/>- 크레딧 차감 없이 샌드박스 분석 및 웹훅 목업 지원 |

---

## 2. 영역별 상세 적용 설계 (TO-BE Specification)

### 2.1 인증 세션 아키텍처 (Authentication)

#### [개선 배경]
기존 RealIllust의 Open API는 매 호출마다 `Authorization: Bearer sk_live_...` 헤더를 통해 들어오는 API Key를 API Gateway가 DB(또는 Redis)에서 읽어 권한을 조회한다. 이는 초당 수백~수천 회의 버스트 호출이 발생하는 실시간 이미지 탐지 트래픽 환경에서 데이터베이스 I/O 병목을 유발한다.

#### [적용 설계]
대용량 트래픽을 송출하는 파트너 개발사나 엔터프라이즈 노드에 대해 **토큰 교환 프로토콜**을 적용한다.

```mermaid
sequenceDiagram
    autonumber
    participant Client as Partner App Server
    participant Gateway as API Gateway
    participant Auth as Authorization Service
    participant DB as PostgreSQL
    participant Resource as Image Detection API

    Note over Client, Auth: Step 1: JWT Access Token 발급 및 클라이언트 캐싱
    Client->>Gateway: POST /api/v1/auth/token (With API Key & Email)
    Note over Gateway: 토큰 발급 엔드포인트 자체 속도 제어 (15m당 12회)
    Gateway->>Auth: API Key 검증
    Auth->>DB: API Key 활성 상태 및 Subscription 검증
    Auth-->>Gateway: 검증 통과 및 서명용 메타데이터
    Gateway-->>Client: Access Token 응답 (JWT, 24시간 유효)

    Note over Client, Resource: Step 2: JWT를 사용한 Stateless API 요청
    Client->>Gateway: POST /api/v1/detections (Authorization: Bearer <JWT>)
    Note over Gateway: API Gateway는 외부 DB 조회 없이<br/>JWT의 서명(Signature)만 복호화하여 유효성 즉시 검증
    Gateway->>Resource: 탐지 작업 분배 (Decoded OrgId, Plan 포함)
    Resource-->>Client: 202 Accepted (status=queued)
```

- **토큰 발급 한도 통제**: `/api/v1/auth/token`에 15분당 12회 한도를 걸어 무차별 대입 공격을 차단하고, 강제로 캐싱하여 사용하도록 유도한다.
- **적용 효과**: 리소스 API 호출 시 데이터베이스로 뻗어 나가는 인증 조회 오버헤드를 0에 수렴시킨다.

---

### 2.2 호출 속도 및 자원 점유 차단 (Rate & Concurrency Limit)

#### [개선 배경]
이미지 탐지(Image Detection) 작업은 고비용의 GPU 및 딥러닝 연산 대기열(Worker Queue)을 수반한다. 단순 초당/분당 요청 횟수 제어(Rate Limit)만으로는 큐에 누적되는 물리적인 연산 부하를 제어할 수 없다.

#### [적용 설계]
Copyleaks의 대량 버스트 보호와 우리의 GPU 자원 통제 사상을 결합하여 **이중 요율 제한 모델**을 정립한다.

1. ** 순간 버스트 방어 (Redis Token Bucket)**:
   - Redis를 활용하여 **초당 최대 10회(10 rps)**의 순간 속도 한도를 게이트웨이 초입에서 칼같이 잘라낸다.
   - 초과 요청은 `429 Too Many Requests`로 반려하여 백엔드 애플리케이션 및 GPU 큐가 한꺼번에 무너지는 현상을 제어한다.
2. **동시 작업 처리 한도 (Concurrent In-flight Limit)**:
   - 각 프로젝트/구독 요금제별로 동시에 돌아갈 수 있는 분석 개수(in-flight job)를 엄격히 제한한다. (예: 프리 티어는 동시 2개, 프로 티어는 동시 50개)
   - 이 한도는 PostgreSQL의 `usage_counters.reserved_count`와 Redis 분산 락/카운터를 활용해 검사하며, 동시성 초과 시 `429` 에러 코드 `DETECTION_CONCURRENCY_EXCEEDED`를 명확히 회신한다.

---

### 2.3 지능형 웹훅 알림 체계 (Webhooks)

Copyleaks의 강점을 반영하여 개발자 친화적이면서 대용량 처리가 가능한 웹훅 시스템을 설계한다.

#### 1) `{status}` 토큰 매핑 및 URL 바인딩
- **사양**: 웹훅 엔드포인트 URL에 `{status}` 식별자를 허용한다.
  - 예: `https://my-service.com/hooks/realillust/{status}`
- **수행**: 분석 성공 시 `{status}`를 `succeeded`로 치환하고, 분석 실패 시 `failed`로 자동 교체하여 `POST` 요청을 쏜다.
- **효과**: 클라이언트가 단일 엔드포인트 내에서 JSON 파싱 분기 코드를 만들 필요 없이 웹 라우터 단에서 처리를 분기할 수 있다.

#### 2) `developerPayload` 매칭용 값 전송
- **사양**: `POST /api/v1/detections` 요청 본문에 `developerPayload` 필드를 포함할 수 있도록 명세를 추가한다.
- **수행**: 분석 완료 후 발송하는 웹훅 JSON 본문에 이 값을 그대로 돌려준다 (Echo-back).
- **효과**: 비동기 콜백을 받았을 때 고객사가 별도 매핑 테이블을 조회하는 비용 없이 즉시 자체 작업 레코드(예: 결제 ID, 유저 시퀀스)를 찾아 매칭할 수 있다.

#### 3) 서버리스 클라우드 스토리지 직송 (Storage Direct PUT)
- **사양**: 결과 JSON 및 탐지 처리된 이미지를 클라이언트가 구축한 임시 서버를 거쳐 보존하지 않고, **클라이언트의 S3/GCS 버킷으로 직접 다이렉트 업로드**하도록 지원한다.

```mermaid
sequenceDiagram
    autonumber
    participant Webhook as Webhook Dispatcher
    participant Storage as 고객사 클라우드 버킷 (S3/GCS)

    Webhook->>Storage: HTTP PUT /detection-result.json (Signed URL)
    Note over Webhook: HTTP PUT을 통해 결과 파일 직접 전송
    Storage-->>Webhook: 200 OK (스토리지 저장 완결)
```

- **설계**:
  - 고객은 작업 요청 시 `exportTarget` 오브젝트 하위에 S3/GCS의 Pre-signed URL을 실어 보낸다.
  - 탐지가 끝나면 Dispatcher는 API 서버 백그라운드 스레드에서 해당 서명된 주소로 `PUT` HTTP 요청을 전송하여 업로드를 완료한다.
  - 고객은 웹훅을 처리할 별도의 백엔드 인프라 서버 비용을 줄일 수 있어 비용 편의성이 대단히 증대된다.

#### 4) 재시도 정책 및 멱등성 락
- **최대 17회 백오프 스케줄링**: 
  - 일시적 수신 오류에 견고하게 대응하도록 재시도 횟수를 최대 17회(최대 24시간 범위)까지 확장한다.
  - 스케줄링 간격: 1초, 2초, 4초, 8초... 지수 백오프에 임의의 Jitter를 더해 계산한다.
- **샌드박스 테스트**: `"sandbox": true` 플래그가 들어온 작업은 실제 요금(크레딧) 과금 없이 즉시 임의의 탐지 완료 구조를 생성해 고객 웹훅으로 테스트용 가상 데이터를 송출해 준다.

---

### 2.4 공통 에러 페이로드 구조 (Error Standard)

기존의 단순한 에러 포맷에서 탈피하여 Copyleaks 형태의 계층화된 오류 스키마를 RealIllust Open API의 공통 예외 표준으로 삼는다.

```json
{
  "error": {
    "type": "invalid_request_error",
    "id": "image_quality_too_low",
    "code": 40008,
    "message": "The uploaded image quality is too low to process detection. Please ensure high contrast and adequate lighting.",
    "url": "https://docs.realillust.com/api/errors#40008",
    "details": [
      {
        "param": "imageFile",
        "message": "Image dynamic range contrast is below 20% threshold."
      }
    ]
  }
}
```

- `type`: 예외 대분류 카테고리 (`invalid_request_error`, `authentication_error`, `quota_error`, `api_error`)
- `id`: 기계 매핑용 `snake_case` 형태의 고유 예외 키
- `code`: 고객센터 대응용 5자리 정수 코드
- `details`: 파라미터별 세부 유효성 검증 실패 내역 배열

---

### 2.5 멱등성 및 식별자 제공 방식 (Idempotency & Job ID)

#### [개선 배경]
기존 RealIllust 아키텍처는 Stripe 방식의 `Idempotency-Key` HTTP 헤더를 통해 멱등성을 검사했다. 하지만 비동기 작업 통합 시, 개발사 서버는 임시로 작업 레코드를 DB에 만들고 API 응답으로 돌아오는 `detectionId`를 맵핑해야 하므로 상태 동기화 비용이 발생한다. Copyleaks는 클라이언트가 직접 고유 ID를 정해서 URL 경로로 전달함으로써 이를 완화한다.

#### [적용 설계]
RealIllust도 개발자가 식별 키를 직접 통제할 수 있도록 **하이브리드 멱등성 메커니즘**을 지원한다.

1. **Header-based Idempotency (기본형)**:
   - `POST /v1/detections` 호출과 함께 `Idempotency-Key: <UUID>` 헤더를 전송한다.
   - 서버는 이 키를 파싱해 멱등성 테이블에서 중복을 감지하고, 성공 시 새 `detectionId`를 동적으로 할당한다.
2. **Path-based Idempotency & Job ID (Copyleaks 방식 적용형)**:
   - `PUT /v1/detections/{detectionId}` 엔드포인트를 제공한다.
   - 개발사 서버는 직접 고유 UUID 형태의 `{detectionId}`를 생성하여 경로에 바인딩하여 호출한다.
   - 서버는 `{detectionId}` 값 자체를 **멱등성 고유 키(idempotency_key)이자 발급될 작업 ID(detection_id)로 함께 고정**하여 처리한다.
   - 만약 동일한 `{detectionId}`로 다시 요청이 인입될 경우, 멱등적으로 동일한 작업 조회 결과를 반환한다.

**이점:**
- 클라이언트는 비동기 웹훅을 수신할 때 호출 시점에 본인이 정의한 `{detectionId}`로 데이터를 찾을 수 있어, 작업 생성과 완료 시점 간의 비동기 매핑 상태 관리가 극도로 단순해진다.

---

## 3. 변경되는 데이터베이스 스키마 설계 (DDL Diffs)

위 개선안(샌드박스, developerPayload, 웹훅 전송 방식 확장)을 물리적으로 뒷받침하기 위해 확장할 데이터베이스 테이블의 변경 DDL 명세이다.

```sql
-- 1. 웹훅 엔드포인트 스토리지 직송 및 메소드 변형 지원을 위한 스키마 확장
ALTER TABLE webhook_endpoints ADD COLUMN http_method VARCHAR(10) DEFAULT 'POST'; -- POST / PUT 선택용
ALTER TABLE webhook_endpoints ADD COLUMN is_direct_upload BOOLEAN DEFAULT FALSE;   -- 스토리지 직송 여부

-- 2. 탐지 요청에 샌드박스 및 외부 개발자 페이로드 추적 컬럼 추가
ALTER TABLE detections ADD COLUMN is_sandbox BOOLEAN DEFAULT FALSE;
ALTER TABLE detections ADD COLUMN developer_payload VARCHAR(1000);

-- 3. 웹훅 발송 스케줄러 멱등성 및 추적 컬럼 확장
ALTER TABLE webhook_deliveries ADD COLUMN is_sandbox BOOLEAN DEFAULT FALSE;
ALTER TABLE webhook_deliveries ADD COLUMN developer_payload VARCHAR(1000);
```

---

## 4. 최종 아키텍처 흐름도 (Sandbox, Hybrid Idempotency & Storage Direct)

샌드박스 모드, 하이브리드 멱등 키 모델, 그리고 스토리지 직송 기능이 모두 통합된 RealIllust의 최종 비동기 처리 시퀀스 다이어그램이다.

```mermaid
sequenceDiagram
    autonumber
    participant C as Customer Server
    participant API as API Server
    participant Redis as Redis
    participant DB as PostgreSQL
    participant Worker as AI Worker / Mock Generator
    participant Storage as Amazon S3 / GCS
    participant Webhook as Webhook Dispatcher

    C->>API: POST /v1/detections (with Idempotency-Key) or PUT /v1/detections/{detectionId}
    API->>API: API Key 및 JWT 검증
    API->>Redis: Rate Limit & Concurrency check
    API->>DB: 멱등성 및 중복 요청 검증 (Existing same request?)
    API->>DB: usage_reservations 생성 (sandbox=true일 경우 크레딧 0개 예약)
    API-->>C: 202 Accepted (status=queued, return detectionId)

    alt is_sandbox == true
        API->>Worker: Mock 결과 생성 요청 (즉시 수행)
        Worker-->>API: Mock 분석 결과 반환
    else is_sandbox == false
        API->>Worker: 실 GPU 분석 작업 위임
        Worker-->>API: 실제 분석 결과 반환
    end

    API->>DB: usage_reservations commit / detection 결과 저장
    API->>DB: webhook_events 및 webhook_deliveries 생성

    alt 웹훅 목적지가 Cloud Storage Signed URL인 경우
        Webhook->>Storage: HTTP PUT result file directly to bucket
        Storage-->>Webhook: 200 OK
    else 일반 웹훅 서버 주소인 경우
        Webhook->>C: POST /webhooks/{status} (With developerPayload & HMAC Sign)
        C-->>Webhook: 200 OK
    end
    Webhook->>DB: webhook_attempts 기록 완료
```

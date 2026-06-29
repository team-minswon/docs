# realillust 인증/인가 아키텍처 문서 (Authentication & Authorization)

이 문서는 `realillust-server`와 `realillust-web` 간에 구현된 Google OAuth2 기반의 쿠키 인증 및 리프레시 토큰 회전(RTR, Refresh Token Rotation) 아키텍처를 상세히 기술합니다.

---

## 1. 아키텍처 개요 (Overview)

본 시스템은 클라이언트 측에 어떠한 토큰도 노출하지 않는 **보안 쿠키 기반의 Stateless 세션 인증** 구조를 채택하고 있습니다.

*   **Access Token**: JWT (JSON Web Token) 형식이며, 유효기간은 **30분**입니다.
*   **Refresh Token**: 데이터베이스 세션 테이블에 바인딩된 **Opaque Token** (32바이트 보안 랜덤 문자열) 형식이며, 유효기간은 **30일**입니다.
*   **쿠키 보안 설정**: 두 토큰 모두 브라우저 JavaScript에서 접근 불가능하도록 `HttpOnly` 속성을 사용하며, HTTPS 통신에만 전송되도록 `Secure` 속성을 적용합니다. 또한, CORS 및 CSRF 공격을 효과적으로 방어하기 위해 `SameSite=Lax` 구조로 전송됩니다.
*   **세션 회전 (Refresh Token Rotation)**: Access Token 만료로 인해 클라이언트가 토큰 갱신(`/api/v1/auth/refresh`)을 요청하면, 기존 Refresh Token을 검증한 뒤 **새로운 Refresh Token과 Access Token을 함께 발급(Set-Cookie)**하고 데이터베이스의 세션 정보를 업데이트(회전)합니다.

---

## 2. 인증/인가 흐름도 (Sequence & Flow Diagrams)

### 2.1 Google OAuth2 로그인 및 최초 토큰 발급 흐름

사용자가 구글 로그인을 진행하여 계정을 생성하거나 연동하고, 최종적으로 보안 쿠키를 발급받아 웹 애플리케이션에 로그인되는 과정입니다. 이 과정에서 CSRF 방지를 위한 `state` 검증과 로그인 완료 후 원래 머무르던 화면으로의 복귀를 위한 `returnTo` 경로 복원이 **임시 쿠키**를 통해 Stateless하게 처리됩니다.

#### 2.1.1 로그인 상세 시퀀스 다이어그램

```mermaid
sequenceDiagram
    autonumber
    actor User as 사용자
    participant Web as Next.js Web Client
    participant Server as Spring Boot API Server
    participant Google as Google OAuth API
    participant DB as PostgreSQL Database
    
    User->>Web: Google 로그인 버튼 클릭
    Web->>Server: GET /api/v1/auth/oauth2/authorize/google?returnTo={returnTo}
    Note over Server: 1. OAuth2AuthorizationRequest 생성 (내부에 state 포함)<br/>2. state를 Base64 직렬화하여 oauth2_auth_request 쿠키에 저장<br/>3. returnTo를 정규화하여 oauth2_return_to 쿠키에 저장 (HttpOnly, 180s)
    Server->>Google: Authorization Redirect (?client_id=...&state={state})
    Google->>User: 구글 로그인/동의 화면 제공
    User->>Google: 구글 인증 완료
    Google->>Server: Authorization Code & state 전달 (Redirect)<br/>/api/v1/auth/oauth2/callback/google?code=...&state={state}
    Note over Server: 1. 브라우저가 보낸 oauth2_auth_request 쿠키와 state 값 비교 검증<br/>2. oauth2_return_to 쿠키에서 복귀 경로 추출<br/>3. 임시 쿠키 삭제 (Max-Age=0)
    Server->>Google: Access Token 교환 요청
    Google->>Server: Access Token & 프로필 정보 반환
    
    Server->>DB: User / Account 조회 및 생성/업데이트
    Note over Server: 1. JWT Access Token 발급 (30m)<br/>2. Opaque Refresh Token 생성 (32B) & HmacSHA256 해싱
    Server->>DB: Session 엔티티 저장 (Hashed Refresh Token, IP, UserAgent)
    
    Note over Server: Set-Cookie: access_token (30m, HttpOnly, Secure, Lax)<br/>Set-Cookie: refresh_token (30d, HttpOnly, Secure, Lax)
    Server->>Web: Redirect to /auth/callback?returnTo={normalizedReturnTo}
    
    Note over Web: /auth/callback 마운트
    Web->>Server: GET /api/v1/users/me (With Cookies)
    Server->>Web: 200 OK (User 정보 반환)
    Web->>User: 로그인 완료 및 returnTo 경로로 이동
```

#### 2.1.2 OAuth2 임시 쿠키 및 State/returnTo 검증 흐름도

```mermaid
graph TD
    Start([사용자 Google 로그인 시도]) --> Req["GET /api/v1/auth/oauth2/authorize/google?returnTo=/dashboard"]
    Req --> CreateCookies{서버: OAuth2요청 생성}
    
    %% Cookie Save Phase
    CreateCookies -->|"1. OAuth2AuthorizationRequest 생성"| SaveStateCookie["oauth2_auth_request 쿠키 저장<br/>- state, client_id, scopes 포함<br/>- Base64 직렬화"]
    CreateCookies -->|"2. returnTo 검증 & 정규화"| SaveReturnToCookie["oauth2_return_to 쿠키 저장<br/>- returnTo=/dashboard<br/>- HttpOnly, Max-Age=180s"]
    
    SaveStateCookie & SaveReturnToCookie --> RedirectGoogle["사용자를 Google 인증 서버로 리다이렉트<br/>- queryParam: state=STATE_VAL"]
    
    %% Google Auth Phase
    RedirectGoogle --> GoogleAuth["사용자: 구글 아이디 로그인 및 동의"]
    GoogleAuth --> GoogleCallback["Google: Authorization Code + state 반환<br/>GET /api/v1/auth/oauth2/callback/google"]
    
    %% Callback Verification Phase
    GoogleCallback --> ReadCookies{서버: Callback 요청 수신}
    ReadCookies -->|"1. 브라우저가 자동 전송한 쿠키 확인"| LoadCookies["oauth2_auth_request, oauth2_return_to 읽기"]
    ReadCookies -->|"2. state 검증"| VerifyState{"요청의 state == 쿠키의 state?"}
    
    VerifyState -->|불일치/만료| Fail["OAuth2 실패 처리 & 오류 리다이렉트"]
    VerifyState -->|일치| LoadReturnTo["oauth2_return_to에서 복귀 경로 추출"]
    
    LoadReturnTo --> ExpireCookies["임시 쿠키 만료 처리<br/>- Max-Age=0 설정하여 쿠키 삭제"]
    ExpireCookies --> ExchangeToken["Google Token 교환 & 세션 생성"]
    ExchangeToken --> IssueMainTokens["access_token, refresh_token 쿠키 발급"]
    IssueMainTokens --> FinalRedirect(["추출된 returnTo 경로로 리다이렉트"])
```

---

### 2.2 API 요청 인가 및 자동 토큰 갱신 (Silent Refresh) 흐름

Access Token이 만료되어 API 서버로부터 `401 Unauthorized`를 받았을 때, 클라이언트 측에서 유저가 인지하지 못하게 자동으로 토큰을 리프레시하고 기존 요청을 재호출하는 흐름입니다.

```mermaid
sequenceDiagram
    autonumber
    participant Web as Next.js Web Client
    participant Server as Spring Boot API Server
    participant DB as PostgreSQL Database

    Web->>Server: GET /api/v1/some-resource (with access_token cookie)
    Note over Server: CookieBearerTokenResolver: 쿠키에서 JWT 추출<br/>NimbusJwtDecoder: JWT 서명/만료시간 검증<br/>[만료됨으로 검증 실패]
    Server->>Web: 401 Unauthorized (ACCESS_TOKEN_EXPIRED)
    
    Note over Web: fetcher.ts에서 401 에러 인터셉트<br/>refreshAuthOnce() 실행 (단일 프로미스 공유)
    Web->>Server: POST /api/v1/auth/refresh (with refresh_token cookie)
    
    Note over Server: 1. Refresh Token HmacSHA256 해싱<br/>2. DB 트랜잭션 시작 (Pessimistic Lock)
    Server->>DB: SELECT FOR UPDATE (findByTokenForUpdate)
    DB->>Server: Session 데이터 반환
    
    Note over Server: 3. Session 만료일 및 취소 여부 검증<br/>4. 새 Opaque Refresh Token 생성 & 해싱<br/>5. 새 JWT Access Token 생성
    Server->>DB: UPDATE Session (새 Hashed Token, expiresAt 연장, IP/UA 업데이트)
    Note over Server: Set-Cookie: access_token (갱신)<br/>Set-Cookie: refresh_token (갱신)
    Server->>Web: 200 OK (AuthTokenResponse)
    
    Note over Web: 토큰 갱신 성공<br/>기존 API 요청 재시도 (hasRetried = true)
    Web->>Server: GET /api/v1/some-resource (with new access_token cookie)
    Server->>Web: 200 OK (요청 데이터 반환)
```

---

### 2.3 리프레시 토큰 만료 또는 세션 해제 흐름

만약 사용자의 세션이 만료되었거나 리프레시 토큰 검증에 실패하여 더 이상 로그인을 유지할 수 없을 경우의 흐름입니다.

```mermaid
sequenceDiagram
    autonumber
    participant Web as Next.js Web Client
    participant Server as Spring Boot API Server
    participant DB as PostgreSQL Database

    Web->>Server: POST /api/v1/auth/refresh (with expired/invalid refresh_token)
    Note over Server: 1. Refresh Token 해싱<br/>2. DB 트랜잭션 시작 (Pessimistic Lock)
    Server->>DB: SELECT FOR UPDATE (findByTokenForUpdate)
    DB->>Server: Session 없음 / 만료됨 / 취소됨 확인
    Server->>Web: 401 Unauthorized (REFRESH_TOKEN_EXPIRED 등)
    
    Note over Web: 1. fetcher.ts에서 갱신 실패 감지<br/>2. notifyAuthStateChanged({ reason: 'unauthenticated' }) 호출<br/>3. CustomEvent 전송
    Note over Web: 4. AuthProvider에서 이벤트 수신 후 user -> null 처리<br/>5. 화면을 로그인 폼 또는 메인화면으로 리다이렉트
```

---

### 2.4 전체 컴포넌트 구조도 (Architecture Block Diagram)

인증/인가 흐름에 관여하는 주요 컴포넌트들의 상호 작용 구조입니다.

```mermaid
graph TD
    subgraph Frontend [Next.js Web Client]
        UI[UI / GoogleLoginButton]
        AuthProv[AuthProvider Context]
        Fetcher[apiFetch / fetcher.ts]
        SSR[server.ts SSR Helper]
    end

    subgraph GoogleIdP [Google Identity Provider]
        Google[Google OAuth Server]
    end

    subgraph Backend [Spring Boot API Server]
        SecConfig[SecurityConfig]
        SuccessHandler[OAuth2SuccessHandler]
        CookieResolver[CookieBearerTokenResolver]
        AuthController[AuthV1Controller]
        AuthService[AuthService]
        TokenGen[RefreshTokenGenerator]
        TokenProv[JwtTokenProvider]
    end

    subgraph Database [PostgreSQL Database]
        Sessions[("sessions 테이블")]
        Users[("users / accounts 테이블")]
    end

    %% Login flow lines
    UI -->|"1. Redirect"| Google
    Google -->|"2. Redirect with Code"| SuccessHandler
    SuccessHandler -->|"3. Save/Update Profile"| Users
    SuccessHandler -->|"4. Generate Tokens"| TokenProv
    SuccessHandler -->|"5. Hash & Save Session"| Sessions
    SuccessHandler -->|"6. Set-Cookie & Redirect"| UI

    %% API Request Flow lines
    Fetcher -->|"GET /api/v1/... (with access_token)"| CookieResolver
    CookieResolver -->|"Extract JWT"| SecConfig
    SecConfig -->|"Authenticate User"| Fetcher

    %% Refresh Flow lines
    Fetcher -->|"POST /auth/refresh (with refresh_token)"| AuthController
    AuthController -->|"RefreshCommand"| AuthService
    AuthService -->|"Pessimistic Lock & Fetch"| Sessions
    AuthService -->|"Generate New Opaque"| TokenGen
    AuthService -->|"Update Session Hash"| Sessions
    AuthService -->|"Issue New JWT"| TokenProv
    AuthService -->|"Set-Cookie response"| Fetcher
```

---

## 3. 데이터베이스 세션 스키마 (Database Schema)

세션 관리를 위해 사용되는 `sessions` 테이블 스키마 구조는 다음과 같습니다. 

| 컬럼명 | 데이터 타입 | 제약 조건 | 설명 |
| :--- | :--- | :--- | :--- |
| **id** | BIGSERIAL | PRIMARY KEY | 세션의 고유 식별자 |
| **user_id** | BIGINT | NOT NULL, FOREIGN KEY | 세션 소유자의 User ID (users.id 외래키, CASCADE) |
| **token** | VARCHAR(128) | NOT NULL, UNIQUE | Opaque Refresh Token의 HmacSHA256 해시값 |
| **expires_at** | TIMESTAMP WITH TIME ZONE | NOT NULL | 세션 만료 일시 |
| **revoked_at** | TIMESTAMP WITH TIME ZONE | NULLABLE | 세션 강제 취소 일시 (로그아웃 시 기록됨) |
| **ip_address** | VARCHAR(45) | NULLABLE | 마지막 리프레시 시점의 클라이언트 IP 주소 |
| **user_agent** | VARCHAR(512) | NULLABLE | 마지막 리프레시 시점의 브라우저 User Agent 정보 |
| **created_at** | TIMESTAMP WITH TIME ZONE | NOT NULL | 세션 최초 생성 시각 |
| **updated_at** | TIMESTAMP WITH TIME ZONE | NOT NULL | 세션 상태 업데이트 시각 |

### DDL Schema (from [V1__init.sql](file:///Users/kms/Desktop/realillust/realillust-server/src/main/resources/db/migration/V1__init.sql))

```sql
create table sessions (
    id bigserial primary key,
    user_id bigint not null references users(id) on delete cascade,
    token varchar(128) not null unique,
    expires_at timestamp with time zone not null,
    revoked_at timestamp with time zone,
    ip_address varchar(45),
    user_agent varchar(512),
    created_at timestamp with time zone not null,
    updated_at timestamp with time zone not null
);
```

---

## 4. 컴포넌트별 구현 역할 (Component Roles)

### 4.1 백엔드 (`realillust-server`)

*   **[SecurityConfig.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/common/presentation/security/SecurityConfig.kt)**
    *   Spring Security 설정을 관리합니다.
    *   `sessionCreationPolicy`를 `STATELESS`로 유지하고, OAuth2 Resource Server 설정에 `CookieBearerTokenResolver`를 바인딩하여 요청 쿠키로부터 인가를 시도합니다.
    *   OAuth2 로그인 성공 시 `OAuth2AuthenticationSuccessHandler`가 가동되도록 등록합니다.
*   **[CookieBearerTokenResolver.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/common/presentation/security/CookieBearerTokenResolver.kt)**
    *   스프링 시큐리티의 `BearerTokenResolver` 인터페이스를 구현하여, 요청 헤더(`Authorization: Bearer ...`) 대신 `access_token` 쿠키에서 JWT를 읽어오는 역할을 수행합니다.
*   **[RestAuthenticationEntryPoint.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/common/presentation/security/RestAuthenticationEntryPoint.kt)**
    *   Spring Security Filter 단에서 JWT 디코딩 시 발생한 예외(만료, 손상 등)를 인지하여 구조화된 공통 에러 응답(`AppErrorType.ACCESS_TOKEN_EXPIRED` 등)을 반환합니다.
*   **[AuthService.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/auth/application/AuthService.kt)**
    *   `handleOAuth2Login`: OAuth2 로그인이 성공적으로 완료되면 사용자 계정을 조회/생성하고, 최초로 세션을 생성하여 DB에 영속화하며 쿠키 값을 생성합니다.
    *   `refresh`: 회전할 토큰을 해싱 후 DB에 락을 걸고 검증합니다. 통과 시 새 리프레시 토큰으로 세션을 업데이트하고 새로운 토큰들을 쿠키로 반환합니다.
    *   `logout`: 들어온 리프레시 토큰의 세션을 조회하여 `revokedAt`을 마킹하고 세션을 만료 처리합니다.
*   **[RefreshTokenGenerator.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/auth/application/RefreshTokenGenerator.kt)**
    *   `SecureRandom` 기반의 안전한 32바이트 토큰을 생성(Base64 인코딩)하고, 저장용 해시값(`HmacSHA256`)을 계산하는 핵심 알고리즘 유틸리티입니다.
*   **[HttpCookieOAuth2AuthorizationRequestRepository.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/common/presentation/security/HttpCookieOAuth2AuthorizationRequestRepository.kt)**
    *   OAuth2 로그인 전후의 컨텍스트(State, redirect_uri 및 로그인 성공 후 복귀할 `returnTo` 주소)를 인메모리 세션 대신 브라우저의 임시 쿠키(`oauth2_auth_request`, `oauth2_return_to`)로 관리하여 멀티 서버 인스턴스에서도 Stateless가 보장되도록 합니다.
    *   Open Redirect 취약점을 차단하기 위해 `normalizeReturnTo()`를 통해 슬래시 및 허용된 내부 도메인 경로만 복귀 주소로 인정합니다.
*   **[AuthCookieWriter.kt](file:///Users/kms/Desktop/realillust/realillust-server/src/main/kotlin/com/realillust/auth/presentation/AuthCookieWriter.kt)**
    *   설정 파일([application.yml](file:///Users/kms/Desktop/realillust/realillust-server/src/main/resources/application.yml))의 토큰별 TTL과 보안 옵션(Secure, HttpOnly, SameSite, Domain)을 읽어들여 실제 `ResponseCookie` 객체로 포맷팅해 주는 책임을 집니다.

### 4.2 프론트엔드 (`realillust-web`)

*   **[fetcher.ts](file:///Users/kms/Desktop/realillust/realillust-web/lib/api/fetcher.ts)**
    *   공통 `apiFetch` 래퍼 함수를 노출합니다. 모든 요청에는 `credentials: "include"`를 기본 장착하여 쿠키가 CORS 환경에서도 서버로 자동 송출되게 제어합니다.
    *   서버 요청 결과가 `401`이면서 Access Token 만료인 경우, 전역 프로미스 `refreshPromise`를 할당받아 단 1회 `/api/v1/auth/refresh` 갱신 요청을 시도합니다.
    *   갱신이 완료되면 즉시 원래 요청을 동일한 파라미터로 재수행(`hasRetried = true`)하여 완료 결과를 사용자에게 보냅니다.
*   **[auth-provider.tsx](file:///Users/kms/Desktop/realillust/realillust-web/components/auth/auth-provider.tsx)**
    *   React Context를 통해 로그인된 사용자의 정보(`AuthUser`)와 로딩 상태(`status`)를 관리합니다.
    *   브라우저의 `CustomEvent` 리스너를 구현하여 `realillust:auth-state-changed` 이벤트가 들어오면 전역 상태를 자동으로 해제(`setUser(null)`)하는 상태 감시자 역할을 합니다.
*   **[events.ts](file:///Users/kms/Desktop/realillust/realillust-web/lib/auth/events.ts)**
    *   비 React 파일(예: `fetcher.ts`)에서 예외가 감지되었을 때 React의 컴포넌트 생명주기와 무관하게 윈도우 전역으로 인증 만료 이벤트(`realillust:auth-state-changed`)를 안전하게 전파할 수 있게 설계된 유틸리티입니다.
*   **[server.ts (Ssr Helper)](file:///Users/kms/Desktop/realillust/realillust-web/lib/auth/server.ts)**
    *   Next.js 15+ App Router 환경에서 첫 페이지 로드(SSR) 시 브라우저가 보낸 쿠키들을 받아 API 서버로 중계 호출(`GET /api/v1/users/me`)하여, 첫 렌더링부터 유저 로그인 레이아웃이 지연 없이 완성될 수 있도록 지원합니다.

---

## 5. 설계상 핵심 고려사항 (Security & Tech Notes)

1.  **비관적 락(Pessimistic Lock)을 활용한 Concurrency 제어**
    *   사용자가 사이트에 재진입하거나 멀티 탭을 열어 동시에 여러 비동기 API 요청을 날릴 때, Access Token 만료에 의해 동시에 복수의 `/refresh` 요청이 유입될 수 있습니다.
    *   만약 동시 검증에 따른 레이스 컨디션이 발생하면 세션 데이터가 엉키거나 중복 갱신 에러가 발생할 수 있습니다.
    *   이를 방어하기 위해 DB 조회 시 `findByTokenForUpdate`를 통해 **데이터베이스 수준의 행 잠금(SELECT FOR UPDATE)**을 획득함으로써 한 요청씩 순차적으로 리프레시 로직을 처리하도록 격리합니다.
2.  **프론트엔드 단일 리프레시 프로미스 공유 패턴**
    *   프론트엔드 역시 무분별한 리프레시 요청 방출을 막기 위해 `let refreshPromise: Promise<void> | null = null` 변수를 글로벌 범위에 선언했습니다.
    *   만약 한 페이지 내 여러 요청이 동시에 401을 마주하더라도 첫 번째 요청에 의해 생성된 `refreshPromise`를 이후 요청들이 공유하여 대기하게 되므로, 물리적인 네트워크 요청은 단 **1회**만 날아갑니다.
3.  **데이터베이스 토큰 단방향 암호화 저장**
    *   사용자의 Refresh Token은 데이터베이스가 해킹당하더라도 그대로 도용될 수 없도록 평문으로 저장하지 않습니다.
    *   생성된 32바이트 평문 토큰을 `HmacSHA256` 기반으로 단방향 해싱 처리한 뒤, 오직 해시값만 `sessions.token` 컬럼에 저장하고 매 요청마다 해싱된 비교를 거칩니다.
4.  **쿠키 도메인 제어**
    *   로컬 환경(`localhost`)과 운영 환경(`.realillust.com`)의 도메인 차이에 대응할 수 있도록 `application.yml` 및 profiles (`application-local.yml`, `application-prod.yml`) 설정을 통해 유연하게 도메인을 지정하여 전송합니다.
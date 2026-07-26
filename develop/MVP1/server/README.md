# heymoa-server — MVP1 구조

> **갱신일:** 2026-07-26
> **기준 커밋:** [`bf192cc`](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f) (`origin/dev`)
> 이 문서는 **책임과 경계**만 담는다. 구현 상세는 본문의 GitHub 영구 링크를 따라간다.
> 서비스 간 규약과 전체 그림은 [../README.md](../README.md), 계약 원본은 [contracts/](../contracts/INDEX.md)가 정본이다.

## 책임

heymoa-server는 **HeyMoa의 유일한 public edge**다. heymoa-web이 말을 거는 상대는 이 서버 하나이고, heymoa-ai는 내부 네트워크에만 있다.

서버가 소유하는 것:

- **사용자·인증** — Google OAuth2 로그인, JWT access/refresh 토큰, 쿠키 세션
- **조직 구조** — workspace / workspace member / invitation / project / note
- **회의와 전사** — 전사 세션 수명주기, ElevenLabs 실시간 STT 중계, 전사 세그먼트 영속화
- **분석 잡** — 회의 종료 → 분석 잡 생성 → heymoa-ai 디스패치 → 콜백 수신 → 결과 영속화
- **agent 채팅 세션** — 채팅·메시지 영속화, 도구 승인 상태 기계, heymoa-ai SSE 스트림 passthrough
- **도구 연동** — Linear / GitHub OAuth 연결과 토큰 암호화 보관
- **인앱 알림** — 워크스페이스 초대 알림

서버가 소유하지 **않는** 것:

- LLM 추론, 요약·분석 생성, agentic 도구 실행 → heymoa-ai
- 화면 상태와 렌더링 → heymoa-web
- 음성 → 텍스트 변환 자체 → ElevenLabs Realtime API (서버는 중계만 한다)

## 구성

### 도메인 모듈

`src/main/kotlin/com/heymoa/` 아래 **12개 모듈**이 있고, 각 모듈은 `presentation` / `application` / `domain` / `infra` 4계층을 자기 안에 갖는다.

| 모듈 | 책임 | 주요 진입점 |
|---|---|---|
| `auth` | Google OAuth2 로그인, 토큰 발급·갱신·로그아웃 | [AuthController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/auth/presentation/api/AuthController.kt) |
| `user` | 내 정보 조회 | [UserController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/user/presentation/api/UserController.kt) |
| `workspace` | 워크스페이스 CRUD, 멤버, 초대 수락·거절 | [WorkspaceController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/workspace/presentation/api/WorkspaceController.kt) · [WorkspaceInvitationController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/workspace/presentation/api/WorkspaceInvitationController.kt) |
| `project` | 워크스페이스 하위 프로젝트 CRUD | [ProjectController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/project/presentation/api/ProjectController.kt) |
| `note` | 노트 CRUD, 회의 일시정지·재개 상태 | [NoteController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/note/presentation/api/NoteController.kt) · [MeetingController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/note/presentation/api/MeetingController.kt) |
| `transcription` | 전사 세션 수명주기, STOMP 오디오 중계, 세그먼트 영속화 | [TranscriptionStompController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/transcription/presentation/ws/TranscriptionStompController.kt) · [TranscriptionSessionController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/transcription/presentation/api/TranscriptionSessionController.kt) |
| `analysis` | 회의 종료 → 분석 잡 → AI 디스패치 → 콜백 영속화, 워치독 | [AnalysisController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/analysis/presentation/api/AnalysisController.kt) · [AnalysisCallbackController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/analysis/presentation/api/AnalysisCallbackController.kt) |
| `agentchat` | 채팅 세션·메시지, SSE passthrough, 도구 승인 상태 기계 | [AgentChatController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentchat/presentation/api/AgentChatController.kt) · [NoteSharedChatController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentchat/presentation/api/NoteSharedChatController.kt) |
| `agentcontext` | heymoa-ai 전용 내부 컨텍스트 조회 API | [InternalAgentContextController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentcontext/presentation/api/InternalAgentContextController.kt) |
| `integration` | Linear·GitHub OAuth 연결, 토큰 암호화 보관·복호 제공 | [IntegrationController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/integration/presentation/api/IntegrationController.kt) |
| `notification` | 인앱 알림 조회·읽음 처리 | [NotificationController](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/notification/presentation/api/NotificationController.kt) |
| `common` | 공통 응답 포맷, Security 설정, 시간·영속 지원 | [SecurityConfig](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/common/presentation/api/security/SecurityConfig.kt) |

### 계층 규칙

`Service → Handler → Repository/Infra` 단방향이며 **Service 간 직접 호출을 금지**한다. Service는 유스케이스 하나만 담당하고(동사형 접두어 + `Service` 접미어), 공유 로직은 `Handler`로 내린다. 화면 조회는 Repository가 아니라 Querydsl 기반 `QueryDao`로 분리한다.

외부 노출 식별자는 전부 **13자리 TSID 문자열**이다. 규칙 전문: [AGENTS.md](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/AGENTS.md).

### 흐름

```mermaid
flowchart LR
    subgraph client["heymoa-web"]
        W["브라우저"]
    end

    subgraph server["heymoa-server (public edge)"]
        direction TB
        SEC["SecurityConfig<br/>쿠키 JWT · CORS"]
        INT["InternalTokenAuthenticationFilter<br/>/internal/** · X-Internal-Token"]
        CORE["auth · user · workspace<br/>project · note · notification"]
        TR["transcription<br/>STOMP 세션 중계"]
        AN["analysis<br/>잡 · 워치독"]
        AC["agentchat<br/>SSE passthrough · 도구 승인"]
        CTX["agentcontext<br/>내부 조회"]
        IG["integration<br/>OAuth 토큰 보관"]
    end

    subgraph infra["인프라"]
        DB[("PostgreSQL<br/>Flyway V1~V15")]
    end

    subgraph ext["외부"]
        AI["heymoa-ai"]
        EL["ElevenLabs<br/>Realtime STT"]
        G["Google OAuth2"]
        TOOL["Linear · GitHub"]
    end

    W -->|"REST /v1/** · 쿠키"| SEC
    W -->|"STOMP /ws/transcriptions"| TR
    W <-->|"SSE text/event-stream"| AC
    SEC --> CORE & TR & AN & AC & IG
    INT --> CTX & AN

    CORE & TR & AN & AC & IG --> DB

    TR <-->|"WebSocket 오디오·전사"| EL
    AN -->|"POST /internal/v1/analyses"| AI
    AC -->|"POST /internal/v1/agent-chats/*"| AI
    AI -->|"분석 콜백 · 컨텍스트 조회"| INT
    CORE --> G
    IG --> TOOL
```

## 입출력

### heymoa-web → server (public)

- **REST** — `/v1/**` 아래 18개 컨트롤러. 인증은 **HttpOnly 쿠키의 JWT**(`access_token` / `refresh_token`)이며 `Authorization` 헤더를 쓰지 않는다([CookieBearerTokenResolver](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/common/presentation/api/security/CookieBearerTokenResolver.kt)).
- **STOMP over WebSocket** — 엔드포인트 `/ws/transcriptions`, 요청 prefix `/app`, 브로커 `/queue`, user prefix `/user`. 전사 이벤트는 `/user/queue/transcription-sessions/{replyId}/events`로 나간다([TranscriptionStompConfig](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/transcription/presentation/ws/TranscriptionStompConfig.kt)).
- **SSE** — agent 채팅 응답 두 경로(`POST /v1/agent-chats/{chatId}/messages`, `POST /v1/notes/{noteId}/chat/messages`)가 `text/event-stream`으로 응답한다.
- 계약 정본: REST는 [contracts/openapi3-server.yml](../contracts/openapi3-server.yml)(서버 빌드 생성물의 미러), 실시간은 [contracts/asyncapi-web-server.yml](../contracts/asyncapi-web-server.yml).

### server ↔ heymoa-ai (내부)

| 방향 | 경로 | 성격 |
|---|---|---|
| server → ai | `POST /internal/v1/analyses` | 분석 요청. 전사 세그먼트와 `callbackUrl`을 실어 보내고 **202 접수**만 받는다 |
| server → ai | `POST /internal/v1/agent-chats/{chatId}/messages` | SSE 스트림 소비. 프레임을 변환 없이 web으로 passthrough하고 `message_end`의 content만 tee해서 저장 |
| server → ai | `POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}` | 도구 승인 재개(LangGraph interrupt). 2xx=재개, 404=이미 만료 |
| ai → server | `POST /internal/v1/callbacks/analyses/{analysisId}` | 분석 결과 콜백. 완료된 잡의 중복 콜백은 무시(멱등) |
| ai → server | `GET /internal/v1/workspaces/{workspaceId}/notes` | 워크스페이스 노트 인덱스 |
| ai → server | `GET /internal/v1/notes/{noteId}/context` | 노트 전사·요약 컨텍스트 |

**인증 비대칭 (확인된 사실)** — `ai → server`의 `/internal/**` 전 경로는 [InternalTokenAuthenticationFilter](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/common/presentation/api/security/InternalTokenAuthenticationFilter.kt)가 `X-Internal-Token` 공유 시크릿으로 차단한다(기본값이 차단이라 새 internal 경로가 자동 보호된다). 반대로 `server → ai` 요청에는 인증 헤더가 없고 네트워크 격리가 유일한 경계다 — 세 클라이언트([AgentChatSseClient](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentchat/infra/ai/AgentChatSseClient.kt) · [AgentChatApprovalClient](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentchat/infra/ai/AgentChatApprovalClient.kt) · [HeymoaAiApiConfig](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/analysis/infra/ai/HeymoaAiApiConfig.kt)) 어디에도 헤더를 붙이는 코드가 없다. 이 비대칭이 의도인지는 [contracts/openapi3-ai.yml](../contracts/openapi3-ai.yml)에 **미결**로 등재되어 있다.

### server → 외부 서비스

- **ElevenLabs Realtime STT** — `wss://api.elevenlabs.io/v1/speech-to-text/realtime`. 오디오 프레임을 중계하고 전사 이벤트를 되받는다([ElevenLabsRealtimeTranscriptionClient](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/transcription/infra/elevenlabs/ElevenLabsRealtimeTranscriptionClient.kt)).
- **Google OAuth2** — 로그인 provider. 콜백은 `{api-base-url}/v1/auth/oauth2/callback/{registrationId}`.
- **Linear · GitHub OAuth** — 도구 연동. 콜백은 `{api-base-url}/v1/integrations/{LINEAR|GITHUB}/callback`이고, 발급 토큰은 암호화해 DB에 보관한다.

### 외부 노출 enum

계약에 값 집합이 고정된 도메인 enum(값 추가·개명이 `ExposedEnumContractTest`를 깨뜨린다):

`MeetingStatus` = IN_PROGRESS · PAUSED · ENDED / `AnalysisJobStatus` = PENDING · RUNNING · SUCCEEDED · FAILED / `TranscriptionSessionStatus` = READY · ACTIVE · COMPLETED · INTERRUPTED / `AgentChatScope` = WORKSPACE · NOTE / `ToolApprovalStatus` = PENDING · RESOLVING · APPROVED · REJECTED · EXPIRED / `ToolProvider` = LINEAR · GITHUB / `WorkspaceMemberRole` = ADMIN · MEMBER / `NotificationType` = WORKSPACE_INVITATION

## 인프라

| 항목 | 값 |
|---|---|
| 런타임 | Kotlin 2.3.21 / JDK 21 / Spring Boot 3.5.16 |
| 빌드 | Gradle KTS + KSP(Querydsl) + Spotless(ktlint) + Kover ([build.gradle.kts](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/build.gradle.kts)) |
| DB | PostgreSQL (AWS RDS), Flyway 마이그레이션 `V1`~`V15`, `ddl-auto: validate` |
| 배포 | EC2에서 Docker 멀티스테이지 빌드(temurin JDK 21 → JRE 21) + Compose ([deploy/app](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/deploy/app)) |
| 시크릿 | `.env.prod` + RDS 관리형 Secret(`DB_USERNAME`/`DB_PASSWORD`만 Secrets Manager에서 주입, EC2 IAM Role) |
| 포트 | 앱 `8080`, actuator `8081` — 둘 다 EC2 `127.0.0.1`에만 바인딩 |
| 헬스체크 | `GET /actuator/health` (prod는 health만 노출, `show-details: never`) |
| 도메인 | web `https://heymoa.app`, api `https://api.heymoa.app`, 쿠키 도메인 `.heymoa.app` |
| CI | GitHub Actions — `spotlessCheck` + `build` ([ci.yml](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/.github/workflows/ci.yml)) |

**백그라운드 스케줄러 2개** — 분석 워치독([AnalysisWatchdogScheduler](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/analysis/infra/AnalysisWatchdogScheduler.kt), 1분 주기 / 10분 타임아웃)와 도구 승인 만료 워치독([ToolApprovalWatchdogScheduler](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/src/main/kotlin/com/heymoa/agentchat/infra/ToolApprovalWatchdogScheduler.kt), 1분 주기). 둘 다 `enabled` 플래그로 끌 수 있다.

**필수 환경변수** — 없으면 컨테이너가 기동에 실패한다: `DB_HOST`/`DB_NAME`/`DB_USERNAME`/`DB_PASSWORD`, `OAUTH2_GOOGLE_CLIENT_ID`/`_SECRET`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_HASH_SECRET`, `INTEGRATION_TOKEN_ENCRYPTION_KEY`/`_SALT`, `INTEGRATION_OAUTH_STATE_KEY`, `INTERNAL_API_TOKEN`, `OAUTH2_LINEAR_CLIENT_ID`/`_SECRET`, `OAUTH2_GITHUB_CLIENT_ID`/`_SECRET`. `ELEVENLABS_API_KEY`만 빈 값을 허용한다.

## 계약 산출과 검증

- **REST** — Spring REST Docs + `restdocs-api-spec` 기반 `XxxControllerDocsTest`가 `./gradlew openapi3`으로 `build/api-spec/openapi3.yml`을 생성한다. 이 산출물을 [contracts/openapi3-server.yml](../contracts/openapi3-server.yml)로 복사한다 — **손으로 고치면 다음 생성에서 덮인다.**
- **WebSocket** — 저장소 루트 [asyncapi.yml](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/asyncapi.yml)이 원본이고 `XxxWebSocketDocsTest`가 실제 DTO 직렬화로 검증한다. 이 파일을 `contracts/asyncapi-web-server.yml`의 **전사 STOMP 구간에만** 미러한다(같은 파일의 agent 채팅 SSE 구간은 docs가 원본).
- 테스트는 Kotest(단위) + JUnit 5 `AbstractIntegrationTest`/`AbstractE2eTest`(통합·E2E, Testcontainers PostgreSQL) 조합이다.

## 설계 근거 (구현 레포 소유)

단계별 spec/plan은 heymoa-server 레포의 `docs/superpowers/` 아래에 있다 — 이 저장소로 복제하지 않는다.

- [docs/superpowers/specs/](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/docs/superpowers/specs) — 설계 문서 30여 건 (APP-63 초대 알림, APP-67 회의 종료 분석, APP-72 콜백 영속화, APP-73 워치독, APP-74 SSE 중계, APP-104 도구 연동, APP-105/106 채팅 스코프, APP-107 승인 중계, APP-120 회의 상태 기계, APP-122 내부 API 인증 경계 등)
- [docs/superpowers/plans/](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/docs/superpowers/plans) — 대응 실행 계획

교차 서비스 설계는 이 저장소의 [superpowers/specs/2026-07-21-heymoa-service-contracts-design.md](../../../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)와 [contracts/agent-chat-flow.md](../contracts/agent-chat-flow.md)를 본다.

---

## 미확인 · 제안

여기부터는 **확인한 사실이 아니라 판단과 제안**이다.

**미확인**

- 실제 운영 인스턴스의 heymoa-ai `base-url`은 확인하지 못했다. `application.yml`의 `http://localhost:8000`은 기본값이고 prod 오버라이드가 저장소에 없다 — 배포 시 환경변수로 주입되는 것으로 보이나 `.env.prod` 실물을 보지 못했다.
- heymoa-web·heymoa-ai 레포는 이번 조사 범위 밖이라, 위 계약 표는 **server 코드와 `contracts/`만으로** 작성했다. 상대 서비스의 실제 구현과 어긋나는 지점이 있는지는 교차 검토가 필요하다.
- 인앱 알림에는 push 채널이 없고 `GET /v1/notifications` 폴링만 확인했다. web이 어떤 주기로 폴링하는지는 확인하지 못했다.

**제안**

- `server → ai` 인증 부재는 코드와 계약이 일치하지만(양쪽 다 "헤더 없음"), 계약 파일이 스스로 미결로 표시한 상태다. 대칭으로 갈지 네트워크 격리로 남길지 결정하고 한 변경으로 양쪽을 맞추는 편이 낫다 — 서버만 먼저 고치면 모든 호출이 401이 된다.
- CI가 `spotlessCheck`와 `build`만 돌린다. Kover가 도입되어 있으므로(APP-166) 커버리지 리포트를 CI에 붙이면 회귀를 잡을 수 있다.
- prod 프로파일에 `analysis.ai.base-url` / `callback-base-url` 오버라이드가 명시되어 있지 않다. 환경변수 주입에 의존하는 값이라면 `application-prod.yml`에 placeholder로 드러내 두면 배포 실수를 줄인다.

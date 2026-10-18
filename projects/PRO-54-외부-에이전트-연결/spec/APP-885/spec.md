# 토큰 없이 MCP 주소만 등록한 에이전트가 HeyMoa 인가 서버를 찾아 스스로 등록하고, 사람을 로그인·동의 화면 앞까지 데려온다

- 이슈: [APP-885](https://linear.app/minswon/issue/APP-885) — 후속 [APP-886](https://linear.app/minswon/issue/APP-886)(동의로 만든 위임·access 토큰) · [APP-887](https://linear.app/minswon/issue/APP-887)(refresh) · [APP-888](https://linear.app/minswon/issue/APP-888)(web 동의 화면)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「하는 것 · 2단계」, 「정한 것」 6
- 영향받는 서비스: heymoa-server — 로그인 성공 리다이렉트의 `returnTo` 인코딩도 고친다. 이 spec 이 정하는 web 경로 둘은 APP-888 이 만든다
- 계약 변경: REST 는 바뀌지 않는다. 바깥 경계가 새로 생긴다 — 인가 서버 메타데이터, 보호 리소스 메타데이터, `/oauth2/register`, `/oauth2/authorize`, `/mcp` 401 의 `WWW-Authenticate`. 요약은 구현 PR 과 함께 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) 에 더한다
- 읽은 문서: docs `origin/main @ e8fe6a3` · heymoa-server `dev @ 103d08b9` · 2026-10-05 실측(레포 밖 실험 프로젝트)

## 무엇이 문제인가

**지금 server 에는 인가 서버가 없다.**

- `/mcp` 는 개인 토큰이 없거나 틀리면 401 과 `WWW-Authenticate: Bearer` 만 돌려준다(`AgentTokenAuthenticationFilter`). 에이전트는 어디서 인가를 받아야 하는지 알 수 없다.
- HeyMoa 는 Google 로그인과 Linear·GitHub 연동에서 남이 발급한 토큰을 받아 쓰기만 하고, 토큰을 발급한 적이 없다.

**보안 필터 체인은 넷이다.** 0·1 이 `/internal`, 2 가 `/mcp`(`McpSecurityConfig`, 세션 없음), 3 이 경로를 가리지 않는 쿠키 체인이다. 3 은 반드시 맨 끝이어야 한다.

- 쿠키 체인은 `access_token` 쿠키(30분, `SameSite=Lax`, 호스트 한정)를 `CookieBearerTokenResolver` 와 resource server JWT 로 읽는다.
- 쿠키 체인의 주체는 `UserAuthenticationToken` 이고, 서버 세션을 쓰지 않는다.

**로그인 경로와 복귀 주소는 이렇다.**

- server `/v1/auth/oauth2/authorize/google?returnTo=` 로 로그인하고, 성공하면 web `/auth/callback?returnTo=` 로 돌아간다.
- server 와 web 모두 `returnTo` 를 상대 경로만 받는다. web 은 거기에 더해 허용 경로 목록에 있는 것만 받는다(`lib/auth/paths.ts` `normalizeReturnTo`).
- 로그인 성공 리다이렉트(`OAuth2AuthenticationSuccessHandler`)는 `returnTo` 를 인코딩하지 않고 콜백 쿼리에 붙인다. 그래서 `returnTo` 안에 `&` 가 있으면 web 콜백에서 첫 파라미터 뒤가 잘린다 — 예를 들어 `/oauth/authorize?response_type=code&client_id=…` 는 `/oauth/authorize?response_type=code` 가 된다. 지금 쓰는 복귀 주소(`/invite?token=…`, `/w/{id}/notes/new?projectId=…`)는 파라미터가 하나라 드러나지 않았다.
- 인가 서버 기본 경로 `/oauth2/*` 는 기존 Google 로그인 경로 `/v1/auth/oauth2/*` 와 겹치지 않는다.

**운영 환경은 이렇다.**

- `server.forward-headers-strategy: native` 라 ALB 뒤에서 요청 주소가 복원된다.
- 공개 주소는 `app.api.base-url`(운영 `https://api.heymoa.app`)과 `app.web.base-url`(운영 `https://heymoa.app`)에 있다.
- Spring Boot 4.1.1 BOM 에 `spring-boot-starter-security-oauth2-authorization-server`(Spring Security 7.1.1)가 들어 있고, 의존을 받으면 Jackson 3 만 올라온다.

**실측 결과(2026-10-05).**

환경은 Spring Boot 4.1.1 · Spring Security 7.1.1 · Jackson 3, 같은 H2 파일 DB 를 쓰는 인스턴스 둘이다. 클라이언트는 Codex CLI 0.160 을 썼고, 로그인과 동의는 curl 로 흉내 냈다.

| 항목 | 결과 |
|---|---|
| Codex `codex mcp login` | 자체 등록(`client_name=Codex`, `http://127.0.0.1:{포트}/callback/{id}`, `token_endpoint_auth_method=none`) → PKCE S256 · `resource` 를 실은 인가 요청 → 로그인 성공 |
| 공개 등록에 scope 가 있을 때 | 기본 검증기가 거절(`invalid_scope`). Codex 는 보호 리소스 메타데이터의 `scopes_supported` 를 등록 요청에 넣는다 |
| 등록 클라이언트 scope 가 비었을 때 | 인가 요청 scope 를 받을 수 없어 동의 단계에서 `access_denied` 또는 `invalid_scope` |
| 보호 리소스 메타데이터 기본값 | `authorization_servers` 가 비고, `resource` 가 루트 주소다 |
| 돌아갈 주소의 포트 | `127.0.0.1` 은 포트를 무시하고, `localhost` 는 포트까지 정확히 일치해야 한다 |
| 인가 엔드포인트 필터 순서 | 쿠키 토큰 인증(`BearerTokenAuthenticationFilter`)보다 먼저 돌아, 로그인한 사람도 로그인 안 된 것으로 판정된다 |
| 주체 저장 | `AbstractAuthenticationToken` 을 상속한 커스텀 주체는 저장은 되지만, 읽을 때 Jackson 3 `PolymorphicTypeValidator` 가 거부한다. `UsernamePasswordAuthenticationToken` 은 된다 |
| 테이블 스키마 | SAS 가 주는 스키마는 `blob` 이라 PostgreSQL 에서 그대로 돌지 않는다 |
| 세션 | 쿠키 인증을 인가 필터 앞에 두고 세션 없이 돌리면 `JSESSIONID` 가 0개다. 인스턴스 A 에서 시작한 인가가 B 에서 이어진다 |

**조사한 것(실측 아님).**

- Claude Code 는 `http://localhost:{임의 포트}/callback` 을 쓴다.
- claude.ai 의 콜백은 `https://claude.ai/api/mcp/auth_callback`, ChatGPT 의 콜백은 `https://chatgpt.com/connector/oauth/{id}` 다.
- MCP 사양은 보호 리소스 메타데이터와 그 안의 `authorization_servers`, PKCE S256, 클라이언트의 `resource` 파라미터를 모두 MUST 로 요구한다.

## 이렇게 만든다

**인가 서버는 Spring Authorization Server(SAS)를 쓴다.** `spring-boot-starter-security-oauth2-authorization-server` 를 더하고, 쿠키 체인(3)보다 앞이면서 `/mcp`(2) 뒤인 자리에 인가 서버 체인을 둔다. 이 체인은 SAS 엔드포인트와 보호 리소스 메타데이터 경로만 맡고, 세션을 쓰지 않는다.

```mermaid
sequenceDiagram
    participant A as 에이전트
    participant S as heymoa-server
    participant W as heymoa-web
    A->>S: POST /mcp (토큰 없음)
    S-->>A: 401 WWW-Authenticate: Bearer resource_metadata=…
    A->>S: GET /.well-known/oauth-protected-resource/mcp
    A->>S: GET /.well-known/oauth-authorization-server
    A->>S: POST /oauth2/register
    S-->>A: client_id
    A->>S: 브라우저 GET /oauth2/authorize?…&code_challenge=…
    alt 로그인 쿠키 없음
        S-->>W: 302 /oauth/authorize?<같은 쿼리>
        W->>W: 로그인 확인 · 필요하면 Google 로그인 후 같은 경로로
        W-->>S: 302 /oauth2/authorize?<같은 쿼리>
    end
    S-->>W: 302 /oauth/consent?client_id&scope&state
    Note over W,S: 동의 제출과 그 뒤는 APP-886 · APP-888
```

**OAuth 를 켜는 설정.**

- `agent-oauth.enabled` 의 기본값은 `false` 다. dev·test 프로필에서만 `true` 로 둔다.
- 꺼져 있으면 인가 서버 체인, 메타데이터, 등록 정리 스케줄러를 아예 등록하지 않는다. 그래서 요청 처리가 지금과 같다 — `/mcp` 401 은 `Bearer` 만 싣고, 새 경로는 지금 없는 경로와 같은 응답이 된다.
- 운영은 APP-886·887·888 이 운영에 나간 뒤 환경 변수로 켠다.

**찾기 정보.**

- 공개 주소는 요청이 아니라 설정에서 만든다. issuer 는 `app.api.base-url`, resource 는 `{app.api.base-url}/mcp` 다. 프록시 설정이 틀려도 메타데이터 주소는 흔들리지 않는다.
- 인가 서버 메타데이터(`/.well-known/oauth-authorization-server`)
  - `code_challenge_methods_supported` 는 `S256` 만 싣는다.
  - `token_endpoint_auth_methods_supported` 에 `none` 을 더한다.
  - 쓰지 않는 엔드포인트(토큰 조회·철회, device, token exchange, OIDC)는 끄고 메타데이터에서도 뺀다.
- 보호 리소스 메타데이터(`/.well-known/oauth-protected-resource` 와 `/.well-known/oauth-protected-resource/mcp`)
  - `resource`, `authorization_servers=[issuer]`, `scopes_supported=["mcp:read"]`, `bearer_methods_supported=["header"]`
- `/mcp` 의 401 은 OAuth 가 켜져 있을 때만 `WWW-Authenticate: Bearer resource_metadata="{app.api.base-url}/.well-known/oauth-protected-resource/mcp"` 로 바뀐다. 다른 거절(Origin 403, 상한 429)은 그대로다.

**클라이언트 자체 등록(`POST /oauth2/register`, RFC 7591).**

- 인증 없이 받는다.
- scope 는 `mcp:read` 만 받는다. 비어 있으면 `mcp:read` 를 준다. 그 밖의 scope 가 있으면 등록을 거절한다 — SAS 기본 scope 검증기를 이 기준으로 바꾼다.
- 등록 클라이언트에는 PKCE 필수, 동의 필수, scope `mcp:read` 를 넣는다. 토큰 수명과 형식은 APP-886·887 이 정한다.
- 돌아갈 주소(redirect)
  - loopback 주소(`127.0.0.1`·`localhost`·`[::1]`)의 http 는 포트·경로와 상관없이 받는다.
  - https 는 허용 호스트 목록(`agent-oauth.allowed-redirect-hosts`, 기본 `claude.ai`·`chatgpt.com`)과 호스트가 정확히 일치할 때만 받는다.
  - 그 밖(원격 http, `javascript:`·`data:` 등)은 거절한다.
- 등록 상한은 초대 발송 상한(APP-776)처럼 DB 개수로 센다. 넘으면 429 와 `Retry-After` 를 돌려준다.
  - 같은 IP 에서 1시간 60회
  - 전체 1일 1,000회
  - 값은 설정으로 바꾼다. IP 는 `clientIpOf` 로 얻는다. 등록 IP 를 남길 자리(열 또는 별도 표)는 plan 이 정한다.
- 정리: 스케줄러가 등록한 지 24시간이 지났는데 인가 기록이 하나도 없는 등록 클라이언트를 지운다. 지워진 클라이언트는 다시 등록하면 된다.

**인가 요청(`GET /oauth2/authorize`).**

- `response_type=code` 와 PKCE S256 만 받는다. PKCE 가 없거나 `plain` 이면 거절한다.
- 돌아갈 주소는 등록한 값과 정확히 일치해야 한다. loopback 은 포트만 달라도 받는다 — `localhost` 까지 포트를 무시하도록 검증기를 바꾼다.
- `scope` 가 없으면 등록 scope 를 쓴다. `resource` 는 받아 두기만 하고 검사는 APP-886 이 한다.
- **사람 확인**
  - 기존 `JwtDecoder` 로 `access_token` 쿠키를 읽는 필터를 SAS 인가 필터 앞에 둔다.
  - 주체는 표준 `UsernamePasswordAuthenticationToken`(이름은 userId)으로 만든다. `UserAuthenticationToken` 은 인가 기록에 직렬화되면 다시 읽지 못한다.
- **로그인 안 됨**: 쿠키가 없거나 무효면 web `{app.web.base-url}/oauth/authorize?<받은 쿼리 그대로>` 로 302 한다.
- **로그인 됨**: SAS 가 진행 중인 인가 기록(state)을 저장하고 web `{app.web.base-url}/oauth/consent?client_id=…&scope=…&state=…` 로 302 한다.
- **동의 제출과 토큰 엔드포인트는 이 이슈에서 열지 않는다(APP-886).** 열어 두면 위임에 묶이지 않은 토큰이 발급된다.

**로그인 복귀 때 쿼리를 보존한다.** 로그인 성공 리다이렉트가 `returnTo` 를 쿼리 값으로 인코딩해 붙이도록 고친다. 그래야 여러 파라미터가 담긴 web `/oauth/authorize?<인가 요청 쿼리>` 가 web 콜백에 원문 그대로 도착한다. 파라미터가 하나인 기존 복귀 주소는 web 이 디코딩하면 지금과 같은 값이 된다.

**web 이 받을 경로 — APP-888 이 만든다.**

| 경로 | 무엇을 하나 |
|---|---|
| `GET /oauth/authorize?<인가 요청 쿼리 원문>` | 로그인을 확인한다(만료된 access 쿠키는 refresh 로 이어 간다). 로그인돼 있지 않으면 로그인 뒤 같은 경로로 돌아온다 — 이 경로를 `normalizeReturnTo` 허용 목록에 더한다. 로그인돼 있으면 server `/oauth2/authorize?<같은 쿼리>` 로 보낸다 |
| `GET /oauth/consent?client_id&scope&state` | 동의 화면(APP-888) |

**저장.**

- Flyway 마이그레이션 하나로 표 둘을 만든다. 이름은 시각으로 매긴다.
  - 등록 클라이언트(`oauth2_registered_client`)
  - 인가 기록(`oauth2_authorization`)
- 열 구성은 SAS 스키마를 따르고, `blob` 은 PostgreSQL 형으로 바꾼다.
- SAS 의 `JdbcRegisteredClientRepository`·`JdbcOAuth2AuthorizationService` 를 그대로 쓴다.
- 이 이슈에서는 인가 코드와 토큰을 발급하지 않으므로 원문이 저장될 일이 없다. digest 저장과 위임 연결은 APP-886 이 저장소를 감싸서 한다.
- 동의 기억 표(`oauth2_authorization_consent`)는 만들지 않는다. 동의를 기억하지 않는 것은 APP-886 이 정한다.

**문서.**

- 인가 서버 구현 선택을 ADR 로 더한다. 담을 내용은 SAS 를 쓰는 이유, 직접 구현·커뮤니티 모듈을 버린 이유, 바꾼 기본값 목록, 저장은 HeyMoa 테이블이라는 점이다.
- `contracts/server-agent.md` 에 「OAuth(2단계, 설정으로 켬)」 절을 더한다. 메타데이터 주소, 등록 규칙, 인가 요청, web 경로 둘, 401 헤더를 적는다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 인가 서버 직접 구현 | 인가 코드·PKCE·redirect 검증·메타데이터를 우리가 모두 책임진다. 실측에서 SAS 로 Codex 로그인이 끝까지 됐고, 바꿀 기본값의 목록도 나왔다 |
| spring-ai-community `mcp-security` 모듈 | 실험용(0.1.x)이고, 공개 클라이언트 refresh·불투명 토큰·재사용 감지가 없다. 결국 직접 채울 범위가 같다 |
| 로그인 안 된 사람을 server 가 곧바로 Google 로그인으로 보내기 | 로그인 화면 없이 Google 로 넘어가 사용자가 놀라고, 복귀 경로 때문에 web 경로도 필요하다. 만료 쿠키를 refresh 로 잇는 판단도 web 에 있다 |
| 서버 세션으로 사람 확인 | ECS 태스크가 여럿이라 세션 공유가 필요하다. 지금 server 는 세션을 쓰지 않는다 |
| 요청 주소로 메타데이터 주소 만들기 | 프록시 헤더 설정에 따라 내부 주소가 새어 나갈 수 있다. 설정값이면 시험으로 고정할 수 있다 |
| OAuth 기본 켜짐(운영만 끔) | 프로필 하나를 빠뜨리면 미완성 흐름이 노출된다 |
| https 돌아갈 주소 전부 허용 | 공격자가 자기 사이트를 등록하고 피해자가 동의 화면에서 「허락」을 누르면 토큰이 나간다. 동의 화면 한 번에 방어를 맡기게 된다 |
| 등록 상한 IP당 1시간 20회 · 전체 상한만 | claude.ai·ChatGPT 는 자기 서버 IP 로 등록해 IP 가 공유된다. 20회는 그 사용자들을 먼저 막고, 전체 상한만 두면 한 곳이 예산을 다 쓴다 |
| 미진행 등록 7일 보관 | 클라이언트는 등록 직후 몇 분 안에 로그인한다. 오래 둘 이유가 없다 |
| 처음부터 HeyMoa 모양 테이블·저장소 직접 구현 | 토큰이 처음 생기는 APP-886 의 결정을 미리 해야 하고 이 이슈가 커진다 |
| scope 를 하나짜리 이름(`heymoa`)으로 | 상태를 바꾸는 요청을 더할 때(PRD 「정한 것」 4) 이름을 바꿔야 한다 |
| 운영에서 잠깐 켜서 공개 주소 확인 | 그동안 개인 토큰이 만료된 Claude Code 사용자가 아직 없는 동의 화면으로 간다 |

## 범위 밖

- 동의 제출 처리, 위임 생성, 인가 코드·access 토큰 발급, `resource` 검사, digest 저장, 동의 기억 끄기 — [APP-886](https://linear.app/minswon/issue/APP-886)
- refresh 토큰과 교체·재사용 감지 — [APP-887](https://linear.app/minswon/issue/APP-887)
- web 의 `/oauth/authorize`·`/oauth/consent` 와 무한 왕복을 끊는 장치 — [APP-888](https://linear.app/minswon/issue/APP-888)
- 연결 목록·안내 전환 — [APP-889](https://linear.app/minswon/issue/APP-889)
- CIMD — PRO-54-I13, 발행 보류. 메타데이터에 알리지 않으면 클라이언트는 자체 등록으로 붙는다
- 토큰 조회(introspection)·철회(revocation) 엔드포인트 — MCP 클라이언트의 연결 흐름에 쓰이지 않는다. 끊기는 위임 회수로 한다

## 어떻게 실패하나

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 꺼진 상태가 지금과 달라져 개인 토큰 사용자가 영향받음 | 시험: 꺼짐에서 `/mcp` 401 이 `Bearer` 만 싣고, 새 경로가 지금 없는 경로와 같은 응답. 운영 배포 뒤 같은 것을 `curl` 로 확인 | 이전 이미지로 되돌린다. 데이터 변경 없음 |
| 켠 뒤 메타데이터 주소가 틀려 클라이언트가 인가 서버를 못 찾음 | 시험: 요청 호스트가 내부 주소여도 메타데이터에 설정의 공개 주소가 적힌다. 켜는 날 운영 `curl` | 설정을 고쳐 다시 배포한다 |
| 등록 상한이 claude.ai·ChatGPT 사용자를 막음 | 거절마다 `WARN` 로그(`reason`, 개수). 사용자는 연결이 안 된다고 알린다 | 설정 값을 올린다 |
| SAS 패치가 바꾼 검증기·필터 순서와 어긋남 | 시험: 등록 scope, loopback 포트, 로그인한 인가 요청이 동의 화면으로 가는지 | 버전을 고정하고 패치를 따로 올린다 |
| 로그인 복귀 인코딩을 바꿔 기존 복귀 주소(초대·새 회의)가 달라짐 | 시험: 파라미터 하나인 기존 복귀 주소와 여러 개인 인가 요청 주소가 모두 web 콜백에서 원문으로 디코딩된다 | 코드 수정. 데이터 변경 없음 |
| 쿠키 인증 필터와 쿠키 체인의 판정이 갈림 | 같은 `JwtDecoder` 를 쓴다. 시험: 만료 쿠키는 로그인 안 됨으로 판정한다 | 코드 수정 |
| 정리 스케줄러가 아직 쓸 등록을 지움(24시간 안에 로그인하지 않은 클라이언트) | 클라이언트가 `invalid_client` 를 받는다 | 클라이언트를 다시 등록하면 된다(Codex 는 `codex mcp login` 을 다시 실행). 기간은 설정으로 늘린다 |
| web 과 server 를 무한 왕복(web 은 로그인됐다고 보는데 server 인가 요청에 쿠키가 실리지 않음) | APP-888 이 왕복 횟수 표시로 끊는다. 이 이슈는 쿼리를 그대로 넘기기만 한다 | — |

**되돌릴 수 없는 지점은 Flyway 번호다.** 한 번 적용된 번호는 옮길 수 없다. 표 둘은 기존 행을 건드리지 않고, 필요하면 뒤 마이그레이션으로 지운다.

## 열린 질문

- [ ] claude.ai·ChatGPT 의 자체 등록 요청 모양(`token_endpoint_auth_method`, redirect)은 실측하지 않았다 — 운영에서 OAuth 를 켜는 날 실제 연결로 확인한다(APP-889 완료 기준)
- [ ] Claude Code 로 끝까지 붙여 보지 않았다(실측은 Codex 만) — 이 이슈에서 로컬 Claude Code 가 등록하고 로그인 주소를 여는지 확인한다

## 다 됐다고 판단하는 기준

- [ ] OAuth 를 켠 환경에서 토큰 없는 `POST /mcp` 가 401 과 `WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource/mcp"` 를 돌려준다. 꺼진 환경에서는 `Bearer` 만이다
- [ ] 시험: 요청 호스트가 달라도 두 메타데이터에 설정의 공개 주소(issuer, resource)와 `authorization_servers`·`scopes_supported`·`S256` 이 적힌다
- [ ] 시험: 공개 등록이 성공하고, 다른 scope·원격 http·`javascript:`·허용 목록 밖 https 주소는 거절되며, IP 상한과 전체 상한을 넘으면 429 다
- [ ] 시험: 로그인 쿠키 없는 인가 요청은 web `/oauth/authorize?<같은 쿼리>` 로, 쿠키 있는 요청은 web `/oauth/consent?client_id&scope&state` 로 간다. 어느 응답에도 `JSESSIONID` 가 없다
- [ ] 시험: 로그인 성공 리다이렉트의 `returnTo` 가 여러 파라미터를 가진 주소(`/oauth/authorize?response_type=code&client_id=…&code_challenge=…`)를 잘리지 않게 싣고, 기존 복귀 주소(`/invite?token=…`)도 디코딩하면 같은 값이다
- [ ] 시험: 돌아갈 주소 불일치, PKCE 없음·`plain` 은 거절되고, `127.0.0.1`·`localhost` 의 다른 포트는 받는다
- [ ] 시험: 같은 DB 를 쓰는 인스턴스 둘에서 인가 요청을 시작한 쪽과 다른 쪽이 같은 인가 기록을 읽는다
- [ ] 시험: 24시간 넘게 인가 기록이 없는 등록은 정리되고, 인가 기록이 있는 등록은 남는다
- [ ] 동의 제출(`POST /oauth2/authorize`)과 `/oauth2/token` 은 이 이슈에서 거절된다
- [ ] 로컬에서 Codex CLI `codex mcp add heymoa --url …` 와 Claude Code 가 등록을 마치고 로그인 주소를 연다
- [ ] 운영 배포 뒤(꺼진 상태) `/mcp` 401 은 `Bearer` 만이고 `/.well-known/oauth-authorization-server` 는 지금 없는 경로와 같은 응답이다
- [ ] ADR 과 `contracts/server-agent.md` 갱신이 docs PR 로 올라간다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

토큰 없이 MCP 주소만 등록한 에이전트(Claude Code·Codex CLI 등)가 HeyMoa 의 인가 서버를 스스로 찾아 클라이언트로 등록하고, 사용자를 브라우저의 HeyMoa 로그인과 web 동의 화면 앞까지 데려온다. 사용자는 토큰을 복사하지 않는다. 동의 뒤 위임 생성과 토큰 발급은 <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>, 토큰 갱신은 <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>가 잇는다.

## 왜 필요한가

지금 `/mcp` 는 개인 토큰이 없으면 401 만 돌려주고, 에이전트에게 어디서 인가를 받으라고 알리지 않는다. HeyMoa 는 Google 로그인·Linear·GitHub 연동에서 남이 발급한 토큰을 받아 쓰기만 했고, 토큰을 발급하는 쪽이 된 적이 없다. [claude.ai](<http://claude.ai>)·ChatGPT 는 고정 헤더를 보내지 못해 OAuth 로만 붙는다(PRD 「연결 방식」).

## 하는 것

- [ ] **인가 서버 구현을 ADR 로 남긴다** — Spring Security 7.1 에 합쳐진 인가 서버(Spring Authorization Server, 이하 SAS)를 쓰고, 토큰 저장은 HeyMoa 테이블로 바꾼다. 근거는 2026-10-05 실측(아래 「위험과 열린 질문」)과 기본값을 바꾼 지점이다
- [ ] **찾기 정보** — 인가 서버 메타데이터와 보호 리소스 메타데이터(`authorization_servers`·`scopes_supported` 포함)를 연다. 토큰 없는 `/mcp` 요청의 401 이 보호 리소스 메타데이터 위치를 알린다. 운영 ALB 뒤에서도 공개 주소(`https://api.heymoa.app`)로 적힌다
- [ ] **클라이언트 자체 등록(DCR, RFC 7591)** — 인증 없이 등록을 받되 HeyMoa scope 만 허용하고, 돌아갈 주소는 loopback(`127.0.0.1`·`localhost`)과 https 만 받는다. 등록 횟수에 상한을 두고, 토큰을 한 번도 받지 않은 등록은 정리한다
- [ ] **인가 요청** — 인가 코드 + PKCE(S256)만 받는다. 돌아갈 주소는 등록한 값과 정확히 일치해야 하고, loopback 은 포트만 달라도 받는다(Claude Code 는 `localhost` 의 임의 포트를 쓴다). 인가 코드는 짧게, 한 번만 쓰인다
- [ ] **사람 확인은 서버 세션 없이** — 지금 로그인 쿠키로 사람을 확인한다. 로그인하지 않았으면 web 로그인으로 보내고, 로그인 뒤 같은 인가 요청으로 돌아오게 한다(web 쪽 경로는 <issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>). ECS 태스크가 여럿이어도 한 인가 흐름이 어느 태스크에 닿든 이어진다
- [ ] **동의는 web 화면으로 넘긴다** — 동의가 필요한 요청은 web 동의 화면 주소로 보낸다. 동의 결과 처리와 위임 생성은 <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue> 이다
- [ ] **켜는 시점을 설정으로 둔다** — 401 의 메타데이터 안내와 인가·등록 엔드포인트는 설정으로 켜고, 동의 화면(<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>)과 토큰 발급·갱신(<issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>·<issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>)이 운영에 나간 뒤 켠다. 먼저 켜면 개인 토큰이 만료된 Claude Code 가 401 안내를 보고 아직 없는 동의 화면으로 사용자를 데려간다
- [ ] **경계 문서** — docs `contracts/server-agent.md` 에 인가 서버 엔드포인트·메타데이터·401 안내를 더한다

## 안 하는 것

* 위임 연결과 토큰 발급 — <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>, 토큰 갱신 — <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>. 이 이슈만으로는 동의 화면 앞에서 멈춘다
* 동의 화면 — web 몫이다(<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>)
* CIMD(클라이언트가 자기 정보 URL 을 `client_id` 로 쓰는 등록 방식) — PRO-54-I13. 지원한다고 알리지 않으면 클라이언트는 DCR 로 붙는다
* 토큰 조회(introspection)·철회(revocation) 엔드포인트 — MCP 클라이언트의 연결 흐름에 쓰이지 않는다. 끊기는 위임 회수로 한다

## 완료 기준

- [ ] 설정을 켠 환경에서 토큰 없는 `POST /mcp` 가 401 과 `WWW-Authenticate: Bearer resource_metadata=…` 를 돌려주고, 두 메타데이터가 공개 주소로 응답한다(`curl` 로 확인). 끈 환경에서는 지금과 같은 401 이다
- [ ] 시험: 공개 등록 성공 / 다른 scope·원격 http 주소·`javascript:` 주소 거절 / 상한 초과 거절
- [ ] 시험: 로그인 안 한 인가 요청은 web 로그인으로, 로그인한 요청은 web 동의 화면 주소로 간다. 어느 응답에도 서버 세션 쿠키가 없다
- [ ] 시험: 돌아갈 주소 불일치, PKCE 없음·`plain` 은 거절하고, loopback 의 다른 포트는 받는다
- [ ] 로컬에서 Codex CLI 의 `codex mcp add heymoa --url …` 가 등록을 마치고 로그인 주소를 연다

## 의존 관계

* 선행: <issue id="33a64189-c0d9-49cc-8d77-873bb63a0001" href="https://linear.app/minswon/issue/APP-803/mcp-%EC%97%94%EB%93%9C%ED%8F%AC%EC%9D%B8%ED%8A%B8%EB%A5%BC-%EC%97%B4%EA%B3%A0-%EA%B0%9C%EC%9D%B8-%ED%86%A0%ED%81%B0%EC%9C%BC%EB%A1%9C-%EC%9C%84%EC%9E%84%EC%9D%84-%EC%B0%BE%EC%95%84-%EC%9A%94%EC%B2%AD%EB%A7%88%EB%8B%A4-%EA%B6%8C%ED%95%9C%EC%9D%84-%EB%8B%A4%EC%8B%9C-%ED%8C%90%EC%A0%95%ED%95%9C%EB%8B%A4-server">APP-803</issue>(MCP 엔드포인트, 완료)
* 후속: <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue> · PRO-54-I13(CIMD, 발행 보류 — Linear 이슈 없음)
* 운영: 이 이슈의 OAuth 설정은 <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>·<issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>·<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue> 이 운영에 나간 뒤 켠다

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「연결 방식」, 「하는 것 · 2단계」
* ADR: docs `adr/0024-mcp-stateless-servlet.md` — MCP 의 세션 없는 서블릿 전송. 이 이슈가 인가 서버 ADR 을 새로 더한다
* 경계 문서: docs `contracts/server-agent.md`

## 위험과 열린 질문

2026-10-05 실측(Spring Boot 4.1.1 · Spring Security 7.1.1 · Jackson 3, 같은 DB 를 쓰는 인스턴스 둘)에서 Codex CLI 0.160 의 `codex mcp login` 이 끝까지 성공했다. 다만 SAS 기본값 그대로는 막히는 자리가 있어 착수 때 함께 바꾼다.

* 공개 등록에 scope 가 있으면 등록을 거절한다. 보호 리소스 메타데이터가 scope 를 알리면 Codex 는 그 scope 를 넣어 등록하므로 그대로는 붙지 않는다. 빈 scope 거절 수정(spring-security#19765)은 2026-10-05 기준 7.1.x 에 없다
* 인가 엔드포인트 필터가 쿠키 토큰 인증 필터보다 먼저 돌아, 지금 방식 그대로면 로그인한 사람도 「로그인 안 됨」이 된다. 쿠키 인증을 그 앞에 둬야 한다
* HeyMoa 로그인 주체(`UserAuthenticationToken`)는 Jackson 3 허용 목록 밖이라 인가 기록을 읽을 때 실패한다. 인가 서버 쪽에서는 표준 주체로 바꾼다
* SAS 가 주는 테이블 스키마는 `blob` 이라 PostgreSQL 에서 그대로 돌지 않는다. 마이그레이션을 따로 쓴다
* web·server 의 로그인 `returnTo` 는 상대 경로만 받는다(열린 리다이렉트 방어). 로그인 뒤 server 인가 요청으로 돌아오는 길은 web 안의 경로를 거친다 — 방어를 풀지 않는다

Source: PRO-54-I07 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I07-oauth-authorization-server.md` @ `93c268d`
```

### Linear 댓글 원문

#### 댓글 def0f817-bfae-4026-845e-9f06e0ca188d

```json
{
  "id": "def0f817-bfae-4026-845e-9f06e0ca188d",
  "attachments": [],
  "createdAt": "2026-10-05T08:40:28.796Z",
  "updatedAt": "2026-10-05T08:40:28.714Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/346 (프로젝트 브랜치 `pro-54/외부-에이전트-연결` 에 `5410ca71` 로 병합)

**된 것**
- `agent-oauth.enabled` 를 켜면 인가 서버가 열립니다. 보호 리소스 메타데이터, 인가 서버 메타데이터, 클라이언트 자체 등록, `GET /oauth2/authorize` 입니다. 끄면 지금과 같습니다(`AgentOAuthDisabledTest`).
- `/mcp` 401 이 `resource_metadata` 를 알려, 에이전트가 MCP 주소 하나로 인가 서버를 찾아갑니다.
- 로컬 compose 에서 Codex CLI 0.160 과 Claude Code 2.1.285 가 둘 다 스스로 등록했고, 인가 주소가 web `/oauth/authorize?<같은 쿼리>` 로 302 됩니다.
  - Claude Code 는 `localhost` 임의 포트를 쓰고, 다시 로그인할 때 등록을 그대로 다시 씁니다.
  - 같은 인가 주소에서 포트만 바꾸면 302, 다른 loopback 호스트면 400 입니다.
- 등록 상한(IP 1시간 60회, 전체 1일 1,000회)과 24시간 쓰지 않은 등록 정리가 돕니다. 실제 HTTP 로 부르는 `AgentOAuthAuthorizationServerIT` 14개 외 시험으로 확인했습니다.
- 로그인 성공 리다이렉트의 `returnTo` 를 인코딩해, 인가 요청의 쿼리가 로그인 뒤에도 그대로 남습니다.

**안 된 것**
- web 입구 뒤(동의·코드·토큰)는 닫아 두었습니다. APP-888·886·887 이 엽니다.
- 결정·경계 문서 docs#168(ADR-0025, `contracts/server-agent.md`)은 아직 병합되지 않았습니다.
- claude.ai·ChatGPT 의 실제 등록 요청 모양은 확인하지 않았습니다. OAuth 를 켜는 날 확인합니다.
- 운영은 꺼진 채입니다. 랩은 환경 변수 `AGENT_OAUTH_ENABLED=true` 로 켭니다.

**설계와 달라진 것**
- ③ 댓글에 적은 것 외에는 없습니다.
```

#### 댓글 7bfc06aa-c5c7-421a-9a31-9e329cecdcaa

```json
{
  "id": "7bfc06aa-c5c7-421a-9a31-9e329cecdcaa",
  "attachments": [],
  "createdAt": "2026-10-05T08:31:08.521Z",
  "updatedAt": "2026-10-05T08:31:08.453Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
③ 설계와 다르게 간 것 — PR: https://github.com/team-minswon/heymoa-server/pull/346 · 결정·경계 문서 https://github.com/team-minswon/docs/pull/168

- **랩(dev 프로필) 켜는 방식**: spec 은 「dev·test 에서 켠다」였는데, 이 레포는 dev 문서에 값을 두지 않는다는 규칙을 시험(`ApplicationYamlTest` 「바닥을 깔지 않는다」)으로 지킵니다. 그래서 랩은 yml 이 아니라 환경 변수 `AGENT_OAUTH_ENABLED=true` 로 켭니다. `local`·test 는 yml 로 켜고, 운영은 그대로 꺼짐입니다.
- **spec 에 없던 방어를 더했습니다**(codex 리뷰).
  - 쉼표가 든 redirect 는 거절합니다. SAS JDBC 저장소가 redirect 목록을 쉼표로 이어 저장해, 주소 하나가 둘로 늘어 허용 목록을 우회했습니다.
  - 닫힌 엔드포인트와 등록 상한은 SAS 와 같은 경로 매처로 판정합니다. `/oauth2/%61uthorize` 같은 인코딩 경로가 문자열 비교를 지나쳤습니다.
  - `jwks_uri`·서명 인증 방식 등록은 거절합니다.
  - 저장 길이를 넘는 등록은 400 으로 거절합니다.
- **인가 오류 응답을 직접 씁니다.** SAS 의 `sendError(400)` 이 `/error` 재디스패치에서 쿠키 체인 401 로 덮여, 400 OAuth 오류를 직접 쓰는 처리기를 달았습니다.
- 저장 표는 SAS 안내대로 `text`·`timestamptz` 입니다. PostgreSQL 저장 IT 로 확인했습니다.

**확인하지 못한 것**: Claude Code 로컬 연결. 작업 환경의 Claude Code 로그인이 만료돼 실행되지 않았습니다. Codex 는 로컬에서 등록부터 web 입구 302 까지 확인했습니다.
```

#### 댓글 81c52261-4b6b-4ba1-9e52-d27e91f9d2ce

```json
{
  "id": "81c52261-4b6b-4ba1-9e52-d27e91f9d2ce",
  "attachments": [],
  "createdAt": "2026-10-05T07:25:43.430Z",
  "updatedAt": "2026-10-05T07:25:43.406Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수 — 브랜치 `feat/app-885/oauth-authorization-server` ← 프로젝트 브랜치 `pro-54/외부-에이전트-연결`(dev `5c756102` 에서 팜). 2단계 server 이슈(APP-885·886·887)를 이 프로젝트 브랜치에 모은 뒤 dev 로 rebase 병합합니다.

plan: heymoa-server `docs/issues/APP-885-oauth-authorization-server/plan.md` (spec docs `3f47951`). 순서는 다음과 같습니다.
1. 로그인 복귀 쿼리 인코딩
2. 의존·설정·저장 표 — PostgreSQL 에서 SAS JDBC 저장소가 도는지 먼저 확인
3. 인가 서버 체인과 인가 요청
4. 클라이언트 자체 등록과 상한
5. `/mcp` 401 의 메타데이터 안내
6. 쓰지 않은 등록 정리
7. 로컬에서 Codex·Claude Code 확인
8. 경계 문서·ADR docs PR

쿠키 체인은 순서 4로 옮기고, 인가 서버 체인을 3에 둡니다.
```

#### 댓글 495a717d-53e7-4336-9b45-6691eef89e10

```json
{
  "id": "495a717d-53e7-4336-9b45-6691eef89e10",
  "attachments": [],
  "createdAt": "2026-10-05T07:00:00.097Z",
  "updatedAt": "2026-10-05T07:00:00.028Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/167 (docs `projects/PRO-54-외부-에이전트-연결/spec/APP-885/spec.md`)

**정한 것**
- **OAuth 설정은 기본 꺼짐**입니다. dev·test 만 켜고, 운영은 APP-886·887·888 이 나간 뒤 켭니다. 꺼져 있으면 `/mcp` 401 과 새 경로의 응답이 지금과 같습니다.
- **메타데이터 주소**는 요청이 아니라 설정(`app.api.base-url`)에서 만듭니다. 보호 리소스 메타데이터에 `authorization_servers` 와 `scopes_supported=["mcp:read"]` 를 채웁니다.
- **클라이언트 자체 등록**
  - scope 는 `mcp:read` 만 받습니다.
  - 돌아갈 주소는 loopback 이면 포트와 상관없이, https 면 허용 목록(`claude.ai`·`chatgpt.com`)만 받습니다.
  - 상한은 IP당 1시간 60회, 전체 1일 1,000회입니다.
  - 24시간 동안 인가 기록이 없는 등록은 정리합니다.
- **인가 요청**
  - PKCE S256 만 받습니다.
  - 쿠키 인증 필터를 SAS 인가 필터 앞에 두고, 주체는 표준형으로 바꿉니다. 서버 세션은 쓰지 않습니다.
  - 로그인 안 된 요청은 web `/oauth/authorize?<같은 쿼리>` 로, 동의는 web `/oauth/consent?client_id&scope&state` 로 보냅니다.
- **저장**은 SAS 테이블을 PostgreSQL 용으로 고친 두 표(등록 클라이언트, 인가 기록)와 SAS JDBC 저장소를 씁니다.
- 검토 중에 추가된 것: 로그인 성공 리다이렉트가 `returnTo` 를 인코딩하지 않아 `&` 뒤가 잘리는 문제가 있어, 이 이슈에서 함께 고칩니다.

**일부러 안 하는 것**
- 동의 제출과 `/oauth2/token` — 위임에 묶이지 않은 토큰이 나가지 않게 APP-886 까지 닫아 둡니다.
- digest 저장, 위임 연결, `resource` 검사, 동의 기억 끄기 — APP-886
- refresh 토큰 — APP-887
- web 두 경로와 무한 왕복을 끊는 장치 — APP-888
- CIMD, 토큰 조회·철회 엔드포인트

**열린 질문**
- claude.ai·ChatGPT 의 실제 등록 요청 모양 — OAuth 를 켜는 날 확인합니다.
- Claude Code 로컬 연결 — 이 이슈를 구현하면서 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-885",
  "uuid": "646ebbab-db1c-400d-9ba6-1077b61d953e",
  "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server",
  "gitBranchName": "feature/app-885-oauth-인가-서버-골격과-클라이언트-자체-등록-server",
  "createdAt": "2026-10-05T06:27:38.051Z",
  "updatedAt": "2026-10-06T13:07:38.453Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T08:39:41.933Z",
  "startedAt": "2026-10-05T06:59:51.774Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "411041d2-42e9-416e-b6c2-96a3800cd491",
      "title": "[APP-885] OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/346"
    },
    {
      "id": "0ca7329e-c569-4452-9c00-0ae813b24d1a",
      "title": "PRO-54 외부 에이전트 OAuth 인가 서버 결정(ADR-0025)과 경계 문서",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/168"
    },
    {
      "id": "7e2f0c39-e562-4591-a7da-72ff4b0a9602",
      "title": "PRO-54 OAuth 인가 서버 골격과 클라이언트 자체 등록 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/167"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T06:27:38.051Z",
      "endedAt": "2026-10-05T06:59:51.774Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T06:59:51.774Z",
      "endedAt": "2026-10-05T07:03:05.317Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T07:03:05.317Z",
      "endedAt": "2026-10-05T07:04:00.181Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:04:00.181Z",
      "endedAt": "2026-10-05T07:25:41.947Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:25:41.947Z",
      "endedAt": "2026-10-05T08:39:41.957Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T08:39:41.957Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-54] 외부 에이전트 연결",
  "projectId": "9c293be4-c07f-45c0-adc9-66ee94e28a77",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-886",
        "title": "동의로 만든 위임과 OAuth access 토큰 발급 (server)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-803",
        "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-887",
        "title": "OAuth refresh 토큰 교체와 재사용 감지 (server)"
      },
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      },
      {
        "id": "APP-932",
        "title": "운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 (server)"
      },
      {
        "id": "APP-889",
        "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

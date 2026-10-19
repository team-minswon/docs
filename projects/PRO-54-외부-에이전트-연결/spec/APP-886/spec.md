# 동의 화면에서 허락하면 그 워크스페이스의 위임이 새로 생기고, 에이전트는 그 위임에 묶인 OAuth access 토큰으로 개인 토큰과 같은 판정을 받으며 `/mcp` 를 쓴다

- 이슈: [APP-886](https://linear.app/minswon/issue/APP-886) — 선행 [APP-885](https://linear.app/minswon/issue/APP-885)(인가 서버 골격) · 후속 [APP-887](https://linear.app/minswon/issue/APP-887)(refresh) · [APP-888](https://linear.app/minswon/issue/APP-888)(web 동의 화면) · [APP-889](https://linear.app/minswon/issue/APP-889)(연결 목록 화면)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「정한 것」 1·3·4·6, 「다 됐다고 판단하는 기준 · 2단계」
- 영향받는 서비스: heymoa-server. 이 spec 이 정하는 동의 API 는 APP-888 이, 연결 목록의 새 필드는 APP-889 가 쓴다
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 동의 API 셋(`GET /v1/agent-oauth/consent`, `POST /v1/agent-oauth/consent/approve`, `POST /v1/agent-oauth/consent/deny`)을 더하고, `GET /v1/agent-delegations` 응답에 `credentialKind` 를 더한다. 바깥 경계는 `/oauth2/token` 이 열리고 `/mcp` 가 `hmo_` 토큰을 받는다. 요약은 구현 PR 과 함께 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) §1.1 에 더한다
- 읽은 문서: docs `origin/main @ b6dd326` · heymoa-server `pro-54/외부-에이전트-연결 @ 5410ca71` · Spring Security 7.1.1 소스(`OAuth2AuthorizationConsentAuthenticationProvider`, `OAuth2AuthorizationCodeAuthenticationProvider`, `OAuth2AuthorizationCodeRequestAuthenticationProvider`, `OAuth2AccessTokenGenerator`)

## 무엇이 문제인가

**APP-885 뒤 인가 흐름은 동의 화면 주소에서 멈춘다.**

- 로그인한 사람의 인가 요청은 Spring Authorization Server(SAS)가 진행 중인 인가 기록(`oauth2_authorization`, state 로 찾는다)을 저장하고 web `/oauth/consent?client_id&scope&state` 로 302 한다.
- SAS 의 동의 제출(`POST /oauth2/authorize`)과 토큰 발급(`/oauth2/token`)은 닫혀 있다(403, `AgentOAuthClosedEndpointsFilter`). 열면 위임에 묶이지 않은 토큰이 나가기 때문이다.
- 인가 기록은 SAS 의 `JdbcOAuth2AuthorizationService` 가 쓴다. 이 저장소는 코드·토큰 값을 열에 그대로 쓰고 그 값으로 찾는다. 지금은 발급하지 않아 원문이 저장된 적이 없다.

**위임과 연결 자격은 이미 나뉘어 있다(APP-801).**

- `agent_delegations` 는 「누가 어느 워크스페이스를 맡겼나」와 회수·유휴 만료(마지막 사용 뒤 90일)를 진다.
- `agent_credentials` 는 위임을 증명하는 자격이다. 종류(`kind`)는 `PERSONAL_TOKEN` 하나뿐이고, `token_digest`·`token_hint` 가 NOT NULL 이며 `token_digest` 가 유일하다.
- 개인 토큰 생성(`CreateAgentDelegationService`)은 워크스페이스를 잠그고 멤버를 확인한 뒤 위임과 자격을 저장한다. 멤버가 아니면 `WorkspaceNotFoundException` 이다.
- `/mcp` 필터(`AgentTokenAuthenticationFilter`)는 브라우저 `Origin` 을 거절하고, `ResolveAgentDelegationHandler` 로 토큰 digest → 자격 → 위임 → 위임 활성 → 멤버십을 판정한다. 그다음 1분 150회 상한, 사용 기록(만료를 미룸)을 거친다. 거절은 모두 같은 401 이다.
- 연결 목록(`GET /v1/agent-delegations`)은 개인 토큰 자격만 left join 해 `tokenHint` 를 싣는다. 응답에 자격 종류가 없다.

**SAS 7.1.1 이 하는 것과 안 하는 것(소스로 확인).**

| 자리 | 동작 |
|---|---|
| 동의 처리 | state 로 인가 기록을 찾고, 요청한 주체의 이름이 인가 요청 때 주체와 같아야 한다. 고른 scope 가 비면 인가 기록을 지우고 `access_denied` 다. 통과하면 인가 코드를 만들어 기록에 저장한다 |
| 동의 결과에 싣는 값 | scope 뿐이다. 추가 파라미터는 동의 customizer 에 보이지만 인가 기록에 남지 않는다. 고른 워크스페이스를 실을 자리가 없다 |
| 동의 기억 | 동의 결과를 동의 저장소에 남기고, 다음 인가 요청에서 기억한 scope 가 요청 scope 를 덮으면 동의를 건너뛴다. 이 판정은 교체할 수 있다(`setAuthorizationConsentRequired`) |
| 코드 교환 | 이미 쓰인 코드면 그 기록의 refresh(없으면 access) 토큰을 무효로 표시하고 `invalid_grant` 다. 교환이 끝나면 코드를 무효로 표시한다 |
| access 토큰 | 불투명 형식(REFERENCE)이면 96바이트 무작위 값이다. 형식과 수명은 등록 클라이언트의 토큰 설정에서 온다 |
| 등록 클라이언트 토큰 설정 | 자체 등록의 기본값은 JWT(SELF_CONTAINED)·5분이고 885 의 등록 변환기는 이를 바꾸지 않는다. JWT 생성기는 885 가 자동 구성을 빼서 없으므로, 그대로 열면 발급이 실패한다 |
| `resource`(RFC 8707) | 검사하지 않는다. 인가 요청의 추가 파라미터로 기록에 남을 뿐이다 |
| 저장 표 | `oauth2_authorization` 에는 `state` 외에 코드·토큰 값 열의 인덱스가 없다(885 가 `state`·`registered_client_id` 인덱스만 더했다). 만든 시각 열도 없다 |

**APP-885 의 쓰지 않은 등록 정리**는 「등록한 지 24시간이 지났고 인가 기록이 하나도 없는」 클라이언트를 지운다.

**실측.**

- 2026-10-05 레포 밖 실험 프로젝트(Spring Boot 4.1.1 · Spring Security 7.1.1 · 같은 H2 파일 DB 를 쓰는 인스턴스 둘)에서 SAS 인가 저장소를 감싸 코드·토큰 값을 digest 로 바꿔 저장했다. 인가 요청 A → 동의 B → 토큰 A → refresh B 가 이어졌고, DB 에는 digest 만 남았다. `JSESSIONID` 는 0개였다.
- 2026-10-05 로컬(APP-885 PR 검증)에서 Claude Code 2.1.285 와 Codex CLI 0.160 모두 인가 요청에 `resource={api}/mcp` 를 실었다. claude.ai·ChatGPT 는 확인하지 않았다.

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant A as 에이전트
    participant S as heymoa-server
    participant W as heymoa-web
    Note over A,W: 인가 요청과 로그인 확인은 APP-885
    S-->>W: 302 /oauth/consent?client_id&scope&state
    W->>S: GET /v1/agent-oauth/consent?state
    S-->>W: clientName · redirectHost · scopes
    W->>S: POST /v1/agent-oauth/consent/approve {state, workspaceId}
    S->>S: 잠금 · 멤버 확인 · 위임 생성 · SAS 동의 처리(코드) · OAuth 자격 저장
    S-->>W: redirectUri (code, state)
    W-->>A: 브라우저 이동 → 에이전트 콜백
    A->>S: POST /oauth2/token (code, code_verifier, resource)
    S-->>A: access_token=hmo_… (1시간)
    A->>S: POST /mcp Bearer hmo_…
    S->>S: 인가 기록 → OAuth 자격 → 위임 판정(개인 토큰과 같음)
```

### 동의 API

쿠키로 로그인한 사람이 부르는 REST API 다. web 동의 화면(APP-888)이 쓴다. `agent-oauth.enabled` 가 꺼져 있으면 컨트롤러를 등록하지 않는다.

| 경로 | 요청 | 응답 |
|---|---|---|
| `GET /v1/agent-oauth/consent?state=` | 동의 화면 주소에 실려 온 state | `clientName`(등록 이름), `redirectHost`(돌아갈 주소의 호스트), `scopes`(`["mcp:read"]`) |
| `POST /v1/agent-oauth/consent/approve` | `state`, `workspaceId` | `redirectUri` — 에이전트의 돌아갈 주소에 `code` 와 에이전트가 보낸 `state` 를 붙인 것 |
| `POST /v1/agent-oauth/consent/deny` | `state` | `redirectUri` — 같은 주소에 `error=access_denied` 와 `state` 를 붙인 것 |

- **state 판정은 셋 모두 같다.** 인가 기록이 없거나, 동의 단계가 아니거나, 기록의 주체가 지금 로그인한 사람이 아니면 모두 같은 404(새 `AppErrorType` `AGENT_OAUTH_REQUEST_NOT_FOUND`)다. 남의 진행 중 요청이 있는지, 어떤 에이전트인지 드러내지 않는다. web 은 이 응답에 「에이전트에서 다시 연결하세요」를 띄운다.
- **허락은 한 트랜잭션이다.**
  1. 워크스페이스를 잠그고 멤버를 확인한다. 개인 토큰 생성과 같은 락이라, 그사이 내보내진 사람의 위임이 회수를 비켜 가지 못한다. 멤버가 아니면 개인 토큰 생성과 같은 응답이다.
  2. 위임을 새로 만든다. 이름은 등록 `client_name` 의 앞뒤 공백을 걷고 50자에서 자른 것이다. 같은 에이전트의 기존 OAuth 위임이나 개인 토큰 위임에 묶지 않는다.
  3. SAS 동의 처리(`OAuth2AuthorizationConsentAuthenticationProvider`)를 state, 주체(이름이 userId 인 표준 `UsernamePasswordAuthenticationToken` — 885 의 인가 요청과 같은 모양), scope `mcp:read` 로 부른다. state·주체·클라이언트 검사와 인가 코드 생성·저장을 SAS 가 한다.
  4. OAuth 자격을 저장한다. 종류 `OAUTH`, 위임, 등록 클라이언트 id, 인가 기록 id 다.
  5. SAS 가 돌려준 코드와 돌아갈 주소로 `redirectUri` 를 만든다.
- SAS 인가 저장소는 `JdbcTemplate` 이라 같은 트랜잭션에 든다고 보고 설계했다. 하나라도 실패하면 위임·자격·코드가 함께 롤백된다. 이 전제는 plan 첫 단계에서 시험으로 확인한다(열린 질문).
- **거절**은 SAS 동의 처리에 scope 없이 넘긴다. SAS 가 인가 기록을 지우고 `access_denied` 를 던지므로, 그 오류로 `redirectUri` 를 만들어 돌려준다. 위임은 만들지 않는다.
- **SAS 의 동의 제출 엔드포인트(`POST /oauth2/authorize`)는 계속 닫는다.** 그 길로는 워크스페이스 없이 코드가 나가므로, 동의는 위 API 로만 받는다.

### 동의를 기억하지 않는다

- 인가 요청의 「동의 필요」 판정을 항상 참으로 바꾼다. 같은 에이전트가 다시 와도 동의 화면으로 간다.
- 동의 저장소는 아무것도 저장하지 않는 것으로 둔다. SAS 기본(메모리)을 두면 태스크마다 다른 상태가 쌓인다. 동의 기억 표(`oauth2_authorization_consent`)는 계속 만들지 않는다.

### 토큰 발급 — `POST /oauth2/token`

- 닫힌 엔드포인트 목록에서 `/oauth2/token` 을 뺀다. 토큰 조회·철회·device 는 계속 닫는다.
- **access 토큰은 `hmo_` 로 시작하는 불투명 문자열이다.** 접두어 뒤는 32바이트 무작위 값(base64url)이다. 개인 토큰(`hm_`)과 접두어로 갈리고, 유출 스캐너와 사람이 HeyMoa 토큰인 줄 알아본다.
- **수명은 1시간이다.** 설정(`agent-oauth.access-token-ttl`)으로 바꾼다. 형식과 수명은 등록 클라이언트의 토큰 설정을 보지 않고 서버가 정한다. 그래서 885 기간에 등록된 클라이언트도 같은 토큰을 받는다. 토큰 생성기를 이 기준으로 바꾼다.
- **refresh 토큰은 만들지 않는다.** 토큰 생성기가 access 만 만든다. refresh 요청은 refresh 토큰이 없어 `invalid_grant` 다. 발급·교체·재사용 감지는 APP-887 이다.
- 인가 코드는 SAS 기본 생성기와 수명(5분)을 그대로 쓴다.
- 토큰 응답은 `access_token`, `token_type=Bearer`, `expires_in`, `scope=mcp:read` 다.
- **코드 재사용**은 SAS 동작 그대로다. 두 번째 교환은 `invalid_grant` 이고, 첫 교환으로 받은 access 토큰은 무효로 표시된다. `/mcp` 가 그 표시를 본다.

### `resource` 검사

- 인가 요청과 토큰 요청 모두 본다.
- `resource` 가 없으면 `{app.api.base-url}/mcp` 로 본다. 보호 리소스가 `/mcp` 하나뿐이라, 다른 대상용 토큰이 생길 수 없다.
- 있으면 모든 값이 `{app.api.base-url}/mcp` 와 정확히 같아야 한다. 아니면 `invalid_target` 이다. 인가 요청에서는 885 의 redirect·scope 검증 뒤에 두어 돌아갈 주소로 오류를 보내고, 토큰 요청에서는 400 이다.

### 저장 — 원문을 남기지 않는다

- SAS 인가 저장소를 감싼다.
  - 저장할 때 인가 코드와 access 토큰(887 뒤에는 refresh 도)의 값을 SHA-256 digest 로 바꿔 쓴다. 값 앞의 표지로 이미 digest 인 값은 다시 바꾸지 않는다. SAS 가 읽어 온 기록을 무효로 표시해 다시 저장하는 길(코드 재사용)이 있기 때문이다.
  - 값으로 찾을 때(`findByToken`) 받은 값을 digest 로 바꿔 찾는다.
  - state 는 원문으로 둔다. 브라우저를 한 번 왕복하는 일회값이고, 그것만으로는 아무것도 얻지 못한다(동의 처리가 주체를 대조한다).
  - 에이전트에게 나가는 값은 SAS 가 만든 원문 객체라 영향이 없다.
- 마이그레이션 하나로 `oauth2_authorization` 에 `authorization_code_value`·`access_token_value` 인덱스를 더한다. 코드 교환과 `/mcp` 가 값으로 찾는다. 같은 마이그레이션에서 `created_at`(기본값 현재 시각)을 더한다. SAS 의 insert 는 이 열을 모르므로 기본값이 들어가고, 정리가 이 열로 나이를 잰다.

### `/mcp` 가 OAuth 토큰을 받는다

- `ResolveAgentDelegationHandler.resolve` 가 토큰 접두어로 찾는 길만 가른다.
  - `hm_` 은 지금처럼 자격 digest 로 찾는다.
  - `hmo_` 는 위 저장소에서 인가 기록을 access 토큰으로 찾는다. 그 access 토큰이 만료되지 않았고 무효 표시도 없을 때만, 인가 기록 id 로 OAuth 자격을 찾고 위임으로 간다.
  - 그 밖의 값은 찾지 않고 거절한다.
- 위임 이후는 하나다. 위임 활성(회수·유휴 만료), 멤버십, 1분 150회 상한, 사용 기록, `Origin` 거절, 같은 401 이 개인 토큰과 똑같이 돈다.
- 요청마다 인가 기록을 인덱스로 한 번 읽고 JSON 열을 역직렬화한다. 위임당 1분 150회 안이라 받아들인다.

### 자격 표

마이그레이션 하나로 `agent_credentials` 를 고친다. 기존 행은 건드리지 않는다.

- `token_digest`·`token_hint` 를 NULL 허용으로 바꾼다. OAuth 자격에는 토큰이 없다.
- `oauth_registered_client_id`·`oauth_authorization_id` 를 더한다. OAuth 자격에만 채운다.
- 종류별로 채워진 열이 맞는지 CHECK 로 지킨다. 개인 토큰은 digest·hint 만, OAuth 는 두 OAuth 열만 채운다.
- `oauth_authorization_id` 를 유일로 두어 `/mcp` 조회 인덱스로 쓰고, `oauth_registered_client_id` 에 인덱스를 둔다(정리 판정).
- SAS 표에 외래 키를 걸지 않는다. 인가 기록은 정리로 지워지지만, 자격은 「이 클라이언트로 연결이 생긴 적 있음」과 연결 목록의 종류 표시 근거로 남는다.

### 연결 목록

- `GET /v1/agent-delegations` 의 각 연결에 `credentialKind`(`PERSONAL_TOKEN`·`OAUTH`)를 더한다. 노출 enum 이라 `ExposedEnumContractTest` 에 값을 고정한다.
- OAuth 연결은 `tokenHint` 가 null 이고, `name` 이 에이전트 등록 이름이다.
- 위임 하나에 자격은 하나다. 조회는 종류를 가리지 않고 자격을 붙인다.
- 회수와 사용 내역 API 는 종류와 상관없이 그대로다.

### 정리

885 의 정리 스케줄러(1시간마다)에 더한다.

| 대상 | 기준 | 함께 지우는 것 |
|---|---|---|
| 동의 전에 멈춘 인가 기록(코드 없음) | `created_at` 이 1일 지남 | 없음 — 위임은 허락 때 생기므로 아직 없다 |
| 코드가 교환되지 않고 만료된 기록(코드 있음, access 토큰 없음) | 코드 만료가 지남 | 그 기록의 OAuth 자격과 위임. 위임은 쓰인 적이 없어 사용 내역이 없다 |
| 토큰이 모두 끝난 기록 | access 토큰 만료 뒤 1일, refresh 토큰 없음(887 뒤에는 refresh 도 만료 뒤 1일) | 기록만 지운다. 자격과 위임은 남는다 — 위임은 지금 규칙(회수·90일 유휴 만료)대로 목록에 남는다 |

- **885 의 쓰지 않은 등록 판정을 바꾼다.** 「등록 24시간 지남 + 인가 기록 없음」에 「그 클라이언트의 OAuth 자격 없음」을 더한다. 한 번이라도 연결이 생긴 등록은 인가 기록이 정리돼도 남는다. 그래야 등록 정보를 저장해 둔 Claude Code 가 다음 로그인 때 없는 `client_id` 로 막히지 않는다.
- 코드 만료 뒤의 교환은 SAS 가 거절하므로, 두 번째 줄의 정리가 진행 중인 교환과 겹치지 않는다.

### 인스턴스 여럿

- 서버 메모리에 상태를 두는 자리를 모두 DB 나 꺼짐으로 둔다. 인가 기록은 감싼 JDBC 저장소이고, 동의 저장소는 저장하지 않으며, 세션은 쓰지 않는다.
- 자동 시험은 컨텍스트 하나에서 이 셋을 본다. 인가 요청부터 `/mcp` 까지 어느 응답에도 세션 쿠키가 없는지, 두 번째 인가 요청도 동의 화면으로 가는지, 등록된 저장소 빈이 위의 것인지다. 컨텍스트를 하나 더 띄우는 시험은 두지 않는다(레포 규칙 「컨텍스트를 늘리지 않기」).
- 진짜 두 대는 로컬 compose 에 server 두 개를 같은 DB 로 띄워, 인가·동의·토큰·`/mcp` 를 번갈아 보내 확인하고 PR 에 남긴다. 885 실측과 같은 방식이다. 이슈의 완료 기준(「인스턴스 둘 시험」)과 달라지므로 착수 때 이슈에 ③ 댓글로 남긴다.

### 로그

- 허락·거절은 INFO 다(`userId`, `workspaceId`, `delegationId`, `clientId`). 토큰 발급도 INFO 다(`clientId`, `authorizationId`). `client_id` 는 서버가 만든 무작위 값이라 남긴다.
- 코드 재사용은 WARN 이다. 새어 나간 코드를 누가 쓴 것일 수 있다.
- `resource` 거절은 INFO 다(`reason=invalid_target`). 정리는 건수가 0 이 아닐 때만 INFO 한 줄이다.
- 토큰·코드·state 값은 남기지 않는다.

### 문서

구현 PR 과 같은 흐름에서 docs PR 로 올린다. 미러가 server 병합보다 먼저다.

- `contracts/specs/openapi3-server.yml` 미러: 동의 API 셋, 연결 목록의 `credentialKind`. web 사본과 `pnpm orval` 은 APP-888 이 첫 작업으로 한다.
- `contracts/server-agent.md` §1.1: 「아직 닫혀 있음」을 토큰 발급·동의 API·`hmo_` 토큰·`resource` 규칙으로 바꾼다. §1 의 인증 줄과 401 표에 OAuth 토큰을 더한다.
- ADR-0025 「결과」의 대가에 이번에 기대게 된 SAS 동작(동의 처리의 state·주체 검사, 코드 재사용 무효화, 저장소를 감싸는 자리)을 더한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 발급할 때마다 access 토큰 digest 를 자격 표에 복사해 `/mcp` 를 그대로 두기 | 같은 토큰의 정본이 둘이 된다. SAS 가 코드 재사용으로 무효 표시한 토큰을 자격 표에도 따라 반영해야 하고, APP-887 의 refresh 교체마다 그 동기화를 다시 짜야 한다 |
| 토큰을 발급하는 순간 위임 만들기 | 쿠키 없는 토큰 요청 안에서 멤버 확인과 잠금을 해야 하고, SAS 토큰 처리 사이에 끼워야 한다. 「토큰은 나갔는데 위임 생성 실패」를 다뤄야 한다 |
| 코드가 교환되지 않은 위임을 그대로 두기(90일 만료·직접 회수) | 쓰인 적 없는 연결이 목록에 쌓여 사용자가 지워야 한다. 어차피 미완 인가 기록을 정리하므로 같이 지우는 비용이 작다 |
| JWT access 토큰 | `/mcp` 가 요청마다 위임을 DB 에서 판정하므로 서명 검증으로 아낄 조회가 없다. 서명 키 관리만 생긴다 |
| access 수명 10분 / 24시간 이상 | 10분은 갱신 요청이 잦다. 24시간 이상은 아무도 모르게 샌 토큰이 오래 산다. 회수는 수명과 상관없이 다음 요청부터 막힌다 |
| `resource` 가 없으면 거절 | 사양(MUST)에는 맞지만, 안 보내는 클라이언트가 하나라도 있으면 연결이 깨진다. 보호 리소스가 하나라 관대하게 받아도 다른 대상 토큰이 생기지 않는다 |
| 동의 화면에서 연결 이름 입력 | 화면에 칸이, API 에 필드가 는다. 동의 화면을 「고르고 허락」으로 둔다. 필요해지면 목록에서 이름 고치기를 따로 넣는다 |
| web 이 SAS 동의 제출(`POST /oauth2/authorize`)로 폼을 보냄 | 동의 결과에 워크스페이스를 실을 자리가 없다. 멤버 아님 같은 오류가 에이전트 쪽 오류 리다이렉트로 튀어, 화면이 안내할 수 없다. APP-888 이 「server 동의 API → server 가 준 주소로 이동」을 전제로 발행됐다 |
| 동의를 SAS 없이 직접 처리(코드 생성·저장) | state·주체·클라이언트 검사와 코드 발급을 우리가 다시 쓴다. SAS 동의 처리를 그대로 부르면 그 검사가 검증된 코드에 남는다 |
| 동의 기억 표를 두고 매번 지우기 | 판정을 항상 참으로 두면 표가 필요 없다 |
| 인스턴스 둘 자동 시험(컨텍스트 하나 더) | 레포 규칙 「컨텍스트를 늘리지 않기」에 걸리고 빌드가 느려진다. 메모리 상태 자리를 모두 DB·꺼짐으로 바꾸므로, 한 컨텍스트에서 그 빈을 보는 것으로 회귀를 잡는다 |
| web 사본·orval 까지 이 이슈에서 | 쓰는 코드 없이 생성물만 들어간다. 그것을 쓰는 APP-888 의 첫 작업으로 둔다 |
| 885 의 등록 정리 판정을 그대로 두기 | 인가 기록이 정리된 클라이언트의 등록이 지워져, 등록을 저장해 둔 Claude Code 가 없는 `client_id` 로 막힌다 |

## 범위 밖

- refresh 토큰 발급·교체·재사용 감지 — [APP-887](https://linear.app/minswon/issue/APP-887). 이 이슈는 refresh 를 만들지 않는다
- 동의 화면과 로그인 복귀 경로, web openapi 사본과 `pnpm orval` — [APP-888](https://linear.app/minswon/issue/APP-888)
- 연결 목록 화면과 연결 안내 전환 — [APP-889](https://linear.app/minswon/issue/APP-889)
- 토큰 교환 때 위임 상태를 다시 보기 — 허락 뒤 코드 수명(5분) 안에 회수돼도 `/mcp` 가 다음 요청에서 막는다
- 같은 에이전트의 기존 OAuth 위임을 다시 쓰기 — 위임이 쌓이는 모양을 운영에서 보고 정한다(이슈 「위험과 열린 질문」)
- 연결 이름 고치기
- CIMD(PRO-54-I13), 토큰 조회·철회 엔드포인트 — APP-885 와 같은 이유로 하지 않는다
- 운영에서 OAuth 켜기 — APP-887·888 이 운영에 나간 뒤

## 어떻게 실패하나

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 워크스페이스를 고르지 않은 채 코드나 토큰이 나감 | 시험: SAS 동의 제출 엔드포인트는 403 이고, 두 번째 인가 요청도 동의 화면으로 간다. OAuth 자격이 없는 인가 기록의 토큰은 `/mcp` 401 | 코드 수정. 나간 토큰은 위임이 없어 쓸 수 없다 |
| 위임은 생겼는데 코드·자격 저장이 실패해 어긋남 | 한 트랜잭션이다. 시험: 자격 저장이 실패하면 위임도 코드도 남지 않는다 | — |
| 저장소 감싸기가 틀려 원문이 저장되거나, 이중 digest 로 코드 재사용 무효화가 맞지 않음 | 시험: DB 쿼리로 원문이 없음을 본다. 코드 재사용 뒤 처음 받은 토큰이 `/mcp` 401 이다 | 원문이 남았으면 그 기록을 지운다(토큰 무효). 운영은 OAuth 가 꺼져 있다 |
| SAS 패치가 동의 처리·코드 교환·토큰 생성 동작을 바꿈 | 시험: 위 흐름 전부(허락·거절·재사용·`resource`·기억 안 함) | 버전을 고정하고 패치를 따로 올린다 |
| `resource` 를 다른 값으로 보내는 클라이언트가 막힘 | INFO 로그(`reason=invalid_target`). 사용자는 연결이 안 된다고 알린다 | 규칙을 코드로 고친다 |
| 인덱스 없이 인가 기록을 값으로 찾아 코드 교환·`/mcp` 가 느려짐 | 이 spec 이 인덱스를 더한다. 시험은 결과만 보므로 인덱스 누락은 리뷰에서 본다 | 마이그레이션 추가 |
| 정리가 진행 중인 연결을 지움 | 기준이 코드·토큰 만료 뒤라 겹치지 않는다. 시험: 경계 시각 앞뒤 | 코드 수정. 지워진 연결은 에이전트에서 다시 연결한다 |
| 886 만 나간 상태에서 OAuth 를 켜 1시간마다 다시 동의하고 위임이 쌓임 | 운영은 887·888 뒤에 켠다(885 와 같다) | 설정을 끈다 |
| 에이전트가 등록 이름으로 다른 앱을 사칭함 | 동의 화면이 「HeyMoa 가 확인한 앱이 아닙니다」와 돌아갈 주소 호스트를 함께 보인다(APP-888) | 사용자가 연결을 회수한다 |

**되돌릴 수 없는 지점은 Flyway 번호다.** 한 번 적용된 번호는 옮길 수 없다. 두 마이그레이션은 열·인덱스를 더하고 NOT NULL 을 푸는 것이라 기존 행의 값을 바꾸지 않는다. 되돌리려면 뒤 마이그레이션에서 OAuth 자격 행을 지운 뒤 열을 지운다 — 운영은 OAuth 가 꺼져 있어 그 행이 없다.

## 열린 질문

- [ ] SAS 인가 저장소(`JdbcTemplate`)가 JPA 트랜잭션에 함께 드는지 — plan 첫 단계에서 「자격 저장이 실패하면 코드도 롤백된다」 시험으로 확인한다. 들지 않으면 허락 처리 순서를 다시 정한다
- [ ] claude.ai·ChatGPT 가 `resource` 를 보내는지, 보낸다면 값이 `{api}/mcp` 와 정확히 같은지 — 운영에서 OAuth 를 켜는 날 확인한다
- [ ] 같은 에이전트로 다시 로그인할 때 위임이 쌓이는 모양 — 운영에서 본다

## 다 됐다고 판단하는 기준

- [ ] 시험: 인가 요청 → 동의 API 허락 → 인가 코드 → `/oauth2/token` → `hmo_` 토큰으로 `/mcp` 도구 호출이 성공하고, 사용 내역에 남는다
- [ ] 시험: 같은 에이전트의 두 번째 인가 요청도 web 동의 화면 주소로 간다
- [ ] 시험: 허락할 때마다 위임이 하나씩 생기고 이름은 등록 이름(50자)이다. 거절하면 위임이 생기지 않고 `redirectUri` 에 `error=access_denied` 가 실린다
- [ ] 시험: 동의 API 셋이 없는 state·다른 사람의 state 에 같은 404 를 돌려주고, 멤버가 아닌 워크스페이스로 허락하면 개인 토큰 생성과 같은 응답이다
- [ ] 시험: OAuth 위임을 회수·만료·멤버십 종료시키면 그 토큰이 401 이다 — 개인 토큰 위임과 같은 시험을 통과한다
- [ ] 시험: 다른 `resource` 는 인가 요청과 토큰 요청 모두 `invalid_target` 이고, `resource` 가 없으면 받는다
- [ ] 시험: 인가 코드를 다시 쓰면 `invalid_grant` 이고, 처음 받은 토큰도 `/mcp` 401 이다
- [ ] 시험: 인가 요청부터 `/mcp` 까지 세션 쿠키가 없고, 동의 저장소가 아무것도 저장하지 않으며, 인가 기록 저장소가 감싼 JDBC 저장소다
- [ ] DB 의 `oauth2_authorization` 에 인가 코드·access 토큰 원문이 없다(쿼리로 확인)
- [ ] 시험: 정리가 1일 지난 동의 전 기록, 교환되지 않고 만료된 기록과 그 위임·자격, 토큰이 끝난 지 1일 지난 기록을 지운다. OAuth 연결이 생긴 적 있는 등록은 24시간이 지나도 남는다
- [ ] 시험: 연결 목록이 `credentialKind` 를 싣고, OAuth 연결의 `tokenHint` 는 null 이다
- [ ] 로컬 compose 에 같은 DB 를 쓰는 server 두 대를 띄워 인가·동의·토큰·`/mcp` 를 번갈아 보내도 이어지는 것을 확인하고 PR 에 남긴다
- [ ] 로컬에서 Codex CLI 가 동의 API 허락(curl 로 흉내) 뒤 토큰을 받아 `list_projects` 를 부른다
- [ ] openapi 미러·`contracts/server-agent.md`·ADR-0025 갱신이 docs PR 로 올라가고, server 병합보다 먼저 병합된다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

동의 화면에서 워크스페이스를 고르고 허락하면 그 워크스페이스의 위임이 하나 생기고, 그 위임에 묶인 OAuth access 토큰이 에이전트에 발급된다. 에이전트는 개인 토큰으로 붙었을 때와 같은 도구를 같은 권한으로 쓴다. 위임을 회수하면 그 위임의 토큰이 바로 막힌다. access 토큰이 만료된 뒤 다시 로그인하지 않고 이어 쓰는 것은 <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>다.

## 왜 필요한가

<issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue>만으로는 사람을 동의 화면 앞까지만 데려온다. 토큰이 위임과 따로 발급되면 회수·만료·멤버십 판정·요청 상한·사용 내역이 개인 토큰과 OAuth 토큰에서 따로 돌게 된다. PRD 는 두 자격이 같은 위임 판정을 지나 회수의 길이 하나라고 정했다(PRD 「연결 방식」).

## 하는 것

- [ ] **동의 화면이 쓰는 API** — 진행 중인 인가 요청의 에이전트 이름·돌아갈 주소의 호스트·요청 범위를 돌려주고, 허락(고른 워크스페이스)과 거절을 받는다. 거절하면 아무것도 만들지 않는다
- [ ] **동의 한 번에 위임 하나** — 허락하면 위임을 새로 하나 만들고 연결 자격 종류를 OAuth 로 둔다. 기존 위임(개인 토큰 위임 포함)에 묶지 않는다
- [ ] **동의를 건너뛰지 않는다** — 같은 에이전트가 다시 로그인해도 동의 화면을 거친다. Spring Authorization Server(SAS)는 한 번 동의한 클라이언트의 동의를 기억해 건너뛰는데, 그러면 워크스페이스를 고르지 않은 채 토큰이 나간다
- [ ] **access 토큰 발급** — 짧은 수명으로 준다. 인가 코드가 두 번 쓰이면 거절하고 그 코드로 발급한 토큰을 무효로 한다
- [ ] **토큰 대상 검사** — 인가·토큰 요청의 `resource`(RFC 8707)가 HeyMoa MCP 주소일 때만 발급하고, `/mcp` 는 다른 대상용 토큰을 받지 않는다
- [ ] **원문을 저장하지 않는다** — 인가 코드와 토큰은 개인 토큰처럼 digest 로만 저장하고 digest 로 찾는다
- [ ] `/mcp` **가 OAuth 토큰을 받는다** — 개인 토큰과 같은 판정을 지난다: 위임 회수·90일 미사용 만료·멤버십·1분 150회 상한·사용 내역·브라우저 `Origin` 거절
- [ ] **연결 목록에 자격 종류** — 위임 목록 API 가 자격 종류(개인 토큰 / OAuth)와 에이전트 이름을 돌려준다
- [ ] **쌓이는 기록 정리** — 만료된 인가 코드와 끝까지 가지 않은 인가 요청 기록을 주기적으로 지운다
- [ ] **계약** — `contracts/server-agent.md` 와 openapi 미러에 동의 API·연결 목록 변경을 반영한다

## 안 하는 것

* refresh 토큰과 그 교체·재사용 감지 — <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>. 보안 판단이 따로 필요해 리뷰·되돌림 단위를 나눈다
* 동의 화면과 연결 화면 — web 몫이다(<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>·<issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web">APP-889</issue>)
* 동의 한 번에 워크스페이스 여럿 — 위임 범위는 워크스페이스 하나다(PRD 「정한 것」 1)
* 요청 종류 고르기 — 읽기·화면 열기만 있어 고르는 칸을 두지 않는다(PRD 「정한 것」 4)

## 완료 기준

- [ ] 시험: 인가 코드 → access 토큰 → MCP 도구 호출이 성공하고 사용 내역에 남는다
- [ ] 시험: 같은 에이전트가 두 번째로 인가를 요청해도 동의 화면 주소로 간다
- [ ] 시험: 허락할 때마다 위임이 하나씩 생기고, 거절하면 생기지 않는다
- [ ] 시험: OAuth 위임을 회수·만료·멤버십 종료시키면 그 토큰이 401 이다 — 개인 토큰 위임과 같은 시험을 통과한다
- [ ] 시험: 다른 `resource` 의 토큰 요청은 거절된다. 인가 코드를 다시 쓰면 거절되고 그 코드로 받은 토큰도 401 이다
- [ ] 시험: 같은 DB 를 쓰는 인스턴스 둘에 인가 → 동의 → 토큰을 번갈아 보내도 이어진다
- [ ] DB 의 인가 기록에 인가 코드·토큰 원문이 없다(쿼리로 확인)

## 의존 관계

* 선행: <issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue>
* 후속: <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue> · <issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue> · <issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web">APP-889</issue>

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「연결 방식」, 「정한 것」 1·3·4·6, 「다 됐다고 판단하는 기준 · 2단계」
* 경계 문서: docs `contracts/server-agent.md`

## 위험과 열린 질문

* SAS 의 기본 동의 처리는 scope 만 받는다. 고른 워크스페이스를 동의 결과에 싣는 자리와, 동의 기억을 끄는 방법은 spec 에서 정한다
* 같은 에이전트로 여러 번 로그인하면 위임이 여러 개 쌓인다. 쓰지 않는 쪽은 90일 미사용으로 만료되고 목록에서 회수할 수 있다. 기존 OAuth 위임을 다시 쓰게 할지는 운영에서 쌓이는 모양을 보고 정한다

Source: PRO-54-I11 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I11-oauth-token-and-delegation.md` @ `93c268d`
```

### Linear 댓글 원문

#### 댓글 ebb6fbff-4c73-48af-a860-6f022c06f228

```json
{
  "id": "ebb6fbff-4c73-48af-a860-6f022c06f228",
  "attachments": [],
  "createdAt": "2026-10-06T04:29:02.540Z",
  "updatedAt": "2026-10-06T04:29:02.460Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/352 (프로젝트 브랜치 `pro-54/외부-에이전트-연결` 에 `4ba6bc91` 로 병합) · 계약·ADR: https://github.com/team-minswon/docs/pull/173 (`7c933e7`)

**된 것**
- **동의 API 셋**(`GET /v1/agent-oauth/consent`, `POST …/approve`, `POST …/deny`): 허락할 때마다 그 워크스페이스로 위임이 하나씩 생기고(이름 = 에이전트 등록 이름), 에이전트로 돌아갈 주소를 돌려줍니다. 동의는 기억하지 않습니다.
- **`/oauth2/token`**: 불투명 `hmo_` access 토큰(1시간)을 발급합니다. `resource` 가 MCP 주소가 아니면 `invalid_target` 입니다. 코드를 다시 쓰면 앞서 받은 토큰도 무효입니다.
- **`/mcp`**: OAuth 토큰을 개인 토큰과 같은 위임 판정(회수·90일·멤버십·상한·사용 내역)으로 받습니다. 시험은 개인 토큰과 같은 표를 OAuth 위임에도 돌립니다.
- **저장**: 코드·토큰은 `sha256:` digest 로만 남습니다(DB 쿼리로 확인).
- **잠금**: 코드 교환·같은 동의의 허락과 거절·정리를 인가 기록 행 잠금 아래에서 돌립니다.
- **연결 목록**: `credentialKind` 를 싣습니다.
- **정리**: 동의 전 기록, 교환 안 된 기록(그 위임·자격과 함께), 끝난 토큰 기록을 지웁니다. 한 번 연결이 생긴 등록은 남깁니다.
- **검증**
  - 전체 2,747 개 시험 중 기존 나노초 문제 2 개 외 통과
  - 로컬 compose 에서 같은 DB 를 쓰는 server 두 대를 번갈아 흐름 전체가 이어짐. 같은 코드를 두 대에 동시에 교환해도 하나만 토큰을 받음
  - **Codex CLI 0.160 실제 로그인**부터 `list_projects` 호출까지 성공
  - 로컬 codex 리뷰 3회. 2·3회차(노력 high)는 지적 없음

**안 된 것**
- refresh 토큰 — APP-887. 그때까지 access 토큰이 끝나면 다시 동의해야 하므로 운영은 꺼진 채입니다.
- web 동의 화면과 web openapi 사본·`pnpm orval` — APP-888 이 첫 작업으로 합니다(docs 미러는 이미 갱신됨).
- 연결 목록 화면의 자격 종류 표시 — APP-889.
- Claude Code 로는 이번에 끝까지 붙여 보지 않았습니다(Codex 만). web 동의 화면이 생기면 APP-888 에서 확인합니다.
- claude.ai·ChatGPT 가 `resource` 를 보내는지, 같은 에이전트의 위임이 쌓이는 모양은 운영에서 OAuth 를 켜는 날 봅니다.

**설계와 달라진 것**
- ③ 댓글에 적은 것(인가 기록 행 잠금, 유니코드 공백 이름 대체) 외에는 없습니다.
```

#### 댓글 9409ddb3-3ad1-43a1-99cd-0a85843cb730

```json
{
  "id": "9409ddb3-3ad1-43a1-99cd-0a85843cb730",
  "attachments": [],
  "createdAt": "2026-10-06T03:45:35.698Z",
  "updatedAt": "2026-10-06T03:45:35.675Z",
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
③ 설계와 다르게 간 것 — 브랜치 `feat/app-886/oauth-token-and-delegation`

- **인가 기록 행 잠금을 더했습니다**(spec 에 없던 것, codex 리뷰 P1·P2). SAS 는 인가 기록을 잠그지 않고 읽고 판단한 뒤 통째로 다시 씁니다. 그래서 같은 기록을 두 요청이 동시에 다루면 둘 다 옛 상태로 판단합니다.
  - 같은 인가 코드를 동시에 두 번 교환하면 토큰이 둘 나가고 재사용 감지가 돌지 않았습니다. 이제 코드 교환을 그 행의 `FOR UPDATE` 아래에서 돌립니다. 늦은 쪽은 재사용으로 처리돼 앞서 나간 토큰까지 무효가 됩니다. 로컬 server 두 대에 같은 코드를 동시에 보내 세 번 모두 200 하나·400 하나를 확인했습니다.
  - 같은 동의 요청을 허락하는 동안 거절하면 위임만 남고 코드가 지워질 수 있었습니다. 허락·거절 모두 state 로 행을 먼저 잠그고 다시 읽습니다.
  - 정리가 교환 중인 기록의 자격·위임을 지울 수 있었습니다. 정리도 후보 행을 먼저 잠급니다.
  - SAS 의 재사용 무효화는 오류를 던지기 **전에** 저장하므로, 코드 교환은 그 오류로 롤백하지 않고 커밋한 뒤 다시 던집니다.
- **연결 이름**: 등록 이름이 NBSP 같은 유니코드 공백뿐이면 다듬은 뒤 비어 허락이 500 이 되던 것을 「외부 에이전트」로 대신합니다.
- **access 토큰 생성기**: 자체 등록 클라이언트의 SAS 기본 토큰 설정이 JWT·5분이라, 등록 설정과 상관없이 서버가 `hmo_`·1시간을 정합니다(spec 에 적은 그대로이고, 설계하며 소스로 확인한 이유입니다).
- **SAS 동의 처리를 쿠키 체인에서 부를 때** 인가 서버 문맥이 비어 있으면 실패해, 호출 동안 issuer·설정으로 세웁니다.
- 결정과 대가는 ADR-0025 에 더했습니다(docs PR 예정).
```

#### 댓글 f07b600c-7b4d-40c7-93dc-badebee60799

```json
{
  "id": "f07b600c-7b4d-40c7-93dc-badebee60799",
  "attachments": [],
  "createdAt": "2026-10-06T02:51:55.188Z",
  "updatedAt": "2026-10-06T02:51:55.164Z",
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
① 착수 — 브랜치 `feat/app-886/oauth-token-and-delegation` ← 프로젝트 브랜치 `pro-54/외부-에이전트-연결`(`5410ca71`, APP-885 포함).

plan: heymoa-server `docs/issues/APP-886-oauth-token-and-delegation/plan.md` (spec docs `126438b`). 순서는 다음과 같습니다.
1. digest 저장소와 동의 저장소 — 먼저 SAS 저장소가 JPA 트랜잭션에 함께 드는지 시험으로 확인합니다(spec 열린 질문)
2. 자격 표 마이그레이션과 연결 목록의 `credentialKind`
3. 동의 처리(조회·허락·거절)
4. 동의 API 컨트롤러
5. 토큰 발급과 `resource` 검사
6. `/mcp` 가 `hmo_` 토큰을 받음
7. 정리
8. 로컬 확인(server 두 대, Codex 실제 로그인)과 계약 문서 docs PR

완료 기준의 「인스턴스 둘」은 ② 에 적은 대로 단일 컨텍스트 시험 + 로컬 compose 확인으로 봅니다.
```

#### 댓글 7b1bc201-660c-4054-8a91-a8227e8f195c

```json
{
  "id": "7b1bc201-660c-4054-8a91-a8227e8f195c",
  "attachments": [],
  "createdAt": "2026-10-06T02:33:20.635Z",
  "updatedAt": "2026-10-06T02:33:20.536Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/172 (docs `projects/PRO-54-외부-에이전트-연결/spec/APP-886/spec.md`)

**정한 것**
- **동의 API 셋**(APP-888 이 씀): 조회 `GET /v1/agent-oauth/consent?state=`, 허락 `POST …/consent/approve`(`state`, `workspaceId`), 거절 `POST …/consent/deny`. 허락·거절은 에이전트로 돌아갈 주소를 돌려줍니다. state 가 없거나 남의 것이면 셋 모두 같은 404 입니다.
- **허락하는 순간 위임을 새로 만듭니다.** 워크스페이스 잠금 → 멤버 확인 → 위임 생성 → SAS 동의 처리(인가 코드) → OAuth 자격 저장을 한 트랜잭션에서 합니다. 위임 이름은 에이전트 등록 이름(50자)입니다.
- **동의를 기억하지 않습니다.** 「동의 필요」 판정을 항상 참으로 둡니다. SAS 의 동의 제출 엔드포인트(`POST /oauth2/authorize`)는 계속 닫습니다.
- **access 토큰**은 불투명 `hmo_` 토큰, 1시간입니다. 등록 클라이언트의 토큰 설정과 상관없이 서버가 정합니다. 인가 코드는 SAS 기본 5분입니다.
- **`resource`**: 없으면 우리 MCP 주소로 보고, 있는데 다르면 `invalid_target` 입니다. 인가 요청과 토큰 요청 모두 봅니다.
- **저장**: SAS 인가 저장소를 감싸 코드·토큰을 digest 로 저장하고 digest 로 찾습니다. `oauth2_authorization` 에 코드·토큰 값 인덱스와 `created_at` 을 더합니다.
- **`/mcp`**: `hmo_` 토큰은 SAS 인가 기록에서 찾고, 거기서부터 개인 토큰과 같은 위임 판정을 탑니다. 코드 재사용으로 SAS 가 무효로 만든 토큰도 막힙니다.
- **자격 표**: OAuth 자격은 토큰 대신 등록 클라이언트 id 와 인가 기록 id 를 가리킵니다. 연결 목록에 `credentialKind` 를 더합니다.
- **정리**: 동의 전 기록 1일, 교환되지 않고 만료된 기록은 위임·자격과 함께, 토큰이 끝난 기록은 1일 뒤에 지웁니다. APP-885 의 쓰지 않은 등록 판정은 「OAuth 연결이 생긴 적 없음」으로 바꿉니다.
- **계약**: openapi 미러, `contracts/server-agent.md`, ADR-0025 까지 이 이슈에서 합니다. web 사본과 orval 은 APP-888 이 합니다.

**일부러 안 하는 것**
- refresh 토큰 — APP-887. 이 이슈는 refresh 를 만들지 않습니다
- 토큰 교환 때 위임 상태 재확인 — `/mcp` 가 다음 요청에서 막습니다
- 같은 에이전트의 기존 OAuth 위임 다시 쓰기, 연결 이름 고치기

**완료 기준에서 달라지는 것**
- 「인스턴스 둘」은 자동 시험을 한 컨텍스트에서 무상태(세션 쿠키 없음, 동의 기억 안 함, 저장소가 DB)로 보고, 진짜 두 대는 로컬 compose 에서 손으로 확인해 PR 에 남깁니다. 컨텍스트를 늘리지 않는 레포 규칙 때문입니다.

**열린 질문**
- SAS 인가 저장소가 JPA 트랜잭션에 함께 드는지 — plan 첫 단계에서 시험으로 확인합니다.
- claude.ai·ChatGPT 가 `resource` 를 보내는지 — OAuth 를 켜는 날 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-886",
  "uuid": "9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52",
  "title": "동의로 만든 위임과 OAuth access 토큰 발급 (server)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server",
  "gitBranchName": "feature/app-886-동의로-만든-위임과-oauth-access-토큰-발급-server",
  "createdAt": "2026-10-05T06:27:39.562Z",
  "updatedAt": "2026-10-07T07:36:22.565Z",
  "archivedAt": null,
  "completedAt": "2026-10-06T04:28:35.939Z",
  "startedAt": "2026-10-06T02:33:00.419Z",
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
      "id": "0e1365fa-0841-4aa6-9c2b-b42e5f92797b",
      "title": "[APP-886] 동의로 만든 위임과 OAuth access 토큰 발급 (server)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/352"
    },
    {
      "id": "dd526b38-fbb6-488f-a180-835368c9b578",
      "title": "PRO-54 OAuth 동의 API·access 토큰 계약과 ADR-0025 갱신",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/173"
    },
    {
      "id": "ad2526f4-f8fb-47b2-9011-69acb9305a1a",
      "title": "PRO-54 OAuth 동의 위임과 access 토큰 발급 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/172"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-05T06:27:39.562Z",
      "endedAt": "2026-10-06T02:33:00.419Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T02:33:00.419Z",
      "endedAt": "2026-10-06T02:33:22.112Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T02:33:22.112Z",
      "endedAt": "2026-10-06T02:34:56.586Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T02:34:56.586Z",
      "endedAt": "2026-10-06T02:35:13.195Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T02:35:13.195Z",
      "endedAt": "2026-10-06T02:51:53.868Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T02:51:53.868Z",
      "endedAt": "2026-10-06T04:28:35.966Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T04:28:35.966Z",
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
        "id": "APP-889",
        "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)"
      },
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      },
      {
        "id": "APP-887",
        "title": "OAuth refresh 토큰 교체와 재사용 감지 (server)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-885",
        "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-940",
        "title": "관리자용 외부 에이전트 연결 목록과 관리자 회수 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

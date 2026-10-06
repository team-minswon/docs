# OAuth 로 붙은 에이전트가 refresh 토큰으로 다시 동의하지 않고 이어 쓰고, 이미 바뀐 refresh 토큰이 다시 오면 그 연결을 끊는다

- 이슈: [APP-887](https://linear.app/minswon/issue/APP-887) — 선행 [APP-886](https://linear.app/minswon/issue/APP-886)(동의로 만든 위임·access 토큰) · 후속 [APP-889](https://linear.app/minswon/issue/APP-889)(연결 목록 화면의 회수 사유)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「정한 것」 3
- 영향받는 서비스: heymoa-server. 새 회수 사유는 APP-889 가 연결 화면에 그린다
- 계약 변경: `/oauth2/token` 응답에 `refresh_token` 이 생기고 `grant_type=refresh_token` 을 받는다. `contracts/specs/openapi3-server.yml` 의 회수 사유 enum(`AgentDelegationRevokeReason`)에 `REFRESH_TOKEN_REUSED` 가 더해진다. 요약은 구현 PR 과 함께 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) §1.1 에 더한다
- 읽은 문서: docs `origin/main @ 337229d` · heymoa-server `pro-54/외부-에이전트-연결 @ 4ba6bc91` · Spring Security 7.1.1 소스(`OAuth2RefreshTokenAuthenticationProvider`, `OAuth2RefreshTokenGenerator`, `TokenSettings`) · 2026-10-05 레포 밖 SAS 실험 코드

## 무엇이 문제인가

**APP-886 은 1시간짜리 access 토큰만 준다.**

- 토큰 생성기(`AgentOAuthAccessTokenGenerator`)는 access 토큰만 만들고 refresh 자리에서는 null 을 돌려준다. 그래서 Claude Code·Codex CLI 사용자는 한 시간마다 브라우저에서 다시 허락해야 한다. 운영에서 OAuth 를 켜지 않은 이유 중 하나다.
- 허락할 때마다 위임이 새로 생기므로(APP-886), 그대로 켜면 한 시간마다 연결이 하나씩 쌓인다.

**SAS 7.1.1 이 하는 것과 안 하는 것(소스로 확인).**

| 자리 | 동작 |
|---|---|
| refresh 생성 | 기본 생성기(`OAuth2RefreshTokenGenerator`)는 공개 클라이언트(`token_endpoint_auth_method=none`)의 인가 코드 교환에 null 을 돌려준다 |
| 갱신 요청의 클라이언트 인증 | 공개 클라이언트 인증은 `code_verifier` 가 있을 때만 받는다. `client_id` 만 실린 `grant_type=refresh_token` 요청은 클라이언트 인증을 통과하지 못해 401 이다 |
| 교체 | 갱신 처리(`OAuth2RefreshTokenAuthenticationProvider`)는 등록 클라이언트 토큰 설정의 `reuseRefreshTokens` 가 거짓일 때만 새 refresh 를 만든다. 기본값이 **참**이라(`TokenSettings.builder()`), 885·886 기간에 자체 등록된 클라이언트는 교체하지 않는다 |
| 옛 refresh | 교체하면 같은 인가 기록의 refresh 값을 새 값으로 덮어쓴다. 옛 값이 다시 오면 찾을 기록이 없어 `invalid_grant` 일 뿐, 재사용이었는지 알 근거가 남지 않는다 |
| 이전 access 토큰 | 갱신은 같은 인가 기록에 새 access 토큰을 덮어써, 이전 access 토큰은 찾을 수 없게 된다(`/mcp` 401) |
| 잠금 | 인가 기록을 잠그지 않는다. 같은 refresh 가 동시에 두 번 오면 둘 다 현재 값으로 읽고 각자 새 토큰을 만든다 |

**APP-886 이 이미 마련한 것.**

- 인가 기록 저장소(`DigestOAuth2AuthorizationStore`)는 refresh 값도 `sha256:` digest 로 저장하고 찾는다.
- 코드 교환을 인가 기록 행 잠금 아래에서 돌리는 감싸기(`SerializedAuthorizationCodeProvider`)가 있다. SAS 가 무효화를 저장한 뒤 오류를 던지는 경우를 위해, 오류는 커밋한 뒤 다시 던진다.
- `/mcp` 는 `hmo_` 토큰을 인가 기록 → OAuth 자격 → 위임으로 판정한다. 갱신해도 인가 기록 id 가 그대로라 자격 연결이 유지된다.
- 정리는 「access 토큰이 끝난 지 1일이 지났고 refresh 가 없는」 기록을 지운다(`refresh_token_value is null`).
- 회수 사유(`AgentDelegationRevokeReason`)는 `USER`·`MEMBERSHIP_ENDED` 이고, 연결 목록 응답과 `ExposedEnumContractTest` 에 노출된 계약이다. 열은 `VARCHAR(20)` 이다.

**실측(2026-10-05, 레포 밖 실험 프로젝트).** refresh 생성기를 바꾸고, 공개 클라이언트의 `client_id` 만 실린 갱신 요청을 받는 클라이언트 인증 변환기·처리기를 더하고, 등록 때 `reuseRefreshTokens=false` 를 넣었다. 그러자 Codex CLI 0.160 흐름에서 같은 DB 를 쓰는 인스턴스 B 에서 갱신이 됐고, DB 에는 digest 만 남았다.

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant A as 에이전트
    participant S as heymoa-server
    A->>S: POST /oauth2/token grant_type=refresh_token, client_id, refresh_token
    S->>S: 공개 클라이언트 인증(client_id 만, none 으로 등록된 것만)
    S->>S: 트랜잭션 · refresh digest 로 인가 기록 잠금
    alt 현재 refresh
        S->>S: 위임 판정(회수·유휴 만료·멤버십)
        S->>S: SAS 갱신 — 새 access·refresh, 옛 refresh digest 를 「바뀐 refresh」에 남김
        S-->>A: access_token(hmo_, 1시간) · refresh_token(90일)
    else 바뀐 refresh(교체 뒤 10초 안)
        S-->>A: 400 invalid_grant (회수하지 않음)
    else 바뀐 refresh(10초 뒤)
        S->>S: 위임 회수(REFRESH_TOKEN_REUSED) · WARN
        S-->>A: 400 invalid_grant
    else 모르는 값
        S-->>A: 400 invalid_grant
    end
```

### refresh 토큰을 준다

- 토큰 생성기가 refresh 자리에서도 토큰을 만든다. 불투명 무작위 값(접두어 `hmr_`, 32바이트 base64url)이고 수명은 90일이다(설정 `agent-oauth.refresh-token-ttl`). 공개·기밀 클라이언트를 가리지 않는다.
- 수명을 위임의 유휴 만료(90일)와 같게 둔다. 「90일 안 쓰면 다시 허락한다」는 규칙 하나로 설명된다. 회수·멤버십 종료는 갱신 때마다 위임 판정이 먼저 막는다.
- 저장은 APP-886 의 digest 저장소가 그대로 한다.

### 늘 교체한다

- 등록 클라이언트를 읽는 자리(`RegisteredClientRepository`)를 감싸, 읽은 클라이언트의 토큰 설정을 `reuseRefreshTokens=false` 로 덮어 돌려준다. 저장된 등록 행은 바꾸지 않는다. 그래서 885·886 기간에 등록된 클라이언트도 마이그레이션 없이 교체된다.
- 토큰 형식·수명과 마찬가지로 교체 여부도 등록 설정이 아니라 서버가 정한다.

### 공개 클라이언트의 갱신 요청을 받는다

- 토큰 엔드포인트의 클라이언트 인증에 변환기·처리기를 하나씩 더한다. `grant_type=refresh_token` 이고 `client_secret`·`Authorization` 헤더 없이 `client_id` 만 온 요청이 대상이다.
- 받는 것은 `client_id` 가 등록돼 있고 그 인증 방식이 `none` 인 클라이언트뿐이다. 기밀 클라이언트(`client_secret_basic`·`client_secret_post`)는 `client_id` 만으로 인증되지 않고 SAS 의 원래 인증을 거쳐야 한다. 등록되지 않은 `client_id` 는 401 `invalid_client` 이다.

### 갱신은 잠금 아래 한 트랜잭션이다

SAS 갱신 처리를 감싸 다음 순서로 돈다. 코드 교환 감싸기와 같은 방식이다.

1. 트랜잭션을 열고, 받은 refresh 의 digest 로 인가 기록 행을 `FOR UPDATE` 로 잠근다.
2. 잠긴 기록이 **있으면**(현재 refresh):
   - 그 기록의 OAuth 자격이 가리키는 위임을 판정한다. 회수·유휴 만료·맡긴 사람의 멤버십 종료면 `invalid_grant` 다. `/mcp` 와 같은 판정이고, refresh 수명보다 앞선다.
   - SAS 갱신을 부른다. 성공하면 옛 refresh digest 를 「바뀐 refresh」 표에 인가 기록 id·옛 토큰의 원래 만료 시각·바뀐 시각과 함께 남긴다.
3. 잠긴 기록이 **없으면** 「바뀐 refresh」 표에서 digest 를 찾는다.
   - 없으면 모르는 토큰이다. `invalid_grant` 다.
   - 있고 바뀐 지 10초(설정 `agent-oauth.refresh-reuse-grace`) 안이면, 재시도나 동시 요청으로 보고 회수하지 않고 `invalid_grant` 다.
   - 있고 10초가 지났으면 재사용이다. 그 인가 기록의 위임을 사유 `REFRESH_TOKEN_REUSED` 로 회수하고(이미 회수됐으면 처음 사유를 둔다), WARN 을 남기고 `invalid_grant` 다.
4. 거절도 커밋한다. 회수는 오류를 돌려주기 전에 저장돼야 하므로, 오류는 트랜잭션 밖에서 다시 던진다.

- 같은 refresh 가 동시에 두 번 오면 하나는 1·2 로 교체하고, 다른 하나는 잠금을 기다린 뒤 3 의 유예로 거절된다.
- 회수하면 `/mcp` 와 이후 갱신이 모두 위임 판정에서 막히므로, 인가 기록의 토큰을 따로 무효로 하지 않는다.
- 갱신은 위임의 유휴 만료를 미루지 않는다. 사용은 지금처럼 받아들인 `/mcp` 요청만 센다.

### 「바뀐 refresh」 표

마이그레이션 하나로 새 표를 만든다.

| 열 | 뜻 |
|---|---|
| `token_digest` (기본 키) | 바뀐 refresh 의 저장 값(`sha256:…`). 다시 온 값으로 찾는다 |
| `authorization_id` | 그 refresh 가 속했던 인가 기록. 이것으로 OAuth 자격과 위임을 찾는다 |
| `retired_at` | 바뀐 시각. 재시도 유예를 잰다 |
| `expires_at` | 옛 토큰의 원래 만료 시각. 지나면 정리한다 |

인가 기록에 외래 키를 걸지 않는다. 인가 기록이 정리된 뒤 옛 토큰이 와도, 위임은 자격으로 찾을 수 있다.

### 회수 사유

- `AgentDelegationRevokeReason` 에 `REFRESH_TOKEN_REUSED` 를 더한다(20자, 열 길이 안). 연결 목록 응답이 이미 이 enum 을 싣는다. `ExposedEnumContractTest` 에 값을 고정하고, 연결 화면(APP-889)이 「사용자 회수」·「멤버십 종료」와 구분해 그린다.

### 정리

- 「토큰이 모두 끝난 기록」 기준을 바꾼다. 지금은 「access 만료 1일 지남 + refresh 없음」이다. 바뀐 기준은 「access 만료 1일 지남 + refresh 가 없거나 만료 1일 지남」이다.
- 「바뀐 refresh」 행은 `expires_at` 이 지나면 지운다. 885 정리 스케줄러의 같은 회차에서 지운다.

### 로그

- 갱신 성공 INFO(`clientId`, `authorizationId`) — 토큰 발급 로그와 같은 자리에 둔다.
- 재사용 회수 WARN(`delegationId`, `authorizationId`, `reason=refresh_token_reused`) — 새어 나간 토큰을 누가 쓴 것일 수 있다.
- 유예 안 거절은 INFO 다. 토큰 값은 남기지 않는다.

### 문서

구현 PR 과 같은 흐름에서 docs PR 로 올린다. 미러가 server 병합보다 먼저다.

- `contracts/specs/openapi3-server.yml` 미러: 회수 사유 enum 의 새 값. APP-886 과 같이 기준 대비 생성물 변경분만 얹는다.
- `contracts/server-agent.md` §1.1: 토큰 응답의 `refresh_token`, 갱신 요청, 교체와 재사용 감지, 10초 유예를 적는다.
- ADR-0025: 공개 클라이언트 refresh 를 채운 방법과 「SAS 가 바꾼 refresh 를 기억하지 않는다」는 대가를 더한다. 「공개 클라이언트의 refresh 는 APP-887 이 채운다」 줄을 고친다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| refresh 수명 30일 | 위임 유휴 만료(90일)보다 먼저 끊겨, 목록에 살아 있는 위임이 남은 채 다시 허락해야 한다. 규칙이 둘이 된다 |
| refresh 수명 무기한(위임 만료에만 맡김) | 새어 나간 refresh 토큰이 위임이 살아 있는 동안 계속 쓰인다 |
| 바로 앞 refresh 하나만 자격 표 열에 기억 | 표가 늘지 않지만 두 단계 이상 전의 토큰이 오면 감지하지 못한다. 보안 권고(RFC 9700)는 무효가 된 refresh 의 재사용을 감지하라고 한다 |
| 재사용 감지 없음(SAS 기본) | 옛 토큰은 거절되지만 새 토큰은 살아 있어, 먼저 갱신한 공격자가 계속 쓴다(이슈의 제품 결과) |
| 재시도 유예 없음 | 갱신 응답을 못 받은 에이전트의 재시도나 동시 요청 한 번에 연결이 끊기고 다시 허락해야 한다 |
| 재시도 유예 60초 | 공격자 바로 뒤의 정상 갱신을 놓칠 확률이 약 1.7%(1시간 갱신 주기 기준)로, 10초(약 0.3%)보다 크다. 재시도는 대개 몇 초 안에 온다 |
| 재사용이면 그 사람의 모든 OAuth 연결 회수 | 새어 나간 것은 그 연결의 토큰뿐이다. 다른 연결까지 끊으면 다시 허락할 것만 는다 |
| 재사용이면 인가 기록 토큰도 무효 표시 | 위임 회수가 `/mcp` 와 갱신을 모두 막아 같은 일을 두 번 하게 된다 |
| 마이그레이션으로 기존 등록 행의 `reuseRefreshTokens` 를 고침 | 앞으로 등록되는 클라이언트도 매번 맞춰야 한다. 읽는 자리에서 서버가 정하면 한 곳이다 |
| 갱신으로 위임 유휴 만료를 미룸 | 도구를 부르지 않고 갱신만 하는 연결도 살아 있게 된다. 사용의 정의(받아들인 `/mcp` 요청)를 바꾸지 않는다 |
| 토큰 철회(revocation) 엔드포인트 | MCP 클라이언트의 연결 흐름에 쓰이지 않는다. 끊기는 위임 회수로 한다(APP-885 와 같다) |

## 범위 밖

- 연결 화면의 회수 사유 표시와 OAuth 연결 목록 — [APP-889](https://linear.app/minswon/issue/APP-889)
- web 동의 화면과 web openapi 사본·`pnpm orval` — [APP-888](https://linear.app/minswon/issue/APP-888)
- 토큰 철회·조회 엔드포인트
- 운영에서 OAuth 켜기 — APP-888 이 나간 뒤

## 어떻게 실패하나

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 정상 에이전트가 재시도 유예 밖에서 같은 refresh 를 다시 보내 연결이 끊김 | WARN 로그(`reason=refresh_token_reused`). 연결 화면에 사유가 보인다(APP-889). 사용자는 다시 허락하면 된다 | 유예 설정을 늘린다 |
| 공격자가 먼저 갱신하고 원래 에이전트가 그 뒤로 갱신하지 않음 | 감지하지 못한다. 원래 에이전트가 다음에 갱신할 때 재사용으로 끊긴다. 교체 방식 자체의 한계다 | 사용자가 연결을 회수한다 |
| 공격자 바로 뒤 10초 안에 원래 에이전트가 갱신 | 유예 안이라 회수하지 않는다(약 0.3%). 원래 에이전트는 거절되고 다시 허락한다 — 그 연결은 공격자 손에 남는다 | 사용자가 목록에서 낯선 연결을 회수한다 |
| 공개 클라이언트 인증을 넓게 열어 기밀 클라이언트가 `client_id` 만으로 갱신됨 | 시험: 기밀 클라이언트의 `client_id` 만 갱신, 등록되지 않은 `client_id` 는 거절 | 코드 수정 |
| SAS 패치가 교체 판정(`reuseRefreshTokens`)이나 덮어쓰기 동작을 바꿈 | 시험: 갱신하면 refresh·access 가 모두 바뀌고 옛 refresh 로 회수된다 | 버전 고정 |
| 회수와 갱신이 겹쳐 회수가 지워짐 | 갱신은 위임 행을 바꾸지 않는다(판정만 읽는다). 재사용 회수는 위임 행을 잠그고 쓴다(기존 회수와 같다) | — |
| 「바뀐 refresh」 행이 쌓임 | 정리가 원래 만료 뒤 지운다. 갱신 횟수(연결당 하루 최대 24회)만큼이다 | 정리 주기를 줄인다 |

**되돌릴 수 없는 지점은 Flyway 번호다.** 새 표를 만들기만 하고 기존 행을 바꾸지 않는다. 되돌리려면 뒤 마이그레이션에서 표를 지운다. 운영은 OAuth 가 꺼져 있어 행이 없다.

## 열린 질문

- [ ] Codex CLI·Claude Code 가 갱신 응답을 못 받았을 때 같은 refresh 로 재시도하는지, 몇 초 안에 하는지 — 로컬에서 Codex 로 갱신을 일으켜 본다. 유예 10초가 짧으면 설정으로 늘린다

## 다 됐다고 판단하는 기준

- [ ] 시험: access 토큰 만료 뒤 refresh 로 새 토큰을 받아 도구를 호출한다. refresh 와 access 가 모두 바뀌고 이전 access 토큰은 `/mcp` 401 이다
- [ ] 시험: 885·886 기간처럼 기본 토큰 설정(`reuseRefreshTokens=true`)으로 등록된 클라이언트도 갱신하면 refresh 가 바뀐다
- [ ] 시험: 바뀐 refresh 를 유예 뒤 다시 쓰면 위임이 `REFRESH_TOKEN_REUSED` 로 회수되고, 그 위임의 access·refresh 가 모두 거절된다
- [ ] 시험: 바뀐 refresh 를 유예 안에 다시 쓰면 거절되지만 위임은 살아 있다
- [ ] 시험: 같은 refresh 를 동시에 두 번 보내면 하나만 새 토큰을 받고 위임은 살아 있다
- [ ] 시험: 회수·유휴 만료·멤버십 종료된 위임의 refresh 요청은 거절된다
- [ ] 시험: 등록되지 않은 `client_id`, 기밀 클라이언트의 `client_id` 만 실은 갱신 요청은 거절된다
- [ ] 시험: 정리가 refresh 까지 끝난 기록과 원래 만료가 지난 「바뀐 refresh」 행을 지우고, refresh 가 살아 있는 기록은 남긴다
- [ ] DB 의 인가 기록·「바뀐 refresh」 표에 refresh 원문이 없다(쿼리로 확인)
- [ ] 로컬 compose 에 같은 DB 를 쓰는 server 두 대를 띄워 갱신을 번갈아 보내도 이어진다
- [ ] 로컬에서 access 수명을 짧게(1분) 둔 Codex CLI 가 만료를 지나도 다시 로그인하지 않고 도구를 부른다
- [ ] openapi 미러·`contracts/server-agent.md`·ADR-0025 갱신이 docs PR 로 올라가고 server 병합보다 먼저 병합된다

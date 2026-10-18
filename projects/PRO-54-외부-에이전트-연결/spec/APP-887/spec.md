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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

OAuth 로 붙은 에이전트가 access 토큰이 만료된 뒤에도 사용자를 다시 로그인시키지 않고 이어 쓴다. 이미 교체된 refresh 토큰이 다시 쓰이면 — 빼낸 쪽과 원래 에이전트 중 한쪽이 옛 토큰을 쓰게 되므로 — 그 연결이 끊기고, 연결 화면에서 왜 끊겼는지 구분된다.

## 왜 필요한가

<issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>은 짧은 access 토큰만 준다. 그대로면 Claude Code·Codex CLI 사용자는 토큰이 만료될 때마다 브라우저에서 다시 허락해야 한다. 이 에이전트들은 client secret 없는 공개 클라이언트로 붙는데, Spring Authorization Server(SAS) 기본값은 공개 클라이언트에 refresh 토큰을 주지 않고 갱신 요청도 받지 않는다. MCP 사양은 공개 클라이언트의 refresh 토큰을 쓸 때마다 바꾸라고 요구한다.

## 하는 것

- [ ] 공개 클라이언트(`token_endpoint_auth_method=none`)에도 refresh 토큰을 준다
- [ ] 공개 클라이언트의 갱신 요청(`client_id` 만 실린 `grant_type=refresh_token`)을 받는다. 등록된 공개 클라이언트일 때만 받는다
- [ ] refresh 토큰은 쓸 때마다 새로 바꾸고, 이전 access 토큰은 무효가 된다
- [ ] 이미 바뀐 refresh 토큰이 다시 오면 탈취로 보고 그 위임을 회수한다. 회수 사유를 따로 남겨 연결 화면이 사용자 회수·멤버십 종료와 구분한다
- [ ] refresh 토큰은 <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue> 과 같이 digest 로만 저장한다
- [ ] 위임 판정이 refresh 토큰 수명보다 앞선다 — 회수·만료·멤버십 종료된 위임의 refresh 요청은 거절한다

## 안 하는 것

* 토큰 철회(revocation) 엔드포인트 — 끊기는 위임 회수로 한다
* 연결 화면의 회수 사유 표시 — web 몫이다(<issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web">APP-889</issue>)

## 완료 기준

- [ ] 시험: access 토큰 만료 뒤 refresh 토큰으로 새 토큰을 받아 도구를 호출한다. refresh 토큰과 access 토큰이 모두 바뀐다
- [ ] 시험: 바뀌기 전 refresh 토큰을 다시 쓰면 위임이 회수되고, 그 위임의 access·refresh 토큰이 모두 거절된다. 회수 사유가 재사용 감지로 남는다
- [ ] 시험: 회수·만료·멤버십 종료된 위임의 refresh 요청은 거절된다
- [ ] 시험: 등록되지 않은 `client_id`, 기밀 클라이언트를 사칭한 `client_id` 만의 갱신 요청은 거절된다
- [ ] 시험: 같은 DB 를 쓰는 인스턴스 둘에 갱신을 번갈아 보내도 이어진다
- [ ] 로컬에서 Codex CLI 가 만료를 지나도 다시 로그인하지 않고 도구를 호출한다

## 의존 관계

* 선행: <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>
* 후속: <issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web">APP-889</issue>

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「연결 방식」, 「정한 것」 3
* 경계 문서: docs `contracts/server-agent.md`

## 위험과 열린 질문

* **감지의 한계** — 빼낸 refresh 토큰을 공격자가 먼저 쓰고 원래 에이전트가 그 뒤로 갱신하지 않으면, 공격자의 갱신은 정상 갱신과 구분되지 않아 감지하지 못한다. 원래 에이전트가 다음에 갱신할 때 옛 토큰이 되어 그때 끊긴다. 이 한계는 refresh 토큰 교체 방식 자체의 것이다
* 2026-10-05 실측에서 SAS 의 refresh 토큰 생성기와 클라이언트 인증 자리를 바꿔 공개 클라이언트 갱신이 동작하는 것을 확인했다. 재사용 감지는 SAS 에 없어(옛 refresh 는 거절만 되고 새 토큰은 살아 있다) 직접 만든다
* 정상 클라이언트가 네트워크 재시도로 같은 refresh 토큰을 두 번 보내면 재사용으로 판정돼 연결이 끊긴다. 짧은 유예를 둘지는 spec 에서 정한다

Source: PRO-54-I14 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I14-oauth-refresh-rotation.md` @ `93c268d`
```

### Linear 댓글 원문

#### 댓글 861f7843-3bf0-4bc0-8305-3eb00f897624

```json
{
  "id": "861f7843-3bf0-4bc0-8305-3eb00f897624",
  "attachments": [],
  "createdAt": "2026-10-06T06:33:14.383Z",
  "updatedAt": "2026-10-06T06:33:14.336Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/353 (프로젝트 브랜치 `pro-54/외부-에이전트-연결` 에 `cced0b5c` 로 병합) · 계약·ADR: https://github.com/team-minswon/docs/pull/175 (`2ec7c3c`)

**된 것**
- **refresh 발급**: 공개 클라이언트도 불투명 `hmr_` refresh(90일)를 받습니다. 단, 등록 `grant_types` 에 `refresh_token` 이 있어야 합니다. 저장은 digest 로만 합니다.
- **공개 클라이언트 갱신**: `client_id` 만 실린 `grant_type=refresh_token` 을 `none` 으로 등록된 클라이언트에만 받습니다. 등록되지 않은 `client_id` 와 기밀 클라이언트의 `client_id` 만 실은 요청은 401 입니다.
- **늘 교체**: refresh 를 쓸 때마다 access·refresh 가 모두 바뀌고, 이전 access 는 `/mcp` 401 입니다. 등록 설정과 상관없습니다.
- **위임 판정이 먼저**: 회수·유휴 만료·멤버십 종료된 위임의 refresh 는 `invalid_grant` 입니다.
- **재사용 감지**: 바뀐 refresh 가 다시 오면 그 위임을 `REFRESH_TOKEN_REUSED` 로 회수하고, 그 위임의 access·refresh 가 모두 막힙니다. 다음 경우에는 거절만 합니다.
  - 교체가 끝난 지 10초 안이면 재시도·동시 요청으로 봅니다.
  - 그 refresh 를 받은 클라이언트가 아닌 다른 클라이언트가 보냈습니다.
- **잠금**: 갱신은 인가 기록 행 잠금 아래에서 돕니다. 같은 refresh 를 동시에 두 번 보내면 하나만 새 토큰을 받습니다.
- **검증**
  - 전체 2,760 개 시험 중 기존 나노초 문제 2 개 외 모두 통과했습니다. 위임·OAuth 시험 160 개는 마지막 수정 뒤 다시 돌려 통과했습니다.
  - 로컬 compose 에서 같은 DB 를 쓰는 server 두 대에 갱신을 번갈아 보내도 이어졌습니다(access 1분). 동시 갱신, 12초 뒤 재사용 회수, DB 에 refresh 원문이 없음도 확인했습니다.
  - **Codex CLI 0.160** 은 access 가 만료된 뒤 세션을 열자 스스로 갱신해 다시 로그인 없이 이어졌습니다(③ 댓글 참고).
  - 로컬 codex 리뷰(노력 high) 3회 중 3회차는 지적 없음이었습니다. 기록은 PR 댓글에 있습니다.

**안 된 것**
- Claude Code 의 갱신은 직접 보지 않았습니다. web 동의 화면이 생기면 APP-888 에서 붙여 봅니다.
- claude.ai·ChatGPT 의 갱신 재시도 간격은 모릅니다. 유예 10초가 짧으면 정상 재시도가 회수될 수 있어 설정값(`agent-oauth.refresh-reuse-grace`)으로 두었습니다. OAuth 를 켜는 날 회수 로그(`refresh 재사용 회수`)를 봅니다.
- 연결 화면의 회수 사유 표시는 APP-889, web 사본과 `pnpm orval` 은 APP-888 입니다. docs 미러는 이미 갱신됐습니다.
- 운영은 OAuth 가 꺼진 채입니다(APP-888 뒤).

**설계와 달라진 것**
- ③ 댓글에 적은 것 외에는 없습니다. ③ 에 적은 것은 클라이언트 대조, 갱신 `resource` 검사, refresh 인덱스, 유예 기준 시각, 쿠키만 실은 갱신 거절, 생성기 이름입니다.
```

#### 댓글 9c0d630e-719c-40f0-a65d-7929a97d6682

```json
{
  "id": "9c0d630e-719c-40f0-a65d-7929a97d6682",
  "attachments": [],
  "createdAt": "2026-10-06T06:06:49.232Z",
  "updatedAt": "2026-10-06T06:06:49.210Z",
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
③ 설계와 다르게 간 것 — 브랜치 `feat/app-887/oauth-refresh-rotation`

- **재사용 회수 전에 클라이언트를 대조합니다**(spec 에 없던 것, codex 리뷰 P2). 바뀐 refresh 가 와도 그 refresh 를 받은 등록 클라이언트가 보낸 것일 때만 위임을 회수하고, 다른 클라이언트가 보내면 거절만 합니다. 공개 클라이언트를 하나 등록하기만 하면 남의 바뀐 refresh 로 그 연결을 끊을 수 있었기 때문입니다.
- **갱신 요청도 `resource` 를 봅니다**(codex 리뷰 P2). 코드 교환과 같이 없으면 받고, MCP 주소가 아니면 `invalid_target` 이며 refresh 는 바뀌지 않습니다.
- **`oauth2_authorization.refresh_token_value` 인덱스를 더했습니다**(codex 리뷰 P2). 기록이 refresh 만료(90일)까지 남아, 갱신마다 하는 잠금 조회가 표 전체를 훑게 되기 때문입니다. 새 마이그레이션 안에 넣었습니다(어느 공유 DB 에도 적용되기 전).
- **유예 10초는 교체가 끝난 시각부터 잽니다**(codex 리뷰 P2). 처음에는 요청이 들어온 시각을 남겨, 잠금 대기나 처리 지연이 유예를 갉아 정상 재시도까지 회수될 수 있었습니다. 판정 시각도 잠금을 얻은 뒤에 잡습니다.
- **클라이언트 인증 없이 로그인 쿠키만 실은 갱신은 400 `invalid_client`** 로 거절합니다(codex 리뷰 P2). 전에는 500 이었습니다(로컬에서 재현 확인).
- 토큰 생성기 이름을 `AgentOAuthAccessTokenGenerator` → `AgentOAuthTokenGenerator` 로 바꿨습니다. refresh 도 만듭니다.

**열린 질문의 답 (Codex)**
- Codex CLI 0.160 은 세션을 열 때 access 가 끝나 있으면 저장한 refresh 로 한 번 갱신하고 새 refresh 를 저장합니다. 로컬에서 access 1분으로 띄워 확인했고, 재시도 연타는 보지 못해 유예는 10초 그대로 둡니다.
- 사용자 Codex 로그인은 쓰지 않았습니다. 임시 `CODEX_HOME` 에 모델 제공자를 닿지 않는 로컬 주소로 두고 `codex exec` 를 열어, MCP 연결과 갱신만 일어나게 했습니다.
- Claude Code 의 갱신은 보지 않았습니다.
```

#### 댓글 ef7355ab-3da4-4be4-a1e6-7953968461e3

```json
{
  "id": "ef7355ab-3da4-4be4-a1e6-7953968461e3",
  "attachments": [],
  "createdAt": "2026-10-06T05:38:43.304Z",
  "updatedAt": "2026-10-06T05:38:43.264Z",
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
① 착수 — 브랜치 `feat/app-887/oauth-refresh-rotation` ← 프로젝트 브랜치 `pro-54/외부-에이전트-연결`(`4ba6bc91`, APP-885·886 포함).

plan: heymoa-server `docs/issues/APP-887-oauth-refresh-rotation/plan.md` (spec docs `ed44eb2`). 순서는 다음과 같습니다.
1. 저장 토대와 회수 사유 — 「바뀐 refresh」 표, `REFRESH_TOKEN_REUSED`, 정리 규칙
2. refresh 발급과 늘 교체 — 토큰 생성기 `hmr_`, 등록 설정을 읽는 자리에서 `reuseRefreshTokens=false`
3. 공개 클라이언트의 갱신 — `client_id` 만 실린 요청을 `none` 등록에만
4. 갱신 잠금·위임 판정·재사용 감지 — 886 코드 교환과 같은 행 잠금, 유예 10초
5. 로컬 확인(server 두 대, access 1분)과 계약 문서 docs PR

Codex 가 스스로 갱신하는 것은 모델 세션(`codex exec`)에서만 일어나 사용자 Codex 로그인이 필요합니다. 기본은 Codex 가 받아 저장한 refresh 로 갱신을 확인하고, 실제 세션은 확인을 받고 합니다.
```

#### 댓글 de07a62c-83de-4df2-b975-a70c3e1c8b81

```json
{
  "id": "de07a62c-83de-4df2-b975-a70c3e1c8b81",
  "attachments": [],
  "createdAt": "2026-10-06T05:27:56.353Z",
  "updatedAt": "2026-10-06T05:27:56.308Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/174 (docs `projects/PRO-54-외부-에이전트-연결/spec/APP-887/spec.md`)

**정한 것**
- **refresh 토큰**: 불투명 `hmr_`, 수명 90일(위임 유휴 만료와 같게). 공개 클라이언트도 받습니다. 저장은 886 의 digest 저장소가 합니다.
- **늘 교체**: SAS `reuseRefreshTokens` 기본값이 참(교체 안 함)이라, 등록 클라이언트를 읽는 자리를 감싸 서버가 늘 교체하게 정합니다. 기존 등록도 마이그레이션 없이 적용됩니다.
- **공개 클라이언트 갱신 요청**: `client_id` 만 실린 `grant_type=refresh_token` 은 `none` 으로 등록된 클라이언트만 받습니다. 기밀 클라이언트는 원래 인증을 거치고, 등록되지 않은 `client_id` 는 거절합니다.
- **갱신은 행 잠금 아래 한 트랜잭션**(886 코드 교환과 같은 방식): refresh digest 로 인가 기록 잠금 → 위임 판정(회수·유휴 만료·멤버십) → SAS 갱신 → 옛 refresh digest 를 새 표 「바뀐 refresh」에 남깁니다.
- **재사용 감지**: 바뀐 refresh 가 다시 오면 그 위임만 사유 `REFRESH_TOKEN_REUSED` 로 회수합니다. 교체 직후 10초 안이면 재시도·동시 요청으로 보고 거절만 합니다(설정값).
- **정리**: 「토큰이 모두 끝난 기록」에 refresh 만료를 넣고, 「바뀐 refresh」 행은 원래 만료 뒤 지웁니다.
- **계약**: 토큰 응답 `refresh_token`, 회수 사유 enum 새 값. openapi 미러는 886 처럼 기준 대비 변경분만 얹습니다.

**일부러 안 하는 것**
- 토큰 철회 엔드포인트, 연결 화면의 사유 표시(APP-889)
- 갱신으로 위임 유휴 만료를 미루기 — 사용은 지금처럼 `/mcp` 요청만 셉니다

**열린 질문**
- Codex·Claude Code 의 갱신 재시도 간격 — 로컬에서 확인하고 유예를 조정합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-887",
  "uuid": "4382ac34-b15e-44ec-9630-01386e182c7b",
  "title": "OAuth refresh 토큰 교체와 재사용 감지 (server)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server",
  "gitBranchName": "feature/app-887-oauth-refresh-토큰-교체와-재사용-감지-server",
  "createdAt": "2026-10-05T06:27:43.692Z",
  "updatedAt": "2026-10-06T06:32:41.358Z",
  "archivedAt": null,
  "completedAt": "2026-10-06T06:32:41.340Z",
  "startedAt": "2026-10-06T05:27:46.580Z",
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
      "id": "b494f36e-5842-47cf-9a0b-e80957b07591",
      "title": "[APP-887] OAuth refresh 토큰 교체와 재사용 감지 (server)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/353"
    },
    {
      "id": "250bde20-b997-4058-b544-d7487ee6219c",
      "title": "PRO-54 OAuth refresh 토큰 교체와 재사용 감지 계약과 ADR-0025 갱신",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/175"
    },
    {
      "id": "6fe59fea-68ab-4c16-995e-679083ce81e3",
      "title": "PRO-54 OAuth refresh 토큰 교체와 재사용 감지 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/174"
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
      "startedAt": "2026-10-05T06:27:43.692Z",
      "endedAt": "2026-10-06T05:27:46.580Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T05:27:46.580Z",
      "endedAt": "2026-10-06T05:28:01.790Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T05:28:01.790Z",
      "endedAt": "2026-10-06T05:29:39.060Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T05:29:39.060Z",
      "endedAt": "2026-10-06T05:29:59.579Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T05:29:59.579Z",
      "endedAt": "2026-10-06T05:38:41.422Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T05:38:41.422Z",
      "endedAt": "2026-10-06T06:32:41.353Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T06:32:41.353Z",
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
      }
    ],
    "blockedBy": [
      {
        "id": "APP-886",
        "title": "동의로 만든 위임과 OAuth access 토큰 발급 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      },
      {
        "id": "APP-885",
        "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

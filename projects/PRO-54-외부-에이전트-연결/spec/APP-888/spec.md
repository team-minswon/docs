# 에이전트가 연 브라우저에서 로그인하고 워크스페이스를 골라 허락하거나 거절하면, 에이전트가 연결을 마친다

- 이슈: [APP-888](https://linear.app/minswon/issue/APP-888) — 선행 [APP-886](https://linear.app/minswon/issue/APP-886)(동의 API) · [APP-804](https://linear.app/minswon/issue/APP-804)(1단계 연결 화면) · 후속 [APP-889](https://linear.app/minswon/issue/APP-889)(연결 목록과 안내 전환)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「시나리오 · 2단계」, 「정한 것」 1·4·5
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. web 사본(`heymoa-web/openapi3.yml`)을 docs `245dcbc` 의 미러로 다시 만들고 `pnpm orval` 로 동의 API 훅을 만든다. docs [`contracts/README.md`](../../../../contracts/README.md) 의 web 사본 행을 고친다
- 읽은 문서: docs `origin/main @ 2ec7c3c` · docs `origin/main @ 001d160`(PRO-48 미러 반영, 「web 사본과 생성 훅」) · heymoa-web `origin/dev @ 08db931` · heymoa-server `pro-54/외부-에이전트-연결 @ cced0b5c` · heymoa-server `origin/dev @ 65c251b3`

## 무엇이 문제인가

**server 는 준비돼 있고 web 자리가 비어 있다.** OAuth 를 켠 server(`pro-54/외부-에이전트-연결 @ cced0b5c`)가 하는 것과 web 의 현재 상태다.

| 요청 | server 가 하는 것 | web 지금 |
|---|---|---|
| 로그인 쿠키 없이 `GET /oauth2/authorize?…` | `302 {web}/oauth/authorize?<받은 쿼리 그대로>` | 경로 없음(404) |
| 로그인 쿠키로 `GET /oauth2/authorize?…` | `302 {web}/oauth/consent?client_id=…&scope=…&state=…` | 경로 없음(404) |
| `GET /v1/agent-oauth/consent?state=` | `clientName`(에이전트가 등록한 이름)·`redirectHost`·`scopes` | 생성 훅 없음 |
| `POST /v1/agent-oauth/consent/approve` `{state, workspaceId}` | 그 워크스페이스로 위임을 새로 만들고 `redirectUri`(`code`·`state` 붙음)를 돌려준다 | 생성 훅 없음 |
| `POST /v1/agent-oauth/consent/deny` `{state}` | 아무것도 만들지 않고 `redirectUri`(`error=access_denied`·`state` 붙음)를 돌려준다 | 생성 훅 없음 |
| 없는·끝난·남의 요청 | 조회·허락·거절 모두 404 `AGENT_OAUTH_REQUEST_NOT_FOUND` | — |

계약 요약은 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) §1.1 이다. 동의 API 는 OAuth 를 켠 환경에만 있다.

**web 에서 확인한 것**(`origin/dev @ 08db931`).

- **`returnTo` 허용 목록:** 로그인 뒤 돌아갈 곳(`returnTo`)을 `lib/auth/paths.ts` 의 `normalizeReturnTo` 가 허용 목록(`/`·`/terms`·`/privacy`·`/settings`·`/invite`·`/w/…`)으로 거른다. 목록 밖이면 `/` 다. 그래서 `/oauth/authorize?…` 를 넘겨도 로그인 뒤 홈으로 떨어진다. server 는 `/` 로 시작하는 `returnTo` 를 받는다. 쿼리를 품은 `returnTo` 가 로그인 콜백까지 깨지지 않게 넘어가는 것은 APP-885 에서 고쳤다.
- **로그인 콜백:** `components/auth/auth-callback-client.tsx` 는 걸러진 `returnTo` 로 `router.replace` 한다(클라이언트 이동).
- **SSR 로그인 판단:** SSR 은 `lib/auth/server.ts` 의 `getCurrentUserForSsr()` 가 server `/v1/auth/session` 을 불러 판단한다.
- **access 만료 갱신:** 그 앞에서 `proxy.ts` 가 돈다. access 쿠키(30분)가 없거나 만료됐고 refresh 쿠키가 있으면 `/v1/auth/refresh` 를 불러, 새 쿠키를 이번 요청의 SSR 과 브라우저 응답 양쪽에 싣는다. prefetch·prerender 같은 투기적 요청에서는 돌지 않는다(APP-347).
- **1단계 새 연결 대화상자:** `components/settings/agent-connections-settings.tsx`(APP-804)에 워크스페이스 고르기(`useGetWorkspaces`)와 알림 네 줄이 컴포넌트 안에 박혀 있다. 알림 내용은 다음 넷이다.
  - 프로젝트 전체와 이후 생길 프로젝트가 열린다.
  - 회의 전사(참석자의 발화와 이름)도 읽힌다.
  - 읽기와 화면 열기만 한다.
  - 90일 쓰지 않으면 만료된다.
- **응답 헤더:** `next.config.ts` 에 응답 헤더 설정이 없다. 지금 어느 화면에도 프레임 금지 헤더가 없다. 배포는 Vercel 이고 `vercel.json` 에도 헤더가 없다.
- **web 사본:** web 사본 `openapi3.yml` 에 동의 API, 연결 응답의 `credentialKind`, 회수 사유 `REFRESH_TOKEN_REUSED` 가 없다. docs 미러에는 APP-886·887 이 이미 넣었다.
- **docs main 미러에 구현 전 계약이 섞였다:** PRO-48 커밋(`4d3a4ce`, docs#151)이 server 미러에 server dev 에 아직 없는 PRO-48 계약을 넣었다. 회의 요약(`MeetingReviewSummaryResponse`)에서 `outline`·`signals`·`uncertain`·`judgment` 등이 빠지고, `/v1/notes/{noteId}/relations`·`regions`·`suggestedAssignment` 가 생겼다. server `origin/dev` 의 `MeetingReviewSummary.kt` 에는 `outline`·`signals` 가 아직 있고, web 의 회의 요약 화면이 그 필드를 쓴다.
- **동기화 실측(web 사본 68경로 기준):**

  | 동기화 기준 | 결과 |
  |---|---|
  | docs main `001d160` | 72경로. 동의 API 외에 PRO-48 변경(경로 1개 추가, 스키마 3개 변경·필드 삭제)이 섞인다 |
  | docs `245dcbc`(이 spec 병합 시점, PRO-48 직전) | 71경로. 바뀌는 것은 동의 API 3경로, 스키마 4개 추가, 연결 응답 두 스키마의 `credentialKind`·`REFRESH_TOKEN_REUSED` 뿐이다 |

**시험 환경의 제약.**

- **목 e2e:** 기본 e2e(`playwright.config.ts`)는 목 모드(`NEXT_PUBLIC_API_MOCKING=enabled`)다. 목 모드에서는 다음이 막혀, 「로그인 안 됨 → 로그인 → 동의」와 「access 만 만료」는 목으로 재현되지 않는다.
  - `proxy.ts` 가 돌지 않는다.
  - `getCurrentUserForSsr()` 는 늘 목 사용자를 돌려준다.
  - MSW 는 브라우저의 fetch 만 가로채고, 최상위 이동과 Node 쪽 요청(SSR·proxy)은 못 가로챈다.
- **인증 e2e:** 인증 e2e(`playwright.auth.config.ts`, APP-902)는 목을 끄고 `page.route` 로 브라우저 요청만 흉내 낸다. API 주소를 비워 두어 SSR 은 늘 로그인 안 됨이고, 그 설정의 시험이 이것을 전제한다.
- **로컬 server:** pro-54 server 브랜치에는 web SSR 이 쓰는 `/v1/auth/session` 이 없다. server `origin/dev` 에만 있고, dev 는 pro-54 의 기준보다 7커밋 앞이다.

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant A as 에이전트
    participant B as 브라우저
    participant W as heymoa-web
    participant S as heymoa-server
    A->>B: 인가 주소를 연다
    B->>S: GET /oauth2/authorize?…
    S-->>B: 302 web /oauth/authorize?(같은 쿼리)
    B->>W: GET /oauth/authorize?… (proxy 가 access 만료면 먼저 갱신)
    opt 로그인 안 됨
        W-->>B: 로그인 카드(returnTo = 이 주소)
        B->>S: Google 로그인 왕복
        S-->>B: 302 web /auth/callback?returnTo=…
        B->>W: GET /oauth/authorize?…
    end
    W-->>B: 302 server /oauth2/authorize?(같은 쿼리)
    B->>S: GET /oauth2/authorize?… (로그인 쿠키)
    S-->>B: 302 web /oauth/consent?…&state=…
    B->>W: 동의 화면
    W->>S: GET /v1/agent-oauth/consent?state=
    B->>W: 워크스페이스를 고르고 허락 또는 거절
    W->>S: POST /v1/agent-oauth/consent/approve 또는 deny
    S-->>W: redirectUri
    W-->>B: redirectUri 로 이동
    B->>A: 콜백(code·state 또는 error=access_denied)
```

### web 사본과 생성 훅 — 첫 작업

- `scripts/sync-openapi.mjs` 로 **docs `245dcbc` 의 server 미러**에서 web `openapi3.yml` 을 통째로 다시 만든다(`/internal/**` 제거). 그다음 `pnpm orval` 을 돌린다.
- 기준을 docs main 이 아닌 `245dcbc` 로 고정하는 이유는 위 실측이다. main 미러의 PRO-48 몫은 server dev 에 없는 계약이라, 넣으면 web 의 회의 요약 타입이 실제 server 와 어긋난다. PRO-48 몫은 PRO-48 이 server 에 들어갈 때 그쪽에서 동기화한다.
- 그러면 동의 API 셋의 훅과, 연결 응답의 `credentialKind`·`REFRESH_TOKEN_REUSED` 타입이 생긴다.
- MSW 는 새 경로의 핸들러만 더하고, 연결 목록 목 응답에 `credentialKind` 를 채운다.
- docs `contracts/README.md` 의 web 사본 행(지금 「동기화됨 2026-09-16, APP-639」)을 고친다. 기준 커밋 `245dcbc` 와 PRO-48 몫이 빠졌다는 것을 적는다. 구현과 같은 흐름의 docs PR 로 한다.

### 입구 `/oauth/authorize`

- **SSR 화면이다.** proxy 를 지난 뒤 `getCurrentUserForSsr()` 로 로그인을 확인한다.
- **로그인돼 있으면 server 인가 엔드포인트로 보낸다.**
  - 보내는 곳은 `NEXT_PUBLIC_API_BASE_URL` + `/oauth2/authorize` 로 코드에 고정하고, 받은 쿼리 파라미터를 이름·값·순서 그대로 다시 붙인다.
  - 쿼리 안의 값(`redirect_uri` 등)이 무엇이든 web 은 그 값으로 이동하지 않는다. 검사는 server(Spring Authorization Server)가 한다. 그래서 이 경로로 다른 주소에 보낼 길이 구조적으로 없다.
- **로그인 안 돼 있으면 같은 화면에 로그인 카드를 그린다.**
  - 카드에는 「에이전트를 HeyMoa 에 연결하려면 로그인하세요」와 Google 버튼이 있다. 모양은 초대 화면(`/invite`)의 카드와 같다.
  - 버튼은 지금 주소를 `returnTo` 로 넘긴다.
  - `normalizeReturnTo` 허용 목록에 `/oauth/authorize` 와 `/oauth/consent` 를 더한다. 둘 다 쿼리째 통과시킨다.
- **쿼리가 비었으면** 보내지 않고 「에이전트에서 다시 연결해 주세요」를 안내한다.
- **access 쿠키만 만료된 경우:** refresh 쿠키가 살아 있으면 proxy 가 먼저 갱신해 SSR 이 로그인으로 본다. 이 경로를 위해 새로 만드는 것은 없다. 갱신한 쿠키가 바깥 302 응답에도 실리는지는 e2e 로 확인한다.

### 동의 화면 `/oauth/consent`

- **화면 모양:** 앱 사이드바 없는 독립 화면이다. 모양은 초대 화면과 같은 카드다.
- **로그인 확인:** 입구와 같이 SSR 로 먼저 확인한다. 로그아웃된 채 들어오면 같은 로그인 카드를 그리고, `returnTo` 는 이 동의 화면 주소다.
- **조회:** `state` 로 동의 조회를 생성 훅으로 부른다. 404 를 정상 화면으로 그리므로 suspense 대신 일반 조회를 쓴다(web 규칙 `error-loading`).
- **보이는 것:**
  - **에이전트 이름(`clientName`)과 「HeyMoa 가 확인한 앱이 아닙니다」:** 이름은 에이전트가 스스로 등록한 값이라 사칭될 수 있다. 확인한 앱 목록이 없으므로 표시는 늘 붙는다.
  - **「허락하면 `{redirectHost}` 로 돌아갑니다」:** 등록 이름보다 믿을 수 있는 단서다.
  - **권한:** `scopes` 의 `mcp:read` 를 「읽기」로 보여 준다. 모르는 값은 이름 그대로 둔다.
  - **워크스페이스 고르기(`useGetWorkspaces`):**
    - 하나면 미리 고른다.
    - 둘 이상이면 미리 고르지 않고, 고르기 전에는 「허락」을 누를 수 없다.
    - 없으면 고르기 대신 「연결할 워크스페이스가 없습니다」를 보여 주고 거절만 둔다.
  - **알림 네 줄:** APP-804 대화상자에서 공용 컴포넌트로 빼 두 화면이 같은 문구를 쓴다.
  - 거절·허락 버튼
- **허락·거절:**
  - 허락은 `approve`, 거절은 `deny` 를 생성 훅으로 부른다.
  - 응답의 `redirectUri` 로 최상위 이동한다(`window.location.assign`).
  - 이동 전에 `redirectUri` 의 scheme 이 `http`·`https` 인지 본다. server 가 등록 때 검사하지만, web 이 다른 scheme(`javascript:` 등)으로 이동하지 않게 한 번 더 막는다. 아니면 오류를 안내한다.
  - 누르는 동안 두 버튼을 모두 막아 같은 요청이 두 번 가지 않게 한다. 동의 요청은 한 번만 처리되고 두 번째는 404 다.
- **404 `AGENT_OAUTH_REQUEST_NOT_FOUND`:**
  - 조회·허락·거절 어디서 나든 「연결 요청이 만료됐거나 이미 처리됐습니다. 에이전트에서 다시 연결해 주세요」를 그린다.
  - 이 실패는 화면이 그리므로 전역 실패 토스트를 끈다(`suppressErrorToast`).
- **`state` 가 없으면** 404 와 같은 안내다.

### 프레임 금지

- `next.config.ts` 의 `headers()` 로 `/oauth/:path*` 응답에 `X-Frame-Options: DENY` 와 `Content-Security-Policy: frame-ancestors 'none'` 을 붙인다. 앞의 것은 `frame-ancestors` 를 모르는 브라우저용이다.
- Vercel 은 `next.config.ts` 의 헤더를 그대로 쓴다.

### 시험

- **vitest:**
  - **입구:**
    - 로그인이면 server `/oauth2/authorize` 로 같은 쿼리와 함께 보낸다.
    - 쿼리에 다른 주소가 있어도(`redirect_uri=https://…`, `returnTo=…`) 보내는 곳은 server 인가 엔드포인트다.
    - 로그인 안 됨이면 로그인 카드와 그 `returnTo` 를 그린다.
    - 쿼리가 비면 안내를 그린다.
  - **`normalizeReturnTo`:** `/oauth/authorize?…`·`/oauth/consent?…` 를 쿼리째 통과시키고, `/oauth/` 아래 다른 경로는 막는다.
  - **동의 화면:**
    - 이름·확인 안 된 앱 표시·호스트·알림을 그린다.
    - 워크스페이스 하나·둘·없음을 각각 그린다.
    - 404 안내를 그린다.
    - `redirectUri` scheme 을 검사한다.
- **OAuth e2e(새 설정, 목 끔):**
  - **설정:** 작은 가짜 API 서버(Node `http`, 시험 지원 코드)를 web dev 서버와 함께 띄우고, web 의 `NEXT_PUBLIC_API_BASE_URL` 을 그리로 둔다. APP-902 인증 e2e 설정은 API 주소가 빈 것을 전제하므로 건드리지 않고 설정을 따로 둔다.
  - **가짜 API 가 흉내 내는 것:**
    - `/v1/auth/session`·`/v1/auth/refresh`(쿠키 회전 포함)
    - Google 로그인 왕복: 바로 쿠키를 심고 web 콜백으로 보낸다.
    - `/oauth2/authorize`: 쿠키가 있으면 web 동의로, 없으면 web 입구로 보낸다.
    - 동의 API 셋과 워크스페이스 목록
    - 에이전트 콜백 주소: 받은 쿼리를 기록한다.
  - **응답 모양:** 생성된 타입과 계약 예시를 따른다. 브라우저에서 부르는 경로는 credentials 를 허용하는 CORS 를 둔다.
  - **시나리오:**
    1. 로그인 안 됨 → 로그인 카드 → 로그인 → 동의 화면 → 허락하면 에이전트 콜백에 `code`·`state` 가 온다.
    2. 거절하면 `error=access_denied` 가 오고, 가짜 API 에 허락 요청이 없다.
    3. access 쿠키만 만료(refresh 살아 있음)된 인가 요청이 로그인 카드 없이 동의 화면에 닿는다.
    4. `/oauth/authorize`·`/oauth/consent` 응답에 프레임 금지 헤더 둘이 있다.
- **끝-끝(로컬, 손으로, 결과를 Linear 에 남긴다):**
  - **server:** `pro-54/외부-에이전트-연결` 을 `origin/dev` 위에 얹은 **로컬 임시 병합본**이다(push 하지 않음, OAuth 켬, `local` 프로필). web SSR 이 쓰는 `/v1/auth/session` 이 pro-54 에 없어서다.
  - **web:** dev 서버가 그 server 를 가리킨다.
  - **브라우저:** 브라우저 패널에 로컬 프로필 로그인 쿠키를 심는다.
  - **CLI:** Codex CLI 와 Claude Code 를 각각 임시 설정 폴더로 `mcp login` 하고, 연 인가 주소를 따라가 동의 화면에서 허락한다.
  - **확인:** 각 CLI 의 로그인 성공과 `mcp list` 의 연결 상태·도구 목록까지 본다.
  - 모델은 부르지 않고, 실제 Google 로그인은 하지 않는다.

### 배포

- **플래그는 두지 않는다.**
- **병합 경로:** web 은 새 PRO 브랜치(`pro-54/외부-에이전트-연결`, web 에 `origin/dev` 에서 만든다)로 squash 병합한다. PRO-54 2단계가 끝나면 server·web 이 각자 dev 로 간다.
- **운영에서 꺼져 있는 동안:** server 가 이 화면으로 보내지 않는다. 화면을 직접 열면 다음으로 끝난다.
  - 입구는 server 인가 엔드포인트로 보내고, 거기서 404 다.
  - 동의 화면은 404 안내다.
- **server 와의 순서:** web 이 먼저 나가도 쓰이지 않는다. server 에서 OAuth 를 먼저 켜면 web 이 404 이므로, 운영에서 OAuth 를 켜는 것은 이 화면이 배포된 뒤다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 입구를 클라이언트에서 세션 확인 | 화면이 한 번 깜빡이고 로그인 카드가 늦게 뜬다. SSR 은 이미 proxy 갱신과 세션 확인을 거친다 |
| 로그인 안 됨이면 홈(`/`)으로 보내 거기서 로그인 | 홈은 돌아갈 곳을 받지 않고, 무엇을 위해 로그인하는지 보이지 않는다 |
| 입구가 「보낼 주소」 파라미터를 받아 넘김 | 열린 리다이렉트의 전형이다. 보내는 곳을 코드에 고정하면 검사할 것이 남지 않는다 |
| 워크스페이스 목록의 첫 번째를 미리 고름 | 맡길 범위를 무심코 정하게 된다. 위임 범위를 사람이 고르는 것이 이 화면의 이유다 |
| 동의 화면의 알림 문구를 따로 씀 | 1단계와 2단계의 같은 알림이 갈라진다 |
| 사이트 전체 프레임 금지 | 다른 화면이 어딘가에 끼워 쓰이는지 확인이 필요하고 이 이슈 범위를 넘는다 |
| 프레임 금지를 `proxy.ts` 에서 붙임 | proxy 는 투기적 요청에서 돌지 않고 인증 갱신이 본업이다. 정적 헤더는 `next.config.ts` 자리다 |
| e2e 를 목(MSW)으로만 하고 로그인·만료 이어가기는 손으로 확인 | proxy·SSR·바깥 302 가 만나는 경계가 시험 밖에 남는다. 깨질 위험이 가장 큰 자리다 |
| APP-902 인증 e2e 설정에 가짜 API 를 붙임 | 그 설정의 시험은 API 주소가 비어 SSR 이 로그인 안 됨인 것을 전제한다 |
| web 사본을 docs main 미러에서 통째로 만듦 | main 미러의 PRO-48 몫이 server dev 에 없는 계약이라, web 의 회의 요약 타입이 깨지고 실제 server 와 어긋난다 |
| web 사본에 PRO-54 몫만 손으로 얹음 | 결과는 `245dcbc` 기준 동기화와 같지만 「사본은 손으로 고치지 않는다」는 web 규칙(`api-data`)을 어긴다 |
| web 에 OAuth 기능 플래그 | 운영에서 server 가 이 화면으로 보내지 않아 숨길 이유가 없다. 켜고 끄는 자리를 server 하나로 둔다 |
| 끝-끝을 실제 Google 로그인으로 | 사용자 계정이 필요하다. 로그인 왕복은 e2e 의 가짜 API 로, 실제 server 와의 일치는 로컬 로그인 쿠키로 본다 |
| 끝-끝에서 모델 세션으로 도구 호출 | 사용자의 모델 로그인이 필요하다. `mcp list` 의 연결 상태·도구 목록으로 토큰이 쓰이는 것까지 확인된다 |

## 범위 밖

- 설정의 연결 목록(OAuth 연결 표시, `credentialKind`·회수 사유 표시)과 연결 안내 전환 — [APP-889](https://linear.app/minswon/issue/APP-889)
- 요청 종류 고르기 — PRD 「정한 것」 4
- 사이트 전체 프레임 금지
- 확인한 앱 표시(검증된 에이전트 목록) — 클라이언트 등록 방식(CIMD, PRO-54-I13)과 함께 볼 일이다
- 운영에서 OAuth 켜기 — 이 화면 배포 뒤 따로 한다

## 어떻게 실패하나

| 실패 | 감지 | 영향과 복구 |
|---|---|---|
| proxy 가 갱신한 쿠키가 입구의 바깥 302 응답에 실리지 않음 | OAuth e2e 시나리오 3 | 브라우저가 새 refresh 쿠키를 받지 못한 채 옛 access 로 server 에 간다. server 가 입구로 되돌리면 proxy 가 이미 회전된 옛 refresh 로 다시 갱신하다 실패해 로그인이 풀린다. 실리지 않으면 입구를 「갱신 뒤 클라이언트 이동」으로 바꾼다 |
| web 은 로그인으로 보는데 server 인가 체인이 쿠키를 거절해 둘 사이를 오감 | 브라우저가 리다이렉트 한도에서 멈춘다. server 로그에 같은 인가 요청이 반복된다 | 둘 다 같은 access 쿠키 검증을 쓴다. 생기면 server 인가 체인의 쿠키 인증을 고친다 |
| 쿼리를 다시 붙이며 값이 달라져 server 가 다르게 읽음 | OAuth e2e(인코딩된 `redirect_uri`·`resource` 를 넣는다) · 끝-끝 | 인가 요청이 server 오류로 끝난다. 받은 원 쿼리 문자열을 그대로 붙이도록 바꾼다 |
| 가짜 API 가 실제 server 와 갈라짐 | 끝-끝이 실제 server 로 같은 흐름을 돈다 | 가짜 API 가 생성 타입을 쓰게 해, 필드 이름이 갈라지면 타입 검사가 깨진다 |
| 사칭된 에이전트 이름 | 막지 못한다. 돌아갈 호스트와 「확인한 앱이 아닙니다」로 사람이 판단한다 | 허락하면 그 워크스페이스 읽기가 그 에이전트로 간다. 연결 목록에서 회수한다 |
| web 사본에 다른 이슈의 미반영 계약이 섞임 | 동기화 뒤 경로·스키마 차이를 세어 위 실측(71경로, 동의 API·연결 응답만)과 대조한다 · `pnpm verify` | 섞였으면 그 사본을 버리고 `245dcbc` 기준으로 다시 만든다. 생성 코드만 바뀌므로 되돌리는 비용은 커밋 하나다 |

되돌릴 수 없는 변경은 없다. 위임과 토큰은 server 가 만들고, web 은 화면·헤더·생성 코드만 바꾼다.

## 열린 질문

- [ ] 사이트 전체 프레임 금지 — 다른 화면이 끼워 쓰이는지 확인하는 별도 판단이다
- [ ] 실제 Google 로그인으로 긴 `returnTo`(인가 쿼리 전체)가 왕복되는지 — 운영에서 OAuth 를 켜는 날 한 번 확인한다
- [ ] claude.ai·ChatGPT 가 연 브라우저 창에서 같은 흐름이 끝나는지 — 운영에서 OAuth 를 켜는 날 확인한다

## 다 됐다고 판단하는 기준

- [ ] web `openapi3.yml` 이 docs `245dcbc` 미러에서 `/internal/**` 를 뺀 것과 같고(71경로), 동의 API 셋의 생성 훅이 있다
- [ ] 로그인 안 된 인가 요청 → 로그인 → 동의 화면 → 허락하면 에이전트 콜백에 `code`·`state` 가 온다 (OAuth e2e)
- [ ] 거절하면 에이전트 콜백에 `error=access_denied` 가 오고 허락 요청은 없다 (OAuth e2e)
- [ ] access 쿠키만 만료된 인가 요청이 로그인 카드 없이 동의 화면에 닿는다 (OAuth e2e)
- [ ] 입구 쿼리에 다른 주소가 있어도 보내는 곳은 server `/oauth2/authorize` 다 (vitest)
- [ ] `/oauth/authorize`·`/oauth/consent` 응답에 `X-Frame-Options: DENY` 와 `frame-ancestors 'none'` 이 있다 (OAuth e2e)
- [ ] 동의 화면에 에이전트 이름·「HeyMoa 가 확인한 앱이 아닙니다」·돌아갈 호스트·회의 전사 알림이 보이고, 워크스페이스가 둘 이상이면 고르기 전 허락이 막혀 있다 (컴포넌트 시험)
- [ ] 1단계 새 연결 대화상자와 동의 화면의 알림이 같은 공용 컴포넌트에서 나온다
- [ ] 없는·끝난 동의 요청은 「에이전트에서 다시 연결」 안내로 끝난다
- [ ] 로컬에서 실제 Codex CLI 와 Claude Code 가 동의 화면 허락으로 로그인을 마치고, `mcp list` 에 연결 상태와 도구 목록이 보인다
- [ ] `pnpm test:run && pnpm verify` 가 통과한다

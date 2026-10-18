# 외부 에이전트 연결 화면이 OAuth 연결도 종류와 함께 보이고, OAuth 를 켜면 주소만 등록하는 안내를 기본으로 보인다

- 이슈: [APP-889](https://linear.app/minswon/issue/APP-889) — 선행 [APP-886](https://linear.app/minswon/issue/APP-886)·[APP-887](https://linear.app/minswon/issue/APP-887)·[APP-888](https://linear.app/minswon/issue/APP-888) · 관련 [APP-804](https://linear.app/minswon/issue/APP-804)(지금 연결 화면) · [APP-869](https://linear.app/minswon/issue/APP-869)(Codex 안내)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「정한 것」 6, 「다 됐다고 판단하는 기준 · 2단계」
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. 연결 목록 응답의 `credentialKind` 와 회수 사유 `REFRESH_TOKEN_REUSED` 는 APP-886·887 이 계약에 넣었고 APP-888 이 web 사본과 생성 타입에 들였다
- 읽은 문서: docs `origin/main @ c1c700a` · heymoa-web `pro-54/외부-에이전트-연결 @ 3ca427f` · heymoa-server `pro-54/외부-에이전트-연결 @ cced0b5c` · Claude Code 2.1.285·Codex CLI 0.160 의 `mcp add --help` · Anthropic·OpenAI 도움말(아래)

## 무엇이 문제인가

**지금 연결 화면(설정 › 계정 › 외부 에이전트, `components/settings/agent-connections-settings.tsx`)은 개인 토큰만 안다.**

- **목록 행:** 이름·상태 뱃지(활성·만료·회수됨)·워크스페이스·토큰 앞자리(`tokenHint`)·날짜를 보인다. 자격 종류(`credentialKind`)와 회수 사유(`revokeReason`)는 보이지 않는다.
  - OAuth 연결은 토큰 앞자리가 없다(`tokenHint: null`). 그래서 목록에서 개인 토큰 연결과 구분되지 않는다.
  - APP-887 의 재사용 감지로 끊긴 연결도 「회수됨」으로만 보인다. 사용자가 끊었는지, 워크스페이스를 떠났는지, 토큰이 새어 나갔는지 알 수 없다.
- **「새 연결」:** 워크스페이스와 이름을 고르면 개인 토큰을 발급하고, 그 토큰을 실은 명령을 보여 준다.
  - Claude Code 는 `--header "Authorization: Bearer …"` 를 붙인 `claude mcp add` 이다.
  - Codex 는 `config.toml` 에 `http_headers` 를 써 넣는 스크립트다(APP-869·870).
  - OAuth 로 붙는 방법(주소만 등록하고 브라우저에서 허락)은 어디에도 없다.

**OAuth 는 운영에서 꺼져 있고, 켜는 순서가 정해져 있다.**

- server 의 `agent-oauth.enabled` 기본값이 `false` 다. 끄면 인가·메타데이터·동의 API 가 아예 올라오지 않는다.
- server 설정 주석: OAuth 를 동의 화면(APP-888)보다 먼저 켜면, 개인 토큰이 만료된 Claude Code 가 401 안내를 보고 아직 없는 동의 화면으로 사용자를 데려간다. 그래서 web(888) → server OAuth 켜기 순서여야 한다.
- 이 이슈의 OAuth 안내는 반대로 OAuth 를 켠 **뒤**에 보여야 한다. 꺼진 server 로 사용자를 보내면 등록 뒤 인증이 실패한다.
- 888 과 889 는 같은 web PRO 브랜치에 있어 dev 에 함께 들어간다.
- 브라우저가 server 메타데이터(`/.well-known/oauth-protected-resource/mcp`)를 직접 확인해 켜짐을 알 수는 없다. server 의 OAuth 체인에 CORS 설정이 없다.

**에이전트별로 확인한 등록 방법.**

| 에이전트 | 확인한 것 | 출처 |
|---|---|---|
| Claude Code 2.1.285 | `claude mcp add --transport http <이름> <주소>` 로 헤더 없이 등록한다. 기본 범위는 명령을 실행한 폴더다(`-s user` 로 전체). 인증은 Claude Code 안의 `/mcp` 또는 `claude mcp login` | 로컬 `--help`, APP-888 끝-끝 |
| Codex CLI 0.160 | `codex mcp add <이름> --url <주소>` 로 등록하고 `codex mcp login <이름>` 으로 인증한다 | 로컬 `--help`, APP-887·888 끝-끝 |
| claude.ai·Claude 앱 | 사용자 지정 커넥터에 주소를 넣는다. Free 는 1개, Pro·Max·Team·Enterprise 는 여러 개를 둘 수 있다. Team·Enterprise 는 소유자가 조직 설정에서 먼저 추가한다. 공개 인터넷에서 닿는 주소여야 한다 | [Anthropic 도움말](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) |
| ChatGPT | 개발자 모드의 커스텀 MCP 커넥터는 Business·Enterprise·Edu 에서 관리자가 켜야 쓸 수 있고, Pro 는 읽기·조회 권한만 된다. 2025년 9월 이후 조건이 바뀌어 자료끼리 엇갈린다. 공식 문서 본문은 읽지 못했고 검색 결과의 공식 문구로만 확인했다 | [OpenAI 도움말](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt) |

## 이렇게 만든다

### 목록 — 설정값과 상관없이 나간다

- **종류 뱃지:** 상태 뱃지 곁에 `credentialKind` 를 「OAuth」 / 「개인 토큰」 으로 보인다.
- **OAuth 행:** 토큰 앞자리 자리를 비운다. 이름은 에이전트가 등록한 이름이다(예: 「Codex」, 「Claude Code (heymoa-local)」). 이름 바꾸기는 하지 않는다.
- **회수 사유:** 지난 연결(회수·만료)의 회수 사유를 한 줄로 적는다.

  | `revokeReason` | 문구 |
  |---|---|
  | `USER` | 직접 회수했습니다 |
  | `MEMBERSHIP_ENDED` | 워크스페이스를 떠나 끊겼습니다 |
  | `REFRESH_TOKEN_REUSED` | 토큰 재사용이 감지돼 끊겼습니다. 토큰이 새어 나갔을 수 있으니 에이전트에서 다시 연결하세요 |

  만료(`EXPIRED`)는 사유가 없어 지금처럼 상태 뱃지만 보인다.
- **회수:** 지금과 같은 버튼과 확인 창이다. server 의 회수는 자격 종류를 가리지 않는다.
- **빈 목록 안내:** 「새 연결」로 토큰을 받는다는 문장은 안내 갈래에 맞춰 바꾼다. OAuth 안내가 켜졌으면 「주소를 등록하고 브라우저에서 허락하면 여기에 보입니다」로 쓴다.

### 안내 — web 설정값으로 바꾼다

- **설정값:** `NEXT_PUBLIC_AGENT_OAUTH_GUIDE`. `enabled` 일 때만 켜지고 그 밖은 꺼짐이다. `.env.example` 에 꺼진 값으로 적는다.
  - `NEXT_PUBLIC_` 값은 빌드 때 번들에 박히므로, 바꾸려면 다시 배포해야 한다(`.env.example` 머리 주석).
  - 컴포넌트가 그릴 때 읽어, 시험이 두 갈래를 각각 그릴 수 있게 한다.
- **꺼짐(운영 기본):** 「새 연결」은 지금 그대로다. 개인 토큰을 발급하고 명령을 보인다.
- **켜짐:** 「새 연결」을 누르면 **OAuth 안내 카드**가 열린다.
  - MCP 주소(`buildUrl("/mcp")`)를 복사 칸으로 보인다.
  - 에이전트별 등록 방법을 보인다.
    - **Claude Code:** `claude mcp add --transport http heymoa <주소>` 를 복사 칸으로 둔다. 「Claude Code 에서 `/mcp` 를 열어 heymoa 를 인증하세요」를 붙인다. 「명령을 실행한 폴더에서만 연결된다, 어디서나 쓰려면 `--scope user`」 안내(APP-869)는 그대로 둔다.
    - **Codex CLI:** `codex mcp add heymoa --url <주소>` 와 `codex mcp login heymoa` 를 복사 칸으로 둔다. 이미 등록했으면 먼저 `codex mcp remove heymoa` 를 하라는 한 줄을 붙인다.
    - **claude.ai·Claude 앱:** 「커넥터 설정의 사용자 지정 커넥터 추가에 위 주소를 넣으세요. Team·Enterprise 는 소유자가 먼저 추가해야 합니다」.
    - **ChatGPT:** 요금제 목록을 적지 않는다. 「개발자 모드에서 커스텀 커넥터를 만들 수 있는 요금제라면 위 주소를 넣으세요」와 OpenAI 도움말 링크를 둔다.
  - 「등록한 뒤 에이전트가 연 브라우저에서 HeyMoa 에 로그인하고 워크스페이스를 고르면 연결이 끝납니다」 한 줄을 둔다. 워크스페이스는 동의 화면에서 고르므로 카드에 고르는 칸이 없다.
  - 카드 아래 「브라우저 없는 환경(CI·서버에서 도는 에이전트)이면 개인 토큰 만들기」를 두고, 누르면 지금 폼(워크스페이스·이름 → 발급 → 명령)이 열린다. 발급 방식은 바꾸지 않는다(PRD 「정한 것」 6).
- 머리 문단의 「Claude Code·Codex CLI 같은 에이전트가…」는 그대로 둔다.

### 운영 순서

```mermaid
sequenceDiagram
    participant W as heymoa-web
    participant S as heymoa-server
    Note over W: 888·889 dev 반영, 안내 설정 꺼짐
    W->>W: 운영 배포 (동의 화면 있음, 안내는 개인 토큰)
    S->>S: PRO-54 dev 반영 · 운영 배포
    S->>S: agent-oauth.enabled 켜기 · Codex·Claude Code·claude.ai 확인
    W->>W: NEXT_PUBLIC_AGENT_OAUTH_GUIDE=enabled · 재배포
    Note over W,S: 안내가 OAuth 기본으로 바뀜
```

이 순서와 운영 확인은 레포별로 나눈 두 이슈가 맡는다. 이슈 하나는 레포 하나만 바꾸기 때문이다.

- [APP-932](https://linear.app/minswon/issue/APP-932)(server): server PRO 브랜치의 dev 반영과 운영 배포, `agent-oauth.enabled` 켜기, 에이전트별 운영 확인, 회수 뒤 401
- [APP-933](https://linear.app/minswon/issue/APP-933)(web): 운영 안내 설정 켜기와 재배포, 안정된 뒤 설정값과 꺼짐 갈래 정리

순서는 APP-889 → APP-932 → APP-933 이다. web PRO 브랜치의 dev 반영과 운영 배포(설정 꺼짐)는 APP-932 의 전제다.

### 시험

- **컴포넌트(vitest):**
  - 목록에 개인 토큰·OAuth 연결이 종류와 함께 보이고, 둘 다 회수 버튼으로 회수 요청이 간다.
  - OAuth 행에는 토큰 앞자리가 없다.
  - 지난 연결에 회수 사유 세 문구가 각각 보인다.
  - 설정값이 꺼져 있으면 「새 연결」이 지금 폼이다.
  - 켜져 있으면 OAuth 안내 카드(주소·네 에이전트)가 열리고, 「개인 토큰 만들기」를 누르면 지금 폼이 열린다.
- **MSW e2e:** 설정값 기본(꺼짐)으로 기존 `agent-connections.spec.ts` 가 그대로 통과한다. 목의 OAuth 연결(APP-888 이 바꾼 「떠난 팀의 연결」)이 종류 뱃지와 함께 보이는지 한 줄을 더한다.
- **로컬 끝-끝(손으로, Linear 에 남긴다):**
  - server 는 APP-888 과 같이 dev 위에 pro-54 를 얹은 로컬 임시 병합본(OAuth 켬), web 은 설정값을 켠 dev 서버다.
  - 켜진 안내의 Claude Code·Codex 명령을 **그대로** 임시 설정 폴더에서 실행하고, 동의 화면 허락까지 가서 연결되는지 본다.
  - 설정 화면 목록에 두 OAuth 연결이 종류와 함께 보이는지 본다.
  - 하나를 회수하면 그 에이전트의 다음 `/mcp` 호출이 401 인지 본다.
  - 모델은 부르지 않는다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 배포를 둘로 나눔(888 먼저 dev, 889 는 OAuth 켠 뒤) | 설정값은 없지만 PRO 브랜치를 일부만 dev 로 옮기는 수작업이 생기고, 순서를 사람이 지켜야 한다 |
| server 가 연결 목록 응답에 OAuth 켜짐 여부를 실음 | 스위치가 하나가 되지만 server·계약이 바뀌어 이 이슈가 두 레포로 커진다 |
| 브라우저가 server 메타데이터로 켜짐을 확인 | server OAuth 체인에 CORS 가 없어 server 를 고쳐야 한다 |
| 「OAuth」 / 「개인 토큰」 탭 | 두 방식이 같은 무게로 보여 기본이 흐려진다 |
| ChatGPT 요금제 조건을 문구에 적음 | 조건이 자주 바뀌어(2025년 9월 이후에도 바뀜) 금방 틀린다 |
| ChatGPT 를 운영 확인 때까지 뺌 | PRD 2단계 대상이다. 조건과 확인은 링크와 운영 이슈로 다룬다 |
| 회수 사유를 「회수됨」 하나로 둠 | 재사용 감지는 토큰이 새어 나갔을 수 있다는 사건이라, 다시 연결해야 하는 이유를 알려야 한다 |
| 이 이슈를 운영 확인까지 열어 둠 | 배포 시점을 몰라 이슈가 오래 열려 있게 된다. 운영 전환은 두 레포와 설정 둘이 얽혀 따로 추적한다 |

## 범위 밖

- 동의 화면 — APP-888
- 개인 토큰 발급 방식 변경 — PRD 「정한 것」 6
- 연결 이름 바꾸기
- 운영 배포, OAuth 켜기, 운영 확인 — [APP-932](https://linear.app/minswon/issue/APP-932). 운영 안내 켜기와 설정값 정리 — [APP-933](https://linear.app/minswon/issue/APP-933)
- 요청 종류 고르기 — PRD 「정한 것」 4

## 어떻게 실패하나

| 실패 | 감지 | 영향과 복구 |
|---|---|---|
| 운영에서 web 설정만 먼저 켬 | 운영 이슈의 순서와 확인 목록. 켠 뒤 Codex·Claude Code 로 한 번 연결해 본다 | 꺼진 server 로 사용자를 보내 등록 뒤 인증이 실패한다. web 설정을 끄고 재배포하면 지금 안내로 돌아간다 |
| 에이전트 CLI 의 명령·인증 방식이 바뀜 | 로컬 끝-끝에서 지금 버전으로 명령을 그대로 실행한다. 운영 이슈에서 다시 본다 | 안내 명령이 실패한다. 문구만 고치면 된다 |
| ChatGPT·claude.ai 의 조건이 바뀜 | 링크가 공식 문서를 가리킨다. 운영에서만 확인된다(공개 HTTPS) | 안내 한 줄이 틀릴 수 있다. 링크가 정본이다 |
| 안내가 두 갈래로 오래 남음 | 운영 이슈의 마지막 단계에 정리를 둔다 | 코드가 두 갈래인 채로 남는다. 정리는 꺼짐 갈래와 설정값을 지우는 일이다 |
| `NEXT_PUBLIC_` 값을 바꾸고 재배포를 잊음 | 설정 화면에서 안내가 그대로다 | 값은 빌드 때 박히므로 재배포해야 바뀐다. `.env.example` 머리 주석과 운영 이슈 확인 목록에 적는다 |

되돌릴 수 없는 변경은 없다. web 화면과 설정값만 바뀐다.

## 열린 질문

- [ ] ChatGPT 의 현재 요금제 조건과 실제 연결 — 운영에서 OAuth 를 켜는 날 APP-932 에서 확인한다
- [ ] claude.ai 연결 — 공개 HTTPS 주소에서만 되므로 운영에서 확인한다

## 다 됐다고 판단하는 기준

- [ ] 개인 토큰 연결과 OAuth 연결이 한 목록에 종류와 함께 보이고, 둘 다 회수된다 (컴포넌트 시험)
- [ ] 지난 연결에 회수 사유 세 가지가 각각의 문구로 보인다 (컴포넌트 시험)
- [ ] 설정값이 꺼져 있으면 「새 연결」이 지금 폼이고, 켜져 있으면 OAuth 안내 카드가 열리며 개인 토큰 폼으로 갈 수 있다 (컴포넌트 시험)
- [ ] 로컬에서 켜진 안내의 Claude Code·Codex 명령을 그대로 실행해 동의 화면 허락까지 연결되고, 연결 하나를 회수하면 그 에이전트의 다음 호출이 401 이다
- [ ] `pnpm test:run && pnpm verify` 와 `pnpm test:e2e` 가 통과한다
- [ ] 운영 전환 이슈 APP-932(server)·APP-933(web)이 발행돼 APP-889 뒤에 걸려 있다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

설정 › 계정 › 외부 에이전트에서 OAuth 로 붙은 연결도 개인 토큰 연결과 함께 보고 같은 방법으로 끊는다. 새로 연결할 때는 토큰을 복사하지 않는 OAuth 안내가 기본으로 보이고, 개인 토큰은 브라우저로 허락할 수 없는 환경용으로 남는다.

## 왜 필요한가

지금 연결 화면(<issue id="418d930e-f5ab-4879-966b-6c6470a16866" href="https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web">APP-804</issue>)은 개인 토큰을 발급하고 터미널에 붙여 넣을 명령을 보여 주는 것이 전부다. OAuth 연결이 생겨도 목록에 보이지 않으면 사용자가 그 연결을 끊을 방법이 없다. 안내가 개인 토큰 그대로면 사용자는 여전히 토큰을 복사한다.

## 하는 것

- [ ] **목록** — 자격 종류(개인 토큰 / OAuth)와 에이전트 이름을 함께 보이고, 회수는 지금과 같은 버튼으로 한다. 지난 연결에는 refresh 토큰 재사용으로 끊긴 것(<issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>)을 따로 표시한다
- [ ] **OAuth 안내를 기본으로** — 에이전트별로 주소만 등록하는 방법을 보인다
  * Claude Code: `claude mcp add --transport http heymoa <MCP 주소>` — 헤더 없이. 명령을 실행한 폴더에만 등록되는 지금 동작은 그대로 둔다(<issue id="54c978e3-c762-48f9-ad17-64b9304ea269" href="https://linear.app/minswon/issue/APP-869/%EC%99%B8%EB%B6%80-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8-%EC%97%B0%EA%B2%B0-%EC%95%88%EB%82%B4%EC%97%90%EC%84%9C-codex-cli-%EA%B0%80-%ED%99%98%EA%B2%BD-%EB%B3%80%EC%88%98%EC%99%80-%EC%84%A4%EC%A0%95-%ED%8C%8C%EC%9D%BC-%EB%91%90-%EB%8B%A8%EA%B3%84%EC%9D%B8-%EB%AC%B8%EC%A0%9C-web">APP-869</issue>)
  * Codex CLI: `codex mcp add heymoa --url <MCP 주소>`
  * [claude.ai](<http://claude.ai>)·Claude 앱: 사용자 지정 커넥터에 주소 입력
  * ChatGPT: 커스텀 연결을 쓸 수 있는 요금제 조건을 확인한 뒤 넣는다
- [ ] **개인 토큰은 다른 자리로** — 「브라우저 없는 환경(CI·서버에서 도는 에이전트)」용으로 보이고, 발급 방법은 지금 그대로다
- [ ] **운영 순서** — 이 안내는 <issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue>·<issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue>·<issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>·<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue> 이 운영에 나가고 <issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue> 의 OAuth 설정을 켠 뒤 운영에 나간다. refresh(<issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>) 전에 안내가 나가면 사용자가 토큰 만료마다 다시 허락해야 한다

## 안 하는 것

* 동의 화면 — <issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>
* 개인 토큰 발급 방식 변경 — 그대로 둔다(PRD 「정한 것」 6)

## 완료 기준

- [ ] 시험: 개인 토큰 연결과 OAuth 연결이 한 목록에 종류와 함께 보이고, 둘 다 회수된다
- [ ] 운영에서 Claude Code·Codex CLI·[claude.ai](<http://claude.ai>) 가 주소 등록부터 HeyMoa 로그인·동의를 거쳐 도구 호출까지 간다(PRD 「다 됐다고 판단하는 기준 · 2단계」)
- [ ] 운영에서 연결 하나를 회수하면 그 에이전트의 다음 호출이 401 이다

## 의존 관계

* 선행: <issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue> · <issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue> · <issue id="4382ac34-b15e-44ec-9630-01386e182c7b" href="https://linear.app/minswon/issue/APP-887/oauth-refresh-토큰-교체와-재사용-감지-server">APP-887</issue>
* 후속: 없음
* 운영: <issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue> 의 OAuth 설정을 켠 뒤 이 안내를 운영에 낸다

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「연결 방식」, 「정한 것」 6, 「다 됐다고 판단하는 기준 · 2단계」
* 제품 정의: docs `product/definition/domains/외부-연결-실행/외부-에이전트-연결.md` 「표면과 위임」

## 위험과 열린 질문

* [claude.ai](<http://claude.ai>) 는 공개 HTTPS 주소에서만 붙으므로 [claude.ai](<http://claude.ai>) 확인은 운영에서 한다

Source: PRO-54-I12 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I12-web-oauth-connection-guide.md` @ `93c268d`
```

### Linear 댓글 원문

#### 댓글 5514f245-c552-4443-a153-0494ce5b0cca

```json
{
  "id": "5514f245-c552-4443-a153-0494ce5b0cca",
  "attachments": [],
  "createdAt": "2026-10-06T13:50:49.035Z",
  "updatedAt": "2026-10-06T13:50:48.879Z",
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
⑤ 완료 — 병합: https://github.com/team-minswon/heymoa-web/commit/e1dc273 (web 프로젝트 브랜치 `pro-54/외부-에이전트-연결`, 로컬 squash 뒤 원격에 올림)

**된 것**
- **목록**: 상태 뱃지 곁에 「OAuth」/「개인 토큰」을 둡니다. OAuth 연결은 토큰 앞자리가 없어 이것으로 구분됩니다. 지난 연결에는 끊긴 까닭을 보입니다 — 직접 회수 / 워크스페이스를 떠남 / 토큰 재사용 감지(토큰이 새어 나갔을 수 있으니 다시 연결하라는 안내).
- **OAuth 안내**: `NEXT_PUBLIC_AGENT_OAUTH_GUIDE=enabled` 이면 「새 연결」이 안내 카드를 엽니다. 카드에는 MCP 주소, Claude Code `claude mcp add`, Codex `codex mcp add`, claude.ai 사용자 지정 커넥터, ChatGPT 도움말 링크가 있습니다. 「브라우저 없는 환경이면 개인 토큰 만들기」로 지금 폼에 갑니다. 기본은 꺼짐이라 운영은 지금 그대로입니다.
- 창으로 돌아오거나 안내를 닫으면 연결 목록을 다시 읽어, 다른 창에서 허락한 연결이 바로 보입니다.
- **검증**
  - 단위 시험 2,116 개, lint, 타입 검사, 빌드, 기본 e2e 90 개, OAuth e2e 4 개가 통과했습니다. 폭 400px 에서 안내 카드가 넘치지 않음을 확인했습니다.
  - **로컬 끝-끝**: 실제 server(dev 위에 pro-54 를 얹은 로컬 임시 병합본)에서 화면에 그려진 안내 명령을 그대로 실행했습니다.
    - Claude Code·Codex 가 동의 화면 허락으로 연결됐고, 목록에 두 OAuth 연결이 보였습니다.
    - Codex 를 화면에서 회수하자 Codex 의 다음 호출은 401, Claude Code 는 그대로 연결돼 있었습니다.
  - 로컬 codex 리뷰(노력 high) 4 회 가운데 1~3 회차 P2 4 건을 고쳤고, 4 회차는 지적이 없었습니다. 고친 것은 다른 창에서 허락한 뒤 목록이 안 바뀌던 문제 셋(TanStack 창 포커스가 visibilitychange·staleTime 에 묶임)과 좁은 화면에서 버튼이 넘치던 문제입니다.

**안 된 것**
- 운영 배포, server OAuth 켜기, claude.ai·ChatGPT 확인, 회수 뒤 401 운영 확인은 APP-932 입니다.
- 운영 안내 켜기와 꺼짐 갈래 정리는 APP-933 입니다.
- 설정값을 켠 채 MSW e2e 를 한 벌 더 돌리지 않았습니다. 안내 갈래는 컴포넌트 시험과 로컬 끝-끝이 봅니다.

**설계와 달라진 것**
- Codex 안내를 `codex mcp add` 한 줄로 줄였습니다(③ 댓글). add 가 로그인을 시작해, login 을 같이 붙이면 허락을 두 번 하고 연결이 둘 생깁니다.
- 그 밖에는 spec(docs#182) 그대로입니다.
```

#### 댓글 5aa2a2ee-5213-4c2d-919b-05c1c6524185

```json
{
  "id": "5aa2a2ee-5213-4c2d-919b-05c1c6524185",
  "attachments": [],
  "createdAt": "2026-10-06T13:29:06.981Z",
  "updatedAt": "2026-10-06T13:29:06.950Z",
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
③ 설계와 다르게 간 것 — 브랜치 `feat/app-889/oauth-connection-guide`

- **Codex 안내를 `codex mcp add heymoa --url <주소>` 한 줄로 줄였습니다.** spec 은 `codex mcp add` 뒤에 `codex mcp login heymoa` 를 같이 두었습니다.
  - 로컬 끝-끝에서 확인한 사실: Codex CLI 0.160 은 OAuth 서버를 `codex mcp add` 하면 **등록과 동시에 로그인을 시작**합니다. add 가 끝나지 않고 허락을 기다렸고, 이어서 `codex mcp login` 을 실행하자 server 에 Codex 등록 클라이언트가 둘 생겼습니다.
  - 그래서 두 줄을 같이 붙여 넣으면 사용자가 허락을 두 번 하게 되고, 허락마다 위임이 생겨 연결도 둘이 됩니다.
  - 안내에는 「브라우저가 열리지 않았거나 나중에 다시 로그인하려면 `codex mcp login heymoa`」를 설명으로 남겼습니다.
- Claude Code 는 spec 그대로입니다. `claude mcp add` 는 등록만 하고, 인증은 따로 합니다(로컬에서는 `/mcp` 대신 같은 일을 하는 `claude mcp login heymoa` 로 확인).
```

#### 댓글 ad7c72a0-9956-4696-96d1-66b2b8f6c3d5

```json
{
  "id": "ad7c72a0-9956-4696-96d1-66b2b8f6c3d5",
  "attachments": [],
  "createdAt": "2026-10-06T13:16:29.431Z",
  "updatedAt": "2026-10-06T13:16:29.400Z",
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
① 착수 — 브랜치 `feat/app-889/oauth-connection-guide` ← web 프로젝트 브랜치 `pro-54/외부-에이전트-연결`(`3ca427f`, APP-888 포함)

plan: heymoa-web `docs/issues/APP-889-oauth-connection-guide/plan.md` (spec docs `0b6938d`). 순서는 다음과 같습니다.
1. 목록의 종류 뱃지(OAuth·개인 토큰)와 지난 연결의 회수 사유 세 문구
2. 복사 칸을 공용 컴포넌트로 꺼내기
3. OAuth 안내 카드와 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE`(기본 꺼짐), 「브라우저 없는 환경이면 개인 토큰 만들기」
4. 로컬 끝-끝 — 실제 server 로 화면에 그려진 안내의 Claude Code·Codex 명령을 그대로 실행해 연결하고, 하나를 회수하면 그 에이전트가 401 인지 확인

마지막 관문은 `pnpm test:run && pnpm verify`, `pnpm test:e2e`, OAuth e2e, codex 리뷰를 PRO 브랜치에 합치기 직전 한 번 돌립니다.
```

#### 댓글 a9f7c137-0784-4b19-b775-1d3609e3bc5f

```json
{
  "id": "a9f7c137-0784-4b19-b775-1d3609e3bc5f",
  "attachments": [],
  "createdAt": "2026-10-06T13:09:05.014Z",
  "updatedAt": "2026-10-06T13:09:04.965Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/182 (docs `projects/PRO-54-외부-에이전트-연결/spec/APP-889/spec.md`)

**정한 것**
- **목록**(안내 설정과 상관없이 나감)
  - 상태 뱃지 곁에 「OAuth」/「개인 토큰」 을 두고, OAuth 행은 토큰 앞자리 자리를 비웁니다.
  - 지난 연결의 회수 사유를 세 문구로 보입니다: 직접 회수 / 워크스페이스를 떠남 / 토큰 재사용 감지(토큰이 새어 나갔을 수 있으니 다시 연결하라는 안내).
  - 회수는 지금과 같은 버튼입니다.
- **안내 전환은 web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 로 합니다**(기본 꺼짐).
  - 꺼져 있으면 「새 연결」이 지금(개인 토큰) 그대로입니다.
  - 켜면 OAuth 안내 카드(MCP 주소, Claude Code·Codex·claude.ai·ChatGPT 등록 방법)가 열리고, 「브라우저 없는 환경이면 개인 토큰 만들기」로 지금 폼에 갈 수 있습니다.
- **안내 문구**
  - Claude Code 는 `claude mcp add --transport http heymoa <주소>` 뒤 `/mcp` 인증입니다(폴더 범위 안내 유지).
  - Codex 는 `codex mcp add heymoa --url <주소>` + `codex mcp login heymoa` 입니다.
  - claude.ai 는 사용자 지정 커넥터입니다(Team·Enterprise 는 소유자가 먼저 추가).
  - ChatGPT 는 요금제 목록 없이 개발자 모드 조건과 OpenAI 도움말 링크로 둡니다.
- **운영 순서**: web(888·889, 설정 꺼짐) 운영 배포 → server OAuth 켜기 → web 설정 켜고 재배포. OAuth 를 동의 화면보다 먼저 켜도, 안내를 OAuth 보다 먼저 켜도 안 되기 때문입니다.
- **이 이슈는 로컬 확인까지로 Done** 합니다(컴포넌트 시험, 실제 server 로 안내 명령을 그대로 실행해 연결, 회수 뒤 401).
  - 운영 전환과 운영 확인은 레포별 새 이슈 두 개로 옮겼습니다.
  - APP-932(server): dev 반영·운영 배포·OAuth 켜기·에이전트별 운영 확인
  - APP-933(web): 운영 안내 켜기·설정값과 꺼짐 갈래 정리
  - 순서는 이 이슈 → APP-932 → APP-933 입니다.

**일부러 안 하는 것**
- 배포를 둘로 나누기, server 가 켜짐 여부를 응답에 싣기, 브라우저가 server 메타데이터로 켜짐을 확인하기(server OAuth 체인에 CORS 가 없음)
- 개인 토큰 발급 방식 변경(PRD 「정한 것」 6), 연결 이름 바꾸기

**열린 질문**
- ChatGPT 의 현재 요금제 조건과 claude.ai 연결은 공개 HTTPS 인 운영에서만 확인됩니다. APP-932 에서 봅니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-889",
  "uuid": "9eb8e70f-2764-4b29-8733-4e1e0b0066fe",
  "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web",
  "gitBranchName": "feature/app-889-외부-에이전트-연결-화면의-oauth-연결-목록과-안내",
  "createdAt": "2026-10-05T06:27:49.877Z",
  "updatedAt": "2026-10-09T02:29:25.451Z",
  "archivedAt": null,
  "completedAt": "2026-10-06T13:12:47.362Z",
  "startedAt": "2026-10-06T13:07:21.497Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [
    {
      "id": "ae682767-83b3-429e-8f3b-18f2d292c495",
      "title": "PRO-54 외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/182"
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
      "startedAt": "2026-10-05T06:27:49.877Z",
      "endedAt": "2026-10-06T13:07:21.497Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T13:07:21.497Z",
      "endedAt": "2026-10-06T13:09:03.593Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T13:09:03.593Z",
      "endedAt": "2026-10-06T13:12:47.362Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T13:12:47.362Z",
      "endedAt": "2026-10-06T13:13:04.817Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T13:13:04.817Z",
      "endedAt": "2026-10-06T13:16:16.539Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T13:16:16.539Z",
      "endedAt": "2026-10-06T13:50:52.179Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T13:50:52.179Z",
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
        "id": "APP-932",
        "title": "운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 (server)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-886",
        "title": "동의로 만든 위임과 OAuth access 토큰 발급 (server)"
      },
      {
        "id": "APP-887",
        "title": "OAuth refresh 토큰 교체와 재사용 감지 (server)"
      },
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-885",
        "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)"
      },
      {
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      },
      {
        "id": "APP-933",
        "title": "운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

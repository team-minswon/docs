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

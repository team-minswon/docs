# 외부 에이전트 「새 연결」 안내가 앱 하나를 고르게 하고, 그 앱의 연결 단계만 번호 순서로 보인다

- 이슈: [APP-1031](https://linear.app/minswon/issue/APP-1031) — 관련 [APP-933](https://linear.app/minswon/issue/APP-933)(안내를 OAuth 기본으로) · [APP-1025](https://linear.app/minswon/issue/APP-1025)(도움말 문서, PRO-58)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「정한 것」 6
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ 09682ee` · heymoa-web `dev @ 50c6c90`

## 무엇이 문제인가

설정 › 계정 › 외부 에이전트에서 「새 연결」을 누르면 OAuth 안내 카드(`components/agent-connections/agent-oauth-guide.tsx`)가 열린다. APP-933 으로 운영에서도 이 카드가 기본이다. 외부 에이전트는 Claude·Codex·ChatGPT 같은 AI 앱이 HeyMoa 를 MCP 로 읽게 하는 연결이고, 사용자는 앱에 HeyMoa 주소를 등록한 뒤 브라우저에서 워크스페이스를 고르고 허락해 연결을 만든다.

사용자가 운영에서 이 카드를 보고 「설명이 어렵다」고 했다. 카드의 지금 모양은 다음과 같다.

| 자리 | 지금 |
|---|---|
| 첫 문단 | 「에이전트에 HeyMoa 주소를 등록하세요」와 「MCP 주소」 복사 칸. 「에이전트」·「MCP」를 설명하지 않는다 |
| 앱별 설명 | Claude Code·Codex CLI·claude.ai·Claude 앱·ChatGPT 네 묶음이 모두 펼쳐져 있다. 사용자는 보통 하나만 쓴다 |
| Claude Code | 명령 한 칸 뒤 한 문단에 「`/mcp` 로 인증」, 「명령을 실행한 폴더에서만 연결」, 「`--scope user` 를 붙이면 어디서나」, 「이미 등록했으면 지우기」가 같은 무게로 섞여 있다. 기본 명령에 `--scope user` 가 없어, 사용자가 홈 폴더에서 등록한 뒤 다른 폴더에서는 heymoa 를 찾지 못했다 |
| Codex CLI | 명령 한 칸 뒤 한 문단에 「브라우저가 열려 허락」, 「안 열리면 `codex mcp login`」, 「이미 등록했으면 지우기」가 섞여 있다 |
| claude.ai · Claude 앱 | 「커넥터 설정의 사용자 지정 커넥터 추가에 위 주소를 넣으세요」 한 줄. 어디를 눌러야 하는지 단계가 없다. 사용자는 Claude Code 로 등록한 heymoa 가 이 커넥터 화면에 왜 안 보이는지 물었다 — 두 곳은 따로 저장된다 |
| ChatGPT | 개발자 모드 조건 한 줄과 OpenAI 도움말 링크 |
| 끝 | 「브라우저 없는 환경이면 개인 토큰 만들기」 링크와 「닫기」. 연결된 뒤 어디서 보고 끊는지 말하지 않는다 |

사실로 확인한 것:
- 같은 claude.ai 계정으로 로그인한 Claude Code 는 claude.ai 커넥터를 함께 불러온다. 이 spec 을 쓰는 세션에서 커넥터로 추가한 heymoa 가 Claude Code 도구로도 들어왔다.
- Codex 는 OAuth 서버를 `codex mcp add` 하면 바로 브라우저 로그인을 시작한다(APP-889 로컬 확인, 안내 코드의 주석).

## 이렇게 만든다

카드를 「앱 고르기 → 그 앱의 번호 단계 → 끝 상태」로 바꾼다. 연결 방식과 server 는 바꾸지 않는다. 사용자가 고른 시안(이슈 APP-1031 의 대화에서 확인)을 따른다.

```mermaid
flowchart TD
    A["「새 연결」"] --> B["어떤 앱에서 쓰시나요?<br/>Claude 앱·claude.ai | Claude Code | Codex | ChatGPT"]
    B --> C["고른 앱의 1·2·3 단계<br/>복사 칸 · 「잘 안 될 때」 접힘"]
    C --> D["연결되면 아래 목록에 나타나고 여기서 끊을 수 있다"]
    D -. "브라우저 없는 곳이면" .-> E["개인 토큰 만들기(지금 폼)"]
```

- **머리**: 「어떤 앱에서 HeyMoa 를 쓰시나요?」와 한 줄 설명 「고른 앱에 HeyMoa 를 한 번 연결하면 그 앱의 AI 가 이 워크스페이스의 회의와 프로젝트를 읽습니다. 읽기만 하고 아무것도 바꾸지 않습니다.」 「에이전트」·「MCP」는 카드 안에서 쓰지 않는다.
- **앱 탭**: `components/ui/tabs.tsx`(base-ui Tabs)로 네 탭을 둔다. 순서는 Claude 앱·claude.ai, Claude Code, Codex, ChatGPT 이고 기본은 Claude 앱·claude.ai 다 — 터미널이 필요 없고, 같은 계정의 Claude Code 에도 들어온다. 탭 선택은 화면 안의 지역 상태다(URL 에 쓰지 않는다).
- **단계**: 탭마다 번호 단계로 무엇을 누르고 무엇을 붙여 넣는지 적는다. 붙여 넣을 값은 지금의 복사 칸(`CopyBlock`)을 쓴다. 주소는 지금처럼 `buildUrl("/mcp")` 다.
  - Claude 앱·claude.ai: ① 설정 › 커넥터를 연다 ② 「추가」 › 「사용자 지정 커넥터」에 주소를 붙여 넣는다 ③ 「연결」을 누르고 HeyMoa 창에서 로그인·워크스페이스 고르기·「허락」. 아래에 「같은 계정으로 Claude Code 를 쓰면 여기서 연결한 것이 Claude Code 에도 들어옵니다」를 둔다.
  - Claude Code: ① 터미널에 `claude mcp add --transport http --scope user heymoa <주소>` ② Claude Code 에서 `/mcp` › heymoa › 인증 ③ 열린 브라우저에서 로그인·고르기·허락.
  - Codex: ① 터미널에 `codex mcp add heymoa --url <주소>` ② 저절로 열린 브라우저에서 로그인·고르기·허락.
  - ChatGPT: ① 개발자 모드를 켠다(쓸 수 있는 요금제는 OpenAI 도움말 링크) ② 새 커넥터를 만들고 주소를 붙여 넣는다 ③ HeyMoa 창에서 로그인·고르기·허락. ChatGPT 의 메뉴 이름은 자주 바뀌어 화면 경로를 자세히 적지 않는다.
- **잘 안 될 때**: 예외는 탭마다 접는 칸 하나에 둔다.
  - Claude 앱: Team·Enterprise 는 조직 소유자가 먼저 커넥터를 추가해야 할 수 있다.
  - Claude Code: 「이미 있다」고 나오면 `claude mcp remove heymoa` 뒤 다시. Claude 앱에서 커넥터로 연결했다면 따로 등록하지 않아도 된다.
  - Codex: 브라우저가 안 열리면 `codex mcp login heymoa`. 「이미 있다」고 나오면 `codex mcp remove heymoa` 뒤 다시.
- **끝**: 「연결되면 아래 목록에 나타납니다. 여기서 언제든 끊을 수 있습니다.」 한 줄. 그 아래 「서버·CI 처럼 브라우저가 없는 곳에서 쓰나요? 개인 토큰 만들기」와 「닫기」 — 개인 토큰 폼과 발급 방식은 그대로다(PRD 「정한 것」 6).

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금처럼 네 앱을 모두 보이되 번호 단계로만 나눈다 | 사용자는 보통 하나만 쓴다. 다 펼치면 내 앱을 찾는 데서 다시 막힌다 |
| 접는 목록(아코디언) | 탭과 같은 효과지만 처음에 아무것도 펼쳐져 있지 않아 무엇을 할지 한 번 더 고민하게 된다. 탭은 기본 탭이 바로 보인다 |
| Claude Code 를 기본 탭으로 둔다 | 터미널이 필요하고, Claude 앱에서 커넥터로 연결하면 같은 계정의 Claude Code 에도 들어와 한 번으로 둘 다 된다 |
| Claude Code 기본 명령을 지금처럼 폴더 범위로 둔다(APP-869 때의 기본) | 사용자가 실제로 다른 폴더에서 heymoa 를 찾지 못했다. 폴더마다 따로 쓰고 싶은 사람보다 어디서나 쓰려는 사람이 많다고 보고 기본을 바꾼다 |
| 연결 단계·권한·문제 해결을 이 카드에 모두 넣는다 | 카드가 다시 길어진다. 자세한 설명은 도움말 문서(APP-1025)의 몫이다 |
| 마지막 탭을 기억한다(브라우저 저장) | 「새 연결」은 자주 누르지 않는다. 저장할 것을 늘릴 이유가 없다 |

## 범위 밖

- 연결 방식·server·MCP 도구 — 바꾸지 않는다
- 도움말 문서 — APP-1025(PRO-58)
- 클라이언트가 연결을 지울 때 HeyMoa 연결도 끊기게 하기 — Claude Code `mcp remove`·Codex·claude.ai 가 회수 요청을 보내지 않아 이번에 하지 않는다
- 개인 토큰 발급 화면(토큰을 받은 뒤 붙여 넣을 명령) — 이번에는 안내 카드만 바꾼다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 명령이 틀림(빠진 인자, 토큰이 섞임) | 컴포넌트 시험이 탭별 명령 문자열을 그대로 비교하고, 어느 탭에도 `Bearer`·`hm_` 가 없음을 본다 | 사용자가 붙여 넣어도 연결되지 않는다 | web 을 고쳐 다시 배포한다 |
| `--scope user` 로 이미 다른 범위에 등록한 사람이 「이미 있다」를 봄 | 사용자 문의 | 등록이 안 된 것처럼 보인다 | 「잘 안 될 때」에 지우고 다시 하는 방법을 둔다 |
| 개인 토큰으로 가는 길이 사라짐 | e2e(토큰을 만드는 세 곳이 「개인 토큰 만들기」를 지남) | CI·서버 에이전트를 쓰는 사람이 연결을 못 만든다 | web 수정 |
| 앱의 메뉴 이름이 바뀌어 단계와 다름 | 사용자 문의 | 사용자가 메뉴를 못 찾는다 | 문구를 고친다. ChatGPT 는 처음부터 경로를 자세히 적지 않는다 |

되돌릴 수 없는 지점은 없다. 안내 문구와 배치만 바뀌고 저장되는 데이터가 없다.

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] 「새 연결」을 누르면 앱 고르기 탭과 Claude 앱·claude.ai 탭의 번호 단계가 보이고, 탭을 바꾸면 그 앱의 단계만 보인다(컴포넌트 시험·e2e)
- [ ] Claude Code 탭의 명령이 `claude mcp add --transport http --scope user heymoa <주소>`, Codex 탭이 `codex mcp add heymoa --url <주소>` 이고, 어느 탭에도 토큰이 없다(컴포넌트 시험)
- [ ] 「개인 토큰 만들기」가 지금처럼 토큰 폼을 연다(e2e)
- [ ] `pnpm test:run && pnpm verify`·`pnpm test:e2e` 가 통과한다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1031/외부-에이전트-연결-안내-카드의-앱별-단계-개편-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

설정 › 계정 › 외부 에이전트의 「새 연결」에서 사용자가 자기가 쓰는 앱 하나를 고르면, 그 앱에 HeyMoa 를 연결하는 단계만 번호 순서로 보고 따라 할 수 있다. 연결이 끝나면 어디서 확인하고 끊는지도 안다.

## 왜 필요한가

<issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web">APP-933</issue> 으로 운영에서 OAuth 안내 카드가 기본이 됐다. 그런데 이 카드는 지금 사용자가 따라 하기 어렵다.

* 네 가지 앱(Claude Code·Codex·[claude.ai](<http://claude.ai>)·ChatGPT)의 설명이 한꺼번에 펼쳐져 있다.
* 「등록 → `/mcp` 인증 → 브라우저에서 허락」 순서가 한 문단에 섞여 있다.
* 「에이전트」·「MCP 주소」 같은 말을 설명 없이 쓴다.
* Claude Code 기본 명령이 그 폴더에서만 등록돼, 다른 폴더에서 열면 heymoa 가 보이지 않는다.
* [claude.ai](<http://claude.ai>) 는 어디를 눌러야 하는지 단계가 없다.

## 하는 것

- [ ] 카드 맨 위에서 「어떤 앱에서 쓰시나요?」로 앱 하나를 고르는 탭(Claude 앱·[claude.ai](<http://claude.ai>) / Claude Code / Codex / ChatGPT)을 두고, 고른 앱의 번호 단계만 보인다. 기본 탭은 Claude 앱·[claude.ai](<http://claude.ai>) 다
- [ ] 앱마다 1·2·3 단계로 무엇을 누르고 무엇을 붙여 넣는지 적고, 붙여 넣을 값은 복사 칸으로 둔다
- [ ] 「이미 있다고 나올 때」·「브라우저가 안 열릴 때」 같은 예외는 「잘 안 될 때」 안에 접는다
- [ ] Claude Code 기본 명령에 `--scope user` 를 넣어 어느 폴더에서나 쓰이게 한다
- [ ] Claude 앱 탭에 「같은 계정이면 Claude Code 에도 들어온다」를 적는다
- [ ] 카드 아래에 「연결되면 아래 목록에 나타나고 여기서 끊을 수 있다」를 두고, 개인 토큰은 「서버·CI 처럼 브라우저가 없는 곳」 링크로 남긴다

## 안 하는 것

* 연결 방식·server 동작 변경 — 안내 문구와 배치만 바꾼다
* 도움말 문서(연결 단계·권한·문제 해결 전체 설명) — <issue id="68c6d8ab-60fd-480b-b25c-7d487e95eac5" href="https://linear.app/minswon/issue/APP-1025/외부-에이전트mcp를-연결하는-방법과-쓸-수-있는-도구를-사용자에게-설명하는-가이드가-없다">APP-1025</issue>(PRO-58)
* 클라이언트가 연결을 지울 때 HeyMoa 연결도 끊기게 하기 — 클라이언트들이 회수 요청을 보내지 않아(Claude Code `mcp remove`·Codex·[claude.ai](<http://claude.ai>)) 이번 범위가 아니다

## 완료 기준

- [ ] 「새 연결」을 누르면 앱 고르기 탭과 기본 탭의 번호 단계가 보이고, 탭을 바꾸면 그 앱의 단계만 보인다(컴포넌트 시험·e2e)
- [ ] Claude Code 탭의 명령이 `claude mcp add --transport http --scope user heymoa <주소>` 이고, 어느 탭에도 토큰이 들어가지 않는다(컴포넌트 시험)
- [ ] 「개인 토큰 만들기」가 지금처럼 토큰 폼을 연다(e2e)
- [ ] `pnpm test:run && pnpm verify`·`pnpm test:e2e` 가 통과한다

## 의존 관계

* 선행: 없음(<issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web">APP-933</issue> 운영 반영 뒤)
* 후속: 없음

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「연결 방식」, 「정한 것」 6
* 이전 안내: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-889/spec.md`, `spec/APP-933/spec.md`
```

### Linear 댓글 원문

#### 댓글 21b60906-db28-47e0-9141-503b16facd59

```json
{
  "id": "21b60906-db28-47e0-9141-503b16facd59",
  "attachments": [],
  "createdAt": "2026-10-09T05:10:48.416Z",
  "updatedAt": "2026-10-09T05:16:55.151Z",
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
머지: [1e754b7](https://github.com/team-minswon/heymoa-web/commit/1e754b7c08a0804c22b9572bd14318126f584337)
- web `dev`: PRO `pro-54/외부-에이전트-연결` 에 squash 한 뒤 fast-forward 했습니다.
- `main` 도 같은 커밋으로 fast-forward 했고, Vercel Production 배포가 성공했습니다(2026-10-09 14:10 KST).
- 운영 화면은 사용자가 확인했습니다.

**된 것**
- 설정 › 계정 › 외부 에이전트의 「새 연결」 안내
  - 앱 카드 네 장(Claude 앱 · Claude Code · Codex · ChatGPT)으로 앱을 고르고, 고른 앱의 단계만 번호 타임라인으로 보입니다.
  - 기본은 Claude 앱입니다.
- 명령은 옅은 블록 안에 복사 아이콘을 둡니다. 예외는 「잘 안 될 때」를 눌러야 펼쳐집니다.
- Claude Code 명령에 `--scope user` 가 들어갑니다.
  - 2단계는 「터미널에서 `claude` 를 실행하고 `/mcp` → heymoa → 인증」입니다.
- 카드 안에서 「에이전트」·「MCP」를 쓰지 않습니다. 개인 토큰 폼으로 가는 길은 그대로입니다.
- 검증
  - 컴포넌트 시험: 탭별 명령을 그대로 비교하고, 토큰·「에이전트」·「MCP」가 없음을 봅니다.
  - e2e: 기본 탭과 Claude Code 탭 전환을 봅니다.
  - 전체 관문: test:run 2,139, verify, e2e 92, OAuth e2e 4
  - codex 리뷰 2회 모두 지적이 없었습니다.
  - MSW 화면을 데스크톱과 375px 에서 확인했고, 운영 화면은 사용자가 확인했습니다.

**안 된 것**
- 모바일에서는 명령이 카드보다 길어 `--` 나 주소 끝에서 줄이 바뀝니다. 복사 버튼으로 통째로 복사되니 붙여 넣기에는 문제가 없습니다.

**설계와 달라진 것**
- 앱 고르기의 모양이 spec 의 탭 줄이 아니라 아이콘이 있는 카드 네 장입니다.
  - 탭 기능(키보드 이동, 한 번에 하나만 보임)은 그대로입니다.
  - 운영 화면을 본 사용자가 시안 셋 중 카드판을 골랐습니다.
- Claude Code 2단계에 「터미널에서 `claude` 를 실행하고」를 더했습니다. 데스크톱 앱의 Code 탭과 헷갈린다는 피드백 때문입니다.
```

#### 댓글 4ae9027e-3c72-440a-84c8-f8b8e70ca505

```json
{
  "id": "4ae9027e-3c72-440a-84c8-f8b8e70ca505",
  "attachments": [],
  "createdAt": "2026-10-09T04:45:19.432Z",
  "updatedAt": "2026-10-09T04:45:19.404Z",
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
착수합니다. spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-1031/spec.md` @ `afe5e8b`

- 순서:
  1. `agent-oauth-guide.tsx` 를 앱 고르기 탭과 번호 단계로 바꾸고, 컴포넌트 시험을 탭별 비교로 바꿉니다.
  2. e2e 에서 기본 탭과 Claude Code 탭을 봅니다.
  3. MSW 화면에서 네 탭과 좁은 폭을 확인합니다.
- 브랜치: web `pro-54/외부-에이전트-연결`(`dev` `50c6c90` 에서 새로) 아래 `feat/app-1031/agent-guide-tabs`
- plan: 이 브랜치의 `docs/issues/APP-1031-agent-guide-tabs/plan.md`
```

#### 댓글 87aba6a2-1ce2-4336-9faf-0c8cef472230

```json
{
  "id": "87aba6a2-1ce2-4336-9faf-0c8cef472230",
  "attachments": [],
  "createdAt": "2026-10-09T04:42:18.660Z",
  "updatedAt": "2026-10-09T04:42:18.550Z",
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
설계를 정했습니다. spec: [docs#200](https://github.com/team-minswon/docs/pull/200) — `projects/PRO-54-외부-에이전트-연결/spec/APP-1031/spec.md`

**정한 것**
- 「새 연결」 안내 카드를 「어떤 앱에서 쓰시나요?」 탭(Claude 앱·claude.ai / Claude Code / Codex / ChatGPT)으로 바꿉니다. 고른 앱의 번호 단계만 보이고, 기본 탭은 Claude 앱·claude.ai 입니다.
- 예외(이미 있음, 브라우저가 안 열림)는 탭마다 「잘 안 될 때」 안에 접습니다.
- Claude Code 기본 명령에 `--scope user` 를 넣습니다.
- 카드 안에서 「에이전트」·「MCP」라는 말을 쓰지 않고, 끝에 「연결되면 아래 목록에 나타나고 여기서 끊을 수 있다」를 둡니다.

**일부러 안 하는 것**
- 연결 방식·server·개인 토큰 폼 변경
- 자세한 도움말 문서(APP-1025)
- 클라이언트에서 지울 때 HeyMoa 연결도 끊기게 하기 — Claude Code `mcp remove`·Codex·claude.ai 가 회수 요청을 보내지 않습니다.

결정은 운영 화면을 본 사용자 피드백과 한 화면 시안으로 확인했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1031",
  "uuid": "fd8affa8-93a6-494f-ad2f-261d839f48d9",
  "title": "외부 에이전트 연결 안내 카드의 앱별 단계 개편 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1031/외부-에이전트-연결-안내-카드의-앱별-단계-개편-web",
  "gitBranchName": "feature/app-1031-외부-에이전트-연결-안내-카드의-앱별-단계-개편-web",
  "createdAt": "2026-10-09T04:38:24.029Z",
  "updatedAt": "2026-10-09T05:50:56.198Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T04:43:14.413Z",
  "startedAt": "2026-10-09T04:42:15.679Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "ead6d1fd-d709-4d64-ba2e-b91bd1b0457c",
      "title": "[APP-1031] 외부 에이전트 연결 안내 카드의 앱별 단계 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/200"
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
      "startedAt": "2026-10-09T04:38:24.029Z",
      "endedAt": "2026-10-09T04:42:15.679Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T04:42:15.679Z",
      "endedAt": "2026-10-09T04:43:14.413Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T04:43:14.413Z",
      "endedAt": "2026-10-09T04:43:23.664Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-09T04:43:23.664Z",
      "endedAt": "2026-10-09T04:45:18.309Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T04:45:18.309Z",
      "endedAt": "2026-10-09T05:10:49.965Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T05:10:49.965Z",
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
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-933",
        "title": "운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)"
      },
      {
        "id": "APP-1040",
        "title": "외부 에이전트 동의·초대 화면의 옛 머리글과 설정 메뉴 이름 정리 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

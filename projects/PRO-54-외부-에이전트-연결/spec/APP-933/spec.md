# 외부 에이전트 「새 연결」이 설정값 없이 늘 OAuth 안내를 열고, 개인 토큰은 브라우저 없는 환경용 갈래로만 남는다

- 이슈: [APP-933](https://linear.app/minswon/issue/APP-933) — 선행 [APP-932](https://linear.app/minswon/issue/APP-932)(server 운영 OAuth 켜기) · [APP-941](https://linear.app/minswon/issue/APP-941)(관리자 통제 web) · 관련 [APP-889](https://linear.app/minswon/issue/APP-889)(설정값 갈래를 만든 이슈)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」, 「정한 것」 6
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ 226b252` · heymoa-web `dev @ c647378`(운영 `main` 과 같음) · 운영 `https://api.heymoa.app` 의 OAuth 메타데이터

## 무엇이 문제인가

외부 에이전트(Claude Code·Codex CLI·claude.ai 처럼 HeyMoa 를 MCP 로 읽는 AI)를 연결하는 길은 둘이다. 개인 토큰을 발급해 에이전트 설정에 옮겨 적는 길과, 에이전트에 MCP 주소만 등록하고 브라우저에서 허락하는 OAuth 길이다. PRD 「정한 것」 6 은 안내의 기본을 OAuth 로 두고 개인 토큰은 브라우저로 허락할 수 없는 환경용으로 남기기로 했다.

APP-889 는 운영 순서 때문에 OAuth 안내를 web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 뒤에 두었다. server 가 OAuth 를 켜기 전에 안내가 먼저 켜지면 사용자를 꺼진 인가 서버로 보내기 때문이다. 지금 상태는 다음과 같다.

| 무엇 | 지금 |
|---|---|
| 운영 server OAuth | 켜져 있다. APP-932 가 켰고, `https://api.heymoa.app/.well-known/oauth-authorization-server` 가 200 이며 보호 리소스 메타데이터의 `authorization_servers` 가 `https://api.heymoa.app` 이다(이 spec 을 쓰며 확인) |
| 안내 명령의 운영 연결 | APP-932 운영 확인에서 Claude Code(`claude mcp add --transport http heymoa https://api.heymoa.app/mcp` 뒤 `/mcp` 인증)와 Codex(`codex mcp add heymoa --url …` 뒤 OAuth 로그인)가 인증까지 성공했다. 안내 카드가 보이는 명령과 같다 |
| 운영 web 설정값 | 켜지지 않았다. 「새 연결」은 개인 토큰 폼을 바로 연다 |
| 설정값이 가르는 것 | `components/settings/agent-connections-settings.tsx` 한 곳의 두 자리 — 「새 연결」이 OAuth 안내 카드를 여는지 개인 토큰 폼을 여는지, 빈 목록 아래 한 줄 문구 |
| 설정값이 퍼진 곳 | 위 컴포넌트, 그 컴포넌트 시험 다섯 곳(값을 켜고 끄며 두 갈래를 각각 그린다), `.env.example` 의 값과 주석 |
| 개인 토큰으로 가는 다른 길 | OAuth 안내 카드 아래 「브라우저 없는 환경(CI·서버에서 도는 에이전트)이면 개인 토큰 만들기」가 이미 있고, 누르면 같은 폼이 열린다 |
| 토큰을 만드는 e2e | `e2e/agent-connections.spec.ts` 두 곳과 `e2e/workspace-agent-access.spec.ts` 한 곳이 「새 연결」을 누른 뒤 바로 폼을 채운다. MSW e2e 는 설정값을 넣지 않아 꺼짐 갈래를 지난다 |

Vercel 운영 환경에 이 값이 들어간 적이 있는지는 확인하지 못했다. 넣은 적이 없다고 보고 진행한다(아래 「어떻게 실패하나」).

## 이렇게 만든다

설정값과 꺼짐 갈래를 코드에서 지운다. 운영 켜기는 이 변경을 `main` 에 올리는 배포 한 번이다. Vercel 환경 설정은 건드리지 않는다.

- **「새 연결」**: 누르면 늘 OAuth 안내 카드가 열린다. 카드의 내용(MCP 주소 복사 칸, Claude Code·Codex CLI·claude.ai·ChatGPT 별 등록 방법, 「브라우저에서 HeyMoa 에 로그인하고 워크스페이스를 고르면 연결이 끝난다」 한 줄)은 APP-889 가 만든 그대로 둔다.
- **개인 토큰**: 카드 아래 「브라우저 없는 환경이면 개인 토큰 만들기」로만 연다. 폼(워크스페이스·이름 → 발급 → 붙여 넣을 명령)과 발급 방식은 바꾸지 않는다(PRD 「정한 것」 6). 꺼진 워크스페이스 잠금(APP-941)도 그대로다.
- **빈 목록 문구**: OAuth 쪽 문구 「「새 연결」의 주소를 에이전트에 등록하고 브라우저에서 허락하면 여기에 보입니다.」만 남긴다.
- **`.env.example`**: 설정값 줄과 그 주석을 지운다.
- **시험**
  - 컴포넌트 시험은 설정값을 갈아 끼우지 않는다. 안내 카드가 기본으로 열리고, 개인 토큰은 카드의 링크로만 연다는 것을 본다. 꺼짐 갈래 시험(「설정값이 꺼져 있으면 새 연결이 개인 토큰 폼이다」)은 지운다.
  - e2e 에서 토큰을 만드는 세 곳은 「새 연결」 뒤 「개인 토큰 만들기」를 누른다. 안내 카드가 기본으로 열리는지 한 번 본다.

```mermaid
flowchart LR
    A["「새 연결」"] --> B["OAuth 안내 카드<br/>MCP 주소 · 에이전트별 등록"]
    B -- "브라우저 없는 환경이면" --> C["개인 토큰 폼<br/>(바뀌지 않음)"]
    B -- "등록 뒤 브라우저에서 허락" --> D["동의 화면 → 연결 목록"]
```

**운영 확인**은 배포 뒤 사용자가 운영 설정 › 계정 › 외부 에이전트에서 한다. 운영 로그인이 필요해 하네스가 대신하지 않는다.
- 「새 연결」을 누르면 안내 카드와 주소 `https://api.heymoa.app/mcp` 가 보인다.
- 「개인 토큰 만들기」를 누르면 폼이 열린다.
- 안내 명령으로 실제 연결하는 확인은 다시 하지 않는다. APP-932 가 같은 명령으로 운영에서 확인했고, 이번 변경은 어느 갈래를 먼저 여는지만 바꾼다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 이슈 본문대로 두 번에 나눈다 — Vercel 운영에 `enabled` 를 넣어 재배포하고, 확인한 뒤 설정값을 지우는 커밋을 따로 낸다 | 배포가 두 번이고 Vercel 환경 설정 변경은 사용자 몫이며, 정리할 시점을 다시 잡아야 한다. 이 값이 지키던 것(server OAuth 가 켜지기 전 안내가 먼저 켜짐)은 APP-932 로 이미 풀렸다. `NEXT_PUBLIC_` 값이라 환경값으로 끄는 것도 재배포가 필요해, 커밋을 되돌리는 것과 걸리는 시간이 비슷하다 |
| 설정값을 남기고 기본만 켜짐으로 바꾼다 | 끄는 갈래가 계속 남아 시험이 두 갈래를 그리고, 이슈가 정한 「안내 한 갈래」가 되지 않는다. 끌 이유는 server OAuth 를 끄는 경우뿐인데 그때는 web 커밋도 함께 되돌린다(아래) |
| 개인 토큰 폼을 「새 연결」 옆 버튼으로 따로 둔다 | 기본을 OAuth 로 두는 PRD 결정과 어긋나고, 안내 카드에 이미 같은 길이 있다 |
| 운영에서 안내 명령으로 다시 연결해 확인한다 | 사용자 계정에 운영 연결이 또 생겨 회수해야 한다. 같은 명령은 APP-932 에서 확인됐고, 이번 변경은 명령을 바꾸지 않는다 |

## 범위 밖

- 개인 토큰 발급 방식과 폼 — PRD 「정한 것」 6. 그대로 둔다
- 안내 카드의 문구·에이전트 목록 — APP-889 가 정했다. 바꿀 일이 생기면 새 이슈로 한다
- server OAuth 설정 — APP-932 의 몫이다
- Vercel 운영 환경값 정리 — 이 값을 넣은 적이 있다면 배포 뒤 사용자가 지운다. 코드가 더는 읽지 않아 남아도 동작은 같다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 개인 토큰으로 가는 길이 사라짐 | 컴포넌트 시험(카드의 링크로 폼이 열림), e2e(토큰 만들기 세 곳이 링크를 지남) | CI·서버 에이전트를 쓰는 사람이 연결을 못 만든다 | web 을 고쳐 다시 배포한다 |
| 운영 server OAuth 가 다시 꺼짐(APP-932 의 끄기 커밋 `3fdd53a7` 같은 되돌림) | `api.heymoa.app` 의 인가 서버 메타데이터가 404 가 되고, 안내 명령의 인증이 실패한다 | 안내를 따라 한 사람이 연결을 못 만든다. 개인 토큰 길은 그대로다 | server 를 끌 때 이 web 커밋도 함께 되돌려 재배포한다. 이 결합은 설정값이 있던 때와 달리 환경값만으로 풀 수 없다 — 사용자가 이 대가를 받아들였다 |
| Vercel 운영에 옛 값 `disabled` 가 남아 있음 | 동작으로는 드러나지 않는다(코드가 읽지 않는다) | 없음. 설정 목록에 쓰지 않는 값이 남는다 | 배포 뒤 사용자가 Vercel 에서 지운다 |
| 운영 배포 뒤 안내 카드가 안 보임 | 사용자의 운영 화면 확인 | 운영이 이전과 같다(개인 토큰 폼) | `main` 커밋을 되돌리거나 고쳐 다시 배포한다 |

되돌릴 수 없는 지점은 없다. 저장되는 데이터가 바뀌지 않고, 화면이 어느 갈래를 먼저 여는지만 바뀐다. MSW 로 도는 `dev` Preview 도 같은 순간부터 안내를 기본으로 보인다.

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] 「새 연결」이 늘 OAuth 안내 카드를 열고, 개인 토큰 폼은 카드의 「개인 토큰 만들기」로만 열린다(컴포넌트 시험·e2e)
- [ ] 코드와 `.env.example` 에 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 가 남지 않는다(`grep` 결과 0)
- [ ] `pnpm test:run && pnpm verify` 와 `pnpm test:e2e` 가 통과한다
- [ ] 운영 배포 뒤 운영 설정 › 계정 › 외부 에이전트의 「새 연결」이 안내 카드와 `https://api.heymoa.app/mcp` 를 보이고, 「개인 토큰 만들기」가 폼을 연다(사용자 확인)

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

운영의 설정 › 계정 › 외부 에이전트 화면이 토큰을 복사하지 않는 OAuth 안내를 기본으로 보이고, 개인 토큰은 브라우저 없는 환경용으로 남는다. 안내 코드는 한 갈래만 남는다.

## 왜 필요한가

<issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/외부-에이전트-연결-화면의-oauth-연결-목록과-안내-전환-web">APP-889</issue> 는 운영 순서 때문에 OAuth 안내를 web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE`(기본 꺼짐) 뒤에 두었다. server OAuth(<issue id="a463b8bd-a1d9-49a4-a7c3-7b94dc3e9a52" href="https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server">APP-932</issue>)가 운영에서 켜진 뒤에야 안내를 켤 수 있고, 켜고 나면 꺼짐 갈래(개인 토큰이 기본인 안내)는 필요 없다.

## 하는 것

- [ ] web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 와 꺼짐 갈래를 코드에서 지운다. 「새 연결」은 늘 OAuth 안내 카드를 열고, 개인 토큰 폼은 카드의 「브라우저 없는 환경이면 개인 토큰 만들기」로만 연다. `.env.example` 에서도 설정값을 지운다
- [ ] 이 변경을 `main` 에 올리는 배포 한 번으로 운영 안내를 켠다. Vercel 환경 설정은 건드리지 않는다(spec 「무엇을 포기했나」)
- [ ] 운영 설정 화면에서 「새 연결」이 안내 카드와 `https://api.heymoa.app/mcp` 를 보이고, 「개인 토큰 만들기」가 폼을 여는지 확인한다. 안내 명령의 실제 연결은 <issue id="a463b8bd-a1d9-49a4-a7c3-7b94dc3e9a52" href="https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server">APP-932</issue> 에서 확인했다

## 안 하는 것

* server OAuth 켜기와 운영 연결 확인 — <issue id="a463b8bd-a1d9-49a4-a7c3-7b94dc3e9a52" href="https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server">APP-932</issue>
* 개인 토큰 발급 방식 변경 — PRD 「정한 것」 6

## 완료 기준

- [ ] 「새 연결」이 늘 OAuth 안내 카드를 열고 개인 토큰 폼은 카드의 링크로만 열린다(컴포넌트 시험·e2e)
- [ ] 코드와 `.env.example` 에 설정값이 남지 않고 `pnpm test:run && pnpm verify`·`pnpm test:e2e` 가 통과한다
- [ ] 운영 배포 뒤 운영 설정 화면이 안내 카드를 기본으로 보인다(사용자 확인)

## 의존 관계

* 선행: <issue id="a463b8bd-a1d9-49a4-a7c3-7b94dc3e9a52" href="https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server">APP-932</issue>
* 후속: 없음

## 관련 문서

* spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-933/spec.md` (docs#198)
* <issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/%EC%99%B8%EB%B6%80-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8-%EC%97%B0%EA%B2%B0-%ED%99%94%EB%A9%B4%EC%9D%98-oauth-%EC%97%B0%EA%B2%B0-%EB%AA%A9%EB%A1%9D%EA%B3%BC-%EC%95%88%EB%82%B4-%EC%A0%84%ED%99%98-web">APP-889</issue> spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-889/spec.md` — 「안내 — web 설정값으로 바꾼다」, 「운영 순서」
```

### Linear 댓글 원문

#### 댓글 02cb9e8b-cd69-4ff5-8ed8-ddf22fd3d27f

```json
{
  "id": "02cb9e8b-cd69-4ff5-8ed8-ddf22fd3d27f",
  "attachments": [],
  "createdAt": "2026-10-08T18:18:32.852Z",
  "updatedAt": "2026-10-09T05:16:56.076Z",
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
머지: [4e77bc0](https://github.com/team-minswon/heymoa-web/commit/4e77bc0fadb25d1138bee911776f2d7b8ad582d9)
- web `dev`: PRO `pro-54/외부-에이전트-연결` 에 squash 한 뒤 fast-forward 했습니다.
- `main` 도 같은 커밋으로 fast-forward 했고, Vercel Production 배포가 성공했습니다(2026-10-09 03:17 KST).

**된 것**
- web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 와 꺼짐 갈래가 코드와 `.env.example` 에서 사라졌습니다(`grep` 결과 없음).
- 설정 › 계정 › 외부 에이전트의 「새 연결」은 늘 OAuth 안내 카드(MCP 주소·에이전트별 등록)를 엽니다.
- 개인 토큰 폼은 안내의 「브라우저 없는 환경이면 개인 토큰 만들기」로만 열립니다. 발급 방식은 그대로입니다.
- 운영 server OAuth 는 APP-932 로 켜져 있어, 이 배포가 곧 운영 안내 켜기입니다.
- 운영 화면에서 안내 카드가 기본으로 열리는 것을 사용자가 확인했습니다. 이 안내는 이후 [APP-1031](https://linear.app/minswon/issue/APP-1031) 에서 앱 카드 모양으로 다시 그렸습니다.
- 검증
  - 컴포넌트 시험(「새 연결」이 폼을 바로 열지 않음)
  - e2e: 안내 기본, 토큰은 안내 링크로
  - 전체 관문: test:run 2,136, verify, e2e 92, OAuth e2e 4
  - codex 리뷰 1회차 지적 없음
  - 로컬 MSW 화면 확인

**안 된 것**
- Vercel 운영 환경에 옛 값이 남아 있다면 지워야 합니다. 코드가 더는 읽지 않아 동작은 같습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 236c6284-8142-4248-9638-b4ada94ee96e

```json
{
  "id": "236c6284-8142-4248-9638-b4ada94ee96e",
  "attachments": [],
  "createdAt": "2026-10-08T18:10:55.674Z",
  "updatedAt": "2026-10-08T18:10:55.638Z",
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
리뷰·관문 기록입니다.

- codex 리뷰(`codex exec review --base pro-54/외부-에이전트-연결`, gpt-6.1-sol) 1회차에서 지적이 없었습니다.
- 마지막 관문
  - `pnpm test:run`(2,136)·`pnpm verify` 통과
  - `pnpm test:e2e` 92 통과
  - OAuth e2e 4 통과
- 우회한 것: `.next` 를 지운 직후 e2e 의 dev 서버가 120초 안에 뜨지 않았습니다.
  - 원인: Turbopack 이 Noto Serif KR 폰트 조각 수십 개를 한꺼번에 받다가 일부가 `fonts.gstatic.com` 연결 시간 초과로 실패했습니다. 코드와는 무관합니다.
  - 우회: 같은 설정의 dev 서버를 3100 에 먼저 띄워 폰트를 받아 둔 뒤, e2e 가 그 서버를 재사용하게 했습니다.
- 로컬 MSW 화면 확인
  - 「새 연결」을 누르면 OAuth 안내 카드가 열립니다.
  - 「개인 토큰 만들기」를 누르면 기존 토큰 폼이 열립니다.
  - 콘솔 오류는 없었습니다.
```

#### 댓글 d9cddbad-1f72-40da-8af9-d25025c6868d

```json
{
  "id": "d9cddbad-1f72-40da-8af9-d25025c6868d",
  "attachments": [],
  "createdAt": "2026-10-08T17:59:08.192Z",
  "updatedAt": "2026-10-08T17:59:08.173Z",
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
착수합니다. spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-933/spec.md` @ `f73084f`

- 순서:
  1. `agent-connections-settings.tsx` 의 설정값·꺼짐 갈래와 `.env.example` 줄을 지우고, 컴포넌트 시험을 한 갈래로 정리합니다.
  2. 토큰을 만드는 e2e 세 곳이 「개인 토큰 만들기」를 거치게 합니다.
  3. MSW dev 서버에서 화면을 확인합니다.
- 브랜치: web `pro-54/외부-에이전트-연결`(= `dev` `c647378`) 아래 `feat/app-933/oauth-guide-default`
- plan: 이 브랜치의 `docs/issues/APP-933-oauth-guide-default/plan.md`
```

#### 댓글 7c43c041-5db8-42c6-9c8d-126d758bd409

```json
{
  "id": "7c43c041-5db8-42c6-9c8d-126d758bd409",
  "attachments": [],
  "createdAt": "2026-10-08T17:54:58.378Z",
  "updatedAt": "2026-10-08T17:54:58.343Z",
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
설계를 정했습니다. spec: [docs#198](https://github.com/team-minswon/docs/pull/198) — `projects/PRO-54-외부-에이전트-연결/spec/APP-933/spec.md`

**정한 것**
- 켜기와 정리를 한 번에 합니다. web 설정값 `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 와 꺼짐 갈래를 코드에서 지우고, `main` 배포 한 번으로 운영 안내를 켭니다. Vercel 환경 설정은 건드리지 않습니다.
  - 이 값이 막던 위험(server OAuth 보다 안내가 먼저 켜지는 것)은 APP-932 로 풀렸습니다.
  - 운영 `api.heymoa.app` 의 OAuth 메타데이터가 켜져 있음을 확인했습니다.
- 「새 연결」은 늘 OAuth 안내 카드를 엽니다. 개인 토큰 폼은 카드의 「개인 토큰 만들기」로만 엽니다(발급 방식은 그대로입니다).
- 운영 확인은 화면만 합니다. 「새 연결」이 안내 카드와 `https://api.heymoa.app/mcp` 를 보이는지, 「개인 토큰 만들기」가 폼을 여는지 봅니다.
  - 안내 명령의 실제 연결은 APP-932 에서 같은 명령으로 확인했습니다.

**일부러 안 하는 것**
- 이슈 본문의 두 단계(Vercel 값 켜기 → 재배포 → 정리 커밋)는 하지 않습니다.
- 안내 카드 문구와 개인 토큰 폼은 바꾸지 않습니다.
- Vercel 에 옛 값이 남아 있으면 배포 뒤 지웁니다. 코드가 더는 읽지 않습니다.

**받아들인 위험**
- 운영 server OAuth 를 다시 끄면 이 web 커밋도 함께 되돌려 재배포해야 합니다.

본문의 「하는 것」·「완료 기준」은 spec 병합 뒤 이 결정에 맞게 고치겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-933",
  "uuid": "4018f3c0-9121-4c23-aaf6-6d96807329f1",
  "title": "운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web",
  "gitBranchName": "feature/app-933-운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web",
  "createdAt": "2026-10-06T13:08:02.324Z",
  "updatedAt": "2026-10-09T05:16:56.076Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T17:55:51.117Z",
  "startedAt": "2026-10-08T17:54:43.650Z",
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
      "id": "0bb50459-81d9-4e97-89d3-cb09aa84acd8",
      "title": "[APP-933] 외부 에이전트 연결 안내를 OAuth 한 갈래로 정리하는 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/198"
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
      "startedAt": "2026-10-06T13:08:02.324Z",
      "endedAt": "2026-10-08T17:54:43.650Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T17:54:43.650Z",
      "endedAt": "2026-10-08T17:54:57.213Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-08T17:54:57.213Z",
      "endedAt": "2026-10-08T17:55:51.117Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T17:55:51.117Z",
      "endedAt": "2026-10-08T17:56:18.613Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-08T17:56:18.613Z",
      "endedAt": "2026-10-08T17:59:06.523Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T17:59:06.523Z",
      "endedAt": "2026-10-08T18:18:34.280Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T18:18:34.280Z",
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
    "blockedBy": [
      {
        "id": "APP-941",
        "title": "워크스페이스 외부 에이전트 관리 화면과 막힘 표시 (web)"
      },
      {
        "id": "APP-932",
        "title": "운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-889",
        "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)"
      },
      {
        "id": "APP-1031",
        "title": "외부 에이전트 연결 안내 카드의 앱별 단계 개편 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

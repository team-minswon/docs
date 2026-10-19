# 동의·초대 화면은 메뉴 없이 HeyMoa 카드만 보이고, 설정의 두 연결 메뉴는 「MCP 관리」·「내 MCP 연결」로 갈린다

- 이슈: [APP-1040](https://linear.app/minswon/issue/APP-1040) — 관련 [APP-941](https://linear.app/minswon/issue/APP-941)(워크스페이스 관리 화면) · [APP-1031](https://linear.app/minswon/issue/APP-1031)(연결 안내 카드)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ c555a24` · heymoa-web `dev @ 1e754b7`

## 무엇이 문제인가

외부 에이전트 연결은 Claude·Codex·ChatGPT 같은 AI 앱이 HeyMoa 를 MCP(앱이 외부 서비스를 읽는 표준 연결 방식)로 읽게 하는 기능이다. 사용자가 앱에서 HeyMoa 를 추가하면 브라우저에 HeyMoa 동의 화면(`/oauth/consent`)이 열리고, 사용자는 워크스페이스를 골라 허락한다. 연결은 설정에서 보고 끊는다. 운영 화면을 본 사용자가 아래 셋을 짚었다.

**1. 동의·초대 화면 위아래가 옛 랜딩이다.** 화면마다 어떤 머리글·발을 세울지는 루트 레이아웃의 `NavbarGate`·`FooterGate` 가 `lib/routes/app-route.ts` 의 경로 규칙으로 정한다.

| 경로 | 머리글·발 |
|---|---|
| `/auth/callback`, `/mock-review`, `/w/*` | 없음(제품 셸이 따로 가짐) |
| `/`, `/terms`, `/privacy`, `/download` | 랜딩 상단 바·랜딩 푸터(APP-931·934 로 바뀐 새 판) |
| 그 밖 — `/oauth/authorize`, `/oauth/consent`, `/invite`, `/mock-oauth`, `/settings/integrations` | 옛 마케팅 `Navbar`(화면 위에 떠 있는 알약, 「회의 정리·근거 확인」 메뉴, 「로그아웃」, 「대시보드로 이동」)와 옛 `Footer` |

그래서 AI 앱에서 넘어온 사용자가 연결 도중 HeyMoa 의 옛 마케팅 메뉴를 보고, 누르면 동의 흐름 밖으로 나간다. 같은 카드 틀(`components/layout/centered-card.tsx`)을 쓰는 초대 화면도 같다.

**2. 동의 카드가 작고 무엇에 연결하는지 드러나지 않는다.** 카드 폭은 420px, 설명 14px, 안내 상자 12px, 버튼 높이 32px 이다. 카드 머리 표시는 일반 로봇 아이콘이라 HeyMoa 화면이라는 표시가 없다. 제목에는 요청한 앱 이름(`clientName`, 예: Claude)이 온다. 앱마다 화면이 따로 있지 않다.

**3. 설정에 「외부 에이전트」 메뉴가 둘이다.** `components/settings/settings-dialog.tsx` 의 워크스페이스 그룹(APP-941 — 허용 스위치, 관리자가 보는 연결 목록과 끊기)과 계정 그룹(APP-804 — 내가 만든 연결)이 같은 이름이다. 워크스페이스 쪽 설명은 「팀이 외부 에이전트 연결을 허용할지 정하고 열린 연결을 관리합니다.」이고, 계정 쪽 설명은 「Claude Code·Codex CLI 같은 에이전트가…」라 claude.ai·ChatGPT 연결(APP-889 이후)을 말하지 않는다.

다른 서비스가 같은 두 메뉴를 부르는 이름(2026년 10월 각 도움말에서 확인):

| 서비스 | 팀(관리자) 쪽 | 개인 쪽 |
|---|---|---|
| Notion | 설정 › 연결 › 「권한」 탭의 「멤버가 연결할 수 있는 AI 앱 제한」 | 「내 연결」 |
| GitHub | Third-party Access › OAuth app policy | Applications › Authorized OAuth Apps |
| Google | 보안 › API 관리 › 앱 액세스 제어 | 「내 계정에 액세스할 수 있는 서드 파티 앱」 |
| Slack | Manage apps › Require App Approval | — |

공통점은 두 메뉴에 같은 낱말을 쓰고 누구 것인지(관리·정책 / 내)로 가른다는 것이다.

## 이렇게 만든다

연결 방식·server·계약은 바꾸지 않는다. 화면의 틀과 문구만 바꾼다. 아래 결정은 사용자가 시안 셋(랜딩 머리글 / 로고만 / 로고만 + 랜딩 색)과 이름 후보를 비교해 고른 것이다.

**동의·초대 화면의 틀**
- 경로 규칙에 `isFocusChromeRoute`(`/invite`, `/oauth/*`)를 더한다. 두 게이트가 이 규칙 하나를 같이 본다.
- 이 경로의 머리글은 메뉴 없이 HeyMoa 로고(링크 아님)와 로그인했을 때의 「로그아웃」만 둔다. 로그아웃은 초대가 다른 이메일 계정용이거나 다른 계정으로 로그인돼 있을 때 계정을 바꿀 유일한 길이라 남긴다. 발은 「이용약관 · 개인정보 처리방침」 링크만 둔다. 둘 다 `components/layout/focus-chrome.tsx` 에 둔다.
- 머리글이 화면 위에 떠 있지 않고 흐름 안에 서므로, `app/oauth/layout.tsx` 와 초대 화면은 화면 전체 높이 대신 머리글과 발 사이를 채워 카드를 가운데 둔다.

**동의 카드**
- 머리 표시를 HeyMoa 로고로 바꾼다. 요청한 앱 이름은 지금처럼 제목이 말한다. 같은 흐름의 로그인 카드도 같다. 오류 카드(「연결을 이어갈 수 없습니다」)는 경고 아이콘을 둔다.
- 크기를 한 단계 키운다. 카드 폭 480px, 제목 24px, 설명·「돌아갈 곳·권한」·「맡길 워크스페이스」 16px, 안내 상자 14px, 워크스페이스 선택칸 높이 44px, 거절·허락 버튼 높이 40px. 카드 틀이 같은 초대 화면도 같은 크기로 맞춘다.
- 좁은 화면에서 낱말 중간에 줄이 꺾이지 않게 한글은 낱말 단위로 넘긴다. 긴 주소만 아무 데서나 꺾인다.
- 카드 문구의 「이 에이전트가」를 「이 앱이」로 바꾼다. 안내 상자와 로그인 카드의 「에이전트」도 「앱」으로 맞춘다.

**설정 이름**
- 워크스페이스 그룹 「MCP 관리」, 계정 그룹 「내 MCP 연결」. 메뉴와 화면 제목이 같다. 다른 서비스처럼 같은 낱말에 누구 것인지를 붙인다.
- 낱말을 「MCP」로 고른 까닭: 사용자가 연결하며 상대편에서 보는 말이 MCP 다 — claude.ai 사용자 지정 커넥터는 「원격 MCP 서버 URL」을 받고, ChatGPT 는 개발자 모드에서 MCP 를 켜고, Claude Code·Codex 명령은 `mcp add` 다.
- 「MCP」를 모르는 사람을 위해 제목 아래 설명은 쉬운 말로 쓴다.
  - 「MCP 관리」: 「팀원이 Claude·ChatGPT 같은 AI 앱에 이 워크스페이스를 연결해도 되는지 정합니다. 관리자는 연결된 앱을 보고 끊을 수 있습니다.」
  - 「내 MCP 연결」: 「Claude·ChatGPT 같은 AI 앱이 내가 맡긴 워크스페이스의 회의와 프로젝트를 읽을 수 있게 연결합니다.」
- 허용 스위치와 그 결과 문구를 같은 말로 맞춘다. 스위치 「MCP 연결 허용 — 팀원이 이 워크스페이스를 Claude·ChatGPT 같은 AI 앱에 맡길 수 있습니다.」, 끄기 확인창 「MCP 연결을 끌까요?」, 선택 상자의 「(MCP 꺼짐)」, 차단 안내 「관리자가 이 워크스페이스의 MCP 연결을 꺼 두었습니다.」, 끊긴 사유 「워크스페이스에서 MCP 연결을 막아 끊겼습니다.」
- 랜딩 「도구 연결」 구간의 설정 화면 그림(`components/heymoa/landing/safety.tsx`)은 실제 화면을 그린 것이라 제목·설명을 「내 MCP 연결」 화면과 같게 고친다.
- APP-1031 안내 카드 본문은 지금처럼 「MCP」라는 말을 쓰지 않는다. 화면 제목이 이름을 대고, 카드는 쉬운 말로 단계를 안내한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 동의 화면에 랜딩 상단 바·푸터를 그대로 세운다 | 경로 규칙 한 줄로 끝나지만, 메뉴 다섯과 「시작하기」가 있어 연결 도중 흐름 밖으로 나가는 길이 그대로 남는다 |
| 로고만 두고 바탕·버튼을 랜딩 색(연보라·보라)으로 칠한다 | 카드는 앱 화면의 일부인데 앱 안 다른 화면과 결이 달라진다 |
| 머리글에 로그아웃도 두지 않는다 | 다른 계정으로 로그인돼 있으면 바꿀 길이 없다. 초대 화면은 「초대받은 계정으로 다시 로그인해 주세요」를 안내한다 |
| 「AI 앱 관리 / 내 AI 앱 연결」 | 처음 고른 이름이다. 「AI 앱」은 뜻이 넓어 HeyMoa 안의 「내 에이전트」(HeyMoa 의 AI)와 겹쳐 읽히고, 상대편 앱에서 보는 말과 다르다 |
| 「연결 / 내 연결」(Notion 식) | 바로 위 「연동」(Linear·GitHub, HeyMoa 가 나가는 연결)과 나란히 서서 둘이 갈리지 않는다 |
| 「외부 에이전트 관리 / 내 외부 에이전트」 | 바뀌는 곳은 가장 적지만 「외부 에이전트」라는 말 자체가 사용자에게 낯설다는 피드백이 이어졌다(APP-1031) |
| 「에이전트」가 나오는 화면 문구를 모두 이번에 바꾼다 | 「내 MCP 연결」 화면 안쪽(빈 목록·끊기 확인·사용 내역)까지 넓어진다. 사용자가 이번에는 메뉴·제목·스위치·동의 문구까지만 정했다 |

## 범위 밖

- 연결 방식·server·MCP 도구·계약
- `/mock-oauth`·`/settings/integrations` 의 옛 머리글 — 목 전용 화면과 연동에서 돌아오는 자리라 이번 흐름과 다르다
- 「내 MCP 연결」 화면 안쪽의 「에이전트」 문구 — 빈 목록 「아직 연결한 에이전트가 없습니다」, 끊기 확인 「이 토큰을 쓰는 에이전트는…」, 사용 내역 「이 연결로 에이전트가 부른 도구가 없습니다」
- server 가 주는 문구 — 「연결 요청을 찾을 수 없습니다. 에이전트에서 다시 연결해 주세요.」 등. web 이 따로 만들지 않는다
- 랜딩의 다른 문구(「외부 에이전트 연결」 구간 이름 등)와 docs 의 제품 용어 「외부 에이전트」 — 제품 정의의 용어는 그대로 두고 화면 이름만 바꾼다
- 설정 창 「내 MCP 연결」의 토큰 폼에 나오는 안내 상자 크기 — 동의 화면만 키운다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 동의·초대 화면에 옛 Navbar 나 머리글 둘이 섞여 나옴 | 경로 규칙 시험(`/invite`·`/oauth/consent`·`/oauth/authorize` 는 참, `/`·`/terms`·`/oauth`·`/w/*` 는 거짓), 머리글 컴포넌트 시험 | 흐름 밖으로 나가는 메뉴가 다시 보인다 | web 수정 후 재배포 |
| 로그인한 사람에게 로그아웃이 안 보임 | 머리글 컴포넌트 시험(로그인 → 로그아웃 있음, 로그인 전 → 없음) | 다른 계정으로 바꿀 수 없다 | web 수정 |
| 이름을 바꾼 메뉴로 각 화면이 안 열림 | 설정 창 컴포넌트 시험, e2e `agent-connections`·`workspace-agent-access` | 연결을 보거나 끊을 수 없다 | web 수정 |
| 동의 흐름이 깨짐 | OAuth e2e(`playwright.oauth.config.ts` — 로그인 카드, 동의 화면, 프레임 금지) | 연결을 만들 수 없다 | web 수정 |
| 「MCP」라는 말을 몰라 메뉴를 못 찾음 | 사용자 문의 | 연결을 끊을 곳을 못 찾는다 | 제목 아래 설명이 쉬운 말로 푼다. 문의가 이어지면 이름을 다시 정한다 |

되돌릴 수 없는 지점은 없다. 화면 틀과 문구만 바뀌고 저장되는 데이터가 없다.

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] `/oauth/consent`·`/oauth/authorize`·`/invite` 에 마케팅 메뉴가 없고 HeyMoa 로고·「로그아웃」(로그인했을 때)·「이용약관 · 개인정보 처리방침」만 있다(컴포넌트 시험)
- [ ] 동의·로그인 카드의 머리 표시가 HeyMoa 로고다
- [ ] 설정의 두 메뉴가 「MCP 관리」·「내 MCP 연결」이고 각 화면을 연다(컴포넌트 시험·e2e)
- [ ] 허용 스위치가 「MCP 연결 허용」이고, 끄면 내 연결의 끊긴 사유와 선택 상자에 MCP 문구가 보인다(e2e)
- [ ] `pnpm test:run && pnpm verify`·`pnpm test:e2e`·OAuth e2e 가 통과한다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1040/외부-에이전트-동의초대-화면의-옛-머리글과-설정-메뉴-이름-정리-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

Claude·Codex·ChatGPT 에서 HeyMoa 를 연결할 때 열리는 동의 화면과 초대 화면이 지금 HeyMoa 화면처럼 보이고 메뉴 없이 카드에만 집중된다. 설정에서는 팀이 관리하는 메뉴와 내 연결 메뉴가 이름만 보고 갈린다.

## 왜 필요한가

* **동의·초대 화면이 옛 랜딩 머리글을 쓴다** — `/oauth/consent`·`/invite` 위에 옛 마케팅 Navbar(떠 있는 알약, 「회의 정리·근거 확인」, 「대시보드로 이동」)와 옛 푸터가 붙는다. <issue id="9d8e6266-0184-4d09-a8a0-664eb9361263" href="https://linear.app/minswon/issue/APP-931/랜딩을-회의-종류별-카드판새-시안으로-바꾸기-web">APP-931</issue>·934 로 랜딩·약관이 새 상단 바로 바뀐 뒤 이 화면만 남았다. 연결 도중 메뉴를 누르면 흐름 밖으로 나간다.
* **설정에 「외부 에이전트」가 둘이다** — 워크스페이스 그룹(<issue id="fb23469f-a6d0-4c2f-958f-82446e0f5484" href="https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web">APP-941</issue>, 허용 스위치·관리자 목록)과 계정 그룹(<issue id="418d930e-f5ab-4879-966b-6c6470a16866" href="https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web">APP-804</issue>, 내 연결)이 같은 이름이라 어느 쪽인지 메뉴만 보고 알 수 없다.
* **워크스페이스 쪽 설명이 어렵다** — 「팀이 외부 에이전트 연결을 허용할지 정하고 열린 연결을 관리합니다.」
* **동의 카드가 작고 일반 로봇 아이콘을 쓴다** — 무엇에 연결하는지(HeyMoa)가 카드에서 드러나지 않는다.

## 하는 것

- [ ] `/oauth/*`·`/invite` 머리글을 메뉴 없이 HeyMoa 로고와 「로그아웃」만, 발을 「이용약관 · 개인정보 처리방침」만 두는 것으로 바꾼다(로그아웃은 다른 계정으로 바꿀 유일한 길이라 남긴다)
- [ ] 동의·로그인 카드의 로봇 아이콘을 HeyMoa 로고로, 카드와 글자·입력칸·버튼을 한 단계 키운다(초대 카드도 같은 틀이라 같이)
- [ ] 설정 메뉴와 화면 제목을 워크스페이스 「MCP 관리」, 계정 「내 MCP 연결」로 바꾸고, 제목 아래 설명은 「Claude·ChatGPT 같은 AI 앱」으로 풀어 쓴다
- [ ] 허용 스위치와 그에 따른 문구(꺼짐 표시·차단 안내·끊긴 사유)를 「MCP 연결」로, 동의 화면의 「이 에이전트가」를 「이 앱이」로 맞춘다

## 안 하는 것

* 연결 방식·server·계약 — 화면 문구와 틀만 바꾼다
* 「내 MCP 연결」 화면 안쪽의 나머지 「에이전트」 문구(빈 목록·끊기 확인·사용 내역) — 다음에 본다
* server 가 주는 오류 문구(「에이전트에서 다시 연결해 주세요」)

## 완료 기준

- [ ] `/oauth/consent`·`/invite` 에 마케팅 메뉴가 없고 로고·로그아웃·약관 링크만 있다(컴포넌트 시험)
- [ ] 설정의 두 메뉴가 「MCP 관리」·「내 MCP 연결」로 각 화면을 연다(컴포넌트 시험·e2e)
- [ ] `pnpm test:run && pnpm verify`·`pnpm test:e2e`·OAuth e2e 가 통과한다

## 의존 관계

* 선행: 없음
* 후속: 없음

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
* 이전 화면: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-941/spec.md`(관리 화면), `spec/APP-1031/spec.md`(안내 카드)
```

### Linear 댓글 원문

#### 댓글 b756e29a-2f28-4f06-bf11-da7bc22f11bb

```json
{
  "id": "b756e29a-2f28-4f06-bf11-da7bc22f11bb",
  "attachments": [],
  "createdAt": "2026-10-09T06:07:22.170Z",
  "updatedAt": "2026-10-09T06:07:22.156Z",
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
머지: [`2333505`](https://github.com/team-minswon/heymoa-web/commit/23335053270895dfb13df74577066603e6bb5b4c) — `dev`·`main`, Vercel Production 성공(15:06 KST)

**된 것**
- `/oauth/*`·`/invite` 에 옛 마케팅 Navbar·Footer 대신 HeyMoa 로고와 「로그아웃」만 있는 머리글, 「이용약관 · 개인정보 처리방침」 발이 섭니다. 운영 `/oauth/consent` 응답(200)에 약관 링크가 있고 「회의 정리」·「대시보드로 이동」이 없는 것을 확인했습니다.
- 동의·로그인 카드의 머리 표시가 HeyMoa 로고이고, 카드 폭 480·글자 16·선택칸 44·버튼 40 으로 커졌습니다. 같은 틀의 초대 카드도 같이 커졌습니다. MSW 화면(데스크톱·390px)에서 Claude·Codex 요청으로 확인했습니다.
- 설정 메뉴가 워크스페이스 「MCP 관리」, 계정 「내 MCP 연결」로 갈리고, 허용 스위치·꺼짐 표시·차단 안내·끊긴 사유가 「MCP 연결」로 바뀌었습니다(컴포넌트 시험·e2e).
- 검증: test:run 2,190 · verify · e2e 92 · OAuth e2e 4, codex 리뷰 1회(지적 없음)

**안 된 것**
- 로그인한 상태의 운영 동의 화면과 설정 화면은 사용자가 확인할 차례입니다.
- 「내 MCP 연결」 화면 안쪽의 「에이전트」 문구(빈 목록·끊기 확인·사용 내역)와 server 가 주는 「에이전트에서 다시 연결해 주세요」는 spec 「범위 밖」대로 남았습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 29cd1000-a33d-4232-a1b1-8a8cd9f33bc5

```json
{
  "id": "29cd1000-a33d-4232-a1b1-8a8cd9f33bc5",
  "attachments": [],
  "createdAt": "2026-10-09T05:56:48.340Z",
  "updatedAt": "2026-10-09T05:56:48.312Z",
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
착수합니다. spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-1040/spec.md` @ `3f7cd7b`

- 순서:
  1. 동의·초대 화면 틀 — 경로 규칙 `isFocusChromeRoute`, 로고·로그아웃 머리글과 약관 발
  2. 동의·로그인·초대 카드 — HeyMoa 로고, 한 단계 큰 글자·선택칸·버튼, 「이 앱이」
  3. 설정 이름·문구 — 「MCP 관리」·「내 MCP 연결」, 스위치·차단 문구, 랜딩 설정 그림
- 사용자와 로컬 목 화면으로 먼저 확인한 변경을 `feat/app-1040/focus-chrome-mcp-names`(← `pro-54/외부-에이전트-연결` ← `dev` `0377487`)로 옮깁니다.
- 마지막에 `pnpm test:run && pnpm verify`·`pnpm test:e2e`·OAuth e2e 와 codex 리뷰를 거쳐 dev·main 으로 넣습니다.
```

#### 댓글 5efe18a5-eda1-43c4-8812-6a1adfbd1a1a

```json
{
  "id": "5efe18a5-eda1-43c4-8812-6a1adfbd1a1a",
  "attachments": [],
  "createdAt": "2026-10-09T05:53:40.598Z",
  "updatedAt": "2026-10-09T05:53:40.536Z",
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
설계를 정했습니다. spec: [docs#203](https://github.com/team-minswon/docs/pull/203) — `projects/PRO-54-외부-에이전트-연결/spec/APP-1040/spec.md`

**정한 것**
- 동의(`/oauth/*`)·초대(`/invite`) 화면의 옛 마케팅 메뉴를 걷고, HeyMoa 로고와 「로그아웃」만 있는 머리글, 약관 링크만 있는 발을 둡니다. 로그아웃은 다른 계정으로 바꿀 유일한 길이라 남깁니다.
- 동의·로그인 카드의 머리 표시를 HeyMoa 로고로 바꾸고, 카드·글자·입력칸·버튼을 한 단계 키웁니다. 같은 틀의 초대 카드도 같이 키웁니다.
- 설정의 두 「외부 에이전트」 메뉴를 워크스페이스 「MCP 관리」, 계정 「내 MCP 연결」로 바꿉니다. 사용자가 상대편 앱(claude.ai 커넥터, ChatGPT 개발자 모드, `mcp add`)에서 보는 말과 맞춘 것이고, 제목 아래 설명은 「Claude·ChatGPT 같은 AI 앱」으로 풀어 씁니다.
- 허용 스위치와 그 결과 문구(꺼짐 표시·차단 안내·끊긴 사유)는 「MCP 연결」로, 동의 카드의 「이 에이전트가」는 「이 앱이」로 맞춥니다.

**일부러 안 하는 것**
- 연결 방식·server·계약 변경
- 「내 MCP 연결」 화면 안쪽에 남은 「에이전트」 문구(빈 목록·끊기 확인·사용 내역)
- server 가 주는 문구, docs 의 제품 용어 「외부 에이전트」
- `/mock-oauth`·`/settings/integrations` 의 옛 머리글

결정은 운영 화면을 본 사용자 피드백에서 시작해, 동의 화면 시안 셋과 이름 후보, 다른 서비스(Notion·GitHub·Google·Slack)의 이름을 비교해 확인했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1040",
  "uuid": "49610053-7cb1-4add-bdc2-46a630485de9",
  "title": "외부 에이전트 동의·초대 화면의 옛 머리글과 설정 메뉴 이름 정리 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1040/외부-에이전트-동의초대-화면의-옛-머리글과-설정-메뉴-이름-정리-web",
  "gitBranchName": "feature/app-1040-외부-에이전트-동의초대-화면의-옛-머리글과-설정-메뉴",
  "createdAt": "2026-10-09T05:50:55.417Z",
  "updatedAt": "2026-10-09T06:07:20.567Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T05:54:59.486Z",
  "startedAt": "2026-10-09T05:53:35.968Z",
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
      "id": "32c43775-410d-44f7-8545-97f2a8b2f56d",
      "title": "[APP-1040] 동의·초대 화면 머리글과 설정 MCP 메뉴 이름 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/203"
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
      "startedAt": "2026-10-09T05:50:55.417Z",
      "endedAt": "2026-10-09T05:53:35.968Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T05:53:35.968Z",
      "endedAt": "2026-10-09T05:54:59.486Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T05:54:59.486Z",
      "endedAt": "2026-10-09T05:55:26.048Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-09T05:55:26.048Z",
      "endedAt": "2026-10-09T05:56:46.282Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T05:56:46.282Z",
      "endedAt": "2026-10-09T06:07:20.560Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T06:07:20.560Z",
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
        "id": "APP-1031",
        "title": "외부 에이전트 연결 안내 카드의 앱별 단계 개편 (web)"
      },
      {
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      },
      {
        "id": "APP-941",
        "title": "워크스페이스 외부 에이전트 관리 화면과 막힘 표시 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

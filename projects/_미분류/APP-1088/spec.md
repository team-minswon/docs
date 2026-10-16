# 랜딩 상단 바를 「기능 · 다운로드 · 도움말」로 정리하고 구간 이동 위치를 상단 바 바로 아래에 맞춘다

- 이슈: [APP-1088](https://linear.app/minswon/issue/APP-1088) — 관련 [APP-1080](https://linear.app/minswon/issue/APP-1080)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ 9dda9e7`

## 무엇이 문제인가

랜딩 상단 바(`components/heymoa/landing/top-bar.tsx`)는 `/` · `/terms` · `/privacy` · `/download` · `/help` 가 함께 쓴다.

- **메뉴 두 종류가 한 줄에 섞여 있다.** 같은 페이지 안의 구간으로 스크롤하는 링크 다섯(회의 정리 · 근거 확인 · 프로젝트 · 내 에이전트 · 도구 연결)과 다른 페이지로 가는 「도움말」(APP-1080)이 같은 모양으로 붙어 있고, 둘 사이는 구분선 하나로만 나뉜다. 메뉴가 로고 쪽에 몰려 오른쪽 버튼 앞이 비어 보인다.
- **넣을 자리가 없다.** 데스크톱 앱 다운로드(`/download`)는 상단 바에 없고 푸터 「그 밖에」와 FAQ 에만 있다. APP-1080 때 768px 에서 도움말 하나만 더해도 버튼이 12px 밀려 가로 스크롤이 생겨서, 도움말을 1024px 이상에서만 보이게 했다. 다운로드까지 더하면 같은 문제가 커진다.
- **구간 이동이 96px 아래에 멈춘다.** 메뉴로 구간에 가면 구간 윗변이 상단 바(높이 64px) 아래 96px 지점에 서서, 앞 구간의 끝이 비쳐 보인다. 원인은 APP-931 에서 함께 들어간 두 오프셋이 더해지는 것이다.
  - `components/heymoa/landing/motion.tsx` 의 `html{scroll-padding-top:5rem}`
  - 구간 `<section>` 여섯(`meeting-cards` · `evidence` · `team` · `ask` · `safety` · `faq`)과 `ask-chat` 창의 `scroll-mt-20`(5rem)
  - 브라우저는 스크롤 위치를 정할 때 두 값을 더해서, 160px 를 띄운다. 이 중 상단 바가 가리는 것은 64px 다.

1440 · 768px 에서 메뉴 다섯을 눌러 `getBoundingClientRect().top` 을 쟀다. 고치기 전에는 160, 고친 뒤에는 다섯 구간 모두 64 였다.

## 이렇게 만든다

**상단 바 메뉴는 셋이다: 「기능 ▾」 · 「다운로드」 · 「도움말」.**

- 구간 다섯은 「기능」 드롭다운 하나로 접는다. 드롭다운은 공용 `components/ui/dropdown-menu`(base-ui Menu)를 쓰고, 항목은 기존 `NAV` 배열을 그대로 쓴다. 항목은 `DropdownMenuLinkItem`(Next `Link`)이라, 약관 · 개인정보 페이지에서 눌러도 문서를 다시 받지 않는다. 문서를 다시 받으면 녹음 중이던 회의가 끊긴다.
- 드롭다운 목록은 포털로 `<body>` 에 붙어 상단 바의 랜딩 색 변수(`TV_VARS`)를 받지 못하므로, 목록 쪽에도 다시 건다.
- 「다운로드」(`/download`)와 「도움말」(`/help`)은 「기능」 옆에 같은 모양의 링크로 둔다. 구분선은 뺀다.
- 메뉴가 셋이라 768px 에서도 여유가 크다(측정: 메뉴 끝 379px, 버튼 시작 580px). 그래서 md(768px)부터 셋 다 보인다. 768px 미만은 지금처럼 로고와 오른쪽 버튼만 둔다.
- 푸터 「둘러보기」는 그대로 `NAV` 다섯을 펼쳐 보인다.

**구간 이동의 오프셋은 한 곳에서만 정한다.** `html` 의 `scroll-padding-top` 을 상단 바 높이(4rem)로 두고, 구간과 `ask-chat` 의 `scroll-mt-20` 은 지운다. 그러면 메뉴든 히어로의 「예시 회의 먼저 보기」(`#meetings`)든 구간 윗변이 상단 바 바로 아래에 선다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| A. 지금 자리(구분선 뒤 도움말 옆)에 다운로드만 더한다 | 고칠 것은 가장 적지만 메뉴가 일곱이 되어 왼쪽 몰림과 768px 넘침이 더 심해진다. 다운로드도 1024px 이상에서만 보이게 된다. |
| B. 구간 다섯은 왼쪽에 펼쳐 두고, 다운로드 · 도움말은 오른쪽 버튼 곁으로 옮긴다 | 자리로 두 종류를 나눌 수 있었지만, 펼친 메뉴 다섯 개가 그대로라 768px 폭 문제가 남는다. 사용자가 C 를 골랐다. |
| 구간마다 `scroll-mt` 를 남기고 `html` 의 `scroll-padding-top` 을 지운다 | 값이 구간 여섯과 `ask-chat` 에 흩어진다. 새 구간이나 새 앵커를 만들 때마다 다시 붙여야 한다. 한 곳(`motion.tsx`)에 두면 상단 바 높이가 바뀔 때 고칠 곳도 하나다. |
| 오프셋을 5rem 으로 두고 하나만 지운다 | 구간 윗변이 상단 바 아래 16px 에 멈춰, 앞 구간이 띠처럼 비친다. 색이 다른 구간(근거 확인 · 내 에이전트)에서 눈에 띈다. |

## 범위 밖

- **768px 미만 상단 바:** 휴대폰 폭에는 메뉴가 없어 도움말로 가는 길이 푸터뿐이다. 데스크톱 앱 다운로드는 휴대폰에서 필요 없지만, 도움말은 따로 정한다.
- **로그인하지 않은 방문자용 「로그인」 링크:** 오른쪽 버튼 「시작하기」가 이미 로그인 창을 연다.
- **지금 보고 있는 구간 표시(scrollspy):** 메뉴가 드롭다운으로 접혀 표시할 자리가 없다.

## 어떻게 실패하나

- **드롭다운이 안 열리거나 항목을 눌러도 이동하지 않는다.** 데이터를 바꾸지 않는 정적 화면이라, 랜딩을 열어 「기능」을 눌러 보면 바로 드러난다. 되돌리기는 web 커밋 하나다.
- **열자마자 누른 클릭이 무시된다.** base-ui Menu 는 연 직후 같은 포인터 동작으로 항목이 눌리지 않게 막는다. 사람의 클릭에서는 문제가 없었고, 자동화가 연 직후 같은 자리를 누를 때만 걸렸다(0.6초 기다리면 통과). e2e 를 더한다면 열린 상태를 기다린 뒤 누르게 쓴다.
- **상단 바 높이가 바뀌면 오프셋이 다시 어긋난다.** `scroll-padding-top` 4rem 은 상단 바 `h-16` 과 같은 값이다. 둘은 주석으로만 묶여 있어서, 상단 바 높이를 바꾸는 사람이 같이 고쳐야 한다.

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [x] 1440 · 768px 에서 상단 바가 「기능 ▾ · 다운로드 · 도움말」과 오른쪽 버튼 한 줄로 서고, 가로 스크롤이 없다.
- [x] 「기능」 드롭다운을 키보드로 다룰 수 있다(Enter 로 열고, 방향키로 고르고, Enter 로 이동).
- [x] 다섯 항목 각각을 누르면 해당 구간 `<section>` 의 `getBoundingClientRect().top` 이 64 다.
- [x] `/terms` 에서 「기능 → 근거 확인」을 누르면 `/#evidence` 로 가서 같은 자리에 멈춘다.
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 가 통과한다 — typecheck, 랜딩 eslint, `components/heymoa` · `app` vitest(131건)는 통과했고, 전체 test:run · build · e2e 는 아직 돌리지 않았다.

## 구현 기록

- 브랜치: heymoa-web `feature/app-1088-landing-topbar` (dev `68518bc` 기준), 커밋 `78b9536`
- 바뀐 파일: `components/heymoa/landing/top-bar.tsx`(드롭다운 · 링크), `motion.tsx`(`scroll-padding-top` 4rem), `meeting-cards` · `evidence` · `team` · `ask` · `safety` · `faq` · `ask-chat`(`scroll-mt-20` 삭제)

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1088/랜딩-상단-바-메뉴-정리와-구간-이동-위치-정정)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 제품 결과

랜딩(`/`, `/terms`, `/privacy`, `/download`, `/help`)의 상단 바가 「기능 ▾ · 다운로드 · 도움말」 세 개로 정리됩니다. 방문자는 「기능」을 펼쳐 구간(회의 정리 · 근거 확인 · 프로젝트 · 내 에이전트 · 도구 연결)으로 가고, 데스크톱 앱 다운로드 페이지로 상단 바에서 바로 갈 수 있습니다. 구간 메뉴를 누르면 그 구간의 윗변이 상단 바 바로 아래에 맞춰 멈춥니다.

## 왜 필요한가

* <issue id="701ccb43-2aa3-4528-940f-6e1fe813d226" href="https://linear.app/minswon/issue/APP-1080/사용-가이드도움말-진입점을-사이드바와-랜딩-상단-바로-꺼낸다">APP-1080</issue> 에서 도움말이 구분선 뒤에 붙으면서 메뉴가 여섯 개가 됐습니다. 같은 페이지 안으로 스크롤하는 구간 링크와 다른 페이지로 가는 링크가 한 줄에 같은 모양으로 섞여 있고, 메뉴가 로고 쪽에 몰려 버튼 앞이 비어 보입니다. 여기에 다운로드까지 더하면 768px 에서 줄이 넘칩니다(도움말 하나로도 버튼이 12px 밀려 도움말을 1024px 이상에서만 보이게 했습니다).
* 데스크톱 앱 다운로드(`/download`)는 푸터와 FAQ 에만 있고 상단 바에는 없습니다.
* 구간 메뉴를 누르면 구간 윗변이 상단 바(64px)보다 96px 아래에 멈춰, 앞 구간의 끝이 비쳐 보입니다. 원인은 <issue id="9d8e6266-0184-4d09-a8a0-664eb9361263" href="https://linear.app/minswon/issue/APP-931/랜딩을-회의-종류별-카드판새-시안으로-바꾸기-web">APP-931</issue> 에서 같이 들어간 두 오프셋이 더해지는 것입니다: `components/heymoa/landing/motion.tsx` 의 `html{scroll-padding-top:5rem}` 과 각 구간의 `scroll-mt-20`(5rem)이 합쳐져 160px 가 됩니다.

## 하는 것

- [ ] `components/heymoa/landing/top-bar.tsx`: 구간 다섯을 「기능」 드롭다운(`components/ui/dropdown-menu`) 하나로 접고, 옆에 「다운로드」(`/download`)와 「도움말」(`/help`) 링크를 둡니다. 구분선은 뺍니다. 메뉴가 셋이 되므로 md(768px)부터 모두 보입니다.
- [ ] 드롭다운 항목은 기존 `NAV` 를 그대로 쓰고 `Link` 로 이동합니다(약관 · 개인정보 페이지에서 눌러도 문서를 다시 받지 않아 녹음이 끊기지 않게).
- [ ] 앵커 오프셋을 한 곳으로 모읍니다: `scroll-padding-top` 을 상단 바 높이(4rem)로 두고, 구간들(`meeting-cards` · `evidence` · `team` · `ask` · `safety` · `faq`)과 `ask-chat` 의 `scroll-mt-20` 을 지웁니다.

## 안 하는 것

* 푸터 「둘러보기」 목록은 바꾸지 않습니다. 구간 다섯을 그대로 보여 주고, 다운로드는 푸터 「그 밖에」에 이미 있습니다.
* 768px 미만(모바일) 상단 바는 지금처럼 로고와 시작하기만 둡니다. 모바일에서 도움말로 가는 길은 이 이슈에서 다루지 않습니다.
* 로그인하지 않은 방문자용 「로그인」 링크 추가는 하지 않습니다.

## 완료 기준

- [ ] 1440 · 1024 · 768px 에서 상단 바가 「기능 ▾ · 다운로드 · 도움말」과 오른쪽 버튼 한 줄로 서고 가로 스크롤이 없습니다.
- [ ] 「기능」을 눌러 다섯 항목이 펼쳐지고, 키보드(Enter · 방향키 · Esc)로 열고 고르고 닫을 수 있습니다.
- [ ] 다섯 항목 각각을 누르면 해당 구간 `<section>` 의 `getBoundingClientRect().top` 이 64px(상단 바 아래)입니다.
- [ ] `/terms` 에서 「기능 → 근거 확인」을 누르면 `/` 의 근거 확인 구간으로 이동합니다.
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과.

## 의존 관계

* 선행: 없음 (<issue id="701ccb43-2aa3-4528-940f-6e1fe813d226" href="https://linear.app/minswon/issue/APP-1080/사용-가이드도움말-진입점을-사이드바와-랜딩-상단-바로-꺼낸다">APP-1080</issue> · <issue id="a3f015f9-c8ea-432f-959f-1bf7ec492367" href="https://linear.app/minswon/issue/APP-1081/도움말-사용-가이드로-이름경로를-통일하고-문장머리-판을-다듬는다">APP-1081</issue> 의 상단 바 위에서 고칩니다)
* 후속: 없음

설계: docs `projects/_미분류/APP-1088/spec.md`
```

## 댓글 원문

### 댓글 470eaf51-074e-4577-ae57-0a76c6e42af8

```json
{
  "id": "470eaf51-074e-4577-ae57-0a76c6e42af8",
  "attachments": [],
  "createdAt": "2026-10-13T11:44:51.392Z",
  "updatedAt": "2026-10-13T11:45:06.974Z",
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
머지: heymoa-web dev `8dd605a` (APP-1089 · APP-1090 위에 squash) · spec [team-minswon/docs#217](https://github.com/team-minswon/docs/pull/217) 병합됨

**된 것**
- 랜딩 상단 바가 「기능 ▾ · 다운로드 · 도움말」 셋입니다. 「기능」을 펼치면 구간 다섯이 나오고, 768px 부터 셋 다 보입니다. 1440 · 768px 에서 가로 넘침이 없는 것을 프리뷰로 확인했습니다.
- 구간 다섯 각각을 메뉴로 누르면 구간 윗변이 상단 바 바로 아래(`getBoundingClientRect().top` 64)에 멈춥니다. 고치기 전에는 160 이었습니다. `/terms` 에서 「기능 → 근거 확인」도 같은 자리에 멈춥니다.
- 키보드(Enter 로 열기 · 방향키 · Enter 로 이동)로 다룰 수 있습니다.
- 게이트: test:run 2308 · lint · typecheck · build 통과, e2e 94 통과 + 1 flaky(`smoke` 「project-less workspace」, 재시도에서 통과). codex 리뷰는 세 번 모두 지적 없이 끝났습니다.

**안 된 것**
- 1024px 폭은 따로 재지 않았습니다(768 · 1440 사이라 넘침 위험은 없습니다).
- e2e 는 첫 실행마다 이번 변경과 무관한 smoke 테스트 몇 개가 첫 컴파일 지연으로 실패했다가 재실행에서 통과했습니다.
- main 승격은 하지 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 8f8d8cad-77a7-46a0-851b-7fde846fa783

```json
{
  "id": "8f8d8cad-77a7-46a0-851b-7fde846fa783",
  "attachments": [],
  "createdAt": "2026-10-13T11:10:01.834Z",
  "updatedAt": "2026-10-13T11:10:01.806Z",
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
설계를 정했습니다. spec: [team-minswon/docs#217](https://github.com/team-minswon/docs/pull/217) (`projects/_미분류/APP-1088/spec.md`)

**정한 것**
- 상단 바 메뉴를 「기능 ▾ · 다운로드 · 도움말」 셋으로 둡니다. 구간 다섯은 「기능」 드롭다운(`components/ui/dropdown-menu`)으로 접고, 항목은 기존 `NAV` 를 그대로 씁니다. 메뉴가 셋이라 768px 부터 모두 보입니다.
- 구간 이동 오프셋은 `html` 의 `scroll-padding-top` 하나(상단 바 높이 4rem)로 모으고, 구간마다 붙은 `scroll-mt-20` 은 지웁니다. 두 값이 더해져 상단 바 아래 96px 에 멈추던 것이 원인이었습니다.

**일부러 안 한 것**
- 다운로드만 지금 자리에 더하는 안, 페이지 링크를 오른쪽으로 옮기는 안은 768px 폭 문제가 남아 버렸습니다.
- 768px 미만 메뉴, 「로그인」 링크, 지금 보는 구간 표시는 범위 밖입니다.

구현은 heymoa-web `feature/app-1088-landing-topbar`(`78b9536`)에 커밋했습니다. 전체 test:run · build · e2e 는 아직 돌리지 않았습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1088",
  "uuid": "62481288-fe39-4b09-b7b6-da7f4e04b96a",
  "title": "랜딩 상단 바 메뉴 정리와 구간 이동 위치 정정",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1088/랜딩-상단-바-메뉴-정리와-구간-이동-위치-정정",
  "gitBranchName": "feature/app-1088-랜딩-상단-바-메뉴-정리와-구간-이동-위치-정정",
  "createdAt": "2026-10-13T09:58:58.254Z",
  "updatedAt": "2026-10-13T11:44:51.338Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T11:11:26.539Z",
  "startedAt": "2026-10-13T11:09:49.166Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [
    {
      "id": "1b743b64-129e-4e41-94ba-d1a1bce76fd6",
      "title": "[APP-1088] 랜딩 상단 바 메뉴 정리와 구간 이동 위치 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/217"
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
      "startedAt": "2026-10-13T09:58:58.254Z",
      "endedAt": "2026-10-13T11:09:49.186Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-13T11:09:49.186Z",
      "endedAt": "2026-10-13T11:11:26.559Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T11:11:26.559Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1089",
        "title": "데스크탑 브라우저에서 요약 복사가 「브라우저가 클립보드 접근을 막았습니다」로 실패한다"
      },
      {
        "id": "APP-1090",
        "title": "노트 검토 그래프가 본문 칸(680px)에 갇혀 작게 보인다 — 그래프만 넓게 펼친다"
      },
      {
        "id": "APP-1080",
        "title": "사용 가이드(도움말) 진입점을 사이드바와 랜딩 상단 바로 꺼낸다"
      },
      {
        "id": "APP-1081",
        "title": "도움말 → 사용 가이드로 이름·경로를 통일하고 문장·머리 판을 다듬는다"
      }
    ],
    "duplicateOf": null
  }
}
```

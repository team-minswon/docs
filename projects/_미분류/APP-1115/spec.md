# APP-1115 — 빌드가 Google Fonts를 내려받지 못하면 실패합니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1115/빌드가-google-fonts를-내려받지-못하면-실패합니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

`app/layout.tsx`가 `next/font/google`으로 Inter · Geist Mono · EB Garamond · Noto Serif KR · Hahmlet을 씁니다. 이 방식은 **빌드할 때** `fonts.gstatic.com`**에서 글꼴을 내려받습니다.** 한글 두 벌은 굵기마다 unicode-range 조각이 100개 넘게 쪼개져 있어 요청이 수백 건이고, 한 건만 끊겨도 `Module not found: @vercel/turbopack-next/internal/font/google/font`로 빌드가 실패합니다.

2026-10-16 Mac에서 <issue id="58621ce4-00dc-492c-85d1-ee86aa48af9c" href="https://linear.app/minswon/issue/APP-1111/회의록-pdf-내보내기와-요약타임라인녹취록-전체-복사">APP-1111</issue>·<issue id="a3a2324f-dbd5-4954-a1ad-08380a03628c" href="https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송">APP-1114</issue>를 검증하다 밟았습니다. `origin/dev`도 같은 이유로 깨집니다(요청 실패 162건). e2e는 dev 서버가 같은 글꼴을 받다가 120초 안에 뜨지 못합니다.

## 하는 것

- [ ] 쓰는 글꼴 넷(Inter · Geist Mono · EB Garamond · Noto Serif KR)을 `@fontsource` 패키지 의존성으로 옮깁니다. Hahmlet은 `--font-hahmlet`을 읽는 곳이 없어 옮기지 않고 뺍니다. 빌드에 네트워크가 필요 없고 `pnpm install`만 하면 Vercel·로컬·CI가 같은 글꼴로 빌드됩니다
- [ ] 한글 글꼴은 unicode-range 조각을 그대로 둡니다. 브라우저가 필요한 조각만 받는 지금의 동작(`preload: false`)이 그대로입니다
- [ ] `--font-*` 변수는 next/font가 `<html>` 클래스에 심던 자리에서 `globals.css` `:root`로 옮깁니다

## 안 하는 것

* 통 woff2를 커밋하는 방식. 조각이 없어 첫 방문 페이로드가 수 MB 늘어납니다
* pnpm 11 이전·overrides 정리(예전 `feature/app-516-fontsource-self-hosting` 브랜치가 함께 하던 것)

## 완료 기준

- [ ] 네트워크에서 Google Fonts를 막아도 `pnpm build`가 통과합니다
- [ ] 세리프 제목(EB Garamond + Noto Serif KR)과 본문(Inter)이 전과 같은 글꼴로 보입니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과
```

## 댓글 원문

### 댓글 8ec633d0-8be2-4498-bab2-3a474373c84f

```json
{
  "id": "8ec633d0-8be2-4498-bab2-3a474373c84f",
  "attachments": [],
  "createdAt": "2026-10-16T05:06:22.970Z",
  "updatedAt": "2026-10-16T05:09:13.193Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/0105703 (dev → main 승격 완료, `7ad099d`)

**된 것**
- 글꼴 넷(Inter · Geist Mono · EB Garamond · Noto Serif KR)을 `@fontsource` 패키지(5.3.0 고정)로 옮겼습니다. 빌드할 때 Google Fonts를 받지 않습니다. Google Fonts에 닿지 못하는 샌드박스에서 `pnpm build`가 통과하는 것으로 확인했습니다
- 한글 글꼴은 unicode-range 조각을 그대로 두어, 브라우저가 필요한 조각만 받습니다. `--font-*` 변수는 `globals.css` `:root`로 옮겼습니다
- APP-1111과 함께 `dev` 위에서 검증 5종 통과(test 2392 · e2e 102), codex 리뷰 지적 없음

**안 된 것**
- 화면에서 글꼴이 이전과 같아 보이는지는 브라우저 스크린샷으로만 봤고, 이전 화면과 픽셀 단위로 비교하지는 않았습니다
- next/font가 해 주던 대체 글꼴 크기 보정(size-adjust)이 빠졌습니다. 글꼴이 늦게 오면 글자가 조금 밀릴 수 있습니다

**설계와 달라진 것**
- Hahmlet은 읽는 곳이 없어 옮기지 않고 뺐습니다(착수 댓글에 적은 대로)
```

### 댓글 ea5d0341-6101-42f0-a2bd-417f0588015f

```json
{
  "id": "ea5d0341-6101-42f0-a2bd-417f0588015f",
  "attachments": [],
  "createdAt": "2026-10-15T19:03:55.017Z",
  "updatedAt": "2026-10-15T19:03:54.958Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
codex 리뷰 1회차에서 지적이 없었습니다. 브랜치 `feature/app-1115-build-fonts-offline` @ `ae13ec8`(로컬, 아직 push·머지 안 함).

- Google Fonts에 닿지 못하는 샌드박스에서도 `pnpm build`가 통과했고, Google 요청은 0건입니다
- e2e 98개 통과(워커 3개). 이 Mac의 기본 워커 10개로 돌리면 차가운 dev 서버 컴파일이 30초를 넘겨 무더기로 실패합니다. 따로 돌리면 모두 통과합니다
- APP-1111·APP-1114의 build·e2e는 이 커밋을 얹어야 이 Mac에서 통과합니다. 머지 순서는 APP-1115 → APP-1111 → APP-1114입니다
```

### 댓글 510e309f-414e-4204-aaf0-8820c65baac7

```json
{
  "id": "510e309f-414e-4204-aaf0-8820c65baac7",
  "attachments": [],
  "createdAt": "2026-10-15T15:40:57.300Z",
  "updatedAt": "2026-10-15T15:40:56.914Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feature/app-1115-build-fonts-offline` (`.worktrees/app-1115`)

1. `app/layout.tsx`·`app/global-not-found.tsx`의 `next/font/google`을 `@fontsource` CSS import로 바꾸고, `--font-*` 변수는 `globals.css` `:root`로 옮깁니다. 버전은 정확히 고정합니다(5.3.0)
2. **Hahmlet은 뺍니다.** 레이아웃이 `--font-hahmlet`을 정의만 하고 읽는 곳이 없습니다. 「히어로 h1이 참조한다」는 주석과 달리 지금은 쓰이지 않습니다
3. 검증: Google Fonts에 닿지 못하는 샌드박스에서 `pnpm build`가 통과하는지 봅니다. 그다음 검증 5종을 돌립니다
4. 주의: 첫 `pnpm add`가 네트워크가 끊긴 채 돌아 락파일에서 esbuild·sharp의 다른 OS 바이너리(linux x64 포함)가 빠졌습니다. `dev` 락파일로 되돌리고 `--lockfile-only`로 다시 풀어, 지금은 추가만 있습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1115",
  "uuid": "1db6176c-cd65-45cf-a4ce-79cececefdf0",
  "title": "빌드가 Google Fonts를 내려받지 못하면 실패합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1115/빌드가-google-fonts를-내려받지-못하면-실패합니다",
  "gitBranchName": "feature/app-1115-빌드가-google-fonts를-내려받지-못하면-실패합니다",
  "createdAt": "2026-10-15T15:27:47.112Z",
  "updatedAt": "2026-10-16T05:09:13.193Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T05:06:20.922Z",
  "startedAt": "2026-10-15T15:27:47.269Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T15:27:47.112Z",
      "endedAt": "2026-10-16T05:06:20.950Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T05:06:20.950Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1111",
        "title": "회의록 PDF 내보내기와 요약·타임라인·녹취록 전체 복사"
      },
      {
        "id": "APP-1114",
        "title": "회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송"
      }
    ],
    "duplicateOf": null
  }
}
```

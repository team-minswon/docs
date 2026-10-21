# APP-1274 — 사이트 공유 카드 이미지 교체

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1274/사이트-공유-카드-이미지-교체)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

카카오톡·슬랙 등에 `https://heymoa.app` 링크를 붙이면, 큰 HeyMoa 로고와 「회의에 집중하세요. 기록은 모아가 할게요.」 문구, 회의 화면 그림이 담긴 새 공유 카드가 미리보기로 뜹니다.

## 왜 필요한가

지금 공유 카드(`app/opengraph-image.tsx`가 그리는 그림)는 라벤더 판에 얇은 글자 두 줄만 있어 밋밋하고, 아래 작은 줄이 「AI 실시간 회의록 · 회의 전·중·후의 맥락을 잇는 AI Agent」처럼 검색어를 늘어놓은 문장이라 사람이 읽을 말로 보이지 않습니다. 다른 회의록 서비스(tl;dv·Otter·Read AI 등)의 카드는 큰 로고·한 문장·제품 그림을 씁니다. 팀에서 고른 새 그림으로 바꿉니다.

## 하는 것

- [ ] `app/opengraph-image.png`(1200×630)에 새 공유 그림을 둡니다. Next 파일 규칙이 `og:image`·`twitter:image` 메타를 만듭니다
- [ ] `app/opengraph-image.alt.txt`에 그림 설명을 둡니다(두 표기 HeyMoa·헤이모아 포함)
- [ ] 코드로 그리던 `app/opengraph-image.tsx`를 지웁니다. 같은 자리에 그림 파일과 함께 둘 수 없습니다
- [ ] 지운 파일을 가리키던 주석(`lib/site.ts`, `lib/help/og.tsx`)을 고칩니다

## 안 하는 것

* 공유 카드 제목·설명 문구(`siteConfig.ogTitle`·`description`)는 그대로 둡니다. 검색어 판단(<issue id="0b96f264-3471-4313-bef6-9772f6934ded" href="https://linear.app/minswon/issue/APP-1245/사용-가이드-화면이-위쪽을-크게-차지하고-글이-어려워-읽기-불편합니다">APP-1245</issue>)과 엮여 있어 따로 정합니다
* 사용 가이드(`/help/**`)·다운로드(`/download`)의 공유 카드는 그대로입니다

## 완료 기준

- [ ] 로컬 서버 첫 화면 HTML의 `og:image`·`twitter:image`가 `/opengraph-image.png?…`를 가리키고, 크기 1200×630과 설명 문구가 함께 나옵니다
- [ ] 그 주소가 `200 image/png`로 응답합니다
- [ ] `pnpm test:run && pnpm verify`와 `pnpm test:e2e`가 통과합니다
- [ ] 배포 뒤 [heymoa.app](<http://heymoa.app>) 링크의 카카오톡 미리보기에 새 그림이 뜹니다(카카오 캐시는 공유 디버거로 초기화)

## 의존 관계

* 선행: 없음
* 후속: 없음

## 관련 문서

* 프로젝트: 없음(미분류)

설계: docs `projects/_미분류/APP-1274/spec.md` (<pull-request id="a0845adb-cc4a-45e7-8b5c-7f94ce6c5b9d" href="https://linear.app/minswon/review/app-1274-사이트-공유-카드-이미지-교체-기록-a1b000923f00">team-minswon/docs#240</pull-request>)
```

### Linear 댓글 원문

#### 댓글 012506c1-fb0f-471a-867f-b251e0172369

```json
{
  "id": "012506c1-fb0f-471a-867f-b251e0172369",
  "attachments": [],
  "createdAt": "2026-10-21T05:52:46.478Z",
  "updatedAt": "2026-10-21T05:56:31.665Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/a7252a3 (`dev` → `main` fast-forward 승격, Vercel Production 배포 14:55)

**된 것**
- 공유 카드가 `app/opengraph-image.png`(1200×630) 그림으로 바뀌었습니다. 운영 heymoa.app 첫 화면을 카카오 수집기 User-Agent(`kakaotalk-scrap`)로 받아 `og:image`·`twitter:image`가 `/opengraph-image.png?…`를 가리키고, 크기와 설명 문구(`opengraph-image.alt.txt`)가 함께 나오며, 그 주소가 `200 image/png`로 커밋한 파일과 같은 바이트를 주는 것을 확인했습니다
- `app/opengraph-image.tsx`를 지우고, 그 파일을 가리키던 주석 두 곳(`lib/site.ts`, `lib/help/og.tsx`)을 고쳤습니다
- 게이트: `pnpm test:run`(2,877개)·`pnpm verify` 통과. `pnpm test:e2e`는 161 통과·3 실패였는데, 실패한 셋(`meeting-review`·`share-mail`·`skeleton-geometry`, 공유 카드와 무관)은 `--last-failed`로 다시 돌려 모두 통과했습니다. 첫 실행은 codex 리뷰와 다른 세션의 dev 서버가 함께 돌던 중이었습니다
- `codex exec review --base origin/dev`: 지적 없음
- 기록: docs [#240](https://github.com/team-minswon/docs/pull/240) `projects/_미분류/APP-1274/spec.md`

**안 된 것**
- 카카오 공유 디버거로 본 미리보기와 캐시 초기화는 카카오 계정 로그인이 필요해 아직입니다. 카카오가 옛 미리보기를 저장해 두었으면 초기화 전까지 옛 카드가 뜰 수 있습니다
- 공유 카드 제목·설명 문구는 범위 밖이라 그대로입니다. 설명은 카카오톡에서 약 40자 뒤로 잘립니다

**설계와 달라진 것**
- 머지 방식: 메인 워크트리의 `dev`가 낡아 있고 다른 작업의 커밋 안 된 변경과 dev 서버가 있어서, 거기서 squash하지 않고 이슈 워크트리의 커밋 하나(`origin/dev` 03db889 바로 위)를 `git push origin HEAD:dev`로 fast-forward 했습니다. `dev`에 남은 결과는 squash 커밋 하나와 같습니다. `main` 승격도 같은 이유로 `git push origin origin/dev:main`(fast-forward)로 했습니다
```

#### 댓글 64fbec07-bb58-40a5-a1a9-a8014affb211

```json
{
  "id": "64fbec07-bb58-40a5-a1a9-a8014affb211",
  "attachments": [],
  "createdAt": "2026-10-21T05:45:31.295Z",
  "updatedAt": "2026-10-21T05:45:31.274Z",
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
착수합니다.

- 로컬에서 먼저 확인한 변경을 이 이슈 브랜치(`feature/app-1274-사이트-공유-카드-이미지-교체`, `origin/dev` 03db889 기준 워크트리 `.worktrees/app-1274`)로 옮깁니다
- 순서: `app/opengraph-image.png`·`.alt.txt` 추가와 `opengraph-image.tsx` 삭제 → 게이트(`pnpm test:run && pnpm verify`, `pnpm test:e2e`) → `codex exec review` → `dev` squash 머지·push
- 프로젝트 없는 이슈라 docs `projects/_미분류/APP-1274/spec.md`에 기록을 남깁니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1274",
  "uuid": "fc5da4cc-7576-4a31-94f6-ed7825e24aa2",
  "title": "사이트 공유 카드 이미지 교체",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1274/사이트-공유-카드-이미지-교체",
  "gitBranchName": "feature/app-1274-사이트-공유-카드-이미지-교체",
  "createdAt": "2026-10-21T05:45:16.837Z",
  "updatedAt": "2026-10-21T14:41:17.171Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T05:52:45.291Z",
  "startedAt": "2026-10-21T05:45:29.432Z",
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
      "id": "51332de2-ae52-457c-a0c5-37e23c994e69",
      "title": "[APP-1274] 사이트 공유 카드 이미지 교체 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/240"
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
      "startedAt": "2026-10-21T05:45:16.837Z",
      "endedAt": "2026-10-21T05:45:29.444Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T05:45:29.444Z",
      "endedAt": "2026-10-21T05:52:45.308Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T05:52:45.308Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1245",
        "title": "사용 가이드 화면이 위쪽을 크게 차지하고 글이 어려워 읽기 불편합니다"
      },
      {
        "id": "APP-1294",
        "title": "다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다"
      }
    ],
    "duplicateOf": null
  }
}
```

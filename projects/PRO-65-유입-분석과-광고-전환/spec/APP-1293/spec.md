# APP-1293 — sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1293/sitemapxml-의-홈다운로드도움말약관개인정보-lastmod-가-내용과-무관하게-배포-시각이고-가이드-json-ld-날짜도)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 점검(2026-10-21)에서 찾았습니다. `app/sitemap.ts` 가 마케팅 경로 다섯 곳(`/`·`/download`·`/help`·`/terms`·`/privacy`)의 `lastModified` 를 `new Date()` 로 씁니다. 실제 수정과 무관하게 **빌드·배포할 때마다** 바뀝니다.

운영 `https://heymoa.app/sitemap.xml` 실측: 다섯 주소의 `lastmod` 가 `2026-10-21T13:21:55.106Z`(빌드 시각)이고, 가이드 38개 주소는 `2026-10-19`(고정)입니다. 구글은 `lastmod` 가 「consistently and verifiably」 정확할 때만 씁니다([Build and submit a sitemap](<https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap>)). 배포마다 바뀌는 값은 정확하지 않다고 판단되어 `lastmod` 전체가 무시될 수 있고, 영어판이 더해지면 같은 값이 주소 10개로 늘어납니다.

같이 어긋난 곳:

* sitemap 의 언어 대응이 `ko`·`en` 뿐이고 페이지 head 의 hreflang 에 있는 `x-default`(한국어 주소)가 없습니다. 두 곳이 서로 다른 목록을 따로 만듭니다
* 가이드 JSON-LD(`TechArticle`)의 `datePublished`(2026-10-13)·`dateModified` 가 영어 가이드에도 한국어판 값 그대로입니다. 영어 가이드는 2026-10-21 에 처음 생겼습니다

## 하는 것

- [ ] 마케팅 페이지·언어판별 최종 수정일을 코드 상수로 둡니다. 약관·개인정보는 시행일 상수를 sitemap 이 그대로 읽고(지금 각 `page.tsx` 안에 갇혀 있어 공용 모듈로 옮깁니다), 랜딩·다운로드·도움말은 보이는 내용을 마지막으로 고친 날입니다
- [ ] 가이드 날짜(`lib/help/dates.ts`)를 언어판별로 나눠 sitemap `lastmod` 와 JSON-LD `datePublished`·`dateModified` 가 같은 값을 읽게 합니다
- [ ] sitemap 의 언어 대응을 `localizedMetadata` 와 같은 원본에서 만들어 `x-default` 를 싣습니다
- [ ] `new Date()` 가 sitemap 에 다시 들어오지 못하게 vitest 로 지킵니다(같은 입력에 같은 값, 미래 날짜 없음)

## 안 하는 것

* git 이력에서 날짜를 뽑는 방식. 빌드 환경(얕은 클론·워크트리·로컬 squash)에 따라 값이 달라질 수 있어 어긋나지 않는 쪽이 아닙니다. 기존 규약(`HELP_MODIFIED`·`EFFECTIVE_ISO` 「고칠 때 같이 올린다」)을 따릅니다
* `changefreq`·`priority` 제거. 구글이 무시하는 값이지만 해롭지 않습니다

## 완료 기준

- [ ] 빌드 산출물 `sitemap.xml` 의 모든 `lastmod` 가 두 번 빌드해도 같습니다 (빌드 두 번 비교)
- [ ] 약관·개인정보 `lastmod` 가 페이지에 표시된 시행일과 같습니다 (vitest)
- [ ] sitemap 언어 대응에 `ko`·`en`·`x-default` 가 있고 페이지 head 와 같은 값입니다 (vitest)
- [ ] `pnpm test:run`·`pnpm lint`·`pnpm typecheck`·`pnpm build` 통과

---

* 선행: <issue id="968963d0-217c-40fa-a4eb-a72ad68004b7" label="APP-1291" href="https://linear.app/minswon/issue/APP-1291/영어판이-published-locales-를-켜기-전까지-noindex-이고-sitemaphreflang-에서-빠진다" /> 위에 쌓습니다(영어판 sitemap 추가). 같은 파일(`app/sitemap.ts`)을 고칩니다
* 관련: <issue id="fdcf3005-3b6d-4834-bf73-93a5f397a789" label="APP-1235" href="https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임" />(SEO 전반), <issue id="3c7cb3ae-899f-4d66-acce-df2953a11781" label="APP-1036" href="https://linear.app/minswon/issue/APP-1036/검색에서-heymoa-가-안-나온다-search-console검색용-정적-페이지-없음" />(sitemap 최초 추가)
```

### Linear 댓글 원문

#### 댓글 8b294b76-d9f3-49cd-85bb-2c8975f04c8e

```json
{
  "id": "8b294b76-d9f3-49cd-85bb-2c8975f04c8e",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:53.566Z",
  "updatedAt": "2026-10-21T15:47:53.493Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/af83b9eb (운영 반영 main `e318e5c0`)

**된 것**
- sitemap lastmod 가 배포 시각 대신 실제 수정일(날짜만)입니다. 운영 sitemap 의 lastmod 86개가 모두 `YYYY-MM-DD` 형식인 것을 확인했습니다

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 36d375c6-5861-41ee-a990-4c3f65630125

```json
{
  "id": "36d375c6-5861-41ee-a990-4c3f65630125",
  "attachments": [],
  "createdAt": "2026-10-21T14:57:08.790Z",
  "updatedAt": "2026-10-21T14:57:08.752Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
이슈 본문과 다르게 간 곳이 있어 남깁니다.

**가이드 날짜를 언어판별 상수가 아니라 페이지별 frontmatter `modified` 로 했습니다.** 본문에는 `lib/help/dates.ts` 를 언어판별로 나눈다고 적었지만, 한국어 가이드 12개 파일이 2026-10-21 에 문장이 조금 고쳐졌고 나머지 19개는 2026-10-19 에서 그대로라 상수 하나로는 어느 쪽을 골라도 틀린 값이 나갑니다. 문서를 고치는 파일 안에 날짜가 있어야 같이 올릴 수 있기도 합니다. 초기값은 파일별 마지막 커밋 날짜(`git log -1 --format=%cs`)로 채웠고(62개 파일), 로더가 `modified` 가 없거나 `YYYY-MM-DD` 가 아니면 빌드를 실패시킵니다. 가이드 허브·그룹은 아래 페이지 중 가장 최근 값을 계산하고, 랜딩·다운로드·약관·개인정보는 `lib/page-dates.ts` 상수입니다. `HELP_MODIFIED` 는 없앴습니다.

남은 약점: 맞춤법이 아닌 고침을 하고 날짜를 안 올리면 lastmod 가 낡습니다(틀린 값이 아니라 낡은 값이라 배포마다 바뀌는 것보다 낫습니다). `content/help/README.md` 에 올리는 기준을 적었습니다.

빌드 두 번(시각이 다른) 결과의 `sitemap.xml` 은 86개 주소 모두 같았습니다(md5 `70543e53…`).
```

#### 댓글 79a802fd-f5b6-4a93-a12b-25e6e74e3a8f

```json
{
  "id": "79a802fd-f5b6-4a93-a12b-25e6e74e3a8f",
  "attachments": [],
  "createdAt": "2026-10-21T14:42:47.844Z",
  "updatedAt": "2026-10-21T14:42:47.686Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. SEO 점검에서 나온 네 건(APP-1293~1296)을 한 워크트리(`feature/app-1293-seo-fixes`, dev `22d6bed6` 기준)에 이슈당 커밋 하나씩 쌓습니다.

1. 날짜 상수 모듈을 만들고 약관·개인정보 시행일을 거기로 옮깁니다
2. `app/sitemap.ts` 가 그 상수와 가이드 언어판별 날짜를 읽게 하고, 언어 대응을 `localizedMetadata` 원본으로 통일합니다
3. 가이드 JSON-LD 날짜가 같은 값을 읽게 합니다
4. `new Date()` 재유입을 막는 vitest 를 더하고, 빌드 두 번의 `sitemap.xml` 을 비교합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1293",
  "uuid": "15b11799-bc93-448d-9230-733702862aa2",
  "title": "sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1293/sitemapxml-의-홈다운로드도움말약관개인정보-lastmod-가-내용과-무관하게-배포-시각이고-가이드-json-ld-날짜도",
  "gitBranchName": "feature/app-1293-sitemapxml-의",
  "createdAt": "2026-10-21T14:41:03.558Z",
  "updatedAt": "2026-10-30T04:13:26.427Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:07.575Z",
  "startedAt": "2026-10-21T14:41:03.757Z",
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
    "Bug"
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
      "startedAt": "2026-10-21T14:41:03.558Z",
      "endedAt": "2026-10-21T15:48:07.602Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:07.602Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1291",
        "title": "영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다"
      },
      {
        "id": "APP-1235",
        "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임"
      },
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      },
      {
        "id": "APP-1296",
        "title": "영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다"
      },
      {
        "id": "APP-1295",
        "title": "로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다"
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

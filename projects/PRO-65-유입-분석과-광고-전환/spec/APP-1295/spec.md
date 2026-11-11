# APP-1295 — 로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1295/로그인-뒤-화면초대인가-페이지가-noindex-이면서-홈을-canonical-로-내고-robotstxt-가-막은-두-경로의)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 점검(2026-10-21)에서 찾았습니다. 제품 면(`app/(product)/`: `/w/**`·`/invite`·`/oauth/**`·`/auth/callback`·`/settings/integrations`·`/help-samples`)은 개인 회의 내용이거나 토큰이 쿼리에 실리는 입구라 색인되면 안 됩니다. 지금은 아홉 개 경로를 운영에서 직접 열어 보니 전부 `<meta name="robots" content="noindex, nofollow">` 를 냅니다. 노출 사고는 지금 없습니다. 다만 세 가지가 어긋나 있습니다.

1. **막는 방식이 옵트인입니다.** 제품 루트 레이아웃(`app/(product)/layout.tsx`)은 색인을 허용하는 사이트 공통 metadata(`index, follow`)를 내고, 각 라우트가 `privateRouteMetadata` 로 따로 noindex 를 겁니다. 새 제품 라우트가 이 한 줄을 빠뜨리면 로그인 뒤 화면이 색인 대상이 됩니다
2. **noindex 와 홈 canonical 이 같이 나갑니다.** 같은 공통 metadata 때문에 `/w/x` 같은 페이지가 `<link rel="canonical" href="https://heymoa.app">` 과 hreflang(`ko`·`x-default` → 홈)을 냅니다. 색인되지 않는 페이지가 자신을 홈의 중복이라고 주장하는 모순된 신호입니다. 구글 문서는 noindex 와 canonical 을 함께 쓰는 경우를 따로 다루지 않아(「noindex 로 canonical 선택을 막지 말라」는 권고만 있음, [Consolidate duplicate URLs](<https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls>)) 실제 해로움은 확인하지 못했습니다. 이 면에는 canonical 이 필요 없으니 없애는 쪽이 신호가 깨끗합니다
3. **robots.txt** `Disallow` **가 noindex 를 가립니다.** `Disallow: /auth/callback`·`/settings` 로 막은 페이지는 크롤러가 가져오지 못하므로 거기 있는 noindex 도 읽지 못합니다. 다른 곳에서 링크가 걸리면 내용 없이 URL 만 색인에 남을 수 있습니다([Block Search indexing with noindex](<https://developers.google.com/search/docs/crawling-indexing/block-indexing>)). `app/robots.ts` 주석과 `lib/site.ts` 「🔴 robots.txt 로 막지 않는다」 원칙에 스스로 어긋나고, `.env.example` 은 아직 「비운영은 `Disallow: /`」 라고 적혀 있습니다

## 하는 것

- [ ] 제품 루트 레이아웃 metadata 를 **기본 noindex·canonical/hreflang 없음**으로 바꿉니다. 라우트별 `privateRouteMetadata` 는 의도 표시로 남겨도 됩니다(동작은 같음). 이 면에는 색인할 페이지가 없습니다
- [ ] `robots.txt` 에서 `Disallow: /auth/callback`·`/settings` 를 뺍니다. 크롤러가 noindex 를 읽게 합니다
- [ ] `e2e/noindex.spec.ts` 가 `/settings/integrations`·`/help-samples` 까지 보고, 제품 페이지에 canonical 이 없는지도 봅니다. `app/robots.test.ts` 의 기대 규칙을 새 동작으로 바꿉니다
- [ ] `.env.example` 의 낡은 `Disallow: /` 설명을 고칩니다

## 안 하는 것

* `X-Robots-Tag` 헤더 추가. 제품 면 전부가 서버 HTML 에 noindex 메타를 내고 e2e 가 지킵니다. 경로 목록을 `next.config.ts` 에 한 벌 더 두면 라우트가 늘 때 어긋나는 자리가 생깁니다. 기본 noindex(첫째 항목)가 같은 안전을 더 단순하게 줍니다
* `/w/<없는 id>` 가 200 으로 렌더되는 것(soft 404)을 404 로 바꾸는 일. noindex 라 색인과 무관하고, 존재 여부는 로그인 뒤에야 압니다

## 완료 기준

- [ ] 빌드 산출물에서 제품 면 경로 모두 `noindex` 이고 canonical·hreflang 이 없습니다 (빌드 서버 curl)
- [ ] 공개 면(`/`·`/en`·`/help`·`/download`)은 그대로 `index, follow` 입니다 (e2e)
- [ ] `robots.txt` 가 `Allow: /` 와 `Sitemap` 만 냅니다 (vitest)
- [ ] `pnpm test:run`·`pnpm lint`·`pnpm typecheck`·`pnpm build` 와 `e2e/noindex.spec.ts` 통과

---

* 관련: <issue id="3c7cb3ae-899f-4d66-acce-df2953a11781" label="APP-1036" href="https://linear.app/minswon/issue/APP-1036/검색에서-heymoa-가-안-나온다-search-console검색용-정적-페이지-없음" />(제품 면 noindex 최초 도입), <issue id="d212ec33-bdcf-4f46-baad-aa09cba61fd2" label="APP-642" href="https://linear.app/minswon/issue/APP-642/siteconfigurl-이-박혀-있어-랩-호스트가-운영-canonicalsitemaprobots-를-광고한다" />(비운영 배포 noindex), <issue id="fdcf3005-3b6d-4834-bf73-93a5f397a789" label="APP-1235" href="https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임" />(SEO 전반)
```

### Linear 댓글 원문

#### 댓글 16725fdc-3b4c-4974-a878-f9adae42284e

```json
{
  "id": "16725fdc-3b4c-4974-a878-f9adae42284e",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:58.137Z",
  "updatedAt": "2026-10-21T15:47:58.104Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/0de4d8be (운영 반영 main `e318e5c0`)

**된 것**
- 제품 면은 기본 noindex·canonical 없음이고 robots.txt 의 Disallow 를 걷었습니다. 운영에서 robots.txt 가 `Allow: /` 와 Sitemap 만 남고, `/invite` 가 `noindex, nofollow` 인 것을 확인했습니다

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 7223c7bd-2411-416c-91bb-7c459bf0e5ea

```json
{
  "id": "7223c7bd-2411-416c-91bb-7c459bf0e5ea",
  "attachments": [],
  "createdAt": "2026-10-21T14:42:51.684Z",
  "updatedAt": "2026-10-21T14:42:51.512Z",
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
착수합니다. APP-1293 과 같은 워크트리(`feature/app-1293-seo-fixes`)에서 커밋을 따로 만듭니다.

1. 제품 루트 레이아웃 metadata 를 noindex·canonical 없음으로 바꿉니다
2. `robots.txt` 의 `Disallow` 두 줄을 뺍니다
3. `e2e/noindex.spec.ts`·`app/robots.test.ts` 를 새 동작으로 바꾸고 `.env.example` 낡은 설명을 고칩니다
4. 빌드 산출물에서 제품 면 경로의 head 를 읽어 확인합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1295",
  "uuid": "8a500e2a-99f9-4d98-b7c4-adb165a2ed8f",
  "title": "로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1295/로그인-뒤-화면초대인가-페이지가-noindex-이면서-홈을-canonical-로-내고-robotstxt-가-막은-두-경로의",
  "gitBranchName": "feature/app-1295-로그인-뒤-화면초대인가-페이지가-noindex",
  "createdAt": "2026-10-21T14:41:29.895Z",
  "updatedAt": "2026-10-30T04:13:26.427Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:11.687Z",
  "startedAt": "2026-10-21T14:41:30.059Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T14:41:29.895Z",
      "endedAt": "2026-10-21T15:48:11.708Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:11.708Z",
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
        "id": "APP-1293",
        "title": "sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다"
      },
      {
        "id": "APP-1235",
        "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임"
      },
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      }
    ],
    "duplicateOf": null
  }
}
```

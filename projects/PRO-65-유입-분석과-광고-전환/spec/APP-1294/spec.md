# APP-1294 — 다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1294/다운로드약관개인정보-페이지를-공유하면-ogurl제목설명이-홈-값으로-나갑니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 점검(2026-10-21)에서 찾았습니다. 운영의 `/download`·`/terms`·`/privacy` 를 열면 `<title>`·`description`·canonical 은 페이지 값인데 공유 카드 태그는 **홈 값 그대로**입니다.

| 주소 | 현재 `og:url` | 현재 `og:title` | 현재 `twitter:title` |
| -- | -- | -- | -- |
| `/download` | `https://heymoa.app` | HeyMoa(헤이모아) – AI 실시간 회의록 서비스 | 같음 |
| `/terms` | `https://heymoa.app` | 같음 | 같음 |
| `/privacy` | `https://heymoa.app` | 같음 | 같음 |

페이지가 `openGraph` 를 따로 안 주거나(약관·개인정보), 이미지만 덮어써서(다운로드) 사이트 공통값(`siteMetadataFor`)이 그대로 남은 것입니다. Open Graph 규약은 `og:url` 을 「그 객체의 canonical URL 이자 영구 ID」로 정의합니다([ogp.me](<https://ogp.me/>)). 약관·다운로드 링크를 공유하면 공유 카드가 홈과 같은 객체로 묶일 수 있습니다(플랫폼별 동작은 확인하지 못했습니다). 영어판(`/en/download` 등)도 같은 구조입니다.

같이 어긋난 곳: 가이드 허브·그룹·주제 페이지는 `openGraph` 를 통째로 새로 줘서 `og:site_name` 이 빠져 있습니다.

## 하는 것

- [ ] 다운로드·약관·개인정보가 자기 주소(`og:url`)·제목·설명을 공유 카드(Open Graph·Twitter)에 냅니다. 사이트 공통값(`siteName`·`locale`·이미지)은 유지합니다. 한 헬퍼에서 만들어 세 페이지가 같이 씁니다
- [ ] 가이드 허브·그룹·주제 페이지의 `openGraph` 에 `siteName` 을 더합니다. 카드 이미지는 파일 규칙(`opengraph-image`)이 계속 붙이므로 `images` 를 주지 않습니다
- [ ] vitest 로 세 페이지의 `og:url`·`og:title` 이 사이트 공통(홈) 값과 다르고 자기 주소·제목인지 지킵니다

## 안 하는 것

* `og:locale:alternate`. 구글은 쓰지 않고, 공유 카드 표시에 필요하지 않습니다
* 공유 이미지 교체·재생성

## 완료 기준

- [ ] 빌드 산출물의 `/download`·`/terms`·`/privacy` 와 `/en` 판의 `og:url` 이 각자 canonical 과 같고 `og:title`·`twitter:title` 이 `<title>` 계열 페이지 제목입니다 (빌드 서버 curl)
- [ ] `/help` 계열 `og:site_name` 이 `HeyMoa` 입니다
- [ ] `pnpm test:run`·`pnpm lint`·`pnpm typecheck`·`pnpm build` 통과

---

* 선행: <issue id="968963d0-217c-40fa-a4eb-a72ad68004b7" label="APP-1291" href="https://linear.app/minswon/issue/APP-1291/영어판이-published-locales-를-켜기-전까지-noindex-이고-sitemaphreflang-에서-빠진다" /> 위에 쌓습니다(`lib/i18n/metadata.ts` 가 겹칩니다)
* 관련: <issue id="fdcf3005-3b6d-4834-bf73-93a5f397a789" label="APP-1235" href="https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임" />(SEO 전반), <issue id="fc5da4cc-7576-4a31-94f6-ed7825e24aa2" label="APP-1274" href="https://linear.app/minswon/issue/APP-1274/사이트-공유-카드-이미지-교체" />(공유 카드 이미지)
```

### Linear 댓글 원문

#### 댓글 402770ff-e665-4410-8e31-4d5ef2ed526f

```json
{
  "id": "402770ff-e665-4410-8e31-4d5ef2ed526f",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:56.383Z",
  "updatedAt": "2026-10-21T15:47:56.367Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/7ae8ec56 (운영 반영 main `e318e5c0`)

**된 것**
- 다운로드·약관·개인정보 페이지가 자기 og:url 을 냅니다. 운영에서 `/download`·`/terms`·`/privacy` 의 og:url 이 각 주소인 것을 확인했습니다

**안 된 것**
- SNS 공유 미리보기 캐시는 각 서비스가 새로 읽을 때까지 예전 카드가 보일 수 있습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 78aafe86-bb4b-4c0a-b068-fa7a7c8e9781

```json
{
  "id": "78aafe86-bb4b-4c0a-b068-fa7a7c8e9781",
  "attachments": [],
  "createdAt": "2026-10-21T14:42:49.403Z",
  "updatedAt": "2026-10-21T14:42:49.366Z",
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

1. `lib/i18n/metadata.ts` 에 공유 카드 헬퍼를 두고 다운로드·약관·개인정보가 자기 주소·제목·설명을 내게 합니다
2. 가이드 허브·그룹·주제 `openGraph` 에 `siteName` 을 더합니다(이미지는 파일 규칙에 맡김)
3. 빌드 산출물을 curl 로 읽어 ko·en 여섯 페이지의 `og:url` 을 확인합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1294",
  "uuid": "efbe7f6c-3428-463e-8c75-f613393c7bb1",
  "title": "다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1294/다운로드약관개인정보-페이지를-공유하면-ogurl제목설명이-홈-값으로-나갑니다",
  "gitBranchName": "feature/app-1294-다운로드약관개인정보-페이지를",
  "createdAt": "2026-10-21T14:41:16.692Z",
  "updatedAt": "2026-10-30T04:13:26.427Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:09.687Z",
  "startedAt": "2026-10-21T14:41:17.004Z",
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
      "startedAt": "2026-10-21T14:41:16.692Z",
      "endedAt": "2026-10-21T15:48:09.912Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:09.912Z",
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
      }
    ],
    "duplicateOf": null
  }
}
```

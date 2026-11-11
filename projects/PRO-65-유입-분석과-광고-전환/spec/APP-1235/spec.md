# APP-1235 — HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
두 표기(HeyMoa·헤이모아)가 제목·설명·본문·구조화 데이터·OG 에 자연스럽게 들어가게 하고, 가이드 페이지별 메타·JSON-LD(BreadcrumbList·TechArticle·FAQPage)·sitemap·OG 이미지를 갖춥니다. 소유 확인 메타 자리는 환경 변수로만 둡니다.
```

### Linear 댓글 원문

#### 댓글 61ea31e6-7512-463e-ab67-bdd2f74891d0

```json
{
  "id": "61ea31e6-7512-463e-ab67-bdd2f74891d0",
  "attachments": [],
  "createdAt": "2026-10-18T13:45:16.795Z",
  "updatedAt": "2026-10-18T13:45:16.762Z",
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
번호 안내: 커밋 3161dc04 는 영상(Linear 에서는 APP-1236), bf365d35 는 SEO(이 이슈, APP-1235)인데 커밋 제목의 번호가 서로 바뀌어 있습니다. 이미 main 에 push 된 이력이라 고치지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1235",
  "uuid": "fdcf3005-3b6d-4834-bf73-93a5f397a789",
  "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임",
  "gitBranchName": "feature/app-1235-heymoa헤이모아-검색-노출seo을-사이트",
  "createdAt": "2026-10-18T12:15:51.603Z",
  "updatedAt": "2026-10-30T04:13:26.427Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T13:42:55.569Z",
  "startedAt": "2026-10-18T12:15:51.767Z",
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
      "startedAt": "2026-10-18T12:15:51.603Z",
      "endedAt": "2026-10-18T13:42:55.589Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T13:42:55.589Z",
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
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      },
      {
        "id": "APP-1295",
        "title": "로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다"
      },
      {
        "id": "APP-1294",
        "title": "다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다"
      },
      {
        "id": "APP-1293",
        "title": "sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

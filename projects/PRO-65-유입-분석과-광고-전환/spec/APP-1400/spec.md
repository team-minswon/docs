# APP-1400 — 공유 이미지(OG)를 메인 페이지 그림 하나로 통일

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1400/공유-이미지og를-메인-페이지-그림-하나로-통일)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

가이드(/help·그룹·문서)와 다운로드 페이지는 페이지마다 따로 그린 공유 카드(opengraph-image.tsx)를 냈다. 공유 이미지를 메인 페이지 그림(`app/opengraph-image.png`) 하나로 통일한다.

## 할 일

* 모든 마케팅 페이지(ko·en)의 og:image·twitter:image 를 `/opengraph-image.png` 로 맞춘다.
* 페이지별 title·description 은 검색·공유 문구로 그대로 둔다.
* 더 쓰이지 않는 페이지별 OG 생성 파일·도우미·언어 문구를 지운다.

## 확인

빌드 산출물에서 /, /help, /help 하위, /privacy, /terms, /download, /en 의 og:image·twitter:image 가 같은 주소인지 본다.
```

### Linear 댓글 원문

#### 댓글 6118457c-0ea4-442d-a45e-233b2f1e92dd

```json
{
  "id": "6118457c-0ea4-442d-a45e-233b2f1e92dd",
  "attachments": [],
  "createdAt": "2026-10-23T09:44:32.222Z",
  "updatedAt": "2026-10-23T09:44:32.201Z",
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
web `6276c316` 로 운영 반영(이후 main `b344306f` 포함, Vercel success).

**된 것**
- ko·en 모든 마케팅 페이지의 og:image·twitter:image 를 `/opengraph-image.png` 하나로 통일, 페이지별 OG 생성 파일 4개와 `lib/help/og*` 삭제. 빌드 서버에서 /, /help·하위, /privacy, /terms, /download, /en 하위 13곳이 같은 주소임을 확인.

**안 된 것**
- `marketing-routes.ts` 의 opengraph-image 제외 규칙이 더는 쓰이지 않지만 남아 있음(무해).

**설계와 달라진 것**
- 없습니다. 페이지별 title·description 은 그대로입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1400",
  "uuid": "001ee868-ff0c-4a3d-9029-69e3d300b51b",
  "title": "공유 이미지(OG)를 메인 페이지 그림 하나로 통일",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1400/공유-이미지og를-메인-페이지-그림-하나로-통일",
  "gitBranchName": "feature/app-1400-공유-이미지og를-메인-페이지-그림-하나로",
  "createdAt": "2026-10-23T00:53:07.847Z",
  "updatedAt": "2026-10-23T13:27:36.764Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T09:44:29.585Z",
  "startedAt": "2026-10-23T00:53:07.935Z",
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
      "startedAt": "2026-10-23T00:53:07.847Z",
      "endedAt": "2026-10-23T09:44:29.607Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T09:44:29.607Z",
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
        "id": "APP-1419",
        "title": "마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1296 — 영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1296/영어-사용-가이드의-시작하기-그룹과-첫-페이지가-같은-제목getting-started-heymoa-guide이라-검색-결과에서)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 점검(2026-10-21)에서 운영 영어판(`/en/...`) 43쪽의 `<title>` 을 전부 읽었더니 두 곳이 같았습니다.

| 주소 | `<title>` |
| -- | -- |
| `/en/help/start` (그룹) | Getting started · HeyMoa Guide |
| `/en/help/start/getting-started` (첫 페이지) | Getting started · HeyMoa Guide |

한국어판은 「시작하기」·「처음 시작하기」로 구분됩니다. 제목이 같으면 검색 결과에서 두 페이지가 같은 항목처럼 보이고 구글이 둘을 중복으로 취급하거나 제목을 다시 쓸 수 있습니다. 그 밖의 42쪽은 영어판 제목·설명이 유일합니다.

## 하는 것

- [ ] 첫 페이지(`content/help/en/start/getting-started.md`)의 제목을 그룹과 다른 이름으로 바꿉니다. 이 제목을 직접 쓰는 테스트·검색 색인이 있으면 같이 고칩니다
- [ ] 영어판 제목이 유일한지 지키는 vitest 를 더합니다(없다면)

## 안 하는 것

* 영어 설명(description)의 길이 손질. 최대 197자인 곳이 있으나 구글이 알아서 잘라 보이는 것이라 오류가 아닙니다

## 완료 기준

- [ ] 빌드 산출물의 영어판 가이드 `<title>` 에 중복이 없습니다 (빌드 서버 curl)
- [ ] `pnpm test:run`·`pnpm lint`·`pnpm typecheck`·`pnpm build` 통과

---

* 관련: <issue id="a4f66cd0-188c-4ae8-b409-566aee8fdc04" label="APP-1282" href="https://linear.app/minswon/issue/APP-1282/사용-가이드-영어판과-언어별-검색계측" />(사용 가이드 영어판)
```

### Linear 댓글 원문

#### 댓글 e3c96950-10ac-4009-96b4-0f4c0454b96a

```json
{
  "id": "e3c96950-10ac-4009-96b4-0f4c0454b96a",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:59.659Z",
  "updatedAt": "2026-10-21T15:48:20.890Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/e318e5c0

**된 것**
- 영어 가이드 「시작하기」 그룹과 첫 페이지 제목이 겹치지 않습니다. 운영에서 `/en/help/start` 는 「Getting started · HeyMoa Guide」, `/en/help/start/getting-started` 는 「Quick start · HeyMoa Guide」인 것을 확인했습니다

**안 된 것**
- 검색 결과 제목은 다음 색인 때 바뀝니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 d229208e-1f08-4a98-a709-bfafacfe8bdb

```json
{
  "id": "d229208e-1f08-4a98-a709-bfafacfe8bdb",
  "attachments": [],
  "createdAt": "2026-10-21T14:42:52.552Z",
  "updatedAt": "2026-10-21T14:42:52.526Z",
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
착수합니다. APP-1293 과 같은 워크트리(`feature/app-1293-seo-fixes`)에서 커밋을 따로 만듭니다. 영어 첫 페이지 제목을 바꾸고, 이 제목을 쓰는 테스트·색인이 있는지 `grep` 으로 먼저 봅니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1296",
  "uuid": "ff774ad2-ce91-4d52-91af-38cf36be24c0",
  "title": "영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1296/영어-사용-가이드의-시작하기-그룹과-첫-페이지가-같은-제목getting-started-heymoa-guide이라-검색-결과에서",
  "gitBranchName": "feature/app-1296-영어-사용-가이드의-「시작하기」-그룹과",
  "createdAt": "2026-10-21T14:42:40.556Z",
  "updatedAt": "2026-10-30T04:13:26.427Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:13.485Z",
  "startedAt": "2026-10-21T14:42:40.649Z",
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
      "startedAt": "2026-10-21T14:42:40.556Z",
      "endedAt": "2026-10-21T15:48:13.507Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:13.507Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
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
        "id": "APP-1282",
        "title": "사용 가이드 영어판과 언어별 검색·계측"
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

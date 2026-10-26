# APP-1321 — server 하네스의 PR·운영 규칙이 최근 지시와 어긋남

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1321](https://linear.app/minswon/issue/APP-1321/server-하네스의-pr운영-규칙이-최근-지시와-어긋남). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
pr-flow 가 「이슈마다 PR」·「병합 전 codex 리뷰」를 전제로 하고, 운영 DB·배포에 대한 사용자 지시가 하네스에 없습니다.

**반영할 것**

* 여러 이슈를 한 브랜치·PR 하나로 모음(Actions 한도), squash 제목 `[APP-a·b·c] 제목 (#N)`, 커밋은 이슈마다 나누고 본문에 번호. 직접 push 금지 유지
* codex 리뷰는 사용자가 요청할 때만
* 운영 안전: 운영 DB 는 매번 허락 뒤 읽기 전용, 운영에서 시험·쓰기 금지, lab 터널·임시 파일 정리, 배포는 명시적 지시 때만

문서(하네스)만 바뀝니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1321",
  "uuid": "f83b49ce-bae4-464a-b091-83b8a54d346e",
  "title": "server 하네스의 PR·운영 규칙이 최근 지시와 어긋남",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1321/server-하네스의-pr운영-규칙이-최근-지시와-어긋남",
  "gitBranchName": "feature/app-1321-server-하네스의-pr운영-규칙이-최근-지시와-어긋남",
  "createdAt": "2026-10-21T16:50:32.142Z",
  "updatedAt": "2026-10-21T16:54:45.122Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:54:45.101Z",
  "startedAt": "2026-10-21T16:50:32.208Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "7f224981-339e-4296-a834-edbced9e2d69",
      "title": "[APP-1321] server 하네스의 PR·운영 규칙을 최근 지시에 맞춤",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/496"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T16:50:32.142Z",
      "endedAt": "2026-10-21T16:54:45.118Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:54:45.118Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### f827d0b0-1b6f-413f-91dc-3b81e0167502


```json
{
  "id": "f827d0b0-1b6f-413f-91dc-3b81e0167502",
  "attachments": [],
  "createdAt": "2026-10-21T16:54:50.951Z",
  "updatedAt": "2026-10-21T16:54:50.879Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/e1dbb607 (PR #496)

**된 것**
- `pr-flow`: 여러 이슈를 한 브랜치·PR 하나로 모으는 절(`[APP-a·b·c] 제목 (#N)`, 커밋은 이슈마다), codex 리뷰는 요청할 때만
- `pr-flow` 「운영은 건드리지 않습니다」: 운영 DB 는 매번 허락 뒤 읽기 전용, 운영 시험·쓰기 금지, 터널·임시 파일 정리, 배포는 명시 지시 때만
- `issue-tracking`·README·PR 템플릿(codex 체크에 「요청한 경우」) 정합

**안 된 것**
- 문서만 바뀌어 gradle 빌드는 돌리지 않았습니다

**설계와 달라진 것**
- 없습니다
```


#### 2002c544-1625-49ec-b566-8d84b52339db


```json
{
  "id": "2002c544-1625-49ec-b566-8d84b52339db",
  "attachments": [],
  "createdAt": "2026-10-21T16:50:39.855Z",
  "updatedAt": "2026-10-21T16:50:39.841Z",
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
착수합니다.
- pr-flow 에 여러 이슈 한 PR 모으기·squash 제목 꼴을 넣고, codex 리뷰를 「요청 시」로 바꿉니다
- 운영 안전(운영 DB 읽기 전용·허락, 운영 시험 금지, 배포는 명시 지시 때만)은 pr-flow 에 절로 둡니다
- 문서만 바뀌므로 PR 을 열고 병합은 하지 않습니다
```

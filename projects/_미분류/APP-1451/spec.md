# APP-1451 — 타임라인에서 1시간 넘는 시각(1:44:29)이 두 줄로 끊김

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1451/타임라인에서-1시간-넘는-시각14429이-두-줄로-끊김)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
타임라인 항목·근거 카드의 시각 칸이 44px·40px로 고정돼 `1:44:29`처럼 시간이 붙으면 「1:44:2 / 9」로 줄바꿈된다. 시각 칸을 56px·52px로 넓히고 `whitespace-nowrap`, 세로 연결선 위치(left 63→75px)를 맞춘다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1451",
  "uuid": "231391a7-4c1f-494c-8e3e-a1e37ae6f25c",
  "title": "타임라인에서 1시간 넘는 시각(1:44:29)이 두 줄로 끊김",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1451/타임라인에서-1시간-넘는-시각14429이-두-줄로-끊김",
  "gitBranchName": "feature/app-1451-타임라인에서-1시간-넘는-시각14429이",
  "createdAt": "2026-10-24T17:48:15.789Z",
  "updatedAt": "2026-10-24T17:48:15.789Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:48:15.860Z",
  "startedAt": null,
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
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:48:15.789Z",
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
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1451",
  "uuid": "231391a7-4c1f-494c-8e3e-a1e37ae6f25c",
  "title": "타임라인에서 1시간 넘는 시각(1:44:29)이 두 줄로 끊김",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:48:15.789Z",
  "updatedAt": "2026-10-24T17:48:15.789Z",
  "url": "https://linear.app/minswon/issue/APP-1451/타임라인에서-1시간-넘는-시각14429이-두-줄로-끊김"
}
```

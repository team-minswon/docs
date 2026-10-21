# APP-1222 — 사이드바에서 프로젝트를 고른 뒤 할 일로 가도 그 프로젝트가 계속 선택된 채로 남습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1222/사이드바에서-프로젝트를-고른-뒤-할-일로-가도-그-프로젝트가-계속-선택된-채로-남습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
`workspace-sidebar.tsx` 의 프로젝트 항목은 `isActive={selectedProjectId === project.projectId}` 로 현재 화면(할 일)을 보지 않아, 「모든 노트」(`&& !onTasks`)와 달리 할 일 화면에서도 마지막에 고른 프로젝트가 선택 색으로 남습니다. 할 일 화면에서는 프로젝트 항목을 선택으로 그리지 않습니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1222",
  "uuid": "43b2598b-33b7-4bbf-b7af-b6d805502a0c",
  "title": "사이드바에서 프로젝트를 고른 뒤 할 일로 가도 그 프로젝트가 계속 선택된 채로 남습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1222/사이드바에서-프로젝트를-고른-뒤-할-일로-가도-그-프로젝트가-계속-선택된-채로-남습니다",
  "gitBranchName": "feature/app-1222-사이드바에서-프로젝트를-고른-뒤-할-일로-가도-그",
  "createdAt": "2026-10-18T10:29:45.665Z",
  "updatedAt": "2026-10-18T10:30:09.466Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:30:09.366Z",
  "startedAt": "2026-10-18T10:29:45.731Z",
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
      "startedAt": "2026-10-18T10:29:45.665Z",
      "endedAt": "2026-10-18T10:30:09.450Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:30:09.450Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

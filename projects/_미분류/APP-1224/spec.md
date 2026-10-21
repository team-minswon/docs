# APP-1224 — 새 회의 만들기 창의 이름이 빈 칸이고 안내 문장이 한 줄로 이어집니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1224/새-회의-만들기-창의-이름이-빈-칸이고-안내-문장이-한-줄로-이어집니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
`components/workspace/new-meeting-dialog.tsx`: 회의 이름 입력이 빈 칸으로 열려 매번 이름을 새로 지어야 하고, 안내문(「이름을 지어 두면 나중에 찾기 쉽습니다. 기록은 만든 뒤에 시작합니다.」)이 두 문장이 이어져 줄 끝에서 「시작 / 합니다」로 끊깁니다. 열 때마다 오늘 날짜로 「MM/DD 회의록」을 채우고(전체 선택 상태라 바로 덮어쓸 수 있음), 안내문은 문장마다 줄을 나눕니다. 만들기 전 이름을 지우면 다시 필수로 막습니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1224",
  "uuid": "6099c8d4-9113-483b-86a8-dbc292c02d6c",
  "title": "새 회의 만들기 창의 이름이 빈 칸이고 안내 문장이 한 줄로 이어집니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1224/새-회의-만들기-창의-이름이-빈-칸이고-안내-문장이-한-줄로-이어집니다",
  "gitBranchName": "feature/app-1224-새-회의-만들기-창의-이름이-빈-칸이고-안내-문장이",
  "createdAt": "2026-10-18T10:45:10.918Z",
  "updatedAt": "2026-10-18T10:47:04.558Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:47:04.515Z",
  "startedAt": "2026-10-18T10:45:10.968Z",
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
      "startedAt": "2026-10-18T10:45:10.918Z",
      "endedAt": "2026-10-18T10:47:04.534Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:47:04.534Z",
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

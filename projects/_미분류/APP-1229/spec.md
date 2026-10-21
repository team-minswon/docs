# APP-1229 — smoke e2e 의 노트 행 메뉴 클릭이 아바타 링크에 가로채여 실패합니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1229/smoke-e2e-의-노트-행-메뉴-클릭이-아바타-링크에-가로채여-실패합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
<issue id="614291cb-57f2-4b82-b830-4dc5dbcfca93" href="https://linear.app/minswon/issue/APP-1220/노트-목록-행이-참석자를-3명까지만-보여-주고-메뉴-자리가-비어-있습니다">APP-1220</issue> 이후 행의 「⋯」 는 행에 포인터를 올려야 눌립니다(그 전에는 `pointer-events-none`). `e2e/smoke.spec.ts` 의 「clears the note row spinner…」가 hover 없이 바로 눌러 아바타가 든 「노트 열기」 링크에 가로채여 실패했습니다(처음에는 안내 카드 탓으로 잘못 짚음 — 실제 원인은 이쪽). 시험이 먼저 행에 hover 한 뒤 누릅니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1229",
  "uuid": "f1c7ad87-ba02-417b-a503-57671a28598e",
  "title": "smoke e2e 의 노트 행 메뉴 클릭이 아바타 링크에 가로채여 실패합니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1229/smoke-e2e-의-노트-행-메뉴-클릭이-아바타-링크에-가로채여-실패합니다",
  "gitBranchName": "feature/app-1229-smoke-e2e-의-노트-행-메뉴-클릭이-아바타-링크에-가로채여",
  "createdAt": "2026-10-18T11:49:50.766Z",
  "updatedAt": "2026-10-18T11:51:53.443Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T11:51:53.434Z",
  "startedAt": "2026-10-18T11:49:50.814Z",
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
      "startedAt": "2026-10-18T11:49:50.766Z",
      "endedAt": "2026-10-18T11:51:53.443Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T11:51:53.443Z",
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
    "relatedTo": [
      {
        "id": "APP-1220",
        "title": "노트 목록 행이 참석자를 3명까지만 보여 주고 메뉴 자리가 비어 있습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

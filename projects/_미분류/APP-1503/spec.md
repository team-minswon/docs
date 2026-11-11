# APP-1503 — 연결 지도의 「+N일」 간격이 무엇 기준인지 알기 어려움

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1503/연결-지도의-n일-간격이-무엇-기준인지-알기-어려움)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
프로젝트 연결 지도의 회의 칸 머리와 안건 포커스 화면에 「+5일」 같은 간격이 붙습니다. 이 값은 바로 앞 회의와의 날짜 차이인데, 안건이 이어진 회의와의 간격으로 읽히기 쉽습니다. 날짜가 바로 옆에 있어 간격을 따로 적을 필요도 없습니다.

**할 일**

* 연결 지도 회의 칸 머리(넓은 칸·좁은 칸)의 「+N일」을 지웁니다.
* 안건 포커스 화면 상단 회의 칸의 「+N일」을 지웁니다.
* 안건 포커스 화면에서 이어진 두 점 사이 선 위의 「+N일」도 같은 표기라 함께 지웁니다.
* 쓰지 않게 되는 간격 계산(`daysAfterPrevious`·`daysBetween`)과 그 테스트를 지웁니다.
```

### Linear 댓글 원문

#### 댓글 05e11e41-7b94-44d2-a502-94b4fa3a5373

```json
{
  "id": "05e11e41-7b94-44d2-a502-94b4fa3a5373",
  "attachments": [],
  "createdAt": "2026-11-04T13:59:35.692Z",
  "updatedAt": "2026-11-04T13:59:35.458Z",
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
머지: b958e9de (dev·main push)

**된 것**
- 연결 지도 회의 칸 머리(접힘·펼침)와 안건 포커스 화면 머리·이어짐 선 위의 「+N일」을 지웠습니다. 목 모드에서 지도(칸 펼침 포함)와 포커스 화면을 열어 「+N일」 0건, 날짜 가운데 정렬 유지를 확인했습니다.
- 쓰지 않게 된 `daysAfterPrevious`·`daysBetween` 과 그 테스트를 지웠습니다.
- test:run(3384 통과)·lint·typecheck·build 통과. e2e 287 통과, 병렬에서만 흔들린 2건(`agent-panel.spec.ts:132`, `smoke.spec.ts:1601`)은 `--workers=1` 단독 재실행 통과.

**안 된 것**
- 운영 화면은 Vercel 배포 뒤 직접 보지 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1503",
  "uuid": "c5972343-f92a-4226-8c97-404a75ba0081",
  "title": "연결 지도의 「+N일」 간격이 무엇 기준인지 알기 어려움",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1503/연결-지도의-n일-간격이-무엇-기준인지-알기-어려움",
  "gitBranchName": "feature/app-1503-연결-지도의-「n일」-간격이-무엇",
  "createdAt": "2026-11-04T13:51:27.099Z",
  "updatedAt": "2026-11-04T13:59:37.146Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T13:59:37.104Z",
  "startedAt": "2026-11-04T13:51:27.181Z",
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
      "startedAt": "2026-11-04T13:51:27.099Z",
      "endedAt": "2026-11-04T13:59:37.134Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T13:59:37.134Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

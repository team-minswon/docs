# APP-1449 — 타임라인 「앞선 논의」로 가면 그 묶음에 형광펜을 긋고, 안건 시간 범위가 거꾸로 서지 않게 한다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1449/타임라인-앞선-논의로-가면-그-묶음에-형광펜을-긋고-안건-시간-범위가-거꾸로-서지-않게-한다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 「타임라인」 탭에서 안건 묶음 머리의 「앞선 논의 HH:MM」 링크는 필터를 풀고 그 묶음을 펼쳐 맨 위로 스크롤하기만 했다. 이동한 곳이 어디인지 바로 보이지 않았다. 머리의 시간 범위도 「55:25 – 53:28」처럼 끝이 시작보다 앞서거나, 「51:31 – 51:31」처럼 같은 시각을 두 번 쓰는 경우가 있었다.

## 할 일

* 「앞선 논의」를 누르면 그 묶음을 펼치고 가운데로 스크롤한 뒤, 요약의 「타임라인에서 보기」(<issue id="05c8d1f3-cb0e-47de-a2b1-5a0bf7156729" label="APP-1290" href="https://linear.app/minswon/issue/APP-1290/이어짐-링크로-이동한-안건을-형광펜으로-강조" />)와 같은 `evidenceMarkOf` 형광펜을 머리에 긋는다. 획이 끝나면 걷어 내고, reduced-motion에서는 기존 CSS가 움직임을 끈다.
* 묶음의 시작과 끝은 근거 시각의 최소·최대로 잡는다. 지금은 첫 근거 시각과 다음 묶음의 첫 근거 시각을 쓰는데, 근거가 만든 순서(createdSequence)로 정렬되어 있어 시각이 거꾸로 설 수 있다.
* 시작과 끝이 같으면 시각을 하나만 쓴다(타임라인 머리, 회의록 내보내기).

## 완료 기준

* 앞선 논의를 클릭하면 대상 묶음 머리에 `.evidence-mark`가 붙고, 묶음이 펼쳐지고, `scrollIntoView({ block: "center" })`가 호출되며, 시간이 지나면 표시가 사라진다.
* 근거 시각이 역순인 묶음도 시작이 끝보다 늦지 않다.
* lint·typecheck·test:run·build 통과.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1449",
  "uuid": "237e0298-dc55-47af-b740-ccce4c2a221f",
  "title": "타임라인 「앞선 논의」로 가면 그 묶음에 형광펜을 긋고, 안건 시간 범위가 거꾸로 서지 않게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1449/타임라인-앞선-논의로-가면-그-묶음에-형광펜을-긋고-안건-시간-범위가-거꾸로-서지-않게-한다",
  "gitBranchName": "feature/app-1449-타임라인-「앞선-논의」로-가면-그",
  "createdAt": "2026-10-24T17:41:37.849Z",
  "updatedAt": "2026-10-29T04:49:45.260Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T04:49:45.211Z",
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
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-24T17:41:37.849Z",
      "endedAt": "2026-10-29T04:49:45.250Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T04:49:45.250Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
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
  "id": "APP-1449",
  "uuid": "237e0298-dc55-47af-b740-ccce4c2a221f",
  "title": "타임라인 「앞선 논의」로 가면 그 묶음에 형광펜을 긋고, 안건 시간 범위가 거꾸로 서지 않게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:41:37.849Z",
  "updatedAt": "2026-10-29T04:49:45.260Z",
  "url": "https://linear.app/minswon/issue/APP-1449/타임라인-앞선-논의로-가면-그-묶음에-형광펜을-긋고-안건-시간-범위가-거꾸로-서지-않게-한다"
}
```

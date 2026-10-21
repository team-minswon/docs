# APP-1165 — 화자 패널 띠에 올리면 그 시각(mm:ss)을 커서를 따라 바로 보여줍니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1165/화자-패널-띠에-올리면-그-시각mmss을-커서를-따라-바로-보여줍니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

<issue id="12b17977-adc7-4df5-9246-4a4ba347b1a7" href="https://linear.app/minswon/issue/APP-1164/화자-패널-띠에-그-화자의-발화-지점을-표시하고-눌러서-그-시각으로-이동합니다">APP-1164</issue> 까지 띠 칸에 브라우저 기본 `title` 로 시각을 넣었지만, 기본 툴팁은 1초쯤 지연되고 커서를 따라오지 않아 사실상 안 보입니다.

## 할 일

* 띠에 올리면 커서 x 위치의 회의 시각(mm:ss)을 **지연 없이** 라벨로 보여주고, 세로 가이드선을 긋습니다
* 칸 단위가 아니라 커서 위치 기준 시각입니다(눌렀을 때 이동 기준과 같은 계산)
* `title` 은 제거합니다

## 하는 일 아닌 것

화자 바, 현재 위치 계산 방식 변경(별도 이슈).
```

### Linear 댓글 원문

#### 댓글 618da73d-2cea-47ad-a77f-85860d1ed827

```json
{
  "id": "618da73d-2cea-47ad-a77f-85860d1ed827",
  "attachments": [],
  "createdAt": "2026-10-17T04:31:48.031Z",
  "updatedAt": "2026-10-17T04:31:48.001Z",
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
머지: 8fd5a774

**된 것**
- 띠에 올리면 커서 위치의 회의 시각(mm:ss)이 지연 없이 뜨고 세로 가이드선이 따라옴 (vitest + MSW 화면 확인)
- 기본 `title` 제거

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1165",
  "uuid": "de43c839-c165-407b-b787-7f10e83c8e72",
  "title": "화자 패널 띠에 올리면 그 시각(mm:ss)을 커서를 따라 바로 보여줍니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1165/화자-패널-띠에-올리면-그-시각mmss을-커서를-따라-바로-보여줍니다",
  "gitBranchName": "feature/app-1165-화자-패널-띠에-올리면-그-시각mmss을-커서를-따라-바로",
  "createdAt": "2026-10-17T04:30:25.552Z",
  "updatedAt": "2026-10-17T04:31:49.550Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:31:49.523Z",
  "startedAt": "2026-10-17T04:30:25.616Z",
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
      "startedAt": "2026-10-17T04:30:25.552Z",
      "endedAt": "2026-10-17T04:31:49.543Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:31:49.543Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1164",
        "title": "화자 패널 띠에 그 화자의 발화 지점을 표시하고 눌러서 그 시각으로 이동합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

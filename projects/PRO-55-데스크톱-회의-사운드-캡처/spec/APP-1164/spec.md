# APP-1164 — 화자 패널 띠에 그 화자의 발화 지점을 표시하고 눌러서 그 시각으로 이동합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1164/화자-패널-띠에-그-화자의-발화-지점을-표시하고-눌러서-그-시각으로-이동합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

<issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다">APP-1163</issue> 으로 「다음 발화로 n / m」이 생겼지만, 띠(타임라인)는 말한 양만 보여줘서 **어느 지점으로 이동하게 되는지**, 지금 몇 번째 위치인지 알 수 없습니다. 띠를 직접 눌러 그 시각으로 갈 수도 없습니다.

## 할 일

* 띠 위에 그 화자의 이동 대상 발화 지점을 작은 표시로 올립니다. **지금 위치(마지막으로 이동한 발화)는 강조색**으로 구분합니다
* 띠의 칸을 누르면 그 시각 이후 첫 대상 발화로 이동하고, 「n / m」도 그 위치로 맞춥니다
* 기존 hover 시각 표시·키보드 접근(버튼)을 유지합니다

## 하는 일 아닌 것

화자별 색 체계, 음성 재생, 발화 인용 미리보기.
```

### Linear 댓글 원문

#### 댓글 19c36e6a-6b05-4ada-946a-4a1d311ffd7d

```json
{
  "id": "19c36e6a-6b05-4ada-946a-4a1d311ffd7d",
  "attachments": [],
  "createdAt": "2026-10-17T04:25:12.435Z",
  "updatedAt": "2026-10-17T04:25:12.414Z",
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
머지: dc5511d3

**된 것**
- 띠 아래에 그 화자의 이동 대상 발화를 점으로 표시, 지금 위치는 강조색(파랑)
- 띠를 누르면 그 시각 이후 첫 대상 발화로 이동, 「n / m」은 지금 위치(안 갔으면 「N곳」)
- vitest + MSW 화면(Playwright 임시 스크립트)으로 확인

**안 된 것**
- 발화가 촘촘하면 점이 이어져 선처럼 보임(개별 구분은 어려움)
- 화자별 색 체계는 하지 않음(범위 밖)

**설계와 달라진 것**
- 「n / m」 의미를 「다음에 갈 위치」에서 「지금 위치」로 바꿈(점 강조와 일치시키려고)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1164",
  "uuid": "12b17977-adc7-4df5-9246-4a4ba347b1a7",
  "title": "화자 패널 띠에 그 화자의 발화 지점을 표시하고 눌러서 그 시각으로 이동합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1164/화자-패널-띠에-그-화자의-발화-지점을-표시하고-눌러서-그-시각으로-이동합니다",
  "gitBranchName": "feature/app-1164-화자-패널-띠에-그-화자의-발화-지점을-표시하고-눌러서-그",
  "createdAt": "2026-10-17T04:22:15.196Z",
  "updatedAt": "2026-10-17T04:30:25.795Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:25:13.668Z",
  "startedAt": "2026-10-17T04:22:15.309Z",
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
      "startedAt": "2026-10-17T04:22:15.196Z",
      "endedAt": "2026-10-17T04:25:13.681Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:25:13.681Z",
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
        "id": "APP-1163",
        "title": "화자 패널에서 그 사람의 다음 발화로 차례로 이동해 누구인지 알아보고 지정하게 합니다"
      },
      {
        "id": "APP-1165",
        "title": "화자 패널 띠에 올리면 그 시각(mm:ss)을 커서를 따라 바로 보여줍니다"
      }
    ],
    "duplicateOf": null
  }
}
```

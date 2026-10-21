# APP-1136 — 대시보드 데스크톱 앱 카드에도 웹과 앱의 차이 보기(?) 버튼을 둡니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1136/대시보드-데스크톱-앱-카드에도-웹과-앱의-차이-보기-버튼을-둡니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

사이드바에는 「웹과 데스크톱 앱, 무엇이 다른가요?」 창을 여는 ⓘ 버튼이 있지만(<issue id="5c2d8326-c58c-4e87-9dda-3c2338cf23ef" href="https://linear.app/minswon/issue/APP-1126/사이드바에-데스크톱-앱-받기-항목과-웹앱-차이-설명-창을-둡니다">APP-1126</issue>), 대시보드의 「온라인 회의도 기록하세요」 카드(<issue id="4175a42a-1724-454f-a1f8-38fbd1cb1911" href="https://linear.app/minswon/issue/APP-1124/대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내-카드를-둡니다">APP-1124</issue>)에는 없습니다. 카드를 읽고 「그래서 웹과 뭐가 다른데?」가 궁금한 사람이 바로 눌러 볼 수 있어야 합니다.

## 할 일

* 카드의 「데스크톱 앱 받기」 옆(닫기 버튼 앞)에 ? 아이콘 버튼을 두고, 누르면 같은 차이 설명 창(`DesktopCompareDialog`)을 엽니다
* 접근 이름은 「웹과 데스크톱 앱의 차이 보기」로 사이드바와 맞춥니다
* 테스트를 추가합니다

## 안 하는 것

창 내용 변경, 사이드바 항목 변경.
```

### Linear 댓글 원문

#### 댓글 3c73a18f-8498-4827-856c-eacf1647c41d

```json
{
  "id": "3c73a18f-8498-4827-856c-eacf1647c41d",
  "attachments": [],
  "createdAt": "2026-10-16T09:30:15.628Z",
  "updatedAt": "2026-10-16T09:30:15.610Z",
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
머지: d5368c8 (dev, 로컬 squash). main은 아직 올리지 않았습니다.

**된 것**
- 대시보드의 「온라인 회의도 기록하세요」 카드에서 「데스크톱 앱 받기」 옆에 ? 버튼을 두었습니다. 누르면 사이드바와 같은 「웹과 데스크톱 앱, 무엇이 다른가요?」 슬라이드 창이 열립니다. 접근 이름은 「웹과 데스크톱 앱의 차이 보기」로 사이드바와 같고 hover하면 「웹과 뭐가 다른가요?」가 뜹니다
- 검증: vitest 2460개(테스트 1개 추가), lint·typecheck·build, codex 리뷰 지적 없음. 목 환경에서 실제 브라우저로 카드를 찍어 확인하고 ? 클릭 시 창이 열리는 것을 확인했습니다

**안 된 것**
- 운영 반영은 `dev`를 `main`에 올릴 때 함께 나갑니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1136",
  "uuid": "878b6b46-589a-42f4-8018-ee04c2d3ec52",
  "title": "대시보드 데스크톱 앱 카드에도 웹과 앱의 차이 보기(?) 버튼을 둡니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1136/대시보드-데스크톱-앱-카드에도-웹과-앱의-차이-보기-버튼을-둡니다",
  "gitBranchName": "feature/app-1136-대시보드-데스크톱-앱-카드에도-웹과-앱의-차이-보기",
  "createdAt": "2026-10-16T09:28:11.058Z",
  "updatedAt": "2026-10-16T09:30:17.178Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T09:30:17.129Z",
  "startedAt": "2026-10-16T09:28:11.163Z",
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
    "Feature"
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
      "startedAt": "2026-10-16T09:28:11.058Z",
      "endedAt": "2026-10-16T09:30:17.165Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T09:30:17.165Z",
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
        "id": "APP-1124",
        "title": "대시보드에 온라인 회의를 기록하는 데스크톱 앱 안내 카드를 둡니다"
      },
      {
        "id": "APP-1126",
        "title": "사이드바에 데스크톱 앱 받기 항목과 웹·앱 차이 설명 창을 둡니다"
      }
    ],
    "duplicateOf": null
  }
}
```

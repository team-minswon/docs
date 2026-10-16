# APP-1094 — 메뉴 막대에서 뷰어로 보는 회의가 얼마나 진행됐는지 경과 시간을 보여 준다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1094/메뉴-막대에서-뷰어로-보는-회의가-얼마나-진행됐는지-경과-시간을-보여-준다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

[APP-1092](<https://linear.app/minswon/issue/APP-1092>) 로 뷰어로 보는 회의가 팝오버에 뜨지만, 내 녹음과 달리 경과 시간이 없습니다(시작 시각을 주는 경로가 없었습니다). [APP-1093](<https://linear.app/minswon/issue/APP-1093>) 의 진행 중 회의 목록에 현재 세션 시작 시각(`activeSessionStartedAt`)이 들어와, 이제 알 수 있습니다.

## 할 일

* 네이티브: 뷰어 타임라인의 노트가 진행 중 회의 목록에 있으면 그 시작 시각으로 경과 시간을 계산해, 팝오버 머리의 시간과 macOS 메뉴 막대 제목(`m:ss`), 툴팁에 보여 줍니다. 계약은 바꾸지 않습니다
* 목록에 없으면(다른 워크스페이스 등) 지금처럼 시간 없이 보입니다
* 단위 테스트를 맞춥니다

## 안 하는 것

* 일시정지 구간을 뺀 누적 녹음 시간(현재 세션 시작 기준 경과만)

## 배포

* 네이티브 변경이라 앱 새 빌드가 필요합니다
```

## 댓글 원문

### 댓글 334b4e78-ff85-40fe-b9a7-b6c8e7e82d2a

```json
{
  "id": "334b4e78-ff85-40fe-b9a7-b6c8e7e82d2a",
  "attachments": [],
  "createdAt": "2026-10-13T12:44:32.477Z",
  "updatedAt": "2026-10-13T12:44:32.451Z",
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
머지: dev·main 5336440 (squash 후 main ff)

**된 것**
- 뷰어 타임라인의 노트가 진행 중 회의 목록에 있으면 그 현재 세션 시작 시각으로 경과(`m:ss`)를 계산해 팝오버 머리 시간, macOS 메뉴 막대 제목, 툴팁에 보여 줍니다. 계약 변경 없음
- 목록에 없으면 시간 없이 보입니다. 단위 테스트(macOS 메뉴 막대 제목은 darwin 에서만 검증) 포함, desktop 122 통과, codex 리뷰 1회전 반영 후 지적 없음

**안 된 것**
- 일시정지 구간을 뺀 누적 녹음 시간은 아닙니다(현재 세션 시작 기준)
- 실제 앱에서 확인하지 못했습니다. 반영에는 앱 새 빌드가 필요합니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1094",
  "uuid": "69640641-0e64-4cd6-bcec-af176e4b51fe",
  "title": "메뉴 막대에서 뷰어로 보는 회의가 얼마나 진행됐는지 경과 시간을 보여 준다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1094/메뉴-막대에서-뷰어로-보는-회의가-얼마나-진행됐는지-경과-시간을-보여-준다",
  "gitBranchName": "feature/app-1094-메뉴-막대에서-뷰어로-보는-회의가-얼마나-진행됐는지",
  "createdAt": "2026-10-13T12:35:36.961Z",
  "updatedAt": "2026-10-13T12:44:27.633Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T12:44:27.597Z",
  "startedAt": "2026-10-13T12:42:17.358Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T12:35:36.961Z",
      "endedAt": "2026-10-13T12:42:17.372Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-13T12:42:17.372Z",
      "endedAt": "2026-10-13T12:44:27.624Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T12:44:27.624Z",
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
        "id": "APP-1093",
        "title": "데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다"
      },
      {
        "id": "APP-1092",
        "title": "데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1096 — 메뉴 막대 팝오버에서 뷰어로 보던 회의를 끝내고 진행 중 회의 목록으로 돌아간다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1096/메뉴-막대-팝오버에서-뷰어로-보던-회의를-끝내고-진행-중-회의-목록으로-돌아간다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

[APP-1092](<https://linear.app/minswon/issue/APP-1092>)·[APP-1093](<https://linear.app/minswon/issue/APP-1093>) 로 뷰어로 보는 회의가 팝오버에 뜨지만, 보기를 끝낼 방법이 없습니다. 뷰어일 때 「녹음 중지」는 비활성이고, 앱에서 그 노트를 닫아야 팝오버가 비워집니다. 다른 진행 중 회의로 옮겨 가려면 앱 창을 열어야 합니다.

## 할 일

* 팝오버: 뷰어로 보는 중이면 푸터의 비활성 「녹음 중지」 자리에 「보기 종료」를 두고 누를 수 있게 합니다. 누르면 팝오버가 진행 중 회의 목록으로 돌아갑니다
* 네이티브: `stop-viewing` 동작(뷰어일 때만 받음)이 타임라인을 비우고 웹에 같은 동작을 보냅니다
* 웹: 그 노트에 대한 뷰어 보고를 멈춥니다(노트를 닫았다 다시 열면 다시 보고). 내 녹음 중이면 해당 없음
* 계약은 `DesktopRecordingAction` 에 `stop-viewing` 만 더합니다. 옛 앱에는 이 동작이 없어 영향이 없습니다
* 단위 테스트를 맞춥니다

## 안 하는 것

* 앱 창에서 열어 둔 노트를 닫지는 않습니다(팝오버 표시만 끝냅니다)

## 배포

* 네이티브 변경이라 앱 새 빌드가 필요합니다
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1096",
  "uuid": "d396d37e-442c-4e62-8fdf-6ee27574583f",
  "title": "메뉴 막대 팝오버에서 뷰어로 보던 회의를 끝내고 진행 중 회의 목록으로 돌아간다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1096/메뉴-막대-팝오버에서-뷰어로-보던-회의를-끝내고-진행-중-회의-목록으로-돌아간다",
  "gitBranchName": "feature/app-1096-메뉴-막대-팝오버에서-뷰어로-보던-회의를-끝내고-진행",
  "createdAt": "2026-10-13T13:18:17.853Z",
  "updatedAt": "2026-10-13T13:27:10.754Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T13:27:10.722Z",
  "startedAt": "2026-10-13T13:18:17.926Z",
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
      "startedAt": "2026-10-13T13:18:17.853Z",
      "endedAt": "2026-10-13T13:27:10.747Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T13:27:10.747Z",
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
        "id": "APP-1092",
        "title": "데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다"
      },
      {
        "id": "APP-1093",
        "title": "데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다"
      }
    ],
    "duplicateOf": null
  }
}
```

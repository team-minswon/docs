# APP-1097 — 메뉴 막대 잔손질: 우클릭 메뉴에 진행 중 회의, 진행 중 회의 개수 표시, 로그인 시 자동 실행

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1097/메뉴-막대-잔손질-우클릭-메뉴에-진행-중-회의-진행-중-회의-개수-표시-로그인-시-자동-실행)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

메뉴 막대 앱에 있으면 좋은 작은 기능들입니다. 팝오버를 열지 않고도 진행 중인 회의를 알고, 앱이 로그인 때 알아서 떠 있게 합니다.

## 할 일

* 우클릭 메뉴: 진행 중인 회의(최대 5개)를 항목으로 보여 주고, 누르면 그 회의를 엽니다(팝오버 목록과 같은 동작)
* 메뉴 막대 제목: 내가 녹음 중이거나 뷰어로 보는 중이 아니고 진행 중인 회의가 있으면 개수를 `●N` 으로 보여 줍니다(macOS)
* 우클릭 메뉴: 「로그인 시 자동 실행」 체크 항목(`app.setLoginItemSettings`, macOS·Windows)
* 단위 테스트를 맞춥니다

## 안 하는 것

* 메뉴 막대에서 녹음 시작(웹의 사용자 동작이 있어야 캡처를 열 수 있어 막대 클릭으로는 못 합니다)
* 새 회의 시작 알림(소음이 될 수 있어 쓰는 사람 의견을 보고 정합니다)

## 배포

* 네이티브 변경이라 앱 새 빌드가 필요합니다
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1097",
  "uuid": "67626828-4d1d-4aba-b500-9077bfac597e",
  "title": "메뉴 막대 잔손질: 우클릭 메뉴에 진행 중 회의, 진행 중 회의 개수 표시, 로그인 시 자동 실행",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1097/메뉴-막대-잔손질-우클릭-메뉴에-진행-중-회의-진행-중-회의-개수-표시-로그인-시-자동-실행",
  "gitBranchName": "feature/app-1097-메뉴-막대-잔손질-우클릭-메뉴에-진행-중-회의-진행",
  "createdAt": "2026-10-13T13:22:31.120Z",
  "updatedAt": "2026-10-13T13:27:12.957Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T13:27:12.933Z",
  "startedAt": "2026-10-13T13:22:31.226Z",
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
      "startedAt": "2026-10-13T13:22:31.120Z",
      "endedAt": "2026-10-13T13:27:12.950Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T13:27:12.950Z",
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

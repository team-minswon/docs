# APP-1441 — 사이드바 「알림」 포커스 링과 알림 목록의 안 읽음 표시·읽음 처리 다듬기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1441/사이드바-알림-포커스-링과-알림-목록의-안-읽음-표시읽음-처리-다듬기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

1. 마우스로 사이드바 「알림」을 눌러 모달을 열고 Esc로 닫으면 「알림」 항목에 굵은 검은 테두리가 남아 있습니다. 바로 아래 「모든 노트」의 선택 배경보다 더 세게 보여서 위계도 뒤집힙니다.
2. 알림 목록의 안 읽음 표시(회색 바탕과 글에 붙은 점)가 어수선합니다. 읽음 처리도 이동과 묶여 있는 것처럼 보입니다.

## 원인

* Base UI 대화상자는 닫힐 때 포커스를 트리거로 돌려줍니다. Esc로 닫으면 브라우저가 마지막 조작을 키보드로 판정해서, 돌아온 포커스에 `:focus-visible`을 켭니다. 그전에 들어간 수정(<issue id="151e9bb4-d251-40ba-8c1d-a34a398965d0" label="APP-1355" href="https://linear.app/minswon/issue/APP-1355/알림-모달사이드바-알림-디자인-다듬기-포커스-링탭행-위계고정-크기" />)은 닫는 방식(`closeType === "keyboard"`)으로 판정했기 때문에 정확히 이 경우에 링이 생겼습니다.
* 사이드바 메뉴 버튼의 링은 `focus-visible:ring-1 ring-sidebar-ring`, 즉 바깥쪽 1px 순수 ink 선이라 앱 공통 포커스 토큰보다 거칩니다.

## 변경

* `DialogContent` 공통: 포커스를 돌려주는 대상은 그대로 열기 직전의 요소입니다. 다만 링을 돌려줄지는 **열 때 그 요소가 링을 보이고 있었는지**로 정합니다. 마우스로 열었다면 `focus({ focusVisible: false })`로 링 없이 돌려줍니다. 알림 모달에 있던 개별 우회 코드는 지웠습니다.
* 사이드바 메뉴 버튼과 하위 버튼의 포커스 링을 둥근 모서리 안쪽의 2px 링(ink 40%)으로 바꿨습니다.
* 알림 행
  * 회색 바탕을 없애고, 왼쪽 고정 칸(27px)에 ink 점 하나와 진한 글색으로만 안 읽음을 나타냅니다. 굵기는 바꾸지 않아서 레이아웃이 움직이지 않습니다.
  * 스크린리더에는 「안 읽음」이라고 읽힙니다.
  * 점이 곧 「읽음으로 표시」 버튼입니다. hover나 Tab으로 닿으면 ✓로 바뀌고, 누르면 이동하지 않고 읽음 처리만 합니다.
  * 사이드바 배지는 서버 응답을 기다리지 않고 먼저 하나 줄어듭니다.
* 서버에는 안 읽음으로 되돌리는 API가 없습니다(`PUT /v1/notifications/{id}/read`, `PUT /v1/notifications/read`만 있음). 그래서 이번에는 「읽음으로 표시」만 넣었습니다.

## 완료 기준

* 마우스로 열고 Esc로 닫으면 포커스는 「알림」으로 돌아오지만 링은 보이지 않고, 키보드로 열었다면 링이 다시 보인다 (e2e)
* 점을 누르면 이동 없이 그 알림만 읽음이 되고 배지가 하나 줄어든다 (vitest와 e2e)
* 1440px·1024px에서 알림 목록의 기하 e2e를 통과한다
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1441",
  "uuid": "e9863281-77db-4ef4-9b01-55d17eb3f344",
  "title": "사이드바 「알림」 포커스 링과 알림 목록의 안 읽음 표시·읽음 처리 다듬기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1441/사이드바-알림-포커스-링과-알림-목록의-안-읽음-표시읽음-처리-다듬기",
  "gitBranchName": "feature/app-1441-사이드바-「알림」-포커스-링과-알림",
  "createdAt": "2026-10-24T16:54:54.802Z",
  "updatedAt": "2026-10-24T17:32:20.435Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:20.373Z",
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
      "startedAt": "2026-10-24T16:54:54.802Z",
      "endedAt": "2026-10-24T17:32:20.412Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:20.412Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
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
  "id": "APP-1441",
  "uuid": "e9863281-77db-4ef4-9b01-55d17eb3f344",
  "title": "사이드바 「알림」 포커스 링과 알림 목록의 안 읽음 표시·읽음 처리 다듬기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T16:54:54.802Z",
  "updatedAt": "2026-10-24T17:32:20.435Z",
  "url": "https://linear.app/minswon/issue/APP-1441/사이드바-알림-포커스-링과-알림-목록의-안-읽음-표시읽음-처리-다듬기"
}
```

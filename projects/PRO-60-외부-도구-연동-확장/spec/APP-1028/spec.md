# APP-1028 — Google Calendar 일정에서 회의를 만들거나 결과를 남길 수 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1028/google-calendar-일정에서-회의를-만들거나-결과를-남길-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

회의는 일정(Google Calendar)에서 시작되는데 HeyMoa 는 그것을 모릅니다. 사용자가 회의마다 노트를 직접 만들고 참여자를 다시 적어야 합니다.

## 생각해 둘 것 (착수 전 설계)

* 일정 → 노트 자동 생성(제목·참여자·시각), 일정에 요약 링크 남기기, 다가오는 회의 알림.
* 읽기 권한만으로 시작할지. 참여자 이메일 ↔ 워크스페이스 멤버 매칭.
* 기존 연동 OAuth 구조 재사용 여부.

나중에 떠올리려고 올린 후보입니다. 범위는 착수 때 정합니다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1028",
  "uuid": "a264edf7-51a4-475c-bf29-a54e309773c8",
  "title": "Google Calendar 일정에서 회의를 만들거나 결과를 남길 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1028/google-calendar-일정에서-회의를-만들거나-결과를-남길-수-없다",
  "gitBranchName": "feature/app-1028-google-calendar-일정에서-회의를-만들거나-결과를",
  "createdAt": "2026-10-09T02:58:47.742Z",
  "updatedAt": "2026-10-09T08:11:51.125Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server",
    "heymoa-web"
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
      "startedAt": "2026-10-09T02:58:47.742Z",
      "endedAt": "2026-10-09T08:10:49.786Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-10-09T08:10:49.786Z",
      "endedAt": "2026-10-09T08:11:51.119Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T08:11:51.119Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-60] 외부 도구 연동 확장",
  "projectId": "b4df4448-2b00-48e9-b026-53baa2298e5b",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

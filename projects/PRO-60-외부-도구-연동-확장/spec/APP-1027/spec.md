# APP-1027 — Slack 으로 회의 요약·할 일을 보내거나 받을 수 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1027/slack-으로-회의-요약할-일을-보내거나-받을-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

회의 요약·할 일·알림을 팀이 쓰는 Slack 으로 받아 볼 방법이 없습니다. 지금 연동은 Linear·GitHub 등 일부뿐입니다(`integration` 도메인에서 현재 목록 확인).

## 생각해 둘 것 (착수 전 설계)

* 보내기만(요약·할 일 알림) vs 받기까지(Slack 에서 회의 질의). 워크스페이스 단위 설치와 채널 선택.
* 기존 연동(OAuth 토큰 저장·암호화 포트)을 재사용할 수 있는지.
* 무엇을 보내도 되는지(전사 원문은 민감 — 요약·할 일만?).

나중에 떠올리려고 올린 후보입니다. 우선순위·범위는 착수 때 정합니다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1027",
  "uuid": "f0d751bc-474a-4e85-8e21-14ba908019c3",
  "title": "Slack 으로 회의 요약·할 일을 보내거나 받을 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1027/slack-으로-회의-요약할-일을-보내거나-받을-수-없다",
  "gitBranchName": "feature/app-1027-slack-으로-회의-요약할-일을-보내거나-받을-수-없다",
  "createdAt": "2026-10-09T02:58:44.580Z",
  "updatedAt": "2026-10-09T08:11:51.082Z",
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
      "startedAt": "2026-10-09T02:58:44.580Z",
      "endedAt": "2026-10-09T08:10:47.847Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-10-09T08:10:47.847Z",
      "endedAt": "2026-10-09T08:11:51.076Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T08:11:51.076Z",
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

# APP-1452 — 답 받는 동안 생각 과정 꼬리를 위로 스크롤할 수 없음

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1452/답-받는-동안-생각-과정-꼬리를-위로-스크롤할-수-없음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
<issue id="302cdf69-d700-4750-a166-ea11ca35046b" label="APP-1447" href="https://linear.app/minswon/issue/APP-1447/내-에이전트-생각-과정을-답-받는-동안-최근-줄만-펴-두고-끝나면-n초-동안-생각으로-접는다" />의 꼬리(최근 3\~4줄)가 `flex flex-col justify-end overflow-hidden`이라, 넘친 윗부분이 스크롤 영역 밖으로 나가 지난 단계를 읽을 수 없었다. `overflow-y-auto`로 바꾸고, 바닥에 붙어 있을 때만 새 줄을 따라 내려가며 위로 올린 동안은 자리를 지킨다. 위쪽 흐림 마스크는 유지.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1452",
  "uuid": "f12b7477-ab01-4985-9e9b-624162f36230",
  "title": "답 받는 동안 생각 과정 꼬리를 위로 스크롤할 수 없음",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1452/답-받는-동안-생각-과정-꼬리를-위로-스크롤할-수-없음",
  "gitBranchName": "feature/app-1452-답-받는-동안-생각-과정-꼬리를-위로",
  "createdAt": "2026-10-24T18:27:13.666Z",
  "updatedAt": "2026-10-24T18:27:13.666Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T18:27:13.765Z",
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
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T18:27:13.666Z",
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
    "relatedTo": [
      {
        "id": "APP-1447",
        "title": "「내 에이전트」 생각 과정을 답 받는 동안 최근 줄만 펴 두고, 끝나면 「N초 동안 생각」으로 접는다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1452",
  "uuid": "f12b7477-ab01-4985-9e9b-624162f36230",
  "title": "답 받는 동안 생각 과정 꼬리를 위로 스크롤할 수 없음",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T18:27:13.666Z",
  "updatedAt": "2026-10-24T18:27:13.666Z",
  "url": "https://linear.app/minswon/issue/APP-1452/답-받는-동안-생각-과정-꼬리를-위로-스크롤할-수-없음"
}
```

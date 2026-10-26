# APP-1408 — 오버레이 스크롤바 e2e 알림 목록 막대 1440·1024 실패 고치기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1408](https://linear.app/minswon/issue/APP-1408/오버레이-스크롤바-e2e-알림-목록-막대-14401024-실패-고치기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
`e2e/help-dialog-overlay-scrollbar.spec.ts` 의 「오버레이 스크롤바 1440px·1024px — 알림 목록 막대가 하나로 이어지고 카드와 겹치지 않는다」 두 건이 dev 에서 계속 실패한다. 원인을 찾아 화면이 맞으면 기대값을, 틀리면 화면을 고친다.

함께 확인: 노트 삭제 때 에이전트 대화가 지워지는지(server·ai dev 실제 동작)와 화면 문구·가이드·처리방침 대조.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1408",
  "uuid": "049cf43e-91fa-4fda-b000-e44aa4dd5ab5",
  "title": "오버레이 스크롤바 e2e 알림 목록 막대 1440·1024 실패 고치기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1408/오버레이-스크롤바-e2e-알림-목록-막대-14401024-실패-고치기",
  "gitBranchName": "feature/app-1408-오버레이-스크롤바-e2e-알림-목록-막대-14401024-실패",
  "createdAt": "2026-10-23T03:31:31.537Z",
  "updatedAt": "2026-10-23T03:36:38.789Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:36:38.771Z",
  "startedAt": "2026-10-23T03:31:31.849Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T03:31:31.537Z",
      "endedAt": "2026-10-23T03:36:38.786Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:36:38.786Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글


댓글 없음.

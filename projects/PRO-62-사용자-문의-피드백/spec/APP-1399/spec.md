# APP-1399 — 문의 답변 알림이 알림 창과 알림 설정에 나오지 않습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1399](https://linear.app/minswon/issue/APP-1399/문의-답변-알림이-알림-창과-알림-설정에-나오지-않습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 문제

server 가 문의 답변 등록 시 `INQUIRY_ANSWERED` 알림을 만들지만 web 은 이 종류를 모릅니다.

## 할 일

* 알림 모달에 `INQUIRY_ANSWERED` 줄 렌더링 — 누르면 「내 문의」의 해당 항목을 엽니다.
* 설정 → 알림 표에 「문의 답변」 줄(인앱·메일).
* MSW 목, 번역(ko/en), 계약 사본·orval 갱신.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1399",
  "uuid": "b00a218e-2d77-4aba-b07b-2ba5a680755d",
  "title": "문의 답변 알림이 알림 창과 알림 설정에 나오지 않습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1399/문의-답변-알림이-알림-창과-알림-설정에-나오지-않습니다",
  "gitBranchName": "feature/app-1399-문의-답변-알림이-알림-창과-알림-설정에-나오지",
  "createdAt": "2026-10-22T13:18:55.965Z",
  "updatedAt": "2026-10-22T14:22:16.929Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T14:22:16.909Z",
  "startedAt": "2026-10-22T13:18:56.021Z",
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
      "startedAt": "2026-10-22T13:18:55.965Z",
      "endedAt": "2026-10-22T14:22:16.923Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T14:22:16.923Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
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
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글


댓글 없음.

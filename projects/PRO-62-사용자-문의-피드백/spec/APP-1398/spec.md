# APP-1398 — 운영자가 문의 답변을 등록할 API가 없고, 답변이 등록돼도 사용자에게 알림·메일이 가지 않습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1398](https://linear.app/minswon/issue/APP-1398/운영자가-문의-답변을-등록할-api가-없고-답변이-등록돼도-사용자에게-알림메일이-가지-않습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 문제

지금 답변은 운영자가 DB 를 직접 UPDATE 해서 남기고, 사용자는 web 「내 문의」를 열어야만 답을 압니다.

## 할 일

* 운영자 전용 답변 등록 API `PUT /v1/admin/feedbacks/{feedbackId}/answer` — 로그인 세션의 이메일이 허용 목록(설정값, 기본 `team.minswon@gmail.com`)에 있을 때만. 아니면 404 로 존재를 숨깁니다.
* 답변 수정 허용, 등록할 때마다 `answered_at` 기록. 수정은 기본으로 다시 알리지 않고, 요청의 `renotify=true` 일 때만 다시 알립니다.
* 등록하면 새 알림 종류 `INQUIRY_ANSWERED` — 인앱 알림 행 + 메일(아웃박스 → SQS → SES, 새 메일 틀). 각 채널은 사용자 설정(「문의 답변」 줄, 인앱/메일 모두 끄기)을 따르고 둘 다 꺼져 있으면 「내 문의」에서만 보입니다. 기본값은 인앱·메일 둘 다 켬.
* 로그에 답변 본문을 남기지 않습니다.
* 실행 스크립트 `scripts/answer-feedback.sh` + README 한 단락.
* DocsTest·ApiTest·openapi 계약, docs 계약 미러.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1398",
  "uuid": "0dd08ca7-3c67-4029-8387-06c3cc821028",
  "title": "운영자가 문의 답변을 등록할 API가 없고, 답변이 등록돼도 사용자에게 알림·메일이 가지 않습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1398/운영자가-문의-답변을-등록할-api가-없고-답변이-등록돼도-사용자에게-알림메일이-가지-않습니다",
  "gitBranchName": "feature/app-1398-운영자가-문의-답변을-등록할-api가-없고-답변이",
  "createdAt": "2026-10-22T13:18:52.972Z",
  "updatedAt": "2026-10-23T04:39:10.921Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T14:03:28.590Z",
  "startedAt": "2026-10-22T13:18:53.103Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "efa04d7b-4011-4b33-aa95-bcf9fb5973ed",
      "title": "[APP-1398] 문의 답변 운영자 계정을 team.minswon@gmail.com 으로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/527"
    },
    {
      "id": "db1c2412-c929-4766-a985-715269c70a5d",
      "title": "[APP-1398] 계약 미러: 운영자 문의 답변 등록과 INQUIRY_ANSWERED 알림",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/274"
    },
    {
      "id": "0831c556-f6b8-4015-8bb0-48ef6822b8aa",
      "title": "[APP-1398] 운영자 문의 답변 등록 API 와 문의 답변 인앱 알림·메일",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/521"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T13:18:52.972Z",
      "endedAt": "2026-10-22T14:03:28.621Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T14:03:28.621Z",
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
    "relatedTo": [
      {
        "id": "APP-1404",
        "title": "문의 답변 메일에 답변 내용이 없어 메일만으로는 답을 볼 수 없다"
      }
    ],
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



#### e0810bed-efe6-4692-b5d4-a59426989953


```json
{
  "id": "e0810bed-efe6-4692-b5d4-a59426989953",
  "attachments": [],
  "createdAt": "2026-10-23T04:39:10.943Z",
  "updatedAt": "2026-10-23T04:39:10.921Z",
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
운영자 허용 목록 기본값을 `team.minswon@gmail.com` 으로 변경(#527, 2d5b0df6a). 운영 taskdef 에 `FEEDBACK_ADMIN_EMAILS` 가 없어 기본값이 쓰입니다. 운영 배포 td:140(020908e1b, #527·#528 포함) 2026-10-23 13:37:55 KST 롤아웃 완료, ERROR 0.
```

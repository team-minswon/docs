# APP-1513 — 초대 메일의 언어 조회가 실패하면 메일 발송 실패로 집계됩니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1513/초대-메일의-언어-조회가-실패하면-메일-발송-실패로-집계됩니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
<issue id="5b9201e3-59cd-4ada-96e9-c1e8c6d6ef0f" label="APP-1509" href="https://linear.app/minswon/issue/APP-1509/시스템-메일이-받는-사람의-언어와-상관없이-한국어로만-나갑니다" /> 병합분 리뷰에서 나온 P3입니다.

`InvitationEmailConsumer`가 메일 언어를 정하려고 받는 사람·초대한 사람을 DB에서 읽는데, 이 조회가 발송 `try` 블록 안에 들어가 있습니다. 조회가 실패하면 메일을 보내 보지도 않았는데 `mailMetrics.failed(INVITATION)`이 올라갑니다. 다시 던지고 재배달되는 동작은 같습니다.

**할 일**

* 언어 조회를 `try` 앞으로 빼서 실패 지표에는 발송 실패만 세게 합니다

**완료 기준**

* 조회는 `try` 밖, `try` 안에는 `emailSendPort.send`만 남습니다
* `./gradlew spotlessCheck build` 통과
```

### Linear 댓글 원문

#### 댓글 facdde9a-ef0a-4fe1-977d-4e62108bace7

```json
{
  "id": "facdde9a-ef0a-4fe1-977d-4e62108bace7",
  "attachments": [],
  "createdAt": "2026-11-06T10:54:19.411Z",
  "updatedAt": "2026-11-06T10:54:19.358Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/557 (dev `e3ef7a9f`)

**된 것**
- 초대 메일 언어 조회를 발송 `try` 앞으로 옮겨, 조회 실패가 `mailMetrics.failed(INVITATION)`으로 세지지 않습니다. 조회 실패 시 예외·롤백·재배달은 전과 같습니다 (`./gradlew spotlessCheck build` 로컬 통과)

**안 된 것**
- 이 분기를 따로 단언하는 테스트는 더하지 않았습니다. 지표 한 줄의 위치 이동이라 비용 대비 값이 작다고 봤습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 28e4bae2-f994-4778-a4ee-7684497a3c5b

```json
{
  "id": "28e4bae2-f994-4778-a4ee-7684497a3c5b",
  "attachments": [],
  "createdAt": "2026-11-06T09:49:32.120Z",
  "updatedAt": "2026-11-06T09:49:32.099Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. `InvitationEmailConsumer`의 언어 조회 두 줄을 `try` 앞 지역 변수로 옮기고 전체 게이트를 돌립니다. 파일 하나라 plan 없이 갑니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1513",
  "uuid": "46a1cfa3-9329-441a-a205-b506d145f5ef",
  "title": "초대 메일의 언어 조회가 실패하면 메일 발송 실패로 집계됩니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1513/초대-메일의-언어-조회가-실패하면-메일-발송-실패로-집계됩니다",
  "gitBranchName": "feature/app-1513-초대-메일의-언어-조회가-실패하면-메일",
  "createdAt": "2026-11-06T09:49:26.588Z",
  "updatedAt": "2026-11-06T10:54:11.412Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T10:54:11.386Z",
  "startedAt": "2026-11-06T09:49:26.643Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "22dac101-1bbf-4788-80e0-d6757a3ab280",
      "title": "[APP-1513] 초대 메일의 언어 조회가 실패하면 메일 발송 실패로 집계됩니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/557"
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
      "startedAt": "2026-11-06T09:49:26.588Z",
      "endedAt": "2026-11-06T10:54:11.403Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T10:54:11.403Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1509",
        "title": "시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다"
      }
    ],
    "duplicateOf": null
  }
}
```

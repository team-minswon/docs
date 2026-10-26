# APP-1357 — 운영 로그만으로 메일이 실제로 나갔는지 재구성할 수 없습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1357](https://linear.app/minswon/issue/APP-1357/운영-로그만으로-메일이-실제로-나갔는지-재구성할-수-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

메일을 보냈는지 운영 로그만으로 확인하기 어렵습니다.

* `SesEmailSender` 는 시작·완료 줄만 있고, SES 거절·SDK 실패 때 경계 줄(소요 ms·상태 코드)이 없습니다.
* 초대 메일은 발송 성공 줄이 없고 「건너뜀」만 남습니다.
* 회의 결과·회의록 공유 메일은 수신자별 성공을 세지 않아 한 봉투에서 몇 통 나갔는지 로그로 알 수 없습니다.
* 중지 회의 메일 발송 완료 줄에 수신자 id·idleDays·late 가 없고, 보류(hold)는 로그가 없습니다.

## 할 일

1. `SesEmailSender`: 완료 줄에 `recipientCount`·`sesMessageId`, 실패 시 WARN(`statusCode`·`errorCode`·`awsRequestId`·`elapsedMs` 만)
2. 종류별 소비자: 발송이 끝난 지점에 업무 식별자 INFO 한 줄(초대 `invitationId`, 결과·공유 `mailId`·`count`, 리마인더 `followupId`·`userId`·`idleDays`·`announced`·`late`, 안내 `followupId`·`userId`). 건너뜀·이월·보류·마감 사유가 `reason=` 으로 남는지 확인
3. 로그 캡처로 대표 경로(발송 완료·SES 거절·건너뜀)의 줄과 금지 값(이메일·제목) 부재를 단언

규칙: `harness/rules/logging.md`(이메일 주소·이름·제목·본문 금지).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1357",
  "uuid": "5ec48910-507f-446a-8285-7e9743236487",
  "title": "운영 로그만으로 메일이 실제로 나갔는지 재구성할 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1357/운영-로그만으로-메일이-실제로-나갔는지-재구성할-수-없습니다",
  "gitBranchName": "feature/app-1357-운영-로그만으로-메일이-실제로-나갔는지-재구성할-수",
  "createdAt": "2026-10-22T04:28:34.605Z",
  "updatedAt": "2026-10-22T05:06:17.921Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T04:50:48.848Z",
  "startedAt": "2026-10-22T04:28:34.673Z",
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
      "id": "c2bf25d5-a92b-4458-9cc2-200c9ac25f3c",
      "title": "[APP-1357] 운영 로그만으로 메일이 실제로 나갔는지 재구성할 수 없습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/512"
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
      "startedAt": "2026-10-22T04:28:34.605Z",
      "endedAt": "2026-10-22T04:50:48.873Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T04:50:48.873Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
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
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 88f19e24-973b-416a-aa56-09e0b9bc14ba


```json
{
  "id": "88f19e24-973b-416a-aa56-09e0b9bc14ba",
  "attachments": [],
  "createdAt": "2026-10-22T05:06:17.986Z",
  "updatedAt": "2026-10-22T05:06:17.921Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/e8110d10 (PR #512). 운영 배포 완료(td:128, gorae CI·배포). `USER_EVENT_STREAM_ENABLED=true`·`MEETING_FOLLOWUP_DRY_RUN=false` 유지 확인.

안 된 것: SES 실패 시 경계 줄과 소비자 줄이 둘 다 남는 중복(logging.md 표준 예를 고쳐야 해 보류).
```


#### 248de8c6-ee83-48fa-9790-6c9f1424a232


```json
{
  "id": "248de8c6-ee83-48fa-9790-6c9f1424a232",
  "attachments": [],
  "createdAt": "2026-10-22T04:50:21.732Z",
  "updatedAt": "2026-10-22T04:50:21.654Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/512 (병합·배포 전)

**된 것**
- SES 경계 줄: 완료 줄 키를 `sesMessageId` 로 바꿨고, 거절·실패 WARN 을 새로 넣었습니다(구조 필드와 elapsedMs 만)
- 초대·회의 결과·공유 메일 완료 줄, 중지 회의 메일 완료 줄 키 보강(userId·idleDays·late), 보류 줄
- 로컬 `spotlessCheck build` 통과(루트 시험 2152개). CI(gorae)는 `spotlessCheck bootJar` 통과입니다

**안 된 것**
- `recipientCount` 는 넣지 않았습니다. 메일 한 통에 받는 사람이 늘 하나(`to: String`)라 항상 1이기 때문입니다
- SES 실패 때 경계 줄과 소비자의 기존 `… 발송 실패` 줄이 둘 다 남습니다. 소비자 쪽을 줄이는 것은 logging 규칙의 표준 예(`InvitationEmailConsumer.logSendFailure`)를 바꾸는 일이라 하지 않았습니다

**설계와 달라진 것**
- 없습니다
```


#### 87e066f4-7270-4660-8ebe-12c8bfed0bad


```json
{
  "id": "87e066f4-7270-4660-8ebe-12c8bfed0bad",
  "attachments": [],
  "createdAt": "2026-10-22T04:28:46.841Z",
  "updatedAt": "2026-10-22T04:28:46.822Z",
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
착수합니다. plan 없이 갑니다(로그 줄 추가라 순서가 없습니다).

1. `SesEmailSender` 경계 줄(완료 키 보강·실패 WARN)
2. 초대·회의 결과·공유 소비자 완료 줄, 중지 회의 완료 줄 키 보강·보류 줄
3. `SesEmailSenderIT`·소비자 IT 에 로그 캡처 단언
```

# APP-1417 — 나가기·내보내기 확인창과 가이드·처리방침에 에이전트 대화 삭제를 알린다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1417](https://linear.app/minswon/issue/APP-1417/나가기내보내기-확인창과-가이드처리방침에-에이전트-대화-삭제를-알린다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="464cba98-8961-4440-84ce-92f3888beea3" href="https://linear.app/minswon/issue/APP-1415/에이전트-대화를-지우는-길을-하나로-모으고-나가기추방-때-그-워크스페이스의-본인-대화를-지운다">APP-1415</issue> 로 워크스페이스를 나가거나 내보내지면 그 워크스페이스의 본인 에이전트 대화가 삭제된다.

## 할 일

* 나가기 확인창: 「이 워크스페이스에서 나눈 에이전트 대화가 삭제됩니다」. 내보내기 확인창: 「그 멤버의 에이전트 대화가 삭제됩니다」.
* 사용 가이드 `content/help/team/members.md`·`agent.md`(ko·en)에 세부 동작(노트 삭제 때 그 노트만 물어본 대화 삭제 포함).
* 처리방침 6조 에이전트 대화 칸은 최소한의 한 문장(삭제할 때까지 보관, 노트·워크스페이스 삭제나 나가기 때 함께 삭제). 세부 조건은 가이드에만. 시행일 그대로.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1417",
  "uuid": "e5555a83-7411-403f-ba0f-5d70a74232f8",
  "title": "나가기·내보내기 확인창과 가이드·처리방침에 에이전트 대화 삭제를 알린다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1417/나가기내보내기-확인창과-가이드처리방침에-에이전트-대화-삭제를-알린다",
  "gitBranchName": "feature/app-1417-나가기내보내기-확인창과-가이드처리방침에-에이전트-대화",
  "createdAt": "2026-10-23T10:09:45.028Z",
  "updatedAt": "2026-10-23T10:52:32.639Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T10:52:32.614Z",
  "startedAt": "2026-10-23T10:09:45.090Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T10:09:45.028Z",
      "endedAt": "2026-10-23T10:52:32.633Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T10:52:32.633Z",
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
    "relatedTo": [
      {
        "id": "APP-1415",
        "title": "에이전트 대화를 지우는 길을 하나로 모으고, 나가기·추방 때 그 워크스페이스의 본인 대화를 지운다"
      }
    ],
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



#### a298bcfe-7049-4877-afbe-3ab158add483


```json
{
  "id": "a298bcfe-7049-4877-afbe-3ab158add483",
  "attachments": [],
  "createdAt": "2026-10-23T10:52:31.293Z",
  "updatedAt": "2026-10-23T10:52:31.278Z",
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
web 로컬 dev squash `64462d88`(push 안 함, 운영 미반영). 나가기·내보내기 확인창 문구, 가이드 members·agent(ko·en), 처리방침 6조 보관표 한 문장(「워크스페이스에서 나가면 그 워크스페이스의 본인 에이전트 대화도 삭제」), 목 db 나가기 때 대화 삭제. 8조는 손대지 않음. test:run·lint·typecheck·build, e2e(settings-url·smoke·account-deletion) 통과.
```

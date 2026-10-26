# APP-1395 — 중지 회의 후속 행 스캔 중 노트가 지워지면 FK 위반으로 그 회차의 나머지 생성이 멈춘다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1395](https://linear.app/minswon/issue/APP-1395/중지-회의-후속-행-스캔-중-노트가-지워지면-fk-위반으로-그-회차의-나머지-생성이-멈춘다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="c2657f5a-0758-4086-a6b3-93c16685b9b9" href="https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다">APP-1390</issue> 의 삭제 경합 점검(PR <pull-request id="e5de9032-acdd-4947-bb86-da72d87242ad" href="https://linear.app/minswon/review/app-13891390-삭제-경합에서-업체-제출fk-500-막기-f8ab8a5ae00b">team-minswon/heymoa-server#520</pull-request>)에서 드러났습니다.

## 현상

`PausedMeetingFollowupRepositoryImpl.insertIfAbsent` 는 `where exists (select 1 from notes where id = ?)` 로 노트를 확인하고 INSERT 합니다. READ COMMITTED 에서 exists 는 커밋 전 삭제를 못 보고, FK 검사는 삭제 커밋을 기다렸다가 실패합니다 → `DataIntegrityViolationException`. 스케줄러가 WARN 한 줄을 남기고 **그 회차의 나머지 후보 생성이 중단**됩니다. 주석의 「FK 위반 대신 0행」이 지켜지지 않습니다.

## 고칠 자리

exists 하위 질의에서 노트 행을 `FOR KEY SHARE` 로 잠가 삭제와 직렬화합니다. 삭제가 먼저 커밋되면 0행입니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1395",
  "uuid": "546509c7-a6b0-42eb-ba96-b4ab75a985f2",
  "title": "중지 회의 후속 행 스캔 중 노트가 지워지면 FK 위반으로 그 회차의 나머지 생성이 멈춘다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1395/중지-회의-후속-행-스캔-중-노트가-지워지면-fk-위반으로-그-회차의-나머지-생성이-멈춘다",
  "gitBranchName": "feature/app-1395-중지-회의-후속-행-스캔-중-노트가-지워지면-fk-위반으로",
  "createdAt": "2026-10-22T12:56:48.587Z",
  "updatedAt": "2026-10-22T13:27:48.705Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:48.680Z",
  "startedAt": "2026-10-22T12:56:48.682Z",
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
      "startedAt": "2026-10-22T12:56:48.587Z",
      "endedAt": "2026-10-22T13:27:48.698Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:48.698Z",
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
        "id": "APP-1390",
        "title": "합본 기록 뒤 제출 전에 노트를 지우면 삭제된 회의 녹음이 화자 분리 업체로 나가고 ERROR 가 찍힌다"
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



#### 9b4b860c-564f-40b8-9440-8b88f262ad69


```json
{
  "id": "9b4b860c-564f-40b8-9440-8b88f262ad69",
  "attachments": [],
  "createdAt": "2026-10-22T13:22:25.503Z",
  "updatedAt": "2026-10-22T13:22:25.482Z",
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
PR #520 에 올렸습니다(커밋 `3c018acd3`). `where exists (select 1 from notes where id = ? for key share)` 로 바꿨습니다. `DeleteNoteConcurrencyIT` 에서 삭제가 노트 행을 지운 커밋 전 순간에 줄 세우면, 고치기 전에는 `DataIntegrityViolationException`, 고친 뒤에는 0행입니다.
```

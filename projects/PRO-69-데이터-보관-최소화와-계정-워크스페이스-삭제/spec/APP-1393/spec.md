# APP-1393 — 전사 분석 run 접수와 노트 삭제가 겹치면 FK 위반 500 이 난다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1393](https://linear.app/minswon/issue/APP-1393/전사-분석-run-접수와-노트-삭제가-겹치면-fk-위반-500-이-난다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="c2657f5a-0758-4086-a6b3-93c16685b9b9" href="https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다">APP-1390</issue> 의 삭제 경합 점검(PR <pull-request id="e5de9032-acdd-4947-bb86-da72d87242ad" href="https://linear.app/minswon/review/app-13891390-삭제-경합에서-업체-제출fk-500-막기-f8ab8a5ae00b">team-minswon/heymoa-server#520</pull-request>)에서 드러났습니다.

## 현상

`StartTranscriptAnalysisRunHandler` 는 노트를 잠그지 않고 `findById` 로만 확인한 뒤 run 행을 INSERT 합니다. 그 사이 노트 삭제가 커밋되면 INSERT 의 FK 검사가 `DataIntegrityViolationException` 으로 끝나고, 전역 핸들러가 잡지 않아 ai 의 PUT 이 500 + ERROR 가 됩니다. 업무 예외(`NoteNotFoundException`, 404)여야 합니다.

## 고칠 자리

삭제와 같은 규칙으로 노트 행을 잠근 뒤(`findByIdForUpdate`) 존재를 확인하고 INSERT 합니다. 재현은 `commitBehind` 로 삭제 트랜잭션 뒤에 줄 세웁니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1393",
  "uuid": "c1b8804f-b9a3-476d-b21b-54fbc186db79",
  "title": "전사 분석 run 접수와 노트 삭제가 겹치면 FK 위반 500 이 난다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1393/전사-분석-run-접수와-노트-삭제가-겹치면-fk-위반-500-이-난다",
  "gitBranchName": "feature/app-1393-전사-분석-run-접수와-노트-삭제가-겹치면-fk-위반-500",
  "createdAt": "2026-10-22T12:56:39.451Z",
  "updatedAt": "2026-10-22T13:27:45.367Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:45.334Z",
  "startedAt": "2026-10-22T12:56:39.531Z",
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
      "startedAt": "2026-10-22T12:56:39.451Z",
      "endedAt": "2026-10-22T13:27:45.358Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:45.358Z",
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



#### 2debe0e3-77f6-43dd-ac68-d6f115422f82


```json
{
  "id": "2debe0e3-77f6-43dd-ac68-d6f115422f82",
  "attachments": [],
  "createdAt": "2026-10-22T13:22:21.908Z",
  "updatedAt": "2026-10-22T13:22:21.888Z",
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
PR #520 에 올렸습니다(커밋 `1605e052c`). 노트를 `findByIdForUpdate` 로 잠근 뒤 run 을 넣습니다. `DeleteNoteConcurrencyIT` 에서 삭제 트랜잭션 뒤에 줄 세운 접수가 `NoteNotFoundException` 으로 끝나는 것을 봅니다. 고치기 전 코드에서는 실패했습니다.
```

# APP-1396 — 녹음 중 노트를 지우면 전사 공백 기록이 FK 위반 WARN 을 되풀이한다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1396](https://linear.app/minswon/issue/APP-1396/녹음-중-노트를-지우면-전사-공백-기록이-fk-위반-warn-을-되풀이한다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="c2657f5a-0758-4086-a6b3-93c16685b9b9" href="https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다">APP-1390</issue> 의 삭제 경합 점검(PR <pull-request id="e5de9032-acdd-4947-bb86-da72d87242ad" href="https://linear.app/minswon/review/app-13891390-삭제-경합에서-업체-제출fk-500-막기-f8ab8a5ae00b">team-minswon/heymoa-server#520</pull-request>)에서 드러났습니다.

## 현상

`TranscriptGapRecorder.flush` 는 세션 행을 잠그지 않고 공백 행을 씁니다. 노트(→ 세션 CASCADE)가 지워진 뒤면 FK 위반으로 `전사 공백 기록 실패` WARN 을 남기고 같은 공백을 다시 대기열에 넣어, 리스 갱신이 `DELETED` 를 알아채 `discard` 할 때까지 flush 마다 WARN 이 반복됩니다.

## 고칠 자리

저장소가 세션 행을 `FOR KEY SHARE` 로 잠근 뒤 존재를 확인하고, 사라졌으면 저장하지 않고 알립니다. 기록기는 그 답을 받으면 스스로 `discard` 하고 INFO 로 끝냅니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1396",
  "uuid": "0433f036-d3e9-4c4a-98f1-d5c0897bc53b",
  "title": "녹음 중 노트를 지우면 전사 공백 기록이 FK 위반 WARN 을 되풀이한다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1396/녹음-중-노트를-지우면-전사-공백-기록이-fk-위반-warn-을-되풀이한다",
  "gitBranchName": "feature/app-1396-녹음-중-노트를-지우면-전사-공백-기록이-fk-위반",
  "createdAt": "2026-10-22T12:56:52.972Z",
  "updatedAt": "2026-10-22T13:27:50.322Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:50.286Z",
  "startedAt": "2026-10-22T12:56:53.101Z",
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
      "startedAt": "2026-10-22T12:56:52.972Z",
      "endedAt": "2026-10-22T13:27:50.313Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:50.313Z",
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



#### 0e592c64-d6bf-41a7-8d01-34a0c0e6e19e


```json
{
  "id": "0e592c64-d6bf-41a7-8d01-34a0c0e6e19e",
  "attachments": [],
  "createdAt": "2026-10-22T13:22:28.118Z",
  "updatedAt": "2026-10-22T13:22:27.998Z",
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
PR #520 에 올렸습니다(커밋 `876729115`).

- 저장소가 세션을 `FOR KEY SHARE` 로 잠근 뒤 쓰고, 세션이 없으면 `null` 을 돌려줍니다.
- 기록기는 `null` 을 받으면 `discard` 하고 INFO `전사 공백 기록 건너뜀` 을 남깁니다.
- `FOR KEY SHARE` 라 리스 갱신(행 UPDATE)과는 서로 막지 않습니다.

`DeleteNoteConcurrencyIT` 에서 고치기 전에는 WARN `전사 공백 기록 실패 … DataIntegrityViolationException` 이 남았고, 고친 뒤에는 INFO 한 줄로 끝납니다.
```

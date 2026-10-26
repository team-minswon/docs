# APP-1394 — 전사 분석 run 거절 기록 중 노트가 지워지면 원래 400 대신 500 이 난다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1394](https://linear.app/minswon/issue/APP-1394/전사-분석-run-거절-기록-중-노트가-지워지면-원래-400-대신-500-이-난다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="c2657f5a-0758-4086-a6b3-93c16685b9b9" href="https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다">APP-1390</issue> 의 삭제 경합 점검(PR <pull-request id="e5de9032-acdd-4947-bb86-da72d87242ad" href="https://linear.app/minswon/review/app-13891390-삭제-경합에서-업체-제출fk-500-막기-f8ab8a5ae00b">team-minswon/heymoa-server#520</pull-request>)에서 드러났습니다.

## 현상

`ApplyTranscriptAnalysisRunService` 는 적용이 무효(`TranscriptAnalysisApplyInvalidException`, 400)면 `RejectTranscriptAnalysisRunHandler` 로 거절을 기록한 뒤 다시 던집니다. 적용이 롤백된 직후 노트 삭제가 커밋되면 run 행이 CASCADE 로 사라져 `checkNotNull(runRepository.findNoteIdById(runId))` 가 `IllegalStateException` 을 던지고, 원래 400 대신 500 + ERROR 가 나갑니다.

## 고칠 자리

노트 행을 잠근 뒤 존재를 확인하고, 사라졌으면 거절 기록을 INFO 로 건너뛰어 원래 400 이 나가게 합니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1394",
  "uuid": "2ecb93fa-35df-4fd3-8961-16d6733714c6",
  "title": "전사 분석 run 거절 기록 중 노트가 지워지면 원래 400 대신 500 이 난다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1394/전사-분석-run-거절-기록-중-노트가-지워지면-원래-400-대신-500-이-난다",
  "gitBranchName": "feature/app-1394-전사-분석-run-거절-기록-중-노트가-지워지면-원래-400",
  "createdAt": "2026-10-22T12:56:44.209Z",
  "updatedAt": "2026-10-22T13:27:47.014Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:46.974Z",
  "startedAt": "2026-10-22T12:56:44.314Z",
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
      "startedAt": "2026-10-22T12:56:44.209Z",
      "endedAt": "2026-10-22T13:27:47.002Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:47.002Z",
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



#### e72c5364-ea7a-4b53-9f76-580ea773c195


```json
{
  "id": "e72c5364-ea7a-4b53-9f76-580ea773c195",
  "attachments": [],
  "createdAt": "2026-10-22T13:22:23.739Z",
  "updatedAt": "2026-10-22T13:22:23.701Z",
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
PR #520 에 올렸습니다(커밋 `656df6f69`). 노트를 잠그고 확인한 뒤, 사라졌으면 INFO `전사 분석 run 거절 기록 건너뜀` 으로 끝내 원래 400 이 나가게 했습니다. `DeleteNoteConcurrencyIT` 에서 「이미 지운 뒤」와 「삭제 뒤에 줄 섬」 두 경우를 봅니다. 고치기 전에는 `IllegalStateException` 으로 실패했습니다.
```

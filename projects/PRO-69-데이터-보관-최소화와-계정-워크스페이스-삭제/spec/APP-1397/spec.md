# APP-1397 — 분석 요청 만료 기록과 노트 삭제가 서로 다른 순서로 요청 행을 잠가 교착할 수 있다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1397](https://linear.app/minswon/issue/APP-1397/분석-요청-만료-기록과-노트-삭제가-서로-다른-순서로-요청-행을-잠가-교착할-수-있다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="c2657f5a-0758-4086-a6b3-93c16685b9b9" href="https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다">APP-1390</issue> 의 삭제 경합 점검(PR <pull-request id="e5de9032-acdd-4947-bb86-da72d87242ad" href="https://linear.app/minswon/review/app-13891390-삭제-경합에서-업체-제출fk-500-막기-f8ab8a5ae00b">team-minswon/heymoa-server#520</pull-request>)에서 드러났습니다. **추정이라 재현 테스트로 먼저 확인합니다** — 재현이 안 되면 닫습니다.

## 추정

`RecordExpiredAnalysisRequestsHandler.record` 는 한 트랜잭션에서 만료 후보를 `created_at` 오름차순(만료 인덱스)으로 하나씩 조건부 UPDATE 하며 요청 행을 잠급니다. 부모(노트) 락은 잡지 않습니다. 노트 삭제는 노트를 잠근 뒤 CASCADE 로 요청 행을 지우는데, 이 순서가 `(note_id, created_at DESC)` 인덱스를 따르면 반대 순서가 됩니다. 한 노트에 만료 요청이 둘 이상이면 교착 → 한쪽이 `DeadlockLoserDataAccessException`.

## 고칠 자리(재현되면)

만료 기록도 삭제와 같은 규칙(노트 → 요청 행)으로 노트를 먼저 잠그고 존재를 확인합니다. 여러 노트는 id 순으로 잠급니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1397",
  "uuid": "fe55bea3-e0b6-4819-98fa-b87e86ee4f78",
  "title": "분석 요청 만료 기록과 노트 삭제가 서로 다른 순서로 요청 행을 잠가 교착할 수 있다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1397/분석-요청-만료-기록과-노트-삭제가-서로-다른-순서로-요청-행을-잠가-교착할-수-있다",
  "gitBranchName": "feature/app-1397-분석-요청-만료-기록과-노트-삭제가-서로-다른-순서로",
  "createdAt": "2026-10-22T12:56:58.299Z",
  "updatedAt": "2026-10-22T13:27:53.062Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:53.033Z",
  "startedAt": "2026-10-22T12:56:58.383Z",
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
      "startedAt": "2026-10-22T12:56:58.299Z",
      "endedAt": "2026-10-22T13:27:53.055Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:53.055Z",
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



#### 49646103-05ea-4d40-9bbe-eadbdcf5d6b2


```json
{
  "id": "49646103-05ea-4d40-9bbe-eadbdcf5d6b2",
  "attachments": [],
  "createdAt": "2026-10-22T13:00:43.352Z",
  "updatedAt": "2026-10-22T13:00:43.308Z",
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
재현 테스트로 교착을 확인했습니다. 추정이 맞았습니다.

- `DeleteNoteConcurrencyIT` 에 같은 노트의 만료 요청 둘을 두고, 만료 기록이 오래된 요청 행을 잠근 직후 노트를 지우게 했습니다. 고치기 전에는 삭제 쪽이 `deadlock detected` (`CannotAcquireLockException`) 로 졌습니다. CASCADE 는 `(note_id, created_at DESC)` 인덱스를 따라 최신 행부터 지웁니다.
- 고친 방식: 만료 기록이 노트마다 트랜잭션을 따로 열고 노트 → 요청 행 순서로 잠급니다. 프로젝트 몫도 같은 이유로 프로젝트마다 잠급니다. 둘을 한 트랜잭션에 두면 노트 → 프로젝트 순서가 되어 전체 순서(프로젝트 → 노트)를 거스르기 때문입니다.
- 커밋 `2f0b9a785`, PR #520 에 함께 올립니다.
```

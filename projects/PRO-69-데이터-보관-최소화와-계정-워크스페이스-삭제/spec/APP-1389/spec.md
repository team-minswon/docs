# APP-1389 — 프로젝트 삭제와 노트 생성이 겹치면 진 쪽이 FK 위반 500 으로 끝난다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1389](https://linear.app/minswon/issue/APP-1389/프로젝트-삭제와-노트-생성이-겹치면-진-쪽이-fk-위반-500-으로-끝난다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


````markdown
<issue id="3a3c4554-6f86-46c4-855f-bee1c3dd701a" href="https://linear.app/minswon/issue/APP-1388/삭제-경로의-동시성정합성을-지키는-통합-테스트가-없다">APP-1388</issue> 경합 테스트에서 드러났습니다.

## 현상

`DeleteProjectService` 는 프로젝트를 잠그지 않고 `noteRepository.existsByProjectId` 만 봅니다. `CreateNoteService` 도 프로젝트를 잠그지 않습니다. 둘이 같은 프로젝트에 겹치면 진 쪽이 업무 예외(`ProjectNotFoundException`·`ProjectHasNotesException`)가 아니라 `fk_notes_project` 위반 `DataIntegrityViolationException` 으로 끝납니다 — 사용자는 이유 없는 500 을 받습니다.

데이터는 안전합니다. `fk_notes_project` 가 `ON DELETE` 동작 없이(NO ACTION) 걸려 있어 프로젝트 없는 노트도, 노트째 사라진 프로젝트도 남지 않습니다(이 불변식은 <issue id="3a3c4554-6f86-46c4-855f-bee1c3dd701a" href="https://linear.app/minswon/issue/APP-1388/삭제-경로의-동시성정합성을-지키는-통합-테스트가-없다">APP-1388</issue> 의 통과 테스트가 지킵니다).

## 재현

`DeleteProjectServiceIT` 에 아래를 더하면 5바퀴 안에 실패합니다.

```kotlin
val (created, deleted) = runConcurrently(
    { createNote(CreateNoteCommand(userId, projectId, "경합 회의")) },
    { delete(userId, workspaceId, projectId) },
)
// 삭제가 이기면 created 가 ProjectNotFoundException 이어야 하는데
// DataIntegrityViolationException(fk_notes_project) 이 나온다
```

## 심각도

낮음 — 정합성은 FK 가 지키고, 드문 경합에서 응답 코드만 틀립니다. 계정·워크스페이스 삭제(PRO-69)가 프로젝트를 지울 때 같은 자리를 지나므로 그때 같이 고치면 됩니다.

## 고칠 자리(제안)

삭제가 `projectReader.findByIdForUpdate` 로 프로젝트를 잠그고, 노트 생성은 같은 행을 `FOR KEY SHARE` 이상으로 읽게 하면 직렬화됩니다.
````


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1389",
  "uuid": "2b137ffd-e177-4507-9791-997d0addb1c9",
  "title": "프로젝트 삭제와 노트 생성이 겹치면 진 쪽이 FK 위반 500 으로 끝난다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1389/프로젝트-삭제와-노트-생성이-겹치면-진-쪽이-fk-위반-500-으로-끝난다",
  "gitBranchName": "feature/app-1389-프로젝트-삭제와-노트-생성이-겹치면-진-쪽이-fk-위반",
  "createdAt": "2026-10-22T12:13:49.427Z",
  "updatedAt": "2026-10-22T13:27:31.452Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:31.419Z",
  "startedAt": "2026-10-22T12:27:38.476Z",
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
  "attachments": [
    {
      "id": "00ba961f-3e98-4fd7-b9e8-bc473ebc207a",
      "title": "[APP-1389·1390·1393·1394·1395·1396·1397] 삭제와 겹치는 쓰기를 한 잠금 규칙으로 직렬화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/520"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:13:49.427Z",
      "endedAt": "2026-10-22T12:27:38.494Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T12:27:38.494Z",
      "endedAt": "2026-10-22T13:27:31.443Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:31.443Z",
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
        "id": "APP-1388",
        "title": "삭제 경로의 동시성·정합성을 지키는 통합 테스트가 없다"
      },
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



#### ee9c3fe3-32c8-421c-8528-f133d9bd3749


```json
{
  "id": "ee9c3fe3-32c8-421c-8528-f133d9bd3749",
  "attachments": [],
  "createdAt": "2026-10-22T12:27:42.383Z",
  "updatedAt": "2026-10-22T12:27:42.299Z",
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
착수합니다. APP-1390 과 한 브랜치(`feature/app-1390-delete-race`)·PR 하나로 올립니다.

1. `DeleteProjectService`·`CreateNoteService` 의 프로젝트 조회 경로와 기존 `findByIdForUpdate` 류를 확인합니다.
2. 두 경로가 같은 프로젝트 행 락을 잡게 해 진 쪽이 `ProjectNotFoundException` 류(404)로 끝나게 합니다.
3. 이슈 본문 재현을 `DeleteProjectServiceIT`·`DeleteNoteConcurrencyIT` 에 진 쪽 예외 종류까지 단언하는 통과 테스트로 넣습니다.
```

# APP-1118 — 시계가 나노초를 주는 환경에서 영속 IT 3건이 실패합니다 (server)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1118/시계가-나노초를-주는-환경에서-영속-it-3건이-실패합니다-server)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

`./gradlew spotlessCheck build` 가 로컬에서 3건 실패합니다. dev `a12e7163` 에서도 같습니다.

* `AgentDelegationRepositoryIT` 2건: `private val now = Instant.now()` 를 저장한 뒤 다시 읽은 값과 `isEqualTo` 로 비교합니다
* `NotificationRepositoryImplIT` 1건: 저장 직후 메모리의 `createdAt`(나노초)과 DB 에서 다시 읽은 `createdAt`(마이크로초)을 비교합니다

PostgreSQL 은 시각을 마이크로초까지만 저장합니다. 이 머신의 `Instant.now()` 는 나노초 자리를 채웁니다. CI 는 평소 테스트를 돌리지 않아(`CI_TESTS` 꺼짐) 드러나지 않았습니다.

## 하는 것

* 테스트에서만 마이크로초로 맞춥니다(`truncatedTo(ChronoUnit.MICROS)`). 이 레포의 다른 테스트가 이미 같은 방식을 씁니다
* 운영 코드는 건드리지 않습니다. 나노초 자리는 의미 없는 값입니다
```

## 댓글 원문

### 댓글 9e5b4e19-26fa-4c56-92e0-5bb3985f9267

```json
{
  "id": "9e5b4e19-26fa-4c56-92e0-5bb3985f9267",
  "attachments": [],
  "createdAt": "2026-10-16T05:37:47.880Z",
  "updatedAt": "2026-10-16T05:37:47.806Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/462 (dev bfd0c121)

**된 것**
- `AgentDelegationRepositoryIT` 는 기준 시각을 마이크로초로 잘라 두고, `NotificationRepositoryImplIT` 는 감사 시각을 1마이크로초 오차 허용으로 비교합니다. `./gradlew spotlessCheck build` 를 실패 0건으로 통과했습니다

**안 된 것**
- 없습니다. 운영 코드는 의도대로 건드리지 않았습니다

**설계와 달라진 것**
- 이슈는 「`truncatedTo(MICROS)` 로 맞춘다」였는데, PostgreSQL 이 나노초를 잘라내지 않고 반올림해서 Notification 쪽은 자르기로 맞지 않았습니다(…428 대 …429). 그쪽만 오차 허용 비교로 바꿨습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1118",
  "uuid": "2d316bd0-e443-4a6f-a30a-7cf9efb171a4",
  "title": "시계가 나노초를 주는 환경에서 영속 IT 3건이 실패합니다 (server)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1118/시계가-나노초를-주는-환경에서-영속-it-3건이-실패합니다-server",
  "gitBranchName": "feature/app-1118-시계가-나노초를-주는-환경에서-영속-it-3건이",
  "createdAt": "2026-10-16T05:15:00.701Z",
  "updatedAt": "2026-10-16T07:18:52.567Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T05:37:27.717Z",
  "startedAt": "2026-10-16T05:15:00.757Z",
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
      "id": "b4352ef4-94d4-4942-9bd9-c7dc0d52fbae",
      "title": "[APP-1118] 시계가 나노초를 주는 환경에서 영속 IT 3건이 실패합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/462"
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
      "startedAt": "2026-10-16T05:15:00.701Z",
      "endedAt": "2026-10-16T05:37:27.744Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T05:37:27.744Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1121",
        "title": "이어 쓰는 안건에 agendaId 와 ref 를 함께 실은 회의 뒤 분석 결과가 400 으로 거절됩니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

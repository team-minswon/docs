# APP-807 — 프로젝트 개념 요약은 AI 콜백이 오지 않으면 「생성 중」에서 끝나지 않습니다

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-807/프로젝트-개념-요약은-ai-콜백이-오지-않으면-생성-중에서-끝나지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

프로젝트 개념 요약은 요청을 큐로 보낸 뒤 ai 콜백이 와야 `GENERATING` 에서 `SUCCEEDED`·`FAILED` 로 바뀝니다(`ProjectConceptSummary.begin` → `succeed`·`fail`). server 에는 콜백을 기다리는 시한이 없어서, 큐 메시지가 끝내 처리되지 않거나(반복 재수신 끝에 DLQ 이동, 메시지 유실) 콜백이 닿지 않으면 요약 행이 `GENERATING` 으로 남고 화면은 「생성 중」을 계속 보여 줍니다. 자동 요청(`RequestProjectSummaryHandler`)은 같은 판(설명 revision·승인 version)의 요청이 이미 있으면 요청하지 않으므로, 이 상태는 근거나 프로젝트 설명이 바뀌어 판이 달라질 때까지 풀리지 않습니다. 같은 구조인 회의 분석은 `ReadMeetingAnalysisFlowHandler` 가 요청 시각과 `analysis.request-timeout` 을 비교해 넘으면 분석 실패로 보여 줍니다. 프로젝트 요약에는 이 장치가 없습니다.

이 이슈가 끝나면 콜백이 오지 않은 요약은 정한 시한 뒤 화면에서 실패로 보이고, 같은 판이어도 다음 계기에 다시 요청됩니다. 같은 변경에서 server 쪽에 남은 낡은 주석(아래)을 바로잡습니다.

우선순위는 근거가 없어 `3 Medium` 으로 둡니다. 운영에서 실제로 `GENERATING` 에 갇힌 요약이 있었는지는 아직 조회하지 않았고, 갇히려면 큐 처리가 끝내 실패해야 하므로 빈도는 낮을 것으로 봅니다.

## 하는 것

- [ ] 요약 상태를 읽을 때 `GENERATING` 이 시한을 넘기면 실패로 취급합니다(읽기 전용 판정, DB 행은 바꾸지 않습니다). 시한은 `AnalysisProperties` 의 별도 키로 두고 큐 대기가 들어 있다는 점을 설명에 적습니다. 기준 시각은 `generationRequestId` 가 가리키는 요청 행의 생성 시각입니다.
- [ ] 시한이 지난 뒤 늦게 도착한 정상 콜백은 행이 아직 `GENERATING` 이라 지금처럼 `SUCCEEDED` 로 바뀝니다. 이 동작을 의도한 것으로 시험에 고정합니다.
- [ ] 같은 판의 요청이 시한을 넘겨 `GENERATING` 이면 `RequestProjectSummaryHandler` 가 막지 않고 새 요청을 만듭니다. 시한 직전에는 만들지 않는다는 시험으로 경계를 고정합니다.
- [ ] 낡은 주석 두 곳을 `OutboxCommitKick` 이 있는 현재 동작에 맞게 고칩니다: `src/main/resources/application.yml` 의 `outbox.publish` 주기 설명, `OutboxPublishScheduler` 의 「커밋 직후 깨우는 경로를 두지 않는다」 문단.

## 안 하는 것

* ai 쪽 콜백 재수신 처리와 `heymoa.yml` 주석 정정: heymoa-ai 이슈로 나눕니다.
* 시한이 지난 요약을 주기적으로 훑어 DB 상태를 바꾸는 스케줄러: 읽을 때 판정하는 방식(회의 분석과 같은 방식)으로 충분한지 먼저 봅니다.
* 시한 값 튜닝: 설정으로 열어 둘 뿐 값 결정은 운영 측정 뒤로 미룹니다.

## 완료 기준

- [ ] 콜백이 오지 않는 요청을 만들면 시한 뒤 요약 조회 응답이 실패 상태가 된다는 시험이 있다.
- [ ] 시한 안의 정상 콜백은 기존처럼 `SUCCEEDED` 가 되고, 시한 뒤 늦은 콜백도 `SUCCEEDED` 가 된다는 시험이 있다.
- [ ] 같은 판이 시한 넘게 `GENERATING` 이면 다시 요청하고 시한 직전에는 요청하지 않는다는 시험이 있다.
- [ ] 두 주석이 `OutboxCommitKick` 과 모순되지 않는다.

---

* 선행: 없음
* 후속: 없음
* PRD: docs `projects/PRO-53-프로젝트-분석-SQS-전환/prd.md`
```

### Linear 댓글 원문

#### 댓글 c75d0ce3-4488-4572-a707-9e3a3062af03

```json
{
  "id": "c75d0ce3-4488-4572-a707-9e3a3062af03",
  "attachments": [],
  "createdAt": "2026-10-01T07:20:28.973Z",
  "updatedAt": "2026-10-01T07:20:28.946Z",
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
반영: heymoa-server `dev` squash 커밋 27a044a1 ([#321](https://github.com/team-minswon/heymoa-server/pull/321))

**된 것**
- 시한(`analysis.project-summary-timeout`, 기본 PT12M)을 넘긴 `GENERATING` 요약은 읽을 때 `FAILED`·`errorCode=REQUEST_TIMEOUT` 으로 보입니다. DB 행은 바꾸지 않습니다. (`ReceiveProjectSummaryCallbackServiceIT` 로 시한 직전·직후 확인, `./gradlew spotlessCheck build` 통과)
- 시한 뒤 늦게 온 정상 콜백은 `SUCCEEDED` 가 됩니다(시험으로 고정).
- 같은 판의 요청이 시한을 넘겨 `GENERATING` 이면 자동 재요청이 새 요청을 만들고, 시한 직전에는 만들지 않습니다(`RequestProjectSummaryHandlerIT`). 이 부분은 codex 적대적 리뷰가 찾아냈고 수정했습니다. 수정 뒤 재리뷰는 돌리지 않았습니다.
- `application.yml`·`OutboxPublishScheduler` 의 낡은 주석을 `OutboxCommitKick` 과 맞게 고쳤습니다.

**안 된 것**
- web 이 `errorCode` 문자열로 분기하는지 확인하지 못했습니다. 시한 뒤 늦은 콜백이 오면 화면이 FAILED → SUCCEEDED 로 바뀔 수 있습니다(의도한 동작).
- 운영에서 실제로 `GENERATING` 에 갇힌 요약이 있었는지는 조회하지 않았습니다. 배포 전입니다.
- 프로젝트 요약의 400(출처 검증 실패)을 server 가 기록하는 경로는 없습니다(회의에는 있음). 별도 후속 후보입니다.

**설계와 달라진 것**
- 없습니다. spec 이 없는 이슈라 docs 반영은 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-807",
  "uuid": "b2c4da6b-5b56-4adf-829d-6c6e4543bd89",
  "title": "프로젝트 개념 요약은 AI 콜백이 오지 않으면 「생성 중」에서 끝나지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-807/프로젝트-개념-요약은-ai-콜백이-오지-않으면-생성-중에서-끝나지-않습니다",
  "gitBranchName": "feature/app-807-프로젝트-개념-요약은-ai-콜백이-오지-않으면-「생성",
  "createdAt": "2026-10-01T06:53:02.503Z",
  "updatedAt": "2026-10-01T07:20:33.444Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T07:19:34.216Z",
  "startedAt": "2026-10-01T07:15:31.370Z",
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
      "id": "981195f0-6075-4c9f-8b77-46ca86a7bd47",
      "title": "[APP-807] 프로젝트 개념 요약은 AI 콜백이 오지 않으면 「생성 중」에서 끝나지 않습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/321"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-01T06:53:02.503Z",
      "endedAt": "2026-10-01T07:15:31.389Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T07:15:31.389Z",
      "endedAt": "2026-10-01T07:19:34.242Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T07:19:34.242Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-53] 프로젝트 분석 SQS 전환",
  "projectId": "2e0abc95-2d72-408a-ac14-52091c0e7c0f",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

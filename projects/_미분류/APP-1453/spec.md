# APP-1453 — 노트 화면에서 「내 에이전트」 입력창의 기본 범위 칩을 노트 이동·이탈에 맞춰 갈아 끼우기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1453/노트-화면에서-내-에이전트-입력창의-기본-범위-칩을-노트-이동이탈에-맞춰-갈아-끼우기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 화면에 들어가면 그 노트가 「내 에이전트」 입력창에 범위 칩으로 미리 붙는다(새 대화, 기록에서 연 대화, 보낸 뒤 다음 질문 모두). 하지만 노트를 옮겨 다닐 때는 앞 노트 칩이 남아 칩이 쌓였고, 노트 밖으로 나가도 칩이 빠지지 않았다. 이미 손으로 붙인 회의록 칩이 있으면 같은 칩이 하나 더 붙었다.

## 바꾸는 것

* 다른 노트로 이동하면 기본 칩만 새 노트 칩으로 바꾼다. 사용자가 `@`로 직접 고른 칩은 남긴다.
* 노트 밖으로 나가면 기본 칩을 뺀다.
* 그 노트 칩이 이미 붙어 있으면 다시 붙이지 않는다.
* 사용자가 지운 기본 칩은 그 대화에서 다시 붙이지 않는다(지금 동작 유지).

## 완료 기준

* 새 대화, 기존 대화, 보낸 뒤, 칩을 지운 뒤, 노트 이동, 노트 밖 이동 각각을 다루는 테스트
* lint, typecheck, test:run, build 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1453",
  "uuid": "921bba64-d6ee-49e2-92bc-f2a2c6deefda",
  "title": "노트 화면에서 「내 에이전트」 입력창의 기본 범위 칩을 노트 이동·이탈에 맞춰 갈아 끼우기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1453/노트-화면에서-내-에이전트-입력창의-기본-범위-칩을-노트-이동이탈에-맞춰-갈아-끼우기",
  "gitBranchName": "feature/app-1453-노트-화면에서-「내-에이전트」-입력창의",
  "createdAt": "2026-10-25T03:40:55.315Z",
  "updatedAt": "2026-10-29T04:49:43.699Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T04:49:43.680Z",
  "startedAt": null,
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-25T03:40:55.315Z",
      "endedAt": "2026-10-29T04:49:43.693Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T04:49:43.693Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1453",
  "uuid": "921bba64-d6ee-49e2-92bc-f2a2c6deefda",
  "title": "노트 화면에서 「내 에이전트」 입력창의 기본 범위 칩을 노트 이동·이탈에 맞춰 갈아 끼우기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-25T03:40:55.315Z",
  "updatedAt": "2026-10-29T04:49:43.699Z",
  "url": "https://linear.app/minswon/issue/APP-1453/노트-화면에서-내-에이전트-입력창의-기본-범위-칩을-노트-이동이탈에-맞춰-갈아-끼우기"
}
```

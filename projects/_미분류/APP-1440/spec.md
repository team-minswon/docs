# APP-1440 — 새 대화 제목이 정해지는 동안 shimmer로 보이다가 AI 제목으로 바뀐다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1440/새-대화-제목이-정해지는-동안-shimmer로-보이다가-ai-제목으로-바뀐다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

새 대화에서 첫 질문 문장이 먼저 제목으로 보였다가 몇 초 뒤 AI 제목으로 다시 바뀐다. 제목이 두 번 바뀐다.

## 할 일

* 머리글 제목과 대화 기록 줄에서, 이 탭에서 시작한 대화의 제목이 아직 확정 전(`titleSource` `DEFAULT`, 또는 `QUESTION`인데 AI 제목을 기다리는 중)이면 「새 대화」 글자에 shimmer를 보인다. 첫 질문 문장은 제목으로 보이지 않는다.
* 대기 판정은 클라이언트에서 한다(서버 응답에 AI 요청 여부가 없음). 이 탭에서 첫 턴이 정상으로 끝난 뒤 15초까지 기다리고, 그 뒤에도 `QUESTION`이면 shimmer를 멈추고 임시 제목을 보인다. 턴이 실패하거나 취소되면 바로 임시 제목. 이 세션에서 시작하지 않은 옛 대화는 바로 임시 제목.
* AI 제목이 오면 페이드로 바꾼다(레이아웃 이동 없음, 목록 순서 유지). prefers-reduced-motion이면 정적.
* 기다리는 중에 이름을 바꾸면 그 이름을 바로 보인다(`USER`).
* 접근성: `aria-busy`와 「제목 만드는 중」 라벨.

## 완료 조건

* MSW: 첫 답 뒤 AI 제목이 늦게 붙는 흐름에서 shimmer → AI 제목으로 바뀐다.
* lint·typecheck·test:run·build 통과.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1440",
  "uuid": "73df9e97-97de-47e7-8254-c527a9f9612a",
  "title": "새 대화 제목이 정해지는 동안 shimmer로 보이다가 AI 제목으로 바뀐다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1440/새-대화-제목이-정해지는-동안-shimmer로-보이다가-ai-제목으로-바뀐다",
  "gitBranchName": "feature/app-1440-새-대화-제목이-정해지는-동안-shimmer로",
  "createdAt": "2026-10-24T16:39:17.789Z",
  "updatedAt": "2026-10-24T17:32:18.299Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:18.275Z",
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
      "startedAt": "2026-10-24T16:39:17.789Z",
      "endedAt": "2026-10-24T17:32:18.290Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:18.290Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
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
  "id": "APP-1440",
  "uuid": "73df9e97-97de-47e7-8254-c527a9f9612a",
  "title": "새 대화 제목이 정해지는 동안 shimmer로 보이다가 AI 제목으로 바뀐다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T16:39:17.789Z",
  "updatedAt": "2026-10-24T17:32:18.299Z",
  "url": "https://linear.app/minswon/issue/APP-1440/새-대화-제목이-정해지는-동안-shimmer로-보이다가-ai-제목으로-바뀐다"
}
```

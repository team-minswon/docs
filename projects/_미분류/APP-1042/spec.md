# APP-1042 — 실시간 전사·타임라인에서 위로 올리려 해도 아래로 다시 고정된다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1042/실시간-전사타임라인에서-위로-올리려-해도-아래로-다시-고정된다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

새 발화·항목이 붙는 동안 위로 스크롤을 올리려 하면 버벅이며 맨 아래로 다시 끌려 내려갑니다.

## 원인(코드 확인)

* `components/notes/transcript-view.tsx`와 `components/notes/note-timeline.tsx`가 모두 `FOLLOW_THRESHOLD_PX = 180`입니다. scroll 이벤트마다 「바닥에서 180px 안이면 따라가기 켬」으로 다시 판정해서, 휠로 180px 미만만 올리면 따라가기가 그대로 켜져 있고 다음 발화의 rAF 스크롤이 바닥으로 되돌립니다.
* 사용자 입력(휠·터치·키보드)과 프로그램 스크롤을 구분하지 않습니다.

## 할 일

* 위로 움직이는 입력이 오면 즉시 따라가기를 끄고, 사용자가 바닥 24px 안으로 내려오면 다시 켭니다. 두 화면이 한 곳의 판정을 씁니다.
```

## 댓글 원문

### 댓글 173912d1-860a-47f7-ba13-d626a9deb111

```json
{
  "id": "173912d1-860a-47f7-ba13-d626a9deb111",
  "attachments": [],
  "createdAt": "2026-10-09T07:02:23.408Z",
  "updatedAt": "2026-10-09T07:02:23.381Z",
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
web `dev`·`main` 4a73a42 (로컬 squash).

**된 것**
- 전사·타임라인에서 위로 올리면 따라가기를 입력 시점에 바로 끄고, 바닥 24px 안으로 내려와야 다시 켭니다. 공용 `lib/notes/follow-scroll.ts`. vitest 통과.

**안 된 것**
- 새 발화가 계속 붙는 상황의 실브라우저 확인과 타임라인 탭의 브라우저 확인은 못 했습니다(jsdom 시험만).

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1042",
  "uuid": "5196fef8-0cfd-4ef5-b1cf-7e0c66e9d7f3",
  "title": "실시간 전사·타임라인에서 위로 올리려 해도 아래로 다시 고정된다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1042/실시간-전사타임라인에서-위로-올리려-해도-아래로-다시-고정된다",
  "gitBranchName": "feature/app-1042-실시간-전사타임라인에서-위로-올리려-해도-아래로-다시",
  "createdAt": "2026-10-09T06:09:58.654Z",
  "updatedAt": "2026-10-09T07:02:16.369Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T07:02:16.342Z",
  "startedAt": "2026-10-09T06:09:58.718Z",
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
      "startedAt": "2026-10-09T06:09:58.654Z",
      "endedAt": "2026-10-09T07:02:16.362Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T07:02:16.362Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

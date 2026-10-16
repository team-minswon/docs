# APP-1038 — 「모든 노트」에서 새 노트가 첫 프로젝트로 조용히 만들어진다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1038/모든-노트에서-새-노트가-첫-프로젝트로-조용히-만들어진다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

* 「모든 노트」(프로젝트 미선택)에서 「새 노트」를 누르면 `useCreateMeeting` 이 `selectedProjectId ?? projects[0]` 로 **첫 프로젝트에 조용히 만든다.** 사용자는 어느 프로젝트에 들어가는지 보지도 고르지도 못합니다.
* 회의의 프로젝트는 **만들 때 고정**입니다: 서버 `Note.projectId` 는 불변(`val`)이고 `PATCH /v1/notes/{id}` 는 제목만 바꿉니다. 프로젝트를 옮기는 API 가 없습니다.
* 고정되어야 하는 이유(ai 쪽 영향): 회의 분석이 그 프로젝트의 지식으로 대조하고(`MeetingAnalysisSourceMatchHandler`·`ReplacementTargetHandler`), 검토본 확정이 그 프로젝트에 지식·할 일을 쌓습니다. 분석·확정 뒤에 옮기면 두 프로젝트의 지식이 섞이므로 **옮기는 기능은 두지 않는 것이 맞습니다.**

## 결정

* 서버·ai 변경 없음. 「프로젝트를 만든 뒤 바꿀 수 없다」를 유지하고, **만들 때 고르게** 합니다.

## 하는 일

* 새 회의 만들기 창에 프로젝트 칸을 둡니다: 보고 있던 프로젝트가 기본이고, 「모든 노트」에서는 이 워크스페이스에서 마지막으로 쓴 프로젝트(없거나 지워졌으면 첫 프로젝트)가 기본입니다. 프로젝트가 하나면 이름만 보입니다.
* 「회의를 만든 뒤에는 프로젝트를 바꿀 수 없습니다」를 창에 적습니다.
* 만들 때 고른 프로젝트로 노트를 만들고, 기억은 브라우저 저장소(막혀도 동작)에 둡니다.

## 하지 않는 것

* 만든 뒤 프로젝트 이동(위 이유), 서버 API 변경.

## 완료 기준

* 「모든 노트」에서 새 노트를 만들 때 프로젝트가 보이고 고른 프로젝트에 만들어진다.
```

## 댓글 원문

### 댓글 42e05998-421b-4e41-bb17-7b5ce4ebca19

```json
{
  "id": "42e05998-421b-4e41-bb17-7b5ce4ebca19",
  "attachments": [],
  "createdAt": "2026-10-09T06:59:52.669Z",
  "updatedAt": "2026-10-09T06:59:52.644Z",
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
web `dev`·`main` 에 반영했습니다(57f745e, 로컬 squash 병합).

**된 것**
- 새 회의를 만들 때 프로젝트를 고르게 했습니다. 마지막에 쓴 프로젝트를 기억하고, 대화상자를 닫으면 초기화합니다. 「모든 노트」에서 첫 프로젝트로 조용히 만들어지던 문제가 사라집니다.

**안 된 것**
- 없습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1038",
  "uuid": "0b312cdf-4da3-4482-adc7-840e9f288c00",
  "title": "「모든 노트」에서 새 노트가 첫 프로젝트로 조용히 만들어진다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1038/모든-노트에서-새-노트가-첫-프로젝트로-조용히-만들어진다",
  "gitBranchName": "feature/app-1038-「모든-노트」에서-새-노트가-첫-프로젝트로-조용히",
  "createdAt": "2026-10-09T05:43:38.600Z",
  "updatedAt": "2026-10-09T06:59:48.852Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T06:59:48.820Z",
  "startedAt": "2026-10-09T05:43:38.670Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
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
      "startedAt": "2026-10-09T05:43:38.600Z",
      "endedAt": "2026-10-09T06:59:48.844Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T06:59:48.844Z",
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

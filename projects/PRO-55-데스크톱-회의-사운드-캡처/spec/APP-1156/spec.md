# APP-1156 — 녹음 컨트롤이 전체·사이드 보기 전환 중 늘어나고 상태 문구가 넘칩니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1156/녹음-컨트롤이-전체사이드-보기-전환-중-늘어나고-상태-문구가-넘칩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 컨트롤의 긴 권한 문구와 위치·크기 애니메이션이 전체·사이드 보기 전환에 겹쳐 컨트롤이 늘어나고 문구가 영역을 벗어나 보입니다.

## 하는 것

* 녹음 상태가 바뀔 때의 너비 애니메이션은 유지하고, 전체·사이드 보기 이동에 따른 위치 애니메이션과 글자 변형을 방지합니다.
* 대기 문구를 짧게 하고 좁은 화면 안에 표시되게 합니다.
* 녹음 시작·중지·재시도 동작과 타임라인 전환은 유지합니다.

## 완료 기준

* 상태 전환이 끝나면 이전 컨트롤이 남지 않으며, 너비가 바뀌어도 글자가 늘어나지 않습니다.
* 짧은 대기 문구와 실제 녹음 제어가 회귀 검사를 통과합니다.
* 전체·사이드 전환에서 컨트롤이 늘어나거나 겹치지 않습니다.

선행: 없음
```

### Linear 댓글 원문

#### 댓글 d0427387-4513-4eb8-9884-c4c1a99c10fe

```json
{
  "id": "d0427387-4513-4eb8-9884-c4c1a99c10fe",
  "attachments": [],
  "createdAt": "2026-10-16T17:37:06.453Z",
  "updatedAt": "2026-10-16T17:37:06.424Z",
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
dev 로컬 squash 후 main fast-forward·push 완료: `78c9d3ef`.

사용자 확인에 따라 녹음을 눌렀을 때 너비가 늘어나는 애니메이션은 유지했습니다. 상태 변경에만 크기 보간을 적용하고 전체·사이드 보기의 위치 이동은 보간하지 않습니다. 자식은 크기가 변형되지 않도록 위치만 보정하며, 문구는 「권한 확인 중 / 녹음 시작 중 / 녹음 마무리 중」으로 줄이고 좁은 화면에서는 컨테이너 안에 제한합니다.

검증: 단위 2498개, E2E 110개(녹음 중 전체·사이드 전환 및 390px 화면의 버튼 잘림 회귀 포함), lint·typecheck·build와 codex 리뷰 통과. MSW 로컬 화면 확인 완료. 녹음 권한·서버·타임라인 애니메이션은 변경하지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1156",
  "uuid": "74afe058-0a05-43c8-98f4-87a1f7109ead",
  "title": "녹음 컨트롤이 전체·사이드 보기 전환 중 늘어나고 상태 문구가 넘칩니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1156/녹음-컨트롤이-전체사이드-보기-전환-중-늘어나고-상태-문구가-넘칩니다",
  "gitBranchName": "feature/app-1156-녹음-컨트롤이-전체사이드-보기-전환-중-늘어나고",
  "createdAt": "2026-10-16T17:31:18.894Z",
  "updatedAt": "2026-10-16T17:37:07.921Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:37:07.889Z",
  "startedAt": "2026-10-16T17:31:19.011Z",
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
      "startedAt": "2026-10-16T17:31:18.894Z",
      "endedAt": "2026-10-16T17:37:07.911Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:37:07.911Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

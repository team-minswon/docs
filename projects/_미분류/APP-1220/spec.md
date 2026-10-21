# APP-1220 — 노트 목록 행이 참석자를 3명까지만 보여 주고 메뉴 자리가 비어 있습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1220/노트-목록-행이-참석자를-3명까지만-보여-주고-메뉴-자리가-비어-있습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
노트 목록 행의 참석자 아바타가 3명까지만 보이고(4명 참여에도 +1), `…` 메뉴 자리를 미리 비워 두어 오른쪽이 어색합니다.

* 참석자 아바타 최대 4개 + 5명 이상이면 +N
* 기본은 아바타 그룹이 행 오른쪽 끝, 행 hover/포커스 시 transform 으로 왼쪽 이동하며 `…` 가 opacity 로 나타남
* 터치(hover: none)에서는 `…` 상시 표시, reduced-motion 이면 즉시
```

### Linear 댓글 원문

#### 댓글 9d3bd03b-4ea3-4bac-9a54-92dd197ae5ec

```json
{
  "id": "9d3bd03b-4ea3-4bac-9a54-92dd197ae5ec",
  "attachments": [],
  "createdAt": "2026-10-18T10:24:55.393Z",
  "updatedAt": "2026-10-18T10:24:55.359Z",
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
완료. 참석자 최대 4개(5명부터 4개 + +N), 아바타 그룹 오른쪽 끝 고정 → hover·키보드 포커스·메뉴 열림 시 translate -36px(200ms ease-out) + … opacity 전환, 터치는 상시 열림, reduced-motion 은 즉시. main 13c37330. 알려진 한계: 320px 에서 진행자+5명 이상이면 제목 min-w-16 과 약간 겹침, 전환 200ms 동안 투명 … 버튼이 클릭을 먼저 받을 수 있음.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1220",
  "uuid": "614291cb-57f2-4b82-b830-4dc5dbcfca93",
  "title": "노트 목록 행이 참석자를 3명까지만 보여 주고 메뉴 자리가 비어 있습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1220/노트-목록-행이-참석자를-3명까지만-보여-주고-메뉴-자리가-비어-있습니다",
  "gitBranchName": "feature/app-1220-노트-목록-행이-참석자를-3명까지만-보여-주고-메뉴",
  "createdAt": "2026-10-18T10:13:39.705Z",
  "updatedAt": "2026-10-18T11:51:53.646Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:24:56.754Z",
  "startedAt": "2026-10-18T10:13:39.760Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T10:13:39.705Z",
      "endedAt": "2026-10-18T10:24:56.773Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:24:56.773Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1229",
        "title": "smoke e2e 의 노트 행 메뉴 클릭이 아바타 링크에 가로채여 실패합니다"
      },
      {
        "id": "APP-1225",
        "title": "노트 행의 참석자 아바타 툴팁에 마우스를 올리면 「⋯」 메뉴 자리가 접힙니다"
      }
    ],
    "duplicateOf": null
  }
}
```

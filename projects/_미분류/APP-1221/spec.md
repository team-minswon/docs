# APP-1221 — 내 에이전트 버튼이 문구가 돌기만 하고 시선을 끌지 못합니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1221/내-에이전트-버튼이-문구가-돌기만-하고-시선을-끌지-못합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
우하단 「내 에이전트」 버튼의 말풍선이 hover 때만 뜨고 문구도 기능 설명이라 처음 온 사람의 시선을 끌지 못합니다.

**할 일**

* 문구를 「무엇이든 질문해보세요!」로 고정
* 약 30초 간격(처음 8초, 이후 30→60→120초, 최대 4회)으로 말풍선을 3초 띄우고, 로고 캐릭터(apple-touch-icon)가 한 번 인사하며 버튼 둘레가 한 번 번짐
* 채팅 열림·녹음 중·hover/포커스·입력 중·탭 숨김·안내 카드 표시 중에는 멈춤, reduced-motion 이면 말풍선만
* 레이아웃 이동 없음, shadcn Tooltip 재사용
```

### Linear 댓글 원문

#### 댓글 41a2f04a-c7f9-43dd-8eba-cbb6ec08f67c

```json
{
  "id": "41a2f04a-c7f9-43dd-8eba-cbb6ec08f67c",
  "attachments": [],
  "createdAt": "2026-10-18T10:28:55.870Z",
  "updatedAt": "2026-10-18T10:28:55.849Z",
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
web main 반영 (로컬 squash).

**된 것**
- 버튼 말풍선 문구를 「무엇이든 질문해보세요!」로 고정하고 hover·키보드 포커스 때만 보입니다 (shadcn Tooltip)
- 버튼 둘레에 옅은 파동(12px 확산, 2회)을 20·30·60·120초 간격으로 네 번까지 보냅니다. 안내 카드가 보일 때, 채팅이 열려 있을 때, 녹음·입력 중, 탭이 숨겨졌을 때는 시작하지 않습니다. 동작 줄이기에서는 파동이 없습니다

**안 된 것**
- 로고 캐릭터 애니메이션은 하지 않았습니다 (사용자가 D안=파동만으로 결정)
- 파동이 옅어 눈에 덜 띌 수 있어 실제 화면 확인 뒤 세기를 조정합니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1221",
  "uuid": "28bdb261-6d2f-4f88-958e-88fc4243d048",
  "title": "내 에이전트 버튼이 문구가 돌기만 하고 시선을 끌지 못합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1221/내-에이전트-버튼이-문구가-돌기만-하고-시선을-끌지-못합니다",
  "gitBranchName": "feature/app-1221-내-에이전트-버튼이-문구가-돌기만-하고-시선을-끌지",
  "createdAt": "2026-10-18T10:18:17.342Z",
  "updatedAt": "2026-10-18T10:28:57.208Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:28:57.185Z",
  "startedAt": "2026-10-18T10:18:17.420Z",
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
      "startedAt": "2026-10-18T10:18:17.342Z",
      "endedAt": "2026-10-18T10:28:57.202Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:28:57.202Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

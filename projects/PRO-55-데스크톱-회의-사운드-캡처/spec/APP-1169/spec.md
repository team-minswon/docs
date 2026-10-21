# APP-1169 — 화자 도크 접기 손잡이의 클릭 영역과 크기를 키웁니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1169/화자-도크-접기-손잡이의-클릭-영역과-크기를-키웁니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

도크 위쪽 접기 손잡이가 3px 막대라 누르기 어렵습니다. 클릭 영역도 막대 둘레의 얇은 줄뿐입니다.

## 할 일

* 손잡이 막대를 키웁니다(3px → 4px, 폭 32px → 44px)
* 클릭 영역을 도크 위쪽 가로 전체 24px 높이로 넓힙니다(시각 요소는 그대로 가운데)
* 호버 때 막대가 진해지고, 포커스 링을 유지합니다

## 하는 일 아닌 것

도크 동작·다른 디자인 변경.
```

### Linear 댓글 원문

#### 댓글 fa26d8f0-1c45-4f2b-88c5-c9f50e4f0c4d

```json
{
  "id": "fa26d8f0-1c45-4f2b-88c5-c9f50e4f0c4d",
  "attachments": [],
  "createdAt": "2026-10-17T13:25:25.954Z",
  "updatedAt": "2026-10-17T13:25:25.928Z",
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
후속 반영 (dev·main 모두)

- 호버 회색 배경 제거 (90c28311)
- 클릭 영역을 도크 가로 전체가 아니라 막대 둘레(양옆 24px, 높이 24px)로만 넓힘 — 전체 폭이면 도크 위쪽 아무 데나 눌러 접히는 부작용이 있어서 사용자 피드백으로 조정

설계와 달라진 것: 「가로 전체 24px 높이」 → 「막대 ± 24px」
```

#### 댓글 7306bca7-645b-47f3-ae7b-8099236791b6

```json
{
  "id": "7306bca7-645b-47f3-ae7b-8099236791b6",
  "attachments": [],
  "createdAt": "2026-10-17T13:14:09.754Z",
  "updatedAt": "2026-10-17T13:14:09.726Z",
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
머지: 916f46c5 (dev만, main 은 아직)

**된 것**
- 손잡이 막대 4px·44px로 키움
- 클릭 영역을 도크 위쪽 가로 전체 24px 높이로 넓힘(음수 여백으로 안쪽 여백까지 덮음), 호버 시 배경·막대가 진해지고 포커스 링 유지
- MSW 화면(Playwright)에서 막대 밖(가운데에서 40px 옆)을 눌러도 접히는 것 확인, 전체 테스트 통과

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1169",
  "uuid": "df92f498-2544-4244-a195-8a21c5b51800",
  "title": "화자 도크 접기 손잡이의 클릭 영역과 크기를 키웁니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1169/화자-도크-접기-손잡이의-클릭-영역과-크기를-키웁니다",
  "gitBranchName": "feature/app-1169-화자-도크-접기-손잡이의-클릭-영역과-크기를-키웁니다",
  "createdAt": "2026-10-17T13:12:38.840Z",
  "updatedAt": "2026-10-17T13:25:25.928Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T13:14:11.589Z",
  "startedAt": "2026-10-17T13:12:38.927Z",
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
      "startedAt": "2026-10-17T13:12:38.840Z",
      "endedAt": "2026-10-17T13:14:11.615Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T13:14:11.615Z",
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

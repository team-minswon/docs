# APP-1219 — 사이드바 프로젝트 섹션 등 펼침·접힘이 전환 없이 뚝 바뀝니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1219/사이드바-프로젝트-섹션-등-펼침접힘이-전환-없이-뚝-바뀝니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
사이드바 「프로젝트」 접기/펼치기, 설정의 「지난 연결」·「사용 내역」, 연결 가이드 「잘 안 될 때」, 승인 카드 「N건 더 보기」, 약관 목차·메일 미리보기 `<details>` 가 애니메이션 없이 즉시 바뀝니다. 이미 있는 `components/heymoa/collapse.tsx`(200ms grid 0fr→1fr)와 `<details>` 용 `::details-content` 전환을 공통으로 써 부드럽고 과하지 않게 맞춥니다. reduced-motion 이면 전환 없음.
```

### Linear 댓글 원문

#### 댓글 40aa10a3-b552-41f4-91bb-70aa19264cf1

```json
{
  "id": "40aa10a3-b552-41f4-91bb-70aa19264cf1",
  "attachments": [],
  "createdAt": "2026-10-18T10:16:26.409Z",
  "updatedAt": "2026-10-18T10:16:26.393Z",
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
완료. main cfa406dc. 사이드바 프로젝트·지난 연결·사용 내역·연결 가이드는 기존 Collapse(200ms, inert), 승인 카드·약관 목차·메일 미리보기 details 는 ::details-content 전환. 화살표 200ms 회전, reduced-motion 은 전환 없음. codex P2(포커스 링 잘림) 반영.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1219",
  "uuid": "e568e839-5272-4784-898d-67864b1d8d34",
  "title": "사이드바 프로젝트 섹션 등 펼침·접힘이 전환 없이 뚝 바뀝니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1219/사이드바-프로젝트-섹션-등-펼침접힘이-전환-없이-뚝-바뀝니다",
  "gitBranchName": "feature/app-1219-사이드바-프로젝트-섹션-등-펼침접힘이-전환-없이",
  "createdAt": "2026-10-18T10:07:23.777Z",
  "updatedAt": "2026-10-18T10:42:11.790Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:16:28.091Z",
  "startedAt": "2026-10-18T10:07:23.832Z",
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
      "startedAt": "2026-10-18T10:07:23.777Z",
      "endedAt": "2026-10-18T10:16:28.113Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:16:28.113Z",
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
        "id": "APP-1189",
        "title": "용어 사전을 설정과 프로젝트 정보에서 볼 화면이 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

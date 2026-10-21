# APP-1288 — 노트 상세 참석자 아바타를 목록과 같은 개수로 접기

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1288/노트-상세-참석자-아바타를-목록과-같은-개수로-접기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 상세 머리글(`components/notes/note-panel.tsx`)은 참석자 아바타를 3개까지만 보여 줘서, 4명인 회의도 아바타 3개와 `+1`로 보입니다. 목록(`note-list-row.tsx`)은 4개까지 보여 줍니다. `+1` 칩은 아바타 하나를 그리는 자리와 같은 폭이라 정보가 없습니다.

## 하는 것

- [ ] 상세 머리글도 목록처럼 최대 4칸을 씁니다
- [ ] `NoteParticipantAvatars`가 넘칠 때 마지막 칸을 `+N`으로 바꿔, `+N`은 항상 2 이상이 되게 합니다. 4명이면 아바타 4개, 5명이면 아바타 3개와 `+2`입니다

## 완료 기준

- [ ] 4명은 아바타 4개, 5명은 아바타 3개와 `+2`로 보입니다(목록·상세 모두)
- [ ] 관련 vitest 통과

우선순위는 판단 근거가 없어 기본값(Medium)입니다.
```

### Linear 댓글 원문

#### 댓글 1aeb3695-e1d7-438e-aa12-429af86c9ef8

```json
{
  "id": "1aeb3695-e1d7-438e-aa12-429af86c9ef8",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:14.084Z",
  "updatedAt": "2026-10-21T13:18:14.037Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f5a73c43 (dev·main, 2026-10-21)

**된 것**
- 노트 목록·상세·랜딩 데모 모두 참석자 칸 최대 4(데모 3), 넘치면 마지막 칸을 `+N`(N≥2)으로 접습니다

**안 된 것**
- 참여자 편집 칸은 5칸 그대로입니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1288",
  "uuid": "1904db18-4312-4718-b982-c455f4211569",
  "title": "노트 상세 참석자 아바타를 목록과 같은 개수로 접기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1288/노트-상세-참석자-아바타를-목록과-같은-개수로-접기",
  "gitBranchName": "feature/app-1288-노트-상세-참석자-아바타를-목록과-같은-개수로-접기",
  "createdAt": "2026-10-21T12:26:31.351Z",
  "updatedAt": "2026-10-21T13:18:15.344Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:15.322Z",
  "startedAt": "2026-10-21T12:26:31.456Z",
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
      "startedAt": "2026-10-21T12:26:31.351Z",
      "endedAt": "2026-10-21T13:18:15.338Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:15.338Z",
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

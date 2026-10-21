# APP-1195 — 선택됨과 hover 색이 화면마다 달라 구별이 안 됩니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1195/선택됨과-hover-색이-화면마다-달라-구별이-안-됩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
사이드바에서 선택 항목과 hover 항목이 모두 흰 배경 알약이라 구별이 안 됨. 설정 사이드바 기준(선택 `bg-[var(--el-surface-strong)] font-medium`, hover `hover:bg-[var(--el-surface-strong)]/55`, `aria-current`)으로 앱 전체를 전수조사해 맞춘다.
```

### Linear 댓글 원문

#### 댓글 794ca36b-d5bb-4303-9788-92f42ec281b2

```json
{
  "id": "794ca36b-d5bb-4303-9788-92f42ec281b2",
  "attachments": [],
  "createdAt": "2026-10-18T08:03:59.519Z",
  "updatedAt": "2026-10-18T08:03:59.504Z",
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
착수·완료. 원인: `--sidebar-accent` 가 흰 카드색이라 사이드바 선택·hover 가 같은 흰 알약이었음. 규칙: 선택=`--el-surface-strong`+font-medium, hover=같은 색 /55, 선택 위 hover 변화 없음. 변경: globals `--sidebar-accent`, ui/sidebar.tsx(hover /55, active 고정), chat-list, email-recipients-input. main 928de8a0. lint·tsc·vitest(438) 통과. 못 한 것: preview 스크린샷(인증/백엔드 필요), note-list-row 등 선택 상태 없는 hover 는 그대로, 다크 모드 값은 미변경.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1195",
  "uuid": "8559e9a7-410e-42a9-afdb-881de4db59ed",
  "title": "선택됨과 hover 색이 화면마다 달라 구별이 안 됩니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1195/선택됨과-hover-색이-화면마다-달라-구별이-안-됩니다",
  "gitBranchName": "feature/app-1195-선택됨과-hover-색이-화면마다-달라-구별이-안-됩니다",
  "createdAt": "2026-10-18T08:02:48.891Z",
  "updatedAt": "2026-10-18T08:38:46.836Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:04:00.744Z",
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
      "startedAt": "2026-10-18T08:02:48.891Z",
      "endedAt": "2026-10-18T08:04:00.754Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:04:00.754Z",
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
        "id": "APP-1205",
        "title": "회색 사이드바에서 선택 항목과 hover 항목이 여전히 같은 색으로 보입니다"
      }
    ],
    "duplicateOf": null
  }
}
```

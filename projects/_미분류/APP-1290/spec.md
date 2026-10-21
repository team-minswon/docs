# APP-1290 — 이어짐 링크로 이동한 안건을 형광펜으로 강조

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1290/이어짐-링크로-이동한-안건을-형광펜으로-강조)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

요약 탭 주제 아래 「└ 〈회의 이름〉에서 이어짐」 링크(`components/notes/review/topic-index.tsx:150` `ContinuedFrom`)를 누르면 `/w/<ws>/notes/<id>?view=full&tab=summary#summary-agenda-<agendaId>` 로 이동합니다. 도착한 화면은 해시를 따라 그 주제를 펼치고 가운데로 스크롤하며 버튼에 포커스를 줍니다(`topic-index.tsx:47` `selectAgenda`, `:65` 해시 추종). 하지만 화면에 눈에 띄는 표시가 없어서, 펼쳐진 주제가 여럿이거나 스크롤이 짧으면 어디를 봐야 하는지 알 수 없습니다. 같은 노트 안 이동(`topic-index.tsx:174`)과 「연결된 안건」에서 요약으로 가는 이동(`review-board.tsx:720`)도 같은 길을 지납니다.

전사 탭에서 근거 발화로 이동할 때는 형광펜(`app/globals.css` `.evidence-mark`, 길이·시간은 `components/notes/use-transcript-focus.ts` `penOf`)이 도착한 줄을 긋고 지웁니다.

## 하는 것

- [ ] `selectAgenda` 로 도착한 주제의 제목에 전사 탭과 같은 `.evidence-mark` 를 긋고, 획이 지워지는 시점에 표시를 거둡니다
- [ ] 다른 노트에서 넘어온 경우(해시로 도착), 같은 노트 안 이동, 새로고침으로 같은 해시가 다시 온 경우 모두 동작합니다
- [ ] 같은 안건으로 다시 이동하면 획을 처음부터 다시 긋습니다
- [ ] 요약 주제의 「타임라인에서 보기」로 타임라인 탭에 가면, 그 안건의 첫 묶음으로 옮겨 머리 제목에 같은 형광펜을 긋습니다. 지금은 `note-panel.tsx` 의 `onOpenTimeline` 이 탭만 바꾸고 어느 안건인지 넘기지 않습니다
- [ ] 화면이 바뀌는 이동(다른 노트 이어짐, 탭 전환)에서는 형광펜이 약 2.5초 머뭅니다. 전사 근거 점프의 시간은 그대로 둡니다

## 안 하는 것

* 새 형광 스타일·키프레임. 전사 탭 것을 그대로 씁니다
* `prefers-reduced-motion` 별도 처리. `.evidence-mark` 가 이미 정적 강조로 바꿉니다
* 포커스 이동 방식 변경. 지금처럼 주제 버튼에 포커스를 줍니다

## 완료 기준

- [ ] 이어짐 링크로 다른 노트에 도착하면 그 주제 제목에 `evidence-mark` 가 붙고 잠시 뒤 사라집니다 (e2e)
- [ ] 「타임라인에서 보기」를 누르면 타임라인 탭의 그 안건 첫 묶음 머리에 `evidence-mark` 가 붙고 펼쳐지며, 약 2.5초 뒤 사라집니다 (e2e)
- [ ] 관련 vitest·lint·typecheck 통과

---

* 선행: 없음
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 67fbff09-5309-4b46-a8b4-afe74a3eddc3

```json
{
  "id": "67fbff09-5309-4b46-a8b4-afe74a3eddc3",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:13.654Z",
  "updatedAt": "2026-10-21T13:18:13.629Z",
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
- 이어짐 링크와 「타임라인에서 보기」로 이동한 안건 제목에 전사 탭과 같은 형광펜이 그어집니다(화면이 바뀌는 이동은 약 2.5초)

**안 된 것**
- 형광펜이 그어지는 동안 같은 안건을 다시 누르면 처음부터 다시 긋지 않습니다

**설계와 달라진 것**
- `evidenceMarkOf`에 `holdMs` 인자를 두었습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1290",
  "uuid": "05c8d1f3-cb0e-47de-a2b1-5a0bf7156729",
  "title": "이어짐 링크로 이동한 안건을 형광펜으로 강조",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1290/이어짐-링크로-이동한-안건을-형광펜으로-강조",
  "gitBranchName": "feature/app-1290-이어짐-링크로-이동한-안건을-형광펜으로-강조",
  "createdAt": "2026-10-21T12:50:20.163Z",
  "updatedAt": "2026-10-21T13:18:15.161Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:15.112Z",
  "startedAt": "2026-10-21T12:50:20.236Z",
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
      "startedAt": "2026-10-21T12:50:20.163Z",
      "endedAt": "2026-10-21T13:18:15.152Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:15.152Z",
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

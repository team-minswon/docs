# APP-1198 — 메뉴·선택 목록 항목에 마우스를 올려도 손가락 커서가 나오지 않습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1198/메뉴선택-목록-항목에-마우스를-올려도-손가락-커서가-나오지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
공용 `components/ui/dropdown-menu.tsx`·`select.tsx`·`combobox.tsx` 항목이 `cursor-default` 라 랜딩 「기능」 메뉴 등 눌리는 항목에서 화살표 커서가 보였습니다. `cursor-pointer` 로 바꿉니다. 비활성 항목은 그대로 눌리지 않습니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1198",
  "uuid": "58abb140-0d23-478c-8d5d-7129539ffc4a",
  "title": "메뉴·선택 목록 항목에 마우스를 올려도 손가락 커서가 나오지 않습니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1198/메뉴선택-목록-항목에-마우스를-올려도-손가락-커서가-나오지-않습니다",
  "gitBranchName": "feature/app-1198-메뉴선택-목록-항목에-마우스를-올려도-손가락-커서가",
  "createdAt": "2026-10-18T08:19:37.587Z",
  "updatedAt": "2026-10-18T08:19:37.587Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:19:37.632Z",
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
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:19:37.587Z",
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

# APP-1205 — 회색 사이드바에서 선택 항목과 hover 항목이 여전히 같은 색으로 보입니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1205/회색-사이드바에서-선택-항목과-hover-항목이-여전히-같은-색으로-보입니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
<issue id="8559e9a7-410e-42a9-afdb-881de4db59ed" href="https://linear.app/minswon/issue/APP-1195/선택됨과-hover-색이-화면마다-달라-구별이-안-됩니다">APP-1195</issue> 뒤에도 사이드바 배경(#fafafa) 위에서 선택(#f0efed)과 hover(#f0efed 55%)의 차이가 4단계뿐이라 눈으로 구분되지 않습니다(목 화면 캡처로 확인). 회색 바탕의 목록(앱 사이드바·설정 사이드바·채팅 목록)은 선택을 `--el-hairline`(#e7e5e4)+font-medium, hover 를 `--el-surface-strong`(#f0efed)로 한 단계씩 벌립니다. 흰 팝오버(수신자 후보)는 그대로 둡니다.
```

### Linear 댓글 원문

#### 댓글 c13274f4-6ddd-4419-920e-bae1ec187532

```json
{
  "id": "c13274f4-6ddd-4419-920e-bae1ec187532",
  "attachments": [],
  "createdAt": "2026-10-18T12:14:16.659Z",
  "updatedAt": "2026-10-18T12:14:16.632Z",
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
커밋 0d5fd5d6 으로 반영되어 dev 에 있습니다. 회색 목록(앱 사이드바·설정 사이드바·채팅 목록)에서 선택은 `--el-hairline`+font-medium, hover 는 `--el-surface-strong` 으로 한 단계씩 벌렸습니다. 상태 정리 중 Done 으로 옮겼습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1205",
  "uuid": "de13f80e-db66-41f1-9d22-8a69a5e40d8e",
  "title": "회색 사이드바에서 선택 항목과 hover 항목이 여전히 같은 색으로 보입니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1205/회색-사이드바에서-선택-항목과-hover-항목이-여전히-같은-색으로-보입니다",
  "gitBranchName": "feature/app-1205-회색-사이드바에서-선택-항목과-hover-항목이-여전히",
  "createdAt": "2026-10-18T08:38:46.498Z",
  "updatedAt": "2026-10-18T12:14:15.492Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T12:14:15.461Z",
  "startedAt": "2026-10-18T08:38:46.567Z",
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
      "startedAt": "2026-10-18T08:38:46.498Z",
      "endedAt": "2026-10-18T12:14:15.484Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T12:14:15.484Z",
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
        "id": "APP-1195",
        "title": "선택됨과 hover 색이 화면마다 달라 구별이 안 됩니다"
      }
    ],
    "duplicateOf": null
  }
}
```

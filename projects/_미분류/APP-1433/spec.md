# APP-1433 — 에이전트 채팅 이름 바꾸기·기록 줄 메뉴 삭제·AI 제목 반영 (web)

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1433](https://linear.app/minswon/issue/APP-1433/에이전트-채팅-이름-바꾸기기록-줄-메뉴-삭제ai-제목-반영-web). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 무엇

내 에이전트 패널에서 대화 이름을 바꾸고, 기록 줄 메뉴에서 이름 바꾸기·삭제를 하며, 서버가 늦게 단 AI 제목이 목록·머리글에 반영되게 합니다.

## 범위 (heymoa-web)

* 머리글 제목을 누르면 그 자리에서 편집합니다. Enter·바깥 클릭은 저장, Esc는 취소, 비었거나 그대로면 저장하지 않습니다. 한글 조합 중 Enter는 무시합니다.
* 기록 줄에 \[⋯\] 메뉴(이름 바꾸기·삭제)를 둡니다. 터치 화면에서는 늘 보이고, 키보드로 닿습니다. 삭제는 기존 확인창·삭제 경로를 그대로 탑니다.
* `PATCH /v1/agent-chats/{chatId}` `{title}`는 낙관적으로 갱신합니다. 실패하면 원래 이름으로 되돌리고 짧게 알리며, 404면 목록에서 뺍니다.
* 편집 중에 이벤트로 제목이 바뀌어도 쓰던 글자는 덮지 않습니다.
* AI 제목은 기존 `chats.changed` 무효화로 반영됩니다. 실시간 이벤트가 확정되기 전까지는 정상 완료된 턴 뒤 목록을 한 번 다시 읽습니다.

## 남은 것

* openapi3.yml 미러에 PATCH가 들어오면 생성 훅으로 바꿉니다(`lib/chat/rename-chat.ts`).
* 서버 제목 변경 이벤트 이름이 확정되면 폴백 재조회를 정리합니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1433",
  "uuid": "16e382fe-2902-4348-8e27-829e72bca884",
  "title": "에이전트 채팅 이름 바꾸기·기록 줄 메뉴 삭제·AI 제목 반영 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1433/에이전트-채팅-이름-바꾸기기록-줄-메뉴-삭제ai-제목-반영-web",
  "gitBranchName": "feature/app-1433-에이전트-채팅-이름-바꾸기기록-줄-메뉴-삭제ai-제목",
  "createdAt": "2026-10-24T13:39:59.748Z",
  "updatedAt": "2026-10-24T16:22:03.492Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T16:22:03.455Z",
  "startedAt": "2026-10-24T13:47:16.054Z",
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
    "Feature"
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
      "startedAt": "2026-10-24T13:39:59.748Z",
      "endedAt": "2026-10-24T13:47:16.073Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-24T13:47:16.073Z",
      "endedAt": "2026-10-24T16:22:03.484Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T16:22:03.484Z",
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
    "blocks": [
      {
        "id": "APP-1436",
        "title": "「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글


댓글 없음.

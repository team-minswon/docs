# APP-1406 — 녹음 일시정지 버튼을 ⏸ 「일시정지」로 바꾸고 화면·메일·알림의 「중지」를 「일시정지」로 통일

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1406](https://linear.app/minswon/issue/APP-1406/녹음-일시정지-버튼을-일시정지로-바꾸고-화면메일알림의-중지를-일시정지로-통일). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

사용자 피드백(0S0GK6XAQX97H): 녹음 일시정지 버튼이 ■ 라서 회의를 완전히 끝내는 버튼처럼 보이고 끊길 것 같다.

## 할 일

* 녹음 컨트롤(웹·데스크톱 Electron)의 일시정지 버튼을 ■ → ⏸(lucide `Pause`) + 「일시정지」 글자로. 좁은 폭에서 글자를 숨기면 tooltip·aria-label 유지. 「회의 종료」는 지금처럼 따로.
* 화면·메일·인앱 알림·도움말(ko·en)·처리방침·약관 문구에 보이는 회의 「중지」를 「일시정지」로 이름만 통일(의미 그대로, 시행일 그대로). 영어는 Pause/Paused.
* 바꾸지 않음: 내부 식별자(`PAUSED`, `PausedMeetingFollowup`, API enum·경로), Grafana 가 읽는 로그 문구, 채팅 답변 「중지」(회의 녹음과 다른 기능).

## 확인

* web: 1440·1024 렌더로 녹음 중·일시정지 확인, test:run·lint·typecheck·build·관련 e2e
* server: spotlessCheck build, 메일 미리보기 갱신
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1406",
  "uuid": "79119c77-8538-4b4d-bb24-711820359144",
  "title": "녹음 일시정지 버튼을 ⏸ 「일시정지」로 바꾸고 화면·메일·알림의 「중지」를 「일시정지」로 통일",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1406/녹음-일시정지-버튼을-일시정지로-바꾸고-화면메일알림의-중지를-일시정지로-통일",
  "gitBranchName": "feature/app-1406-녹음-일시정지-버튼을-「일시정지」로-바꾸고",
  "createdAt": "2026-10-23T03:04:11.147Z",
  "updatedAt": "2026-10-23T03:30:10.366Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:30:10.339Z",
  "startedAt": "2026-10-23T03:04:11.174Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "c4ad97f7-46b3-4c25-a887-046a76c275f1",
      "title": "[APP-1406] 메일·오류 문구의 회의 「중지」를 「일시정지」로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/526"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T03:04:11.147Z",
      "endedAt": "2026-10-23T03:30:10.359Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:30:10.359Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-64] 회의 종료 유도",
  "projectId": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-72",
    "uuid": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
    "name": "[PRO-64] 회의 종료 유도",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:16.117Z",
    "url": "https://linear.app/minswon/project/pro-64-회의-종료-유도-1dd7cbd7a421"
  }
}
```


### 댓글


댓글 없음.

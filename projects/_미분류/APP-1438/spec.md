# APP-1438 — 사이드바 안 읽은 숫자를 채운 배지로 보이기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1438](https://linear.app/minswon/issue/APP-1438/사이드바-안-읽은-숫자를-채운-배지로-보이기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 문제

워크스페이스 사이드바의 「알림 7」「문의·피드백 1」은 항목 오른쪽에 회색 숫자만 있어 "새로 볼 것이 있다"로 안 읽힌다.

## 확인

* 알림 숫자: 안 읽은 알림 수 API(`unreadCount`)로, 읽지 않은 수가 맞다.
* 문의·피드백 숫자: 답이 달렸는데 아직 안 본 문의 수(`answer !== null && !answerSeen`)로, 읽지 않은 수가 맞다.
* 사이드바는 offcanvas로 접히고 아이콘만 남는 상태가 없다. 그래서 접힘 점은 만들지 않는다.
* `--el-*`에는 다크 토큰이 없다.

## 변경

* 공용 `UnseenCount`(사이드바 알림·문의, 「내 문의」 탭이 같이 씀)를 채운 배지로 바꾼다. 배경 `--el-primary`, 글자 `--el-on-primary`, 높이 18px, 최소폭 18px. 한 자리 숫자는 원, 두 자리부터는 알약으로 그리고 tabular-nums를 쓴다.
* 99를 넘으면 99+, 0이면 숨기고 aria-label은 지금 쓰는 것을 그대로 둔다.

## 완료 조건

* 단위 테스트를 추가하고 lint·typecheck·test:run·build가 통과한다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1438",
  "uuid": "cab034c6-5d30-4c14-a5c9-f0e232e9088e",
  "title": "사이드바 안 읽은 숫자를 채운 배지로 보이기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1438/사이드바-안-읽은-숫자를-채운-배지로-보이기",
  "gitBranchName": "feature/app-1438-사이드바-안-읽은-숫자를-채운-배지로-보이기",
  "createdAt": "2026-10-24T16:08:34.859Z",
  "updatedAt": "2026-10-24T16:22:10.958Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T16:22:10.938Z",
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
      "startedAt": "2026-10-24T16:08:34.859Z",
      "endedAt": "2026-10-24T16:22:10.951Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T16:22:10.951Z",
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
  },
  "projectSnapshot": null
}
```


### 댓글


댓글 없음.

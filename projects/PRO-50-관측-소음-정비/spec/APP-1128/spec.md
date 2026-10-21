# APP-1128 — ai 로그의 httpx 정상 요청 INFO 줄 제거

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1128/ai-로그의-httpx-정상-요청-info-줄-제거)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 문제

heymoa-ai 로그의 약 95%가 httpx 클라이언트 로거(`scope_name=httpx`)가 요청마다 남기는 INFO 한 줄입니다. 최근 1시간 7,536줄 중 7,155줄입니다. 대표 줄은 `HTTP Request: GET http://heymoa-server:8080/internal/v1/notes/transcript-cursors "HTTP/1.1 200 OK"` 입니다. 정상 응답이라 알려 주는 것이 없습니다.

## 원인

`observability.configure` 가 루트를 `LOG_LEVEL=INFO` 로 두는데 httpx 로거는 따로 조정하지 않습니다. 실시간 lane discovery 가 `poll_interval_seconds: 1.0`(heymoa.yml) 으로 transcript-cursors 를 매초 부릅니다.

## 범위

* httpx 로거의 2xx 응답 INFO 줄만 거릅니다. 4xx/5xx, 예외(타임아웃·연결 실패), 앱이 남기는 실패·재시도 로그는 그대로 둡니다.
* 대시보드·알림이 읽는 ai 로그는 `detected_level=error|warn` 과 `Failed to export` 뿐이라 영향이 없습니다.
* 폴링 주기 자체는 바꾸지 않습니다(후속 제안).
```

### Linear 댓글 원문

#### 댓글 f8cfc6b2-6e09-4909-9dfb-599346d27320

```json
{
  "id": "f8cfc6b2-6e09-4909-9dfb-599346d27320",
  "attachments": [],
  "createdAt": "2026-10-16T08:21:47.860Z",
  "updatedAt": "2026-10-16T08:21:47.827Z",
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
PR #271 squash a12357a7, deploy 런 38871448085 성공(heymoa-ai td:59, PRIMARY COMPLETED, failedTasks 0). 배포 직후 5분: scope_name=httpx 0줄, heymoa-ai 전체 285줄(배포 전 1시간 7,536줄 중 httpx 7,155줄). 폴링 주기(1초)는 그대로이며 후속 제안 대상입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1128",
  "uuid": "89283d1a-b3b3-49ba-adc1-bcc3e5c38093",
  "title": "ai 로그의 httpx 정상 요청 INFO 줄 제거",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1128/ai-로그의-httpx-정상-요청-info-줄-제거",
  "gitBranchName": "feature/app-1128-ai-로그의-httpx-정상-요청-info-줄-제거",
  "createdAt": "2026-10-16T07:50:08.965Z",
  "updatedAt": "2026-10-16T08:21:47.827Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:59:01.534Z",
  "startedAt": "2026-10-16T07:58:53.799Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "ae3f4518-ad3c-4fd3-b4ec-2960ad521c20",
      "title": "[APP-1128] ai 로그의 httpx 정상 요청 INFO 줄 제거",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/271"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-16T07:50:08.965Z",
      "endedAt": "2026-10-16T07:58:53.812Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-16T07:58:53.812Z",
      "endedAt": "2026-10-16T07:59:01.551Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:59:01.551Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-50] 관측 소음 정비",
  "projectId": "0a27ccc5-28b4-4261-91bd-bce4375ad500",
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

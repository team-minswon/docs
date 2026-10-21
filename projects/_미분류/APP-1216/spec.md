# APP-1216 — 새로 가입한 워크스페이스가 회의를 시작해도 운영자가 알 수 없습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1216/새로-가입한-워크스페이스가-회의를-시작해도-운영자가-알-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

최근 가입한 사람이 실제로 회의를 쓰는지 운영자가 알 방법이 없습니다.

## 할 일

* 만든 지 7일(설정) 안 된 워크스페이스에서 회의를 **처음 시작**할 때(재개·재연결 제외) 로그 한 줄을 남깁니다. 이름: 신규 워크스페이스 회의 시작 알림.
* 문구: `신규 워크스페이스 회의 시작: userId, userName, workspaceId, noteId, workspaceAgeDays`. userName(구글 계정 이름) 포함은 사용자 요청에 따른 logging 규칙의 의도된 예외. 이메일·제목·참석자 이름은 싣지 않습니다.
* 커밋 뒤에 조회하고, 실패해도 녹음 시작을 막지 않습니다.
* 설정: `alerts.new-workspace.{enabled,window,exclude-user-ids}`.
* Grafana 규칙은 별도(운영자).
```

### Linear 댓글 원문

#### 댓글 11491d24-f949-4fe2-bc76-b060bef5f523

```json
{
  "id": "11491d24-f949-4fe2-bc76-b060bef5f523",
  "attachments": [],
  "createdAt": "2026-10-18T10:14:39.630Z",
  "updatedAt": "2026-10-18T10:14:39.606Z",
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
착수: 시작 서비스의 `meetingStarts` 자리에서 커밋 뒤(`afterCommit`) 조회·로그 한 줄. 설정 `alerts.new-workspace.*`.

완료: PR #480 병합(e112c9b4a). 문구 `신규 워크스페이스 회의 시작: userId, userName, workspaceId, noteId, workspaceAgeDays`. 재개 제외, 조회 실패는 삼키고 WARN. logging 규칙 표에 userName 예외 추가. 아직 배포 안 함(PRO-61과 묶음). Grafana 규칙은 별도.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1216",
  "uuid": "f90431fc-6312-4c5b-b51c-1183470e2b2c",
  "title": "새로 가입한 워크스페이스가 회의를 시작해도 운영자가 알 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1216/새로-가입한-워크스페이스가-회의를-시작해도-운영자가-알-수-없습니다",
  "gitBranchName": "feature/app-1216-새로-가입한-워크스페이스가-회의를-시작해도-운영자가",
  "createdAt": "2026-10-18T09:49:14.232Z",
  "updatedAt": "2026-10-18T10:14:17.623Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:14:17.606Z",
  "startedAt": "2026-10-18T09:49:14.308Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "9a0556a9-7bad-4266-927b-cfaa7e7261f9",
      "title": "[APP-1216] 신규 워크스페이스 회의 시작 알림 로그",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/480"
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
      "startedAt": "2026-10-18T09:49:14.232Z",
      "endedAt": "2026-10-18T10:14:17.619Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:14:17.619Z",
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

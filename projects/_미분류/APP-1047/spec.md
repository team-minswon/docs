# APP-1047 — 예상된 4xx 응답 로그의 메시지 `업무 예외 거절`이 어휘 규칙과 어긋난다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1047/예상된-4xx-응답-로그의-메시지-업무-예외-거절이-어휘-규칙과-어긋난다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
`GlobalExceptionHandler`의 INFO 로그 `업무 예외 거절: exception={}, ...`(4곳)이 rule `logging`의 '<대상> <동작> 거절' 어휘에서 대상이 예외 분류라 어색합니다. 거절되는 것은 예외가 아니라 요청이고, 예외 이름은 `exception=` 키에 이미 있습니다.

**변경 범위**

* `api/.../common/presentation/api/GlobalExceptionHandler.kt`의 `업무 예외 거절` 4곳을 `요청 거절`로 바꿉니다. 키와 레벨은 그대로입니다.

**바꾸지 않는 것**

* 같은 파일의 ERROR 줄 `업무 예외 매핑 실패`는 알림 규칙 `heymoa error logs`가 메시지로 묶어 알리므로 유지합니다. 바꾸면 같은 오류가 새 묶음으로 한 번 더 울립니다.

대시보드·알림이 `업무 예외 거절`을 읽는지는 Grafana에서 확인해 PR에 적습니다.
```

## 댓글 원문

### 댓글 8c7684a5-b187-40c2-85a2-a406775f2107

```json
{
  "id": "8c7684a5-b187-40c2-85a2-a406775f2107",
  "attachments": [],
  "createdAt": "2026-10-09T07:49:26.993Z",
  "updatedAt": "2026-10-09T07:49:26.978Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/443 (병합), 배포 e3029f2a 성공

**된 것**
- `GlobalExceptionHandler` 의 INFO 로그 `업무 예외 거절` 4곳을 `요청 거절` 로 바꿨습니다. 대시보드·알림 쿼리에 쓰는 곳은 없었습니다.

**안 된 것**
- 배포 뒤 첫 4xx 가 아직 없어 새 문구가 실제 로그에 찍힌 것은 못 봤습니다. `업무 예외 매핑 실패`(ERROR)는 알림 묶음 때문에 일부러 두었습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1047",
  "uuid": "1c2949ec-f97a-4dc3-85ff-c09109850b79",
  "title": "예상된 4xx 응답 로그의 메시지 `업무 예외 거절`이 어휘 규칙과 어긋난다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1047/예상된-4xx-응답-로그의-메시지-업무-예외-거절이-어휘-규칙과-어긋난다",
  "gitBranchName": "feature/app-1047-예상된-4xx-응답-로그의-메시지-업무-예외-거절이-어휘",
  "createdAt": "2026-10-09T07:27:09.960Z",
  "updatedAt": "2026-10-09T18:08:39.047Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T07:36:29.323Z",
  "startedAt": "2026-10-09T07:27:10.031Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "95167f8c-d2f4-4cbe-94ce-2b7bb4c9597f",
      "title": "[APP-1047] 예상된 4xx 응답 로그의 메시지를 요청 거절로 바꿉니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/443"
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
      "startedAt": "2026-10-09T07:27:09.960Z",
      "endedAt": "2026-10-09T07:36:29.349Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T07:36:29.349Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1504 — 받는 사람 사서함이 가득 찬 일시 반송까지 장애 알림으로 울림

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1504/받는-사람-사서함이-가득-찬-일시-반송까지-장애-알림으로-울림)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
11-04 22:48 KST, 08:48 에 보낸 온보딩 메일 1통이 받는 사람의 Gmail 사서함이 가득 차 SES 재시도 끝에 일시 반송(`Transient`/`MailboxFull`, 4.4.7)됐습니다. 우리 발송에는 문제가 없었는데(계정 HEALTHY, 반송률 0.01%, 억제 목록에도 안 들어감) Slack #alert 에 장애 알림이 두 번 울렸습니다.

* Grafana `[장애] heymoa-server ERROR`: `SesFeedbackListener` 가 반송을 종류와 관계없이 ERROR 로 남깁니다.
* CloudWatch `heymoa-ses-bounce-count`: `AWS/SES Bounce` 지표는 일시·영구 반송을 가르지 않습니다.

**할 일 — 영구 반송만 알림**

* server: 반송 중 `bounceType=Transient` 는 WARN, 영구(`Permanent`)·판정 불가(`Undetermined`/`UNKNOWN`)는 ERROR 로 남깁니다. 로그 문구는 그대로 둡니다.
* infra: `heymoa-ses-bounce-count` 를 서버 로그의 영구 반송 줄을 세는 지표 필터 기반으로 바꿉니다. 비율 경보(`heymoa-ses-bounce-rate`)는 그대로 둡니다(`Reputation.BounceRate` 는 원래 영구 반송만 셉니다).
* `deploy/app/README.md` 경보 표를 고칩니다.
```

### Linear 댓글 원문

#### 댓글 9ddd862b-ad75-49c2-875a-12efeb9327d3

```json
{
  "id": "9ddd862b-ad75-49c2-875a-12efeb9327d3",
  "attachments": [],
  "createdAt": "2026-11-04T14:21:25.279Z",
  "updatedAt": "2026-11-04T14:21:25.250Z",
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
머지: https://github.com/team-minswon/heymoa-server/pull/555 (c12dde59) · 운영 배포 heymoa-server td:158 (2/2 실행, 롤아웃 COMPLETED)

**된 것**
- 반송 중 `bounceType=Transient` 는 WARN, 영구·판정 불가는 ERROR 로 남깁니다(SesFeedbackListenerTest 9건 통과, 로그 문구 그대로).
- 경보 `heymoa-ses-bounce-count` 는 지표 필터 `heymoa-ses-permanent-bounce` → `HeyMoa/SES PermanentBounce` 로 영구 반송만 셉니다. 운영 문서 `deploy/app/README.md` 갱신.

**안 된 것**
- 실제 영구·일시 반송이 새로 들어와 경보가 맞게 울리는지는 아직 관측하지 못했습니다(필터는 `test-metric-filter` 로만 확인).
- 첫 배포 실행은 CI 이미지 빌드 전에 돌려 「이미지 없음」으로 실패했고, 이미지가 생긴 뒤 다시 돌렸습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 62f9609c-f2b2-420f-8b18-acc698fa5813

```json
{
  "id": "62f9609c-f2b2-420f-8b18-acc698fa5813",
  "attachments": [],
  "createdAt": "2026-11-04T14:06:18.456Z",
  "updatedAt": "2026-11-04T14:06:18.427Z",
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
infra 반영 완료(11-04 23:10 KST 무렵)

- 지표 필터 `heymoa-ses-permanent-bounce`(`/ecs/heymoa-server`): `"SES 전달 이벤트 수신" "eventType=BOUNCE" -"bounceType=Transient"` → `HeyMoa/SES PermanentBounce`. `test-metric-filter` 로 영구 반송 줄만 맞고 일시 반송·전달 줄은 안 맞는 것을 확인했습니다.
- 경보 `heymoa-ses-bounce-count` 를 이 지표(5분 합 ≥ 1, 없으면 정상)로 바꿨습니다. 이름·SNS 대상은 그대로이고 상태는 OK 입니다.
- server 코드(일시 반송 WARN)는 PR [heymoa-server#555](https://github.com/team-minswon/heymoa-server/pull/555), 배포 전이라 Grafana ERROR 알림은 배포 뒤부터 조용해집니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1504",
  "uuid": "24760b88-2c01-436a-a2ea-d5326525d5cc",
  "title": "받는 사람 사서함이 가득 찬 일시 반송까지 장애 알림으로 울림",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1504/받는-사람-사서함이-가득-찬-일시-반송까지-장애-알림으로-울림",
  "gitBranchName": "feature/app-1504-받는-사람-사서함이-가득-찬-일시",
  "createdAt": "2026-11-04T14:04:14.814Z",
  "updatedAt": "2026-11-04T14:21:25.250Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T14:08:24.623Z",
  "startedAt": "2026-11-04T14:04:14.923Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "infra",
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "8c067311-a507-4a59-b7b5-cb36da782576",
      "title": "[APP-1504] 일시 반송은 WARN 으로 남기고 반송 경보는 영구 반송만 센다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/555"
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
      "startedAt": "2026-11-04T14:04:14.814Z",
      "endedAt": "2026-11-04T14:08:24.651Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T14:08:24.651Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

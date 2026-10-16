# APP-1045 — 기동 때마다 Flyway outOfOrder WARN 이 찍혀 경고 로그가 소음이 된다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1045/기동-때마다-flyway-outoforder-warn-이-찍혀-경고-로그가-소음이-된다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

`application.yml`이 `out-of-order: true`(마이그레이션 번호를 시각으로 매기는 규칙의 짝)라 서버가 뜰 때마다 `outOfOrder mode is active. Migration of schema "public" may not be reproducible.` WARN 이 찍힌다. 의도한 설정이라 조치할 것이 없는 줄이 경고 로그에 늘 섞인다.

## 방향

Flyway `org.flywaydb.core.internal.command` 로거를 prod·dev 에서 ERROR 로 올려 이 줄만 접는다. out-of-order 설정은 그대로 둔다.
```

## 댓글 원문

### 댓글 e22ad2f6-d2ca-4ff4-a890-e310beaa5e3c

```json
{
  "id": "e22ad2f6-d2ca-4ff4-a890-e310beaa5e3c",
  "attachments": [],
  "createdAt": "2026-10-09T07:34:26.270Z",
  "updatedAt": "2026-10-09T07:34:26.223Z",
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
배포 확인(2026-10-09, server 917924e2 · 태스크 리비전 94): 새 태스크 2개의 기동 로그에 outOfOrder WARN 이 없습니다(Loki `|= "outOfOrder"` 0건). 기동은 정상으로 끝났습니다(`Started ApplicationKt`).
```

### 댓글 3f69c92c-e381-4757-88c3-a36cf512a0c4

```json
{
  "id": "3f69c92c-e381-4757-88c3-a36cf512a0c4",
  "attachments": [],
  "createdAt": "2026-10-09T07:02:26.253Z",
  "updatedAt": "2026-10-09T07:02:26.211Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/442 (병합)

**된 것**
- `org.flywaydb.core.internal.command` 로거를 ERROR 로 올려 기동마다 찍히던 outOfOrder WARN 을 접었습니다. `ApplicationYamlTest` 통과.

**안 된 것**
- 배포 뒤 기동 로그에서 WARN 이 사라지고 마이그레이션 실패는 여전히 보이는지 확인이 필요합니다. 아직 배포 전입니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1045",
  "uuid": "03338bb0-a8eb-4461-a266-5ec3ea3c7fa1",
  "title": "기동 때마다 Flyway outOfOrder WARN 이 찍혀 경고 로그가 소음이 된다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1045/기동-때마다-flyway-outoforder-warn-이-찍혀-경고-로그가-소음이-된다",
  "gitBranchName": "feature/app-1045-기동-때마다-flyway-outoforder-warn-이-찍혀-경고-로그가",
  "createdAt": "2026-10-09T06:51:47.924Z",
  "updatedAt": "2026-10-09T07:34:26.223Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T07:02:09.486Z",
  "startedAt": "2026-10-09T06:51:49.118Z",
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
      "id": "6af0042e-8171-45fd-b41d-922aa8dbc989",
      "title": "[APP-1045] 기동마다 찍히는 Flyway outOfOrder 경고를 접습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/442"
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
      "startedAt": "2026-10-09T06:51:47.924Z",
      "endedAt": "2026-10-09T07:02:09.507Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T07:02:09.507Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

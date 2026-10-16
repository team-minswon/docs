# APP-1041 — 신규 가입자와 초대 수를 운영 대시보드에서 볼 수 없다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1041/신규-가입자와-초대-수를-운영-대시보드에서-볼-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

가입자 수와 초대 수를 보여 주는 서버 지표가 없어 Grafana 대시보드·알림을 만들 수 없다.

## 하는 일

* `heymoa_user_signups_total` Counter (tag `provider`): 새 사용자 생성이 커밋될 때 한 번
* `heymoa_workspace_invitations_total` Counter (tag `event` = created|accepted|expired)
* `heymoa_users_registered` Gauge: 가입자 총수, 60초 캐시

## 하지 않는 것

Grafana 패널·알림 생성(배포 뒤 별도). 개인정보를 태그/값에 싣지 않는다.

## 완료 기준

* 커밋 시점에만 증가(롤백 시 증가 없음), 재로그인은 증가 없음
* 단위 테스트와 `spotlessCheck build` 통과
```

## 댓글 원문

### 댓글 385e3428-2675-4a4c-9454-112d38a21b2b

```json
{
  "id": "385e3428-2675-4a4c-9454-112d38a21b2b",
  "attachments": [],
  "createdAt": "2026-10-09T06:59:49.817Z",
  "updatedAt": "2026-10-09T06:59:49.782Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/440 (병합 6e13c787)

**된 것**
- `heymoa_user_signups_total{provider}`, `heymoa_workspace_invitations_total{event}`, `heymoa_users_registered` 를 더했습니다. 카운터는 커밋 뒤에 증가하고 기동 때 0으로 등록합니다. `spotlessCheck build` 통과, codex 지적 3건 반영.

**안 된 것**
- Grafana 패널·가입 알림은 배포 뒤 지표 이름이 Prometheus 에 실제로 나오는지 확인한 다음에 붙입니다(OTel 변환 결과를 아직 못 봤습니다).
- `expired` 는 만료된 초대를 누가 건드린 요청에서만 셉니다(만료 스윕 없음).

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1041",
  "uuid": "dd09a9ed-1fe6-478e-8466-3941a744eaf9",
  "title": "신규 가입자와 초대 수를 운영 대시보드에서 볼 수 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1041/신규-가입자와-초대-수를-운영-대시보드에서-볼-수-없다",
  "gitBranchName": "feature/app-1041-신규-가입자와-초대-수를-운영-대시보드에서-볼-수-없다",
  "createdAt": "2026-10-09T06:09:12.549Z",
  "updatedAt": "2026-10-09T06:59:49.782Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T06:29:14.894Z",
  "startedAt": "2026-10-09T06:09:12.633Z",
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
      "id": "9e81113e-8437-4aa6-8d50-0d983be6844e",
      "title": "[APP-1041] 신규 가입자 수와 워크스페이스 초대 수 지표를 더합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/440"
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
      "startedAt": "2026-10-09T06:09:12.549Z",
      "endedAt": "2026-10-09T06:29:14.911Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T06:29:14.911Z",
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

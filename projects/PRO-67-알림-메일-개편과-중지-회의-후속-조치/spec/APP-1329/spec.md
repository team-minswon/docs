# APP-1329 — 운영 서버에 메일 수신거부 서명 키가 연결되지 않아 수신거부 링크를 만들 수 없다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1329/운영-서버에-메일-수신거부-서명-키가-연결되지-않아-수신거부-링크를-만들-수-없다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

<issue id="b5a60d6b-1cbf-412d-a483-384070eb27aa" label="APP-1311" href="https://linear.app/minswon/issue/APP-1311/메일-수신거부-서명-토큰-list-unsubscribe-원클릭-헤더" /> 의 수신거부 서명 토큰은 `email.unsubscribe.key`(`MAIL_UNSUBSCRIBE_SIGNING_KEY`)가 비어 있으면 링크를 만들지 못하고 모든 링크를 거절한다. 운영 태스크 정의에 이 값이 연결돼 있지 않다.

## 한 일·할 일

- [X] Secrets Manager `heymoa/server/prod` JSON 에 `MAIL_UNSUBSCRIBE_SIGNING_KEY`(무작위 64자) 추가 — 2026-10-22 사용자 지시, 값은 어디에도 출력·기록하지 않음
- [ ] `deploy/ecs/taskdef.json` secrets 에 같은 이름으로 연결(deploy.yml 이 커밋본을 기준으로 리비전을 만든다)
- [ ] 배포 뒤 기동 확인

## 완료 조건

* 배포한 태스크 정의에 `MAIL_UNSUBSCRIBE_SIGNING_KEY` secrets 항목이 있고 서버가 정상 기동한다
```

### Linear 댓글 원문

#### 댓글 ddcd9096-5e92-44ab-b3cc-fb12fc5021fd

```json
{
  "id": "ddcd9096-5e92-44ab-b3cc-fb12fc5021fd",
  "attachments": [],
  "createdAt": "2026-10-21T19:30:55.130Z",
  "updatedAt": "2026-10-21T19:30:55.040Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/aca5da3f (PR #501). 운영 배포 완료(td:121, 이미지 `e4f335a0`).

**된 것**
- Secrets Manager `heymoa/server/prod` 에 `MAIL_UNSUBSCRIBE_SIGNING_KEY` 추가(값 비공개), taskdef 연결, 배포한 td:121 에 secrets 항목 있음을 확인. 태스크 2/2 기동, 배포 뒤 ERROR 로그 0건

**안 된 것**
- 실제 서명 링크 발급·검증은 리마인더 소비 플래그를 켤 때 처음 쓰입니다(지금은 꺼짐)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1329",
  "uuid": "14f10f62-97db-47b4-8eb9-62434f6f1841",
  "title": "운영 서버에 메일 수신거부 서명 키가 연결되지 않아 수신거부 링크를 만들 수 없다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1329/운영-서버에-메일-수신거부-서명-키가-연결되지-않아-수신거부-링크를-만들-수-없다",
  "gitBranchName": "feature/app-1329-운영-서버에-메일-수신거부-서명-키가",
  "createdAt": "2026-10-21T18:48:23.493Z",
  "updatedAt": "2026-10-21T19:30:55.040Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:52:25.474Z",
  "startedAt": "2026-10-21T18:48:23.573Z",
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
      "id": "9d9f8bf7-323d-43ec-88e9-27d3bac41556",
      "title": "[APP-1329] 운영 태스크 정의에 메일 수신거부 서명 키 연결",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/501"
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
      "startedAt": "2026-10-21T18:48:23.493Z",
      "endedAt": "2026-10-21T18:52:25.495Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:52:25.495Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1329",
  "uuid": "14f10f62-97db-47b4-8eb9-62434f6f1841",
  "title": "운영 서버에 메일 수신거부 서명 키가 연결되지 않아 수신거부 링크를 만들 수 없다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T18:48:23.493Z",
  "updatedAt": "2026-10-21T19:30:55.040Z",
  "url": "https://linear.app/minswon/issue/APP-1329/운영-서버에-메일-수신거부-서명-키가-연결되지-않아-수신거부-링크를-만들-수-없다"
}
```

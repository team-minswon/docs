# APP-1473 — 녹음 종료가 서버에서 확인되면 「종료 상태를 확인하지 못했습니다」를 걷기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1473/녹음-종료가-서버에서-확인되면-종료-상태를-확인하지-못했습니다를-걷기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

일시정지(stop)가 완료 신호를 받지 못하면 `STOP_UNCONFIRMED_MESSAGE`(「녹음 종료 상태를 확인하지 못했습니다.」)를 띄웁니다. 이 토스트는 자동으로 닫히지 않습니다. 그 뒤 세션 폴링이 서버의 `COMPLETED` 를 받아 화면은 완료로 바뀌는데, reducer 의 `completed` 가 `error` 를 그대로 둡니다. 정상 저장된 녹음에 오류 토스트가 계속 남습니다. 성공이 실패처럼 보이는 경우입니다.

서버는 S3 저장이 끝나지 않으면 세션을 닫지 않고 `reattach(STORE_INCOMPLETE)` 를 보냅니다. 따라서 `COMPLETED` 는 받은 소리를 모두 저장했다는 뜻이고, 「확인하지 못했다」는 문구는 이 사실로 대체됩니다.

## 하는 것

- [X] 서버 완료가 오면 「녹음 종료 상태를 확인하지 못했습니다」 하나만 걷습니다. 이 문구는 이 탭이 소리를 다 보낸 뒤에만 서므로 누가 세션을 완료했든 잃은 것이 없습니다.
- [X] 버린 소리를 알린 문구(「N초를 올리지 못했어요」)와 녹음 중에 선 문구는 남깁니다. 한때 실패→완료 전이 전체로 넓혔으나, 다른 탭·부착이 같은 세션을 자기 끝 번호로 완료하면 이 탭이 버린 소리가 저장되지 않았는데도 경고가 사라져 되돌렸습니다(codex 적대적 리뷰 P2).

## 완료 기준

- [X] reducer 테스트: 종료 확인 실패 뒤 completed 이면 error 가 null, 버린 소리 문구와 녹음 중 문구는 남는다.
```

### Linear 댓글 원문

#### 댓글 89faa999-0d09-4b8d-b40e-9653e53091ce

```json
{
  "id": "89faa999-0d09-4b8d-b40e-9653e53091ce",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:10.217Z",
  "updatedAt": "2026-11-01T07:03:10.191Z",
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
완료. web `a92ef04a`. 서버 완료가 오면 「녹음 종료 상태를 확인하지 못했습니다」만 걷는다. 한때 실패→완료 전이 전체로 넓혔다가 codex 리뷰(다른 부착이 자기 끝 번호로 완료하면 이 탭이 버린 소리가 숨겨짐)로 되돌렸다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1473",
  "uuid": "6f879193-f6c1-46a5-ae6b-fbd7de28bef3",
  "title": "녹음 종료가 서버에서 확인되면 「종료 상태를 확인하지 못했습니다」를 걷기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1473/녹음-종료가-서버에서-확인되면-종료-상태를-확인하지-못했습니다를-걷기",
  "gitBranchName": "feature/app-1473-녹음-종료가-서버에서-확인되면-「종료",
  "createdAt": "2026-11-01T04:43:13.291Z",
  "updatedAt": "2026-11-01T07:05:05.743Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:05.724Z",
  "startedAt": "2026-11-01T04:43:13.436Z",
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
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-01T04:43:13.291Z",
      "endedAt": "2026-11-01T07:05:05.738Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:05.738Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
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
  "id": "APP-1473",
  "uuid": "6f879193-f6c1-46a5-ae6b-fbd7de28bef3",
  "title": "녹음 종료가 서버에서 확인되면 「종료 상태를 확인하지 못했습니다」를 걷기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:13.291Z",
  "updatedAt": "2026-11-01T07:05:05.743Z",
  "url": "https://linear.app/minswon/issue/APP-1473/녹음-종료가-서버에서-확인되면-종료-상태를-확인하지-못했습니다를-걷기"
}
```

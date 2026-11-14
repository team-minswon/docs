# APP-1476 — 만료된 READY 녹음 세션을 감시 작업이 닫기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1476/만료된-ready-녹음-세션을-감시-작업이-닫기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 세션을 만들고(READY) WebSocket 부착에 실패하면, 세션은 `readyExpiresAt` 이 지나도 열린 채 남습니다. 감시 작업 `CloseStaleTranscriptionSessionsService` 는 ACTIVE 만 닫습니다.

이때 드러나는 영향은 이렇습니다.

* 회의가 IN_PROGRESS 로 남습니다.
* 일시정지 리마인더·자동 종료 대상(PAUSED 만 고름)에서 빠집니다.
* 재개 뒤 부착에 실패한 회의는 이미 있던 후속 행도 열린 세션 때문에 무기한 보류됩니다.
* 다른 기기에서는 「다른 탭·기기에서 기록 중입니다」로 보일 수 있습니다(코드 판단).

본인이 다시 시작하거나 회의를 종료하면 READY_TIMEOUT 으로 걷히므로, 사람이 다시 손대지 않는 경우에만 남습니다.

## 하는 것

- [ ] 감시 작업이 `READY` 이고 `readyExpiresAt` 이 지난 세션도 고릅니다. 사유는 `READY_TIMEOUT` 이고 닫는 경로는 기존 그대로입니다. 회의는 기존 interrupt 경로로 PAUSED 가 됩니다.

## 완료 기준

- [ ] 만료 READY 가 닫히고 회의가 PAUSED 가 된다(테스트).
- [ ] 만료 전 READY 는 건드리지 않는다(테스트).
```

### Linear 댓글 원문

#### 댓글 04d94d39-37b8-4200-a888-bc7795531e83

```json
{
  "id": "04d94d39-37b8-4200-a888-bc7795531e83",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:04.023Z",
  "updatedAt": "2026-11-01T07:03:03.983Z",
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
완료. heymoa-server#547(dev `4db922f0`, 운영 td:152). 감시 작업이 만료 READY 를 READY_TIMEOUT 으로 닫고 회의를 PAUSED 로, 알림에 회의 누적 녹음 길이를 싣는다(0 을 보내 web 이 버리던 문제 포함). 판정은 `TranscriptionSession.staleReason` 하나. 남은 위험: 녹음을 한 번도 안 한 회의는 PAUSED 가 돼도 리마인더 후보가 아님.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1476",
  "uuid": "a2d674b0-2ea9-4e0d-9aaf-8aafdd352d43",
  "title": "만료된 READY 녹음 세션을 감시 작업이 닫기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1476/만료된-ready-녹음-세션을-감시-작업이-닫기",
  "gitBranchName": "feature/app-1476-만료된-ready-녹음-세션을-감시",
  "createdAt": "2026-11-01T04:43:33.373Z",
  "updatedAt": "2026-11-01T07:05:10.715Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:10.685Z",
  "startedAt": "2026-11-01T04:43:33.426Z",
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
      "startedAt": "2026-11-01T04:43:33.373Z",
      "endedAt": "2026-11-01T07:05:10.707Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:10.707Z",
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
    "relatedTo": [
      {
        "id": "APP-1472",
        "title": "녹음 시작·회의 종료 요청에 응답 시한 두기"
      },
      {
        "id": "APP-1480",
        "title": "녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1476",
  "uuid": "a2d674b0-2ea9-4e0d-9aaf-8aafdd352d43",
  "title": "만료된 READY 녹음 세션을 감시 작업이 닫기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:33.373Z",
  "updatedAt": "2026-11-01T07:05:10.715Z",
  "url": "https://linear.app/minswon/issue/APP-1476/만료된-ready-녹음-세션을-감시-작업이-닫기"
}
```

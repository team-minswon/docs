# APP-1480 — 녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1480/녹음분석-흐름-server-코드의-안-쓰는-코드와-엉킨-부분-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="379e52c7-0cd5-422e-91a1-06c09cd5419a" label="APP-1475" href="https://linear.app/minswon/issue/APP-1475/반영이-덮이기-전-분석-수동-재요청을-막고-자동-요청과-같은-준비-판정-쓰기" />\~1477 에서 녹음 세션 감시, 분석 입력 준비 판정, 화자 분리 잡 감시를 고쳤습니다. 그 과정에서 같은 판단이 여러 곳에 흩어져 있거나 쓰이지 않는 코드가 보였습니다. web 쪽 정리는 <issue id="de3b2fcc-38fb-48a8-9c0c-1a6ec9da11b8" label="APP-1479" href="https://linear.app/minswon/issue/APP-1479/녹음-흐름-web-코드의-엉킨-부분-정리" /> 입니다.

## 하는 것

- [ ] transcription, analysis 흐름, diarization 워치독에서 쓰이지 않는 코드와 중복된 판단을 동작 변경 없이 정리합니다.
- [ ] 정리하기 전에 그 동작을 잡는 테스트가 있는지 확인하고, 없으면 테스트부터 씁니다.

## 완료 기준

- [ ] `./gradlew spotlessCheck build` 가 통과합니다.
```

### Linear 댓글 원문

#### 댓글 cfbb31b4-1263-43a6-9339-7e1fe5ffd07d

```json
{
  "id": "cfbb31b4-1263-43a6-9339-7e1fe5ffd07d",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:16.102Z",
  "updatedAt": "2026-11-01T07:03:16.072Z",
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
완료. heymoa-server#547. `DiarizationStage.isTerminal`·`UNSEALED_SESSION` 별칭 삭제, `OpenSessionTakeover` 만료 분기 정리. 후보로만 남김: `MergePlan.offsetSamplesOf`(테스트 전용), 두 interrupt 의 중복(READY 알림 여부가 의도적으로 다름).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1480",
  "uuid": "cde26eea-99a9-42b8-8d99-035cce5bd4dd",
  "title": "녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1480/녹음분석-흐름-server-코드의-안-쓰는-코드와-엉킨-부분-정리",
  "gitBranchName": "feature/app-1480-녹음분석-흐름-server-코드의-안-쓰는",
  "createdAt": "2026-11-01T05:15:45.880Z",
  "updatedAt": "2026-11-01T07:05:16.847Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:16.822Z",
  "startedAt": "2026-11-01T05:15:45.953Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-01T05:15:45.880Z",
      "endedAt": "2026-11-01T07:05:16.839Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:16.839Z",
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
        "id": "APP-1477",
        "title": "멈춘 화자 분리 잡(READY·ASSEMBLING)에 전체 시한 두기"
      },
      {
        "id": "APP-1476",
        "title": "만료된 READY 녹음 세션을 감시 작업이 닫기"
      },
      {
        "id": "APP-1475",
        "title": "반영이 덮이기 전 분석 수동 재요청을 막고 자동 요청과 같은 준비 판정 쓰기"
      },
      {
        "id": "APP-1479",
        "title": "녹음 흐름 web 코드의 엉킨 부분 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1480",
  "uuid": "cde26eea-99a9-42b8-8d99-035cce5bd4dd",
  "title": "녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T05:15:45.880Z",
  "updatedAt": "2026-11-01T07:05:16.847Z",
  "url": "https://linear.app/minswon/issue/APP-1480/녹음분석-흐름-server-코드의-안-쓰는-코드와-엉킨-부분-정리"
}
```

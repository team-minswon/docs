# APP-1063 — 워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1063/워치독이-승인-재개-직후의-턴을-승인-대기로-다시-정산하려-합니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

승인 재개(`resumeFromApproval`)로 턴이 `IN_PROGRESS`가 된 뒤 ai가 첫 프레임을 쓰기 전까지, 스트림 꼬리는 옛 승인 카드입니다. 워치독(1초 간격)의 `StaleTurns.settlesFirst`는 이 턴을 "승인 대기로 굳힐 턴"으로 보고 매 tick 정산을 시도합니다. 상태 UPDATE·프레임 파싱 뒤 승인 등록이 0행이라 롤백되고, <issue id="a5a7bf1e-aad0-4d98-93c0-3c78d8161f7a" href="https://linear.app/minswon/issue/APP-1062/에이전트-일괄-쓰기-요청과-승인-재개-직후-정산이-운영에-warn을-남깁니다">APP-1062</issue> 이후 INFO `승인 카드 등록 건너뜀`이 한 줄씩 남습니다. 그 사이 턴 행 잠금도 잡힙니다.

같은 파일의 `stalenessOf`는 이 틈(재개가 `updated_at`을 찍는다)을 이미 알고 있는데 `settlesFirst`만 모릅니다.

## 할 일

- [ ] `settlesFirst`가 `IN_PROGRESS` + 꼬리가 승인 카드 + `updatedAt`이 꼬리 시각보다 뒤인 턴(재개된 턴)은 먼저 정산하지 않게 합니다. 단위 시험으로 막습니다.
- [ ] `ToolApprovals.register`의 0행 주석을 실제 경우(사라진 대화 · 같은 approvalId 재수신 · 경합)에 맞게 고칩니다.

## 근거

진행 중 턴의 `updated_at`을 찍는 것은 재개, 디스패치 직후 하트비트 기록, 승인 대기로 되돌리기뿐입니다. 첫 정산이 필요한 턴(카드로 끝났는데 펌프가 정산 못 함)은 카드가 하트비트 기록 뒤에 오므로 이 조건에 걸리지 않습니다.
```

## 댓글 원문

### 댓글 23532402-55be-461b-90f0-464aa5fd9296

```json
{
  "id": "23532402-55be-461b-90f0-464aa5fd9296",
  "attachments": [],
  "createdAt": "2026-10-12T03:08:14.888Z",
  "updatedAt": "2026-10-12T03:08:14.848Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/451 (dev `73e81862`)

**된 것**
- 꼬리가 승인 카드이고 그 승인이 이미 등록돼 있으면 정산이 UPDATE 전에 멈춥니다(`ToolApprovals.isStanding`). 재개 직후 워치독이 매 tick 돌리던 롤백될 정산과 `승인 카드 등록 건너뜀` 로그가 사라집니다.
- `FailStaleAgentChatTurnsServiceIT` 재개 시험이 그 로그가 없음을 단언합니다. 수정을 빼면 실패하는 것을 확인했습니다. `isStanding` 단위 시험 3건.
- 게이트: core·api·realtime 실패 없음. 루트 실패는 APP-1056 3건과 부하 탓 `DiarizationAcceptanceTest` 1건(단독 재실행 통과). CI 통과, codex 2차 지적 없음.

**안 된 것**
- 운영 배포 전입니다. APP-1062와 함께 다음 server 배포에 나갑니다.

**설계와 달라진 것**
- ③ 댓글대로 시각 비교 대신 승인 등록 여부로 가릅니다.
```

### 댓글 4ea95fa3-fea1-4b6e-ae4b-8665036c0352

```json
{
  "id": "4ea95fa3-fea1-4b6e-ae4b-8665036c0352",
  "attachments": [],
  "createdAt": "2026-10-12T02:49:06.860Z",
  "updatedAt": "2026-10-12T02:49:06.840Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
③ 설계와 다르게 갔습니다: `updatedAt`과 카드 시각 비교를 버리고, **카드의 승인이 이미 등록돼 있는지**로 가릅니다.

- 이유(codex P2): 하트비트 기록(`recordHeartbeatToken`)은 ai의 202 응답 *뒤에* `updated_at`을 찍습니다. ai가 카드를 쓴 뒤 202를 늦게 주면(재시도 `onceMoreIfBusy` 포함) 새 카드도 "옛 카드"로 판정돼, 승인 행이 안 생기고 턴이 타임아웃으로 죽습니다.
- 지금: `SettleAgentChatTurnHandler.settle`이 꼬리가 승인 카드이고 그 승인이 이미 있으면(`ToolApprovals.isStanding`) UPDATE 전에 false를 돌려줍니다. 승인 행은 첫 정산만 만들기 때문에 시계 차이가 끼지 않습니다.
- `StaleTurns`·워치독 서비스는 dev 그대로입니다. IT 픽스처 조정도 되돌렸습니다.
- 수정을 빼면 IT가 `승인 카드 등록 건너뜀` 로그로 실패하는 것을 다시 확인했습니다.
```

### 댓글 5679c36d-03fe-422d-9ac1-67d5834d1b53

```json
{
  "id": "5679c36d-03fe-422d-9ac1-67d5834d1b53",
  "attachments": [],
  "createdAt": "2026-10-12T02:35:44.450Z",
  "updatedAt": "2026-10-12T02:35:44.432Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수: plan 없이 갑니다. 파일 다섯 곳의 작은 수정입니다.

1. `StaleTurns.settlesFirst`에 `updatedAt`을 받습니다. 승인 카드가 꼬리인데 `updatedAt`이 카드보다 뒤면 재개된 턴으로 보고 먼저 정산하지 않습니다. 같은 파일의 `stalenessOf`가 이미 쓰던 근거(재개가 `updated_at`을 찍는다)입니다.
2. 단위 시험: 첫 정산이 필요한 턴(카드가 `updatedAt`과 같거나 뒤)은 그대로 정산, 재개된 턴은 건너뜀.
3. IT `6분 전 카드에 방금 승인해 재개한 턴은 그대로 둔다`를 보강합니다. 재개 뒤 tick에서 `승인 카드 등록 건너뜀`이 없어야 합니다. 수정을 빼면 이 단언이 실패하는 것을 확인했습니다.
4. 이 IT는 카드(6분 전)가 턴 생성(지금)보다 먼저인 비현실적 상태였습니다. 같은 파일 시험 2번의 규약("행은 프레임보다 먼저 생기므로 `updated_at`도 같이 늙힌다")대로 `updated_at`을 7분 전으로 맞췄습니다.
5. `ToolApprovals.register`의 0행 주석을 실제 세 경우로 고쳤습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1063",
  "uuid": "5f9657fa-0b51-4fc4-89e3-4a547c583f1f",
  "title": "워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1063/워치독이-승인-재개-직후의-턴을-승인-대기로-다시-정산하려-합니다",
  "gitBranchName": "feature/app-1063-워치독이-승인-재개-직후의-턴을-승인-대기로-다시",
  "createdAt": "2026-10-12T02:30:40.220Z",
  "updatedAt": "2026-10-12T03:07:57.800Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T03:07:57.768Z",
  "startedAt": "2026-10-12T02:30:40.334Z",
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
  "attachments": [
    {
      "id": "0476e826-456d-46f4-89f1-f9d69d5d3096",
      "title": "[APP-1063] 워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/451"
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
      "startedAt": "2026-10-12T02:30:40.220Z",
      "endedAt": "2026-10-12T03:07:57.792Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T03:07:57.792Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "projectId": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1056",
        "title": "dev 영속 통합 시험 3건이 시각 정밀도 차이로 실패합니다"
      },
      {
        "id": "APP-1062",
        "title": "에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다"
      }
    ],
    "duplicateOf": null
  }
}
```

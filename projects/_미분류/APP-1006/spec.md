# APP-1006 — 이벤트 리스너가 동기·커밋 후로 섞여 있고 아웃박스가 없다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1006/이벤트-리스너가-동기커밋-후로-섞여-있고-아웃박스가-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
PRO-57 PRD가 「안 하는 것」으로 못 박은 후속입니다. 별도 프로세스 분리와 함께 다룹니다.

## 현상

* 이벤트 리스너 23개가 동기(멤버 종료에 따른 권한 회수, 초대 알림, 회의 종료 시 화자 분리 잡, 드레인 등)와 커밋 후(분석 요청, 노트 토픽 발행, 프로젝트 요약 요청)로 섞여 있습니다. 기준표는 `src/test/resources/baseline/event-listener-timing.txt`입니다.
* 프로세스가 갈라지면 동기 리스너는 프로세스 경계를 넘을 수 없고, 커밋 후 리스너는 유실될 수 있습니다.
* 노트 토픽 발행은 Valkey pub/sub이라 구독이 끊기면 그동안의 메시지가 다시 오지 않습니다.

## 할 일

* 리스너별로 처리 시점(동기 / 커밋 후 / 아웃박스)을 결정합니다.
* 아웃박스 도입 범위를 정합니다. 기존 SQS 아웃박스 목적지(analysis, project-analysis)와 맞출지 봅니다.

## 관련

* realtime 별도 프로세스 분리 이슈와 함께 진행합니다.
```

## 댓글 원문

### 댓글 69a104ce-5445-49cc-be48-36f1ae03f336

```json
{
  "id": "69a104ce-5445-49cc-be48-36f1ae03f336",
  "attachments": [],
  "createdAt": "2026-10-08T08:23:41.298Z",
  "updatedAt": "2026-10-08T08:23:41.235Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/429 (병합)

**된 것**
- 리스너 결정표(`docs/issues/APP-1006-event-listener-timing-decision/plan.md`)를 병합했습니다. 시점·실패 영향·재시도 경로·realtime 분리 시 영향을 리스너별로 적었고 mermaid 그림 한 장이 있습니다.
- codex(gpt-6.1-sol) 적대적 리뷰 11건을 소스로 검증했고 전부 맞아서 반영했습니다. 직접 확인한 것: `RequestMeetingAnalysisHandler`의 `ALREADY_REQUESTED` 분기, `NoteAudioPurgeDispatcher`가 SQS가 아니라 S3 직접 삭제.
- 이슈 전제 정정: 아웃박스는 이미 있습니다. 아웃박스·스위퍼 후보는 회의 분석 요청 계기(`RequestMeetingAnalysisOnMeetingSettled`)와 프로젝트 요약 계기(`RequestProjectSummaryOnKnowledgeChanged`) 둘이고, 요약은 멱등하지 않아 스위퍼 전에 단일 실행 보장을 설계해야 합니다.
- realtime 분리 때 끊기는 이벤트 3종과 결정 순서를 적었습니다(봉인 이벤트 → 드레인 신호 → 노트 토픽).

**안 된 것**
- 스위퍼는 만들지 않았습니다. 운영에서 요청 유실이 확인된 증거가 없기 때문입니다. 도입 기준(임시 제안값)은 문서에 있습니다.
- 확인하지 못한 것: 종료 시각 컬럼·인덱스 유무, 요청 행 없는 종료 노트를 세는 지표, 화면이 놓친 노트 토픽 이벤트의 복구 여부(문서에 「추정」으로 표시).

**설계와 달라진 것**
- 이슈 제목의 「아웃박스 도입」은 하지 않았습니다(이미 있음). 배포할 코드는 없습니다.
```

### 댓글 e7b9fb96-2f84-4149-8eb6-34d793dcd473

```json
{
  "id": "e7b9fb96-2f84-4149-8eb6-34d793dcd473",
  "attachments": [],
  "createdAt": "2026-10-08T08:11:43.687Z",
  "updatedAt": "2026-10-08T08:11:43.654Z",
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
착수합니다(①). 코드 변경 없이 결정 문서만 씁니다.

**이슈 전제 정정**
- 제목의 「아웃박스가 없다」는 틀립니다. 아웃박스는 이미 있습니다(`OutboxEventSaved`·`OutboxCommitKick`·`OutboxPublishScheduler`·`SqsMessageProducer`, 목적지 analysis·project-analysis).
- 남은 문제는 아웃박스를 타지 않는 커밋 뒤 리스너 중 유실될 수 있는 것입니다. 기준표(`event-listener-timing.txt`)의 retry 줄로 보면 `RequestMeetingAnalysisOnMeetingSettled`(실행기에 넣는 인메모리 제출, 재시도 MANUAL)가 유일한 실질 후보입니다. `NoteTopicEventListener`는 설계상 유실을 허용합니다(NONE).

**이번 범위**
- 리스너 23개 결정표와 realtime 분리 시 끊기는 지점 그림을 `docs/issues/APP-1006-…/plan.md`로 남깁니다.
- 스위퍼를 지금 넣지 않는 이유는 운영에서 분석 요청이 유실된 증거가 없기 때문입니다(10-01 12건 동시 종료 시험에서 전부 요청됨). 도입 기준(증거)은 문서에 적습니다.
- 배포할 코드가 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1006",
  "uuid": "fa3ac709-4017-4201-8cc7-cc966fc8ee4e",
  "title": "이벤트 리스너가 동기·커밋 후로 섞여 있고 아웃박스가 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1006/이벤트-리스너가-동기커밋-후로-섞여-있고-아웃박스가-없다",
  "gitBranchName": "feature/app-1006-이벤트-리스너가-동기커밋-후로-섞여-있고-아웃박스가",
  "createdAt": "2026-10-08T05:20:44.192Z",
  "updatedAt": "2026-10-08T08:23:34.157Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T08:23:34.116Z",
  "startedAt": "2026-10-08T08:10:55.750Z",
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
      "id": "57f87118-7072-4503-bcdf-e67b093929b9",
      "title": "[APP-1006] 이벤트 리스너 처리 시점 결정표를 정리합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/429"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-08T05:20:44.192Z",
      "endedAt": "2026-10-08T08:10:55.785Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T08:10:55.785Z",
      "endedAt": "2026-10-08T08:23:34.152Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T08:23:34.152Z",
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
        "id": "APP-1005",
        "title": "realtime을 별도 프로세스·ECS 서비스로 분리할 수 없다"
      }
    ],
    "duplicateOf": null
  }
}
```

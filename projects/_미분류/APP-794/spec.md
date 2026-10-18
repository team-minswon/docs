# APP-794 — 삭제한 heymoa-media 큐의 Destination.MEDIA 상수와 설정 정리

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-794/삭제한-heymoa-media-큐의-destinationmedia-상수와-설정-정리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

`heymoa-media` 큐와 DLQ 는 보내는 쪽도 받는 쪽도 없이 쓰이지 않았고, 운영 AWS 에서 삭제했다. server 코드에는 그 큐를 가리키는 `Destination.MEDIA` 상수와 `aws.sqs.queues.media` 설정, 그것을 설명하는 주석, 그 상수를 쓰는 시험이 남아 있다. 지우면 새로 오는 사람이 존재하지 않는 큐가 쓰인다고 오해하지 않는다.

우선순위를 `4 Low` 로 둔 이유: 런타임 동작이 바뀌지 않는 정리라 판단할 근거가 급하지 않다.

## 하는 것

- [ ] `Destination.MEDIA` 상수와 `aws.sqs.queues.media` 설정(`SQS_QUEUE_MEDIA`)을 지운다
- [ ] `SqsMessageListener` 의 `heymoa-media` 를 언급하는 주석을 지우거나 현재 사실로 고친다
- [ ] `SqsMessageListenerTest` 가 `Destination.MEDIA` 로 만드는 「다른 큐의 같은 eventType 은 안 받는다」 시험은 남아 있는 다른 목적지(`Destination.AI` 등)로 바꿔 같은 불변식을 유지한다

## 안 하는 것

* AWS 큐 삭제: 이미 끝났다.
* heymoa-lab 의 큐 초기화·compose: lab 저장소에서 별도로 뺐다.
* heymoa-ai 의 `infra/sqs-init-pair.sh` 와 시험 환경 정리: 대상 레포가 다르다. 레포별 이슈로 나눈다.
* 새 큐나 이벤트 추가.

## 완료 기준

- [ ] `./gradlew spotlessCheck build` 통과
- [ ] `git grep -n "MEDIA\|heymoa-media\|SQS_QUEUE_MEDIA" -- src` 에서 큐 이름으로 쓰이는 참조가 0건
- [ ] 큐 메시지 리스너 시험이 목적지를 가르는 동작을 그대로 검증한다

---

* 선행: 없음
* 후속: 없음
* PRD: 없음 (미분류)
```

### Linear 댓글 원문

#### 댓글 883b9ff5-c02f-4e1d-b93b-c9154f07de23

```json
{
  "id": "883b9ff5-c02f-4e1d-b93b-c9154f07de23",
  "attachments": [],
  "createdAt": "2026-10-01T06:14:56.818Z",
  "updatedAt": "2026-10-01T06:14:56.743Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/313 (병합 `64426698`)

**된 것**
- 운영 AWS 의 `heymoa-media` 와 DLQ 삭제(삭제 전 메시지 0건·전송 0건 확인)
- server 의 `Destination.MEDIA`, `aws.sqs.queues.media`, 테스트 설정, 리스너 주석 정리. 로컬 `./gradlew spotlessCheck build` 2358건 통과, CI `Build and format` 통과

**안 된 것**
- 병합 뒤 운영 배포는 하지 않았습니다. 설정과 상수만 지운 정리라 런타임이 바뀌지 않습니다. 운영 태스크 정의에 `SQS_QUEUE_MEDIA` 가 남아 있어도 무시됩니다(태스크 정의 환경변수는 확인하지 못했습니다).
- ai pair 시험 환경은 APP-796 이, heymoa-lab 은 lab 저장소에서 따로 뺐습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 d22c868c-d1c9-488e-ab8a-a81bbe9b3255

```json
{
  "id": "d22c868c-d1c9-488e-ab8a-a81bbe9b3255",
  "attachments": [],
  "createdAt": "2026-10-01T06:08:54.848Z",
  "updatedAt": "2026-10-01T06:08:54.795Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/313

**진행**
- 운영 AWS 의 `heymoa-media` 와 DLQ 를 삭제했습니다(삭제 전 메시지 0건, 최근 14일 전송 0건 확인).
- server 에서 `Destination.MEDIA`, `aws.sqs.queues.media`, 테스트 설정의 `media`, 리스너 주석을 지웠습니다. 「다른 큐의 소비자는 안 쓴다」 시험은 `Destination.AI` 로 바꿨습니다.
- `./gradlew spotlessCheck build` 통과(2358건). 머지는 아직 안 했습니다.

**착수 때 이슈 상태·댓글을 늦게 달았습니다.** 코드를 먼저 만들고 이슈 상태를 나중에 옮겼습니다.

**설계 없이 진행했습니다.** 삭제만 하는 정리라 spec 과 plan 을 쓰지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-794",
  "uuid": "b492aad1-6ce2-4bd1-8379-b71267aef1ed",
  "title": "삭제한 heymoa-media 큐의 Destination.MEDIA 상수와 설정 정리",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-794/삭제한-heymoa-media-큐의-destinationmedia-상수와-설정-정리",
  "gitBranchName": "feature/app-794-삭제한-heymoa-media-큐의-destinationmedia-상수와-설정",
  "createdAt": "2026-10-01T05:19:56.396Z",
  "updatedAt": "2026-10-01T06:14:10.994Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T06:14:10.969Z",
  "startedAt": "2026-10-01T05:28:14.873Z",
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
      "id": "a2a5688c-ac1c-4542-b056-9e598fe1b950",
      "title": "[APP-794] 삭제한 heymoa-media 큐의 Destination.MEDIA 상수와 설정 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/313"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-01T05:19:56.396Z",
      "endedAt": "2026-10-01T05:28:14.888Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T05:28:14.888Z",
      "endedAt": "2026-10-01T06:14:10.987Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T06:14:10.987Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

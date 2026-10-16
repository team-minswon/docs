# APP-1116 — 끝난 노트의 회의 중 안건 쓰기 허용 — 회의 뒤 안건 callback 전까지 (server)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1116/끝난-노트의-회의-중-안건-쓰기-허용-회의-뒤-안건-callback-전까지-server)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

ai 는 회의 중 안건·관계를 주기마다 병렬로 확정합니다(<issue id="b6db0ee0-92c6-4c91-a03d-8a50cf6c3494" href="https://linear.app/minswon/issue/APP-924/실시간-관계-간선과-안건-연산을-한-호출로-4묶음마다-확정-도착마다-판정-삭제-ai">APP-924</issue>). 회의가 끝나면 마지막 명제까지 같은 구조로 마무리해, 회의 뒤 분석이 재판정 위주로 돌게 하려 합니다. 그런데 지금 `PUT /internal/v1/notes/{noteId}/agendas` 는 회의가 끝난 노트를 409 로 거절해서, 끝 직후의 마지막 안건 확정을 받을 자리가 없습니다. 관계 원장은 이미 끝난 노트도 받습니다.

```mermaid
sequenceDiagram
    participant AI as heymoa-ai
    participant S as heymoa-server
    Note over S: 회의 end
    AI->>S: PUT agendas (as_of ≤ 회의 끝)
    S-->>AI: 200 — 바꾼 뒤 (지금은 409)
    AI->>S: POST relation-events
    S-->>AI: 200 (지금도)
    S->>AI: 회의 뒤 분석 요청
    AI->>S: SUMMARY callback (안건 교체)
    AI->>S: PUT agendas
    S-->>AI: 409 — SUMMARY 뒤에는 거절
```

## 하는 것

|  | 지금 | 바꾼 뒤 |
| -- | -- | -- |
| 끝난 노트, SUMMARY callback 전 | 409 | 받음. `asOfSequence` 가 회의 끝을 넘으면 거절 |
| 끝난 노트, SUMMARY callback 뒤 | 409 | 409 그대로 |
| 진행 중 노트 | 받음 | 그대로 |

- [ ] 계약 `contracts/specs/openapi3-server.yml` 의 해당 operation 설명·409 조건 수정(docs PR)
- [ ] 구현과 짝 검사: 끝난 노트에 PUT 이 받아지고, SUMMARY 뒤 PUT 은 409

## 안 하는 것

* 회의 뒤 분석 요청 순서 바꾸기: 기다림은 ai 회의 뒤 확정 한 곳에 둡니다
* 관계 원장 규칙: 이미 끝난 노트를 받습니다

## 배포 순서

어느 쪽이 먼저 나가도 됩니다. server 가 아직 거절하면 ai 는 409 를 받고 회의 뒤 확정이 지금처럼 스스로 안건을 붙입니다.

---

spec: docs `docs/app-924/live-link` @ `b2ea8e9` 의 「회의 끝」 · 관련 <issue id="b6db0ee0-92c6-4c91-a03d-8a50cf6c3494" href="https://linear.app/minswon/issue/APP-924/실시간-관계-간선과-안건-연산을-한-호출로-4묶음마다-확정-도착마다-판정-삭제-ai">APP-924</issue>
````

## 댓글 원문

### 댓글 d602479e-af9c-4ff7-9890-3981f70db831

```json
{
  "id": "d602479e-af9c-4ff7-9890-3981f70db831",
  "attachments": [],
  "createdAt": "2026-10-16T05:06:58.195Z",
  "updatedAt": "2026-10-16T05:06:58.172Z",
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
짝 검사 결과를 덧붙입니다. ai 세션이 server `13958664` 이미지와 ai 최종 이미지로 짝 검사를 돌려 85건이 통과했다고 전해 왔습니다. 끝난 노트 PUT 이 분석 전에는 200, `agenda_analysis_request_id` 가 있으면 409 인 것을 둘 다 확인했다고 합니다. ai 는 dev 에 병합됐습니다(heymoa-ai#270 → `20101267`). 회의 끝 마무리가 반영되려면 server(`b737f308`)와 ai 를 같이 배포해야 합니다.
```

### 댓글 a1af9b42-b237-40fa-a6e5-6f2498c67877

```json
{
  "id": "a1af9b42-b237-40fa-a6e5-6f2498c67877",
  "attachments": [],
  "createdAt": "2026-10-16T04:36:18.908Z",
  "updatedAt": "2026-10-16T04:36:18.849Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/461 (dev b737f308) · 계약 미러 https://github.com/team-minswon/docs/pull/219 (4009f31c)

**된 것**
- 끝난 노트에도 회의 중 안건 PUT 을 받습니다. 회의 뒤 분석이 안건을 쓴 뒤에는 0개 확정이어도 409 `MEETING_ALREADY_ENDED` 입니다. 판정에는 노트 단위 표지 `notes.agenda_analysis_request_id` 를 쓰고, PUT 과 callback 은 같은 노트 행 잠금으로 직렬화됩니다(ApiTest 로 받음·409 를, 콜백 IT 로 0개 확정 뒤 표지를 확인했습니다)
- 분석 callback 은 직전 목록에 없는 agendaId 를 새 안건으로 받습니다. 늦은 실시간 PUT 이 분석 결과를 통째로 버리게 하지 않으려는 것입니다(AgendaSettlementTest)
- 마이그레이션 `V20261016_0326`: 분석 callback 이 저장된 끝난 노트를 표지로 채웁니다(테스트 DB 에서 적용 확인)

**안 된 것**
- `asOfSequence` 가 회의 끝을 넘는지는 server 가 검사하지 않습니다. ai 가 보장합니다(ai 세션이 코드로 확인)
- 짝 검사(ai APP-924 이미지와 함께)는 ai 쪽에서 돌릴 예정이고, 이 댓글 시점에는 결과를 받지 못했습니다
- 전체 build 의 무관한 3건 실패(`AgentDelegationRepositoryIT` 2, `NotificationRepositoryImplIT` 1, 나노초 정밀도)는 그대로입니다

**설계와 달라진 것**
- 「SUMMARY callback 전까지」 판정을 안건별 origin 이 아니라 노트 단위 표지로 했습니다(0개 확정을 가리려고)
- 이슈의 「asOfSequence 가 회의 끝을 넘으면 거절」은 넣지 않았습니다
- 분석 callback 의 없는 agendaId 를 새 안건으로 받는 것을 더했습니다(사용자 결정 ①)
```

### 댓글 8ceaecf0-7a13-4245-ad78-14f2177251ec

```json
{
  "id": "8ceaecf0-7a13-4245-ad78-14f2177251ec",
  "attachments": [],
  "createdAt": "2026-10-16T03:21:43.991Z",
  "updatedAt": "2026-10-16T03:21:43.937Z",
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
**설계와 달라진 것(③, 리뷰에서 발견)**: 끝난 노트에 PUT 을 열자 경로가 하나 새로 생겼습니다. 회의 뒤 확정이 출발점 안건(A,B)을 읽은 뒤 늦은 실시간 PUT 이 안건을 C 로 바꾸면, SUMMARY callback 이 agendaId=A 때문에 400 이 되고 분석 결과 전체가 버려집니다. ai 세션이 handoff 대기(45초)로는 줄어들 뿐 막히지 않는다고 코드로 확인했습니다.

사용자 결정으로 「회의 뒤 분석이 정본」(①)을 택했습니다. 분석 callback 이 직전 목록에 없는 agendaId 를 보내면 400 대신 새 안건으로 받습니다. 회의 중 PUT 은 그대로 400 입니다. 계약 모양은 바뀌지 않고 ai 쪽 변경도 없습니다.

PR: https://github.com/team-minswon/heymoa-server/pull/461 (13958664), 계약 미러 team-minswon/docs#219 병합.
```

### 댓글 64902ad8-1e5c-43c8-afa8-995a3f0ca372

```json
{
  "id": "64902ad8-1e5c-43c8-afa8-995a3f0ca372",
  "attachments": [],
  "createdAt": "2026-10-15T18:31:32.370Z",
  "updatedAt": "2026-10-15T18:31:32.282Z",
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
착수했습니다. 브랜치는 `feature/app-1116-ended-note-agenda-put`이고, 작은 변경이라 plan 없이 갑니다.

**설계와 달라진 것(③)**: 이슈는 「SUMMARY callback 전까지」라고만 적었습니다. 처음에는 안건별 origin(분석이 만든 안건)으로 판정하려 했습니다. 그런데 ai 안건 트랙 세션이 회의 뒤 확정이 0개로 끝나는 것도 정상 경로라고 짚어 주었습니다. 그 경우 흔적이 안 남아 늦게 온 실시간 PUT이 분석 결과를 덮습니다. 그래서 노트 단위 표지를 두었습니다.

- `notes.agenda_analysis_request_id`: 회의 뒤 분석이 안건을 쓸 때마다(0개 포함) 그 요청 id를 남깁니다
- PUT은 노트 행을 잠근 뒤 이 값이 있으면 409(`MEETING_ALREADY_ENDED`)이고, 없으면 끝난 노트여도 받습니다. 분석 callback도 같은 노트 잠금 아래에서 써서 둘이 순서대로 처리됩니다
- `asOfSequence ≤ 회의 끝`은 ai가 보장하므로(스냅숏이 경계를 넘는 batch를 거절합니다) server에서 검사하지 않습니다
- 배포 전에 분석이 이미 쓴 노트는 `note_agendas.source_request_id`로 채웁니다. 0개로 확정했던 옛 노트만 비어 있습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1116",
  "uuid": "ee3831fb-d194-457c-bb6a-6131dda8a088",
  "title": "끝난 노트의 회의 중 안건 쓰기 허용 — 회의 뒤 안건 callback 전까지 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1116/끝난-노트의-회의-중-안건-쓰기-허용-회의-뒤-안건-callback-전까지-server",
  "gitBranchName": "feature/app-1116-끝난-노트의-회의-중-안건-쓰기-허용-회의-뒤-안건",
  "createdAt": "2026-10-15T16:07:38.076Z",
  "updatedAt": "2026-10-16T06:16:07.189Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T04:35:57.758Z",
  "startedAt": "2026-10-15T18:31:31.262Z",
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
      "id": "365eeebe-af83-4e67-85f7-832bd05c2a45",
      "title": "[APP-1116] 끝난 노트의 회의 중 안건 쓰기 허용 — 회의 뒤 안건 callback 전까지",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/461"
    },
    {
      "id": "e591bd47-0187-4ba8-bc8e-e39d29a38357",
      "title": "[APP-1116] 끝난 노트의 회의 중 안건 PUT 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/219"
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
      "startedAt": "2026-10-15T16:07:38.076Z",
      "endedAt": "2026-10-15T18:31:31.275Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T18:31:31.275Z",
      "endedAt": "2026-10-16T04:35:57.791Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T04:35:57.791Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-48] 명제·관계 온톨로지와 AI workflow 품질 고도화",
  "projectId": "82c5c7f2-da8f-4fed-8660-47aa81ce4244",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-924",
        "title": "실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)"
      },
      {
        "id": "APP-1121",
        "title": "이어 쓰는 안건에 agendaId 와 ref 를 함께 실은 회의 뒤 분석 결과가 400 으로 거절됩니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

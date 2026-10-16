# APP-1062 — 에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1062/에이전트-일괄-쓰기-요청과-승인-재개-직후-정산이-운영에-warn을-남깁니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

운영(이미지 `9a90749a`)에서 2026-10-12에 아래 WARN이 나왔습니다. 턴 컨텍스트 설정과는 관계없습니다.

1. `HV000271: Using @Valid on a container (java.util.List) is deprecated … Affected element: items` — 에이전트 일괄 쓰기 요청을 처음 검증할 때 한 번 남습니다.
2. `승인 카드 등록 실패: chatId=…, turnId=…` — 사용자가 승인한 직후 ai가 첫 프레임을 쓰기 전에 워치독이 돌면 남습니다.

## 원인

1. <issue id="00f17f8e-db24-4975-93b8-1d7fa19e367a" href="https://linear.app/minswon/issue/APP-1049/인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev-병합">APP-1049</issue>의 일괄 쓰기 DTO 셋(`AgentCreateProjectTasksRequest`·`AgentPatchProjectTasksRequest`·`AgentPatchMeetingReviewItemsRequest`)이 `@field:Valid val items: List<Item>`으로 컨테이너에 `@Valid`를 답니다. 레포의 다른 DTO는 `List<@Valid T>`입니다. 지금은 검증이 돌지만 Hibernate Validator가 폐기 예정으로 경고합니다.
2. 승인 재개로 턴이 `IN_PROGRESS`로 돌아간 순간, 스트림 꼬리는 아직 옛 승인 카드입니다. 워치독의 `settlesFirst`가 이 턴을 "승인 대기로 굳힐 턴"으로 보고 정산을 시도하고, 같은 승인 ID가 이미 있어 등록이 0행이 되어 롤백합니다. 롤백이 의도한 안전장치라 사용자 영향은 없습니다(같은 턴이 4초 뒤 `COMPLETED`). 예상된 경합인데 WARN으로 남는 것이 문제입니다.

## 할 일

- [ ] 1: 세 DTO를 `List<@Valid Item>`으로 바꿉니다.
- [ ] 2: 승인 등록이 0행인 경우(이미 있는 승인 · 사라진 대화)는 예상된 건너뜀으로 INFO에 남기고, 정산 쪽의 중복 WARN을 없앱니다. 잘못된 카드 값은 지금처럼 WARN입니다.

## 범위 밖

* 할 일 일괄 수정 직후 개념 요약 접수 경합(`프로젝트 분석 접수 경합 재시도`·`40001`): 재시도와 재요청 예약이 마지막 판으로 수렴시키는 설계대로 동작했습니다. 고치지 않습니다.
* 개념 요약이 자주 `FAILED`로 끝나는 것: ai 쪽 확인이 필요합니다.
```

## 댓글 원문

### 댓글 845656f7-795c-4929-9f72-7421b5a592e9

```json
{
  "id": "845656f7-795c-4929-9f72-7421b5a592e9",
  "attachments": [],
  "createdAt": "2026-10-12T02:20:14.196Z",
  "updatedAt": "2026-10-12T02:20:14.167Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/450 (dev `9d081160`)

**된 것**
- 일괄 쓰기 DTO 셋의 `@Valid`를 타입 인자(`List<@Valid Item>`)로 옮겼습니다. 항목 안 값이 비면 400 + `items[0].task.content`가 나는 것을 DocsTest로 확인했습니다.
- 승인 등록 0행은 `ToolApprovals.register`가 INFO `승인 카드 등록 건너뜀: reason=not_inserted`로 남기고, 정산 쪽 WARN은 지웠습니다. 단위 시험으로 레벨과 문구를 확인했습니다.
- `spotlessCheck build --continue`: 실패는 APP-1056 3건뿐(core 727·api 410·realtime 418 통과). CI 통과, codex 리뷰 지적 없음.

**안 된 것**
- 운영 배포 전입니다. 다음 server 배포에 함께 나갑니다.
- 할 일 일괄 수정 직후 개념 요약 접수 경합은 설계대로 수렴해 그대로 뒀습니다.
- 개념 요약이 자주 `FAILED`로 끝나는 것(10/11~12 실패 3·성공 1)은 ai 쪽 확인이 필요합니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 34e4ac31-f91e-4a2f-a1bc-b64c227ac5f9

```json
{
  "id": "34e4ac31-f91e-4a2f-a1bc-b64c227ac5f9",
  "attachments": [],
  "createdAt": "2026-10-12T02:05:26.145Z",
  "updatedAt": "2026-10-12T02:05:26.118Z",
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
① 착수: 운영 로그 세 종류(`HV000271`, `승인 카드 등록 실패`, 요약 접수 경합)를 원인부터 따졌고, 코드로 고칠 것은 둘로 정했습니다. plan 없이 갑니다 — 파일 여섯 곳의 작은 수정입니다.

1. 일괄 쓰기 DTO 셋을 `List<@Valid Item>`으로 바꾸고, 항목 안 값이 비면 `items[0].task.content`로 400이 나는 시험을 더합니다.
2. 승인 등록 0행(이미 선 카드 · 사라진 대화)은 `ToolApprovals.register`가 INFO `승인 카드 등록 건너뜀: reason=not_inserted`로 남기고, 정산 쪽의 WARN을 지웁니다. 롤백 동작은 그대로입니다.

운영 빈도(10/1 이후): `승인 카드 등록 실패` 1건, `HV000271` 3건. 워치독 규칙(`settlesFirst`)은 APP-800에서 들어온 것이라 그대로 두고, 남는 경합은 로그 레벨로만 다룹니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1062",
  "uuid": "a5a7bf1e-aad0-4d98-93c0-3c78d8161f7a",
  "title": "에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1062/에이전트-일괄-쓰기-요청과-승인-재개-직후-정산이-운영에-warn을-남깁니다",
  "gitBranchName": "feature/app-1062-에이전트-일괄-쓰기-요청과-승인-재개-직후-정산이",
  "createdAt": "2026-10-12T02:03:24.603Z",
  "updatedAt": "2026-10-12T04:35:38.200Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T02:19:48.272Z",
  "startedAt": "2026-10-12T02:03:24.681Z",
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
      "id": "4d029672-6fa1-402a-9c2f-8068c825ffc7",
      "title": "[APP-1062] 에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/450"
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
      "startedAt": "2026-10-12T02:03:24.603Z",
      "endedAt": "2026-10-12T02:19:48.288Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T02:19:48.288Z",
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
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      },
      {
        "id": "APP-1059",
        "title": "승인 카드가 새로고침 뒤 사라지고 채팅·일괄 쓰기에서 WARN이 남 (server)"
      },
      {
        "id": "APP-1063",
        "title": "워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

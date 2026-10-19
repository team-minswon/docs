# APP-1030 — docs 계약 사본(web·WebSocket·설명 문서)이 서버 계약과 어긋나 있다

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1030/docs-계약-사본webwebsocket설명-문서이-서버-계약과-어긋나-있다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

2026-10-09 노트 목록 페이지네이션(<issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록이-페이지-없이-전건을-돌려주고-서버가-메모리에서-정렬해-노트가-쌓일수록-느려진다">APP-1019</issue>) 계약 미러를 하다가 docs `contracts/`·서버·web 사본을 대조해 보니 아래가 어긋나 있었습니다. 이 이슈의 미러 PR(<pull-request id="1aa36400-c3fa-4e20-a651-ab07178b9412" href="https://linear.app/minswon/review/app-1019-노트-목록-키셋-페이지네이션-계약-미러-71635870df7b">team-minswon/docs#199</pull-request>)은 노트 목록 두 경로만 갈아 끼웠고 아래는 건드리지 않았습니다.

* **web 사본에 없는 경로**: `/v1/notes/{noteId}/relations` 와 `NoteRelationsResponse` 가 docs·서버 생성물에는 있는데 web `openapi3.yml` 에 없습니다. docs README 는 PRO-48 미러를 「server 구현 전이라 넣지 않았다」고 적지만 서버에는 이미 있어 그 전제가 낡았습니다.
* **WebSocket 사본이 낡음**: 서버 루트 `asyncapi.yml`(원본)에 있는 노트 토픽 메시지 `MeetingAnalysisChanged`·`RelationChanged`와 payload 2개, `ReattachEvent.overlap` 필드가 docs `asyncapi-web-server.yml` 에 없습니다. `sendNoteTopicEvent` 와 `CaptureStateEvent`·`StopCommand` 의 설명문도 다릅니다.
* **설명 문서 오기**: docs `server-web.md` 102·133행이 `GET /v1/agent-chats/{chatId}/events` 라고 적는데 계약은 `/turns/{turnId}/events` 입니다. `server-ai.md` 134\~137행의 `classification-snapshot`·`classification-runs`·`context-candidate-operations` 는 docs yaml 에도 서버 생성물에도 없습니다(폐기됐는지 확인 필요).

## 참고 (어긋남 아님)

* docs `openapi3-server.yml` 에는 서버 dev 에 아직 없는 server↔ai 내부 경로 30개(`/internal/v1/...`, <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>)가 먼저 적혀 있고 README 도 「미배포」로 표시합니다. web 사본은 `/internal/**` 를 일부러 뺍니다. 둘 다 의도된 것이라 이 이슈 범위가 아닙니다.

## 하는 일 (초안)

* web `openapi3.yml` 을 docs 에서 다시 미러하고 `pnpm orval`(relations 훅·목 포함), 목 핸들러와 계약 시험을 맞춥니다.
* docs 의 WebSocket 노트 토픽·재부착 구간을 서버 `asyncapi.yml` 기준으로 고칩니다(채팅 SSE 구간은 docs 가 원본이라 건드리지 않음).
* 설명 문서 오기를 고칩니다.

## 완료 기준

* 서버 생성물 ↔ docs ↔ web 사본이 `/internal/**` 차이를 빼고 경로·스키마 단위로 같다(스크립트로 대조).
* docs WebSocket 전사·노트 토픽 구간이 서버 `asyncapi.yml` 과 같다.
```

### Linear 댓글 원문

#### 댓글 08759878-ef00-4149-800c-6cb65c5a7335

```json
{
  "id": "08759878-ef00-4149-800c-6cb65c5a7335",
  "attachments": [],
  "createdAt": "2026-10-09T07:49:25.911Z",
  "updatedAt": "2026-10-09T07:49:25.884Z",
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
PR: https://github.com/team-minswon/docs/pull/205 (병합), web `dev`·`main` 59c1184(로컬 squash)

**된 것**
- docs REST 사본은 서버 생성물과 `/internal/**` 차이만 남았습니다(이미 같아 바꾼 것 없음). docs WebSocket 합본은 서버 `asyncapi.yml` 기준으로 맞췄습니다(노트 토픽 `MeetingAnalysisChanged`·`RelationChanged`, `ReattachEvent.overlap`). 설명 문서 오기를 고쳤고, `classification-*` 등은 폐기가 아니라 이름이 바뀐 것이어서 표를 새 이름으로 고쳤습니다.
- web 사본을 다시 미러해 74경로로 맞췄고 목·시험을 갱신했습니다. tsc·vitest 2220 통과.

**안 된 것**
- `pnpm build`·e2e·asyncapi validate 는 돌리지 않았습니다. `server-ai.md` 경계 규칙 2 의 `rejectionReason` 서술은 이슈 범위 밖이라 두었습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 aeb7778d-76fc-4c9e-9920-6327f1c79897

```json
{
  "id": "aeb7778d-76fc-4c9e-9920-6327f1c79897",
  "attachments": [],
  "createdAt": "2026-10-09T07:34:43.441Z",
  "updatedAt": "2026-10-09T07:34:43.420Z",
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
착수합니다. server dev 917924e2e 의 `clean openapi3` 생성물을 기준으로 (1) docs REST 사본 대조, (2) WebSocket 합본의 서버 구간 정리, (3) 설명 문서 오기 정정, (4) web 사본 재미러 + orval + 목·시험 정비 순으로 갑니다. plan 문서는 따로 쓰지 않습니다(계약 사본 정리라 파일 간 순서 의존이 약합니다).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1030",
  "uuid": "bfe828a0-74f2-454d-b869-9ebfabffd7d7",
  "title": "docs 계약 사본(web·WebSocket·설명 문서)이 서버 계약과 어긋나 있다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1030/docs-계약-사본webwebsocket설명-문서이-서버-계약과-어긋나-있다",
  "gitBranchName": "feature/app-1030-docs-계약-사본webwebsocket설명-문서이-서버-계약과",
  "createdAt": "2026-10-09T04:35:30.078Z",
  "updatedAt": "2026-10-09T07:49:25.884Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T07:35:05.981Z",
  "startedAt": "2026-10-09T07:26:54.667Z",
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
    "heymoa-web"
  ],
  "attachments": [
    {
      "id": "02f2fbca-3149-40a8-9176-b4245e8913e4",
      "title": "[APP-1030] docs 계약 사본을 서버 계약에 다시 맞춥니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/205"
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
      "startedAt": "2026-10-09T04:35:30.078Z",
      "endedAt": "2026-10-09T07:26:54.756Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T07:26:54.756Z",
      "endedAt": "2026-10-09T07:35:06.005Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T07:35:06.005Z",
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
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      }
    ],
    "duplicateOf": null
  }
}
```

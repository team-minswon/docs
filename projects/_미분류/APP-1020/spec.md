# APP-1020 — 에이전트 채팅 목록이 최근 50개에서 잘려 이전 대화에 닿을 수 없다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1020/에이전트-채팅-목록이-최근-50개에서-잘려-이전-대화에-닿을-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="c91888f3-0ae3-41ed-94a0-20b835abe3a3" href="https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다">APP-1015</issue> 를 server·web 코드로 조사해 쪼갠 두 번째 일입니다(2026-10-09). 노트(<issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록이-페이지-없이-전건을-돌려주고-서버가-메모리에서-정렬해-노트가-쌓일수록-느려진다">APP-1019</issue>) 다음에 합니다.

## 현상

* `GET /v1/workspaces/{w}/agent-chats` 는 최근 50개(`GetAgentChatsService.MAX_CHATS`)로 고정이고 그 뒤 대화에 닿을 요청이 없습니다. 서비스 KDoc 에도 알고 미뤘다고 적혀 있습니다. 대화를 많이 하면 옛 대화는 사라진 것처럼 보입니다.
* web(`chat-list.tsx`, `use-chat-turn.ts`)은 `CHAT_LIST_POLL_MS` 로 이 목록을 폴링하고 최근순으로 묶어 전체를 그립니다.

## 방향 (<issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록이-페이지-없이-전건을-돌려주고-서버가-메모리에서-정렬해-노트가-쌓일수록-느려진다">APP-1019</issue> 와 같은 호환 규칙)

* 선택 파라미터 `limit`, 커서 `(updatedAt, id)` 내림차순(이미 그 정렬), 응답에 `hasMore`/`next…` 추가. 안 보내면 지금처럼 최근 50개.
* web 은 「이전 대화 더 보기」.

## 하지 않는 것

* 채팅 메시지 목록(`GET /v1/agent-chats/{c}/messages`): 응답의 `cursor` 는 페이지 커서가 아니라 진행 중인 턴의 SSE 재접속 지점이고, `activeTurn`·`lastTurn`·재구성 행이 한 스냅샷으로 묶여 있어 앞쪽을 자르면 불변식이 깨집니다. 별도로 설계합니다.

## 완료 기준

* 51번째 이후 대화를 더 보기로 열 수 있고, 기본 응답은 지금과 같다.
```

## 댓글 원문

### 댓글 972fc1f1-4dcf-4762-ac20-82a1bef9fd82

```json
{
  "id": "972fc1f1-4dcf-4762-ac20-82a1bef9fd82",
  "attachments": [],
  "createdAt": "2026-10-09T05:20:41.947Z",
  "updatedAt": "2026-10-09T05:20:41.907Z",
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
PR: team-minswon/heymoa-server#437 (병합, 운영 배포 2026-10-09 04:55Z) / docs 미러: team-minswon/docs#201 / web: dev `d261c24` (로컬 squash)

**된 것**
- `GET /v1/workspaces/{w}/agent-chats` 에 `limit`(1~100, 기본 50)과 커서 `afterUpdatedAt`·`afterChatId`, 응답 `hasMore`·`nextUpdatedAt`·`nextChatId` 를 더했습니다. 안 보내면 지금과 같은 최근 50개입니다.
- 운영에서 인자 없음(2건, `hasMore=false`), `limit=1`(1건, `hasMore=true`와 커서), `limit=0`(400)을 확인했습니다.
- web: 첫 쪽(50개)만 폴링하고 「이전 대화 더 보기」로 30개씩 이어 붙입니다. 목 서버에서 대화 58개로 50+8 이어 붙는 것을 캡처로 확인했고 전체 테스트가 통과했습니다.

**안 된 것**
- web `dev` 는 push 전입니다(화면 배포 전이라 운영 화면에서 버튼은 아직 안 보입니다).
- 대화 수천 개 규모의 응답 시간은 재지 않았습니다. 인덱스는 APP-1032 의 `V20261009_1355__paging_indexes.sql` 에서 키셋 축(`updated_at DESC, id DESC`)에 맞췄습니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 252e26d5-1f6d-4baa-a373-79e554ec04b0

```json
{
  "id": "252e26d5-1f6d-4baa-a373-79e554ec04b0",
  "attachments": [],
  "createdAt": "2026-10-09T04:38:22.262Z",
  "updatedAt": "2026-10-09T04:38:22.229Z",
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
착수합니다. 이슈를 코드와 대조했고(`GetAgentChatsService.MAX_CHATS=50`, `AgentChatQueryDaoImpl` 의 `updatedAt desc, id desc` 정렬) 현상 그대로입니다.

**순서**
1. server: `limit`(1~100, 안 보내면 지금처럼 50)과 커서 `(afterUpdatedAt, afterChatId)`, 응답에 `hasMore`·`nextUpdatedAt`·`nextChatId` 를 더합니다. APP-1019 와 같은 호환 규칙(응답 필드 추가만, 기존 호출은 그대로)이고 범위 밖 시각 400 도 같이 둡니다.
2. 계약 미러: `clean openapi3` → docs → web 사본 → `pnpm orval`.
3. web: 채팅 목록 끝에 「이전 대화 더 보기」. 폴링 목록과 낙관적 갱신이 한 모양을 전제하는지 먼저 확인하고 APP-1019 처럼 쪽 수를 키에 넣고 이어 붙인 한 응답을 돌려주는 방식을 우선 검토합니다.

plan 문서는 쓰지 않습니다(파일 수가 적고 APP-1019 의 판례가 그대로 적용됩니다).
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1020",
  "uuid": "5966ad30-0159-4874-8760-e51bc9f87fa5",
  "title": "에이전트 채팅 목록이 최근 50개에서 잘려 이전 대화에 닿을 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1020/에이전트-채팅-목록이-최근-50개에서-잘려-이전-대화에-닿을-수-없다",
  "gitBranchName": "feature/app-1020-에이전트-채팅-목록이-최근-50개에서-잘려-이전-대화에",
  "createdAt": "2026-10-09T02:03:44.012Z",
  "updatedAt": "2026-10-09T05:49:28.509Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T04:49:05.390Z",
  "startedAt": "2026-10-09T04:38:12.427Z",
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
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "50d168b9-aecf-4604-a877-851920213a6b",
      "title": "[APP-1020] 에이전트 채팅 목록에 키셋 페이지네이션을 더합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/437"
    },
    {
      "id": "c9f26b5e-c1ac-4a8b-948c-ab3e08160fad",
      "title": "[APP-1020] 에이전트 채팅 목록 키셋 페이지네이션 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/201"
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
      "startedAt": "2026-10-09T02:03:44.012Z",
      "endedAt": "2026-10-09T04:38:12.458Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T04:38:12.458Z",
      "endedAt": "2026-10-09T04:49:05.410Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T04:49:05.410Z",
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
        "id": "APP-1032",
        "title": "임시 참여자 목록에 페이지네이션이 없어 쌓일수록 응답이 커진다"
      },
      {
        "id": "APP-1019",
        "title": "노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다"
      },
      {
        "id": "APP-1015",
        "title": "목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다"
      }
    ],
    "duplicateOf": null
  }
}
```

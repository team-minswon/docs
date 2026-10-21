# APP-1058 — 채팅 승인 카드가 한 줄로 뭉개지고 인자 원문이 보임 (web)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1058/채팅-승인-카드가-한-줄로-뭉개지고-인자-원문이-보임-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 현상

* 승인 카드가 `summary`를 한 줄로 그려 내용이 뭉개집니다.
* 카드 아래에 모델 인자 원문(id·JSON)이 그대로 보입니다.

## 바꾸는 것

```mermaid
flowchart LR
    F["tool_approval_request"] -->|card 있음| V["카드: 제목 · 대상 · 라벨/값 · 전→후 · 본문 접기"]
    F -->|card 없음| S["summary 한 줄"]
```

1. `card`(ai <issue id="61d1e1c5-763c-4749-91d1-c7d87f8cee42" href="https://linear.app/minswon/issue/APP-1057/채팅-진행-문장이-이벤트로-가고-승인-카드에-수정-내용이-안-보임-ai">APP-1057</issue> 계약)를 하나의 카드 컴포넌트로 그립니다. heymoa·Linear·GitHub 모두 같은 모양이고, 대기·실행 중·완료·거절 상태를 표시합니다.
2. 인자 원문 표를 지웁니다.

시안: [https://claude.ai/artifact/PCbkjmP7Hf7iWAkEWtbH8k](<https://claude.ai/artifact/PCbkjmP7Hf7iWAkEWtbH8k>)

## 기준

* 모든 승인 카드에 수정 내용이 정돈돼 보이고, id·JSON이 보이지 않습니다.
````

### Linear 댓글 원문

#### 댓글 24aad479-c071-4580-9bdc-db58d696a256

```json
{
  "id": "24aad479-c071-4580-9bdc-db58d696a256",
  "attachments": [],
  "createdAt": "2026-10-12T04:25:38.866Z",
  "updatedAt": "2026-10-12T04:25:38.814Z",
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
머지: dev·main `3663ed6` (squash `5ec7926` + 수정 `3663ed6`, 같이 나간 APP-1066 `71d835c`)

**된 것**
- heymoa·Linear·GitHub·메일 쓰기 승인이 모두 한 카드 컴포넌트입니다. 제목·대상 줄·라벨/값·「전 → 후」·일괄 항목·명단 증감·접히는 본문·경고를 평문으로만 그리고, 도구 id·인자 표는 어떤 경우에도 안 보입니다.
- 결정 뒤 같은 자리 카드가 상태(실행 중·완료·거절됨·실패·무효·확인 필요)만 바꿉니다. 생각 과정의 「승인함」 줄과 쓰기 줄은 걷었습니다.
- 다시 들어와 승인해도 카드가 남습니다(codex 5회차 P2 → `3663ed6`).
- card·summary 가 둘 다 없으면 승인을 막고 거절만 남깁니다.
- 히스토리 `toolEvent.card`·재진입 `pendingApproval.card` 를 읽습니다. server #452 가 나가면 새로고침 뒤에도 같은 카드가 섭니다.
- 검증: 공용 예시 23종 렌더 시험, vitest 2280 · typecheck · lint · build · e2e 94 전부 통과, codex 리뷰 P1·P2 없음까지 7회차.

**안 된 것**
- 승인과 도구 결과의 짝은 `toolCallId` 가 아니라 「승인 뒤 첫 결과」 규칙 그대로입니다(범위에서 뺌).
- server `openapi3-server.yml` 의 `card.items[].fields[]` 스키마 빈틈은 server 쪽에 인계됐습니다. docs 에 들어오면 web 미러만 다시 맞춥니다(동작 변화 없음).
- 답이 끝나면 승인 전 본문이 카드 아래로 내려가는 것은 고치지 않기로 했습니다(APP-1065 닫음).

**설계와 달라진 것**
- 프로필 배지는 범위에서 뺐습니다.
- 202 응답이 오면 버튼을 지우고 같은 자리 카드를 「실행 중」으로 세웁니다(예전: 재개 스트림의 첫 프레임까지 버튼 잠금). 사용자 확인을 받았습니다.
```

#### 댓글 c749259c-835d-4be6-b62a-922d2ab3f594

```json
{
  "id": "c749259c-835d-4be6-b62a-922d2ab3f594",
  "attachments": [],
  "createdAt": "2026-10-12T03:12:50.411Z",
  "updatedAt": "2026-10-12T03:12:50.386Z",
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
codex 리뷰 2회차 결과입니다. 1회차의 「계약 사본에 card 없음」 P1은 docs 41abac0 미러로 풀렸고, P2 셋이 나왔습니다.

1. **[P2][blast] 계약의 `card.items[].fields[]` 가 `type: object` 뿐** — 필드 이름·값이 없는 객체도 통과하고 web 파서가 그 줄을 버려, 일괄 항목의 변경을 못 본 채 승인할 수 있습니다. 미러는 손으로 고치지 않으므로 docs 원본을 바깥 `fields[]` 와 같은 스키마로 고쳐 달라고 ai(APP-1057)에 요청했습니다. 반영되면 다시 미러합니다.
2. **[P2][local] 펼친 일괄 항목을 다시 접을 수 없음** — 펼친 뒤에도 「접기」가 남게 고쳤습니다(d27c1fe).
3. **[P2][local] 대상 줄이 잘림** — 대상은 승인 근거라 자르지 않고 줄바꿈합니다(d27c1fe).

이번 미러로 히스토리 `toolEvent.card`·재진입 `pendingApproval.card` 도 읽게 됐습니다. 새로고침 뒤에도 같은 카드가 섭니다(646d12d).
```

#### 댓글 b508709b-5824-452d-b97c-63689efea30f

```json
{
  "id": "b508709b-5824-452d-b97c-63689efea30f",
  "attachments": [],
  "createdAt": "2026-10-12T02:52:12.685Z",
  "updatedAt": "2026-10-12T02:52:12.657Z",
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
codex 리뷰 1회차 결과입니다. P1 두 건이 나왔습니다.

1. **[P1][blast] 계약 사본에 `card`가 없음** — 이 레포의 `asyncapi.yml`(docs 미러)에 아직 `tool_approval_request.card`가 없고, 목만 `card`를 보냅니다. 코드를 고칠 일이 아니라 ai가 docs에 계약을 올린 뒤 `asyncapi.yml`을 다시 미러해 맞춥니다. **머지는 이 미러와 공용 예시(approval-cards.json) 렌더 시험 뒤로 미룹니다.**
2. **[P1][local] `card`·`summary`가 둘 다 없으면 무엇인지 모른 채 승인할 수 있음** — 사용자 결정으로, 이때는 승인 버튼을 막고 「무엇을 하는지 알 수 없어 승인할 수 없습니다. 거절해 주세요.」를 보입니다. 도구 id로 대신 채우지 않습니다. 반영했습니다.

2회차는 계약 미러 뒤에 돌립니다.
```

#### 댓글 e92ed573-7d51-4e6d-aa92-4c73ddb74131

```json
{
  "id": "e92ed573-7d51-4e6d-aa92-4c73ddb74131",
  "attachments": [],
  "createdAt": "2026-10-12T02:15:11.231Z",
  "updatedAt": "2026-10-12T02:15:21.074Z",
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

````markdown
설계와 다르게 간 것을 남깁니다.

- **범위를 줄였습니다(사용자·ai 합의).** 프로필 배지(`message_start.profile`)와 `toolCallId` 짝짓기는 이번에 빠집니다. server도 함께 뺍니다. 히스토리는 지금처럼 「APPROVED 다음 첫 결과 행」으로 짝을 짓습니다.
- **결정 뒤 카드는 한 줄로 접지 않습니다.** 시안 v3대로 실행 중·완료는 내용을 그대로 두고 배지·테두리만 바꿉니다. 거절·실패·무효·확인 필요는 내용을 걷고 사유 한 줄만 남깁니다.
- **계약이 늘었습니다.** `card.items[]`(일괄 쓰기)와 field의 `added`·`removed`·`kept`(명단 바꾸기)를 그립니다. ai가 docs 계약에 넣습니다.
- **생각 과정에서 쓰기 줄이 빠집니다.** 결정된 승인은 묶음을 끊고 제자리에 카드로 섭니다. 그 쓰기 도구의 줄은 카드 상태가 대신 말합니다.
- 히스토리에는 아직 `card`가 없어, 새로고침 뒤 제목은 짝인 결과 행의 요약(예 「APP-12 생성됨」)으로 섭니다. server가 히스토리에 card를 실으면 `openapi3.yml`을 다시 미러하고 히스토리 행에서 card를 읽는 한 군데(`toStepBlock`)를 web에서 고쳐야 합니다.

```mermaid
flowchart LR
  R["tool_approval_request.card"] --> P["대기 카드 (승인·거절)"]
  P -->|202| D["결정 기록 · 대기 걷음"]
  D --> C["같은 자리 카드: 실행 중 → 완료 / 실패 / 확인 필요"]
  P -->|거절| X["거절됨 · 실행하지 않았습니다"]
```
````

#### 댓글 d7cf0775-6a09-4452-8d8d-46fd7c5d5883

```json
{
  "id": "d7cf0775-6a09-4452-8d8d-46fd7c5d5883",
  "attachments": [],
  "createdAt": "2026-10-12T02:01:32.812Z",
  "updatedAt": "2026-10-12T02:01:32.778Z",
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
착수합니다. 브랜치 `feature/app-1058-approval-card`.

순서는 이렇게 갑니다.
1. 실시간 `tool_approval_request.card`를 파싱해(zod) 카드 컴포넌트 하나로 그립니다. 시안 v3의 모양 8종(만들기·일괄·바꾸기·일괄 바꾸기·명단·화자·지우기·보내기)과 상태 7종을 다룹니다.
2. `ApprovalArgs`를 지우고 생각 과정의 「승인함 · …」 줄을 걷습니다.
3. `message_start.profile` 배지를 답 위에 붙입니다.
4. 히스토리의 card·`toolCallId` 짝짓기는 docs 계약이 main에 반영된 뒤 `openapi3.yml`을 다시 미러해 붙입니다.

시안: https://claude.ai/artifact/PCbkjmP7Hf7iWAkEWtbH8k (v3에서 23개 도구 전부와 상태 전부)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1058",
  "uuid": "f2833447-14f1-400f-bf2e-a063f8c047a3",
  "title": "채팅 승인 카드가 한 줄로 뭉개지고 인자 원문이 보임 (web)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1058/채팅-승인-카드가-한-줄로-뭉개지고-인자-원문이-보임-web",
  "gitBranchName": "feature/app-1058-채팅-승인-카드가-한-줄로-뭉개지고-인자-원문이-보임",
  "createdAt": "2026-10-12T01:43:12.535Z",
  "updatedAt": "2026-10-12T04:25:34.804Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:25:34.790Z",
  "startedAt": "2026-10-12T01:43:12.605Z",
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
      "startedAt": "2026-10-12T01:43:12.535Z",
      "endedAt": "2026-10-12T04:25:34.800Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:25:34.800Z",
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
        "id": "APP-1057",
        "title": "채팅 진행 문장이 이벤트로 가고 승인 카드에 수정 내용이 안 보임 (ai)"
      },
      {
        "id": "APP-1059",
        "title": "승인 카드가 새로고침 뒤 사라지고 채팅·일괄 쓰기에서 WARN이 남 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

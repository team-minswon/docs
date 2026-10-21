# APP-1057 — 채팅 진행 문장이 이벤트로 가고 승인 카드에 수정 내용이 안 보임 (ai)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1057/채팅-진행-문장이-이벤트로-가고-승인-카드에-수정-내용이-안-보임-ai)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 현상

* 쓰기·탐색 agent의 진행 문장이 답 본문이 아니라 생각 과정 이벤트로 갑니다.
* 승인 카드가 여러 줄 평문(`summary`)이라 무엇이 어떻게 바뀌는지 읽기 어렵고, 단계 줄에는 id와 건수가 보입니다.

## 바꾸는 것

```mermaid
flowchart LR
    N["진행 문장"] --> T["본문 token"]
    S["도구 호출"] --> P["생각 과정: 「할 일 찾기 · 멘토링」"]
    W["쓰기 승인"] --> C["card: 제목 · 대상 · 전→후"]
```

1. 모든 진행 문장(하위 agent 포함)을 본문 `token`으로 보냅니다.
2. 승인이 필요한 모든 도구(heymoa·Linear·GitHub)가 `card`를 보냅니다. `summary`는 한 줄 대체로 남깁니다.
3. 단계 줄에서 id와 건수를 뺍니다.

## 계약 (docs)

`tool_approval_request.card` 선택 필드: `{ title, target?, warning?, fields[{ label, value? | before?, after? | added?, removed?, kept? }], items?[{ title, target?, fields }], body?{ label, text } }`. 값은 모두 이름이고 id는 없습니다.

## 기준

* 생각 과정에는 도구 줄만 있고, id·건수가 없습니다.
* 모든 쓰기 승인 카드에 수정 내용이 「전 → 후」로 보입니다.
````

### Linear 댓글 원문

#### 댓글 d633ef34-3a89-48e5-a38d-13150ff63450

```json
{
  "id": "d633ef34-3a89-48e5-a38d-13150ff63450",
  "attachments": [],
  "createdAt": "2026-10-12T04:11:09.182Z",
  "updatedAt": "2026-10-12T04:11:09.085Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/265 · docs #207·#208

**된 것**
- 운영 배포: dev 2dd70ff5 (deploy run 38201912777)
- 하위 agent 를 포함한 진행 문장이 본문 token 으로 흐르고, 생각 과정에는 도구 줄만 남습니다(id·건수 없음)
- 승인이 필요한 모든 도구(heymoa·Linear·GitHub)가 계약의 card 를 보냅니다. summary 는 card 에서 파생한 한 줄입니다. 사람이 본 카드의 지문을 실행 직전에 다시 견줍니다
- 계약: docs main d8b971a·9d969c9, 공통 예시 approval-cards.json 으로 ai 생성·server 파싱·web 렌더를 맞췄습니다
- 검증: pytest 4695, pair 79/79(server #452 이미지)

**안 된 것**
- 새로고침 뒤 card 재생은 server APP-1059(#452) 배포 뒤에 붙습니다(heymoa-88 진행 중)
- web APP-1058 배포는 web 세션이 진행 중

**설계와 달라진 것**
- profile 표시·대상 기억·회의 제목 검색·자기소개는 범위에서 뺐습니다
```

#### 댓글 46d51fff-2b0f-4952-bde5-98782c75c236

```json
{
  "id": "46d51fff-2b0f-4952-bde5-98782c75c236",
  "attachments": [],
  "createdAt": "2026-10-12T02:02:23.163Z",
  "updatedAt": "2026-10-12T02:02:23.133Z",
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
범위 확정(사용자): 이번에는 세 가지만 합니다. ① 진행 문장을 이벤트가 아니라 본문 `token`으로 ② 수정은 `card`로(전→후, `items`, `added`/`removed`/`kept`, Linear·GitHub 포함) ③ 단계 줄에서 id·건수 제거. `message_start.profile`, 방금 만든 대상 기억, 회의 제목 검색, 자기소개는 이번 범위에서 뺍니다.
```

#### 댓글 44cdfbc2-e47f-4dee-bc34-70035150b074

```json
{
  "id": "44cdfbc2-e47f-4dee-bc34-70035150b074",
  "attachments": [],
  "createdAt": "2026-10-12T01:45:46.107Z",
  "updatedAt": "2026-10-12T01:45:46.085Z",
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
방향 정정(사용자): 카드는 마크다운이 아니라 구조로 보냅니다. `tool_approval_request` 에 선택 필드 `card{title, warning?, fields[{label, value?|before?/after?}], body?{label,text}}`, `summary` 는 한 줄 평문 대체. 턴마다 `message_start.profile`(활성 프로필 표시 이름)도 싣습니다. server 저장·재생은 별도 이슈.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1057",
  "uuid": "61d1e1c5-763c-4749-91d1-c7d87f8cee42",
  "title": "채팅 진행 문장이 이벤트로 가고 승인 카드에 수정 내용이 안 보임 (ai)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1057/채팅-진행-문장이-이벤트로-가고-승인-카드에-수정-내용이-안-보임-ai",
  "gitBranchName": "feature/app-1057-채팅-진행-문장이-이벤트로-가고-승인-카드에-수정",
  "createdAt": "2026-10-12T01:43:11.278Z",
  "updatedAt": "2026-10-12T04:11:09.085Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T03:03:44.965Z",
  "startedAt": "2026-10-12T01:43:11.355Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "1dd8a228-4d10-4054-b9ee-e3de43430e01",
      "title": "[APP-1057] 채팅 진행 문장 본문 스트림과 구조화된 승인 카드",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/265"
    },
    {
      "id": "c0f9f7c3-f9fa-4fba-bb6e-440e277f855c",
      "title": "[APP-1057] 승인 카드 항목 줄도 바깥 줄과 같은 스키마로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/208"
    },
    {
      "id": "86033b77-1725-40f6-88a6-a192c23bd607",
      "title": "[APP-1057] 승인 카드 구조 계약",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/207"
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
      "startedAt": "2026-10-12T01:43:11.278Z",
      "endedAt": "2026-10-12T03:03:44.984Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T03:03:44.984Z",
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
        "id": "APP-1058",
        "title": "채팅 승인 카드가 한 줄로 뭉개지고 인자 원문이 보임 (web)"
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

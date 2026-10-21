# APP-1059 — 승인 카드가 새로고침 뒤 사라지고 채팅·일괄 쓰기에서 WARN이 남 (server)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1059/승인-카드가-새로고침-뒤-사라지고-채팅일괄-쓰기에서-warn이-남-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 현상

* ai가 보내는 승인 `card`를 저장하지 않아, 새로고침하면 카드가 `summary` 한 줄로 돌아갑니다.
* 승인 직후 워치독이 재개된 턴을 옛 카드로 다시 정산하려다 「승인 카드 등록 실패」 WARN이 남습니다(운영 10/12 10:00, `FailStaleAgentChatTurnsService.kt:122`).
* 할 일 일괄 수정이 건마다 개념 요약 요청을 내서 직렬화 충돌·락 경합 WARN이 쏟아지고, 요약이 두 번 생성됩니다(운영 10/12 10:34). `@Valid` on List 경고(HV000271)도 함께 납니다.

## 바꾸는 것

```mermaid
flowchart LR
    A["승인 card"] --> D["승인 행에 저장 → 히스토리로 반환"]
    WD["워치독"] -->|이미 등록된 카드| X["조용히 넘어감"]
    B["일괄 수정"] --> O["개념 요약 요청 한 번"]
```

1. 승인 `card`를 저장하고 히스토리로 돌려줍니다(대기·결정 모두, 마이그레이션 1개).
2. 이미 등록된 승인 카드가 꼬리면 워치독이 정산하지 않습니다.
3. 일괄 쓰기는 개념 요약 요청을 한 번만 냅니다. `@Valid`는 타입 인자로 옮깁니다.

## 기준

* 새로고침 뒤에도 카드가 그대로 보입니다.
* 위 WARN들이 더 나오지 않습니다.
````

### Linear 댓글 원문

#### 댓글 c4e69730-c0ed-45ca-aaa9-339b061b4ab4

```json
{
  "id": "c4e69730-c0ed-45ca-aaa9-339b061b4ab4",
  "attachments": [],
  "createdAt": "2026-10-12T04:35:38.063Z",
  "updatedAt": "2026-10-12T04:35:38.003Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/452 (dev `08b97e1a`, squash) · 운영 배포 `heymoa-server:99` (run 38203824050, 2026-10-12 13:34 KST)

**된 것**
- 승인 `card`를 저장해 대기(`pendingApproval.card`)·결정(`toolEvent.card`) 모두 히스토리로 돌려줍니다. 마이그레이션 `V20261012_1048`(nullable jsonb 두 열).
- ai 승인 카드 예시 23개가 정산 파서를 그대로 통과하는 시험.
- 계약: server `08b97e1a`의 `clean openapi3` 결과가 docs `main` 미러(`41abac0`)와 같습니다(경로 121·스키마 156, 차이 0). web 사본의 `AgentChatMessagesResponse`와 `approval-cards.example.json`(23개)도 같습니다. web APP-1058은 main `3663ed6`.
- codex 리뷰: P1(계약 미러 누락) 한 건은 docs가 이미 반영돼 있어 오탐으로 처리했고 PR에 기록했습니다.
- 운영: 새 태스크 2개 정상 기동(13:29·13:30 KST), 배포 뒤 ERROR·WARN 0건.

**안 된 것**
- 운영에서 "승인 → 새로고침 → 같은 카드가 결정 상태로 돌아옴" 실사용 확인은 아직입니다. web-13 세션에 요청했습니다.
- 마이그레이션 적용 줄은 운영 로그에 Flyway 상세가 남지 않아 직접 보지 못했습니다. 앱이 정상 기동했으므로 적용 실패는 없습니다.
- 개념 요약 2초 디바운스는 APP-925(#453)가 dev 병합에서 요약 계기째 지웠습니다(heymoa-server-db 세션).

**설계와 달라진 것**
- 워치독 경합·HV000271은 APP-1062·1063을 따르도록 겹치는 코드를 뺐습니다.
```

#### 댓글 e33fb454-85f3-4217-92b7-9ec22ea27302

```json
{
  "id": "e33fb454-85f3-4217-92b7-9ec22ea27302",
  "attachments": [],
  "createdAt": "2026-10-12T02:02:24.651Z",
  "updatedAt": "2026-10-12T02:02:24.634Z",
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
범위 확정(사용자): ① 승인 `card` 저장·반환(대기·결정 모두) ② 워치독 「승인 카드 등록 실패」 경합 수정 ③ 새 필드에도 정산 파서가 깨지지 않음을 시험으로 확인. `profile` 저장과 `toolCallId` 연결은 이번 범위에서 뺍니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1059",
  "uuid": "465d8e82-78b8-47a4-a0fe-b6aa14ea59a7",
  "title": "승인 카드가 새로고침 뒤 사라지고 채팅·일괄 쓰기에서 WARN이 남 (server)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1059/승인-카드가-새로고침-뒤-사라지고-채팅일괄-쓰기에서-warn이-남-server",
  "gitBranchName": "feature/app-1059-승인-카드가-새로고침-뒤-사라지고-채팅일괄-쓰기에서",
  "createdAt": "2026-10-12T01:45:44.996Z",
  "updatedAt": "2026-10-12T04:35:38.003Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:21:35.146Z",
  "startedAt": "2026-10-12T01:45:45.108Z",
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
      "id": "8c73e103-928f-4954-8c22-eee3a747d7ce",
      "title": "[APP-1059] 승인 카드가 새로고침 뒤 사라지고 일괄 수정에서 요약 경합 WARN이 남는 문제",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/452"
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
      "startedAt": "2026-10-12T01:45:44.996Z",
      "endedAt": "2026-10-12T04:21:35.166Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:21:35.166Z",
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
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      },
      {
        "id": "APP-1057",
        "title": "채팅 진행 문장이 이벤트로 가고 승인 카드에 수정 내용이 안 보임 (ai)"
      },
      {
        "id": "APP-1058",
        "title": "채팅 승인 카드가 한 줄로 뭉개지고 인자 원문이 보임 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

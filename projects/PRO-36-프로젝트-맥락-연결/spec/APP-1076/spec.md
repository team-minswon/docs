# APP-1076 — 그래프 보기 위쪽 문단이 회의 한 문장이 아니라 옛 요약 문단을 보입니다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1076/그래프-보기-위쪽-문단이-회의-한-문장이-아니라-옛-요약-문단을-보입니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="9b4289b1-051d-43be-8b73-c3cc21391df3" href="https://linear.app/minswon/issue/APP-1073/회의-뒤-요약-회의-한-문장-주제-한-줄-요약-설명결론남은-일-회의에서-이어짐-연결">APP-1073</issue> 뒤 요약 보기는 맨 위에 회의 한 문장(`headline`)을 보이는데, 같은 화면의 그래프 보기는 위쪽 문단에 옛 `lead` 문단을 그대로 보입니다(`components/notes/review/review-board.tsx` 그래프 분기). 요약/그래프를 오가면 회의를 말하는 첫 문장이 달라집니다.

## 하는 것

* 「headline 이 있으면 그것, 없으면 lead 문단」 규칙을 한 곳(`lib/notes/review/summary.ts`)에 두고 요약 보기 · 요약 복사 · 그래프 보기가 모두 그것을 씁니다
* 그래프 보기 문단에 대한 테스트

## 완료 기준

* 목 환경 멘토링 노트에서 요약 보기와 그래프 보기의 첫 문장이 같습니다
* 게이트 5종 통과
```

## 댓글 원문

### 댓글 e75329f4-90dd-4268-a5aa-f6733061bdfb

```json
{
  "id": "e75329f4-90dd-4268-a5aa-f6733061bdfb",
  "attachments": [],
  "createdAt": "2026-10-12T07:43:39.356Z",
  "updatedAt": "2026-10-12T07:43:39.335Z",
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
머지: c8f9515 (dev)

**된 것**
- 「회의 한 문장 → 없으면 옛 lead 문단」 규칙을 `overviewText` 하나로 모아 요약 보기 · 요약 복사 · 그래프 보기가 함께 씁니다. 그래프 보기 위쪽 문단도 회의 한 문장입니다.
- 검증: 그래프로 바꿔도 같은 문장인지 보는 테스트를 더했고, vitest · lint · typecheck · build · e2e 94 통과, codex 통과(첫 시도는 모델 용량 오류로 중단돼 다시 받음).

**안 된 것**
- 없습니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 5f26a87a-943d-40d5-a9eb-e04c1f900c1a

```json
{
  "id": "5f26a87a-943d-40d5-a9eb-e04c1f900c1a",
  "attachments": [],
  "createdAt": "2026-10-12T07:27:48.100Z",
  "updatedAt": "2026-10-12T07:27:48.072Z",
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
착수합니다. dev d7b8b08에서 `.worktrees/app-1076`을 땁니다.
1. `summary.ts`에 첫 문장 규칙(headline → lead) 하나를 둡니다
2. 요약 보기 · 요약 복사 · 그래프 보기를 그 규칙으로 바꿉니다
3. 그래프 보기 테스트를 더하고 게이트 5종 → codex → 머지
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1076",
  "uuid": "b2a31059-3494-4b5c-9d25-13c2837f3613",
  "title": "그래프 보기 위쪽 문단이 회의 한 문장이 아니라 옛 요약 문단을 보입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1076/그래프-보기-위쪽-문단이-회의-한-문장이-아니라-옛-요약-문단을-보입니다",
  "gitBranchName": "feature/app-1076-그래프-보기-위쪽-문단이-회의-한-문장이-아니라-옛",
  "createdAt": "2026-10-12T07:27:41.065Z",
  "updatedAt": "2026-10-12T07:43:40.543Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T07:43:40.511Z",
  "startedAt": "2026-10-12T07:27:41.160Z",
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
    "Bug"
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
      "startedAt": "2026-10-12T07:27:41.065Z",
      "endedAt": "2026-10-12T07:43:40.538Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T07:43:40.538Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "parentId": "APP-926",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1073",
        "title": "회의 뒤 요약 — 회의 한 문장 · 주제 한 줄 요약 · 설명/결론/남은 일 · 「〈회의〉에서 이어짐」 연결"
      }
    ],
    "duplicateOf": null
  }
}
```

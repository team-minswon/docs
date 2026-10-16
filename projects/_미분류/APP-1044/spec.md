# APP-1044 — 에이전트 채팅의 생각 과정 줄들이 줄바꿈 없이 한 문장으로 붙어 보인다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1044/에이전트-채팅의-생각-과정-줄들이-줄바꿈-없이-한-문장으로-붙어-보인다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

생각 과정에서 「찾은 내용을 정리하고 있어요」 다음 줄이 줄바꿈 없이 이어져 「…정리하고 있어요MCP는 …」처럼 한 문장으로 붙어 보인다.

## 원인

ai `stream/events.py`가 진행 줄·계획 문장·할 일 줄을 각각 `ThinkingDelta`로 내는데 끝에 개행이 없고, `turn_run_service._joined`(코얼레싱)와 web `appendRun`/`groupSteps`가 문자열을 그대로 잇는다. 한 줄이 끝났다는 표지가 없다. (<issue id="22ee000d-d7e4-43b5-b12a-c48efe62c5f7" href="https://linear.app/minswon/issue/APP-1013/에이전트-채팅의-생각-과정이-단계마다-한-줄씩-길게-쌓이고-라벨이-두-번-찍힙니다">APP-1013</issue> 이후 회귀가 아니라 줄 경계 표지가 원래 없음)

## 방향

ai에서 줄 단위 `ThinkingDelta`를 개행으로 끝낸다. web은 `currentStep`이 이미 개행으로 문장을 나눈다.
```

## 댓글 원문

### 댓글 8f3a2677-be2e-4deb-9272-b31e4f293ef6

```json
{
  "id": "8f3a2677-be2e-4deb-9272-b31e4f293ef6",
  "attachments": [],
  "createdAt": "2026-10-09T07:34:27.180Z",
  "updatedAt": "2026-10-09T07:34:27.164Z",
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
배포 확인(ai 5e77ed79 배포 성공, 배포 시험 중 ERROR·WARN 0건). 생각 과정 줄이 화면에서 줄별로 나뉘는지는 사람이 채팅 화면에서 한 번 더 봐야 합니다(자동 시험은 개행 포함 여부만 단언).
```

### 댓글 9644ac0e-4395-4467-a695-a45c5982aea9

```json
{
  "id": "9644ac0e-4395-4467-a695-a45c5982aea9",
  "attachments": [],
  "createdAt": "2026-10-09T07:02:24.648Z",
  "updatedAt": "2026-10-09T07:02:24.491Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/259 (병합)

**된 것**
- 생각 과정 `ThinkingDelta` 줄마다 개행을 붙여, 이어 붙어도 경계가 남습니다. ai 단위 테스트 3836 통과.

**안 된 것**
- ai 배포는 아직 하지 않았습니다. 배포 뒤 채팅의 생각 과정 줄이 나뉘어 보이는지 확인이 필요합니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1044",
  "uuid": "37dc0f70-1337-4e5e-b774-44241d1fdd1f",
  "title": "에이전트 채팅의 생각 과정 줄들이 줄바꿈 없이 한 문장으로 붙어 보인다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1044/에이전트-채팅의-생각-과정-줄들이-줄바꿈-없이-한-문장으로-붙어-보인다",
  "gitBranchName": "feature/app-1044-에이전트-채팅의-생각-과정-줄들이-줄바꿈-없이-한",
  "createdAt": "2026-10-09T06:20:16.037Z",
  "updatedAt": "2026-10-09T07:34:27.164Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T07:02:12.814Z",
  "startedAt": "2026-10-09T06:20:16.119Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "99887d2f-43c9-4d5d-8394-5a692a47d07f",
      "title": "[APP-1044] 생각 과정 줄을 개행으로 끝내 이어 붙어도 경계가 남게 한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/259"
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
      "startedAt": "2026-10-09T06:20:16.037Z",
      "endedAt": "2026-10-09T07:02:12.832Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T07:02:12.832Z",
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
        "id": "APP-1013",
        "title": "에이전트 채팅의 생각 과정이 단계마다 한 줄씩 길게 쌓이고 라벨이 두 번 찍힙니다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1447 — 「내 에이전트」 생각 과정을 답 받는 동안 최근 줄만 펴 두고, 끝나면 「N초 동안 생각」으로 접는다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1447/내-에이전트-생각-과정을-답-받는-동안-최근-줄만-펴-두고-끝나면-n초-동안-생각으로-접는다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 무엇을 바꾸나 (사용자 확정 C안)

* **답 받는 동안**: 머리줄 「생각 중 · N초」 아래에 진행 단계(진행 문장·도구 줄)를 펼친 채 두되 높이를 묶어 최근 3\~4줄만 보인다. 넘치면 위 줄이 마스크로 흐려지며 사라지고, 새 줄은 아래에서 위로 밀려 올라온다(position 레이아웃 애니메이션 180ms). prefers-reduced-motion이면 애니메이션 없이 바뀐다. 기존 「지금 하는 일 한 줄」은 이 영역으로 대체하고, 「응답이 늦어지고 있어요」는 꼬리 마지막 줄로 유지한다.
* **답이 끝나면**: 「N초 동안 생각 · 회의록 N건」 한 줄로 부드럽게 접힌다. 누르면 전체 단계가 시간순으로 선다.
* **「생각 과정 · 회의록 N건」 원인**: 히스토리는 첫 단계 행부터 마지막 단계 행까지의 시각으로 쟀다. 단계 행이 하나이거나 같은 초에 쓰이면 0초가 되어 시간이 빠지고 「생각 과정」이 떴다. 라이브(질문을 보낸 시각부터 첫 본문까지)보다 짧게 재기도 했다. 이제 바로 앞 USER 행 시각부터 마지막 단계 행까지 재고, 시간을 모르면 「생각 · 회의록 N건」으로 표시한다.

## 완료 조건

* 진행 중 줄 상한·넘침 마스크·접힘·reduced-motion·히스토리 문구 테스트
* lint·typecheck·test:run·build 통과, MSW 스트림 e2e(agent-panel 「생각」) 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1447",
  "uuid": "302cdf69-d700-4750-a166-ea11ca35046b",
  "title": "「내 에이전트」 생각 과정을 답 받는 동안 최근 줄만 펴 두고, 끝나면 「N초 동안 생각」으로 접는다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1447/내-에이전트-생각-과정을-답-받는-동안-최근-줄만-펴-두고-끝나면-n초-동안-생각으로-접는다",
  "gitBranchName": "feature/app-1447-「내-에이전트」-생각-과정을-답-받는",
  "createdAt": "2026-10-24T17:22:29.595Z",
  "updatedAt": "2026-10-24T18:27:13.952Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:14.578Z",
  "startedAt": null,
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-24T17:22:29.595Z",
      "endedAt": "2026-10-24T17:32:14.612Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:14.612Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1452",
        "title": "답 받는 동안 생각 과정 꼬리를 위로 스크롤할 수 없음"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1447",
  "uuid": "302cdf69-d700-4750-a166-ea11ca35046b",
  "title": "「내 에이전트」 생각 과정을 답 받는 동안 최근 줄만 펴 두고, 끝나면 「N초 동안 생각」으로 접는다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:22:29.595Z",
  "updatedAt": "2026-10-24T18:27:13.952Z",
  "url": "https://linear.app/minswon/issue/APP-1447/내-에이전트-생각-과정을-답-받는-동안-최근-줄만-펴-두고-끝나면-n초-동안-생각으로-접는다"
}
```

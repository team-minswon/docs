# APP-1090 — 노트 검토 그래프가 본문 칸(680px)에 갇혀 작게 보인다 — 그래프만 넓게 펼친다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1090/노트-검토-그래프가-본문-칸680px에-갇혀-작게-보인다-그래프만-넓게-펼친다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

노트 검토 화면의 주제 그래프가 글 폭(680px) 칸 안에 그려집니다. 판의 높이가 폭의 62%라 점들이 작아져서 읽기 어렵습니다. 점들은 높이에 맞춰 배치되므로 칸 폭이 넓어져야 같이 커집니다.

## 할 일

* 그래프(범례 포함)와 자리표시 skeleton만 본문 칸 밖으로 넓힙니다. 쓸 수 있는 폭의 90%, 최대 1100px. 칸보다 좁아지는 좁은 화면·옆 패널에서는 지금 폭 그대로입니다
* 가로 비율(840:520)은 그대로 둡니다

## 안 하는 것

* 같은 화면의 다른 요소(개요 문장·선택한 항목 카드·섹션) 폭은 바꾸지 않습니다
```

## 댓글 원문

### 댓글 d7a05b0d-f3d3-47eb-8a9b-f735e309f355

```json
{
  "id": "d7a05b0d-f3d3-47eb-8a9b-f735e309f355",
  "attachments": [],
  "createdAt": "2026-10-13T11:37:59.407Z",
  "updatedAt": "2026-10-13T11:37:59.377Z",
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
머지: dev·main bf67ec9 (squash 후 main ff)

**된 것**
- 검토 그래프(범례 포함)와 자리표시 skeleton만 글 칸 밖으로 펼쳐, 쓸 수 있는 폭의 90%(최대 1100px)로 그립니다. 칸보다 좁아지면 칸 폭 그대로입니다
- Playwright 실측: 1440px 뷰포트에서 그래프 폭 871px(전엔 글 칸 폭), 700px에서는 610px로 칸 그대로, 두 경우 모두 가로 스크롤 없음
- vitest 2308건·lint·typecheck·build·e2e 95건 통과, codex 리뷰 지적 없음

**안 된 것**
- 없습니다. 개요 문장·선택한 항목 카드·섹션 폭은 일부러 그대로 둡니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1090",
  "uuid": "3d07860f-73d3-4cda-b595-6bd84522c4bf",
  "title": "노트 검토 그래프가 본문 칸(680px)에 갇혀 작게 보인다 — 그래프만 넓게 펼친다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1090/노트-검토-그래프가-본문-칸680px에-갇혀-작게-보인다-그래프만-넓게-펼친다",
  "gitBranchName": "feature/app-1090-노트-검토-그래프가-본문-칸680px에-갇혀-작게-보인다",
  "createdAt": "2026-10-13T11:33:49.265Z",
  "updatedAt": "2026-10-13T11:44:51.656Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T11:37:57.351Z",
  "startedAt": "2026-10-13T11:33:49.309Z",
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
      "startedAt": "2026-10-13T11:33:49.265Z",
      "endedAt": "2026-10-13T11:37:57.381Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T11:37:57.381Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1088",
        "title": "랜딩 상단 바 메뉴 정리와 구간 이동 위치 정정"
      }
    ],
    "duplicateOf": null
  }
}
```

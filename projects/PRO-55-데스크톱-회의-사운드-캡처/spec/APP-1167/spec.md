# APP-1167 — 화자 도크 디자인을 다듬습니다 (화자별 색 파형, 연속 세로선, 접힌 상태)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1167/화자-도크-디자인을-다듬습니다-화자별-색-파형-연속-세로선-접힌-상태)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

<issue id="ac1b3f42-22fd-40d3-bef0-f7720368024f" href="https://linear.app/minswon/issue/APP-1166/전사-아래-중앙에-화자별-시간순-막대를-플로팅-도크로-두고-누르면-이동지정합니다">APP-1166</issue> 도크는 회색 칸 격자라 표처럼 보이고, 줄마다 같은 색이라 화자가 안 구분되며, 세로선이 줄마다 끊겨 보입니다.

## 할 일

* 칸 격자 대신 **얇은 파형 막대**(말한 양에 따라 높이)로 그립니다
* **화자별 색**을 줍니다(아바타 파스텔 톤을 깊게 한 5색, 줄 순서로 돌려 씀)
* 지금 위치 세로선을 줄에 걸쳐 **이어서** 그리고, 말하는 화자 줄에 색 점을 얹습니다
* ◀ ▶ 는 평소 옅게, 줄에 올리거나 활성일 때 또렷하게
* 헤더를 줄이고, 접으면 아바타만 보이는 작은 알약이 됩니다
* 유리 질감 표면(반투명 + blur + 큰 둥근 모서리)

## 하는 일 아닌 것

동작·데이터 변경.
```

### Linear 댓글 원문

#### 댓글 ed0ad264-4303-4f2c-b1dd-f59ff391dd59

```json
{
  "id": "ed0ad264-4303-4f2c-b1dd-f59ff391dd59",
  "attachments": [],
  "createdAt": "2026-10-17T04:43:21.690Z",
  "updatedAt": "2026-10-17T04:43:21.648Z",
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
머지: ea969ee8

**된 것**
- 칸 격자 → 화자별 색 파형 막대, 말하는 줄에 색 점, 이어진 세로선, 접으면 아바타 알약
- 현재 위치를 화면 가운데 발화로 계산(▶ 가 같은 발화를 다시 고르던 문제 수정)
- hover 시각을 줄 안에 띄워 첫 줄에서도 보임
- 등장·접기/펼치기·막대 성장·시각 라벨 애니메이션(감소된 모션 존중)
- vitest 전체 + MSW 화면(Playwright)으로 ▶ 시각이 단조 증가함을 확인

**안 된 것**
- ◀ ▶ 는 1.5초 이상 발화만 대상이라, 띠에는 보이는 짧은 발화 쪽으로는 못 감(사용자 피드백 확인 중)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1167",
  "uuid": "994cc64e-b1d5-4bfc-8570-9deeeb751010",
  "title": "화자 도크 디자인을 다듬습니다 (화자별 색 파형, 연속 세로선, 접힌 상태)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1167/화자-도크-디자인을-다듬습니다-화자별-색-파형-연속-세로선-접힌-상태",
  "gitBranchName": "feature/app-1167-화자-도크-디자인을-다듬습니다-화자별-색-파형-연속",
  "createdAt": "2026-10-17T04:39:10.402Z",
  "updatedAt": "2026-10-17T04:43:23.059Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:43:23.035Z",
  "startedAt": "2026-10-17T04:39:10.473Z",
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
      "startedAt": "2026-10-17T04:39:10.402Z",
      "endedAt": "2026-10-17T04:43:23.053Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:43:23.053Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1166",
        "title": "전사 아래 중앙에 화자별 시간순 막대를 플로팅 도크로 두고 누르면 이동·지정합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

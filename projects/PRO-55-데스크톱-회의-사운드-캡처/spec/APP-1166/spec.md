# APP-1166 — 전사 아래 중앙에 화자별 시간순 막대를 플로팅 도크로 두고 누르면 이동·지정합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1166/전사-아래-중앙에-화자별-시간순-막대를-플로팅-도크로-두고-누르면-이동지정합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

화자 패널은 열어야 보이고, 이동하면 닫혀서 같은 화자의 다음 발화로 가려면 다시 열어야 합니다. 「지금 위치」는 마지막으로 누른 번호를 기억한 값이라 직접 스크롤하면 어긋납니다. 화자를 알아보고 지정하는 일이 전사 읽기와 따로 놉니다.

## 할 일

* 전사 하단 중앙에 **플로팅 화자 도크**를 둡니다. 화자별 한 줄, 가로축은 회의 시간, 막대는 말한 구간입니다
* 세로선 하나가 지금 전사에서 보고 있는 시각을 따라갑니다(스크롤로 계산, 저장된 번호가 아닙니다). 선이 걸친 줄의 화자를 강조합니다
* 막대·빈 곳을 누르면 그 시각 이후 첫 발화로 이동합니다. hover 하면 시각이 뜹니다. 줄 끝 ◀ ▶ 로 그 화자의 이전·다음 발화로 이동합니다
* 줄 왼쪽 이름(미지정이면 「화자 B」)을 누르면 기존 지정 메뉴가 열리고, 지정하면 다음 미지정 줄로 이동합니다
* 접으면 얇은 한 줄이 됩니다. 녹음 중에는 레코더 독과 겹치므로 보이지 않습니다
* 기존 화자 패널의 순회·띠 기능은 도크가 대신하므로 패널은 개요만 남깁니다

## 하는 일 아닌 것

음성 재생, 화자 자동 추천, 모바일 전용 배치.
```

### Linear 댓글 원문

#### 댓글 01131eb3-78c3-4296-bd94-cdfa46de7bac

```json
{
  "id": "01131eb3-78c3-4296-bd94-cdfa46de7bac",
  "attachments": [],
  "createdAt": "2026-10-17T04:36:20.385Z",
  "updatedAt": "2026-10-17T04:36:20.366Z",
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
머지: 6dd3f42f

**된 것**
- 전사 하단 중앙 플로팅 화자 도크: 화자별 한 줄, 가로축 회의 시간, 접을 수 있음
- 지금 위치는 화면 맨 위 발화의 시각(스크롤 계산)으로 세로선·활성 줄에 반영(저장 번호 아님)
- 띠 클릭 → 그 시각 이후 첫 발화, ◀ ▶ → 이전·다음 발화, hover 시 시각
- 미지정 줄 이름 → 기존 지정 메뉴(라벨 단위), 한 발화만 지정은 첫 발화에 적용
- vitest 전체 + MSW 화면(Playwright 임시 스크립트) 확인

**안 된 것**
- 화자 패널의 순회·띠 기능은 그대로 남겨 둠(도크와 중복). 정리는 쓰임을 본 뒤 별도 이슈
- 녹음 중 레코더 독과의 겹침은 확인 못 함(도크는 종료된 회의 전사에만 뜸)
- 모바일 배치·6명 초과 높이 스크롤 미검증

**설계와 달라진 것**
- 「다음 미지정으로 자동 이동」은 넣지 않음(지정 후 전사 위치가 갑자기 바뀌는 것을 피하려고)
- 말한 기록이 없는 참여자는 도크에서 제외(패널에는 그대로 있음)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1166",
  "uuid": "ac1b3f42-22fd-40d3-bef0-f7720368024f",
  "title": "전사 아래 중앙에 화자별 시간순 막대를 플로팅 도크로 두고 누르면 이동·지정합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1166/전사-아래-중앙에-화자별-시간순-막대를-플로팅-도크로-두고-누르면-이동지정합니다",
  "gitBranchName": "feature/app-1166-전사-아래-중앙에-화자별-시간순-막대를-플로팅",
  "createdAt": "2026-10-17T04:32:14.315Z",
  "updatedAt": "2026-10-17T04:39:10.676Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T04:36:22.457Z",
  "startedAt": "2026-10-17T04:32:14.373Z",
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
      "startedAt": "2026-10-17T04:32:14.315Z",
      "endedAt": "2026-10-17T04:36:22.468Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T04:36:22.468Z",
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
        "id": "APP-1167",
        "title": "화자 도크 디자인을 다듬습니다 (화자별 색 파형, 연속 세로선, 접힌 상태)"
      }
    ],
    "duplicateOf": null
  }
}
```

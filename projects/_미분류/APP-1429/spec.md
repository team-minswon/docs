# APP-1429 — 화자 도크·패널 띠의 막대를 눌러도 그 발화가 아니라 몇 분 뒤 발화로 가는 문제

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1429](https://linear.app/minswon/issue/APP-1429/화자-도크패널-띠의-막대를-눌러도-그-발화가-아니라-몇-분-뒤-발화로-가는-문제). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 증상

<issue id="01fe0a6f-e0fa-4b87-ad31-8a2948d66444" href="https://linear.app/minswon/issue/APP-1427/화자-도크패널-띠의-뒤쪽-구간을-눌러도-앞쪽-발화로-이동하는-문제">APP-1427</issue> 배포 뒤에도 화자 띠의 46:44 지점(툴팁 표시)을 누르면 스크립트가 그 자리로 가지 않는다.

## 원인

띠 클릭은 「누른 시각 이후 첫 이동 대상」을 고른다(`speaker-dock.tsx` `seek`, `speaker-panel.tsx` Sparkline onClick). 막대는 발화가 걸친 칸에 서므로, 막대 위를 누르면 그 막대를 그린 발화는 이미 시작한 뒤라 건너뛴다.

실제 회의(10/13 이동준 멘토님, 51분, 발화 464개): 김민수의 46:22 발화가 그린 칸에서 46:44를 누르면 다음 대상인 48:39로 간다(사이의 발화는 1.5초 미만이라 대상에서 빠진다).

## 수정

`nearestJumpIndex`(가장 가까운 시작 시각)를 `speaker-stats`에 두고 도크와 패널이 함께 쓴다.

## 판정

* 대상 46:22·48:39, 축 51분일 때 46:44를 누르면 46:22 발화로 간다 (`speaker-dock.test.tsx`).
* 패널 띠도 같은 규칙이다 (`speaker-panel.test.tsx`).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1429",
  "uuid": "ac6de96f-19cd-469a-9244-857315e2e7ac",
  "title": "화자 도크·패널 띠의 막대를 눌러도 그 발화가 아니라 몇 분 뒤 발화로 가는 문제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1429/화자-도크패널-띠의-막대를-눌러도-그-발화가-아니라-몇-분-뒤-발화로-가는-문제",
  "gitBranchName": "feature/app-1429-화자-도크패널-띠의-막대를-눌러도-그-발화가-아니라-몇",
  "createdAt": "2026-10-24T13:22:16.192Z",
  "updatedAt": "2026-10-24T15:17:41.209Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:47:14.182Z",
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
    "Bug"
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
      "startedAt": "2026-10-24T13:22:16.192Z",
      "endedAt": "2026-10-24T13:47:14.204Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:47:14.204Z",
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
        "id": "APP-1427",
        "title": "화자 도크·패널 띠의 뒤쪽 구간을 눌러도 앞쪽 발화로 이동하는 문제"
      },
      {
        "id": "APP-1437",
        "title": "화자 띠에서 짧은 발화(맞장구)가 사라지고 눌러도 그 발화로 가지 않음"
      },
      {
        "id": "APP-1434",
        "title": "노트 화면의 회의 길이·녹음 시계·근거 시각을 한 원천(회의 축)으로 맞추기"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글


댓글 없음.

# APP-1292 — 문의·피드백 창의 보내기 버튼 아래 여백이 없습니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1292](https://linear.app/minswon/issue/APP-1292/문의피드백-창의-보내기-버튼-아래-여백이-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

사이드바의 「문의·피드백」 창(`components/workspace/feedback-dialog.tsx`) 「보내기」 탭에서 「취소」·「보내기」 버튼이 창 아래 모서리에 거의 붙어 보입니다. 푸터 구분선에서 버튼까지는 약 16px 인데 버튼 아래에서 창 끝까지는 약 2px 입니다. 데스크톱(창 폭 약 512px) 기준입니다.

## 원인 가설 (측정으로 확인합니다)

* 「보내기」·「내 문의」 두 탭 패널이 `h-[380px]` 로 높이가 고정돼 있습니다(<issue id="62ad3a2d-d5ae-48d5-b18f-734e37fdbbd4" href="https://linear.app/minswon/issue/APP-1177/문의피드백이-메일-앱에-의존해-보낼-수-없고-보낸-문의와-답변을-볼-수-없습니다">APP-1177</issue> 에서 탭을 오갈 때 창 높이가 변하지 않게 맞춘 것).
* 「보내기」 패널 안의 내용(유형 카드 4개, 글자 수 카운터가 있는 입력란, 안내 문구, 푸터)이 380px 를 넘으면 푸터가 패널 아래로 넘쳐 푸터의 아래 패딩이 창 밖으로 밀립니다.
* 공용 `DialogFooter` 는 `-mx-4 -mb-4` 로 `DialogContent` 직계일 때만 맞는 음수 마진을 갖는데, 탭 패널 안에서 쓰고 있습니다.

## 할 일

- [ ] 위 가설을 `getBoundingClientRect()` 숫자로 확인합니다
- [ ] 고정 px 추정에 기대지 않고 두 탭 높이가 같게 유지되는 구조로 고칩니다 (영어 문구로 글이 길어져도 다시 넘치지 않게)
- [ ] 푸터 위·아래 여백이 대칭인지 숫자로 확인합니다
- [ ] 같은 패턴(고정 높이 탭 패널 안의 `DialogFooter`)이 다른 다이얼로그에 있는지 찾습니다
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1292",
  "uuid": "cea32b09-7051-490c-974b-774eb14ce674",
  "title": "문의·피드백 창의 보내기 버튼 아래 여백이 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1292/문의피드백-창의-보내기-버튼-아래-여백이-없습니다",
  "gitBranchName": "feature/app-1292-문의피드백-창의-보내기-버튼-아래-여백이-없습니다",
  "createdAt": "2026-10-21T14:00:14.362Z",
  "updatedAt": "2026-10-21T15:48:05.871Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:05.849Z",
  "startedAt": "2026-10-21T14:00:14.459Z",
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
      "startedAt": "2026-10-21T14:00:14.362Z",
      "endedAt": "2026-10-21T15:48:05.865Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:05.865Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1177",
        "title": "문의·피드백이 메일 앱에 의존해 보낼 수 없고, 보낸 문의와 답변을 볼 수 없습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글



#### 2eb3220b-b6a8-4887-bde9-3ffe3e504e4b


```json
{
  "id": "2eb3220b-b6a8-4887-bde9-3ffe3e504e4b",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:52.125Z",
  "updatedAt": "2026-10-21T15:47:52.100Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f5a23b4d (운영 반영 main `e318e5c0`)

**된 것**
- 문의·피드백 창의 보내기 버튼 아래 여백을 위쪽과 같게 맞췄습니다. 로컬 게이트(test·lint·typecheck·build·e2e)를 통과했습니다

**안 된 것**
- 운영 화면은 로그인이 필요해 눈으로 다시 확인하지 않았습니다

**설계와 달라진 것**
- 없습니다
```


#### 6f711fb1-a876-4100-a604-72b05f3c35b1


```json
{
  "id": "6f711fb1-a876-4100-a604-72b05f3c35b1",
  "attachments": [],
  "createdAt": "2026-10-21T14:00:25.447Z",
  "updatedAt": "2026-10-21T14:00:25.408Z",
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
착수합니다.

1. 목 환경으로 개발 서버를 띄워 「보내기」 탭에서 패널·푸터·창 아래 가장자리를 `getBoundingClientRect()` 로 재서, 380px 고정 높이를 내용이 넘치는지 먼저 확인합니다.
2. 확인되면 고정 높이 추정을 없애고, 두 탭이 같은 칸을 차지하게 해서 큰 쪽 높이를 따르게 하는 구조로 고칩니다(탭을 오가도 창 높이가 변하지 않는 APP-1177 의 의도는 유지).
3. 같은 패턴(고정 높이 탭 패널 안의 `DialogFooter`)이 다른 다이얼로그에 있는지 찾고, 고친 뒤 같은 측정으로 푸터 위·아래 여백이 같은지 확인합니다.
```

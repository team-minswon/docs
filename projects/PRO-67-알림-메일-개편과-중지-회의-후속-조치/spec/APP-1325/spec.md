# APP-1325 — 설정 탭과 사이드바의 아이콘·이름·순서가 서로 어긋난다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1325](https://linear.app/minswon/issue/APP-1325/설정-탭과-사이드바의-아이콘이름순서가-서로-어긋난다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

알림 개편(PRO-67) 트랙 B 가 사이드바 첫 항목 「알림」(I09)과 설정 계정 그룹 「알림」 탭(I10)을 더하기 전에, 지금 있는 사이드 탭의 아이콘·이름·순서를 맞춰 둔다.

지금 어긋난 것:

* 설정 「MCP 관리」(워크스페이스)와 「내 MCP 연결」(계정)이 같은 `Bot` 아이콘이고 이름 꼴이 다르다
* 같은 목적지인데 아이콘이 다르다: 워크스페이스 메뉴 「워크스페이스 설정」(`Settings`) ↔ 설정 「일반」(`Building2`), 이름 메뉴 「내 계정 설정」(`Settings`) ↔ 설정 「내 계정」(`UserRound`)
* 사이드바 주 메뉴에 작업(모든 노트·할 일)과 도움(사용 가이드·문의·피드백)이 섞여 있다
* 설정 탭 아이콘은 글자색(ink), 사이드바·메뉴 아이콘은 muted 다

## 하는 것

- [ ] 같은 목적지=같은 아이콘, 다른 목적지=다른 아이콘
- [ ] 워크스페이스 쪽 MCP 탭 이름을 계정 쪽과 같은 꼴로
- [ ] 사이드바 도움 항목을 작업 항목과 떼어 아래로
- [ ] 아이콘 색·크기 통일
- [ ] 바뀐 이름·위치를 쓰는 사용 가이드(ko·en)와 테스트·e2e 셀렉터를 같이 고친다

## 안 하는 것

* 「알림」 항목·탭 자체(I09·I10). 자리만 정한다
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1325",
  "uuid": "951333ff-8e66-47da-97da-3048f6928e3f",
  "title": "설정 탭과 사이드바의 아이콘·이름·순서가 서로 어긋난다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1325/설정-탭과-사이드바의-아이콘이름순서가-서로-어긋난다",
  "gitBranchName": "feature/app-1325-설정-탭과-사이드바의-아이콘이름순서가-서로-어긋난다",
  "createdAt": "2026-10-21T17:07:16.523Z",
  "updatedAt": "2026-10-21T23:38:51.420Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T17:10:44.040Z",
  "startedAt": "2026-10-21T17:07:16.617Z",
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
  "attachments": [
    {
      "id": "cabf2a02-4a85-4fc9-95ec-7452c65a7e85",
      "title": "[APP-1325] PRO-67 I09·I10 에 「알림」 자리와 아이콘을 적는다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/252"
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
      "startedAt": "2026-10-21T17:07:16.523Z",
      "endedAt": "2026-10-21T17:10:44.061Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T17:10:44.061Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      },
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### a6982ca8-dac8-42ab-b8b3-877039b039f6


```json
{
  "id": "a6982ca8-dac8-42ab-b8b3-877039b039f6",
  "attachments": [],
  "createdAt": "2026-10-21T17:14:52.864Z",
  "updatedAt": "2026-10-21T17:14:52.827Z",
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
머지: 로컬 `dev` 47ead64c (push 안 함)

**된 것**
- 설정 탭: 「일반」 `Building2`→`Settings`(메뉴 「워크스페이스 설정」과 같게), 워크스페이스 「MCP 관리」(`Bot`)→「MCP 연결」(`ShieldCheck`), 계정 「내 MCP 연결」 `Bot` 유지. 탭 아이콘을 사이드바와 같은 size-4 muted 로
- 탭 머리글: 「워크스페이스 일반」→「일반」(탭 이름과 같게), 「MCP 관리」→「MCP 연결」, 일반·내 계정 머리글 자간을 다른 탭과 같은 -0.03em 으로
- 사이드바: 이름 메뉴 「내 계정 설정」 `Settings`→`UserRound`(「내 계정」 탭과 같게). 「사용 가이드」·「문의·피드백」을 작업 메뉴에서 떼어 계정 바로 위에 고정
- 가이드 ko·en(workspace-basics·agent-mcp·limits), vitest `settings-dialog.test`, e2e `workspace-agent-access` 셀렉터를 같이 고쳤습니다
- 게이트 5종 통과. e2e 전체 실행에서 `help-en ⌘K`·`smoke ends from the stop tooltip` 2건이 실패했고 `--workers=1` 재실행으로 둘 다 통과했습니다
- 1440·1024 실측: 사이드바 항목 6개 아이콘 left 24·글자 left 50·아이콘과 글자 세로 중심 차 0, 도움 묶음은 계정(top 843) 바로 위 771·803. 설정 탭 8개 아이콘 left 같음, 세로 중심 차 0, 색 muted

**안 된 것**
- 「알림」 항목·탭은 만들지 않았습니다. 자리만 정했습니다(사이드바 작업 묶음 첫 자리 `Bell`, 설정 계정 그룹 「내 계정」 다음 `BellRing`). docs PR #252 에 적었습니다
- 가이드 그림 `workspace-basics/note-list.webp` 는 옛 사이드바 순서로 찍혀 있습니다. 다시 찍지 않았습니다
- 사이드바 이름 버튼 오른쪽 `Settings` 기어는 APP-154 가 일부러 고른 것이라 그대로 두었습니다

**설계와 달라진 것**
- 없습니다
```


#### 5101f146-e581-40f3-82e2-06f51b8bd8fd


```json
{
  "id": "5101f146-e581-40f3-82e2-06f51b8bd8fd",
  "attachments": [],
  "createdAt": "2026-10-21T17:07:27.472Z",
  "updatedAt": "2026-10-21T17:07:27.451Z",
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

1. `settings-dialog.tsx` 탭 아이콘·이름부터 맞춥니다(「일반」=`Settings`, 워크스페이스 MCP 탭은 「MCP 연결」+`ShieldCheck`, 계정 「내 MCP 연결」=`Bot`, 아이콘 색 muted)
2. `workspace-sidebar.tsx` 이름 메뉴 「내 계정 설정」을 `UserRound` 로, 사용 가이드·문의·피드백을 프로젝트 아래 도움 묶음으로 뗍니다. 첫 자리는 I09 「알림」(`Bell`), 설정 계정 그룹 「내 계정」 다음은 I10 「알림」 자리로 비워 둡니다
3. 이름이 바뀐 곳을 쓰는 가이드(ko·en)·vitest·e2e 를 같이 고치고 1440·1024 로 숫자를 잽니다
```

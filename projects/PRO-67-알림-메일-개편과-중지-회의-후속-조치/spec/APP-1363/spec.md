# APP-1363 — 알림 → 알림 설정 → 뒤로 가기가 알림으로 돌아오게, 알림 목록 스크롤바가 토막나는 문제 고치기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1363](https://linear.app/minswon/issue/APP-1363/알림-알림-설정-뒤로-가기가-알림으로-돌아오게-알림-목록-스크롤바가-토막나는-문제-고치기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
<issue id="b4cf52fe-37ac-4aee-bd12-292b6c580b39" href="https://linear.app/minswon/issue/APP-1361/알림-모달을-주소에-남기고뒤로-가기새로고침-목록의-구분감-높이기-msw-로-시험-가능하게">APP-1361</issue>(운영 main `291c548a`) 후속. 사용자 보고: "알림에서 설정으로 갔다가 뒤로가기 하면 알림이 아닌데? 스크롤은 원래 저런건가??"

**1. 알림 → 「알림 설정」 → 뒤로 가기**

* 지금: 「알림 설정」이 알림이 쌓은 기록 칸을 `history.go(-n)` 로 걷어낸 뒤 설정을 연다 → 뒤로 가면 알림이 아니라 그 앞 화면.
* 바꿀 것: 설정(알림 탭)을 알림 위에 push 로 연다. 뒤로 가기 한 번 = 설정 닫힘 + 알림 모달(같은 탭) 다시 열림, 한 번 더 = 닫힘. 설정 X 의 동작도 정한다. 두 URL 유틸(`settings-url`·`notification-url`)이 서로의 파라미터를 다루는 규칙은 한곳에.

**2. 스크롤바**

* 날짜별 카드마다 스크롤바 막대가 끊겨 여러 토막으로 보이고 카드 오른쪽 테두리를 덮는다.
* 목록 오른쪽 끝에 끊김 없는 스크롤바 하나, 카드 테두리·칩과 겹치지 않게. 설정·가이드 창과 같은 모양.

**검증**: e2e(알림→설정→뒤로=알림·탭 유지, 다시 뒤로=닫힘, 노트 이동 뒤 뒤로 회귀 없음), 스크롤바 클래식(15px)·오버레이 두 조건, 1440·1024.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1363",
  "uuid": "487474b9-5b47-41eb-88fc-92a3674814d1",
  "title": "알림 → 알림 설정 → 뒤로 가기가 알림으로 돌아오게, 알림 목록 스크롤바가 토막나는 문제 고치기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1363/알림-알림-설정-뒤로-가기가-알림으로-돌아오게-알림-목록-스크롤바가-토막나는-문제-고치기",
  "gitBranchName": "feature/app-1363-알림-알림-설정-뒤로-가기가-알림으로-돌아오게-알림",
  "createdAt": "2026-10-22T06:26:05.676Z",
  "updatedAt": "2026-10-23T00:58:54.788Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T06:43:47.378Z",
  "startedAt": "2026-10-22T06:26:05.804Z",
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
      "startedAt": "2026-10-22T06:26:05.676Z",
      "endedAt": "2026-10-22T06:43:47.394Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T06:43:47.394Z",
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
        "id": "APP-1361",
        "title": "알림 모달을 주소에 남기고(뒤로 가기·새로고침) 목록의 구분감 높이기, MSW 로 시험 가능하게"
      },
      {
        "id": "APP-1401",
        "title": "노트 상단바 알림 진입점(「알림 목록」 버튼·전체 화면 벨) 제거"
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



#### 833a77c2-ab48-4195-a89a-cd8a048f0587


```json
{
  "id": "833a77c2-ab48-4195-a89a-cd8a048f0587",
  "attachments": [],
  "createdAt": "2026-10-22T07:01:44.586Z",
  "updatedAt": "2026-10-22T07:01:44.567Z",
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
추가 머지: 로컬 `dev` `44d1cffb` — 알림 목록이 답답하다는 피드백 반영. **아직 push 안 함.**

| 무엇 | 전 | 후 |
|---|---|---|
| 카드 바깥 여백(좌/우) | 8 / 12px | 24 / 24px (모달 제목·날짜 머리글과 같은 선) |
| 행 글 선 | 24px | 40px (카드 안 15px + 테두리 1px) |
| 행 위아래 | 12px | 14px |
| 날짜 머리글 위/아래 | 12 / 6px | 20 / 8px |
| 목록 맨 아래 | 16px | 24px |

1440 에서 행 글 왼쪽 474→490, 오른쪽 열 끝 966→950. 좁아진 카드에서 제목 끝 낱말 하나만 꺾이지 않게 `text-pretty` 를 줬습니다(1440·1024 렌더로 확인). 스크롤바 e2e(클래식·오버레이 × 1440·1024, 카드 간격 이제 24px)·크기 고정 e2e 통과. 게이트: 워크트리 test:run 3045·lint·typecheck·e2e(병렬 실패분은 `--workers=1` 통과), 병합 뒤 dev 에서 test:run·lint·typecheck·build 통과.
```


#### 2b95a690-1eed-40be-8bef-666af3a4ba76


```json
{
  "id": "2b95a690-1eed-40be-8bef-666af3a4ba76",
  "attachments": [],
  "createdAt": "2026-10-22T06:43:46.156Z",
  "updatedAt": "2026-10-22T06:43:46.133Z",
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
머지: 로컬 `dev` `5b93b88a` (squash). **push 안 함 — 운영 미반영**(origin/main 은 `291c548a` 그대로).

**된 것**
- 「알림 설정」이 알림을 걷지 않고 알림 주소 위에 `?settings=notifications` 를 push 합니다. 설정이 위에 있으면 알림은 숨고, `settings` 만 빠지면 알림이 같은 탭으로 다시 보입니다. 규칙은 `lib/notification/notification-url.ts`(`notificationsFilterFrom`·`pushNotifications`) 한곳.

| 경로 | 뒤로 가기 |
|---|---|
| 알림(전체) → 알림 설정 | 1번: 알림(전체), 2번: 닫힘 |
| 알림 → 처리 필요 탭 → 알림 설정 | 1번: 알림(처리 필요). 거기서 Esc 로 닫으면 쌓은 칸이 다 걷혀 뒤로 가기로 다시 안 열림 |
| 딥링크 `?notifications=unread` → 알림 설정 | 1번: 알림(안 읽음) |
| 알림 → 행 눌러 노트 이동 | 기존대로 모달 쿼리가 걷혀 뒤로 가기가 모달을 다시 열지 않음 |

- **설정 X = 뒤로 가기와 같음(설정만 닫고 알림으로).** 이유: 설정의 닫기는 이미 「쌓은 칸을 `back()` 으로 걷는다」(APP-1211)라서 X 와 뒤로 가기가 같은 결과를 내는 것이 일관되고, 알림에서 설정을 잠깐 바꾸고 하던 알림으로 돌아오는 흐름이 자연스럽습니다(Linear·GitHub 의 겹친 창도 닫으면 아래 창이 남습니다). 둘 다 닫으려면 Esc 를 한 번 더 누릅니다.
- 스크롤바: 원인 실측(1440, 수정 전) — base-ui ScrollArea 막대가 `position:absolute; z-index:auto` 라 sticky 날짜 머리글(`z-10`)이 막대 위를 덮었습니다(막대 열을 위에서 아래로 찍으면 `H3 H3 H3 bar bar bar H3 …`). 막대 폭 10px(x 980~990)이 카드 오른쪽 끝(982)을 2px 덮었습니다. 목록 칸을 네이티브 스크롤 + `scrollbar-gutter: stable` 로 바꿨습니다(설정 창과 같은 방식). 카드 오른쪽 여백 12px·행 오른쪽 안쪽 11px 로 글 기준선은 양쪽 24px(474/966) 그대로입니다.
- 검증: e2e 새 4건(뒤로 가기 시나리오) + 스크롤바 4건(클래식 15px·오버레이 × 1440·1024: 막대 하나, 막대 열 전체가 목록 칸 자신, 카드와 간격 12px, base-ui 막대 0개). 게이트 test:run 3045·lint·typecheck·build 통과, e2e 전체 248 통과 / 11 실패 → `--workers=1` 재실행 통과.

**안 된 것**
- 실제 macOS 오버레이 막대(트랙패드)는 헤드리스가 숨겨서 눈으로 못 봤습니다 — 12px 여백 안에 뜨는지는 e2e 의 간격 수치로만 확인했습니다.
- 병렬에서만 흔들린 spec(④): `auto-end.spec.ts:9,18`, `download.spec.ts:19`, `help-en.spec.ts:72`, `meeting-review.spec.ts:147`, `unsubscribe.spec.ts:17,41`, `workspace-agent-access.spec.ts:12`, `workspace-navigation.spec.ts:5,44`. 단독 재실행에서 `meeting-review.spec.ts:147` 이 한 번 더 흔들렸고 `--repeat-each=2` 32/32 통과.

**설계와 달라진 것**
- 없습니다.
```


#### b8290cc4-4c86-48a0-b34d-e74bfbd45378


```json
{
  "id": "b8290cc4-4c86-48a0-b34d-e74bfbd45378",
  "attachments": [],
  "createdAt": "2026-10-22T06:26:16.454Z",
  "updatedAt": "2026-10-22T06:26:16.421Z",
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
착수합니다. 워크트리 `.worktrees/app-1363`(dev = origin/main `291c548a`).

1. 「알림 설정」을 `history.go(-n)` 대신 알림 주소 위에 `?settings=notifications` 를 push 로 얹습니다 — 둘이 같이 있으면 설정이 이기는 규칙이 이미 있어서, 뒤로 가기로 설정 쿼리만 빠지면 알림이 같은 탭으로 다시 보입니다. 두 파라미터의 우선·정리 규칙은 `notification-url.ts` 한곳으로 모읍니다.
2. 스크롤바는 base-ui ScrollArea 막대가 sticky 날짜 머리글(z-10) 아래에 깔려 토막나고 카드 여백(8px)보다 넓어(10px) 테두리를 덮는 것으로 보입니다. 설정·가이드 창처럼 네이티브 스크롤로 바꾸는 쪽으로 봅니다.
```

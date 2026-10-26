# APP-1313 — 노트 목록 「중지됨」 필터와 중지 기간 안내

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1313](https://linear.app/minswon/issue/APP-1313/노트-목록-중지됨-필터와-중지-기간-안내). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

중지 직후에는 PRO-64의 안내가 종료를 유도하지만, 사용자가 다시 열지 않은 오래된 중지 회의는 안내가 작동하지 않는다. 이 회의들은 자동 종료 대상이 아니다. 이 이슈가 끝나면 사용자가 노트 목록에서 「중지됨」으로 거르고, 열었을 때 「N일째 중지됨 · 종료하고 분석하기」 안내를 본다. 낮은 우선순위다. 트랙 A-1에 두되 선택 항목이며 없어도 리마인더를 켤 수 있다.

## 하는 것

- [ ] 노트 목록에 「중지됨」 필터를 더한다(서버 필터 I27을 쓴다). 상태 보관은 기존 목록 필터 규칙을 따른다
- [ ] 중지된 노트 행에 중지 기간(「N일째 중지됨」)을 보인다
- [ ] 중지된 노트를 열었을 때 「N일째 중지됨 · 종료하고 분석하기」 안내를 보인다. 종료 전에 참여자를 확인하라는 안내를 같이 보인다
- [ ] 활성 회의 폴링 규칙은 바꾸지 않는다

## 안 하는 것

* 일괄 종료, 일회성 메일
* 자동 종료 예정 안내(I20)

## 완료 기준

- [ ] 「중지됨」 필터를 켜면 중지된 노트만 보이고 「더 보기」가 이어진다(테스트)
- [ ] 중지된 노트 행과 열린 노트에 기간 안내가 보인다. 중지가 아닌 노트에는 보이지 않는다(테스트)
- [ ] 필터를 끄면 지금 목록과 같다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="39bb6670-f0ac-453c-82bb-19f17fc92ace" href="https://linear.app/minswon/issue/APP-1310/노트-목록-중지됨-필터와-중지-기간-서버">APP-1310</issue> (PRO-67-I27)
* 후속: 없음
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 관련 프로젝트: `projects/PRO-64-회의-종료-유도/prd.md`

Source: PRO-67-I28 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I28-web-paused-filter.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1313",
  "uuid": "9514db4d-b375-431a-b118-173c5243f2a9",
  "title": "노트 목록 「중지됨」 필터와 중지 기간 안내",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1313/노트-목록-중지됨-필터와-중지-기간-안내",
  "gitBranchName": "feature/app-1313-노트-목록-「중지됨」-필터와-중지-기간-안내",
  "createdAt": "2026-10-21T15:42:20.637Z",
  "updatedAt": "2026-10-21T23:50:15.772Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:09:04.126Z",
  "startedAt": "2026-10-21T17:24:06.637Z",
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
      "startedAt": "2026-10-21T15:42:20.637Z",
      "endedAt": "2026-10-21T17:24:06.666Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:24:06.666Z",
      "endedAt": "2026-10-21T18:09:04.147Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:09:04.147Z",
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
    "blockedBy": [
      {
        "id": "APP-1310",
        "title": "노트 목록 중지됨 필터와 중지 기간 (서버)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1312",
        "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측"
      },
      {
        "id": "APP-1347",
        "title": "노트 목록의 「전체 / 중지됨」 필터 칩을 걷는다"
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



#### c0f92df1-3ca2-44b9-802d-e597b623afb2


```json
{
  "id": "c0f92df1-3ca2-44b9-802d-e597b623afb2",
  "attachments": [],
  "createdAt": "2026-10-21T23:50:22.796Z",
  "updatedAt": "2026-10-21T23:50:21.575Z",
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
**설계 변경(2026-10-22 사용자 결정)**: 노트 목록 위 「전체 / 중지됨」 칩을 걷습니다. 「굳이 필터를 안해도 될 것 같아」 — 중지된 회의는 행의 「N일째 중지됨」과 노트 상단 「N일째 중지 상태입니다」 띠로 충분히 드러난다는 판단입니다.

- 남기는 것: 행 표시, 노트 상단 띠, server 목록 `meetingStatus` 필터(APP-1310)와 목 서버의 같은 필터
- 걷는 것: 칩·「중지된 회의가 없습니다.」 빈 상태·web 이 목록 요청에 `meetingStatus` 를 싣던 코드와 테스트

작업은 APP-1347 에서 합니다. docs I28·userflow 의 필터 문장도 같은 흐름에서 고칩니다.
```


#### e9d63bdf-2ed7-4b3e-82b5-adfe62a092fb


```json
{
  "id": "e9d63bdf-2ed7-4b3e-82b5-adfe62a092fb",
  "attachments": [],
  "createdAt": "2026-10-21T18:08:52.039Z",
  "updatedAt": "2026-10-21T18:08:51.982Z",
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
머지: web 로컬 `dev` 771f7e89 (APP 커밋 9bc89183, `pro-67/paused-landing` 의 merge commit). push 하지 않았고 운영에는 아직 없습니다.

**된 것**
- 노트 목록 머리에 「전체 / 중지됨」 칩. 중지됨은 서버 `meetingStatus=PAUSED` 로 쪽을 자르기 전에 거르고, 「더 보기」가 같은 필터·커서로 이어집니다. 쪽 수는 필터마다 따로 셉니다. 걸러서 비면 「중지된 회의가 없습니다.」, 끄면 지금 목록과 같은 요청(limit 만)입니다 (vitest `workspace-page.test.tsx`)
- 중지된 행에 「N일째 중지됨」 — KST 달력일, 중지한 날이 1일째, 오늘 멈춘 회의는 그냥 「중지됨」 (`note-list-row.test.tsx`, `meeting-state.test.ts`)
- 오래 멈춘 노트를 열면 상단바 아래 띠 「N일째 중지 상태입니다.」 (`note-status-band.test.tsx`)
- 계약 미러를 docs main 기준으로 갱신(`sync-openapi.mjs` → `pnpm orval`), 목 서버에 상태 필터·`pausedAt`·녹음한 오래 멈춘 시드(0040)
- 1440·1024 렌더로 칩 왼쪽 기준선(제목과 같은 x)과 띠 글 시작 x(전사 시각 열과 같은 x)를 확인했습니다
- 게이트 5종 통과. 전체 e2e 병렬에서 `meeting-review.spec.ts:147` 하나가 흔들렸고 `--workers=1` 단독은 통과했습니다

**안 된 것 / 목으로만 확인한 것**
- 서버 APP-1310 은 server dev(#495)에만 있고 운영 배포 전이라 **MSW 목으로만** 확인했습니다. server 배포 뒤 실제 목록으로 한 번 봐야 합니다
- 노트 응답에는 중지 시각이 없어 띠는 읽어 둔 목록 캐시에서 `pausedAt` 을 찾습니다. 링크로 바로 들어왔고 그 노트가 목록 첫 쪽에 없으면 일수를 말하지 못합니다(노트 응답에 필드가 생기면 풀립니다)

**설계와 달라진 것**
- 이슈의 「N일째 중지됨 · 종료하고 분석하기」 버튼 대신 userflow(docs 98bd48cb)대로 **버튼 없는 띠, 중지 일수만** 둡니다. 종료는 상단바 「회의 종료」, 종료 전 참여자 확인은 이미 있는 종료 확인 창 안내가 맡습니다
```


#### 5959372e-dbf1-4a61-9553-7ccfda17e0ac


```json
{
  "id": "5959372e-dbf1-4a61-9553-7ccfda17e0ac",
  "attachments": [],
  "createdAt": "2026-10-21T17:24:09.904Z",
  "updatedAt": "2026-10-21T17:24:09.848Z",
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
착수합니다. 브랜치는 `pro-67/paused-landing`(dev 47ead64c 에서 땀)이고 APP-1312 와 같이 모읍니다.

1. docs origin/main 의 server 계약 미러(`meetingStatus` 쿼리·목록 `pausedAt`)를 `scripts/sync-openapi.mjs` 로 옮기고 `pnpm orval`
2. 목 서버 목록에 `meetingStatus` 필터와 `pausedAt` 을 서버처럼(쪽을 자르기 전에 거름) 둡니다
3. 목록 툴바에 「중지됨」 필터, 중지된 행에 「N일째 중지됨」, 중지된 노트를 열면 「N일째 중지됨 · 종료하고 분석하기」 안내

선행 APP-1310 은 server dev(#495)에 병합됐지만 운영 배포(마지막 Deploy 6a99f02)에는 아직 없습니다. 그래서 이 이슈는 MSW 목으로만 확인합니다.
```

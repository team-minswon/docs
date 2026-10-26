# APP-1310 — 노트 목록 중지됨 필터와 중지 기간 (서버)

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1310](https://linear.app/minswon/issue/APP-1310/노트-목록-중지됨-필터와-중지-기간-서버). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

켜는 시각의 3영업일보다 오래된 중지분은 메일도 자동 종료도 받지 않는다(2026-10-21 실측 11개). 이 회의들을 사용자가 스스로 찾으려면 노트 목록에서 중지된 회의만 모아 볼 수 있어야 한다. 노트 목록은 DB에서 페이지를 자른 뒤 그 노트들의 지표를 붙이는 구조라 필터를 페이지 뒤에 걸면 뒤쪽의 중지 회의가 빠지고, 전건을 받아 거르면 비용이 커진다. 낮은 우선순위다. 트랙 A-1에 두되 선택 항목이며 없어도 리마인더를 켤 수 있다.

## 하는 것

- [ ] 노트 목록에 `meetingStatus=PAUSED` 필터를 더한다. 필터는 **페이지를 자르기 전에** 서버에서 적용하고 기존 정렬·커서를 유지한다
- [ ] 목록 응답에 중지 기간을 낼 수 있게 한다. 기존 `lastRecordedAt`은 종료된 세션 `startedAt`의 최댓값이라 중지 시각이 아니다. 「N일째 중지」는 마지막 기록 세션(`started_at`이 있는 세션)의 `ended_at`을 쓰고, 전체 세션을 매번 집계하지 않고 페이지의 노트만 한 번에 조회한다
- [ ] 권한은 기존 사용자용 목록 경로의 멤버십 검사를 그대로 쓴다(내부 목록 경로를 쓰지 않는다)
- [ ] 필요한 인덱스는 실행계획으로 정한다(`notes (id) WHERE meeting_status = 'PAUSED'`는 I16이 만든다)
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

* 목록 필터 UI와 「종료하고 분석하기」 안내: I28
* 오래된 중지분의 일괄 종료·일회성 메일

## 완료 기준

- [ ] 필터를 건 목록이 중지된 노트만 낸다. 「더 보기」로 끝까지 가도 빠지는 중지 노트가 없다(테스트)
- [ ] 중지 기간이 중지 세션 기준으로 맞게 나온다. READY 만료만 있는 노트는 기산점이 이전 기록 세션이다(테스트)
- [ ] 멤버가 아닌 사용자는 이 필터로 다른 워크스페이스의 노트를 볼 수 없다(테스트)
- [ ] 필터 유무에 따른 목록 쿼리 수가 늘지 않는다(쿼리 로그 또는 테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

---

* 선행: 없음
* 후속: <issue id="9514db4d-b375-431a-b118-173c5243f2a9" href="https://linear.app/minswon/issue/APP-1313/노트-목록-중지됨-필터와-중지-기간-안내">APP-1313</issue> (PRO-67-I28)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`(중지 시각이 무엇인가), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`

Source: PRO-67-I27 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I27-server-paused-filter.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1310",
  "uuid": "39bb6670-f0ac-453c-82bb-19f17fc92ace",
  "title": "노트 목록 중지됨 필터와 중지 기간 (서버)",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1310/노트-목록-중지됨-필터와-중지-기간-서버",
  "gitBranchName": "feature/app-1310-노트-목록-중지됨-필터와-중지-기간-서버",
  "createdAt": "2026-10-21T15:41:30.562Z",
  "updatedAt": "2026-10-21T23:50:15.772Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:43.278Z",
  "startedAt": "2026-10-21T15:54:17.075Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:41:30.562Z",
      "endedAt": "2026-10-21T15:54:17.098Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:17.098Z",
      "endedAt": "2026-10-21T16:30:43.294Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:43.294Z",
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
    "blocks": [
      {
        "id": "APP-1313",
        "title": "노트 목록 「중지됨」 필터와 중지 기간 안내"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1307",
        "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그"
      },
      {
        "id": "APP-1347",
        "title": "노트 목록의 「전체 / 중지됨」 필터 칩을 걷는다"
      },
      {
        "id": "APP-1317",
        "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유"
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



#### 37a8c418-17cb-4b2f-b75d-421b8e28791e


```json
{
  "id": "37a8c418-17cb-4b2f-b75d-421b8e28791e",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:20.883Z",
  "updatedAt": "2026-10-21T16:30:20.847Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ccafb1ed (dev, PR #495). 운영 배포 전입니다.

사용자 결정(2026-10-22): 필터는 `PAUSED` 로 좁히지 않고 회의 상태 값 전체를 받는 구현을 유지합니다.
안 된 것: 실행계획(EXPLAIN) 확인.
```


#### 933705d8-0372-4eb4-99f5-10fa96b049c6


```json
{
  "id": "933705d8-0372-4eb4-99f5-10fa96b049c6",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:46.158Z",
  "updatedAt": "2026-10-21T16:26:46.070Z",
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
PR을 열었습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/495

**된 것**
- `GET /v1/workspaces/{workspaceId}/notes`·`GET /v1/projects/{projectId}/notes`에 `meetingStatus` 쿼리. 페이지를 자르기 전 DB where 에서 거르고 정렬·커서는 그대로입니다
- 목록 항목 `pausedAt`(PAUSED 노트만, 녹음이 시작된 마지막 세션의 `ended_at`). 기존 녹음 지표 배치 조회에서 계산해 쿼리 수가 늘지 않습니다(Hibernate statement 수로 확인)
- 커서 끝까지 빠짐 없음, READY 만료 무시, 비멤버 404 — IT·ApiTest·DocsTest

**설계와 달라진 것(③)**
- contract.md 에 필드 이름이 없어 `pausedAt`으로 정했습니다
- 필터는 `PAUSED` 전용이 아니라 `MeetingStatus` 전체 값을 받는 같음 비교입니다(없는 값은 400). PAUSED만 받아야 하면 말씀해 주세요

**안 된 것**
- 실행계획(EXPLAIN) 확인. 인덱스는 APP-1307의 `idx_notes_paused`를 쓰고 새로 만들지 않았습니다
- docs 미러는 브랜치 `docs/pro-67/a1-server`에 반영해 두었고 아직 커밋 전입니다
```


#### 722d09b5-7f33-4363-91fd-dde0a4418b27


```json
{
  "id": "722d09b5-7f33-4363-91fd-dde0a4418b27",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:38.558Z",
  "updatedAt": "2026-10-21T15:54:38.522Z",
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

- 사용자용 노트 목록 조회(Dao·Querydsl)에서 페이지를 자르는 위치를 먼저 확인하고, `meetingStatus=PAUSED` 필터를 페이지 전에 겁니다.
- 중지 시각(마지막 기록 세션의 `ended_at`)은 페이지 노트만 한 번에 조회해 응답에 붙입니다. 쿼리 수가 늘지 않는지 테스트로 봅니다.
- `notes (id) WHERE meeting_status = 'PAUSED'` 인덱스는 APP-1307이 같은 브랜치에서 만듭니다. 트랙 A-1 서버 이슈들과 PR 하나로 모읍니다.
```

# APP-1328 — 수신거부 화면이 자동 종료 실행 여부를 몰라 안내 줄을 못 띄우고, 자동 종료된 회의 재개 거절이 일반 종료 문구로 나감

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1328](https://linear.app/minswon/issue/APP-1328/수신거부-화면이-자동-종료-실행-여부를-몰라-안내-줄을-못-띄우고-자동-종료된-회의-재개-거절이-일반-종료-문구로-나감). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
PRO-67 후속 두 건입니다.

## 1. 수신거부 확인 화면의 자동 종료 안내 줄

* 현상: `GET /v1/mail/unsubscribe?t=` 응답에 자동 종료가 실제로 돌고 있는지가 없어, web `/unsubscribe` 확인 화면은 「메일을 꺼도 중지된 회의는 일정대로 자동 종료됩니다.」 줄을 상수 `AUTO_END_ANNOUNCED=false` 로 막아 두었습니다.
* 할 일: 응답에 불리언 `autoEndActive`(자동 종료 실행 DB 플래그 켜짐 + dry-run 아님)를 더하고, web 이 그 값으로 줄을 보입니다.

## 2. 자동 종료된 회의의 재개·녹음 시작 거절 문구

* 현상: 자동 종료(종료 주체 SYSTEM, 사유 PAUSE_TIMEOUT)된 회의에 녹음 시작·재개를 요청해도 일반 종료와 같은 409 `MEETING_ALREADY_ENDED`「이미 종료된 회의입니다.」가 나갑니다. 사용자가 직접 끝내지 않은 회의라 왜 막히는지 알 수 없습니다.
* 할 일: 자동 종료인 경우 오류 코드를 나눠(rule exception-handling: 클라이언트가 다르게 안내해야 하면 나눈다) 실무 문구(한·영)로 내고, web 은 서버 문구를 그대로 띄웁니다.

## 범위 밖

* 배포.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1328",
  "uuid": "98038d7c-f95d-4c38-b3a6-f4c7e6f5fcda",
  "title": "수신거부 화면이 자동 종료 실행 여부를 몰라 안내 줄을 못 띄우고, 자동 종료된 회의 재개 거절이 일반 종료 문구로 나감",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1328/수신거부-화면이-자동-종료-실행-여부를-몰라-안내-줄을-못-띄우고-자동-종료된-회의-재개-거절이-일반-종료-문구로-나감",
  "gitBranchName": "feature/app-1328-수신거부-화면이-자동-종료-실행-여부를-몰라-안내",
  "createdAt": "2026-10-21T18:44:11.601Z",
  "updatedAt": "2026-10-21T18:59:33.070Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:59:33.040Z",
  "startedAt": "2026-10-21T18:44:11.735Z",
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
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "ddd4e15a-cd05-4ffb-99c8-78b8b7082d7c",
      "title": "[APP-1328] 수신거부 응답에 자동 종료 실행 여부, 자동 종료된 회의 녹음 재개 거절 코드 분리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/502"
    },
    {
      "id": "99495b3a-d7bd-4796-a515-49ba1c125409",
      "title": "[APP-1328] server 계약 미러 — 수신거부 응답 autoEndActive, 녹음 시작 409 MEETING_AUTO_ENDED",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/259"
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
      "startedAt": "2026-10-21T18:44:11.601Z",
      "endedAt": "2026-10-21T18:59:33.063Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:59:33.063Z",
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
    "relatedTo": [],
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



#### 2449757b-c068-4421-b278-964992588ace


```json
{
  "id": "2449757b-c068-4421-b278-964992588ace",
  "attachments": [],
  "createdAt": "2026-10-21T18:59:42.344Z",
  "updatedAt": "2026-10-21T18:59:42.208Z",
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
머지: server https://github.com/team-minswon/heymoa-server/commit/87fa659b (PR #502), docs 미러 #259, web 로컬 dev `93a5da1f`(push 대기). 운영 배포 전입니다.

**된 것**
- 수신거부 GET·POST 응답 `autoEndActive`(자동 종료 실행 플래그 켜짐 && dry-run 아님). web `/unsubscribe` 는 이 값이 참일 때만 자동 종료 고지 줄을 보입니다
- 자동 종료된 회의의 녹음 시작·재개는 409 `MEETING_AUTO_ENDED` 「회의가 자동으로 종료되어 이어서 녹음할 수 없습니다.」(사람이 끝낸 회의는 기존 `MEETING_ALREADY_ENDED`)

**안 된 것**
- 녹음 중 재부착 거절(`MEETING_ENDED`)은 나누지 않았습니다(녹음이 열려 있으면 자동 종료가 보류됨)

**설계와 달라진 것**
- 없습니다
```


#### 23020715-4262-443d-acb8-9fe413c8eaf2


```json
{
  "id": "23020715-4262-443d-acb8-9fe413c8eaf2",
  "attachments": [],
  "createdAt": "2026-10-21T18:59:00.806Z",
  "updatedAt": "2026-10-21T18:59:00.758Z",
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
진행 상황입니다. 이슈는 server PR 병합 전이라 In Progress 로 둡니다.

**server** — PR https://github.com/team-minswon/heymoa-server/pull/502 (미병합, 커밋 `1c214fdaa`)
- `GET·POST /v1/mail/unsubscribe` 응답 `autoEndActive`(실행 플래그 켜짐 && dry-run 아님). `shared` 포트 `MeetingAutoEndSwitch` → `FollowupFlagsHandler`
- 녹음 시작·재개가 자동 종료된 회의면 409 `MEETING_AUTO_ENDED`「회의가 자동으로 종료되어 이어서 녹음할 수 없습니다.」/ "This meeting was ended automatically, so recording can't be resumed."
- `./gradlew spotlessCheck build` 통과, `clean openapi3` 151경로(변화 없음)

**docs 미러** — https://github.com/team-minswon/docs/pull/259 (`750d4456`, 미병합). 순서는 이 PR 먼저 → server PR

**web** — 로컬 `dev` `93a5da1f`(push 안 함). 확인 화면 안내 줄을 `autoEndActive` 로, 녹음 거절은 서버 문구 그대로 + 노트 생애주기 재조회. 게이트 4종 통과, e2e 전체 204 통과·3 실패 → `--workers=1` 재실행에서 `meeting-review.spec.ts:147` 통과, `download.spec.ts:121` 이 한 번 더 흔들렸다가 단독 재실행 통과(이 변경과 무관한 병렬 흔들림)

**설계와 달라진 것**
- 실시간 부착 거절(`MEETING_ENDED`)은 나누지 않았습니다 — 자동 종료는 열린 세션이 있으면 보류하므로 부착 중에 자동 종료되지 않습니다.
- 응답 필드는 GET 뿐 아니라 같은 DTO 를 쓰는 POST 에도 실립니다.

**안 된 것**: 병합·배포(지시대로 하지 않음).
```


#### 718e5887-edb0-4d41-833d-70d7d100d2a5


```json
{
  "id": "718e5887-edb0-4d41-833d-70d7d100d2a5",
  "attachments": [],
  "createdAt": "2026-10-21T18:47:06.586Z",
  "updatedAt": "2026-10-21T18:47:06.561Z",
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
착수합니다. server `feature/app-1328-autoend-unsubscribe-resume`(origin/dev 598bcf2), web 은 로컬 dev 위 이슈 브랜치입니다.

1. server: `GET /v1/mail/unsubscribe` 응답에 `autoEndActive`(실행 DB 플래그 켜짐 && dry-run 아님). 수신거부(notification)가 노트 도메인을 거꾸로 import 하지 않게 `shared` 포트 `MeetingAutoEndSwitch` 로 읽고, 구현은 `FollowupFlagsHandler` 입니다. POST 응답도 같은 DTO 라 같이 실립니다.
2. server: 녹음 시작·재개(`POST .../transcription-sessions`)가 자동 종료된 회의(최근 후속 행 `auto_end_status=ENDED`, 노트 응답 `endedBy=SYSTEM` 과 같은 판정)면 새 409 `MEETING_AUTO_ENDED`「회의가 자동으로 종료되어 이어서 녹음할 수 없습니다.」로 가릅니다. 사람이 끝낸 회의는 그대로 `MEETING_ALREADY_ENDED` 입니다.
3. `clean openapi3` → docs 미러 PR → web 계약 반영·`pnpm orval` → `/unsubscribe` 안내 줄을 응답 값으로, 녹음 거절 문구는 `errorMessageOf` 로 서버 문구 그대로.
```

# APP-1359 — 로그 리뷰 확인된 중간 15건 — 반복 억제 · 커밋 뒤 계측 · 상관 키 · 누락 지표

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1359](https://linear.app/minswon/issue/APP-1359/로그-리뷰-확인된-중간-15건-반복-억제-커밋-뒤-계측-상관-키-누락-지표). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

PRO-67 서버 변경(ccafb1edb^..e8110d104)의 로그·계측 리뷰(codex)에서 중간 18건 중 코드로 확인된 15건을 고칩니다. 오판 3건(#13 수신거부 Valkey 경계 로그, #14 힌트 발행 성공 INFO, #16 OAuth 스택 제거)은 하지 않습니다. 높음 2건(SES 거절 cause 유출, 수신거부 토큰 트레이스 필터 순서)은 별도 이슈에서 먼저 고칩니다.

## 할 일 (15건)

- [ ] #3 행별 실패 WARN 이 스케줄러 반복 억제를 우회 — `QueuePausedMeetingMailsService`·`AutoEndPausedMeetingService`
- [ ] #4 커밋 실패에도 접수·종료 완료 로그·카운터가 남음 — 커밋 뒤 계측
- [ ] #5 `ScanPausedMeetingFollowupsService` 중간 실패 시 이미 커밋된 생성·닫힘이 계측에서 빠짐
- [ ] #6 리마인더 마감 때 `not_announced` 자동 종료 건너뜀이 로그·`auto_end.skipped` 를 거치지 않음
- [ ] #7 접수된 채(`reminder_queued_at`) 오래 남은 리마인더 행 수 게이지 없음
- [ ] #8 후속 행(`followupId`·`noteId`)과 아웃박스 `eventId` 를 잇는 로그 없음, 소비자가 `eventId` 를 버림
- [ ] #9 알림 생성 로그에 `notificationId` 없음, 수신자 키 `targetUserId`
- [ ] #10 이벤트 스트림 연결 등록·종료 로그에 `connectionId` 없음
- [ ] #11 SSE `send()` 가 직렬화 오류도 `client_gone` 으로 접음
- [ ] #12 알림 설정 변경·초기화·모두 읽음 상태 전이 로그 없음
- [ ] #15 `RequestAnalysisReadyNotificationOnReviewable` 가 모든 예외를 WARN 으로 버림
- [ ] #17 SES 실패 하나가 sender·소비자·SQS 처리기에서 여러 번 기록됨 — sender 한 곳으로
- [ ] #18 결과·공유 메일의 `sesMessageId` 를 `recipientId` 와 연결할 수 없음
- [ ] #19 힌트 파싱 실패·빈 이름 버림이 `events.hint.dropped` 에 잡히지 않음
- [ ] #20 시험 모드가 후보마다 요청자 해소 INFO 를 남겨 요약 억제를 우회

## 완료 기준

* 항목마다 로그 캡처·지표 단언 시험(가능한 범위)
* `harness/rules/logging.md` 키·어휘·레벨, 대시보드·알림 의존 문구 유지
* `./gradlew spotlessCheck build` 통과, PR 하나
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1359",
  "uuid": "55a741ee-158e-4973-8228-9971185e75e9",
  "title": "로그 리뷰 확인된 중간 15건 — 반복 억제 · 커밋 뒤 계측 · 상관 키 · 누락 지표",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1359/로그-리뷰-확인된-중간-15건-반복-억제-커밋-뒤-계측-상관-키-누락-지표",
  "gitBranchName": "feature/app-1359-로그-리뷰-확인된-중간-15건-반복-억제-커밋-뒤-계측",
  "createdAt": "2026-10-22T05:17:24.685Z",
  "updatedAt": "2026-10-22T06:19:09.748Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T06:00:54.082Z",
  "startedAt": "2026-10-22T05:17:24.928Z",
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
  "attachments": [
    {
      "id": "855baf64-fee0-48a5-8126-d4715e39dc3d",
      "title": "[APP-1359] 로그 리뷰 확인된 중간 15건 — 반복 억제 · 커밋 뒤 계측 · 상관 키 · 누락 지표",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/514"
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
      "startedAt": "2026-10-22T05:17:24.685Z",
      "endedAt": "2026-10-22T06:00:54.112Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T06:00:54.112Z",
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
        "id": "APP-1360",
        "title": "SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다"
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



#### 4c129578-d813-4c6c-b4c7-6b6e5561b526


```json
{
  "id": "4c129578-d813-4c6c-b4c7-6b6e5561b526",
  "attachments": [],
  "createdAt": "2026-10-22T06:19:09.808Z",
  "updatedAt": "2026-10-22T06:19:09.748Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/c462f76e (PR #514). 운영 배포 완료(td:130, gorae CI·배포). `USER_EVENT_STREAM_ENABLED=true`·`MEETING_FOLLOWUP_DRY_RUN=false` 유지 확인. 확인된 중간 15건 모두 반영(오판 #13·#14·#16 제외).
```


#### eb619872-741e-41f1-a8f6-67d2542e8398


```json
{
  "id": "eb619872-741e-41f1-a8f6-67d2542e8398",
  "attachments": [],
  "createdAt": "2026-10-22T06:00:22.470Z",
  "updatedAt": "2026-10-22T06:00:22.142Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/514 (병합·배포 전)

- 15건을 커밋 4개(중지 회의 후속 · 메일 · 알림 · 이벤트 스트림)와 기준선 커밋 1개로 고쳤습니다. 항목별 전후·파일:줄은 PR 본문에 있습니다.
- #513(APP-1360) 병합 뒤 origin/dev 로 rebase 했습니다. 소비자 `logSendFailure` 는 이 PR 이 함수째 지워 sender 한 곳만 남기므로, #513 이 더한 소비자 거절 줄도 사라지고 `InvitationEmailConsumerIT` 의 그 시험을 「소비자는 줄을 남기지 않고 다시 던진다」로 바꿨습니다.
- `./gradlew spotlessCheck build` 로컬 통과(시험 4021개, 실패 0), CI `Build and format` 통과.
- 레벨 변경: 검토 결과 준비 알림 요청 실패 WARN → ERROR. 새 ERROR 줄 둘(`이벤트 스트림 전송 실패`, `이메일 본문 생성 실패`).
```


#### b75fe522-1d5e-4b55-8210-f06ea64b395a


```json
{
  "id": "b75fe522-1d5e-4b55-8210-f06ea64b395a",
  "attachments": [],
  "createdAt": "2026-10-22T05:17:28.738Z",
  "updatedAt": "2026-10-22T05:17:28.722Z",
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
착수합니다. origin/dev(e8110d104) 기준 워크트리 `feature/app-1359-log-review-medium` 에서 항목 묶음별 커밋으로 진행하고 PR 하나를 엽니다. 병합·배포는 별도로 합니다. 높음 2건 수정 PR 과 겹치는 파일(소비자 `when` 거절 분기 등)은 그 PR 병합 뒤 rebase 합니다.
```

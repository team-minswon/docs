# APP-1336 — 운영 태스크 정의에 중지 회의 후속 시험 모드(dry-run)가 켜져 있어 리마인더 메일이 나가지 않는다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1336/운영-태스크-정의에-중지-회의-후속-시험-모드dry-run가-켜져-있어-리마인더-메일이-나가지-않는다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`MeetingFollowupProperties.dryRun` 기본값이 참이고 운영 `deploy/ecs/taskdef.json` 에 값이 없어, DB 운영 플래그(`reminder_produce`·`reminder_consume`)를 켜도 스캔은 시험 계산만 하고 접수·소비는 멈춰 있다. 사용자 결정(2026-10-22): 「리마인더만 먼저」 — 시험 모드 결과 확인 뒤 리마인더 메일을 켜고, 자동 종료 실행(`auto_end_execute`)은 켜지 않는다.

시험 모드 결과(2026-10-22 08:36 KST, `reminder_produce` 만 켠 채 dry-run): candidateCount=1, userCount=1, excluded=before_eligible_since:7·low_utterances:4, mailsPerUserDay=1:1, requesterNotMemberCount=0.

## 하는 것

- [ ] `deploy/ecs/taskdef.json` environment 에 `MEETING_FOLLOWUP_DRY_RUN=false` 를 더한다(relaxed binding 으로 `meeting-followup.dry-run`)
- [ ] 배포(롤링 완료) 뒤 DB 플래그 `reminder_consume` 를 켠다. `auto_end_execute` 는 행을 만들지 않고 꺼진 채(기본값) 둔다

## 안전성

* dry-run 을 꺼도 DB 플래그가 꺼져 있으면 스캔·접수·소비·자동 종료 모두 아무것도 안 한다(`ScanPausedMeetingFollowupsService`·`QueuePausedMeetingMailsService`·`SendPausedMeetingMailService`·`AutoEndPausedMeetingService` 가 틱마다 플래그를 먼저 읽음)
* 끄기 수단은 DB 플래그다(rollout.md)

## 완료 기준

- [ ] 운영 롤아웃 COMPLETED·ERROR 0
- [ ] 플래그 켠 뒤 후속 행 생성·접수·발송 로그 확인
```

### Linear 댓글 원문

#### 댓글 cc0a1bac-f52c-4318-9b74-738d16101813

```json
{
  "id": "cc0a1bac-f52c-4318-9b74-738d16101813",
  "attachments": [],
  "createdAt": "2026-10-22T00:05:54.996Z",
  "updatedAt": "2026-10-22T00:05:54.943Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/504 (squash `7254c4c2`)

**된 것**
- 운영 배포 td:122(`7254c4c2`), 롤아웃 COMPLETED·실패 태스크 0·두 태스크 HEALTHY·ERROR 로그 0. 이전 운영 `e4f335a0` 와의 차이는 이 커밋 하나
- DB 플래그(10-22 08:59:50 KST, lab 경유): `reminder_consume`=true → `reminder_produce`=true. `auto_end_execute` 는 행 없음(기본 꺼짐) 그대로
- 첫 틱(09:00:19): `eligible_since`=2026-10-19 00:00 UTC 를 서버가 한 번 씀(켠 시각 −3영업일). 후속 행 1개 생성 → 리마인더 1통 접수 → 발송 완료(`announced=false`, 자동 종료 예정 줄 없음). SES 이벤트 Send 1·Delivery 1, 반송·불만·거절 0, outbound DLQ 0

**안 된 것**
- 운영 채널 한 줄 기록(rollout.md 절차)은 사람 몫으로 남김
- rollout.md 의 「내부 워크스페이스」 단계는 허용 목록 없이(전체) 켰다 — 사용자 결정 「리마인더만 먼저」에 따른 것, 대상은 실측 1건

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1336",
  "uuid": "2c384097-aead-47b3-8df7-ac2dc199b7b0",
  "title": "운영 태스크 정의에 중지 회의 후속 시험 모드(dry-run)가 켜져 있어 리마인더 메일이 나가지 않는다",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1336/운영-태스크-정의에-중지-회의-후속-시험-모드dry-run가-켜져-있어-리마인더-메일이-나가지-않는다",
  "gitBranchName": "feature/app-1336-운영-태스크-정의에-중지-회의-후속",
  "createdAt": "2026-10-21T23:37:15.532Z",
  "updatedAt": "2026-10-22T00:05:54.943Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T23:46:48.206Z",
  "startedAt": "2026-10-21T23:37:15.615Z",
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
      "id": "5df969ed-013f-465d-a790-6df55ed46cba",
      "title": "[APP-1336] 운영 태스크 정의에서 중지 회의 후속 시험 모드를 끈다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/504"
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
      "startedAt": "2026-10-21T23:37:15.532Z",
      "endedAt": "2026-10-21T23:46:48.229Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T23:46:48.229Z",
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
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1336",
  "uuid": "2c384097-aead-47b3-8df7-ac2dc199b7b0",
  "title": "운영 태스크 정의에 중지 회의 후속 시험 모드(dry-run)가 켜져 있어 리마인더 메일이 나가지 않는다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:37:15.532Z",
  "updatedAt": "2026-10-22T00:05:54.943Z",
  "url": "https://linear.app/minswon/issue/APP-1336/운영-태스크-정의에-중지-회의-후속-시험-모드dry-run가-켜져-있어-리마인더-메일이-나가지-않는다"
}
```

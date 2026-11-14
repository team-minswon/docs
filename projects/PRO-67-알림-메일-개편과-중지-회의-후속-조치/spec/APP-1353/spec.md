# APP-1353 — 「모두 끄기」가 웹 알림만 끄는 것으로 읽히는데 메일까지 꺼진다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1353/모두-끄기가-웹-알림만-끄는-것으로-읽히는데-메일까지-꺼진다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상

알림 설정의 「선택 알림 모두 끄기」(`mute_all`)가 웹과 메일을 함께 가린다(<issue id="4449beeb-8ab1-44f0-93bd-69c0f66764dc" label="APP-1303" href="https://linear.app/minswon/issue/APP-1303/알림-설정-저장소와-정책-표-서버" />). 사용자는 「알림 끄기」를 웹(인앱) 알림으로 읽는다(2026-10-22 사용자: "알림 끄기라고 한다면 웹 알림으로 이해할 것 같은데. 인앱 알림으로 이름 변경하던가").

## 결정

두 스위치를 채널별로 서로 독립으로 둔다.

* 「인앱 알림 모두 끄기」 `mute_all` → 인앱(웹) 채널만
* 「메일 모두 끄기」 `mute_email` → 메일만

유효 설정

* 웹 = `필수 || (종류 웹 선택 && !mute_all)` (그대로)
* 메일 = `필수 || (종류 메일 선택 && !mute_email)` (`!mute_all` 제거)

## 할 일

* `NotificationPolicy.receives` 메일 식에서 `!muteAll` 제거. 발송 직전 확인(`PausedMeetingFollowupHandler`·`NotificationDispatcher`)은 모두 이 식을 거친다
* 저장 열 `mute_all`·API 필드 `muteAll` 은 하위 호환을 위해 이름 유지, KDoc·계약 설명만 「인앱 알림 모두 끄기」로
* 유효 설정 표 시험 갱신 + 「인앱 끄기만 켜도 메일은 나간다」
* `clean openapi3` → docs 미러 PR(병합 금지), docs PRO-67 I08·I10·userflow·erd 문장 정리
* 운영 `notification_settings` 의 `mute_all = true` 행 수 확인(읽기 전용) → PR 본문에 적기
```

### Linear 댓글 원문

#### 댓글 16ad3d78-8ebc-43f5-8169-e1ad41cce082

```json
{
  "id": "16ad3d78-8ebc-43f5-8169-e1ad41cce082",
  "attachments": [],
  "createdAt": "2026-10-22T03:30:41.938Z",
  "updatedAt": "2026-10-22T03:30:41.910Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/351807a8 (PR #510), 미러 docs#266. 운영 배포 완료(td:126, gorae self-hosted 러너로 CI·배포). 운영 `mute_all=true` 행 0건이라 메일 수신이 바뀌는 사용자 없음. web 표시(「인앱 알림 모두 끄기」·열 정렬)는 web 이슈로 진행 중.
```

#### 댓글 290d4e50-eeb5-40d1-869a-f4f54eb51d74

```json
{
  "id": "290d4e50-eeb5-40d1-869a-f4f54eb51d74",
  "attachments": [],
  "createdAt": "2026-10-22T03:06:21.954Z",
  "updatedAt": "2026-10-22T03:06:21.918Z",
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
PR 올렸습니다(병합·배포 안 함): https://github.com/team-minswon/heymoa-server/pull/510

- 메일 유효 설정 식에서 `!mute_all` 제거. 열·필드 이름 유지, 설명만 「인앱 알림 모두 끄기」로
- 계약 미러 docs#266(병합 보류), 문서 문장 정리 docs#265 병합
- 운영 읽기 전용 조회: `notification_settings` 1행, `mute_all = true` 0행 → 메일을 다시 받게 되는 사용자 없음
- 남은 것: web 스위치 이름·모달 문구·인앱 열만 흐리게(web 쪽)
```

#### 댓글 13f42c77-2d20-4703-b3d8-453b0d970f98

```json
{
  "id": "13f42c77-2d20-4703-b3d8-453b0d970f98",
  "attachments": [],
  "createdAt": "2026-10-22T02:47:43.871Z",
  "updatedAt": "2026-10-22T02:47:43.855Z",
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
착수합니다. 워크트리 `.worktrees/app-1353`(브랜치 `feature/app-1353-mute-all-in-app-only`).

1. `NotificationPolicy.receives` 메일 식에서 `!muteAll` 제거 — 웹 알림(`NotificationDispatcher`)·중지 회의 메일(`PausedMeetingFollowupHandler`)·설정 화면 `effective` 가 모두 이 한 곳을 거칩니다
2. 열·필드 이름은 그대로 두고 KDoc·계약 설명을 「인앱 알림 모두 끄기」로
3. 유효 설정 표 시험 갱신 → `clean openapi3` → docs 미러
4. 운영 `mute_all = true` 행 수(읽기 전용)를 PR 본문에
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1353",
  "uuid": "96a7bcd2-89a2-41c9-848a-5c4f492a8fad",
  "title": "「모두 끄기」가 웹 알림만 끄는 것으로 읽히는데 메일까지 꺼진다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1353/모두-끄기가-웹-알림만-끄는-것으로-읽히는데-메일까지-꺼진다",
  "gitBranchName": "feature/app-1353-「모두-끄기」가-웹-알림만-끄는-것으로",
  "createdAt": "2026-10-22T02:47:32.389Z",
  "updatedAt": "2026-10-22T03:30:41.910Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T02:56:43.188Z",
  "startedAt": "2026-10-22T02:47:32.503Z",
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
      "id": "55d20eae-d547-411f-90db-43e806b5548f",
      "title": "[APP-1353] 「모두 끄기」가 웹 알림만 끄는 것으로 읽히는데 메일까지 꺼진다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/510"
    },
    {
      "id": "022c3001-f3f2-4171-b9cd-71184744a10d",
      "title": "[APP-1353] 계약 미러: 알림 설정 muteAll 을 인앱 알림 모두 끄기로 설명 정정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/266"
    },
    {
      "id": "e641da5d-32ac-427a-8efe-664217cecc81",
      "title": "[APP-1353] PRO-67 「모두 끄기」를 인앱·메일 채널별 독립으로 정정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/265"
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
      "startedAt": "2026-10-22T02:47:32.389Z",
      "endedAt": "2026-10-22T02:56:43.205Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T02:56:43.205Z",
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
  "id": "APP-1353",
  "uuid": "96a7bcd2-89a2-41c9-848a-5c4f492a8fad",
  "title": "「모두 끄기」가 웹 알림만 끄는 것으로 읽히는데 메일까지 꺼진다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-22T02:47:32.389Z",
  "updatedAt": "2026-10-22T03:30:41.910Z",
  "url": "https://linear.app/minswon/issue/APP-1353/모두-끄기가-웹-알림만-끄는-것으로-읽히는데-메일까지-꺼진다"
}
```

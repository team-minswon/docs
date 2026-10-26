# APP-1330 — 초대 메일 본문에서 이름이 「워크스페이스」로 끝나면 「워크스페이스」가 두 번 나온다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1330](https://linear.app/minswon/issue/APP-1330/초대-메일-본문에서-이름이-워크스페이스로-끝나면-워크스페이스가-두-번-나온다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 문제

초대 메일 HTML·평문 본문이 「{이름} 워크스페이스에 초대했습니다」로 이름 뒤에 접미어를 붙인다. 이름이 「제품팀 워크스페이스」처럼 그 말로 끝나면 「제품팀 워크스페이스 워크스페이스에 초대했습니다」가 된다. 제목줄·미리보기 줄은 이미 접미어를 붙이지 않는다.

## 할 일

- [ ] 이름이 「워크스페이스」로 끝나면 접미어를 붙이지 않는다(HTML·평문)
- [ ] 제목줄·미리보기 줄은 그대로 접미어 없음을 확인
- [ ] 시험 추가
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1330",
  "uuid": "b504b04a-8538-4c35-8fe3-63dc85f68479",
  "title": "초대 메일 본문에서 이름이 「워크스페이스」로 끝나면 「워크스페이스」가 두 번 나온다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1330/초대-메일-본문에서-이름이-워크스페이스로-끝나면-워크스페이스가-두-번-나온다",
  "gitBranchName": "feature/app-1330-초대-메일-본문에서-이름이-「워크스페이스」로-끝나면",
  "createdAt": "2026-10-21T19:02:45.200Z",
  "updatedAt": "2026-10-22T04:17:02.686Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T19:12:23.925Z",
  "startedAt": "2026-10-21T19:02:45.323Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "c408f3a2-25a6-4893-93bb-423dba9d8a7e",
      "title": "[APP-1330] 초대 메일 본문에서 이름이 「워크스페이스」로 끝나면 단어가 두 번 나오는 문제",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/503"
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
      "startedAt": "2026-10-21T19:02:45.200Z",
      "endedAt": "2026-10-21T19:12:23.951Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T19:12:23.951Z",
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
        "id": "APP-1355",
        "title": "알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기"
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



#### 201351c2-37e1-4ab9-a021-9bfadd624e02


```json
{
  "id": "201351c2-37e1-4ab9-a021-9bfadd624e02",
  "attachments": [],
  "createdAt": "2026-10-21T19:12:53.647Z",
  "updatedAt": "2026-10-21T19:12:53.441Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/e4f335a0 (dev, PR #503). 같은 밤 운영 배포에 포함합니다.

**된 것**
- 이름이 「워크스페이스」로 끝나면 HTML·평문 본문에 접미어를 붙이지 않습니다(시험 3개)

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```


#### 477e12d2-429e-4013-8d1a-6b338efea938


```json
{
  "id": "477e12d2-429e-4013-8d1a-6b338efea938",
  "attachments": [],
  "createdAt": "2026-10-21T19:08:33.467Z",
  "updatedAt": "2026-10-21T19:08:33.422Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/503 (병합 전)

배포 직전 점검에서 발견해 바로 고쳤습니다. 파일 둘(`InvitationEmailContent.kt`·`invitation.html`)뿐이라 plan 없이 갔습니다.

**된 것**
- HTML·평문 본문이 이름이 「워크스페이스」로 끝나면 접미어를 생략합니다. 일반 이름의 출력은 그대로입니다. `./gradlew spotlessCheck build` 통과, 시험 3개 추가

**안 된 것**
- 병합·배포는 하지 않았습니다(감독 판단)

**설계와 달라진 것**
- 없습니다
```

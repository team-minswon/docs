# APP-1323 — 시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1323/시스템-메일-틀-왼쪽-정렬-버튼-아래-문장-자리-푸터-종류-설명과-순서-큰-제목-h1)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" label="APP-1304" href="https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전" /> 로 dev 에 들어간 공통 메일 틀(`templates/email/layout.html`·`MailLayout`)은 로고·버튼·푸터를 가운데로 고정하고, 본문 자리는 버튼 위 하나뿐이며, 푸터에 메일 종류를 설명할 자리가 없습니다. 10-22 메일 시안 합의안(정보 표가 있는 리마인더·자동 종료 안내)은 전부 왼쪽 정렬, 버튼 아래 muted 한 문장(「종료된 회의에는 이어서 녹음할 수 없습니다.」), 푸터 「종류 설명 ⏎ 회신 안내 ⏎ 링크」 순서를 씁니다. 지금 틀에 시안 본문을 얹으면 한 카드에 정렬 축이 둘이 되고 문장을 넣을 자리가 없습니다. 리마인더(<issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" />)와 자동 종료 안내(<issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" />)가 이 틀을 씁니다.

## 하는 것

- [ ] 로고·본문·버튼·푸터 전부 왼쪽 정렬. 로고·푸터 좌우 여백을 카드 테두리+안쪽 여백(33px)과 같은 선으로. 초대 메일 본문도 왼쪽으로(문구는 그대로)
- [ ] 버튼 아래 한 문장 자리 `afterAction`(선택). muted 13px 한 문장 고정 — 홍보 자리가 되지 않게 길이·문장 수를 코드에서 제한
- [ ] 푸터 종류 설명 자리 `footerKindNotice`(선택 메일). 순서: 선택 메일 「종류 설명 ⏎ 회신 안내 ⏎ 수신거부 링크」, 필수 메일 「필수 안내 ⏎ 회신 안내」. 평문 푸터도 같은 순서
- [ ] 큰 제목은 `<h1 style="margin:0">` 시스템 고딕 400 24px, 고정 `<br>` 없음(초대 메일 제목에 적용)

## 안 하는 것

* 메일 문구 변경. 리마인더·안내 문구는 docs 합의안 반영 뒤 <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" />·<issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" /> 이 씁니다. dev 푸터 상수(`REQUIRED_NOTICE`·`NO_REPLY_NOTICE`·`UNSUBSCRIBE_LABEL`)와 초대 메일 문구는 그대로
* 알림 설정 링크(트랙 B, I31)
* Outlook·다크 모드·줄바꿈·색 — 같은 PR 의 형제 이슈가 맡습니다

## 완료 기준

- [ ] 렌더된 HTML 에 `align="center"`·`text-align:center` 가 없다(시험)
- [ ] `afterAction` 이 있으면 버튼 뒤에 한 번 그려지고, 없으면 자리 자체가 없다. 줄바꿈·두 문장·긴 문장은 거절된다(시험)
- [ ] 선택 메일 푸터가 종류 설명 → 회신 안내 → 링크 순서이고 평문도 같다(시험)
- [ ] 초대 메일 제목이 `<h1>` 이고 `<br>` 이 없다(시험)
- [ ] `./gradlew spotlessCheck build` 통과

---

* 선행: <issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" label="APP-1304" href="https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전" />(완료)
* 후속: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" />, <issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" />
* 근거: 10-22 메일 시안 검토 M-3·M-L1·M-L2·M-L7·M-6·M-16, 합의안 6절 V1·V2·V3·V9
```

### Linear 댓글 원문

#### 댓글 7fb9f33c-c00e-4382-8bab-c9bd29e37d29

```json
{
  "id": "7fb9f33c-c00e-4382-8bab-c9bd29e37d29",
  "attachments": [],
  "createdAt": "2026-10-21T17:18:29.186Z",
  "updatedAt": "2026-10-21T17:18:29.144Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/8d7b9929 (dev, PR #497). 운영 배포 전입니다.

**된 것**
- 왼쪽 정렬(초대 메일 포함), 버튼 아래 한 문장 자리(`afterAction`, 60자·한 문장 검사), 푸터 종류 설명 자리와 순서(종류 설명 → 회신 안내 → 수신거부), 큰 제목 h1
- `MailLayoutTest`·`InvitationEmailContentTest` 통과, Chromium 600·360·320 렌더 확인

**안 된 것**
- 실제 메일 앱(Outlook Windows·Gmail 앱·Apple Mail) 확인은 리마인더(APP-1315) 켜기 전에 사람이 합니다
- 배포되면 지금 나가는 초대 메일도 왼쪽 정렬로 바뀝니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 c1d97bf1-620d-411c-8033-2ad8318d3553

```json
{
  "id": "c1d97bf1-620d-411c-8033-2ad8318d3553",
  "attachments": [],
  "createdAt": "2026-10-21T17:14:03.762Z",
  "updatedAt": "2026-10-21T17:14:03.720Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/497 (APP-1324 와 함께, 병합 전)

- 커밋 d87e5adfa: 왼쪽 정렬(로고·푸터 33px), `afterAction`·`MailFooter.Optional.kindNotice`(60자 이하 한 문장만), 푸터 순서 종류 설명 → 회신 안내 → 링크(평문도), 초대 제목 `<h1>`
- 문구는 그대로입니다
- `spotlessCheck build` 통과, Chromium 600·360·320 에서 세 블록 왼쪽 끝이 같은 선
```

#### 댓글 d2ad3a97-2459-44be-bb8c-c94167847e7f

```json
{
  "id": "d2ad3a97-2459-44be-bb8c-c94167847e7f",
  "attachments": [],
  "createdAt": "2026-10-21T17:01:13.607Z",
  "updatedAt": "2026-10-21T17:01:13.586Z",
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
착수합니다. APP-1324 와 한 브랜치(`feature/app-1323-mail-layout-followups`)·PR 하나로 갑니다.

1. `layout.html` 의 `align="center"` 세 곳을 왼쪽으로 바꾸고 로고·푸터 여백을 카드 글줄(33px)에 맞춥니다
2. `MailLayout.context` 에 `afterAction`(한 문장 검증)과 `MailFooter.Optional.kindNotice` 를 더하고 푸터 순서·평문 푸터를 같이 바꿉니다
3. 초대 메일 본문을 왼쪽·`<h1>` 으로 옮기고(문구 유지) `MailLayoutTest`·`InvitationEmailContentTest` 를 갱신합니다

문구는 바꾸지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1323",
  "uuid": "2c71d998-c283-4156-a856-d6075ae3dd4b",
  "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1323/시스템-메일-틀-왼쪽-정렬-버튼-아래-문장-자리-푸터-종류-설명과-순서-큰-제목-h1",
  "gitBranchName": "feature/app-1323-시스템-메일-틀-왼쪽-정렬-버튼-아래",
  "createdAt": "2026-10-21T17:00:51.147Z",
  "updatedAt": "2026-10-21T18:29:53.299Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T17:18:21.640Z",
  "startedAt": "2026-10-21T17:01:10.485Z",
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
      "id": "0e408559-06c1-4f25-ae0d-327975a52002",
      "title": "[APP-1323·1324] 시스템 메일 틀 — 왼쪽 정렬·버튼 아래 문장·푸터 순서, Outlook·다크·줄바꿈 대응",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/497"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T17:00:51.147Z",
      "endedAt": "2026-10-21T17:01:10.529Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:01:10.529Z",
      "endedAt": "2026-10-21T17:18:21.675Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T17:18:21.675Z",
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
        "id": "APP-1324",
        "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1323",
  "uuid": "2c71d998-c283-4156-a856-d6075ae3dd4b",
  "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T17:00:51.147Z",
  "updatedAt": "2026-10-21T18:29:53.299Z",
  "url": "https://linear.app/minswon/issue/APP-1323/시스템-메일-틀-왼쪽-정렬-버튼-아래-문장-자리-푸터-종류-설명과-순서-큰-제목-h1"
}
```

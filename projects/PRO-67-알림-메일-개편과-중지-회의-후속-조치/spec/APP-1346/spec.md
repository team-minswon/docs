# APP-1346 — 선택 메일 푸터의 알림 설정 링크

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1346](https://linear.app/minswon/issue/APP-1346/선택-메일-푸터의-알림-설정-링크). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

트랙 A의 선택 메일(리마인더, 자동 종료 안내) 푸터에는 수신거부 링크만 있다. 알림 설정 탭은 트랙 B의 I10이 만든다. 이 이슈가 끝나면 선택 메일 푸터에 「알림 설정」 링크가 더해져 로그인 뒤 설정 탭으로 간다.

## 하는 것

- [ ] 공통 레이아웃(I11)의 선택 메일 푸터에 「알림 설정」 링크를 더한다. 링크는 web의 리다이렉트 라우트(I10)를 가리키며 UTM을 붙이고 노트 id·이메일은 싣지 않는다
- [ ] 필수 메일(초대)에는 더하지 않는다

## 안 하는 것

* 리다이렉트 라우트와 설정 탭: I10. 수신거부: I13

## 완료 기준

- [ ] 선택 메일 본문 스냅샷에 수신거부와 알림 설정 링크가 모두 있고 필수 메일에는 없다(테스트)
- [ ] 링크에 노트 id·이메일 값이 없다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="dc630e71-10e8-4257-9e39-191c5eb3efdb" href="https://linear.app/minswon/issue/APP-1341/설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트">APP-1341</issue> (PRO-67-I10), <issue id="1261cd25-bd9b-4087-a28f-bb06ee87e498" href="https://linear.app/minswon/issue/APP-1304/메일-공통-레이아웃-푸터-heymoa-제목-utm과-초대-메일-이전">APP-1304</issue> (PRO-67-I11)
* 후속: 없음
* 트랙(마일스톤): B · 알림 개편
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(알림 설정)

Source: PRO-67-I31 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I31-server-mail-footer-settings-link.md` @ `1b02d393`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1346",
  "uuid": "33061196-c610-4973-bf12-ba389e40e8ec",
  "title": "선택 메일 푸터의 알림 설정 링크",
  "projectMilestone": {
    "id": "e9e80485-0796-4c78-80c9-9a327c562cb1",
    "name": "B · 알림 개편"
  },
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1346/선택-메일-푸터의-알림-설정-링크",
  "gitBranchName": "feature/app-1346-선택-메일-푸터의-알림-설정-링크",
  "createdAt": "2026-10-21T23:40:09.054Z",
  "updatedAt": "2026-10-22T01:35:22.316Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:32:22.010Z",
  "startedAt": "2026-10-22T01:04:35.050Z",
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
      "id": "71ab3e57-6fec-4dc5-a111-1c800e1994de",
      "title": "[APP-1346] 선택 메일 푸터의 알림 설정 링크",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/507"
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
      "startedAt": "2026-10-21T23:40:09.054Z",
      "endedAt": "2026-10-22T01:04:35.075Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T01:04:35.075Z",
      "endedAt": "2026-10-22T01:32:22.033Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:32:22.033Z",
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
        "id": "APP-1304",
        "title": "메일 공통 레이아웃 — 푸터 · `[HeyMoa]` 제목 · UTM과 초대 메일 이전"
      },
      {
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      }
    ],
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



#### b04b749e-a5aa-46bd-a28d-97aad8a263dc


```json
{
  "id": "b04b749e-a5aa-46bd-a28d-97aad8a263dc",
  "attachments": [],
  "createdAt": "2026-10-22T01:35:22.341Z",
  "updatedAt": "2026-10-22T01:35:22.316Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/3069ff3f (dev, PR #507). 운영 배포는 다음 server 배포에 함께 나갑니다(B·C 묶음).
```


#### 53817211-c265-4e27-9dec-e8eee656bf4a


```json
{
  "id": "53817211-c265-4e27-9dec-e8eee656bf4a",
  "attachments": [],
  "createdAt": "2026-10-22T01:31:33.580Z",
  "updatedAt": "2026-10-22T01:31:33.556Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/507 (병합·배포 전)

**된 것**
- 리마인더·자동 종료 안내의 HTML·평문 푸터에 「알림 설정」 링크를 수신거부 앞에 더했습니다. 대상은 web 리다이렉트 라우트 `/settings/notifications` + 고정 UTM, 노트 id·이메일 없음
- 초대·회의 결과·회의록 공유 메일에는 없습니다
- `./gradlew spotlessCheck build` 통과, `MailPreviewExport` 산출물에서 새 푸터 확인

**안 된 것**
- 병합·배포는 하지 않았습니다

**설계와 달라진 것**
- 없습니다
```


#### 698e49f1-2173-4625-8fa2-7ef4ca3adf4b


```json
{
  "id": "698e49f1-2173-4625-8fa2-7ef4ca3adf4b",
  "attachments": [],
  "createdAt": "2026-10-22T01:04:41.988Z",
  "updatedAt": "2026-10-22T01:04:41.942Z",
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
착수합니다. 선행 APP-1341·APP-1304 Done 확인. origin/dev `b2758673` 에서 `feature/app-1346-mail-footer-settings-link` 로 작업합니다(병합·배포는 별도).
```


#### 53d86d86-0191-4d91-91f9-1625ea80e0b7


```json
{
  "id": "53d86d86-0191-4d91-91f9-1625ea80e0b7",
  "attachments": [],
  "createdAt": "2026-10-22T00:46:43.604Z",
  "updatedAt": "2026-10-22T00:46:43.575Z",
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
이번 트랙 B server 묶음(heymoa-server#506)에서 착수하지 않았습니다. 선행 APP-1341(web 설정 탭과 `/settings/notifications` 리다이렉트 라우트)이 Backlog 라, 링크가 가리킬 화면이 아직 없습니다. APP-1341 이 나간 뒤 별도로 진행합니다.
```

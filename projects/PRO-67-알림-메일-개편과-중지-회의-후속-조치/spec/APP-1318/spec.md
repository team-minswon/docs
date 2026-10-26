# APP-1318 — 자동 종료 안내 메일

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1318](https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

자동 종료는 사용자가 앱에 없는 사이에 일어난다. 이 이슈가 끝나면 시스템이 회의를 종료한 날 리마인더와 같은 사람에게 안내 메일 한 통이 간다: 「마지막 중지 후 3영업일이 지나 아래 회의를 자동으로 종료하고 분석을 시작했습니다.」. 분석이 검토 가능해지면 웹 알림이 따로 간다(트랙 B). 새 메일 종류 하나가 생긴다.

## 하는 것

- [ ] 메일 종류 `MEETING_AUTO_END_NOTICE`, 본문(공통 레이아웃 I11), 아웃박스 이벤트 종류, 소비자를 더한다. 정책 표(I08)의 `MEETING_AUTO_ENDED`가 리마인더와 같은 설정 항목을 공유하므로 사용자가 끄면 둘 다 나가지 않는다. 버튼은 「회의 열기」 하나이고 UTM이 붙는다. 제목에 회의 제목을 넣는다(문안은 spec). 재방문 권유·효익 문구는 넣지 않는다
- [ ] 수신자는 리마인더와 같은 사람(행의 `recipient_user_id`)이다. 접수 서비스(틱)는 DB 플래그(리마인더 소비와 같은 소비 플래그 또는 별도, spec)를 읽고 종료가 끝나 안내 열이 `PENDING`인 행을 가장 오래 기다린 순서로 접수한다
- [ ] 소비자는 리마인더와 같은 재확인을 한다: 수신자의 이메일과 그 워크스페이스의 현재 멤버 여부, 사용자 설정(수신거부 포함), 발송 허용 시간(밖이면 다음 영업일 10시로 이월), 하루 상한 예약. **하루 3통 상한은 리마인더와 같은 묶음으로 센다.** 상한 초과는 건너뛰지 않고 이월한다. 이메일 없음·수신거부·사용자 설정 끔·멤버 아님은 영구 사유로 마감한다
- [ ] **메일이 건너뛰어지거나 실패해도 자동 종료는 그대로다.** 안내 메일은 종료를 되돌리지도 막지도 않는다
- [ ] 성공하면 `SENT`(= SES 접수)를 기록하고 제품 사건 `meeting_auto_end_notice_sent`(`workspace_id`, `idle_days`)를 `ProductEventName`에 등록해 보낸다. 속성에 이메일·이름·제목·noteId가 없다
- [ ] SES 거절은 I17과 같이 받는 주소 탓과 요청·내용 탓으로 나눠 센다

## 안 하는 것

* 분석 완료 메일(분석이 검토 가능해지면 웹 알림이 간다: I22·I23)
* 자동 종료 실행: I18. 리마인더: I17
* 취소 링크나 되돌리기 버튼(자동 종료 취소는 두지 않는다)

## 완료 기준

- [ ] 자동 종료 뒤 안내 메일이 한 통만 접수되고 소비 시 재확인 항목(멤버 아님·설정 끔·수신거부·이메일 없음·허용 시간 밖·하루 상한 초과)이 각각 맞게 처리된다(테스트)
- [ ] 리마인더와 안내가 같은 사용자에게 같은 날 합쳐 하루 상한을 넘지 않는다(테스트). 초과분은 다음 영업일로 이월된다
- [ ] 수신거부 링크가 리마인더와 안내를 함께 끈다(테스트)
- [ ] 메일 건너뜀·실패가 자동 종료를 되돌리지 않는다(테스트)
- [ ] 본문에 재방문 권유·효익 문구가 없다(본문 테스트)
- [ ] 새 이벤트 종류를 옛 인스턴스가 받아 DLQ로 가지 않도록 롤링 배포 완료 뒤에 켠다는 점이 배포 점검표에 있다
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄">APP-1315</issue> (PRO-67-I17), <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" href="https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정">APP-1316</issue> (PRO-67-I18)
* 후속: 없음
* 트랙(마일스톤): A-2 · 중지 회의 자동 종료
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`(안내 메일), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/integration.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I30 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I30-server-auto-end-notice-mail.md` @ `98bd48cb`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1318",
  "uuid": "67517477-1a00-45fb-81f8-55a43abe7a7b",
  "title": "자동 종료 안내 메일",
  "projectMilestone": {
    "id": "58d3bb0d-4d09-462e-986d-773f3ae4095e",
    "name": "A-2 · 중지 회의 자동 종료"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일",
  "gitBranchName": "feature/app-1318-자동-종료-안내-메일",
  "createdAt": "2026-10-21T15:44:22.081Z",
  "updatedAt": "2026-10-21T18:29:47.668Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:21:42.130Z",
  "startedAt": "2026-10-21T18:11:07.587Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "32df906f-8d3f-4df5-8625-be62c139405c",
      "title": "server PR #499",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/499"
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
      "startedAt": "2026-10-21T15:44:22.081Z",
      "endedAt": "2026-10-21T18:11:07.612Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:11:07.612Z",
      "endedAt": "2026-10-21T18:21:42.151Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:21:42.151Z",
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
        "id": "APP-1324",
        "title": "시스템 메일 틀이 Outlook·다크 모드·좁은 폭에서 깨집니다 — 버튼 · 480 폭 · 다크 클래스 · 줄바꿈 · 글꼴 · 색"
      },
      {
        "id": "APP-1323",
        "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1"
      },
      {
        "id": "APP-1315",
        "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄"
      },
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1326",
        "title": "자동 종료 안내 메일 본문에 템플릿 원문이 그대로 찍힌다"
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



#### 256bbf0a-2c45-4c79-b7e8-839147cad9f4


```json
{
  "id": "256bbf0a-2c45-4c79-b7e8-839147cad9f4",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:35.281Z",
  "updatedAt": "2026-10-21T18:21:35.237Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/598bcf2b (dev, PR #499).

**된 것**
- 리마인더와 같은 경로·하루 상한·설정 항목 공유, 메일 결과가 종료를 되돌리지 않음. 시험 메일로 사용자 주소에 발송(제목 [시험])

**안 된 것**
- 안내 메일만 따로 끄는 플래그는 없습니다(리마인더 생산·소비 플래그 공유) — 필요하면 결정

**설계와 달라진 것**
- 없습니다
```


#### 2adaed51-af1e-4448-b454-56aab0dc93bf


```json
{
  "id": "2adaed51-af1e-4448-b454-56aab0dc93bf",
  "attachments": [],
  "createdAt": "2026-10-21T18:11:10.146Z",
  "updatedAt": "2026-10-21T18:11:10.057Z",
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
착수합니다. 선행 APP-1315·1316 은 같은 브랜치에서 구현해 같은 PR 안에서 해결됩니다(APP-1323·1324 는 Done).

정한 것: 안내 메일은 리마인더와 같은 접수 틱·소비 서비스를 쓰고 `notice_*` 열만 다릅니다. 플래그는 리마인더와 같은 생산(`reminder_produce`)·소비(`reminder_consume`) 플래그를 씁니다(별도 플래그 없음). 수신자·하루 상한 묶음(`paused_meeting`)·설정 항목(`MEETING_AUTO_ENDED` → 리마인더 설정을 따름)·SES 거절 구분이 리마인더와 같고, 메일 결과는 종료를 되돌리지 않습니다. 문구는 docs `98bd48cb` 축소안(「…확인하세요」 없음)을 따릅니다.
```

# APP-1308 — 알림·메일 서버 제품 사건 등록

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1308](https://linear.app/minswon/issue/APP-1308/알림메일-서버-제품-사건-등록). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

서버 제품 사건은 `ProductEventName` enum에 등록한 이름만 보낼 수 있고, 무엇을 언제 보내는지는 docs의 사건 spec(<issue id="8e542d6c-d53c-4ece-878b-1913182bc099" href="https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다">APP-1071</issue>)과 사건 목록(`analytics-and-search.md`)이 정한다. 메일 발송·건너뜀 사유·수신거부는 브라우저가 못 보는 순간이라 서버가 맡는다. 노트 id는 분석 도구에 보내지 않으므로 효과 판단은 서버 후속 행(`docs/observability.md`)으로 하고 사건은 보조다. 이 이슈는 이름과 속성의 규칙을 먼저 등록해, 사건을 보내는 기능 이슈들이 같은 정의를 쓰게 한다.

## 하는 것

- [ ] `ProductEventName`에 세 이름을 더한다: `meeting_paused_reminder_sent`(`workspace_id`, `idle_days`, `late`), `notification_mail_skipped`(`kind`, `reason`), `email_unsubscribed`(`kind`, `via`). 뜻은 서버가 본 사실이다: 「sent」는 SES 접수이고 도착이 아니다. 자동 종료(`meeting_auto_ended`)와 안내 메일(`meeting_auto_end_notice_sent`)은 I18·I30이, `notification_created`는 I07이 각자 등록한다
- [ ] 기존 `meeting_analysis_completed`에 자동 종료분 구분(`auto_ended`) 속성을 더할지 정하고 반영한다
- [ ] 사람(`userId`)은 사건마다 정한다: 리마인더·알림 생성·건너뜀은 수신자, 자동 종료는 분석 요청자, 수신거부는 토큰의 사용자. 속성은 enum·개수뿐이고 노트 id·이메일·이름·제목은 싣지 않는다. 시험 워크스페이스의 사건은 버린다
- [ ] docs의 사건 목록(`projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md` 5절)과 사건 spec(`spec/APP-1071/spec.md`)을 같은 PR에서 갱신한다
- [ ] 사건을 실제로 보내는 코드는 각 기능 이슈(I07, I13, I17, I18, I30)가 맡는다. 이 이슈는 등록과 규칙, 속성 검사를 맡는다

## 안 하는 것

* web 사건: I25
* 운영 지표(Micrometer)와 로그: 각 기능 이슈
* GA4 이벤트 추가(새 사건은 PostHog로만 보낸다)
* 메일 열람 확인용 픽셀과 클릭 링크 재작성

## 완료 기준

- [ ] 세 이름이 enum에 있고 wire 이름이 과거형 snake_case다(테스트)
- [ ] 사건 속성 키가 정해진 집합이고 값이 enum 또는 개수임을 확인하는 테스트가 있다. 금지된 속성(`noteId`·이메일·이름·제목)이 들어가면 실패한다
- [ ] docs 사건 목록과 <issue id="8e542d6c-d53c-4ece-878b-1913182bc099" href="https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다">APP-1071</issue> spec이 갱신돼 있다
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: 없음
* 후속: <issue id="4d3f04b0-7b06-4962-a10d-7af35938a96e" href="https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전">APP-1338</issue> (PRO-67-I07), <issue id="b5a60d6b-1cbf-412d-a483-384070eb27aa" href="https://linear.app/minswon/issue/APP-1311/%EB%A9%94%EC%9D%BC-%EC%88%98%EC%8B%A0%EA%B1%B0%EB%B6%80-%EC%84%9C%EB%AA%85-%ED%86%A0%ED%81%B0-list-unsubscribe-%EC%9B%90%ED%81%B4%EB%A6%AD-%ED%97%A4%EB%8D%94">APP-1311</issue> (PRO-67-I13), <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" href="https://linear.app/minswon/issue/APP-1315/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EB%A6%AC%EB%A7%88%EC%9D%B8%EB%8D%94-%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98-%EC%86%8C%EB%B9%84-%EC%9E%AC%ED%99%95%EC%9D%B8-%ED%95%98%EB%A3%A8-%EC%83%81%ED%95%9C-%EC%9D%B4%EC%9B%94-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%98%88%EC%A0%95-%EC%A4%84">APP-1315</issue> (PRO-67-I17), <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" href="https://linear.app/minswon/issue/APP-1316/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%8B%A4%ED%96%89-%EB%A7%88%EA%B0%90-%EB%8C%80%EA%B8%B0-%EC%99%84%EC%B6%A9-%EB%B6%84%EC%84%9D-%EC%9A%94%EC%B2%AD%EC%9E%90-%EC%9E%AC%ED%8C%90%EC%A0%95">APP-1316</issue> (PRO-67-I18)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`(제품 사건, 메일 추적 세 층), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`

Source: PRO-67-I24 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I24-server-product-events.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1308",
  "uuid": "44e4645f-fc96-47ae-8afd-578d478cab8c",
  "title": "알림·메일 서버 제품 사건 등록",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1308/알림메일-서버-제품-사건-등록",
  "gitBranchName": "feature/app-1308-알림메일-서버-제품-사건-등록",
  "createdAt": "2026-10-21T15:41:07.841Z",
  "updatedAt": "2026-10-21T23:40:58.650Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:41.231Z",
  "startedAt": "2026-10-21T15:54:19.828Z",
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
      "startedAt": "2026-10-21T15:41:07.841Z",
      "endedAt": "2026-10-21T15:54:19.856Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:19.856Z",
      "endedAt": "2026-10-21T16:30:41.255Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:41.255Z",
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
        "id": "APP-1338",
        "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전"
      },
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      },
      {
        "id": "APP-1315",
        "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄"
      },
      {
        "id": "APP-1311",
        "title": "메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더"
      }
    ],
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



#### 29a1dd2a-5279-48f4-974b-38b243deed30


```json
{
  "id": "29a1dd2a-5279-48f4-974b-38b243deed30",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:25.247Z",
  "updatedAt": "2026-10-21T16:30:25.195Z",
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
안 된 것: `auto_ended` 속성은 APP-1316(I18)에서 답니다.
```


#### 3578a565-5227-4b7c-acc7-7607df3011ba


```json
{
  "id": "3578a565-5227-4b7c-acc7-7607df3011ba",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:51.234Z",
  "updatedAt": "2026-10-21T16:26:51.124Z",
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
- `ProductEventName`에 `meeting_paused_reminder_sent`(`idle_days`·`late`, `workspace_id`는 사건 필드), `notification_mail_skipped`(`kind`·`reason`), `email_unsubscribed`(`kind`·`via`)
- 사건별 허용 속성과 값 종류(개수·boolean·snake_case 문자열·정해진 값) 검사, 키에 noteid·email·name·title 이 들어가면 모든 사건 거절. `reason`·`via` 값은 observability.md 표 그대로 고정했습니다. 단위 테스트 6건
- 시험 워크스페이스 거르기는 기존 `ProductEvents.record`가 이미 합니다

**설계와 달라진 것(③)**
- `meeting_analysis_completed.auto_ended`는 더하지 않았습니다. 자동 종료(APP-1316)가 없어 늘 false 인 속성이 되므로 I18에서 더합니다
- `kind`는 정본에 값 목록이 없어 「소문자 snake_case 문자열」 규칙만 둡니다
- 규칙 위반은 `ProductEvent` 생성 때 `require` 실패라 그 요청이 함께 실패합니다(코드 실수를 빨리 드러내려는 선택)

**안 된 것**
- docs 사건 목록(analytics-and-search.md 5절)과 APP-1071 spec 갱신은 docs 브랜치 `docs/pro-67/a1-server`에 반영해 두었고 아직 커밋 전입니다
- `notification_mail_skipped`·`email_unsubscribed`는 정본 속성에 `workspace_id`가 없어, 보내는 이슈가 워크스페이스를 채워야 시험 워크스페이스 거르기를 받습니다
```


#### 96fdd880-0582-4bb6-ac24-5cf613029120


```json
{
  "id": "96fdd880-0582-4bb6-ac24-5cf613029120",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:41.026Z",
  "updatedAt": "2026-10-21T15:54:40.941Z",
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

- `ProductEventName`에 세 이름(`meeting_paused_reminder_sent`·`notification_mail_skipped`·`email_unsubscribed`)을 더하고, 속성 키 집합과 금지 속성 검사를 테스트로 고정합니다.
- `meeting_analysis_completed`의 `auto_ended` 속성은 자동 종료(APP-1316)가 생기기 전이라 이번에는 등록만 할지 판단해 ③으로 남기겠습니다.
- docs 사건 목록·APP-1071 spec 갱신은 docs 레포에 로컬 커밋까지만 하고 push는 확인 뒤에 합니다. 트랙 A-1 서버 이슈들과 PR 하나로 모읍니다.
```

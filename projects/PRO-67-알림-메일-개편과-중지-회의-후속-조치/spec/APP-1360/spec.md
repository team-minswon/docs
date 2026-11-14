# APP-1360 — SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1360/ses-거절-메일의-수신-주소가-error-로그에-남고-수신거부-토큰이-트레이스에-남을-수-있다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
로그 리뷰(codex) 높음 2건입니다. 둘 다 코드로 확인했습니다.

## 1. SES 거절 예외가 원본 SES 예외를 cause 로 안고 다닌다

* `SesEmailSender` 가 `MessageRejected`·`BadRequest` 를 `EmailRejectedException(..., e)` 로 감싸 원본을 cause 로 든다(<pull-request id="acfe8bb0-2335-4a62-b042-9c13ef7558c3" label="team-minswon/heymoa-server#499" href="https://linear.app/minswon/review/app-1315131613171318-중지-회의-리마인더자동-종료안내-메일과-노트-응답-자동-종료-정보-56615208dcec" />).
* `InvitationEmailConsumer`·`NoteResultMailConsumer`·`NoteShareMailConsumer` 의 `logSendFailure` 는 `EmailRejectedException` 을 `else ->` 로 받아 **ERROR 에 예외 객체를 넘긴다** — cause(SES 메시지, 수신 주소가 들어갈 수 있음)까지 출력된다.
* 그 뒤 다시 던져 SQS 리스너 컨테이너가 한 번 더 예외 사슬을 출력한다.

할 일

* `EmailRejectedException` 이 cause 를 안지 않게 하고 구조 필드(`errorCode`·`statusCode`·`awsRequestId`)만 싣는다.
* 소비자 `when` 에 `EmailRejectedException` WARN 분기를 둔다(구조 필드만).
* 재전송 정책은 그대로 둔다(초대·회의 결과는 다시 던져 재배달 → DLQ, 공유는 수신자 실패로 마감, 중지 회의는 byRecipient 로 나눔).

## 2. 수신거부 토큰(`t=`)이 트레이스에 남을 수 있다

* `UnsubscribeTokenTraceFilter` 는 `@Order` 없는 `@Component` 라 보안 체인 뒤에 돈다.
* `CookieBearerTokenResolver` 가 `/v1/mail/unsubscribe` 를 빼지 않아, 만료 access 쿠키가 붙으면 resource server 가 401 로 먼저 끝내 `url.query` 덮어쓰기에 닿지 않는다. 수신거부도 막힌다.

할 일

* 필터를 보안 체인보다 앞으로 옮긴다.
* 수신거부 경로에서는 쿠키 토큰을 읽지 않는다.

## 완료 조건

* 거절 시 어떤 로그 줄·예외 메시지에도 수신 주소가 없다(로그 캡처 시험).
* 만료 쿠키가 붙은 수신거부 요청에서도 span 의 `url.query` 가 REDACTED 이고 응답은 정상이다.
```

### Linear 댓글 원문

#### 댓글 02d1411f-c928-4eb0-a837-aa37f1683a74

```json
{
  "id": "02d1411f-c928-4eb0-a837-aa37f1683a74",
  "attachments": [],
  "createdAt": "2026-10-22T05:52:07.864Z",
  "updatedAt": "2026-10-22T05:52:07.829Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/513 (병합 `a9e1d13fcb787cf4093d4a345af7bd6341f30079`, 운영 배포 `heymoa-server:129`)

**된 것**
- `EmailRejectedException` 이 SES 원본 예외를 cause 로 안지 않고 `errorCode`·`statusCode`·`awsRequestId` 만 싣습니다. 초대·회의 결과·공유 소비자의 `logSendFailure` 에 WARN `… 발송 거절` 분기를 더해 ERROR 에 예외 객체가 넘어가지 않습니다. SQS 리스너 컨테이너가 재던짐을 찍어도 사슬에 SES 원문이 없습니다. 재배달 정책은 그대로입니다.
- `UnsubscribeTokenTraceFilter` 를 `@Order(HIGHEST_PRECEDENCE)` 로 보안 체인 앞에 두고, `CookieBearerTokenResolver` 가 `/v1/mail/unsubscribe` 에서 access 쿠키를 읽지 않습니다.
- 시험: `SesEmailSenderIT`(cause null, 전체 스택 문자열에 주소 없음), `InvitationEmailConsumerIT`(거절 시 WARN 한 줄·구조 필드만·다시 던짐), `MailUnsubscribeControllerApiTest`(만료 쿠키 POST 200, Boot 필터 순서 그대로의 MockMvc 에서 span `url.query`=`t=REDACTED` — 수정 전 코드로는 실패 확인), `CookieBearerTokenResolverTest`. 로컬 `spotlessCheck build`·CI Build and format 통과.
- 배포: 롤아웃 COMPLETED, 2/2, 직후 10분 ERROR 0줄. td:129 에 `USER_EVENT_STREAM_ENABLED=true`·`MEETING_FOLLOWUP_DRY_RUN=false`·`MAIL_UNSUBSCRIBE_SIGNING_KEY` 유지, td:128 과 환경변수·시크릿 이름 동일.

**안 된 것**
- 실제 SQS 컨테이너 로그를 캡처하지는 않았습니다(예외 스택 문자열 시험으로 대신). 운영 트레이스에서 수신거부 span 을 직접 확인하지 않았습니다(운영 시험 금지 — 실제 요청이 들어오면 Tempo 에서 볼 수 있습니다).
- 한 실패가 세 번 찍히는 중복(중간 #17)은 이 이슈 범위 밖입니다.

**설계와 달라진 것**
- 없습니다. `reason` 필드를 `errorCode` 로 이름을 바꿨습니다.
```

#### 댓글 148d989c-28ae-49a3-a79f-3e4f773e8edb

```json
{
  "id": "148d989c-28ae-49a3-a79f-3e4f773e8edb",
  "attachments": [],
  "createdAt": "2026-10-22T05:19:03.589Z",
  "updatedAt": "2026-10-22T05:19:03.575Z",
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
착수합니다. 브랜치 `feature/app-1360-mail-log-pii`(origin/dev 기준).

계획
- `EmailRejectedException` 에서 cause 를 빼고 `errorCode`·`statusCode`·`awsRequestId` 만 싣습니다. 소비자 3곳 `logSendFailure` 에 WARN 분기를 더합니다. 재배달 정책은 그대로입니다.
- `UnsubscribeTokenTraceFilter` 를 `@Order(HIGHEST_PRECEDENCE)` 로 보안 체인 앞에 두고, `CookieBearerTokenResolver` 가 `/v1/mail/unsubscribe` 에서 쿠키를 읽지 않게 합니다.
- 시험: 거절 로그 캡처에 주소 없음, 만료 쿠키 수신거부 요청의 span `url.query` REDACTED·200.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1360",
  "uuid": "66cc755a-526c-426e-9931-20e0381a0569",
  "title": "SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1360/ses-거절-메일의-수신-주소가-error-로그에-남고-수신거부-토큰이-트레이스에-남을-수-있다",
  "gitBranchName": "feature/app-1360-ses-거절-메일의-수신-주소가-error-로그에",
  "createdAt": "2026-10-22T05:18:56.895Z",
  "updatedAt": "2026-11-03T13:56:08.029Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T05:35:33.833Z",
  "startedAt": "2026-10-22T05:18:56.950Z",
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
      "id": "a0d9537e-a435-4028-9fd1-07023aefc05d",
      "title": "[APP-1360] SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/513"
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
      "startedAt": "2026-10-22T05:18:56.895Z",
      "endedAt": "2026-10-22T05:35:33.853Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T05:35:33.853Z",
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
  "id": "APP-1360",
  "uuid": "66cc755a-526c-426e-9931-20e0381a0569",
  "title": "SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-22T05:18:56.895Z",
  "updatedAt": "2026-11-03T13:56:08.029Z",
  "url": "https://linear.app/minswon/issue/APP-1360/ses-거절-메일의-수신-주소가-error-로그에-남고-수신거부-토큰이-트레이스에-남을-수-있다"
}
```

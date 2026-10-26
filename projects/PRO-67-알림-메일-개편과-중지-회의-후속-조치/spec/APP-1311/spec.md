# APP-1311 — 메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1311](https://linear.app/minswon/issue/APP-1311/메일-수신거부-서명-토큰-list-unsubscribe-원클릭-헤더). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

메일 푸터에 수신거부 링크가 없고 메일 앱의 수신거부 버튼에 쓰이는 `List-Unsubscribe` 헤더도 없다. 선택 메일(중지된 회의 리마인더, 자동 종료 안내)은 사용자가 끌 수 있어야 하고, 로그인 없이 한 번의 클릭으로 끝나야 한다. 메일 보안 검사기와 링크 미리보기가 링크를 먼저 열어도 의도치 않게 꺼지면 안 된다. 링크 토큰은 URL에 실리므로 로그와 분석 도구로 새지 않아야 한다. 이 이슈가 끝나면 서명 토큰으로 그 설정 항목의 메일을 로그인 없이 끌 수 있고, 링크를 여는 것만으로는 아무것도 바뀌지 않는다.

## 하는 것

- [ ] 상태를 저장하지 않는 서명 토큰을 만든다: **용도(**`unsubscribe`**)·메일 종류·사용자 id·발급 시각·키 번호·사용자별 무효화 번호**를 HMAC-SHA256으로 서명한다. 이메일은 담지 않는다. 사용자별 무효화 번호는 I08의 `unsubscribe_token_version`이고, 올리면 그 사용자에게 나간 링크가 모두 거절된다. 만료는 두지 않는다
- [ ] **서명 키는 다른 인증 토큰과 분리한 새 시크릿**이다(JWT·OAuth 상태와 같은 키를 쓰지 않고 용도 문자열을 서명 입력에 넣는다)
- [ ] `GET /v1/mail/unsubscribe?t=`: 토큰을 검증하고 종류와 이미 해제됐는지를 돌려준다. **이메일 주소는 일부를 가려서만 낸다.** 어떤 설정도 바꾸지 않는다. 로그인이 필요 없다
- [ ] `POST /v1/mail/unsubscribe?t=`: 그 설정 항목의 메일을 끈다. 멱등이고 원클릭 요청(`List-Unsubscribe=One-Click`)과 확인 화면의 버튼이 같은 경로다. **쿠키와 CSRF 검사 없이 토큰만으로** 동작한다(이 서버는 CSRF를 꺼 두었다). 리다이렉트를 하지 않고 최종 API HTTPS 주소에서 바로 응답한다. 설정 저장소(I08)를 갱신한다. 리마인더와 자동 종료 안내는 하나의 설정 항목을 공유하므로 어느 메일의 링크든 둘을 함께 끈다
- [ ] 선택 메일에 `List-Unsubscribe`(POST를 받는 server 주소)와 `List-Unsubscribe-Post: List-Unsubscribe=One-Click` 헤더를 단다. 쓰는 SDK(2.54.3)의 SESv2 `Message`에는 `headers()`가 있다. **두 헤더가 DKIM 서명 대상에 들어갔는지 실제 발송으로 확인한다**(받은 메일의 `DKIM-Signature` `h=`에 두 헤더가 있는가, `미확인`). 서명되지 않으면 해당 메일만 원문 형식으로 보낸다. `mailto:` 항목은 넣지 않는다
- [ ] 토큰 코덱은 새로 만든다. 기존 `InvitationTokenCodec`은 랜덤 토큰과 해시를 DB에 두는 상태 있는 방식이라 맞지 않고, `OAuthStateCodec`(HMAC-SHA256, 상수 시간 비교)이 가장 가까운 선례다. 서명 키는 Secrets Manager 등록 + 태스크 정의 수정 + 새 태스크 정의 배포가 한 묶음이다. 토큰 해석 실패는 한·영 문구 쌍을 가진 `BaseException` + `AppErrorType`이다(`require`는 500이 된다)
- [ ] POST를 받는 경로는 API 호스트의 `permitAll` 엔드포인트다. 서버에는 이런 공개 서명 링크 엔드포인트의 선례가 없어 보안 체인에 줄을 더해야 한다. 속도 제한은 Valkey `INCR` 선례(`ValkeyNoteShareMailRateLimit`)를 쓴다
- [ ] **토큰이 접근 로그에 남지 않게 한다**: API 접근 로그와 에러 로그에서 `t` 쿼리 값을 지운다(로그 형식이 어디에 있는지는 `미확인`, spec에서 확인한다)
- [ ] `EmailMessage`에 메시지 헤더 필드를 더한다(지금은 표시 이름·회신 주소·첨부만 있다)
- [ ] 로그에는 사용자 id와 종류만 남기고 이메일은 남기지 않는다
- [ ] 서버 제품 사건 `email_unsubscribed`(`kind`, `via`)를 보낸다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

* 확인·완료 화면: I14
* 토큰으로 다시 켜기(로그인한 설정이나 완료 화면의 「다시 켜기」가 한다)
* 외부 수신자 주소 차단 목록(회의 결과·공유 메일은 다음 이슈)
* 광고성 메일의 수신 동의

## 완료 기준

- [ ] GET으로 설정이 바뀌지 않는다. POST가 설정을 끄고 같은 요청을 여러 번 보내도 결과가 같다(테스트)
- [ ] POST가 쿠키·CSRF 토큰·로그인 없이 토큰만으로 성공하고 리다이렉트하지 않는다(테스트)
- [ ] 서명이 틀린 토큰, 알 수 없는 키 번호, 알 수 없는 종류, 용도가 다른 토큰(다른 서명 입력)을 구분된 오류로 거절한다(테스트)
- [ ] 키를 회전하면 새 토큰은 새 키로 서명되고 이전 키로 서명한 토큰은 거절된다. 사용자별 무효화 번호를 올리면 그 사용자의 기존 토큰이 거절된다(테스트)
- [ ] GET 응답의 이메일이 가려져 있다(테스트)
- [ ] 발송한 선택 메일 헤더에 `List-Unsubscribe`와 `List-Unsubscribe-Post`가 있고, 실제 발송으로 받은 메일의 DKIM 서명 대상에 두 헤더가 포함돼 있음을 확인했다(결과를 이슈 완료 댓글에 적는다)
- [ ] 접근 로그와 에러 로그에 토큰 값이 남지 않는다(테스트 또는 로그 확인)
- [ ] 이벤트 속성에 이메일·이름·noteId가 없고 로그에 이메일이 없다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

## 위험과 열린 질문

* `List-Unsubscribe`의 server 공개 호스트 이름은 확인하지 못했다(`미확인`).
* 서명 대상에 헤더가 들어가지 않으면 일부 수신 사업자가 원클릭 수신거부를 인정하지 않을 수 있다. 확인 결과로 원문 형식 여부를 정한다.

---

* 선행: <issue id="4449beeb-8ab1-44f0-93bd-69c0f66764dc" href="https://linear.app/minswon/issue/APP-1303/%EC%95%8C%EB%A6%BC-%EC%84%A4%EC%A0%95-%EC%A0%80%EC%9E%A5%EC%86%8C%EC%99%80-%EC%A0%95%EC%B1%85-%ED%91%9C-%EC%84%9C%EB%B2%84">APP-1303</issue> (PRO-67-I08), <issue id="44e4645f-fc96-47ae-8afd-578d478cab8c" href="https://linear.app/minswon/issue/APP-1308/%EC%95%8C%EB%A6%BC%EB%A9%94%EC%9D%BC-%EC%84%9C%EB%B2%84-%EC%A0%9C%ED%92%88-%EC%82%AC%EA%B1%B4-%EB%93%B1%EB%A1%9D">APP-1308</issue> (PRO-67-I24)
* 후속: <issue id="0a88abc8-7da8-41b8-98fd-b60e65f202ef" href="https://linear.app/minswon/issue/APP-1314/수신거부-확인완료-화면">APP-1314</issue> (PRO-67-I14), <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄">APP-1315</issue> (PRO-67-I17)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(수신거부), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/integration.md`

Source: PRO-67-I13 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I13-server-mail-unsubscribe.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1311",
  "uuid": "b5a60d6b-1cbf-412d-a483-384070eb27aa",
  "title": "메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1311/메일-수신거부-서명-토큰-list-unsubscribe-원클릭-헤더",
  "gitBranchName": "feature/app-1311-메일-수신거부-서명-토큰-list-unsubscribe-원클릭-헤더",
  "createdAt": "2026-10-21T15:41:59.149Z",
  "updatedAt": "2026-10-21T18:48:23.802Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T17:48:10.689Z",
  "startedAt": "2026-10-21T17:22:23.843Z",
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
      "id": "178f54d7-02a0-4e75-81a3-a1c098a5dcaf",
      "title": "[APP-1311] 메일 수신거부 — 서명 토큰 · List-Unsubscribe 원클릭 헤더",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/498"
    },
    {
      "id": "d580a009-0585-4913-96cc-1a99b8430d41",
      "title": "[APP-1311] server 계약 미러 — 메일 수신거부",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/254"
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
      "startedAt": "2026-10-21T15:41:59.149Z",
      "endedAt": "2026-10-21T17:22:23.865Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:22:23.865Z",
      "endedAt": "2026-10-21T17:48:10.715Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T17:48:10.715Z",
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
        "id": "APP-1315",
        "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄"
      },
      {
        "id": "APP-1314",
        "title": "수신거부 확인·완료 화면"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1303",
        "title": "알림 설정 저장소와 정책 표 (서버)"
      },
      {
        "id": "APP-1308",
        "title": "알림·메일 서버 제품 사건 등록"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1305",
        "title": "운영 메일 전달 신호 — SPF·DKIM·DMARC 확인 · SES 구성 세트 이벤트 · 중단선"
      },
      {
        "id": "APP-1329",
        "title": "운영 서버에 메일 수신거부 서명 키가 연결되지 않아 수신거부 링크를 만들 수 없다"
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



#### f2ea4fa7-32ff-4292-aae4-b14e31117079


```json
{
  "id": "f2ea4fa7-32ff-4292-aae4-b14e31117079",
  "attachments": [],
  "createdAt": "2026-10-21T17:48:18.634Z",
  "updatedAt": "2026-10-21T17:48:18.604Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ac5df43d (dev, PR #498). 계약 미러 docs#254(`0e638f42`).

**된 것**
- HMAC 서명 토큰, 공개 `GET`·`POST /v1/mail/unsubscribe`(GET 무변경, POST 멱등·리다이렉트 없음), 사용자당 10분 20회 제한, `email_unsubscribed` 사건, SES 헤더 실을 자리와 `MailUnsubscribeHandler.links()`, 트레이스의 토큰 쿼리 가림 필터

**안 된 것**
- 운영 서명 키(`email.unsubscribe.key`) 등록 — AWS 쓰기라 하지 않았습니다. 키가 없으면 링크 생성·검증이 모두 거절됩니다(리마인더를 켜기 전 필수)
- DKIM 서명 헤더 포함 여부는 실제 발송본의 `DKIM-Signature` 로 확인해야 합니다(APP-1305)
- ALB 접근 로그 사용 여부 미확인

**설계와 달라진 것**
- 트레이스 가림 때문에 `opentelemetry-api` 의존성 하나 추가
```


#### 3a983b8f-9c09-463d-8810-4dd9c19f4775


```json
{
  "id": "3a983b8f-9c09-463d-8810-4dd9c19f4775",
  "attachments": [],
  "createdAt": "2026-10-21T17:44:21.925Z",
  "updatedAt": "2026-10-21T17:44:21.865Z",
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
PR 을 열었습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/498 · docs 계약 미러 https://github.com/team-minswon/docs/pull/254 (`0186df7a`, 미러가 먼저)

**된 것** (`./gradlew spotlessCheck build` 통과, `clean openapi3` 경로 150→151)
- 서명 토큰 `{키 번호}.{payload}.{HMAC}` — 용도·종류·사용자·발급 시각·무효화 번호, 이메일·만료 없음. 키는 새 비밀 `email.unsubscribe.key`
- `GET`/`POST /v1/mail/unsubscribe?t=` 공개 경로. GET 무변경, POST 멱등·리다이렉트 없음, 쿠키 없이 원클릭 성공(ApiTest)
- 거절 이유 MALFORMED·UNKNOWN_KEY·BAD_SIGNATURE·WRONG_PURPOSE·UNKNOWN_KIND·REVOKED 를 구분(테스트·로그 `reason=`), 응답은 `UNSUBSCRIBE_LINK_INVALID` 한 코드. 속도 제한 `UNSUBSCRIBE_RATE_LIMITED`(사용자당 10분 20회)
- `email_unsubscribed`(`kind`, `via`), `EmailMessage.headers` + SES 단순 형식 헤더, 선택 메일용 `MailUnsubscribeHandler.links()`
- 토큰 유출: 오류 로그는 경로만, OTel 서버 스팬 `url.query` 는 `t=REDACTED` 로 덮음

**안 된 것**
- 운영 서명 키 등록(Secrets Manager + 태스크 정의 + 배포) — AWS 작업이라 안 함. 비어 있으면 링크 발급 불가·전부 거절. APP-1315 켜기 전에 필요
- 실제 발송 DKIM `h=` 확인 — 위 댓글대로 미확인
- web 사본·orval(APP-1314 때)

**설계와 달라진 것**
- 접근 로그: 서버 자체 접근 로그는 없고, 대신 트레이스(`url.query`)가 토큰을 싣고 있어 그쪽을 막았습니다. ALB 접근 로그 설정은 확인하지 않았습니다(추정)
- `List-Unsubscribe` 호스트는 `app.api.base-url`(운영 `https://api.heymoa.app`)로 확인했습니다
```


#### e7618b2a-bffc-4f9a-99d2-8e36da4471b9


```json
{
  "id": "e7618b2a-bffc-4f9a-99d2-8e36da4471b9",
  "attachments": [],
  "createdAt": "2026-10-21T17:34:02.258Z",
  "updatedAt": "2026-10-21T17:34:02.205Z",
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
**DKIM 서명 대상 확인(문서 근거) — 결론: 문서로는 확정 못 함, `미확인` 유지**

- SES 공개 문서에 Easy DKIM 이 서명하는 헤더 목록(`DKIM-Signature` 의 `h=`)이 없습니다. [Easy DKIM 문서](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dkim-easy.html)는 키 길이·설정 절차만 다루고, [헤더 필드 문서](https://docs.aws.amazon.com/ses/latest/dg/header-fields.html)·[구독 관리 문서](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html)·[원클릭 블로그](https://aws.amazon.com/blogs/messaging-and-targeting/using-one-click-unsubscribe-with-amazon-ses/)에도 우리가 단 `List-Unsubscribe`·`List-Unsubscribe-Post` 가 `h=` 에 드는지에 대한 문장이 없습니다.
- 문서로 확인된 것: SESv2 `SendEmail` 단순 형식이 사용자 헤더를 받습니다(2024-03 출시, 원문 형식 불필요). 구독 관리(`ListManagementOptions`)를 쓰면 SES 가 두 헤더를 **덮어씁니다** — 우리는 쓰지 않으니 해당 없음. 블로그는 헤더 순서를 `List-Unsubscribe` 먼저로 권합니다(구현이 그 순서).
- RFC 8058 은 두 헤더가 유효한 DKIM 서명에 덮여 있어야 수신 사업자가 원클릭을 보이도록 정합니다. 그래서 **실제 발송으로 받은 메일의 `h=` 확인이 여전히 필요**하고, 이는 운영 SES·DNS 작업(APP-1305)과 같은 자리라 이번에 하지 않았습니다.
- 확인 방법: 선택 메일(APP-1315)을 시험 모드로 Gmail 에 한 통 보내 「원본 보기」에서 `DKIM-Signature: ... h=...` 에 `list-unsubscribe:list-unsubscribe-post` 가 있는지 봅니다. 없으면 이슈 본문대로 그 메일만 원문 형식으로 바꿉니다.
```


#### d72b916c-e4e4-454e-ad5b-e098c652f332


```json
{
  "id": "d72b916c-e4e4-454e-ad5b-e098c652f332",
  "attachments": [],
  "createdAt": "2026-10-21T17:22:25.294Z",
  "updatedAt": "2026-10-21T17:22:25.252Z",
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
착수합니다. 브랜치 `feature/app-1311-mail-unsubscribe`(dev 8d7b9929e 기준).

순서
1. 서명 토큰 코덱(`OAuthStateCodec` 선례, 용도·종류·사용자·발급 시각·키 번호·무효화 번호, 새 시크릿) 과 오류 코드
2. `GET`/`POST /v1/mail/unsubscribe?t=` — permitAll, 속도 제한(Valkey INCR), 설정 저장소(APP-1303) 갱신, `email_unsubscribed` 사건
3. `EmailMessage` 헤더 필드 + `SesEmailSender` 가 `List-Unsubscribe`·`List-Unsubscribe-Post` 싣기, 접근·에러 로그에서 `t` 지우기
4. 테스트·`clean openapi3`·docs 계약 미러 PR

선행 APP-1303·1308 은 Done 입니다. AWS 쪽(시크릿 등록·실제 발송 DKIM 확인)은 하지 않고 문서 근거만 댓글로 남깁니다.
```

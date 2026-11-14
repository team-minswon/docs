# APP-1305 — 운영 메일 전달 신호 — SPF·DKIM·DMARC 확인 · SES 구성 세트 이벤트 · 중단선

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1305/운영-메일-전달-신호-spfdkimdmarc-확인-ses-구성-세트-이벤트-중단선)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

운영 SES(서울)는 프로덕션 액세스, 일일 5만 통, 초당 14통이고 도메인 `heymoa.app`이 인증돼 있으며, 계정 억제 목록이 BOUNCE·COMPLAINT에 켜져 있다(2026-10-21 읽기 전용 확인). 구성 세트 `my-first-configuration-set`이 있지만 `SesEmailSender`는 구성 세트를 지정하지 않으므로 전달·반송·컴플레인 **이벤트가 어디에도 모이지 않는다.** SPF·DMARC 레코드 상태는 확인하지 못했다. 최근 14일 실제 발송은 5통이어서 비율 지표는 분모가 너무 작다.

이 이슈를 읽을 때 지켜야 할 사실이 둘 있다. 첫째, **SES가** `SendEmail`**을 성공시킨 것은 접수이고 전달이 아니다.** 억제 목록에 있는 주소는 접수된 뒤 보내지지 않고 평판 지표에서도 빠진다. 서버 코드의 「발송 성공」(`mail.send`, `SENT`)은 「SES가 요청을 접수했다」로 정의한다. 둘째, Gmail 같은 사업자의 스팸 신고는 SES로 돌아오지 않을 수 있어 컴플레인 0건이 불만 없음을 뜻하지 않는다. 그래서 전달 이벤트가 운영자에게 도착하는 것이 리마인더 메일을 켜는 활성화 게이트다.

이 이슈가 끝나면 메일을 켜는 첫 단계의 착수 조건이 사실로 확인돼 있고, 구성 세트의 전달·반송·컴플레인 이벤트가 운영자에게 도착하며, 단계 판정에 쓸 신호와 중단선이 정해져 있다.

## 하는 것

- [ ] `heymoa.app`의 SPF·DKIM·DMARC 레코드를 읽기 전용으로 확인하고, 빠졌거나 정렬이 틀리면 사람이 DNS에 반영할 항목을 만든다
- [ ] 구성 세트를 쓴다: 어느 구성 세트를 쓸지(기존 `my-first-configuration-set`을 쓸지 새로 만들지) 정하고, `SesEmailSender`가 구성 세트 이름을 설정으로 받아 `SendEmail`에 지정하게 한다. IAM 정책이 도메인 identity와 구성 세트 두 리소스를 모두 허용하는지 확인한다
- [ ] 구성 세트의 이벤트 대상을 만든다: 전달(Delivery), 반송(Bounce), 컴플레인(Complaint), 거절(Reject), 전달 지연(DeliveryDelay)을 운영자가 볼 수 있는 곳으로 보낸다(CloudWatch 지표 + Grafana, 필요하면 SNS → 경보). 이벤트 대상의 종류와 경로는 spec에서 고른다
- [ ] 억제 목록의 크기와 등록 사유를 읽기 전용으로 확인한다. 억제된 주소로의 `SendEmail`이 거절되는지 접수 뒤 폐기되는지를 AWS 문서로 확인한다(운영 억제 목록을 쓰는 시험은 사람이 승인한 뒤에만 한다)
- [ ] 시험 주소(AWS 메일박스 시뮬레이터의 성공·반송·컴플레인 주소)로 발송해 세 이벤트가 운영자에게 도착하는지 **장애 주입으로 확인한다.** 사람이 실제로 받았는지를 완료 기준으로 삼는다
- [ ] SES 계정 수준 CloudWatch 지표(`Send`, `Delivery`, `Reputation.BounceRate`, `Reputation.ComplaintRate`)를 Grafana에서 볼 수 있는지 확인하고, 볼 수 없으면 콘솔에서 보는 절차를 적는다
- [ ] AWS가 계정 검토를 시작하는 반송·컴플레인 비율 기준을 문서에서 읽고, 내부 중단선을 그보다 낮게 정한다. 내부 워크스페이스 단계는 비율이 아니라 절대 건수로 판정한다는 규칙을 포함한다
- [ ] 서버 지표·사건 설명에서 「발송 성공」이 **접수 성공**임을 밝힌다(`mail.send` 지표 설명, 제품 사건 이름 `..._sent`의 문서). 전달 사실은 이 이슈의 구성 세트 이벤트가 말한다
- [ ] 위 결과를 `deploy/app/README.md`의 SES 절에 날짜와 함께 적는다

## 안 하는 것

* 반송·컴플레인 주소를 코드에서 따로 억제하는 목록(계정 억제 목록이 이미 켜져 있다)
* 열람 확인 픽셀, 클릭 링크 재작성
* 새 발신 주소와 DNS 레코드의 직접 변경(사람이 한다)
* 거절 사유의 코드 분류(받는 주소 탓 / 요청·내용 탓): I17

## 완료 기준

- [ ] SPF·DKIM·DMARC 상태가 날짜와 함께 `deploy/app/README.md`에 적혀 있고, 부족한 항목은 사람이 처리할 체크리스트로 남아 있다
- [ ] 구성 세트가 지정돼 발송되고, 시험 주소로 보낸 전달·반송·컴플레인 이벤트가 **운영자가 보는 곳(대시보드 또는 알림 채널)에 도착한 것**을 확인했다(장애 주입 결과를 이슈 완료 댓글에 글로 적는다)
- [ ] 억제 목록 현황과 억제 주소 발송 시 SES 동작에 대한 문서 근거가 적혀 있다
- [ ] 단계 판정에 쓸 신호(지표 이름), 보는 곳, 내부 중단선 값이 적혀 있고 내부 워크스페이스 단계는 절대 건수 규칙이 명시돼 있다
- [ ] 서버 문서와 지표 설명이 「발송 성공 = SES 접수」로 일치한다
- [ ] 리마인더 메일 켜기를 시작해도 되는지 판정(가능·불가와 근거)이 이슈 완료 댓글에 있다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* SPF·DMARC가 없거나 정렬이 틀리면 메일을 켜는 첫 단계를 시작하지 않는다.
* 컴플레인 이벤트는 일부 사업자만 돌려준다. 이벤트가 0건이라는 것만으로 불만이 없다고 판정하지 않고, 수신거부 건수와 문의를 같이 본다.

---

* 선행: 없음
* 후속: 없음
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/integration.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/rollout.md`(활성화 게이트), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I12 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I12-server-mail-delivery-signals.md` @ `38bb1549`
```

### Linear 댓글 원문

#### 댓글 7bdd8e95-6225-4d6a-86c7-35cafd24c461

```json
{
  "id": "7bdd8e95-6225-4d6a-86c7-35cafd24c461",
  "attachments": [],
  "createdAt": "2026-10-23T09:59:28.007Z",
  "updatedAt": "2026-10-23T09:59:27.977Z",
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
완료(2026-10-23) — heymoa-server PR #530 병합(`b0e10dc0a`, 주석·문서만, 배포 안 함)

**된 것**
- `deploy/app/README.md` 「SES 전달 신호」 절: SPF·DKIM·DMARC(10-23 `dig`), 구성 세트·이벤트 대상, 경보 4개와 중단선, 억제 목록, 보는 곳을 날짜와 함께 적었다
- DNS(10-23): DKIM CNAME 3개, SES `SUCCESS`. SPF 는 Cloudflare 수신용이라 SES 기본 MAIL FROM 과 정렬되지 않고, DMARC 정렬은 DKIM 으로 통과한다. DMARC `p=none` + `rua`(Cloudflare DMARC Management, 10-22 사람이 설정). 사람 체크리스트: `p=quarantine` 검토, 원하면 커스텀 MAIL FROM
- 「발송 성공 = SES 접수」: README, `MailMetrics` KDoc, `INVITATION_EMAIL_SENT` 주석에 적었다. `InvitationEmailConsumer` 의 「정상 전달된 초대」는 「SES 가 접수한 초대」로 고쳤다. `MEETING_PAUSED_REMINDER_SENT`·`MEETING_AUTO_END_NOTICE_SENT` 에는 이미 적혀 있었다
- 억제 목록: 1건(`BOUNCE`), 주소는 보지 않았다. 억제 주소로 보내면 SES 가 접수만 하고 보내지 않는다. `Bounce`·`Complaint` 에는 세고 `Reputation.*Rate` 에는 넣지 않으며 일일 한도는 쓴다. 근거: https://docs.aws.amazon.com/ses/latest/dg/sending-email-suppression-list.html
- 중단선: AWS 기준(반송 5% 검토·10% 중지, 컴플레인 0.1% 검토·0.5% 중지, https://docs.aws.amazon.com/ses/latest/dg/faqs-enforcement.html)보다 낮게 2%·0.05% 로 잡았다. 내부 단계는 절대 건수로 본다(5분 합 1건 이상 = 경보). 장애 주입 결과는 10-22 댓글 그대로다(시뮬레이터 이벤트 CloudWatch 도착, #alert 에 경보 도착)
- 14일 실측(10-09~10-23): Send 29 · Delivery 28 · Bounce 1 · Complaint 1(반송·컴플레인 둘 다 시뮬레이터 시험분). 계정 `HEALTHY`
- `./gradlew spotlessCheck build` 는 로컬과 CI 모두 통과했다

**리마인더 메일 켜기 판정: 가능(이미 켬, 10-22 08:59)**
근거: DKIM 서명·정렬로 DMARC 를 통과하고 보고서도 받는다. 전달·반송·컴플레인 이벤트가 운영자에게 도착하는 것을 장애 주입으로 확인했다(활성화 게이트). 이후 실제 발송(문의 답변 등)에서 시뮬레이터분 말고는 반송·컴플레인이 0건이고, 계정 상태도 정상이다.

**안 된 것**
- Grafana 패널: Grafana 에 CloudWatch 데이터소스가 없다. SES 지표는 CloudWatch·SES 콘솔에서 보는 절차를 README 에 적었고, 앱 쪽 접수 건수는 Grafana `mail_send_total` 로 본다

**설계와 달라진 것**
- `SesEmailSender` 에 구성 세트 설정을 넣지 않았다. identity 의 기본 구성 세트가 모든 발송에 붙어서 코드 변경 없이 같은 결과가 난다
- 이벤트 대상은 CloudWatch 하나다. 경보는 CloudWatch 경보 → SNS `heymoa-alerts` → Slack #alert 로 간다
```

#### 댓글 6531e9d2-1869-4473-9dc9-f75f2ffaa827

```json
{
  "id": "6531e9d2-1869-4473-9dc9-f75f2ffaa827",
  "attachments": [],
  "createdAt": "2026-10-21T23:39:29.781Z",
  "updatedAt": "2026-10-21T23:39:29.746Z",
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
진행(2026-10-22 08:40 KST, 운영 설정만 — 코드 변경 없음)

**된 것**
- DNS(읽기만): DKIM CNAME 3개 정상·SES 서명 SUCCESS. SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`(Cloudflare 수신용 — SES 기본 MAIL FROM 은 amazonses.com 이라 DMARC 정렬은 DKIM 으로 통과). DMARC `v=DMARC1; p=none;`(rua 없음 → 보고서를 받지 않음). 사람이 할 것: DMARC 에 `rua=` 추가, 나중에 `p=quarantine` 검토, 원하면 커스텀 MAIL FROM(SPF 정렬)
- 구성 세트: 기존 `my-first-configuration-set` 재사용. **도메인 identity `heymoa.app` 의 기본 구성 세트로 이미 지정돼 있어** `SesEmailSender` 가 구성 세트를 넘기지 않아도 적용된다(구성 세트 없이 보낸 시험 메일 3통의 이벤트가 이 세트로 집계됨으로 확인). 그래서 코드 변경은 하지 않았다
- 이벤트 대상 `heymoa-delivery-cloudwatch` 추가: SEND·DELIVERY·BOUNCE·COMPLAINT·REJECT·DELIVERY_DELAY·RENDERING_FAILURE → CloudWatch `AWS/SES`(차원 `ses:configuration-set`)
- IAM: `heymoa-ecs-task-role` 의 `heymoa-ecs-task-runtime` 이 identity 와 구성 세트 두 리소스에 `ses:SendEmail` 허용(이미 있음)
- 억제 목록: 1건(BOUNCE·COMPLAINT 사유로 켜짐)
- 장애 주입: 메일박스 시뮬레이터 success/bounce/complaint 한 통씩 → CloudWatch Send 3·Delivery 2·Bounce 1·Complaint 1 도착
- 경보(→ SNS `heymoa-alerts` → Slack #alert): `heymoa-ses-bounce-count`·`heymoa-ses-complaint-count`(5분 합 ≥1, 내부 단계 절대 건수), `heymoa-ses-bounce-rate`(≥2%, AWS 검토 5%보다 낮게), `heymoa-ses-complaint-rate`(≥0.05%, AWS 검토 0.1%보다 낮게). **시뮬레이터 반송·불만으로 #alert 에 두 경보가 실제로 도착한 것을 확인**

**안 된 것**
- `deploy/app/README.md` SES 절 기록, `mail.send` 지표 설명(「발송 성공 = SES 접수」) 문서화 — 코드 PR 이 필요해 남김
- Grafana 패널(SES CloudWatch 데이터소스 여부) 미확인
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1305",
  "uuid": "8c099086-26ef-45c8-8cc4-34e02c613d3d",
  "title": "운영 메일 전달 신호 — SPF·DKIM·DMARC 확인 · SES 구성 세트 이벤트 · 중단선",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1305/운영-메일-전달-신호-spfdkimdmarc-확인-ses-구성-세트-이벤트-중단선",
  "gitBranchName": "feature/app-1305-운영-메일-전달-신호-spfdkimdmarc",
  "createdAt": "2026-10-21T15:40:00.381Z",
  "updatedAt": "2026-11-03T13:56:08.029Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T09:59:11.068Z",
  "startedAt": "2026-10-21T23:39:33.512Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "infra",
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "3cef9913-84fa-4940-91a7-43de469e8341",
      "title": "[APP-1305] SES 전달 신호 기록과 「발송 성공 = SES 접수」 정의",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/530"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T15:40:00.381Z",
      "endedAt": "2026-10-21T23:39:33.537Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:39:33.537Z",
      "endedAt": "2026-10-23T09:59:11.092Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T09:59:11.092Z",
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
  "id": "APP-1305",
  "uuid": "8c099086-26ef-45c8-8cc4-34e02c613d3d",
  "title": "운영 메일 전달 신호 — SPF·DKIM·DMARC 확인 · SES 구성 세트 이벤트 · 중단선",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:40:00.381Z",
  "updatedAt": "2026-11-03T13:56:08.029Z",
  "url": "https://linear.app/minswon/issue/APP-1305/운영-메일-전달-신호-spfdkimdmarc-확인-ses-구성-세트-이벤트-중단선"
}
```

# SES 반송 이벤트의 안전한 진단 기록

> 메일 발송 접수와 이후 반송을 SES 발송 ID로 연결하고, 개인정보를 제거한 사유를 기존 운영 알림으로 전달한다.

- 이슈: [APP-1494](https://linear.app/minswon/issue/APP-1494)
- 프로젝트: [PRO-67 알림·메일 개편과 중지 회의 후속 조치](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 서비스 간 계약 변경 없음. SES EventBridge 이벤트는 AWS 공식 스키마를 따른다.
- 읽은 문서: docs `origin/main @ 0e04c1ab`

## 문제

SES 건수 경보만으로는 어떤 발송이 반송됐는지 알 수 없다. 기존에 추가된 EventBridge 대상은 이메일 주소와 헤더를 포함할 수 있는 원문을 CloudWatch Logs로 보낸다. 서버에는 이를 안전하게 수신하는 소비자가 없다.

## 설계

기존 구성 세트의 EventBridge 발행을 유지하고 전용 SQS와 DLQ를 연결한다. 서버 소비자가 AWS 이벤트를 문자열로 받아 명시적으로 허용한 값만 로그로 남긴다. 주소에서는 도메인만 추출하고 메일 본문·헤더·원문 진단 코드는 기록하지 않는다. 파싱 실패도 원문이나 예외 메시지를 출력하지 않는다.

반송·컴플레인·거절·최종 렌더링 실패는 ERROR로 기존 Grafana → Slack 경로를 사용한다. 정상 발송·전달은 INFO, 전달 지연은 WARN이다. 알림 앞부분에 도메인과 사유를 배치하고 전체 로그의 발송 ID로 접수 로그와 연결한다. 새 로그 사건과 레벨은 운영 문서에 명시한다.

큐에는 원문이 일시 보관되므로 암호화·짧은 보존 기간·제한된 수신 권한을 배포 설정으로 관리한다. 기간과 권한의 원본은 서버 배포 템플릿이다. 큐·수신 권한을 확인한 뒤 기존 원문 Logs 대상을 제거하고, 시뮬레이터 검증은 원문 저장을 차단한 상태에서 수행한다. 기존 SES CloudWatch 지표와 경보는 변경하지 않는다.

## 검토한 다른 안

- SNS 대상을 새로 추가하는 안은 이미 존재하는 EventBridge 발행과 중복되므로 선택하지 않는다.
- 별도 Lambda와 Slack 전송기를 만드는 안은 기존 SQS 소비자·로그 알림 경로로 충분하므로 선택하지 않는다.
- 원문을 그대로 로그로 보관하는 안은 개인정보 노출을 확대하므로 선택하지 않는다.

## 범위 밖

과거 반송 복구, 메일 재발송, 수신 차단 정책, 별도 이벤트 원장과 영구 중복 제거 저장소는 만들지 않는다. 같은 이벤트가 재전달되면 동일 발송 ID로 진단 로그가 다시 생길 수 있다. 업무 상태 변경이나 메일 발송은 하지 않는다.

## 실패와 되돌리기

파싱에 실패하면 안전한 ERROR를 남기고 메시지는 재시도 후 DLQ로 이동한다. 프레임워크가 원문을 예외 로그로 남기지 않도록 수신 경계의 오류 처리를 별도로 지정한다. DLQ 적재는 기존 SNS 알림으로 감지한다. SES에서 EventBridge까지는 최선형 전달이므로 완전한 전달 원장은 보장하지 않으며 기존 건수 경보를 유지한다.

큐를 먼저 만들고 권한을 붙인 다음 소비자를 배포한다. 롤백 때 전용 규칙 또는 소비자를 끄며 원문 로그 대상은 되살리지 않는다. 원문 큐는 보존 기간 동안만 재처리할 수 있다. 구체적인 배포·권한·보존·복구 명령은 서버 `deploy/app/README.md`에 둔다.

## 열린 질문

없음.

## 성공 기준

- [x] 시뮬레이터 반송의 SES 발송 ID·도메인·유형이 안전한 로그에 남고 기존 알림에 도착한다.
- [x] 정상·중복·비정상 입력 시험에서 주소 전체·본문·원문 진단 코드가 로그나 예외에 남지 않는다.
- [x] 기존 CloudWatch 건수 경보가 유지되고 새 경로의 실패를 DLQ 경보로 확인할 수 있다.

검증 근거와 한계는 [운영 검증](docs/verification.md)에 있다. DLQ 경로의 실패는 로컬 SQS 통합 시험으로 검증했으며, 운영에서는 경보 구성과 정상 상태를 확인했다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1494/ses-반송-이벤트의-도메인사유-기록-추가)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

11월 3일 SES 반송 1건이 알림에 잡혔으나, 구성 세트가 CloudWatch 건수만 보관해 어느 발송의 반송인지와 사유를 확인할 수 없었습니다. <issue id="8c099086-26ef-45c8-8cc4-34e02c613d3d" label="APP-1305" href="https://linear.app/minswon/issue/APP-1305/운영-메일-전달-신호-spfdkimdmarc-확인-ses-구성-세트-이벤트-중단선" />의 기존 절대 건수 알림은 유지하면서, 이후 이벤트를 운영자가 추적할 수 있게 합니다. 과거 반송 원인은 현재 기록으로 확정할 수 없습니다.

## 하는 것

- [X] 기존 SES 구성 세트의 EventBridge 이벤트 대상을 재사용하고, 전용 SQS를 통해 heymoa-server에서 안전하게 수신하는 경로를 배포 설정으로 관리합니다.
- [X] 이벤트 수신 후 민감정보를 제거해 이벤트 종류·SES messageId·수신 도메인·반송 유형과 subtype·상태 코드를 로그에 기록하고 필요한 요약만 기존 Slack 알림 경로로 보냅니다.
- [X] 수신 주소 전체·사람 이름·메일 본문·원문 diagnosticCode를 일반 로그나 Slack에 남기지 않습니다. 원문 이벤트가 경유하는 저장소·DLQ의 접근 권한과 보존 기간도 명시합니다.
- [X] 중복 이벤트와 수신 실패 처리, 기존 CloudWatch 지표·경보 보존, 되돌리는 절차를 deploy/app/README.md에 기록합니다.

## 안 하는 것

* 과거 이벤트 복구 또는 11월 3일 반송 메일의 수신자 단정
* 별도 수신 차단 목록, 열람 추적, 발송 정책 변경

## 완료 기준

- [X] SES 메일박스 시뮬레이터 반송 이벤트로 messageId·도메인·유형을 확인하고 기존 건수 경보도 동작합니다.
- [X] 정상·중복·실패 이벤트를 검증하고 주소 전체·본문·원문 사유가 일반 로그·Slack에 노출되지 않음을 확인합니다.
- [X] 로그·알림으로 발송 접수와 반송 이벤트를 연결할 수 있습니다.

선행: 없음
관련: <issue id="8c099086-26ef-45c8-8cc4-34e02c613d3d" label="APP-1305" href="https://linear.app/minswon/issue/APP-1305/운영-메일-전달-신호-spfdkimdmarc-확인-ses-구성-세트-이벤트-중단선" />, <issue id="66cc755a-526c-426e-9931-20e0381a0569" label="APP-1360" href="https://linear.app/minswon/issue/APP-1360/ses-거절-메일의-수신-주소가-error-로그에-남고-수신거부-토큰이-트레이스에-남을-수-있다" />
PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
우선순위: 서비스 장애가 아닌 운영 추적 공백 보완이므로 Medium으로 둡니다.

설계: [SES 반송 진단 spec](<https://github.com/team-minswon/docs/blob/main/projects/PRO-67-%EC%95%8C%EB%A6%BC-%EB%A9%94%EC%9D%BC-%EA%B0%9C%ED%8E%B8%EA%B3%BC-%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%EC%A1%B0%EC%B9%98/spec/APP-1494/spec.md>)
운영 검증: [검증 결과·개인정보 경계·한계](<https://github.com/team-minswon/docs/blob/main/projects/PRO-67-%EC%95%8C%EB%A6%BC-%EB%A9%94%EC%9D%BC-%EA%B0%9C%ED%8E%B8%EA%B3%BC-%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%EC%A1%B0%EC%B9%98/spec/APP-1494/docs/verification.md>) — docs main `455639d6`.
```

### Linear 댓글 원문

#### 댓글 dd35a533-32ae-4add-94e0-d0459331c288

```json
{
  "id": "dd35a533-32ae-4add-94e0-d0459331c288",
  "attachments": [],
  "createdAt": "2026-11-03T15:25:29.800Z",
  "updatedAt": "2026-11-03T15:31:51.936Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
PR: [server #551](https://github.com/team-minswon/heymoa-server/pull/551), [큐 정책 보완 #552](https://github.com/team-minswon/heymoa-server/pull/552)
문서: [설계·운영 검증 기록](https://github.com/team-minswon/docs/blob/main/projects/PRO-67-%EC%95%8C%EB%A6%BC-%EB%A9%94%EC%9D%BC-%EA%B0%9C%ED%8E%B8%EA%B3%BC-%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%ED%9B%84%EC%86%8D-%EC%A1%B0%EC%B9%98/spec/APP-1494/docs/verification.md) — docs main `455639d6`

**된 것**
- server `155` 운영 배포 성공: ECS COMPLETED, 서버·ALB healthy 2개, 대기 0개입니다. 배포 직전 읽기 전용 DB 조회에서 녹음 중 세션은 0건이었습니다.
- 기존 SES → EventBridge → 암호화된 전용 SQS → server로 연결했습니다. 수신 도메인·유형·상태 코드·SES 발송 ID만 기록하며 원문 CloudWatch 대상은 제거했습니다.
- 전체 테스트 4,284개 통과, 두 PR의 최종 Codex 적대적 리뷰 P1·P2 0건입니다. 잘못된 원문의 실제 재전달·DLQ 이동도 로컬 통합 시험으로 확인했습니다.
- 시뮬레이터 1건의 SEND·BOUNCE ID가 일치했고, Slack 상세 진단과 기존 건수 경보가 모두 도착했습니다. 시험 주소의 CloudWatch 로그 검색 0건, 두 트레이스 표본에 주소·제목·본문이 없었습니다. 일반 큐·DLQ는 비어 있고 추가 반송·예상하지 않은 서버 오류는 없습니다.
- 상세 진단 알림(00:20:22)과 기존 건수 알림(00:30:50 KST) 모두 원래 소스 평가에 따라 자동 해제됐습니다. CloudWatch도 OK입니다.

**안 된 것**
- 과거 반송의 수신자·사유 복구는 불가능합니다. 운영에서 비동기 메시지 삭제 장애는 강제로 주입하지 않았습니다.

**설계와 달라진 것**
- 별도 SNS 발행을 추가하는 대신 이미 존재하던 EventBridge를 재사용했습니다. SQS 정책의 단일 Resource 제약을 실제 생성에서 확인해 큐별 정책으로 보완한 뒤 스택 CREATE_COMPLETE를 확인했습니다.
```

#### 댓글 32aab60f-3d83-4145-a23c-6152853857de

```json
{
  "id": "32aab60f-3d83-4145-a23c-6152853857de",
  "attachments": [],
  "createdAt": "2026-11-03T15:03:27.949Z",
  "updatedAt": "2026-11-03T15:03:27.774Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
인프라 적용에서 AWS SQS가 한 정책 statement의 복수 Resource를 거부해 새 스택이 롤백됐습니다. 기존 서버·메일 발송·기존 경보는 변경되지 않았습니다.

큐와 DLQ에 각각 단일 리소스 정책을 적용하도록 수정하고 같은 APP-1494의 후속 PR로 리뷰·검증하겠습니다. `validate-template`은 이 SQS 서비스 제약까지 검사하지 못했으므로, 재적용 성공과 실제 시뮬레이터 수신까지 확인한 뒤 완료하겠습니다.
```

#### 댓글 4dd4ec9a-b949-4781-9be8-2dd495a3ecf9

```json
{
  "id": "4dd4ec9a-b949-4781-9be8-2dd495a3ecf9",
  "attachments": [],
  "createdAt": "2026-11-03T14:50:19.951Z",
  "updatedAt": "2026-11-03T14:50:19.925Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
설계: 기존 SES → EventBridge를 재사용해 전용 SQS → server로 수신합니다. 수동 ACK로 파싱·수신 실패 시 원문 예외 로그를 막고 DLQ 경보로 감지합니다. 별도 재발송·영구 중복 원장은 만들지 않습니다.

spec: docs `docs/app-1494/ses-feedback` @ `303c342e`의 `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/spec/APP-1494/spec.md`
계획: server `feature/app-1494-ses-feedback`의 `docs/issues/APP-1494-ses-feedback/plan.md`
```

#### 댓글 c0161960-862a-4892-a0ad-830a703cbd82

```json
{
  "id": "c0161960-862a-4892-a0ad-830a703cbd82",
  "attachments": [],
  "createdAt": "2026-11-03T14:49:04.194Z",
  "updatedAt": "2026-11-03T14:49:04.157Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. AWS에 이미 추가된 SES → EventBridge 경로를 확인했습니다. 전용 SQS → server 소비자로 연결해 개인정보를 제거한 진단 로그를 남기고, 기존 ERROR → Grafana → Slack 경로를 재사용하겠습니다.

CloudWatch 건수 경보는 유지합니다. 현재 원문을 받는 CloudWatch Logs 대상은 새 소비자 검증 후 제거합니다. 정상·중복·파싱 실패·개인정보 비노출을 테스트하고 시뮬레이터로 검증하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1494",
  "uuid": "a53e06f7-5ea0-47fe-9c24-efcae79f7d6e",
  "title": "SES 반송 이벤트의 도메인·사유 기록 추가",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1494/ses-반송-이벤트의-도메인사유-기록-추가",
  "gitBranchName": "feature/app-1494-ses-반송-이벤트의-도메인사유-기록-추가",
  "createdAt": "2026-11-03T13:56:07.714Z",
  "updatedAt": "2026-11-03T15:31:53.788Z",
  "archivedAt": null,
  "completedAt": "2026-11-03T15:01:36.049Z",
  "startedAt": "2026-11-03T14:49:02.534Z",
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
      "id": "ac298b14-cef3-40ee-9a75-4d8e755d0ffb",
      "title": "[APP-1494] SES 진단 큐 정책의 단일 리소스 제약 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/552"
    },
    {
      "id": "6283c40f-27d3-4e58-8ba0-3bcb0a5a35c6",
      "title": "[APP-1494] SES 반송 이벤트의 도메인·사유 기록 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/551"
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
      "startedAt": "2026-11-03T13:56:07.714Z",
      "endedAt": "2026-11-03T14:49:02.550Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-03T14:49:02.550Z",
      "endedAt": "2026-11-03T15:01:36.078Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-03T15:01:36.078Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1305",
        "title": "운영 메일 전달 신호 — SPF·DKIM·DMARC 확인 · SES 구성 세트 이벤트 · 중단선"
      },
      {
        "id": "APP-1360",
        "title": "SES 거절 메일의 수신 주소가 ERROR 로그에 남고, 수신거부 토큰이 트레이스에 남을 수 있다"
      }
    ],
    "duplicateOf": null
  }
}
```

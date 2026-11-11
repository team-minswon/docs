# APP-1512 — 영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1512/영어-화면에서-문의-답변이-inquiry와-request-두-표기로-갈립니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
한국어는 알림 설정과 수신 거부 화면 모두 「문의 답변」인데, 영어는 알림 설정이 「Inquiry replies」, 수신 거부·알림 메일 화면(`messages/en/notification.json`)이 「request reply emails」·「Your request has a reply」입니다.

영어판 다른 곳(설정·워크스페이스·약관)은 모두 inquiry를 씁니다. `notification.json`의 세 줄을 inquiry로 맞춥니다.

**할 일**

* `notification.json`의 `inquiry.title`, `unsubscribe.names.INQUIRY_ANSWERED`, `unsubscribe.items.inquiryAnswered`를 inquiry로 바꿉니다
```

### Linear 댓글 원문

#### 댓글 b31d4469-8798-4b88-abc4-283b37b5e07e

```json
{
  "id": "b31d4469-8798-4b88-abc4-283b37b5e07e",
  "attachments": [],
  "createdAt": "2026-11-06T09:41:49.652Z",
  "updatedAt": "2026-11-06T09:41:49.018Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
머지: `4a01d94c` (`pro-66/웹-국제화`) → 로컬 `dev` `ecc70fc7`. 아직 `origin/main`에 올리지 않아 운영에는 나가지 않았습니다.

**된 것**
- `messages/en/notification.json` 세 줄을 inquiry로 맞췄습니다: 「Your inquiry has a reply」, 「inquiry reply emails」, 「…replies to your inquiry」. 이제 영어판 전체가 문의를 inquiry로 씁니다(`grep`으로 request 표기가 남지 않은 것을 확인)
- 게이트는 APP-1510·1511과 합친 끝에서 돌렸습니다(e2e 23건 병렬 흔들림, 단독 모두 통과)

**안 된 것**
- 서버가 보내는 문의 답변 메일 본문은 서버 문구라 여기서 바꾸지 않았습니다(APP-1509 범위)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 6e380f34-653a-4f26-8fb3-60739c30bf9d

```json
{
  "id": "6e380f34-653a-4f26-8fb3-60739c30bf9d",
  "attachments": [],
  "createdAt": "2026-11-06T09:16:51.355Z",
  "updatedAt": "2026-11-06T09:16:51.318Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. `messages/en/notification.json`의 세 줄만 inquiry로 바꿉니다. 테스트와 e2e에는 옛 문구를 참조하는 곳이 없습니다.

브랜치는 APP-1511 위에 `feature/app-1512/inquiry-term`으로 쌓습니다. 게이트는 APP-1510·1511·1512를 합친 끝에서 한 번 돌리고, 순서대로 `pro-66/웹-국제화`에 squash합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1512",
  "uuid": "d8e2226b-0584-4111-8775-fc188c600688",
  "title": "영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1512/영어-화면에서-문의-답변이-inquiry와-request-두-표기로-갈립니다",
  "gitBranchName": "feature/app-1512-영어-화면에서-「문의-답변」이-inquiry와",
  "createdAt": "2026-11-06T09:16:37.736Z",
  "updatedAt": "2026-11-06T09:42:11.055Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T09:42:11.041Z",
  "startedAt": "2026-11-06T09:16:37.833Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-06T09:16:37.736Z",
      "endedAt": "2026-11-06T09:42:11.051Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T09:42:11.051Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1509",
        "title": "시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다"
      },
      {
        "id": "APP-1511",
        "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다"
      },
      {
        "id": "APP-1510",
        "title": "큰 제목에 Inter Display 광학 크기 적용"
      },
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

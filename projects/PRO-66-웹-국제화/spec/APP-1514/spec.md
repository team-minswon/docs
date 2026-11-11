# APP-1514 — 영어 약관·처리방침의 용어와 법률 영어 다듬기

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1514/영어-약관처리방침의-용어와-법률-영어-다듬기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
영어 약관·처리방침(`messages/en/legal.json`)을 한국어판과 대조했습니다. 숫자·기한·법조문·수탁사는 같습니다. 다만 정한 영어 용어와 다른 곳, 한 군데의 의미 어긋남, 법률 영어로 어색한 표현이 있습니다. 한국어판(정본)은 바꾸지 않고 영어판만 고칩니다.

**할 일**

* 용어: temporary participants → guest participants, conversation history → agent chat, 문의 → Inquiries, 외부 AI 에이전트에 화면 메뉴 이름(My MCP connections)을 붙임, My Account → My account, completing a review → finishing a review
* 의미: 처리방침 탈퇴 사유 보관 행에서 빠진 주어(「서비스에 남기는 통계는」)를 되살림. 지금은 사유 전체가 회원 식별자와 연결되지 않는다고 읽힘
* 「AI 정리」를 AI summaries로 좁혀 옮긴 곳을 정리 전체(요약·결정·할 일)로 넓힘
* 한국어판에 없는 「AWS」 삭제
* 법률 영어: intent → willful misconduct, Suspension → Service Interruptions, 조 참조 표기를 제목 번호와 맞춤, 기록 시작 이용자의 책임 문장, in turn → progressively

**안 하는 것**

* 한국어 원문이 제품과 다른 곳(외부 AI 앱의 할 일 쓰기, 광고 전환·Meta 전송 미기재 등). 새 판과 고지가 필요해 별도 이슈로 다룹니다
```

### Linear 댓글 원문

#### 댓글 1095353f-80e1-402d-b096-d251937aff51

```json
{
  "id": "1095353f-80e1-402d-b096-d251937aff51",
  "attachments": [],
  "createdAt": "2026-11-06T10:15:09.853Z",
  "updatedAt": "2026-11-06T10:15:09.764Z",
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
머지: `9424414c` (`pro-66/웹-국제화`) → 로컬 `dev` `1b67f3ba`. 아직 `origin/main`에 올리지 않아 운영에는 나가지 않았습니다.

**된 것**
- `messages/en/legal.json`만 고쳤습니다(45줄). 한국어 정본은 그대로입니다
- 용어 정리
  - guest participants, agent chat, Inquiries, My account, finishing a review
  - 외부 AI 에이전트 → external AI apps. 메뉴 이름 My MCP connections를 같이 적음
  - 「AI 정리」 → AI organization of meetings (summaries, decisions, and tasks)
- 처리방침 탈퇴 사유 행에 빠졌던 주어를 되살렸습니다. 이제 「서비스에 남기는 통계는」 식별자와 연결하지 않는다고 읽힙니다
- 한국어판에 없는 「AWS」를 뺐습니다
- 법률 영어 다듬기
  - willful misconduct, Service Interruptions, progressively
  - 기록을 시작한 이용자의 책임 문장
  - 내부 조 참조를 Article N → Section N으로 바꿈. 법령 조문(Article 28-8, 37-2)은 그대로
- 게이트
  - lint, typecheck, build 통과
  - vitest 2건(review-tab, saved-choices)은 부하로 5초 제한을 넘겼고, 다시 돌리니 통과
  - e2e 14건은 병렬에서만 깨지고 단독으로 모두 통과

**안 된 것**
- 한국어 원문이 제품과 다른 곳은 APP-1515로 넘겼습니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1514",
  "uuid": "5ae692a1-aaef-41ac-9922-5ab479e43856",
  "title": "영어 약관·처리방침의 용어와 법률 영어 다듬기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1514/영어-약관처리방침의-용어와-법률-영어-다듬기",
  "gitBranchName": "feature/app-1514-영어-약관처리방침의-용어와-법률",
  "createdAt": "2026-11-06T09:55:23.770Z",
  "updatedAt": "2026-11-06T10:15:10.811Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T10:15:10.788Z",
  "startedAt": "2026-11-06T09:55:23.855Z",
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
      "startedAt": "2026-11-06T09:55:23.770Z",
      "endedAt": "2026-11-06T10:15:10.805Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T10:15:10.805Z",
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
        "id": "APP-1515",
        "title": "약관·개인정보 처리방침 원문이 지금 제품 동작과 다릅니다"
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

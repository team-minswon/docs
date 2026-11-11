# APP-1509 — 시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1509/시스템-메일이-받는-사람의-언어와-상관없이-한국어로만-나갑니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

계정 언어(`users.language`)를 en으로 고른 사람도 공유 메일(`NoteShareEmailContent`)과 알림·안내 메일을 한국어로 받습니다. web은 서버 메일에 맞춰 공유 메일 미리보기와 메일 수신거부 화면(`app/(mail)/layout.tsx`)을 한국어로 고정해 두었습니다. 수신거부 화면의 영어 문구는 web에 이미 준비돼 있습니다(<issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />). PRO-66 PRD는 메일 영어판을 그 프로젝트 밖으로 두었습니다.

## 하는 것

- [ ] 받는 사람의 계정 언어로 메일 제목·본문·푸터를 고릅니다. 계정이 없는 받는 사람은 보내는 사람의 언어를 씁니다
- [ ] 수신거부 링크에 언어를 실어 web 수신거부 화면이 같은 언어로 뜨게 합니다

## 안 하는 것

* Slack 알림 문구
* web 미리보기·수신거부 화면의 언어 전환. 서버가 바뀐 뒤 web 이슈로 따로 합니다

## 완료 기준

- [ ] 계정 언어 en인 받는 사람에게 공유 메일이 영어로 나갑니다(메일 렌더 테스트)
- [ ] 계정 언어 ko 또는 null이면 지금과 같은 한국어 메일입니다

---

* 선행: 없음
* 관련: <issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />(decisions.md D20·D22)
* 우선순위 4 Low: 영어 사용자가 아직 적고, 한국어 메일로도 기능은 동작합니다
```

### Linear 댓글 원문

#### 댓글 b0d5fda3-55b2-4917-af72-2da6dfd9332c

```json
{
  "id": "b0d5fda3-55b2-4917-af72-2da6dfd9332c",
  "attachments": [],
  "createdAt": "2026-11-05T09:17:20.345Z",
  "updatedAt": "2026-11-05T09:17:20.280Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/556 (`dev` 49f1485d)

**된 것**
- 메일 언어를 받는 사람 계정 언어 → 보낸 사람 언어 → ko 순서로 정합니다. 공유 메일은 받는 주소로 가입자를 찾고, 초대는 미가입자면 초대한 사람 언어를 씁니다
- 메일 9종(초대·공유·결과·중지 리마인더·자동 종료·광고 수신 동의·워크스페이스 삭제·관리자 승계·문의 답변)의 제목·본문·푸터가 영어판을 갖습니다. `<html lang>`도 따라갑니다
- 수신거부 확인 화면 주소에 `&lang=ko|en`을 싣습니다
- 검증: `spotlessCheck build` 통과, `MailLanguageRenderTest`가 영어 9종에 한글이 안 남는지 확인, `dev` 미리보기와 diff해 한국어 평문·제목이 같음을 확인했습니다

**안 된 것**
- web 수신거부 화면·공유 미리보기가 `lang`을 읽는 일은 이슈 범위 밖이라 web 후속입니다
- 영어 문구는 초안이라 APP-1286 용어집과 맞춰 보는 검토가 남았습니다

**설계와 달라진 것**
- 영어 날짜에 `KST`를 붙였습니다(`Tue, Oct 20, 4:20 PM KST`). 시각이 서울 기준이라 다른 시간대 사람이 오독하지 않게 하려는 것입니다
- 한국어 HTML이 두 곳 미세하게 바뀌었습니다: 초대 본문의 이름 `<span>` 제거(보이는 글 같음), 리마인더 예정 줄 「자동 종료될」 줄바꿈 묶음 제거
```

#### 댓글 9056cf4e-dbc1-4b5b-bb69-e07dac41d5a0

```json
{
  "id": "9056cf4e-dbc1-4b5b-bb69-e07dac41d5a0",
  "attachments": [],
  "createdAt": "2026-11-05T08:58:23.768Z",
  "updatedAt": "2026-11-05T08:58:23.751Z",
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
착수했습니다. 브랜치 `feature/app-1509-mail-language` ← `dev`(`c12dde59`). 이슈 하나·레포 하나라 spec·plan 없이 갑니다.

순서는 이렇습니다.
1. `EmailMessage`에 `language`를 더하고, 메일을 만드는 쪽이 받는 사람 계정 언어(없으면 보내는 사람 언어, 그것도 없으면 ko)를 채웁니다
2. 메일 9종의 제목·본문·푸터 문구를 언어별로 나눕니다. 선례(`AppErrorType.message`/`messageEn`)를 따라 Kotlin 쪽에 두 언어 문구를 두고 템플릿은 변수만 그립니다
3. 수신거부 링크에 `lang`을 싣습니다
4. 메일 렌더 시험에 영어 사례를 더합니다(ko·null은 지금 출력 그대로)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1509",
  "uuid": "5b9201e3-59cd-4ada-96e9-c1e8c6d6ef0f",
  "title": "시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1509/시스템-메일이-받는-사람의-언어와-상관없이-한국어로만-나갑니다",
  "gitBranchName": "feature/app-1509-시스템-메일이-받는-사람의-언어와",
  "createdAt": "2026-11-05T07:45:12.461Z",
  "updatedAt": "2026-11-09T05:15:28.735Z",
  "archivedAt": null,
  "completedAt": "2026-11-05T09:17:07.878Z",
  "startedAt": "2026-11-05T08:58:23.009Z",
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
      "id": "ad0a44c6-3bdd-4b38-a353-413d8a0c0158",
      "title": "[APP-1509] 시스템 메일을 받는 사람의 계정 언어로 보내기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/556"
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
      "startedAt": "2026-11-05T07:45:12.461Z",
      "endedAt": "2026-11-05T08:58:23.025Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-05T08:58:23.025Z",
      "endedAt": "2026-11-05T09:17:07.894Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-05T09:17:07.894Z",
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
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      },
      {
        "id": "APP-1518",
        "title": "영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다"
      },
      {
        "id": "APP-1513",
        "title": "초대 메일의 언어 조회가 실패하면 메일 발송 실패로 집계됩니다"
      },
      {
        "id": "APP-1512",
        "title": "영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다"
      }
    ],
    "duplicateOf": null
  }
}
```

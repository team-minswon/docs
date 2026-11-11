# APP-1519 — 영어 로그인 언어 전달과 회의록 공유 메일 미리보기 정합성 수정

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1519/영어-로그인-언어-전달과-회의록-공유-메일-미리보기-정합성-수정)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

웹이 OAuth 로그인에 화면 언어를 보내지 않아 신규 기본 이름의 언어가 사라집니다. 공유 메일 미리보기는 서버가 한국어로만 보낸다는 옛 전제로 만들어 실제 수신자별 영어 메일과 다릅니다.

## 하는 것

- [ ] Google 로그인 링크에 현재 화면의 한국어·영어를 전달합니다.
- [ ] 메일 미리보기를 화면 언어에 맞추고 실제 수신자의 계정 언어에 따라 발송 언어가 달라지는 예시임을 안내합니다.

## 안 하는 것

* 사용자 회의명·메시지·PDF 본문 자동 번역은 하지 않습니다.

## 완료 기준

- [ ] 영어와 한국어 로그인 링크의 language 값이 화면 언어를 따릅니다.
- [ ] 영어 메일 미리보기에 고정 한국어 문구가 남지 않고 수신자별 언어 안내가 보입니다.
- [ ] 관련 테스트와 웹 머지 게이트가 통과합니다.

---

* 선행: <issue id="04045607-7cea-415c-8c16-dd3d8d41c626" label="APP-1518" href="https://linear.app/minswon/issue/APP-1518/영어-신규-가입의-기본-워크스페이스-이름과-공유-메일-제목이-한국어로-남습니다" /> 서버 언어 반영
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 우선순위: 3 Medium — 국제화 잔여 문구와 표시 정합성 수정입니다.
```

### Linear 댓글 원문

#### 댓글 f98e152e-1c66-45c0-b5ff-e86ae5a5726c

```json
{
  "id": "f98e152e-1c66-45c0-b5ff-e86ae5a5726c",
  "attachments": [],
  "createdAt": "2026-11-09T06:38:40.126Z",
  "updatedAt": "2026-11-09T06:38:40.098Z",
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
구현·로컬 squash·dev/main push·Vercel 운영 배포를 완료했습니다. GitHub PR은 만들지 않았습니다.

- 병합 커밋: https://github.com/team-minswon/heymoa-web/commit/bfa2c2a7207dfd94479ef7bc83e00432f63e47c4
- Google 로그인 시작 4곳(일반 로그인·초대·외부 에이전트 연결·메일 재구독)에 현재 언어를 전달합니다.
- 회의록 메일 창은 화면 언어의 예시이며 실제 발송은 받는 사람 계정 언어→보낸 사람 언어를 따른다고 명시합니다. 사용자 제목·본문은 보존합니다.
- 수신 거부 메일 루트도 현재 언어를 쓰며 분석 제외·no-referrer·noindex를 유지합니다.
- 전체 웹 단위 3,523, 전체 E2E 304 통과/1 제외, lint/typecheck/build 통과. Claude·Codex 리뷰 지적을 반영했고 운영 계정 언어 ko↔en 저장과 원래 설정 복원을 확인했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1519",
  "uuid": "1b435386-00d9-4972-be69-640269b82558",
  "title": "영어 로그인 언어 전달과 회의록 공유 메일 미리보기 정합성 수정",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1519/영어-로그인-언어-전달과-회의록-공유-메일-미리보기-정합성-수정",
  "gitBranchName": "feature/app-1519-영어-로그인-언어-전달과-회의록-공유",
  "createdAt": "2026-11-09T05:17:39.942Z",
  "updatedAt": "2026-11-09T06:38:42.230Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T06:38:42.202Z",
  "startedAt": "2026-11-09T05:17:40.026Z",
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
    "Bug"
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
      "startedAt": "2026-11-09T05:17:39.942Z",
      "endedAt": "2026-11-09T06:38:42.225Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T06:38:42.225Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1518",
        "title": "영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

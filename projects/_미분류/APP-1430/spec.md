# APP-1430 — 첫 질문·답변으로 채팅 제목을 만드는 내부 엔드포인트

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1430/첫-질문답변으로-채팅-제목을-만드는-내부-엔드포인트)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 무엇을

`POST /internal/v1/agent-chats/titles` `{question, answer}` → `{title}`. server가 첫 턴이 끝난 뒤 부르고, ai는 대화를 대표하는 제목 1개를 돌려줍니다.

## 조건

* 입력 상한: question 1000자, answer 1500자 (넘으면 400)
* 기존 게이트웨이(OpenRouter) 무보관 라우팅(`zdr`·`data_collection: deny`) 그대로, 도구 없음, 짧은 시한·작은 출력
* 한국어 20자 이내 명사구, 영어 질문이면 영어 6단어 이내. 따옴표·마침표·이모지·접두어 없음 — 후처리로 한 번 더 강제
* 비거나 이상하면 200 빈 문자열이 아니라 422. server는 임시 제목을 유지
* 로그에 질문·답변 본문을 남기지 않음(길이만)
* 프롬프트는 `prompts.yml`에 두고 배포의 `activate_prompts`가 활성화

## 완료 기준

정상·후처리·빈 응답 422·입력 길이 상한 단위 테스트, 검사 넷 통과.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1430",
  "uuid": "b4d65b6b-c33b-44f0-8f7f-be5f4c7e8a25",
  "title": "첫 질문·답변으로 채팅 제목을 만드는 내부 엔드포인트",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1430/첫-질문답변으로-채팅-제목을-만드는-내부-엔드포인트",
  "gitBranchName": "feature/app-1430-첫-질문답변으로-채팅-제목을",
  "createdAt": "2026-10-24T13:30:42.720Z",
  "updatedAt": "2026-10-25T04:02:42.191Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:45:22.383Z",
  "startedAt": "2026-10-24T13:30:42.826Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [
    {
      "id": "796eb35c-e4f1-4203-a265-4cfeae41eac3",
      "title": "[APP-1430] 채팅 제목·회의 길이·화자 띠·채팅 도표·인앱 전환 통계 기록 (APP-1426~1433)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/296"
    },
    {
      "id": "3e9fc9d1-22af-4380-8a1a-f5742d19d4d5",
      "title": "feat: [APP-1430] 첫 질문·답으로 채팅 제목을 짓는 내부 엔드포인트",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/287"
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
      "startedAt": "2026-10-24T13:30:42.720Z",
      "endedAt": "2026-10-24T13:45:22.407Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:45:22.407Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1450",
        "title": "채팅 제목을 질문만으로 빠르고 구체적으로 짓습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1430",
  "uuid": "b4d65b6b-c33b-44f0-8f7f-be5f4c7e8a25",
  "title": "첫 질문·답변으로 채팅 제목을 만드는 내부 엔드포인트",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T13:30:42.720Z",
  "updatedAt": "2026-10-25T04:02:42.191Z",
  "url": "https://linear.app/minswon/issue/APP-1430/첫-질문답변으로-채팅-제목을-만드는-내부-엔드포인트"
}
```

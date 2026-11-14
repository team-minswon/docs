# APP-1517 — 채팅 제목 모델 gpt-6-luna 전환

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1517/채팅-제목-모델-gpt-6-luna-전환)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
채팅 제목을 짓는 자리만 `openai/gpt-5.6-luna`를 쓰고 있었습니다. 나머지 자리(채팅 답변·회의 분석·실시간·안건)는 모두 `openai/gpt-6-luna`라, 제목도 같은 모델로 맞춥니다.

* 바꾸는 곳: `src/heymoa/infrastructure/policies/profiles.yml` 의 `title.model` 한 줄
* 노력 값 `none`, 시한 10초, 출력 상한 24는 그대로입니다
* 감수할 점: <issue id="741956db-f021-4c00-b4be-43a68dd34e69" label="APP-1450" href="https://linear.app/minswon/issue/APP-1450/채팅-제목을-질문만으로-빠르고-구체적으로-짓습니다" /> 평가(질문 18개×3회)에서 `gpt-6-luna`는 p95 2.2초로 `gpt-5.6-luna`(1.7초)보다 0.5초 깁니다. 시한 10초 안이라 제목 생성 실패로 이어지지는 않습니다

테스트 안의 `gpt-5.6-luna` 문자열은 예시 값이라 그대로 둡니다.
```

### Linear 댓글 원문

#### 댓글 7fa14cc2-b008-4361-ada5-b1ab52081a2a

```json
{
  "id": "7fa14cc2-b008-4361-ada5-b1ab52081a2a",
  "attachments": [],
  "createdAt": "2026-11-07T11:58:40.926Z",
  "updatedAt": "2026-11-07T11:58:40.907Z",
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
운영에 배포했습니다. PR #303 병합(`cf9dd69`)이 ai td:84로 나갔고, 태스크 2/2가 실행 중이며 롤아웃은 COMPLETED입니다.

참고로 OpenRouter 대시보드에 11-06부터 GPT-5.6 Luna 비용이 하루 약 $5씩 찍히는데, 제목 생성 때문은 아닙니다. 운영 ai 로그상 제목 호출은 하루 1~10건이고 건당 $0.001도 안 됩니다. 같은 계정을 쓰는 다른 키가 원인으로 보이며, 아직 확인하지 못했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1517",
  "uuid": "c7070f51-ffe4-41f0-bdf8-2c5d38bcf5ee",
  "title": "채팅 제목 모델 gpt-6-luna 전환",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1517/채팅-제목-모델-gpt-6-luna-전환",
  "gitBranchName": "feature/app-1517-채팅-제목-모델-gpt-6-luna-전환",
  "createdAt": "2026-11-07T11:34:30.686Z",
  "updatedAt": "2026-11-07T11:58:40.907Z",
  "archivedAt": null,
  "completedAt": "2026-11-07T11:35:40.076Z",
  "startedAt": "2026-11-07T11:34:30.769Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai"
  ],
  "attachments": [
    {
      "id": "00446c55-ce82-4474-ab67-1080e9832cb9",
      "title": "[APP-1517] 채팅 제목 모델 gpt-6-luna 전환",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/303"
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
      "startedAt": "2026-11-07T11:34:30.686Z",
      "endedAt": "2026-11-07T11:35:40.091Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-07T11:35:40.091Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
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
  "id": "APP-1517",
  "uuid": "c7070f51-ffe4-41f0-bdf8-2c5d38bcf5ee",
  "title": "채팅 제목 모델 gpt-6-luna 전환",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-07T11:34:30.686Z",
  "updatedAt": "2026-11-07T11:58:40.907Z",
  "url": "https://linear.app/minswon/issue/APP-1517/채팅-제목-모델-gpt-6-luna-전환"
}
```

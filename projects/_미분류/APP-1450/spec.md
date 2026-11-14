# APP-1450 — 채팅 제목을 질문만으로 빠르고 구체적으로 짓습니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1450/채팅-제목을-질문만으로-빠르고-구체적으로-짓습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 왜

<issue id="b4d65b6b-c33b-44f0-8f7f-be5f4c7e8a25" label="APP-1430" href="https://linear.app/minswon/issue/APP-1430/첫-질문답변으로-채팅-제목을-만드는-내부-엔드포인트" />에서 만든 채팅 제목 자동 생성(`chat/title`) 결과가 별로라는 피드백이 있습니다. 운영의 AI 제목 4개 중 「내용 확인 요청 불명확함」처럼 질문을 평가하는 메타 제목, 「챗봇과 VLM의 Kubernetes」처럼 명사를 쌓은 제목이 나왔습니다. 옛 프롬프트로 같은 질문 18개를 3번씩 돌리면 54개 중 23개에 「요청」·「사항」 같은 빈말이 붙고, 영어 질문 9건이 한국어 제목으로 나옵니다. server가 제목 요청을 첫 질문 시점(답과 병렬)으로 옮겨서 이제 답 없이 질문만으로 지어야 하고, 속도가 가장 중요합니다.

## 무엇을

* `chat/title` 프롬프트를 짧게 다시 씁니다. OpenCode·Codex·Vercel ai-chatbot처럼 첫 사용자 메시지만 이름 붙일 자료로 다루고, 대상과 의도를 쓰고 고유명사는 그대로 둡니다. 빈말·평가어를 금지하고, 질문과 같은 언어로 쓰며, few-shot 4개를 둡니다.
* `title` 프로필: `openai/gpt-5.6-luna`, effort none, 출력 상한 64 → 24
* `clean_title`: 한국어 20자 상한에서 낱말 중간이 아니라 마지막 띄어쓰기에서 자르고, 【】〈〉《》 같은 괄호를 지웁니다

## 완료 기준

* 지어낸 질문 18개×3회 평가에서 빈말과 언어 불일치가 줄고, p95 응답 시간이 지금보다 늘지 않습니다
* lint·type·pytest가 통과합니다
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1450",
  "uuid": "741956db-f021-4c00-b4be-43a68dd34e69",
  "title": "채팅 제목을 질문만으로 빠르고 구체적으로 짓습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1450/채팅-제목을-질문만으로-빠르고-구체적으로-짓습니다",
  "gitBranchName": "feature/app-1450-채팅-제목을-질문만으로-빠르고",
  "createdAt": "2026-10-24T17:45:00.479Z",
  "updatedAt": "2026-11-07T11:34:30.894Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:51:33.296Z",
  "startedAt": "2026-10-24T17:45:00.534Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "4bacde5a-a2c1-447d-96d5-0233460008d6",
      "title": "[APP-1450] 채팅 제목을 질문만으로 빠르고 구체적으로 짓습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/289"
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
      "startedAt": "2026-10-24T17:45:00.479Z",
      "endedAt": "2026-10-24T17:51:33.318Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:51:33.318Z",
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
        "id": "APP-1430",
        "title": "첫 질문·답변으로 채팅 제목을 만드는 내부 엔드포인트"
      },
      {
        "id": "APP-1517",
        "title": "채팅 제목 모델 gpt-6-luna 전환"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1450",
  "uuid": "741956db-f021-4c00-b4be-43a68dd34e69",
  "title": "채팅 제목을 질문만으로 빠르고 구체적으로 짓습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:45:00.479Z",
  "updatedAt": "2026-11-07T11:34:30.894Z",
  "url": "https://linear.app/minswon/issue/APP-1450/채팅-제목을-질문만으로-빠르고-구체적으로-짓습니다"
}
```

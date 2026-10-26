# APP-1431 — 에이전트 채팅 제목이 첫 질문의 범위 이름을 그대로 담고 바꿀 수 없다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1431](https://linear.app/minswon/issue/APP-1431/에이전트-채팅-제목이-첫-질문의-범위-이름을-그대로-담고-바꿀-수-없다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

* 새 대화 제목이 첫 질문으로 정해지는데 범위 칩(`@[제목](noteId:…)`)을 이름으로 풀어 넣어 제목이 칩 이름으로 채워집니다.
* 사용자가 제목을 바꿀 수 없고(`PATCH` 없음), 첫 답변 뒤 요약 제목도 없습니다.

## 할 일 (server)

* `agent_chats.title_source`(`DEFAULT`·`QUESTION`·`AI`·`USER`) 열과 백필(`새 대화` → DEFAULT, 그 밖 → QUESTION).
* 첫 질문 제목에서 범위 칩을 빼고 본문만, 비면 `새 대화` 유지.
* `PATCH /v1/agent-chats/{chatId}` `{title}` → 200 `AgentChatResult` + `titleSource`. trim·한 줄·1\~100자, 빈 값·초과 400, 남의 대화 404. 목록 응답에도 `titleSource`.
* 첫 턴이 정상 완료되면 아웃박스로 ai `POST /internal/v1/agent-chats/titles` 1회 요청(질문 ≤1000자·답변 앞 1500자, chatId·userId 미전송) → `title_source IN ('DEFAULT','QUESTION')` 조건부 UPDATE → 사용자 이벤트 스트림 알림. 422·실패는 임시 제목 유지.
* 이름 변경도 같은 알림.

## 판정

* 범위 칩만 있는 첫 질문 → 제목 `새 대화`.
* USER로 바꾼 뒤 늦게 온 AI 응답은 무시.
* 두 번째 턴은 AI 제목을 요청하지 않음.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1431",
  "uuid": "49992c25-d95d-405a-bb5b-cd9c8d42d3ed",
  "title": "에이전트 채팅 제목이 첫 질문의 범위 이름을 그대로 담고 바꿀 수 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1431/에이전트-채팅-제목이-첫-질문의-범위-이름을-그대로-담고-바꿀-수-없다",
  "gitBranchName": "feature/app-1431-에이전트-채팅-제목이-첫-질문의-범위-이름을-그대로",
  "createdAt": "2026-10-24T13:31:04.780Z",
  "updatedAt": "2026-10-24T17:01:42.748Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T14:10:10.536Z",
  "startedAt": "2026-10-24T13:31:04.857Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "de2aaeca-eaa9-43d2-ac77-b8d6864faddb",
      "title": "[APP-1431] 채팅 제목 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/298"
    },
    {
      "id": "8c8a19bc-49ad-4319-a30d-84218562987c",
      "title": "[APP-1431] 에이전트 채팅 제목 출처·이름 변경·AI 제목",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/536"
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
      "startedAt": "2026-10-24T13:31:04.780Z",
      "endedAt": "2026-10-24T14:10:10.571Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T14:10:10.571Z",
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
        "id": "APP-1443",
        "title": "채팅 AI 제목을 첫 질문 저장 시점에 답과 병렬로 요청"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### 4053b795-82a6-44fa-9ff4-e34b930df6e9


```json
{
  "id": "4053b795-82a6-44fa-9ff4-e34b930df6e9",
  "attachments": [],
  "createdAt": "2026-10-24T14:10:18.113Z",
  "updatedAt": "2026-10-24T14:10:18.088Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/536 (dev 머지 `06cf9e60`, 배포 안 함)

**된 것**
- `title_source`·`title_ai_requested_at` 열과 백필(`V20261024_2231__agent_chat_title_source.sql`)
- 첫 질문 제목에서 범위 칩 제거(칩만 있으면 `새 대화`)
- `PATCH /v1/agent-chats/{chatId}`(1~100자, 같은 이름 no-op, 남의 대화 404), 응답·목록에 `titleSource`, 제목 변경은 정렬 시각 무변경
- 처음 정상 완료된 턴 → 아웃박스 `TITLE_REQUESTED` → 큐 소비자가 ai `POST /internal/v1/agent-chats/titles`(트랜잭션 밖) → 조건부 UPDATE → `chats.changed`
- PostHog `chat_title_generated`(`outcome`)
- 로컬 `./gradlew spotlessCheck build` 전체 통과, `clean openapi3` 157경로

**안 된 것**
- docs `openapi3-server.yml` 미러, ai 쪽 엔드포인트(별도 담당)
- 재배달 실패(5xx)는 제품 사건에 안 잡힌다

**설계와 달라진 것**
- 실시간 이벤트는 새 이름 대신 기존 `chats.changed {workspaceId}` 재사용(힌트는 값을 싣지 않는 규칙)
- 요청 1회 보장용으로 `title_ai_requested_at` 열을 더했다
```


#### 21d4b7cb-25ba-45f1-997f-8e27f5c60c65


```json
{
  "id": "21d4b7cb-25ba-45f1-997f-8e27f5c60c65",
  "attachments": [],
  "createdAt": "2026-10-24T13:31:13.852Z",
  "updatedAt": "2026-10-24T13:31:13.833Z",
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
착수합니다. 브랜치 `feature/app-1431-chat-title`.

1. 마이그레이션(`title_source` + 백필)과 도메인(범위 칩 제거, 출처 규칙)
2. `PATCH /v1/agent-chats/{chatId}`와 응답 `titleSource`
3. 정산에서 첫 완료 턴이면 아웃박스 → 큐 소비자가 ai 제목 호출(트랜잭션 밖) → 조건부 UPDATE → `chats.changed`
4. 테스트·문서·계약
```

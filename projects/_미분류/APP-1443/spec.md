# APP-1443 — 채팅 AI 제목을 첫 질문 저장 시점에 답과 병렬로 요청

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1443/채팅-ai-제목을-첫-질문-저장-시점에-답과-병렬로-요청)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

<issue id="49992c25-d95d-405a-bb5b-cd9c8d42d3ed" label="APP-1431" href="https://linear.app/minswon/issue/APP-1431/에이전트-채팅-제목이-첫-질문의-범위-이름을-그대로-담고-바꿀-수-없다" />(<pull-request id="a6433446-2810-42db-8c69-5dce93062e0c" label="team-minswon/heymoa-server#536" href="https://linear.app/minswon/review/app-1431-에이전트-채팅-제목-출처이름-변경ai-제목-f6e90736ce95" />)은 첫 턴이 정상 완료된 뒤에야 ai `POST /internal/v1/agent-chats/titles`를 부른다. 답 생성(수십 초)을 기다린 뒤 큐 소비·ai 호출·`chats.changed`·웹 재조회가 이어져 제목이 늦게 보인다.

## 변경

* 제목 요청 아웃박스 이벤트를 대화의 첫 사용자 메시지(첫 질문 턴)가 저장되는 트랜잭션에서 남긴다. `answer`는 빈 문자열.
* `title_ai_requested_at` 1회 기록, 조건부 UPDATE(`title_source IN ('DEFAULT','QUESTION')`), `chats.changed`, `chat_title_generated` 계측은 유지.
* 범위 칩만 있어 본문이 빈 질문은 요청하지 않는다.
* "처음 정상 완료된 턴에서 요청" 경로는 제거한다.

## 완료 조건

* 첫 질문 저장 시 이벤트 1개, 두 번째 질문·빈 질문에서는 없음
* USER 이름 보호 레이스 테스트 유지
* `./gradlew spotlessCheck build` 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1443",
  "uuid": "8bbdf3ff-c326-4c49-9431-f0a43df08d42",
  "title": "채팅 AI 제목을 첫 질문 저장 시점에 답과 병렬로 요청",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1443/채팅-ai-제목을-첫-질문-저장-시점에-답과-병렬로-요청",
  "gitBranchName": "feature/app-1443-채팅-ai-제목을-첫-질문-저장-시점에",
  "createdAt": "2026-10-24T17:01:42.450Z",
  "updatedAt": "2026-10-24T17:18:10.045Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:18:10.024Z",
  "startedAt": "2026-10-24T17:01:42.554Z",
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
      "id": "d5a93772-c93c-4076-80a6-225313c8f8d4",
      "title": "[APP-1443] 채팅 AI 제목을 첫 질문 저장 시점에 답과 병렬로 요청",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/537"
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
      "startedAt": "2026-10-24T17:01:42.450Z",
      "endedAt": "2026-10-24T17:18:10.040Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:18:10.040Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1443",
  "uuid": "8bbdf3ff-c326-4c49-9431-f0a43df08d42",
  "title": "채팅 AI 제목을 첫 질문 저장 시점에 답과 병렬로 요청",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:01:42.450Z",
  "updatedAt": "2026-10-24T17:18:10.045Z",
  "url": "https://linear.app/minswon/issue/APP-1443/채팅-ai-제목을-첫-질문-저장-시점에-답과-병렬로-요청"
}
```

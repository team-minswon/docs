# APP-1464 — 할 일 변경 이력과 목록에 외부 에이전트 연결이 드러나지 않음

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1464/할-일-변경-이력과-목록에-외부-에이전트-연결이-드러나지-않음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

외부 에이전트가 할 일을 만들고 고치면(<issue id="d906b271-0cfa-4840-a208-2c721d62acc7" label="APP-1461" href="https://linear.app/minswon/issue/APP-1461/mcp-할-일-변경-도구와-상태-변경-위임-범위" />) 판 이력에 `changeSource = EXTERNAL_AGENT` 와 그 연결(`delegation_id`)이 남는다. 그러나 web 이 읽는 응답에는 연결이 없다.

* 변경 이력 `GET /v1/workspaces/{ws}/projects/{p}/tasks/{t}/revisions` 는 `changeSource`·`changedBy` 만 준다. 어느 연결이 바꿨는지(연결 이름)가 없다
* 할 일 목록(`GET /v1/workspaces/{ws}/tasks`, `…/projects/{p}/tasks`)에는 누가 마지막으로 바꿨는지가 없다

그래서 web(<issue id="38cf86ae-a839-403d-bc31-8855132acc5f" label="APP-1369" href="https://linear.app/minswon/issue/APP-1369/에이전트-할-일-변경-화면-허용-선택-변경-표시-되돌리기" />)이 「에이전트 · 연결 이름」을 이력과 목록에 표시하지 못한다.

## 하는 것

- [ ] 변경 이력의 판마다 외부 에이전트가 바꾼 판이면 그 연결(ID·이름)을 싣는다
- [ ] 할 일 목록의 항목마다 지금 판이 외부 에이전트 변경이면 그 연결 이름과 시각을 싣는다
- [ ] DocsTest 로 계약을 만들고 docs 미러·web 사본을 같은 흐름에서 옮긴다

## 완료 기준

- [ ] 외부 에이전트가 고친 할 일의 이력 판에 연결 이름이 나오고, 멤버·회의 확정 판에는 없다
- [ ] 목록에서 지금 판이 외부 에이전트 변경인 할 일에만 표시가 실리고, 멤버가 이어서 고치면 사라진다
- [ ] `./gradlew spotlessCheck build` 통과, `./gradlew clean openapi3` 경로 수가 그대로다(응답 필드만 는다)

---

* 상위: <issue id="38cf86ae-a839-403d-bc31-8855132acc5f" label="APP-1369" href="https://linear.app/minswon/issue/APP-1369/에이전트-할-일-변경-화면-허용-선택-변경-표시-되돌리기" /> (web 이 이 응답을 쓴다)
* spec: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1369/spec.md`
```

### Linear 댓글 원문

#### 댓글 4f0791c0-5d7e-496c-8277-b5d8b562f8a2

```json
{
  "id": "4f0791c0-5d7e-496c-8277-b5d8b562f8a2",
  "attachments": [],
  "createdAt": "2026-10-27T22:03:39.466Z",
  "updatedAt": "2026-10-27T22:03:39.362Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/546 (dev 에 `a105bf0a` 로 병합) · 계약 미러: https://github.com/team-minswon/docs/pull/312 (`14f2f2b5`)

**된 것**
- 할 일 변경 이력 판에 `connection{delegationId, name}` 이 실립니다. 외부 에이전트가 바꾼 판에만 채우고 멤버·앱 안 에이전트·회의 확정 판은 null 입니다 — `ProjectTaskQueryDaoIT`
- 할 일 목록 항목에 `externalAgentChange{connectionName, changedAt}` 이 실립니다. 지금 판을 외부 에이전트가 썼을 때만 채우고, 멤버가 이어서 고치면 빠집니다. 프로젝트 목록·워크스페이스 목록 둘 다 같습니다 — `ProjectTaskQueryDaoIT`
- `./gradlew spotlessCheck build` 통과, `clean openapi3` 경로 수 159 그대로. 계약 미러를 server 병합 전에 옮겼습니다(리뷰 지적 반영). Codex 재리뷰 지적 없음

**안 된 것**
- web 계약 사본 동기화·클라이언트 재생성과 화면 표시는 상위 APP-1369 에서 합니다
- 운영 배포는 아직입니다. web(APP-1369)보다 먼저 배포합니다
- 큰 워크스페이스에서 목록 쿼리(왼쪽 조인 둘) 소요 시간 변화는 재지 않았습니다. 지금 판은 `(task_id, revision)` 유일 인덱스로 찾습니다

**설계와 달라진 것**
- spec 은 두 필드를 공개 목록·이력 응답에 더한다고만 적었는데, 같은 응답 DTO 를 쓰는 앱 안 에이전트 내부 경로(할 일 목록·후보·쓰기·이력 읽기)에도 같은 필드가 실립니다. ai 는 모르는 필드를 무시해 동작은 같습니다. 계약 미러에 함께 반영했습니다
```

#### 댓글 fb9d4d98-5355-4481-954c-209a81736605

```json
{
  "id": "fb9d4d98-5355-4481-954c-209a81736605",
  "attachments": [],
  "createdAt": "2026-10-27T21:37:46.964Z",
  "updatedAt": "2026-10-27T21:37:46.943Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수합니다. 브랜치 `feature/app-1464-task-agent-connection`(dev 기준), plan `docs/issues/APP-1464-task-agent-connection/plan.md`.

1. 변경 이력 판에 외부 에이전트 연결(ID·이름)을 싣습니다 — 판을 읽은 뒤 연결 이름을 한 번 더 읽습니다
2. 할 일 목록 항목에 「지금 판이 외부 에이전트 변경이면 연결 이름·시각」을 싣습니다 — 목록 조회가 모두 지나는 한 곳에서 지금 판과 연결을 조인합니다

`ProjectTaskResponse` 는 앱 안 에이전트 내부 경로도 같이 써서 그쪽 응답에도 같은 필드가 실립니다. ai 는 모르는 필드를 무시합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1464",
  "uuid": "d7d852ea-742a-43af-b096-5aeac0f933b2",
  "title": "할 일 변경 이력과 목록에 외부 에이전트 연결이 드러나지 않음",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1464/할-일-변경-이력과-목록에-외부-에이전트-연결이-드러나지-않음",
  "gitBranchName": "feature/app-1464-할-일-변경-이력과-목록에-외부",
  "createdAt": "2026-10-27T21:32:34.494Z",
  "updatedAt": "2026-10-27T22:53:48.994Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T22:03:17.460Z",
  "startedAt": "2026-10-27T21:36:05.004Z",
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
      "id": "2b45accd-7b9f-4449-a22c-572328dd0e31",
      "title": "[APP-1464] 할 일 변경 이력·목록의 외부 에이전트 연결 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/312"
    },
    {
      "id": "8df91c9d-529c-45b5-9b9d-336304799a60",
      "title": "[APP-1464] 할 일 변경 이력과 목록에 외부 에이전트 연결 싣기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/546"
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
      "startedAt": "2026-10-27T21:32:34.494Z",
      "endedAt": "2026-10-27T21:36:05.026Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T21:36:05.026Z",
      "endedAt": "2026-10-27T22:03:17.506Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T22:03:17.506Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-68] 에이전트 검색과 할 일 관리",
  "projectId": "7dfed331-6859-4de2-8345-4b5082d67f42",
  "parentId": "APP-1369",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1461",
        "title": "MCP 할 일 변경 도구와 상태 변경 위임 범위"
      },
      {
        "id": "APP-1368",
        "title": "외부 에이전트 MCP 도구 확장 — 검색 · 회의 요약과 안건 · 할 일 변경 · 상태 변경 위임"
      }
    ],
    "duplicateOf": null
  }
}
```

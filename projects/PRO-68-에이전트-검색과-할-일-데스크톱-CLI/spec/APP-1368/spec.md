# APP-1368 — 외부 에이전트 MCP 도구 확장 — 검색 · 회의 요약과 안건 · 할 일 변경 · 상태 변경 위임

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1368/외부-에이전트-mcp-도구-확장-검색-회의-요약과-안건-할-일-변경-상태-변경-위임)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

MCP 도구 8개는 목록 넘기기, ID로 하나 읽기, 화면 주소 반환뿐이고 검색이 없다. 그래서 외부 에이전트는 질문 하나에 답하려고 항목 목록을 커서로 끝까지 넘긴다. 할 일은 멤버가 화면에서(`ProjectTaskController`), 앱 안 챗봇이 내부 경로에서(`InternalProjectAgentController`, `changeSource = AGENT_CHAT`) 승인 없이 바로 바꾸는데, 외부 에이전트만 바꾸지 못한다.

위임(`AgentDelegation`)에는 사용자·워크스페이스·만료만 있고 요청 종류가 없다. OAuth 범위도 `mcp:read` 하나뿐이고 `McpToolFactory`는 읽기 도구만 만든다. MCP 응답의 `source.revisionBy`는 변경 이력에 `approval_id`가 없으면 모두 `MEMBER`로 돌려준다. 그래서 챗봇이 바꾼 할 일도 멤버가 바꾼 것으로 보인다.

이 이슈가 끝나면 외부 에이전트가 MCP로 검색하고, 회의 요약과 안건을 읽고, "상태 변경"을 허용한 위임에서는 할 일을 바로 만들고 고친다. 바뀐 할 일은 외부 에이전트가 바꾼 것으로 구분된다.

범위를 넓혔다(10/27). <issue id="297c197c-2d6c-4a88-96e4-6a211e989dff" label="APP-1269" href="https://linear.app/minswon/issue/APP-1269/결정사항할-일의-명시적-승인-기반-프로젝트-승계-계약" /> 뒤로 「프로젝트에 추가」 스위치가 기본 꺼짐이라, 회의록에만 남은 결정·할 일이 MCP·검색 어디서도 안 보인다. 그래서 회의록 항목·회의 상세·회의 간 연결 읽기 도구, 할 일 조건 조회, `kind=AGENDA` 제거, 회의록 항목 검색(ai 색인 축 추가)을 이 이슈에 더하고 레포·리뷰 단위로 나눴다.

## 하는 것

- [ ] <issue id="88c7a472-8fc6-4d8e-8966-f726d9fe9da1" label="APP-1460" href="https://linear.app/minswon/issue/APP-1460/mcp-읽기-도구-확장-회의록-항목-회의-상세-회의-간-연결-회의-요약-안건-할-일-조건" /> MCP 읽기 도구 확장 — 회의록 항목 · 회의 상세 · 회의 간 연결 · 회의 요약 · 안건 · 할 일 조건 (server)
- [ ] <issue id="8a3853dd-ba29-4560-adbe-1abe9011f9f6" label="APP-1459" href="https://linear.app/minswon/issue/APP-1459/회의록-항목-변경분-내부-경로와-회의-승인-사건" /> 회의록 항목 변경분 내부 경로와 회의 승인 사건 (server)
- [ ] <issue id="401b1a0c-e0f1-4add-b34c-5b3e8d15c42c" label="APP-1462" href="https://linear.app/minswon/issue/APP-1462/회의록-항목-색인-축-승인-사건-따라잡기-검색-경로" /> 회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로 (ai)
- [ ] <issue id="fa7ae219-3061-4ae4-8162-2c1d2a8f2a80" label="APP-1463" href="https://linear.app/minswon/issue/APP-1463/mcp-검색-도구-전사-명제-안건-지식-회의록-항목" /> MCP 검색 도구 — 전사 · 명제 · 안건 · 지식 · 회의록 항목 (server)
- [ ] <issue id="d906b271-0cfa-4840-a208-2c721d62acc7" label="APP-1461" href="https://linear.app/minswon/issue/APP-1461/mcp-할-일-변경-도구와-상태-변경-위임-범위" /> MCP 할 일 변경 도구와 상태 변경 위임 범위 (server)

## 안 하는 것

* 결정과 리뷰 항목의 생성·수정, 할 일 삭제. PRD "안 하는 것"에 이유가 있다
* 위임 범위를 고르는 화면. <issue id="38cf86ae-a839-403d-bc31-8855132acc5f" label="APP-1369" href="https://linear.app/minswon/issue/APP-1369/에이전트-할-일-변경-화면-허용-선택-변경-표시-되돌리기" />가 맡는다. 이 이슈는 API와 판정까지 만든다
* 화면 열기의 Desktop 이동. `open_screen` 응답은 그대로 두고, <issue id="a6d3801e-b7e4-4600-bb88-637e6e028333" label="APP-1370" href="https://linear.app/minswon/issue/APP-1370/heymoa-cli-desktop과-함께-설치-위임-토큰-로그인-화면-이동" />이 같은 주소를 받아 Desktop에서 연다

## 완료 기준

- [ ] 상태 변경을 허용하지 않은 위임으로 할 일 변경 도구를 부르면 거부되고 할 일은 그대로다
- [ ] 허용한 위임으로 할 일을 만들고 상태를 완료로 바꾸면 웹 화면에 바로 반영된다. `source.revisionBy`는 외부 에이전트로 나오고, 앱 안 챗봇이 바꾼 할 일과는 다른 값이다
- [ ] 에이전트가 할 일을 읽은 뒤 멤버가 화면에서 고치면, 에이전트의 변경은 거부되고 멤버의 값이 남는다
- [ ] 위임한 멤버가 권한을 잃은 프로젝트의 고유한 단어로 검색하면 결과·출처·오류 메시지 어디에도 그 프로젝트가 나오지 않는다
- [ ] 같은 질문에 검색 도구로 찾은 결정·근거와 앱 안 챗봇의 답이 어긋나지 않는다
- [ ] 위임을 회수하거나 ADMIN이 워크스페이스의 외부 에이전트를 끄면 다음 검색·쓰기 요청부터 401이 돌아온다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 산출물이 바뀌면 `./gradlew clean openapi3` 뒤 계약 미러 커밋 SHA를 남긴다

## 위험과 열린 질문

* 외부 에이전트가 바꾼 할 일의 신뢰 등급을 `REVIEWED`로 둘지 낮출지 정해야 착수할 수 있다(PRD 열린 결정).
* Claude·ChatGPT에 이미 연결한 OAuth 클라이언트는 `mcp:read`만 등록되어 있다. 쓰기 범위를 받으려면 다시 연결해야 하는지 spec에서 확인한다.

---

* 선행: <issue id="21ce7af1-301f-4d43-898e-53fd8574e0ad" label="APP-1367" href="https://linear.app/minswon/issue/APP-1367/에이전트-검색-내부-경로-허용-범위-검색-내부-요청-인증" />
* 후속: <issue id="38cf86ae-a839-403d-bc31-8855132acc5f" label="APP-1369" href="https://linear.app/minswon/issue/APP-1369/에이전트-할-일-변경-화면-허용-선택-변경-표시-되돌리기" /> · <issue id="a6d3801e-b7e4-4600-bb88-637e6e028333" label="APP-1370" href="https://linear.app/minswon/issue/APP-1370/heymoa-cli-desktop과-함께-설치-위임-토큰-로그인-화면-이동" />
* PRD: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
* 우선순위: 이슈 사이에 먼저 할 근거가 없어 Medium으로 두었다

Source: PRO-68-I02 · docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/docs/issues/PRO-68-I02-server-mcp-search-tasks.md` @ `515e2e6`
```

### Linear 댓글 원문

#### 댓글 74c7d7ca-558d-444e-b719-15d59ee8c8a0

```json
{
  "id": "74c7d7ca-558d-444e-b719-15d59ee8c8a0",
  "attachments": [],
  "createdAt": "2026-10-27T22:53:48.833Z",
  "updatedAt": "2026-10-27T22:53:48.732Z",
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
실사용 확인을 마쳐 Done으로 옮깁니다. 하위 이슈는 PRO-68 묶음(server #545, ai #293)으로 운영에 나갔고, 화면은 APP-1369(server APP-1464 `a105bf0a`, web `9b133b75`)가 붙였습니다.

**된 것** (운영 실사용으로 확인)
- 할 일 변경을 허용한 새 OAuth 연결(Claude)로 `update_tasks`를 불러 기한을 바꾸자 웹 화면에 바로 반영됐습니다. MCP 응답의 `source.revisionBy`는 `EXTERNAL_AGENT`로, 앱 안 챗봇(`AGENT_CHAT`)과 다른 값입니다.
- 웹에서 되돌린 판은 `MEMBER`로 남았습니다.
- `get_connection`·`list_open_tasks`·검색 계열 도구는 같은 연결에서 응답했습니다.

**안 된 것** (실사용으로는 보지 않음, 시험으로만 확인)
- 허용하지 않은 위임의 쓰기 거부
- 읽은 뒤 멤버가 고친 경우의 충돌 거부
- 권한을 잃은 프로젝트가 검색에 새지 않는 것
- 회수하거나 외부 에이전트를 끈 뒤 401

위 넷은 각 하위 이슈의 통합·API 시험이 지킵니다.

**설계와 달라진 것 / 열린 질문의 답**
- 이미 연결한 OAuth 클라이언트는 읽기 전용으로 남습니다. 허용은 연결을 만들 때 정해지므로, 쓰려면 다시 연결해야 합니다. 실사용에서도 그렇게 확인했습니다.
```

#### 댓글 dcef6532-cb35-4fb2-a859-65ea877f5173

```json
{
  "id": "dcef6532-cb35-4fb2-a859-65ea877f5173",
  "attachments": [],
  "createdAt": "2026-10-27T05:48:46.904Z",
  "updatedAt": "2026-10-27T05:48:46.831Z",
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

````markdown
하위 이슈 다섯으로 나눴습니다.

**왜 나눴나**: 회의록에만 남은 결정·할 일(APP-1269 뒤 「프로젝트에 추가」 기본 꺼짐)을 MCP 읽기와 검색에 넣기로 하면서 ai 색인 작업이 생겼습니다. 레포가 둘이라 레포별 분할이 필요하고, server 쪽도 읽기 도구 · 회의록 변경분 · 검색 · 쓰기/위임은 따로 리뷰·되돌릴 수 있는 단위라 나눴습니다.

- APP-1460 MCP 읽기 도구 확장 (server) — 선행 없음
- APP-1459 회의록 항목 변경분 내부 경로와 회의 승인 사건 (server) — 선행 없음
- APP-1462 회의록 항목 색인 축 (ai) — 선행 APP-1459
- APP-1463 MCP 검색 도구 (server) — 선행 APP-1460 · APP-1462
- APP-1461 MCP 할 일 변경 도구와 상태 변경 위임 범위 (server) — 선행 없음

```mermaid
flowchart LR
    A1459[APP-1459 server 회의록 변경분·승인 사건] --> A1462[APP-1462 ai 회의록 색인 축]
    A1462 --> A1463[APP-1463 server MCP 검색]
    A1460[APP-1460 server 읽기 도구] --> A1463
    A1461[APP-1461 server 할 일 변경·위임 범위]
```

이 이슈의 `blocks APP-1369 · APP-1370` 은 그대로 둡니다. APP-1461 의 열린 질문 둘(외부 에이전트가 바꾼 할 일의 신뢰 등급, OAuth 쓰기 범위 재동의)은 원래 이 이슈의 착수 조건입니다.
````

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1368",
  "uuid": "13e9f928-4d51-491c-a377-d5b753c10feb",
  "title": "외부 에이전트 MCP 도구 확장 — 검색 · 회의 요약과 안건 · 할 일 변경 · 상태 변경 위임",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1368/외부-에이전트-mcp-도구-확장-검색-회의-요약과-안건-할-일-변경-상태-변경-위임",
  "gitBranchName": "feature/app-1368-외부-에이전트-mcp-도구-확장-검색-회의",
  "createdAt": "2026-10-22T08:39:15.343Z",
  "updatedAt": "2026-10-27T22:53:55.505Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T22:53:55.479Z",
  "startedAt": "2026-10-27T21:23:17.235Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T08:39:15.343Z",
      "endedAt": "2026-10-27T21:23:17.356Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T21:23:17.356Z",
      "endedAt": "2026-10-27T22:53:55.499Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T22:53:55.499Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-68] 에이전트 검색과 할 일 관리",
  "projectId": "7dfed331-6859-4de2-8345-4b5082d67f42",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1369",
        "title": "에이전트 할 일 변경 화면 — 허용 선택 · 변경 표시 · 되돌리기"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1367",
        "title": "에이전트 검색 내부 경로 — 허용 범위 검색 · 내부 요청 인증"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1464",
        "title": "할 일 변경 이력과 목록에 외부 에이전트 연결이 드러나지 않음"
      },
      {
        "id": "APP-1269",
        "title": "결정사항·할 일의 명시적 승인 기반 프로젝트 승계 계약"
      }
    ],
    "duplicateOf": null
  }
}
```

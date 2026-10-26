# 프로젝트 용어 사전을 없애고 워크스페이스 용어를 한 번에 여러 개 추가한다

- 이슈: [APP-1226](https://linear.app/minswon/issue/APP-1226)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server (web 은 [APP-1227](../APP-1227/spec.md))
- 계약 변경: 있음 — 프로젝트 용어 경로 2개 제거, `POST /v1/workspaces/{workspaceId}/terms/batch` 추가. 스키마는 `openapi3-server.yml` 이 정본
- 선행: APP-1187

## 무엇이 문제인가

- 사용자 결정(2026-10-18): 용어 사전은 워크스페이스 하나만 둔다. 프로젝트 단계는 관리 화면이 둘이 되고 겹침 처리가 필요해 불편하다. 운영에 프로젝트 용어를 쓰는 사용자는 아직 없다.
- 항목 POST 는 용어 하나씩이라 수십~수백 개를 등록하려면 요청을 그만큼 직렬로 보내야 한다.

## 이렇게 만든다

### 프로젝트 용어 사전 제거

- 지운다: `GET/POST/DELETE /v1/workspaces/{w}/projects/{p}/terms[/{termId}]`, 서비스 3개, `ProjectTerm` 도메인·엔티티·저장소, `TermInWorkspaceException` 과 `TERM_IN_WORKSPACE`(409), 프로젝트 조회의 `inWorkspace`.
- 연결 맥락 조립(`BuildTranscriptionContextHandler`)의 `terms` 는 **참석자 이름 → 워크스페이스 용어** 순이다. 같은 용어는 앞의 것 하나만 남고, 글자 합계 상한은 업체에 보내는 자리가 뒤에서부터 자른다(그대로).
- 마이그레이션 `V20261018_2030__drop_project_terms.sql` 이 `project_terms` 를 DROP 한다. 버리는 데이터는 그 표의 모든 행이고 **되돌릴 수 없다**(SQL 주석에 적었다). `workspace_terms` 는 건드리지 않는다. 먼저 적용된 `V20261018_1704` 는 이름을 옮기지 않았다.

### 일괄 추가

`POST /v1/workspaces/{workspaceId}/terms/batch` 본문 `{ "terms": ["…", …] }`(1~100개), 항상 200.

```json
{ "added":    [{ "termId": "…", "term": "k8s" }],
  "existing": [{ "termId": "…", "term": "Kafka" }],
  "rejected": [{ "term": "Redis", "reason": "LIMIT" }] }
```

- **부분 성공이다.** 항목 POST 와 같은 규칙(앞뒤 공백·제어문자 정리, 대소문자 무시, 멱등)을 목록에 적용하되 **한도를 넘어도 409 로 전체를 막지 않는다.** 일괄 입력은 「들어갈 만큼 넣고 나머지를 알려 주는」 쪽이 맞다 — 200개 가운데 3개가 넘쳤다고 197개를 버리면 사용자가 다시 골라야 한다. 항목 POST 의 409 `TERM_LIMIT_EXCEEDED` 는 그대로다.
- 분류는 입력 순서대로 한다(순수 규칙 `TermBatch`): 빈 항목 → `BLANK`, 40자 초과 → `TOO_LONG`(응답에는 앞 40자만), 입력 안에서 앞에 같은 용어가 있으면 조용히 건너뜀(응답에 싣지 않는다), 이미 사전에 있으면 `existing`(한도를 쓰지 않는다), 새 용어는 남은 자리까지 `added`, 넘치면 `LIMIT`. 사유 enum 은 `LIMIT · TOO_LONG · BLANK` 이고 `ExposedEnumContractTest` 가 값을 지킨다.
- 길이·빈 항목은 요청 전체를 400 으로 막지 않는다 — 요청 크기(1~100개)만 400 이다.
- **동시성**: 워크스페이스 행을 잠근 뒤(`findByIdForUpdate`) 멤버를 확인하고 센다. 한도 직전에 일괄 둘이 동시에 와도 한도를 못 넘고 넘친 쪽은 `LIMIT` 으로 돌려받는다(IT 로 고정).
- 로그는 개수만 남긴다(`requested · added · existing · rejected`). 용어 원문은 남기지 않는다.
- 멤버 전원이 쓴다.

## 시험

- 순수 규칙 `TermBatchTest`(정규화·입력 내 중복·길이 경계·한도), `AddWorkspaceTermsServiceTest`, IT(`AddWorkspaceTermsServiceIT`: 건너뛰기 혼합, 한도 직전 동시 일괄, 멤버 아님), 문서화 시험(`WorkspaceTermBatchDocsTest`), `BuildTranscriptionContextHandlerTest`(워크스페이스 용어만), `ExposedEnumContractTest`.
- `clean openapi3` 경로 수 132 → 131(프로젝트 용어 2 제거, batch 1 추가).

## 완료 기준

- 프로젝트 용어 API·표가 없고, 일괄 추가가 한 요청으로 들어갈 만큼 넣고 나머지를 사유와 함께 돌려준다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1226](https://linear.app/minswon/issue/APP-1226/용어-사전이-프로젝트와-워크스페이스로-나뉘어-있고-한-번에-여러-개-등록할-수-없습니다-server). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

* 사용자 결정(2026-10-18): 용어 사전은 워크스페이스 하나만 둔다. 프로젝트 용어 사전은 하지 않는다.
* 워크스페이스 사전은 항목 POST 한 번에 용어 하나만 넣을 수 있어 수십\~수백 개를 등록하려면 요청을 직렬로 보내야 한다.

## 할 일

* 프로젝트 용어 사전 API(`GET/POST/DELETE /v1/workspaces/{w}/projects/{p}/terms`)·서비스·엔티티·`TERM_IN_WORKSPACE` 제거, 연결 맥락 terms 를 참석자 이름 → 워크스페이스 용어로, `project_terms` 표 DROP 마이그레이션.
* `POST /v1/workspaces/{w}/terms/batch` 추가: `{terms: string[]}` 최대 100개, 한 트랜잭션에서 워크스페이스 행을 잠그고 한도까지 넣고 나머지는 `rejected`(LIMIT/TOO_LONG/BLANK). 한도 초과를 409 로 막지 않는다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1226",
  "uuid": "9c099f99-1ca1-4ea2-9422-5b020c90a5d6",
  "title": "용어 사전이 프로젝트와 워크스페이스로 나뉘어 있고 한 번에 여러 개 등록할 수 없습니다 (server)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1226/용어-사전이-프로젝트와-워크스페이스로-나뉘어-있고-한-번에-여러-개-등록할-수-없습니다-server",
  "gitBranchName": "feature/app-1226-용어-사전이-프로젝트와-워크스페이스로-나뉘어-있고-한",
  "createdAt": "2026-10-18T10:53:14.058Z",
  "updatedAt": "2026-10-18T11:27:55.404Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T11:21:13.143Z",
  "startedAt": "2026-10-18T10:53:21.259Z",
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
      "id": "eb3b4612-dd12-4a86-98b2-253c514cb3bf",
      "title": "[APP-1226] 프로젝트 용어 사전을 없애고 워크스페이스 용어 일괄 추가 API를 더한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/485"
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
      "startedAt": "2026-10-18T10:53:14.058Z",
      "endedAt": "2026-10-18T10:53:21.275Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T10:53:21.275Z",
      "endedAt": "2026-10-18T11:21:13.161Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T11:21:13.161Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-61] 전사 인식 맥락과 용어 사전",
  "projectId": "eac85311-3cd6-43df-8342-117cf425c9ae",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1227",
        "title": "용어 사전에 한 번에 여러 개를 등록할 수 없고 프로젝트 용어 사전 창이 따로 있습니다 (web)"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-69",
    "uuid": "eac85311-3cd6-43df-8342-117cf425c9ae",
    "name": "[PRO-61] 전사 인식 맥락과 용어 사전",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:50:04.977Z",
    "url": "https://linear.app/minswon/project/pro-61-전사-인식-맥락과-용어-사전-2c37c46d4c87"
  }
}
```


### 댓글



#### 3ba857fa-08d6-4ed1-b9e3-75033c5d726c


```json
{
  "id": "3ba857fa-08d6-4ed1-b9e3-75033c5d726c",
  "attachments": [],
  "createdAt": "2026-10-18T11:27:55.441Z",
  "updatedAt": "2026-10-18T11:27:55.404Z",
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
머지: https://github.com/team-minswon/heymoa-server/pull/485 (dev e37183b0d)

**된 것**
- 프로젝트 용어 사전 API 3개·서비스·엔티티·`TERM_IN_WORKSPACE`·`inWorkspace` 제거, `V20261018_2030__drop_project_terms.sql`(되돌릴 수 없음을 SQL 주석에 적음), 연결 맥락 terms = 참석자 이름 → 워크스페이스 용어
- `POST /v1/workspaces/{w}/terms/batch` 부분 성공(최대 100개, LIMIT/TOO_LONG/BLANK). `spotlessCheck build` 통과(IT: 건너뛰기 혼합·한도 직전 동시 일괄·멤버 아님)
- 계약 미러: docs `fef8e199`(로컬, push 전). 경로 132 → 131

**안 된 것**
- 배포는 하지 않았습니다(감독이 배포). web 은 batch 404/405 면 항목 POST 직렬로 대체 동작합니다.

**설계와 달라진 것**
- 사용자 결정으로 범위가 바뀌어 프로젝트 일괄 추가는 만들지 않았고 프로젝트 사전을 제거했습니다.
```


#### a66e4fe4-b775-4a74-9198-0cdad3ed61d7


```json
{
  "id": "a66e4fe4-b775-4a74-9198-0cdad3ed61d7",
  "attachments": [],
  "createdAt": "2026-10-18T10:53:23.831Z",
  "updatedAt": "2026-10-18T10:53:23.813Z",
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
착수합니다. 항목 POST 와 같은 규칙(멱등·대소문자 무시·워크스페이스 겹침)을 목록 하나에 적용하는 batch 서비스를 만듭니다. 한도 초과는 409 로 전체를 막지 않고 가능한 만큼 넣고 나머지를 `rejected` 로 돌려줍니다(일괄 입력의 부분 성공). 순서는 서비스 → 컨트롤러 → 단위·통합·문서화 시험 → docs 계약 반영입니다.
```

# 워크스페이스를 만들 때 기본 프로젝트 「일반」을 함께 만든다

- 이슈: [APP-1179](https://linear.app/minswon/issue/APP-1179) — 후속 [APP-1183](https://linear.app/minswon/issue/APP-1183)(web)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

Google 가입 때 만드는 기본 워크스페이스(`ProvisionGoogleUserHandler`)와 사용자가 만드는 워크스페이스(`CreateWorkspaceService`) 모두 프로젝트가 없다. 회의는 프로젝트 안에만 생기므로 처음 쓰는 사람이 「프로젝트 만들기 → 회의 만들기」 순서를 거쳐야 한다.

## 이렇게 만든다

- 두 경로 모두 워크스페이스를 저장한 뒤 `WorkspaceCreatedEvent`(shared)를 낸다. project 의 `CreateDefaultProjectOnWorkspaceCreated` 가 **같은 트랜잭션 안의 동기 리스너**로 받아 「일반」 프로젝트를 저장한다. 리스너가 던지면 워크스페이스와 가입도 같이 롤백된다.
- 이벤트로 가른 이유: 층 순서에서 workspace · auth 는 project 보다 아래라 둘이 project 를 직접 부르면 도메인 후방 import 가 된다(`BoundaryRuleTest`). 초대 알림이 같은 방식을 쓴다.
- 이름 상수는 `Project.DEFAULT_NAME`("일반")이다.
- 이벤트 처리 시점 기준선(`event-listener-timing.txt`)에 리스너 한 줄과 발행 두 줄을 더했다. 가입 경로의 발행은 호출자 `ResolveOAuthUserHandler` 의 트랜잭션에 기댄다.

## 하지 않은 것

- **이미 프로젝트가 없는 기존 워크스페이스를 채우는 일**: 하지 않았다. web 의 프로젝트 0 빈 상태가 그대로 받는다.
- **롤백 시 함께 사라지는지 보는 통합 시험**: 더하지 않았다(기준선 안내가 권하는 시험이다).

## 완료 기준

- 새 가입과 새 워크스페이스에 「일반」 프로젝트가 생긴다. 운영에서 실제 가입으로 확인하는 일이 남아 있다.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1179/가입하거나-워크스페이스를-만들어도-프로젝트가-없어-회의를-만들기-전에-프로젝트부터-만들어야-합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

Google 가입 때 만들어지는 기본 워크스페이스(`ProvisionGoogleUserHandler`)와 사용자가 만드는 워크스페이스(`CreateWorkspaceService`)에 프로젝트가 없습니다. 회의(노트)는 프로젝트 안에만 생기므로 첫 사용자가 「프로젝트 만들기 → 회의 만들기」를 거쳐야 합니다.

## 할 일

* 워크스페이스가 만들어지면 같은 트랜잭션에서 「일반」 프로젝트를 하나 만듭니다. 가입 경로와 워크스페이스 생성 경로 둘 다
* 낮은 층(workspace·auth)이 높은 층(project)을 import 하지 못하므로 `WorkspaceCreatedEvent`(shared)를 발행하고 project 가 동기 리스너로 받습니다(초대 알림과 같은 방식)
* 단위 테스트, 경계·이벤트 시점 테스트 통과

## 하는 일 아닌 것

이미 프로젝트가 없는 기존 워크스페이스의 일괄 채우기(web 온보딩의 「첫 프로젝트 만들기」가 그대로 받아 줍니다). web 변경은 별도 이슈.
```

### Linear 댓글 원문

#### 댓글 da2a224d-a958-4a9e-9265-7beafaf968ab

```json
{
  "id": "da2a224d-a958-4a9e-9265-7beafaf968ab",
  "attachments": [],
  "createdAt": "2026-10-18T07:01:51.892Z",
  "updatedAt": "2026-10-18T07:01:51.841Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/469 (dev d97b49ac), 운영 배포 완료(1c16a305).

**된 것**
- 워크스페이스가 만들어지면(Google 가입, 사용자가 만드는 워크스페이스) 같은 트랜잭션에서 「일반」 프로젝트를 만듭니다. `WorkspaceCreatedEvent`(shared) → project 의 동기 리스너
- 단위 시험과 이벤트 시점 기준선 갱신. `spotlessCheck build` 통과

**안 된 것**
- 운영에서 실제 가입·워크스페이스 생성으로 「일반」이 생기는지는 아직 확인 전입니다
- 이미 프로젝트가 없는 기존 워크스페이스는 채우지 않았습니다
- 롤백 시 같이 사라지는지 보는 통합 시험은 더하지 않았습니다(기준선 안내가 권함)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1179",
  "uuid": "05c5038b-b6e1-47a6-bfbe-e1ec52c167ac",
  "title": "가입하거나 워크스페이스를 만들어도 프로젝트가 없어 회의를 만들기 전에 프로젝트부터 만들어야 합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1179/가입하거나-워크스페이스를-만들어도-프로젝트가-없어-회의를-만들기-전에-프로젝트부터-만들어야-합니다",
  "gitBranchName": "feature/app-1179-가입하거나-워크스페이스를-만들어도-프로젝트가-없어",
  "createdAt": "2026-10-18T06:05:10.310Z",
  "updatedAt": "2026-10-18T07:42:43.505Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T06:17:26.711Z",
  "startedAt": "2026-10-18T06:05:10.476Z",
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
      "id": "0af59384-4a5d-41af-a702-394793753d85",
      "title": "[APP-1179] 가입하거나 워크스페이스를 만들면 기본 프로젝트 「일반」을 함께 만듭니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/469"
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
      "startedAt": "2026-10-18T06:05:10.310Z",
      "endedAt": "2026-10-18T06:17:26.731Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T06:17:26.731Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1183",
        "title": "기본 프로젝트가 생겨도 시작하기 체크리스트와 도움말이 「프로젝트 만들기」를 첫 단계로 안내합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

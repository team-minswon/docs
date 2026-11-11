# 회의 없이 임시 참여자를 만드는 워크스페이스 API

> 설정의 임시 참여자 탭에서 이름만으로 임시 참여자를 미리 만든다. 회의에 붙이지 않으므로 목록에는 「회의록 0개」로 선다.

- 이슈: [APP-1457](https://linear.app/minswon/issue/APP-1457) (server) · [APP-1458](https://linear.app/minswon/issue/APP-1458) (web)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server, heymoa-web
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `POST /v1/workspaces/{workspaceId}/guests` 와 `CreateWorkspaceGuestRequest` 추가 (같은 브랜치에서 미러)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 5a4e7e5`, server `origin/dev @ f8f039da`

## 문제

임시 참여자(계정 없이 회의에 참여하는 사람)를 만드는 길이 회의 화면 하나뿐이다. `POST /v1/notes/{noteId}/participants/guests` 는 만들기와 회의에 넣기를 한 요청으로 묶는다. 두 일을 나누면 화면이 두 번 부르고, 그 사이 실패하면 어느 회의에도 안 붙은 사람이 남기 때문이다.

그래서 설정의 임시 참여자 탭은 목록·이름 변경·연동·삭제만 있고, 회의 전에 사람을 미리 세워 둘 수 없다. 어느 회의에도 안 붙은 사람은 이번에는 사고가 아니라 목적이다.

## 설계

**회의와 무관한 생성 경로를 워크스페이스 아래에 둔다.** `POST /v1/workspaces/{workspaceId}/guests` 가 이름 하나를 받아 임시 참여자 한 명을 만들고 201 로 돌려준다. 응답은 목록 항목(`WorkspaceGuestResponse`)과 같은 모양이고 `noteCount` 는 0 이다. 화면은 응답을 따로 그리지 않고 목록을 다시 읽는다.

**권한은 멤버 누구나다.** 회의의 「참여자 추가」가 이미 멤버 누구에게나 임시 참여자를 만들게 한다. 회의 없이 만드는 길만 ADMIN 으로 좁히면 같은 결과를 회의를 하나 거쳐 얻게 될 뿐이다. 이름 변경·연동·삭제가 ADMIN 인 것은 이미 쌓인 회의 기록과 화자 연결을 바꾸기 때문이고, 만들기는 아무것도 바꾸지 않는다. 멤버가 아니면 목록 조회와 같이 404 `WORKSPACE_NOT_FOUND` 다.

**이름 규칙은 기존과 같다.** 정규화(제어문자를 공백으로 접고 앞뒤를 자름)와 1~100자 판정은 도메인 `WorkspaceGuest.create` 가 하고, 요청 DTO 가 같은 기준(`@NormalizedNotBlank`·`@TrimmedSize`)으로 먼저 걸러 400 으로 돌려준다. 같은 이름을 막지 않는다 — 동명이인이 정상 입력이다. web 은 이름 변경 창과 같이 30자로 받는다.

**워크스페이스 삭제와 겹치는 쓰기다.** 임시 참여자 행은 워크스페이스를 FK 로 가리킨다. 잠그지 않은 멤버 확인 뒤 INSERT 하면, 그 사이 커밋된 워크스페이스 삭제 때문에 FK 위반 500 으로 끝난다. 멤버 행을 `FOR SHARE` 로 잡고(`requireMemberForShare`) 만든다. 워크스페이스 삭제가 멤버 행을 지우므로 둘이 줄을 선다.

```mermaid
sequenceDiagram
    participant W as web 설정 탭
    participant S as server
    participant DB as DB
    W->>S: POST /v1/workspaces/{id}/guests { displayName }
    S->>DB: 멤버 행 FOR SHARE (없으면 404)
    S->>DB: workspace_guests INSERT
    S-->>W: 201 { guestId, displayName, noteCount: 0, createdAt }
    W->>S: GET /v1/workspaces/{id}/guests (목록 다시 읽기)
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 회의 생성 API 의 `noteId` 를 선택으로 바꾼다 | 경로가 노트 아래라 노트 없이 부르는 모양이 어색하고, 그 API 의 「만들기와 넣기를 묶는다」 계약이 흐려진다 |
| ADMIN 만 만든다 | 멤버는 회의 화면에서 이미 만들 수 있어 막는 효과가 없다. 설정 탭에서만 버튼이 안 보여 헷갈린다 |
| 같은 이름이 있으면 거절한다 | 회의 화면과 규칙이 갈린다. 동명이인을 만들 길이 없어진다 |

## 범위 밖

- 회의 화면의 「참여자 추가」 창과 기존 생성 경로는 그대로 둔다
- 이름 변경·연동·삭제의 권한과 동작은 바꾸지 않는다

## 실패와 되돌리기

**새 경로 하나와 서비스 하나가 늘 뿐이다.** 마이그레이션이 없고 기존 경로의 동작이 바뀌지 않는다. 되돌리려면 web 의 버튼을 먼저 빼고 server 경로를 지운다. 그 사이 만들어진 임시 참여자는 일반 임시 참여자와 같아서 남겨도 된다.

**web 이 server 보다 먼저 나가면 버튼이 404 를 받는다.** web 은 실패를 창 안에 서버 문구로 보이므로 데이터는 안 깨진다. 배포 순서는 server → web 이다.

감지: 생성마다 `임시 참여자 생성 완료: workspaceId=…, userId=…, guestId=…` INFO 한 줄이 남는다(이름은 사람이 쓴 글이라 싣지 않는다).

## 열린 질문

없음.

## 성공 기준

- [ ] 멤버가 부르면 201 과 `noteCount: 0` 인 항목을 받고, 곧바로 목록 조회에 그 사람이 보인다 (`CreateWorkspaceGuestServiceIT`)
- [ ] 멤버가 아니면 404, 빈 이름·100자 초과는 서비스에 닿기 전에 400 이다 (`WorkspaceGuestControllerDocsTest`)
- [ ] 설정 탭에서 「추가」로 만든 사람이 목록에 「회의록 0개」로 서고, 실패하면 창이 닫히지 않고 서버 문구가 보인다 (`guests-settings.test.tsx`, 목 모드 화면)

## 구현 기록

- server: 브랜치 `feature/app-1457-workspace-guest-create` — `CreateWorkspaceGuestService`, `WorkspaceGuestController#createWorkspaceGuest`
- web: 브랜치 `feature/app-1458-settings-guest-add` — 설정 임시 참여자 탭의 「추가」 버튼과 이름 입력 창, `openapi3.yml` 미러와 `pnpm orval`

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1457/회의-없이-임시-참여자를-만드는-워크스페이스-api)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

설정의 「임시 참여자」 탭에서 이름만 넣어 임시 참여자(계정 없이 회의에 참여하는 사람)를 미리 만들 수 있습니다. 만든 사람은 어느 회의에도 붙지 않은 채(회의록 0개) 워크스페이스 목록과 회의의 참석자 후보에 나타납니다.

## 왜 필요한가

지금 임시 참여자를 만드는 API는 `POST /v1/notes/{noteId}/participants/guests` 하나뿐입니다. 이 API는 만들기와 회의에 넣기를 한 요청으로 묶어서, 회의를 열지 않고는 임시 참여자를 만들 수 없습니다. 설정 화면에서 사람을 먼저 세워 두려면 회의와 무관한 생성 경로가 필요합니다.

## 하는 것

- [ ] `POST /v1/workspaces/{workspaceId}/guests` — 본문 `{ displayName }`, 201 + 목록 항목과 같은 모양(`WorkspaceGuestResponse`, `noteCount` 0)
- [ ] 권한은 워크스페이스 멤버 누구나입니다. 회의의 「참여자 추가」가 이미 멤버 누구에게나 임시 참여자를 만들게 하므로 같은 기준을 씁니다(이름 변경·연동·삭제는 그대로 ADMIN)
- [ ] 이름 규칙은 기존과 같습니다: 앞뒤 공백·제어문자 정리, 1\~100자, 같은 이름 허용
- [ ] 워크스페이스 삭제와 겹쳐도 FK 위반 500이 나지 않게 멤버 행을 `FOR SHARE`로 잡고 만듭니다
- [ ] 문서 테스트로 계약을 만들고 docs `openapi3-server.yml` 미러를 같은 흐름에서 옮깁니다

## 안 하는 것

* 회의 화면의 기존 생성 경로(`/v1/notes/{noteId}/participants/guests`)는 바꾸지 않습니다
* 화면은 web 이슈가 맡습니다

## 완료 기준

- [ ] 멤버가 부르면 201과 `noteCount: 0`인 항목을 받고, 곧바로 `GET /v1/workspaces/{workspaceId}/guests`에 그 사람이 보입니다
- [ ] 멤버가 아니면 404 `WORKSPACE_NOT_FOUND`, 빈 이름·100자 초과는 서비스에 닿기 전에 400입니다
- [ ] `./gradlew spotlessCheck build` 통과, `./gradlew clean openapi3` 산출물에 새 경로가 있습니다

## 의존 관계

* 선행: 없음
* 후속: <issue id="30ab6f9c-f938-4081-98ef-010a66b8f770" label="APP-1458" href="https://linear.app/minswon/issue/APP-1458/설정-임시-참여자-탭의-추가-버튼과-이름-입력-창" /> (설정 화면의 추가 버튼)

설계: docs `projects/_미분류/APP-1457/spec.md`
```

### Linear 댓글 원문

#### 댓글 b321600a-eda3-48f3-9025-d17132cecbcf

```json
{
  "id": "b321600a-eda3-48f3-9025-d17132cecbcf",
  "attachments": [],
  "createdAt": "2026-10-27T05:57:24.944Z",
  "updatedAt": "2026-10-27T05:57:24.905Z",
  "parentId": "a6c5316a-040d-40d5-b770-443624214b08",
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
운영 반영했습니다. `deploy.yml` [실행 40457230149](https://github.com/team-minswon/heymoa-server/actions/runs/40457230149) — 커밋 `df0b1f67`, 리비전 `heymoa-server:148`, 롤아웃 대기까지 성공. 직전 이미지는 `f8f039da`(되돌리려면 같은 워크플로를 이 SHA로)이고, 그 사이 함께 나간 커밋은 #539 하나뿐입니다. web(APP-1458)도 이어서 `main`에 올렸습니다.
```

#### 댓글 a6c5316a-040d-40d5-b770-443624214b08

```json
{
  "id": "a6c5316a-040d-40d5-b770-443624214b08",
  "attachments": [],
  "createdAt": "2026-10-27T05:16:14.624Z",
  "updatedAt": "2026-10-27T05:16:14.568Z",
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
PR: [team-minswon/heymoa-server#539](https://github.com/team-minswon/heymoa-server/pull/539) — `dev` `df0b1f67`

**된 것**
- `POST /v1/workspaces/{workspaceId}/guests` 가 이름 하나로 회의에 붙지 않은 임시 참여자를 만들고 201 + `noteCount: 0` 항목을 돌려줍니다 (`CreateWorkspaceGuestServiceIT`, `WorkspaceGuestControllerDocsTest` 201·400·404)
- 계약 미러는 server 병합보다 먼저 들어갔습니다: [team-minswon/docs#300](https://github.com/team-minswon/docs/pull/300) `bd186c5` (spec 포함)
- PR CI `Build and format` 통과

**안 된 것**
- 운영 배포는 하지 않았습니다(`deploy.yml` 수동 실행 전). 배포 전까지 web [APP-1458](https://linear.app/minswon/issue/APP-1458)은 `main`으로 올리지 않습니다
- 실서버와 web을 함께 띄운 왕복은 확인하지 않았습니다(서버 테스트와 web 목 모드 화면으로만 확인)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 2bd267f4-eb24-4fef-ac73-30bad24b6c8b

```json
{
  "id": "2bd267f4-eb24-4fef-ac73-30bad24b6c8b",
  "attachments": [],
  "createdAt": "2026-10-27T05:09:45.677Z",
  "updatedAt": "2026-10-27T05:09:45.625Z",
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
착수·설계 확정입니다. plan 없이 갔습니다(서비스 하나·엔드포인트 하나라 순서가 갈릴 곳이 없습니다).

- 설계: docs `projects/_미분류/APP-1457/spec.md` — [team-minswon/docs#300](https://github.com/team-minswon/docs/pull/300) (계약 미러 `77ffa7e` 포함)
- PR: [team-minswon/heymoa-server#539](https://github.com/team-minswon/heymoa-server/pull/539)
- 정한 것: 멤버 누구나 만들 수 있습니다(회의의 「참여자 추가」와 같은 권한), 같은 이름 허용, 멤버 행 `FOR SHARE`로 워크스페이스 삭제와 줄 세우기
- 일부러 안 한 것: 회의 화면의 기존 생성 경로는 그대로 둡니다

검증 중 막힌 것(④): 로컬에 JDK 25가 없어 `spotlessCheck build`를 도커에서 돌렸습니다. `RepoLayoutTest` 2건은 컨테이너에 git이 없어서였고 git을 넣고 다시 돌려 통과했습니다. `ValidationErrorDetailsTest` 8건은 변경 전 `origin/dev`(`f8f039da`)도 같은 컨테이너에서 똑같이 실패해서 이 변경과 무관합니다(컨테이너 기본 로케일이 영어인 탓으로 추정).

순서: docs#300 병합 → server PR 병합·배포 → web(APP-1458).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1457",
  "uuid": "49c61180-0bfd-4e73-915d-89b710805106",
  "title": "회의 없이 임시 참여자를 만드는 워크스페이스 API",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1457/회의-없이-임시-참여자를-만드는-워크스페이스-api",
  "gitBranchName": "feature/app-1457-회의-없이-임시-참여자를-만드는",
  "createdAt": "2026-10-27T04:58:50.321Z",
  "updatedAt": "2026-10-27T05:57:24.905Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T05:16:00.207Z",
  "startedAt": "2026-10-27T04:58:50.431Z",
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
      "id": "efb5813d-bb34-4144-b4cb-ed898a950981",
      "title": "[APP-1457] 회의 없이 임시 참여자를 만드는 워크스페이스 API",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/539"
    },
    {
      "id": "62b01f26-e988-41aa-9a7c-6ca3c8dfca37",
      "title": "[APP-1457] 회의 없이 임시 참여자를 만드는 API spec과 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/300"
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
      "startedAt": "2026-10-27T04:58:50.321Z",
      "endedAt": "2026-10-27T05:16:00.222Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T05:16:00.222Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1458",
        "title": "설정 임시 참여자 탭의 추가 버튼과 이름 입력 창"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

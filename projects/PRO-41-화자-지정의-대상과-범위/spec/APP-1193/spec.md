# 임시 참여자의 이름을 고치는 API

> 갱신: 2026-10-18

- 이슈: [APP-1193](https://linear.app/minswon/issue/APP-1193) · 후행 web [APP-1194](https://linear.app/minswon/issue/APP-1194)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: **heymoa-server**
- 계약 변경: **있음** — `PATCH /v1/workspaces/{workspaceId}/guests/{guestId}` 신설

## 무엇을 바꾸나

도메인(`WorkspaceGuest.rename`)에만 있던 이름 변경을 API 로 연다. 오타가 나면 지우고 다시 만들 수밖에
없었고, 지우면 연결된 화자 지정이 CASCADE 로 사라졌다.

- 요청 `{ displayName }` → 응답은 목록 항목과 같은 모양(`guestId`·`displayName`·`noteCount`·`createdAt`)
- **ADMIN 만**(연동·삭제와 같은 규칙, 목록은 전원이 본다)
- 이름은 앞뒤 공백 제거·1~100자, 빈 값은 400. 최종 정규화(제어문자 접기)와 판정은 도메인
- **같은 이름 허용** — 만들 때(`create`)와 같다. 동명이인이 정상 입력이고 DB 에도 이름 유니크가 없다
- 같은 행의 이름만 바꾸므로 `id` 가 그대로다 — **참석자 연결과 화자 지정은 건드리지 않는다**(시험으로 고정)
- 삭제와 겹쳐 지워진 행을 되살리지 않도록 잠그고 읽는다. 로그에는 id 만 남기고 이름은 남기지 않는다

## 하지 않는 것

이미 만들어진 요약·확정 지식 본문 속 옛 이름 정정, 일반 멤버의 이름 변경.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1193/임시-참여자의-이름을-고치는-api가-없어-오타가-나면-지우고-다시-만들어야-합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

도메인 모델(`WorkspaceGuest.rename`)에는 이름을 바꾸는 동작이 있지만 API 가 없습니다. 임시 참여자의 이름이 틀리면 지우고(연결된 화자 지정이 사라짐) 다시 만들어야 합니다.

## 할 일

* `PATCH /v1/workspaces/{workspaceId}/guests/{guestId}` 본문 `{ displayName }` → 바뀐 임시 참여자(목록 항목과 같은 모양)
* **ADMIN 만 고칩니다**(연동·삭제와 같은 규칙. 목록은 전원이 봄). 이름은 앞뒤 공백을 지우고 100자 이하, 빈 값은 400
* 같은 이름의 임시 참여자 허용 여부는 만들 때(`create`)의 규칙을 따릅니다(확인 후 같게)
* 이름 변경이 화자 지정과 참석자의 연결(id)을 건드리지 않음을 시험으로 고정합니다
* 단위·문서화 시험, 계약 미러

## 하는 일 아닌 것

이미 만들어진 요약·확정 지식 본문 속 옛 이름 정정(문장으로 박혀 있어 자동으로 못 바꿈), 일반 멤버의 이름 변경
```

### Linear 댓글 원문

#### 댓글 bf7c354d-f276-4b29-bc55-8490ffdf560a

```json
{
  "id": "bf7c354d-f276-4b29-bc55-8490ffdf560a",
  "attachments": [],
  "createdAt": "2026-10-18T08:13:17.344Z",
  "updatedAt": "2026-10-18T08:13:17.304Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/473 (dev `95170b5e9`)

**된 것**
- `PATCH /v1/workspaces/{workspaceId}/guests/{guestId}` `{ displayName }` → 바뀐 항목(guestId·displayName·noteCount·createdAt). ADMIN 만, 다른 워크스페이스는 404, 빈 값·100자 초과는 DTO 에서 400
- 같은 행의 이름만 바꿔 참석자 연결·화자 지정 유지 (AssignNoteSpeakerServiceIT 로 고정), 같은 이름 허용(create 규칙), 삭제와 겹침 방지로 잠그고 읽음, 로그에 이름 없음
- `./gradlew spotlessCheck build` 통과, `clean openapi3` 경로 수 125(추가는 patch 메서드와 스키마 둘), codex review P1·P2 없음
- 계약 미러: docs 로컬 커밋 `312508ec` (패치 방식, push 는 감독이 함)

**안 된 것**
- 배포 안 함(새 엔드포인트라 배포 필요). 병합된 요약·확정 지식 본문 속 옛 이름 정정, 일반 멤버 이름 변경은 범위 밖

**설계와 달라진 것**
- 없습니다
```

#### 댓글 47c2f51c-40b1-47f1-9f81-b9bfd02da422

```json
{
  "id": "47c2f51c-40b1-47f1-9f81-b9bfd02da422",
  "attachments": [],
  "createdAt": "2026-10-18T08:03:06.028Z",
  "updatedAt": "2026-10-18T08:03:06.009Z",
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
착수합니다. `PATCH /v1/workspaces/{workspaceId}/guests/{guestId}` (ADMIN 만, `{ displayName }`) 를 추가합니다. 브랜치 `feature/app-1193-guest-rename`. 배포는 하지 않고, 계약은 병합 뒤 docs 미러에 로컬 커밋으로 반영합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1193",
  "uuid": "1c172c28-593b-40b4-ad52-c565249b366a",
  "title": "임시 참여자의 이름을 고치는 API가 없어 오타가 나면 지우고 다시 만들어야 합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1193/임시-참여자의-이름을-고치는-api가-없어-오타가-나면-지우고-다시-만들어야-합니다",
  "gitBranchName": "feature/app-1193-임시-참여자의-이름을-고치는-api가-없어-오타가-나면",
  "createdAt": "2026-10-18T07:59:52.911Z",
  "updatedAt": "2026-10-18T08:12:47.036Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:12:47.012Z",
  "startedAt": "2026-10-18T08:03:10.694Z",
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
      "id": "4eecbc26-9797-43a7-b8c6-9dc0baacd205",
      "title": "[APP-1193] 임시 참여자 이름 변경 API",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/473"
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
      "startedAt": "2026-10-18T07:59:52.911Z",
      "endedAt": "2026-10-18T08:03:10.712Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T08:03:10.712Z",
      "endedAt": "2026-10-18T08:12:47.031Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:12:47.031Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-41] 화자 지정의 대상과 범위",
  "projectId": "16be3760-7c07-45f3-8dbf-a46f6445f8ad",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1194",
        "title": "설정의 임시 참여자 목록에서 이름을 고칠 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

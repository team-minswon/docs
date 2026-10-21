# 워크스페이스 멤버 표시 이름

> 갱신: 2026-10-18

- 이슈: [APP-1204](https://linear.app/minswon/issue/APP-1204) · 후행 web [APP-1206](https://linear.app/minswon/issue/APP-1206)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: **heymoa-server**
- 계약 변경: **있음** — `PATCH /v1/workspaces/{workspaceId}/members/{userId}/display-name` 신설, 멤버 응답에 `displayName`·`accountName` 추가

## 무엇을 바꾸나

계정 이름(`users.name`)은 구글이 정해 고칠 수 없다. 부적절한 계정 이름이 멤버 목록·참석자·화자에 그대로 보였다.

- `workspace_members.display_name`(nullable, 1~30자, 줄바꿈 접고 앞뒤 공백 제거). 비면 계정 이름
- 고칠 수 있는 사람: 본인, 그 워크스페이스 ADMIN. 요청 `{ displayName: string | null }` — null·빈 값이면 계정 이름으로 되돌림
- 응답은 멤버 목록 항목과 같은 모양. `name` = 유효 이름, `displayName` = 정한 이름(없으면 null), `accountName` = 계정 이름
- 역할 변경·내보내기와 같은 워크스페이스 잠금 안에서 바꾼다(내보내기와 겹쳐 멤버십을 되살리지 않게)
- **유효 이름 `coalesce(display_name, users.name)` 을 읽는 자리**: 멤버 목록(에이전트 내부 포함), 노트 참석자(분석 원천·MCP 전사), 회의 시작자, 화자 지정·AI 화자 이름, 할 일·검토 담당, 전사 맥락, 에이전트 대화 요청자, 초대 알림·메일, 회의록 메일, 연동·위임 목록
- 멤버십은 leftJoin 이라 떠난 사람은 계정 이름으로 남는다

## 하지 않는 것

이미 만들어진 요약·확정 지식 본문 속 옛 이름 정정, 워크스페이스 밖(로그인·계정 설정·문의·기본 워크스페이스 이름)의 이름.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1204/워크스페이스-멤버-이름을-고칠-수-없어-구글-계정-이름이-그대로-보입니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

멤버 목록·참석자·화자·담당자·AI 입력 어디서나 `users.name`(구글 계정 이름)이 그대로 보입니다. 부적절한 계정 이름(예: 「상어」)을 워크스페이스 관리자가 고칠 방법이 없습니다.

## 할 일 (server)

* `workspace_members.display_name` nullable(1\~50자, 앞뒤 공백 제거). 비면 계정 이름.
* 본인 또는 ADMIN 이 바꾸는 API. null/빈 값이면 계정 이름으로 되돌림.
* 워크스페이스 문맥에서 사람 이름을 읽는 자리(멤버 목록, 노트 참석자, 회의 시작자, 화자 지정·전사 화자, 할 일·검토 항목 담당, AI·MCP 로 넘기는 이름, Soniox 전사 맥락, 초대·노트 메일) 를 유효 이름 `coalesce(display_name, users.name)` 로.
* 워크스페이스 밖(로그인, 계정 설정, 문의)은 계정 이름 유지. 이미 만들어진 요약 본문 속 옛 이름은 범위 밖.
```

### Linear 댓글 원문

#### 댓글 82be7b3d-7120-4375-94e3-1a40626aac7f

```json
{
  "id": "82be7b3d-7120-4375-94e3-1a40626aac7f",
  "attachments": [],
  "createdAt": "2026-10-18T09:47:05.051Z",
  "updatedAt": "2026-10-18T09:47:05.021Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/476 (pro-41 squash `1eff44bd7`) → https://github.com/team-minswon/heymoa-server/pull/477 (dev rebase `b3b26c07a`)

**된 것**
- `workspace_members.display_name`(1~30자, 줄바꿈 접고 공백 제거)과 `PATCH /v1/workspaces/{workspaceId}/members/{userId}/display-name`(본인·ADMIN, null/빈 값 = 계정 이름으로). 응답 = 멤버 목록 항목 + `displayName`(정한 이름)·`accountName`(계정 이름), `name` 은 유효 이름
- 유효 이름 `coalesce(display_name, users.name)` 을 읽게 바꾼 자리: 멤버 목록(에이전트 내부 포함), 노트 참석자(분석 원천·MCP 전사), 회의 시작자, 화자 지정·AI 화자, 할 일·검토 담당, Soniox 전사 맥락, 에이전트 대화 요청자, 초대 알림·메일, 회의록 메일, 연동·위임 목록
- 검증: `./gradlew spotlessCheck build` 통과(`RenameWorkspaceMemberServiceIT` 7·`AssigneeHandlerIT` 6·`WorkspaceMemberControllerDocsTest` 20), `clean openapi3` 126 경로, codex 적대적 리뷰 P1·P2 없음(P3 일부 반영)
- 계약 미러: docs 로컬 커밋 `aa9bdd79`(push 안 함), web `openapi3.yml` 동기화

**안 된 것**
- 운영 배포 안 함(감독 몫). web 은 이미 main 에 있어 배포 전까지 이름 변경이 404 로 실패하고 대화상자에 문구가 남습니다
- 이미 만들어진 요약·확정 지식 본문 속 옛 이름은 범위 밖

**설계와 달라진 것**
- 이름 상한 50 → 30(사용자 지시). 역할 변경이 같은 경로를 쓰므로 하위 경로 `/display-name` 으로 뒀습니다
```

#### 댓글 69f43960-7893-417a-bd49-6c2c06f3854b

```json
{
  "id": "69f43960-7893-417a-bd49-6c2c06f3854b",
  "attachments": [],
  "createdAt": "2026-10-18T08:39:03.594Z",
  "updatedAt": "2026-10-18T08:39:03.562Z",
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
착수합니다. 순서는 ① `users.name` 을 읽는 자리 전수조사(워크스페이스 문맥만 고름) ② `workspace_members.display_name` 마이그레이션·도메인·`PATCH /v1/workspaces/{workspaceId}/members/{userId}/display-name` ③ 조회 쿼리(참석자·화자·시작자·멤버)와 core 이름 조립(담당·AI·전사 맥락·메일)을 유효 이름으로 ④ 시험·`spotlessCheck build` 입니다. 브랜치는 `pro-41/화자-지정의-대상과-범위` 아래 `feature/app-1204-member-display-name` 이고 plan 은 따로 쓰지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1204",
  "uuid": "2d29a41a-e23e-4100-9f76-592d20aeec6b",
  "title": "워크스페이스 멤버 이름을 고칠 수 없어 구글 계정 이름이 그대로 보입니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1204/워크스페이스-멤버-이름을-고칠-수-없어-구글-계정-이름이-그대로-보입니다",
  "gitBranchName": "feature/app-1204-워크스페이스-멤버-이름을-고칠-수-없어-구글-계정",
  "createdAt": "2026-10-18T08:38:45.846Z",
  "updatedAt": "2026-10-18T09:47:05.021Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:08:31.290Z",
  "startedAt": "2026-10-18T08:38:45.908Z",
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
      "id": "1d0f8bd8-4d8f-43bf-a8ac-6d8d27832c1d",
      "title": "[APP-1204] 워크스페이스 멤버 표시 이름",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/476"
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
      "startedAt": "2026-10-18T08:38:45.846Z",
      "endedAt": "2026-10-18T09:08:31.305Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:08:31.305Z",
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
        "id": "APP-1206",
        "title": "설정 멤버 목록에서 멤버 이름을 바꿀 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

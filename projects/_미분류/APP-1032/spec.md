# APP-1032 — 임시 참여자 목록에 페이지네이션이 없어 쌓일수록 응답이 커진다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1032/임시-참여자-목록에-페이지네이션이-없어-쌓일수록-응답이-커진다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="c91888f3-0ae3-41ed-94a0-20b835abe3a3" href="https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다">APP-1015</issue> 에서 「지금 안 함」으로 남긴 목록 중 임시 참여자(`GET /v1/workspaces/{w}/guests`)입니다. 사용자가 요청해 시작합니다(2026-10-09).

## 현상

* 서버는 워크스페이스의 임시 참여자를 `displayName, id` 오름차순으로 **전건** 돌려줍니다(회의 수 count 를 leftJoin 으로 한 번에 셉니다). 상한도 커서도 없습니다.
* web 은 이 목록을 세 곳이 씁니다: 설정의 임시 참여자 관리 화면(`workspace-guests-settings.tsx`), 회의 참석자 선택 상자(`note-participants-field.tsx`), 화자 드롭다운(`note-archive.tsx`). 뒤 둘은 **후보를 전건에서 세우므로** 서버 쪽 검색 없이 페이지로 자르면 후보가 조용히 빠집니다.

## 방향

* server: 선택 파라미터 `limit`(1\~100)과 커서 `(afterDisplayName, afterGuestId)`(정렬 축 `displayName asc, id asc` 그대로), 응답에 `hasMore`·`nextDisplayName`·`nextGuestId`. **안 보내면 지금처럼 전건**(<issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록이-페이지-없이-전건을-돌려주고-서버가-메모리에서-정렬해-노트가-쌓일수록-느려진다">APP-1019</issue> 와 같은 호환 규칙).
* web: **관리 화면에만** 쪽 끊기와 「더 보기」를 붙입니다. 참석자 선택 상자와 화자 드롭다운은 `limit` 없이 부르는 그대로 둡니다.

## 하지 않는 것

* 선택 상자의 서버 검색(`q`) 도입 — 후보가 수천을 넘을 때의 설계라 별도입니다.

## 완료 기준

* 관리 화면에서 임시 참여자를 더 보기로 끝까지 볼 수 있고, 선택 상자·드롭다운의 후보는 전과 같다.
* 기본 응답(`limit` 없음)은 지금과 같다.
```

## 댓글 원문

### 댓글 748376a5-f88c-4d5d-aa55-7c49015f1ba8

```json
{
  "id": "748376a5-f88c-4d5d-aa55-7c49015f1ba8",
  "attachments": [],
  "createdAt": "2026-10-09T05:20:47.892Z",
  "updatedAt": "2026-10-09T05:20:47.859Z",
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
PR: team-minswon/heymoa-server#438 (병합, 운영 배포 2026-10-09 05:08Z 시작·05:16Z 완료) / docs 미러: team-minswon/docs#202 / web: dev `65608ac` (로컬 squash)

**된 것**
- `GET /v1/workspaces/{w}/guests` 에 `limit`(1~100)·커서 `afterDisplayName`·`afterGuestId` 와 응답 `totalCount`(쪽·커서와 무관한 전체 수)·`hasMore`·`nextDisplayName`·`nextGuestId` 를 더했습니다. **`limit` 을 안 보내면 지금처럼 전건**이라 참석자 선택 상자·화자 드롭다운·담당자 후보는 그대로입니다.
- 인덱스: `V20261009_1355__paging_indexes.sql` — `agent_chats (user_id, workspace_id, updated_at DESC, id DESC)`, `workspace_guests (workspace_id, display_name, id)`. 옛 인덱스는 새 인덱스가 앞부분을 포함해 지웠습니다(되돌리는 SQL 은 파일 주석). 운영 새 서버 기동 때 마이그레이션이 정상 적용됐습니다.
- web: 설정 › 멤버의 임시 참여자 관리 목록에 「N명」 전체 수와 「임시 참여자 더 보기」(30개씩)를 붙였습니다. 목 서버에서 69명으로 캡처 확인했습니다.
- 운영 API 확인: `limit=1`·`limit=101`(400)·인자 없음, `totalCount` 응답.

**안 된 것**
- 운영 워크스페이스의 임시 참여자가 0명이라 쪽 이어 읽기를 운영에서 실제로 넘겨 보지는 못했습니다(IT 5개와 목으로 확인).
- 인덱스로 `EXPLAIN` 계획이 바뀐 것을 실DB 로 재지 않았습니다.
- 노트 목록은 정렬 키(`coalesce(...)`)가 단일 인덱스로 받을 수 없어 인덱스를 손대지 않았습니다.
- web `dev` 는 push 전입니다.

**설계와 달라진 것**
- 전체 수(`totalCount`)를 응답에 더했습니다. 처음 설계에는 없었고, 관리 화면이 읽어 온 수가 아니라 서버가 센 전체 수를 말해야 해서(요청) 추가했습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1032",
  "uuid": "f1fcacf6-0078-415b-b2fd-a3ef92ebfcfe",
  "title": "임시 참여자 목록에 페이지네이션이 없어 쌓일수록 응답이 커진다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1032/임시-참여자-목록에-페이지네이션이-없어-쌓일수록-응답이-커진다",
  "gitBranchName": "feature/app-1032-임시-참여자-목록에-페이지네이션이-없어-쌓일수록",
  "createdAt": "2026-10-09T04:53:08.410Z",
  "updatedAt": "2026-10-09T05:49:46.161Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T05:03:01.671Z",
  "startedAt": "2026-10-09T04:53:08.513Z",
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
    "heymoa-web"
  ],
  "attachments": [
    {
      "id": "ce44395b-e916-48c0-8b40-4597bb5ffb3e",
      "title": "[APP-1032] 임시 참여자 목록에 키셋 페이지네이션과 전체 수를 더합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/438"
    },
    {
      "id": "b1087c83-daf2-4581-89c2-298a694fca57",
      "title": "[APP-1032] 임시 참여자 목록 키셋 페이지네이션 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/202"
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
      "startedAt": "2026-10-09T04:53:08.410Z",
      "endedAt": "2026-10-09T05:03:01.691Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T05:03:01.691Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "parentId": "APP-1015",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1019",
        "title": "노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다"
      },
      {
        "id": "APP-1020",
        "title": "에이전트 채팅 목록이 최근 50개에서 잘려 이전 대화에 닿을 수 없다"
      }
    ],
    "duplicateOf": null
  }
}
```

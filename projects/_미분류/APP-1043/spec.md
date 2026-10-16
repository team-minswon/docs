# APP-1043 — 할 일 목록에 페이지네이션이 없어 웹이 전건을 받아 필터하고, 쌓일수록 느려진다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1043/할-일-목록에-페이지네이션이-없어-웹이-전건을-받아-필터하고-쌓일수록-느려진다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

`GET /v1/workspaces/{w}/tasks` 는 워크스페이스의 할 일 전건(완료·취소 포함)을 한 번에 돌려주고, web 은 그 전건을 받아 상태 탭·「내 할 일」·프로젝트 필터·기한 묶음·정렬을 화면에서 합니다. 할 일이 쌓일수록 응답과 렌더가 함께 커집니다.

## 설계 (<issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록에-페이지네이션이-없어-노트가-쌓일수록-느려진다">APP-1019</issue>/1020/1032 선례를 따름)

**원칙**: 안 보내면 지금과 같다. 새 쿼리 파라미터는 전부 선택이고, 응답에는 새 필드만 더한다.

### 1. 서버 필터·정렬·커서 (워크스페이스 경로만)

* 파라미터: `limit`(1\~100), `status`(OPEN|COMPLETED|CANCELLED, 없으면 전 상태), `assigneeUserId`, `projectId`, 커서 `afterDue`·`afterTaskId`.
* **정렬 =** `(due ASC NULLS LAST, id ASC)`. 화면의 `content.localeCompare(.., "ko")` 는 서버에서 같게 만들 수 없다: PostgreSQL 콜레이션은 CLDR ko 와 다르고 브라우저 ICU 버전에 따라 JS 쪽도 달라지며, content 는 무제한 TEXT 라 커서 키로도 부적합하다. 그래서 키를 바꾼다. id 는 Crockford base32 대문자 13자(TSID)라 DB 콜레이션과 JS 코드 유닛 비교가 같은 순서를 낸다(`GetOpenTasksService` 의 id 키셋이 이미 기대는 성질). **같은 기한 안의 순서가 가나다순에서 생성순으로 바뀐다** — web 정렬도 같은 키로 바꾼다(세 탭 모두).
* 커서: `afterTaskId` 가 있으면 그 행 뒤. `afterDue` 가 없으면 「기한 없는 행 뒤」다. 조건: due 있음 → `due > d OR due IS NULL OR (due = d AND id > c)`, due 없음 → `due IS NULL AND id > c`. `afterTaskId` 없이 `afterDue` 만 오면 처음부터(임시 참여자 선례).
* `assigneeUserId` **= 「조회 시점에 푼 담당이 그 계정」** 이다(화면의 지금 규칙). 저장된 `USER` 담당에 더해, 회의 라벨 담당이 한 참여자(그 계정)로 풀리는 것도 든다. 라벨 쌍 `(noteId, label)` 의 풀림은 SQL 로 옮기지 않고 기존 `AssigneeHandler` 와 같은 `SpeakerAssigneeQueryDao` 로 후보 쌍만 풀어(워크스페이스의 라벨 담당 쌍은 적다) `(assignee_id, assignee_label)` 쌍 조건으로 건다. 저장 USER 만 거르면 라벨로 내 것이 된 할 일이 조용히 빠진다.
* `limit` 이 없으면 지금처럼 전건(필터가 있으면 그 필터 안의 전건).

### 2. 개수

응답에 `totalCount`(현재 필터 전체 수, 쪽·커서 무관), `counts {open, completed, cancelled}`(status 만 뺀 필터), `hasMore`, `nextDue`, `nextTaskId`. `counts` 는 쿼리 하나(`GROUP BY task_status`)이고, 전 상태 전건(`status`·`limit` 없음)을 이미 읽었으면 행에서 센다(추가 쿼리 0). 별도 요청 안은 탭 3개 = 요청 3배라 버린다. 프로젝트 단위 경로는 검토 보드가 전건을 쓰므로 **바꾸지 않는다**.

### 3. 기한 묶음

서버는 묶음을 모른다. 기한 정렬된 쪽을 이어 붙이면 묶음(기한 지남/이번 주/다음 주 이후/없음)은 기한 단조라 클라이언트가 같게 만든다. 단 hasMore 일 때 마지막 묶음만 미완이므로 그 묶음 개수는 `N+` 로 쓴다(거짓 개수 방지). 탭 개수·머리글 「진행 중 N개」는 서버 `counts`.

### 4. web

* 상태 탭마다 따로 요청(`status` 가 키에 든다). 키 = `[워크스페이스 경로, {status, assigneeUserId, projectId, limit, pages}]`, 쪽을 이어 붙인 한 응답(`use-guest-list-pages` 방식)이라 기존 `setQueriesData` 갱신기가 한 모양을 유지. 필터·탭이 바뀌면 쪽 수 1로.
* 전건을 유지하는 호출: 프로젝트 단위 목록(검토 보드), `use-assignee-choices`, 할 일 추가 대화상자의 프로젝트 목록은 `limit` 없이 그대로.
* 낙관 갱신(<issue id="9d69fb68-0c64-4e9b-8a4e-865d9fcf67b4" href="https://linear.app/minswon/issue/APP-1033/할-일요약-탭의-쓰기가-응답까지-잠기고-재조회가-화면을-흔든다">APP-1033</issue>): 행이 어느 캐시 항목에 속하는지(상태·내 할 일·프로젝트)를 행의 이전/이후로 판정해 항목마다 ① 목록에서 빼기/바꾸기 ② `counts`·`totalCount` 보정을 한다. 끝낸 직후 다른 탭의 위치는 몰라 넣지 않고 마지막 저장 뒤 재조회가 채운다. 새 할 일은 개수만 올리고 목록은 재조회에 맡긴다.
* 폴링 없음. 무효화는 읽어 둔 쪽을 처음부터 다시 읽는다.

### 5. 인덱스

추가하지 않는다. 읽는 축은 워크스페이스의 프로젝트 몇 개 안의 행이고 기존 `idx_project_tasks_project (project_id, id)` 가 프로젝트별 접근을 받는다. 프로젝트를 가로지르는 `(due, id)` 정렬은 어떤 단일 인덱스로도 정렬을 없앨 수 없고(프로젝트별 정렬의 병합), 워크스페이스 한 곳의 할 일 수천 건 top-N 정렬은 ms 단위다. 마이그레이션 0.

### 하지 않는 것

묶음의 서버화, 프로젝트 단위 경로 페이지네이션, content 정렬, 무한 스크롤, MCP 도구(별도로 이미 id 키셋).

### codex 설계 리뷰 반영 (6건)

* 채택: 낙관 갱신은 **행 필드를 제자리에서만** 고친다(지금과 같음). 목록 소속·`counts` 변경(상태·담당이 필터 밖으로 나가는 경우)은 **저장 응답이 온 뒤에만** 한 번 적용하므로 되돌릴 것이 없다. 개수 보정은 행이 로드된 쪽에 있는지와 무관하게 이전/이후 행을 캐시 키의 상태 외 필터(프로젝트·내 할 일)에 견줘 계산한다.
* 채택: 새 할 일/상태 이동으로 들어오는 행은 상태까지 맞는 항목에만, 정렬 위치(`due, id`)가 이미 읽은 범위 안일 때만 끼운다(뒤쪽이면 개수만 올리고 다음 쪽이 데려온다).
* 채택: `assigneeUserId` 가 지워진 계정이면 아무것도 안 건다(담당이 null 로 풀리므로).
* 반박: 읽는 도중 기한이 바뀐 행이 쪽 경계에서 빠지거나 겹치는 문제(키셋 일반 성질)는 목록 버전 커서로 막지 않는다. 클라이언트가 매번 처음부터 쪽 수만큼 이어 읽고(커서를 보관하지 않음) 자기 수정은 마지막 저장 뒤 처음부터 재조회하므로 창은 한 번의 읽기 연쇄뿐이다. 노트·채팅 목록도 같은 성질을 받아들였다.
* 반박: 라벨 풀림 계산과 목록 SELECT 사이에 화자 지정이 바뀌어 필터 밖 행이 한 번 섞이는 것은 단일 요청 안의 ms 창이고 다음 재조회가 바로잡는다. REPEATABLE_READ 는 비용 대비 가치가 없다.

### codex 구현 리뷰 반영 (web 8건, server 0건)

* 고침: NULL 기한을 가장 늦은 날짜로 치환한 비교기(`9999-12-31` 줄과 섞임) -> 기한 없음을 먼저 가른다. / 마지막 로드 행의 기한을 뒤로 밀면 목록에 남기던 예외 -> 뒤로 밀림이면 빼고 내용만 고친 경우에만 남긴다. / 마지막 쪽 개수가 읽은 줄 수보다 작아지는 것 -> 읽은 줄 수 밑으로 내리지 않는다. / placeholder 가 다른 워크스페이스 응답을 재사용 -> 키 경로가 같을 때만. / 목록을 떠난 줄의 시트 저장이 실패하면 낡은 판으로 계속 거절되므로 시트를 닫는다. / 재조회가 저장 반영 뒤 값을 먼저 가져왔을 때 같은 판의 줄을 든 항목은 개수를 다시 옥기지 않는다(로드되지 않은 행의 일시적 어긋남은 마지막 저장 뒤 재조회가 맞춘다). / 테스트 fixture 의 개수 모순 수정, 위 경계 회귀 테스트 추가.
* 반박: 뒤쪽 쪽 실패 시 읽은 곳까지만 돌려주는 동작은 <issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록에-페이지네이션이-없어-노트가-쌓일수록-느려진다">APP-1019</issue>·1032 선례와 같다(`hasMore` 가 남아 더 보기가 이어 읽는다).
```

## 댓글 원문

### 댓글 be004603-ca72-49ec-94d4-3b20e3e1836d

```json
{
  "id": "be004603-ca72-49ec-94d4-3b20e3e1836d",
  "attachments": [],
  "createdAt": "2026-10-09T07:02:22.279Z",
  "updatedAt": "2026-10-09T07:02:22.224Z",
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
PR: server https://github.com/team-minswon/heymoa-server/pull/441, docs https://github.com/team-minswon/docs/pull/204, web `dev`·`main` 60b2de3(로컬 squash)

**된 것**
- 할 일 목록에 키셋 페이지네이션(`limit`·`status`·`assigneeUserId`·`projectId`, 커서)과 `totalCount`·`counts` 를 더했고 web 이 탭마다 쪽으로 읽습니다. server 는 배포했고(f3747e01), 배포 시험 중 운영에서 동작했습니다. 낙관 갱신과 서버 개수 보정도 같이 나갔습니다.

**안 된 것**
- 실제 DB `EXPLAIN` 은 못 봤습니다. 배포 뒤 `limit` 이 붙은 목록 응답 시간을 더 지켜봅니다.
- 같은 기한 안의 순서가 가나다순에서 생성순으로 바뀌었습니다(의도한 변경).

**설계와 달라진 것**
- 없습니다.
```

### 댓글 481c4213-df07-4e7f-bc76-4a08214c757b

```json
{
  "id": "481c4213-df07-4e7f-bc76-4a08214c757b",
  "attachments": [],
  "createdAt": "2026-10-09T06:38:11.669Z",
  "updatedAt": "2026-10-09T06:38:11.591Z",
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
PR: server https://github.com/team-minswon/heymoa-server/pull/441, docs 미러 https://github.com/team-minswon/docs/pull/204, web 브랜치 `feature/app-1043-tasks-pagination`(PR 없음, 로컬 병합 예정). 병합 전이라 상태는 In Progress 입니다.

**된 것**
- 서버 필터(status/assigneeUserId/projectId)·키셋(`due NULLS LAST, id`)·`counts`·`totalCount`. IT·DocsTest·`spotlessCheck build` 통과.
- web 더 보기, 탭 개수는 서버 `counts`, 낙관 갱신 후 개수 보정. vitest 2206·lint·typecheck·build·e2e 92 통과, 목 서버로 80건 시드해 화면 확인.

**안 된 것**
- 실제 DB `EXPLAIN` 은 안 봤습니다(인덱스 미추가는 추정).
- 같은 기한 안 순서가 가나다순에서 생성순으로 바뀝니다.

**설계와 달라진 것**
- 낙관 갱신의 목록 소속·개수 변경을 응답 뒤로 미뤘습니다(codex 설계 리뷰).
```

### 댓글 3cfc827c-3d3e-4da4-a7aa-0f1f4cb3155a

```json
{
  "id": "3cfc827c-3d3e-4da4-a7aa-0f1f4cb3155a",
  "attachments": [],
  "createdAt": "2026-10-09T06:12:12.228Z",
  "updatedAt": "2026-10-09T06:12:12.208Z",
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
착수합니다. spec 없이 본문 설계로 갑니다(별도 plan 문서 없음).
- 순서: 설계 codex 리뷰 -> server(필터·커서·counts, 마이그레이션 없음) -> docs 계약 미러 -> web(키셋 이어 붙이기·낙관 갱신 개수 보정) -> 구현 codex 리뷰.
- 먼저 볼 것: 「내 할 일」이 회의 라벨로 풀린 담당도 포함하는 점, 정렬 키 변경(content -> id), 낙관 갱신과 counts 정합.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1043",
  "uuid": "1817586d-b25e-4b21-aa9b-b8742c531ae9",
  "title": "할 일 목록에 페이지네이션이 없어 웹이 전건을 받아 필터하고, 쌓일수록 느려진다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1043/할-일-목록에-페이지네이션이-없어-웹이-전건을-받아-필터하고-쌓일수록-느려진다",
  "gitBranchName": "feature/app-1043-할-일-목록에-페이지네이션이-없어-웹이-전건을-받아",
  "createdAt": "2026-10-09T06:12:06.806Z",
  "updatedAt": "2026-10-09T07:02:22.224Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T06:41:32.700Z",
  "startedAt": "2026-10-09T06:12:06.898Z",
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
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "2ef0dc85-2909-4398-9e99-3b9c83c6ffe9",
      "title": "[APP-1043] 워크스페이스 할 일 목록에 키셋 페이지네이션과 탭별 전체 수를 더합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/441"
    },
    {
      "id": "ad36f703-9efd-4cc8-8d53-01e77437c3eb",
      "title": "[APP-1043] 워크스페이스 할 일 목록 키셋 페이지네이션 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/204"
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
      "startedAt": "2026-10-09T06:12:06.806Z",
      "endedAt": "2026-10-09T06:41:32.721Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T06:41:32.721Z",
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
        "id": "APP-1033",
        "title": "할 일·요약 탭의 쓰기가 응답까지 잠기고 재조회가 화면을 흔든다"
      },
      {
        "id": "APP-1019",
        "title": "노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다"
      }
    ],
    "duplicateOf": null
  }
}
```

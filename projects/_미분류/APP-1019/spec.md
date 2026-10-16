# APP-1019 — 노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1019/노트-목록에-페이지네이션이-없어-노트가-쌓일수록-느려진다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="c91888f3-0ae3-41ed-94a0-20b835abe3a3" href="https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다">APP-1015</issue> 를 server·web 코드로 조사해 쪼갠 첫 번째 일입니다(2026-10-09). 목록 중 가장 빨리 자라는 것이 노트입니다.

## 현상

* `GET /v1/workspaces/{w}/notes`, `GET /v1/projects/{p}/notes` 는 프로젝트·워크스페이스의 노트 전건을 돌려줍니다. 상한이 없습니다.
* 서버가 정렬을 DB가 아니라 메모리에서 합니다(`NoteQueryDaoImpl`: `(meetingStartedAt ?: createdAt)` 내림차순, `noteId` 내림차순. 코드 주석도 같은 말을 합니다). 노트마다 참여자·녹음 지표 조립이 붙어 전건에 비례해 느려집니다.
* web 은 `workspace-page.tsx` 가 전체를 한 번에 그리고(가상화 없음) 같은 목록을 폴링합니다(`refetchInterval`).
* `AgentMeetingQueryDaoImpl` 에는 같은 정렬 키를 SQL `coalesce` 로 내린 구현과 커서가 이미 있습니다.

## 계약 (호환되는 첫 단계. 기본은 지금과 같음)

요청 쿼리 파라미터는 모두 선택입니다. 안 보내면 지금과 똑같이 전건·같은 순서입니다.

* `limit` (1\~100)
* `afterSortedAt`, `afterNoteId`: 알림(`afterCreatedAt`/`afterNotificationId`)과 같은 규칙. 둘이 함께 와야 하고 하나만 오면 처음부터.

응답은 기존 `notes` 를 그대로 두고 필드를 더합니다.

* `hasMore: Boolean` (`limit` 을 안 보내면 항상 `false`)
* `nextSortedAt`, `nextNoteId`: `hasMore` 일 때만 값. 마지막 원소의 정렬 키

정렬은 지금과 같은 `(sortedAt, noteId)` 내림차순이고 `sortedAt = coalesce(meetingStartedAt, createdAt)` 입니다(롤링 배포 호환용 fallback 은 지금 구현과 같게). `limit+1` 건을 읽어 `hasMore` 를 셉니다. 참여자·지표 조립은 자른 페이지에만 돕니다.

## web

* `limit` 을 보내는 쪽은 노트 목록(`workspace-page.tsx`)입니다. 사용 내역(`UsageHistory`)의 `useInfiniteQuery` + 더 보기 패턴을 따릅니다. 폴링은 읽어 둔 쪽수만큼만 돕니다.
* 다른 화면은 안 바꿉니다. 특히 `use-scope-catalog.ts`(프로젝트마다 노트 팬아웃)는 전건을 기대하므로 `limit` 을 보내지 않습니다.

## 하지 않는 것

* 기존 필드 이름 변경이나 알림·사용 내역 응답 통합(별도 이슈).
* 채팅·할 일·게스트·프로젝트·멤버 목록(<issue id="c91888f3-0ae3-41ed-94a0-20b835abe3a3" href="https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다">APP-1015</issue> 에 남김).
* `/internal/**` 노트 목록(ai 전용 서비스라 따로 있고 영향 없음).

## 순서

server 변경·PR → docs 미러 → web 로컬 squash (계약 미러 규칙). 서버가 먼저 옵션을 더하고 기본이 무제한이라 구 web 은 안 깨집니다.

## 완료 기준

* 쪽마다 이어 붙인 결과가 쪽 없이 받은 전건과 같은 순서·같은 내용이다(경계에서 정렬 키가 같은 행 포함).
* `limit` 없는 요청의 응답이 변하지 않는다(새 필드는 `hasMore=false` 뿐).
* web 노트 목록이 더 보기로 이어지고 폴링이 유지된다.
```

## 댓글 원문

### 댓글 10c706f4-b5da-424b-bdb3-3b238e47c76f

```json
{
  "id": "10c706f4-b5da-424b-bdb3-3b238e47c76f",
  "attachments": [],
  "createdAt": "2026-10-09T04:25:57.959Z",
  "updatedAt": "2026-10-09T04:25:57.893Z",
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
PR: team-minswon/heymoa-server#436 (병합, 운영 배포 2026-10-09 03:02Z) / docs 미러 PR: team-minswon/docs#199 / web: dev·main `50c6c90` (로컬 squash)

**된 것**
- server: 노트 목록(프로젝트·워크스페이스)에 선택 파라미터 `limit`(1~100)·`afterSortedAt`·`afterNoteId`와 응답 `hasMore`·`nextSortedAt`·`nextNoteId`를 더했습니다. 정렬은 SQL에서 `(coalesce(meetingStartedAt, 첫 세션 시작, createdAt), id) desc`로 하고, 안 보내면 기존처럼 전건을 줍니다. 범위 밖 시각은 400입니다.
- 운영에서 `limit=2`가 `hasMore=true`와 커서를 돌려주고 쪽 이어 읽기가 전건과 일치하며 `limit=0`이 400인 것을 확인했습니다.
- web: 30개씩 읽고 목록 끝의 「이전 기록 더 보기」로 이어 읽습니다. 쪽 수를 캐시 키에 넣어 기존 목록 캐시 갱신기를 그대로 씁니다. 데스크톱·모바일(390px)에서 캡처로 확인했고 전체 테스트 2139개가 통과했습니다.

**안 된 것**
- 운영 노트가 6건뿐이라 대량 데이터에서의 속도는 못 쟀습니다(코드와 실행 계획으로만 확인).
- web 변경의 운영 화면 확인은 배포 뒤 사람이 봐야 합니다.
- 에이전트 채팅 목록은 APP-1020, 나머지 목록은 APP-1015에 남아 있습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1019",
  "uuid": "f177c693-3da4-4672-9aee-d09987b3bd8e",
  "title": "노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1019/노트-목록에-페이지네이션이-없어-노트가-쌓일수록-느려진다",
  "gitBranchName": "feature/app-1019-노트-목록에-페이지네이션이-없어-노트가-쌓일수록",
  "createdAt": "2026-10-09T02:03:41.704Z",
  "updatedAt": "2026-10-09T06:12:07.088Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T02:46:35.162Z",
  "startedAt": "2026-10-09T02:03:41.816Z",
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
      "id": "cffd7273-1606-4da8-9c46-0ae3fc75b69a",
      "title": "[APP-1019] 노트 목록 키셋 페이지네이션 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/199"
    },
    {
      "id": "0ead1d06-9da6-4430-9745-d07eba7b82fb",
      "title": "[APP-1019] 노트 목록에 키셋 페이지네이션을 더합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/436"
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
      "startedAt": "2026-10-09T02:03:41.704Z",
      "endedAt": "2026-10-09T02:46:35.186Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T02:46:35.186Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1015",
        "title": "목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다"
      },
      {
        "id": "APP-1043",
        "title": "할 일 목록에 페이지네이션이 없어 웹이 전건을 받아 필터하고, 쌓일수록 느려진다"
      },
      {
        "id": "APP-1032",
        "title": "임시 참여자 목록에 페이지네이션이 없어 쌓일수록 응답이 커진다"
      },
      {
        "id": "APP-1030",
        "title": "docs 계약 사본(web·WebSocket·설명 문서)이 서버 계약과 어긋나 있다"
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

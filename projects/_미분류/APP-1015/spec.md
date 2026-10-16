# APP-1015 — 목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="51b22362-e043-449e-9e6d-ae40bf60fddc" href="https://linear.app/minswon/issue/APP-1007/restwebsocket-계약-정리가-밀려-있다-경로-재배치-페이지네이션-통일-미사용-엔드포인트">APP-1007</issue>에서 하지 않고 남긴 계약 정리입니다. 클라이언트가 깨지는 변경이라 web·ai와 함께 설계해야 합니다.

## 2026-10-09 server·web 코드 조사로 바로잡은 것

* 이슈 처음 설명의 「키셋이 둘 공존(`afterX` 쌍 vs `cursor`)」은 틀렸습니다. 공개 `/v1` 의 키셋은 알림과 위임 사용 내역 둘이고 둘 다 `afterX` 쌍 + `hasMore`/`nextX` 로 같은 방식입니다(필드 이름만 도메인마다 다름).
* 채팅 메시지의 `cursor` 는 페이지 커서가 아니라 도는 턴의 SSE 재접속 지점입니다. 목록 페이지네이션의 이름과 겹치지 않게 새 파라미터 이름을 신중히 정해야 합니다.
* 전사 세그먼트(`/transcript/segments`)는 `afterX` 쌍이 필수인 덧붙기 폴링이고 `limit`·`hasMore` 가 없습니다. web 은 호출하지 않습니다.
* 페이지 없는 목록은 공개 `/v1` 기준 약 19\~20개이고 구조적으로 작은 것(연동, 초대, 이력 등)이 많습니다. 실제로 자라는 것은 노트, 할 일, 임시 참여자, 에이전트 채팅입니다.
* 내부(`/internal/**`)와 MCP 에는 `limit`+`cursor`/`nextCursor`/`nextAfterId`/`nextSince` 가 이미 서넛 있어 합치지 않습니다.

## 진행 (쪼갠 이슈)

* <issue id="f177c693-3da4-4672-9aee-d09987b3bd8e" href="https://linear.app/minswon/issue/APP-1019/노트-목록이-페이지-없이-전건을-돌려주고-서버가-메모리에서-정렬해-노트가-쌓일수록-느려진다">APP-1019</issue> 노트 목록 (server + web): 진행 중
* <issue id="5966ad30-0159-4874-8760-e51bc9f87fa5" href="https://linear.app/minswon/issue/APP-1020/에이전트-채팅-목록이-최근-50개로-잘려-51번째-이후-대화에는-닿을-방법이-없다">APP-1020</issue> 에이전트 채팅 목록 (server + web): 노트 다음

## 이 이슈에 남기는 것 (지금 안 함, 이유)

* 할 일 목록(워크스페이스·프로젝트): web `all-tasks.tsx` 가 전건을 받아 클라이언트에서 필터하므로 서버 필터 없이 페이지만 붙이면 깨집니다. 필터를 서버로 옮기는 설계가 먼저입니다.
* 임시 참여자(guests): 참석자·담당자 선택 상자가 전건을 기대합니다.
* 프로젝트·멤버·워크스페이스·위임: 구조적으로 작고, web 이 목록 전체로 「내 역할」 판정과 `@` 피커 후보를 만들어 잘리면 조용히 틀립니다.
* 채팅 메시지: 별도 설계(<issue id="5966ad30-0159-4874-8760-e51bc9f87fa5" href="https://linear.app/minswon/issue/APP-1020/에이전트-채팅-목록이-최근-50개로-잘려-51번째-이후-대화에는-닿을-방법이-없다">APP-1020</issue> 에 이유).
* 알림 벨은 첫 쪽만 읽고 `hasMore` 를 무시합니다. 기본 상한을 바꾸는 날 같이 고칩니다.
* 기존 필드 이름 통합(`afterX` 이름들): 옛 필드를 지우는 변경이라 web·ai 와 함께 별도로.

## 순서

server 변경 → docs 미러 → web 로컬 squash 순서(계약 미러 규칙)를 따릅니다.
```

## 댓글 원문

### 댓글 c09171ea-a5e3-4cef-89dd-36a0b04a3c3a

```json
{
  "id": "c09171ea-a5e3-4cef-89dd-36a0b04a3c3a",
  "attachments": [],
  "createdAt": "2026-10-09T08:13:27.083Z",
  "updatedAt": "2026-10-09T08:13:26.966Z",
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
실제로 자라는 목록이 모두 끝나 닫습니다.

**된 것**
- 노트(APP-1019), 에이전트 채팅(APP-1020), 임시 참여자(APP-1032·1039), 할 일(APP-1043)을 키셋 페이지네이션과 전체 수로 server·docs·web 에 반영했습니다. 알림 벨은 `hasMore` 를 따라 다음 쪽을 읽게 했습니다(web `5ebbd35`). 운영에서 배포 시험 때 동작을 확인했습니다.

**안 된 것 (본문에서 지금 안 하기로 한 항목, 필요해지면 새 이슈)**
- 프로젝트·멤버·워크스페이스·위임·연동·초대 목록: 구조적으로 작고, web 이 전체 목록으로 「내 역할」·`@` 피커를 만들어 잘리면 조용히 틀립니다.
- 채팅 메시지 목록, 기존 `afterX` 필드 이름 통합, 알림의 쪽 크기(`limit`) 조절: 서버 변경과 web·ai 합의가 필요합니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 5bd181af-5641-4a96-ad9c-5e3e5933ad4a

```json
{
  "id": "5bd181af-5641-4a96-ad9c-5e3e5933ad4a",
  "attachments": [],
  "createdAt": "2026-10-09T07:49:28.756Z",
  "updatedAt": "2026-10-09T07:49:28.736Z",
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
알림 벨이 `hasMore` 를 따라 다음 쪽을 읽습니다(web `dev`·`main` 5ebbd35, 로컬 squash). 노트·채팅·임시 참여자·할 일에 이어 알림 목록까지 web 반영이 끝났습니다. 남은 것은 서버 `limit` 가 먼저 필요한 목록(연동·초대·프로젝트·멤버·워크스페이스 등)이고, 알림의 쪽 크기(서버 고정 50) 조절도 서버 변경입니다. 이슈는 그 후속 때문에 열어 둡니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1015",
  "uuid": "c91888f3-0ae3-41ed-94a0-20b835abe3a3",
  "title": "목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1015/목록-api-페이지네이션이-두-방식으로-갈려-있고-목록-16개는-무제한이다",
  "gitBranchName": "feature/app-1015-목록-api-페이지네이션이-두-방식으로-갈려-있고-목록",
  "createdAt": "2026-10-08T09:01:46.595Z",
  "updatedAt": "2026-10-09T08:13:28.414Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T08:13:28.385Z",
  "startedAt": "2026-10-09T03:05:10.966Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "heymoa-server",
    "heymoa-web"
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
      "startedAt": "2026-10-08T09:01:46.595Z",
      "endedAt": "2026-10-09T03:05:10.983Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T03:05:10.983Z",
      "endedAt": "2026-10-09T08:13:28.407Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T08:13:28.407Z",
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
        "id": "APP-1007",
        "title": "REST·WebSocket 계약 정리가 밀려 있다 (경로 재배치, 페이지네이션 통일, 미사용 엔드포인트)"
      },
      {
        "id": "APP-1020",
        "title": "에이전트 채팅 목록이 최근 50개에서 잘려 이전 대화에 닿을 수 없다"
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

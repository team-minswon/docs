# APP-1127 — 워크스페이스에 처음 들어온 사용자가 우하단 에이전트 채팅 버튼이 무엇인지 알아보지 못합니다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1127/워크스페이스에-처음-들어온-사용자가-우하단-에이전트-채팅-버튼이-무엇인지-알아보지-못합니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
워크스페이스 화면 우하단의 에이전트 채팅 버튼은 말없는 둥근 검정 아이콘(48px)이라, 처음 온 사람은 무엇을 하는 버튼인지 알 수 없습니다.

## 할 일

* 버튼을 아이콘 + 「내 에이전트」 라벨 알약으로 바꿉니다 (이름이 보이게).
* 이 브라우저에서 처음 들어왔을 때 버튼 위에 작은 안내 카드를 띄웁니다. 에이전트가 하는 일(회의록 찾기·할 일 만들기·Linear 이슈·웹 검색)을 짧게 알리고, 예시 질문을 누르면 채팅이 열려 바로 보냅니다.
* 「다시 보지 않기」를 누르거나 에이전트를 열면 이 브라우저에서 다시 안 뜹니다 (localStorage).
* 이후에는 hover/포커스 시 한 줄 툴팁만.

## 기준

* 하이드레이션 안전, Esc 로 닫기, prefers-reduced-motion, 모바일 폭에서 화면을 가리지 않음.
* 안내 문구는 chat-starter 가 이미 말하는 범위만.
```

## 댓글 원문

### 댓글 2b561705-c069-4eb5-a892-6bc890e7c2c5

```json
{
  "id": "2b561705-c069-4eb5-a892-6bc890e7c2c5",
  "attachments": [],
  "createdAt": "2026-10-16T08:00:19.416Z",
  "updatedAt": "2026-10-16T08:00:18.649Z",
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
머지: b51bb3bef22a33216d8ed72ed0af5d9b0798449a (dev)

**된 것**
- 우하단 버튼을 아이콘만 있던 48px 원에서 아이콘 + 「내 에이전트」 알약(높이 44px)으로 바꿨습니다. 접근 이름도 「내 에이전트 열기」로 맞췄습니다 (스크린샷으로 확인).
- 이 브라우저에서 처음이면 버튼 위에 안내 카드가 뜹니다. chat-starter 의 하는 일 넷(회의록에서 찾기·할 일 만들기·외부 도구로 잇기·웹에서 찾기)을 그대로 재사용했고, 「바꾸는 일은 먼저 물어봐요」만 덧붙였습니다. 버튼에는 약한 pulse 가 붙습니다 (prefers-reduced-motion 이면 없음).
- 「다시 보지 않기」·Esc·「열어 보기」·버튼 클릭 어느 쪽이든 닫으면 `heymoa:agent-intro-dismissed` 가 localStorage 에 남아 다시 안 뜹니다. 저장소를 못 읽거나 못 써도 화면은 정상입니다 (읽기 실패는 안 띄움, 쓰기 실패는 이번 방문만 닫힘).
- 이후에는 hover·포커스 시 한 줄 툴팁만 보입니다. 카드가 떠 있는 동안은 툴팁을 끕니다.
- 하이드레이션 안전: useSyncExternalStore 의 서버 스냅샷을 「닫힘」으로 두어 첫 렌더에서 저장소를 읽지 않습니다.
- 검증: vitest 2459 통과, lint 0 error, typecheck·build 통과, smoke·chat-turn-stream·workspace-navigation e2e 63건 통과, 임시 Playwright 로 데스크톱 1440 과 모바일 375 첫 방문·닫은 뒤·hover·패널 열림 스크린샷 확인(스크립트는 삭제), codex review 지적 없음.

**안 된 것**
- 안내 카드의 예시 질문을 눌러 바로 보내는 동작은 넣지 않았습니다. 패널이 처음 열릴 때 질문을 넘겨받는 배선이 필요해서, 카드는 「열어 보기」로 패널을 열고 거기 빈 화면의 예시 카드(ChatStarter)가 이어받도록 했습니다.
- 이 브라우저 기준이라 다른 브라우저·기기에서는 다시 한 번 뜹니다 (서버 저장 없음).

**설계와 달라진 것**
- 없습니다 (이슈 본문의 「예시 질문을 누르면 채팅이 열려 바로 보냅니다」는 위 이유로 「하는 일 목록 + 열어 보기」로 줄였습니다).
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1127",
  "uuid": "7972332d-94ee-4ba0-9d3a-558808d866a0",
  "title": "워크스페이스에 처음 들어온 사용자가 우하단 에이전트 채팅 버튼이 무엇인지 알아보지 못합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1127/워크스페이스에-처음-들어온-사용자가-우하단-에이전트-채팅-버튼이-무엇인지-알아보지-못합니다",
  "gitBranchName": "feature/app-1127-워크스페이스에-처음-들어온-사용자가-우하단-에이전트",
  "createdAt": "2026-10-16T07:49:41.404Z",
  "updatedAt": "2026-10-16T08:00:23.231Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:00:23.194Z",
  "startedAt": "2026-10-16T07:49:41.453Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-16T07:49:41.404Z",
      "endedAt": "2026-10-16T08:00:23.222Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:00:23.222Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

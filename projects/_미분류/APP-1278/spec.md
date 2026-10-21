# APP-1278 — 새 노트를 열 때 오른쪽 내 에이전트를 빈 새 대화로 시작

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1278/새-노트를-열-때-오른쪽-내-에이전트를-빈-새-대화로-시작)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

새 노트를 만들면 노트 전체 화면 오른쪽 「내 에이전트」 레일에 마지막으로 쓰던 대화가 그대로 보입니다. 레일은 셸의 개인 챗봇 패널(`components/chat/personal-chat.tsx`)을 포털해 오는데, 이 패널은 워크스페이스마다 하나만 살고 대화를 따로 고르지 않았으면 목록 첫 줄(`lib/chat/use-chat-turn.ts`의 `chats[0]`)을 엽니다. 노트 생성(`lib/workspace/use-create-meeting.ts`)은 노트 화면으로 이동만 하고 대화 선택에는 손대지 않습니다. 새 회의를 시작한 사람은 앞 회의 이야기가 아니라 빈 화면에서 시작하길 기대합니다.

## 하는 것

- [ ] 새 노트를 만들면 개인 챗봇 패널이 헤더의 ＋(새 대화)와 같은 빈 새 대화로 바뀝니다. 패널이 아직 한 번도 열리지 않았어도 같습니다
- [ ] 빈 새 대화는 지금처럼 서버에 대화를 만들지 않고, 첫 전송 때 만들어집니다. 새 노트 칩은 기존 프리필 규칙대로 붙습니다

## 안 하는 것

* 이미 있는 노트를 열 때의 대화 선택은 바꾸지 않습니다. 요청 범위가 새 노트입니다
* server·계약 변경은 없습니다. 새 대화는 기존 첫 전송 경로(`createAgentChat`)를 그대로 씁니다
* 노트별로 대화를 묶어 기억하는 기능은 다루지 않습니다

## 완료 기준

- [ ] 대화가 있는 워크스페이스에서 새 노트를 만들면 오른쪽 레일 헤더가 「새 대화」이고 이전 메시지가 보이지 않습니다 (vitest·e2e)
- [ ] 기록(시계 아이콘)에서 이전 대화로 그대로 돌아갈 수 있습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

우선순위는 사용자 체감 개선이지만 막힌 흐름은 없어 Medium으로 두었습니다.

---

* 선행: 없음
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 c0bd9355-8b2e-4a46-8204-bd63f5f22bc0

```json
{
  "id": "c0bd9355-8b2e-4a46-8204-bd63f5f22bc0",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:12.934Z",
  "updatedAt": "2026-10-21T13:18:12.910Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f5a73c43 (dev·main, 2026-10-21)

**된 것**
- 새 노트를 만들면 오른쪽 내 에이전트가 이전 대화 대신 빈 새 대화로 열립니다(vitest·e2e 165건 통과)

**안 된 것**
- 이미 있는 노트를 열 때는 지금처럼 마지막 대화가 보입니다(범위 밖)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 f75efeab-b495-43c5-b32d-bb0cd80310db

```json
{
  "id": "f75efeab-b495-43c5-b32d-bb0cd80310db",
  "attachments": [],
  "createdAt": "2026-10-21T11:42:24.530Z",
  "updatedAt": "2026-10-21T11:42:24.506Z",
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
e2e 실행 중 우회한 것이 있어 남깁니다.

`pro-65` worktree가 같은 시각 e2e를 돌리며 3100 포트를 쓰고 있었고, `playwright.config.ts`의 `reuseExistingServer`가 그 서버(다른 브랜치 코드)를 재사용해 90건이 무더기로 실패했습니다. 커밋하지 않는 임시 설정으로 포트만 3110으로 바꿔 돌렸고, 부하(load 37) 때문에 시간 초과로 실패한 25건은 `--last-failed --workers=2`로 다시 돌려 통과했습니다. 남은 1건(`download.spec.ts`)은 기대값에 `localhost:3100`이 박혀 있어 포트를 바꾼 탓이며 이 변경과 무관합니다. 로컬 커밋 `bbd777c3`, push는 하지 않았습니다.
```

#### 댓글 981efffe-775a-49c7-b6bd-0ece599d95b1

```json
{
  "id": "981efffe-775a-49c7-b6bd-0ece599d95b1",
  "attachments": [],
  "createdAt": "2026-10-21T11:23:43.462Z",
  "updatedAt": "2026-10-21T11:23:43.432Z",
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
착수합니다. 브랜치 `feature/app-1278-new-note-blank-chat`(로컬 worktree).

노트 생성 진입점이 `useCreateMeeting` 하나뿐이라, 여기서 개인 챗봇에 「새 대화로 시작」을 요청하고 패널이 그 요청을 헤더 ＋와 같은 `startNewChat` 경로로 받게 하겠습니다. 패널이 아직 마운트되지 않았으면 처음부터 빈 대화로 마운트해 이전 대화가 한 번도 스치지 않게 합니다. 그다음 vitest와 e2e로 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1278",
  "uuid": "aaedae67-aeb5-4969-a0b8-3f740e7dfc66",
  "title": "새 노트를 열 때 오른쪽 내 에이전트를 빈 새 대화로 시작",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1278/새-노트를-열-때-오른쪽-내-에이전트를-빈-새-대화로-시작",
  "gitBranchName": "feature/app-1278-새-노트를-열-때-오른쪽-내-에이전트를-빈-새-대화로",
  "createdAt": "2026-10-21T11:23:23.249Z",
  "updatedAt": "2026-10-21T13:18:14.856Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:14.829Z",
  "startedAt": "2026-10-21T11:23:26.652Z",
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
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-21T11:23:23.249Z",
      "endedAt": "2026-10-21T11:23:26.670Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T11:23:26.670Z",
      "endedAt": "2026-10-21T13:18:14.850Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:14.850Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

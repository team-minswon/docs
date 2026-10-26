# APP-1415 — 에이전트 대화를 지우는 길을 하나로 모으고, 나가기·추방 때 그 워크스페이스의 본인 대화를 지운다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1415](https://linear.app/minswon/issue/APP-1415/에이전트-대화를-지우는-길을-하나로-모으고-나가기추방-때-그-워크스페이스의-본인-대화를-지운다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상 (server 5400dccca 기준 검토)

* 탈퇴(`UserDataPurgeStore.purge`)와 워크스페이스 삭제(`WorkspaceDeletionStore.purge`)는 `agent_chats` 를 원시 SQL 로 지워 `AgentChatDeletionHandler` 를 거치지 않는다 — 도는 턴 취소 키와 `chats.changed` 힌트가 빠지고, `CHAT_DELETED` 아웃박스를 세 곳(`AgentChatDeletionHandler`·`PurgeDeletedUserHandler`·`ContinueWorkspaceDeletionHandler`)이 따로 쓴다.
* 나가기·추방·탈퇴 중 나가기는 본인 대화를 지우지 않아 기한 없이 남고, 다시 초대받으면 다시 보인다.
* 대화 만들기가 멤버 행을 잠그지 않아, 나가기·추방과 겹치면 떠난 사람의 대화가 새로 생길 수 있다.

## 결정 (2026-10-23 사용자)

* 「에이전트 대화를 지우는 길은 하나」 — 직접 삭제·노트 삭제·나가기·추방·탈퇴·워크스페이스 삭제가 모두 `AgentChatDeletionHandler` 를 지난다.
* 나가기·추방되면 그 워크스페이스의 그 사람 대화를 같은 트랜잭션(워크스페이스 락 안)에서 지운다.
* 팀 기록(할 일·검토·지식·외부 도구로 보낸 것, 할 일 변경자)은 남기고 개인 대화만 지운다.

## 구현

* 고를 대상(`AgentChatDeletionTarget`: 대화 하나 · 노트에 딸린 대화 · 워크스페이스의 그 사람 대화 · 워크스페이스 전체 · 그 사람 전체)을 한곳에 모으고 잠금 조회는 영속 모듈 한 자리.
* 멤버 이탈 이벤트의 동기 리스너가 LEAVE·REMOVE·WITHDRAW 에서 그 사람 대화를 지운다. WORKSPACE_DELETED 는 기존 단계 분할대로 마지막 걸음이 지운다.
* 탈퇴 정리·워크스페이스 마지막 걸음은 원시 SQL 대신 낮은 층 포트(`AgentChatPurgePort`)로 같은 핸들러를 부른다.
* 대화 만들기는 멤버 행을 `FOR SHARE` 로 읽는다.
* harness architecture.md 에 「채팅 삭제 단일 경로」.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1415",
  "uuid": "464cba98-8961-4440-84ce-92f3888beea3",
  "title": "에이전트 대화를 지우는 길을 하나로 모으고, 나가기·추방 때 그 워크스페이스의 본인 대화를 지운다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1415/에이전트-대화를-지우는-길을-하나로-모으고-나가기추방-때-그-워크스페이스의-본인-대화를-지운다",
  "gitBranchName": "feature/app-1415-에이전트-대화를-지우는-길을-하나로-모으고-나가기추방",
  "createdAt": "2026-10-23T10:09:31.142Z",
  "updatedAt": "2026-10-23T11:21:19.727Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T10:52:17.947Z",
  "startedAt": "2026-10-23T10:09:31.304Z",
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
      "id": "6173c697-8220-4902-bcbe-eaa98dc6558e",
      "title": "[PRO-69] 채팅 삭제 단일 경로와 나가기·추방 때 본인 대화 삭제를 데이터 흐름·대조표에 기록 (APP-1415·1417)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/293"
    },
    {
      "id": "820b1d3c-cc8c-438f-991e-82902814ab94",
      "title": "[APP-1415·1416] 에이전트 대화를 지우는 길을 하나로 모으고 나가기·추방 때 본인 대화를 지운다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/531"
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
      "startedAt": "2026-10-23T10:09:31.142Z",
      "endedAt": "2026-10-23T10:52:17.977Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T10:52:17.977Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1409",
        "title": "처리방침대로 노트 삭제 때 딸린 에이전트 대화를 지우고, 대화를 직접 지울 수 있게 한다"
      },
      {
        "id": "APP-1417",
        "title": "나가기·내보내기 확인창과 가이드·처리방침에 에이전트 대화 삭제를 알린다"
      },
      {
        "id": "APP-1416",
        "title": "ai 에 남은 지워진 채팅의 체크포인트를 CHAT_DELETED 재발행으로 정리한다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글



#### 04847633-a1c0-4f62-b596-fc5ca525f1e0


```json
{
  "id": "04847633-a1c0-4f62-b596-fc5ca525f1e0",
  "attachments": [],
  "createdAt": "2026-10-23T10:52:27.053Z",
  "updatedAt": "2026-10-23T10:52:27.025Z",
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
server PR #531 병합(dev `7504d3f59`). 배포는 아직(감독이 server·ai·web 을 모아 한 번에).

- 대화 삭제는 `AgentChatDeletionHandler.delete(AgentChatDeletionTarget)` 하나. 탈퇴·워크스페이스 마지막 걸음의 원시 SQL·중복 `CHAT_DELETED` 제거 → `AgentChatPurgePort`
- 나가기·추방·탈퇴 중 나가기: `DeleteAgentChatsOnMembershipEnded`(동기, 워크스페이스 락 안). 워크스페이스 삭제는 마지막 걸음
- 대화 만들기 멤버 행 `FOR SHARE`
- 시험: `AgentChatMembershipDeletionIT` 7개 + 기존 삭제 IT, `./gradlew spotlessCheck build` 통과, CI 통과
- 부작용 점검: 팀 기록(할 일·검토·지식·외부 도구)·위임(MCP)·PostHog·알림은 채팅 id 를 가리키지 않음
```

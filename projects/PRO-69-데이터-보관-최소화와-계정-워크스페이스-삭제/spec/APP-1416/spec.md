# APP-1416 — ai 에 남은 지워진 채팅의 체크포인트를 CHAT_DELETED 재발행으로 정리한다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1416](https://linear.app/minswon/issue/APP-1416/ai-에-남은-지워진-채팅의-체크포인트를-chatdeleted-재발행으로-정리한다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

ai 체크포인트에 server `agent_chats` 에 없는 thread 가 98건 남아 있다(<issue id="6f5e90be-3d6b-48dc-901c-b0ca7f402194" href="https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비">APP-1379</issue> 소비 이전에 server 가 지운 채팅).

## 결정 (2026-10-23 사용자 승인)

* 일회성 정리를 재현 가능하게: server 에 없는 chat id 를 계산해 server 아웃박스에 `CHAT_DELETED` 를 다시 쓴다(ai 소비는 멱등, 펜스도 닫힘).
* 먼저 개수만 세는 dry-run, 실행 뒤 ai 쪽 잔여 0 확인.
* 운영 DB 쓰기는 이 정리에 한해 허용. 실행은 server·ai 배포 뒤 감독 지시로.

## 산출물

* server `scripts/ops/` 의 스크립트(dry-run 기본, `--apply` 로 아웃박스 행 삽입, 같은 id 의 PENDING 행이 있으면 건너뜀).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1416",
  "uuid": "f2ab35a9-dd03-435c-813f-1c9c16d5dd10",
  "title": "ai 에 남은 지워진 채팅의 체크포인트를 CHAT_DELETED 재발행으로 정리한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1416/ai-에-남은-지워진-채팅의-체크포인트를-chatdeleted-재발행으로-정리한다",
  "gitBranchName": "feature/app-1416-ai-에-남은-지워진-채팅의-체크포인트를-chat_deleted",
  "createdAt": "2026-10-23T10:09:40.841Z",
  "updatedAt": "2026-10-23T11:29:25.528Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T11:29:25.500Z",
  "startedAt": "2026-10-23T10:09:40.968Z",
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
      "id": "37f34f39-90c1-4416-946a-527960b17634",
      "title": "[APP-1416] 고아 채팅 스크립트가 TSID 만 재발행하고 그 밖의 thread 는 따로 보여 준다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/532"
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
      "startedAt": "2026-10-23T10:09:40.841Z",
      "endedAt": "2026-10-23T11:29:25.522Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T11:29:25.522Z",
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
        "id": "APP-1415",
        "title": "에이전트 대화를 지우는 길을 하나로 모으고, 나가기·추방 때 그 워크스페이스의 본인 대화를 지운다"
      },
      {
        "id": "APP-1379",
        "title": "ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비"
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



#### 91ac318f-a0af-4752-ac03-8fed1563f9a9


```json
{
  "id": "91ac318f-a0af-4752-ac03-8fed1563f9a9",
  "attachments": [],
  "createdAt": "2026-10-23T11:29:32.521Z",
  "updatedAt": "2026-10-23T11:29:32.500Z",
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
완료.

- probe·스모크 thread 7개의 ai 행을 한 트랜잭션에서 지웠다: checkpoints 21·blobs 21·writes 28·fences 0. 지우기 전에 개수를 셌고, TSID 가 아닌 thread 가 이 7개뿐인 것을 확인한 뒤 커밋했다.
- `heymoa-ai-dlq` 에서 이 6건(chatId 일치)만 지웠다. 다른 메시지는 없었다.
- 스크립트를 Crockford TSID 13자로 좁히고 TSID 아닌 thread 를 따로 출력하게 고쳤다: PR #532, dev `140c4212d`.
- 운영 verify: server 에 없는 채팅 thread 0, TSID 아닌 thread 0, exit 0. 터널을 닫았다.
```


#### 8b6bc9b5-1a9e-4eb6-91d4-9b4432b15e27


```json
{
  "id": "8b6bc9b5-1a9e-4eb6-91d4-9b4432b15e27",
  "attachments": [],
  "createdAt": "2026-10-23T11:21:35.743Z",
  "updatedAt": "2026-10-23T11:21:35.725Z",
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
운영 실행(2026-10-23, server td 142 배포 뒤).

- count 97 → apply `INSERT 0 97` → server 아웃박스 97건 모두 PUBLISHED.
- ai 소비 뒤 잔여: **91건 정리, 6건 남음.** 남은 6건은 실제 채팅이 아니라 시험용 probe thread(`0PROBE0000AAA`·`AAB`·`AAC`·`0PROBEFINAL01`·`0PROBETIMING1`·`2`)다. TSID 에 없는 글자 O 가 들어 있어 ai `parse_tsid` 가 거절했고, 그 6건이 `heymoa-ai-dlq` 에 있다(본문 확인, 소비하지 않음).
- 97 vs 98: 98 에는 `SMOKE251VERIFY`(14자, 스모크 시험 thread)가 들어 있었다. 스크립트는 13자 TSID 모양만 세서 뺐다.
- 실제 사용자 채팅의 고아는 0. 남은 것: probe 7개(위 6 + SMOKE)의 ai 체크포인트를 직접 지울지, DLQ 6건을 비울지, 스크립트 정규식을 Crockford 문자표로 좁힐지는 결정이 필요하다.
```


#### 58719a63-2b70-4682-a57d-62d36ba11d4f


```json
{
  "id": "58719a63-2b70-4682-a57d-62d36ba11d4f",
  "attachments": [],
  "createdAt": "2026-10-23T10:52:29.488Z",
  "updatedAt": "2026-10-23T10:52:29.468Z",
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
스크립트 `scripts/republish-orphan-chat-deletions.py` 병합(#531, dev `7504d3f59`). 로컬 Postgres 에서 count→apply→apply(0건) 확인.

운영 dry-run(읽기 전용, 2026-10-23 19:50 KST): **server 에 없는 채팅 thread 97개**(ai 채팅 모양 thread 382, server agent_chats 286, 채팅 아닌 thread 5). 운영 `CHAT_DELETED` 0건.

남은 일: server·ai 배포 뒤 `apply` → ai 소비 뒤 `verify` 0 확인.
```

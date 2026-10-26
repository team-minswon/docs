# APP-1409 — 처리방침대로 노트 삭제 때 딸린 에이전트 대화를 지우고, 대화를 직접 지울 수 있게 한다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1409](https://linear.app/minswon/issue/APP-1409/처리방침대로-노트-삭제-때-딸린-에이전트-대화를-지우고-대화를-직접-지울-수-있게-한다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

* 처리방침 `messages/ko/legal.json:288-290`(en 같은 줄)은 에이전트 대화를 「노트나 워크스페이스를 삭제하면 함께 삭제」, 「이용자가 삭제할 때까지 보관」으로 적었다.
* 실제: 노트를 지워도 대화는 남는다(V33 에서 `agent_chats.note_id` FK 제거, ai `NOTE_DELETED` 는 채팅을 건드리지 않음). 워크스페이스 삭제·탈퇴 때는 지워진다. 사용자가 대화를 직접 지우는 기능은 없다.

## 결정 (2026-10-23 사용자)

* 처리방침 문구는 바꾸지 않는다. 동작을 처리방침에 맞춘다.
* 노트를 지우면 그 노트에 딸린 대화도 지운다.
* 이용자가 대화를 직접 지울 수 있게 한다(「이용자가 삭제할 때까지 보관」).

## 「딸린 대화」 정의

대화는 노트를 소유자로 갖지 않고(V33) 범위는 질문(USER 메시지)마다 붙는다. 대화 패널은 화면을 옮겨도 이어진다.

* **지운다**: 질문이 하나 이상이고 **모든 질문의 범위가 정확히 그 노트 하나**인 대화.
* **남긴다(참조만 끊김)**: 그 노트에서 시작했어도 다른 노트·프로젝트·범위 없음으로 이어 물은 대화, 여러 범위를 함께 붙인 대화. 남는 대화의 그 노트 참조는 조회 때 `ScopeRefResolver` 가 제목을 비워 끊는다(행의 id 는 개인정보가 아니라 고쳐 쓰지 않음).
* 기본안(「노트 범위로 시작한 대화는 삭제」)과 다른 점: 시작만 보면 그 뒤 다른 노트에 대해 나눈 대화까지 지워진다. 그래서 「모든 질문」으로 좁혔다.

## 구현

### server

* `DELETE /v1/agent-chats/{chatId}` — 본인 대화만, 204, 없거나 남의 대화·이미 지운 대화는 404 `AGENT_CHAT_NOT_FOUND`. 멤버십은 보지 않음(빠진 사람도 자기 대화는 지움).
* 노트 삭제 정리 포트(`NoteDeletionCleanup`)에 대화 정리 추가 — 노트 삭제 트랜잭션(프로젝트 → 노트 잠금) 안에서 딸린 대화를 `FOR UPDATE` 로 잠가 지움.
* 둘 다 같은 트랜잭션 아웃박스로 ai 에 대화마다 `CHAT_DELETED`, 도는 턴은 커밋 뒤 취소 키, 주인에게 `chats.changed` 힌트.
* 펜스(삭제와 겹치는 쓰기 규칙): 대화 자식을 쓰는 길(턴 생성·정산·승인 claim·되돌리기·접수 전 거절 삭제)이 대화 행을 `FOR KEY SHARE` 로 먼저 잡음. 턴 생성은 범위 노트를 `FOR SHARE` 로 먼저 잡아 노트 삭제가 커밋 전 첫 질문도 보게 함(`FOR KEY SHARE` 로는 노트 삭제의 `FOR NO KEY UPDATE` 와 안 겹침).

### web

* 대화 위쪽 「대화 삭제」, 기록 줄의 휴지통, 확인창. 열린 대화를 지우면 빈 새 대화.
* 노트 삭제 확인창 문구, 사용 가이드(ko·en) 갱신.

## 진행

* 2026-10-23 사용자 지시: 다른 배포(문의 답변 메일·탈퇴 알림, 일시정지 통일)가 먼저 나간 뒤 처리. 구현·테스트·PR·CI 까지 하고 server 병합·배포와 web push 는 대기.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1409",
  "uuid": "467faed4-a325-474d-93e2-3f67165fdf14",
  "title": "처리방침대로 노트 삭제 때 딸린 에이전트 대화를 지우고, 대화를 직접 지울 수 있게 한다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1409/처리방침대로-노트-삭제-때-딸린-에이전트-대화를-지우고-대화를-직접-지울-수-있게-한다",
  "gitBranchName": "feature/app-1409-처리방침대로-노트-삭제-때-딸린-에이전트-대화를-지우고",
  "createdAt": "2026-10-23T03:37:35.249Z",
  "updatedAt": "2026-10-24T08:46:38.047Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T04:15:11.512Z",
  "startedAt": "2026-10-23T03:38:12.978Z",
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
      "id": "d7a08490-b267-4f1c-979c-189dbc6c456d",
      "title": "[APP-1409] 에이전트 대화 직접 삭제와 노트 삭제 때 딸린 대화 삭제",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/528"
    },
    {
      "id": "0a642e5c-b046-404b-9db6-ea38f16ed0ef",
      "title": "[APP-1409] 내 대화 삭제 계약과 노트 삭제의 CHAT_DELETED 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/291"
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
      "startedAt": "2026-10-23T03:37:35.249Z",
      "endedAt": "2026-10-23T03:38:12.994Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T03:38:12.994Z",
      "endedAt": "2026-10-23T04:15:11.530Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T04:15:11.530Z",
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
        "id": "APP-1424",
        "title": "기존 E2E가 바뀐 로그인 화면과 삭제 아이콘을 잘못 선택합니다"
      },
      {
        "id": "APP-1415",
        "title": "에이전트 대화를 지우는 길을 하나로 모으고, 나가기·추방 때 그 워크스페이스의 본인 대화를 지운다"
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



#### bebc08e3-ee3e-4604-ad25-8610f2deb272


```json
{
  "id": "bebc08e3-ee3e-4604-ad25-8610f2deb272",
  "attachments": [],
  "createdAt": "2026-10-23T04:39:56.662Z",
  "updatedAt": "2026-10-23T04:39:56.637Z",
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
완료. 운영 반영됨.

- server: #528 `020908e1` → task-definition 140 롤아웃 COMPLETED(13:38, #527 과 함께)
- web: `90154a9d` `dev:main` push, Vercel success
- docs: #291 `99059cb2`
- 딸린 대화 = 질문이 하나 이상이고 모든 질문의 범위가 정확히 그 노트 하나인 대화. 대화 위쪽 「대화 삭제」·기록 줄 휴지통·확인창, 노트 삭제 확인창과 가이드(ko·en) 갱신.
```


#### db4a1f91-ca52-4710-ad70-2cb90d967c1d


```json
{
  "id": "db4a1f91-ca52-4710-ad70-2cb90d967c1d",
  "attachments": [],
  "createdAt": "2026-10-23T04:15:24.693Z",
  "updatedAt": "2026-10-23T04:15:24.182Z",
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
병합 완료, 배포·web push 는 대기.

- docs #291 squash 병합: `99059cb2`
- server #528 squash 병합(CI Build and format 통과): `020908e1` — 운영 배포는 #527 과 묶어 다른 에이전트가 진행
- web 로컬 dev squash: `90154a9d` (push 안 함, server 배포 뒤 `dev:main`)
```


#### caeb3b42-4811-4c5b-8e7e-88f372173bd2


```json
{
  "id": "caeb3b42-4811-4c5b-8e7e-88f372173bd2",
  "attachments": [],
  "createdAt": "2026-10-23T04:14:27.435Z",
  "updatedAt": "2026-10-23T04:14:27.402Z",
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
구현·테스트·PR·CI 완료, 병합·배포·web push 는 대기(다른 배포 뒤 「진행」 지시를 기다림).

- server PR: team-minswon/heymoa-server#528 (`e7e7ae6c8`, CI Build and format 통과). 로컬 `clean spotlessCheck build openapi3` 통과, 157경로.
- docs 미러: team-minswon/docs#291 (`31757bfe`, 미병합)
- web: 워크트리 `feature/app-1409-agent-chat-delete` `75dae50a` (dev 로컬 squash 전). test:run 3111 통과·lint·typecheck·build 통과, e2e 4건(새 대화 삭제 시험, 노트 삭제, 두 대화, 스크롤) 통과, 1440·1024 화면 확인.
- 처리방침 대조: 「노트나 워크스페이스를 삭제하면 함께 삭제」는 다른 노트·프로젝트도 함께 물은 대화가 남는 점을 따로 적지 않았다. 문구는 그대로 두기로 했으므로 바꾸지 않았다. 「이용자가 삭제할 때까지」는 이제 맞는다.
```

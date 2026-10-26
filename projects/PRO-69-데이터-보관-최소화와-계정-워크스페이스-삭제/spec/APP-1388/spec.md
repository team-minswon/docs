# APP-1388 — 삭제 경로의 동시성·정합성을 지키는 통합 테스트가 없다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1388](https://linear.app/minswon/issue/APP-1388/삭제-경로의-동시성정합성을-지키는-통합-테스트가-없다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
계정·워크스페이스 삭제(PRO-69)를 만들기 전에, 지금 있는 삭제 경로가 동시 요청과 늦게 도착한 작업 앞에서 데이터를 일관되게 남기는지 실제 스레드 경합으로 검증하는 통합 테스트를 더합니다.

## 대상

* 노트 삭제(`DeleteNoteService`) — 오디오 정리 아웃박스·ai 통지, 같은 노트 동시 삭제(멱등)
* 화자 분리 조립과 노트 삭제 경합(`AssembleDiarizationJobService`)
* 삭제된 세션에 늦게 도착한 녹음 조각(`AudioIngestHandler`)
* 진행 중 전사 세션·분석 요청·후속(일시정지 리마인더·자동 종료) 중 노트 삭제
* 멤버 나가기·역할 변경과 마지막 ADMIN 불변식 동시 요청, 초대 수락과 멤버 변경 경합
* 프로젝트 삭제와 노트 생성 경합

## 원칙

* 통과하는 테스트만 PR 에 넣습니다. 버그를 드러낸 재현은 별도 이슈로 남깁니다.
* 제품 코드는 고치지 않습니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1388",
  "uuid": "3a3c4554-6f86-46c4-855f-bee1c3dd701a",
  "title": "삭제 경로의 동시성·정합성을 지키는 통합 테스트가 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1388/삭제-경로의-동시성정합성을-지키는-통합-테스트가-없다",
  "gitBranchName": "feature/app-1388-삭제-경로의-동시성정합성을-지키는-통합-테스트가",
  "createdAt": "2026-10-22T12:05:55.415Z",
  "updatedAt": "2026-10-22T12:27:13.111Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T12:27:13.078Z",
  "startedAt": "2026-10-22T12:05:55.549Z",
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
      "id": "a5fc0bb8-d0b5-44c0-a9b2-0585a90e2bee",
      "title": "[APP-1388] 삭제 경로의 동시성·정합성 통합 테스트",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/518"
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
      "startedAt": "2026-10-22T12:05:55.415Z",
      "endedAt": "2026-10-22T12:27:13.104Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T12:27:13.104Z",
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
        "id": "APP-1390",
        "title": "합본 기록 뒤 제출 전에 노트를 지우면 삭제된 회의 녹음이 화자 분리 업체로 나가고 ERROR 가 찍힌다"
      },
      {
        "id": "APP-1389",
        "title": "프로젝트 삭제와 노트 생성이 겹치면 진 쪽이 FK 위반 500 으로 끝난다"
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



#### f4bcfc08-c160-4f4b-92e5-1e773304bab7


```json
{
  "id": "f4bcfc08-c160-4f4b-92e5-1e773304bab7",
  "attachments": [],
  "createdAt": "2026-10-22T12:26:44.920Z",
  "updatedAt": "2026-10-22T12:26:44.858Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/518 (CI 통과, 병합 전)

**된 것**
- 삭제 경합 통합 테스트 12건 추가(노트 동시 삭제·분석 재요청·녹음 시작·늦은 조각·조립 중 실제 삭제·자동 종료·리마인더·관리자 불변식 4건·프로젝트 삭제 vs 노트 생성). 로컬 `./gradlew spotlessCheck build` 5분 21초 통과, CI 통과

**안 된 것**
- 드러난 결함 둘은 고치지 않고 APP-1389·APP-1390 으로 뺐습니다
- 계정·워크스페이스 삭제는 아직 없어 대상에서 빠졌습니다(PRO-69 구현 때)

**설계와 달라진 것**
- 분석 요청 경합은 운영 경로인 `retryable` 로 봅니다(`invoke` 는 운영 호출자 없음)
```


#### 1ac33d61-5673-4b81-ac81-f2af8b098b54


```json
{
  "id": "1ac33d61-5673-4b81-ac81-f2af8b098b54",
  "attachments": [],
  "createdAt": "2026-10-22T12:14:09.933Z",
  "updatedAt": "2026-10-22T12:14:09.870Z",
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
④ 경합 재현 중 실제 결함 둘이 드러나 별도 이슈로 뺐습니다. PR 에는 통과하는 테스트만 넣습니다.
- APP-1389 — 프로젝트 삭제와 노트 생성 경합 시 진 쪽이 FK 위반 500(정합성은 FK 가 지킴, 낮음). PR 의 테스트는 「프로젝트 없는 노트가 안 남는다」만 단언합니다.
- APP-1390 — 합본 기록 뒤 제출 전 노트 삭제 시 삭제된 회의 녹음이 업체로 제출되고 ERROR 가 찍힘(중간).

참고: `CaptureMeetingAnalysisRequestHandler.invoke`(REPEATABLE READ)는 삭제와 겹치면 `NoteNotFoundException` 대신 직렬화 실패(`CannotAcquireLockException`)로 끝납니다. 운영 호출자가 없고(자동·수동 재요청은 READ COMMITTED 경로) 테스트에서만 쓰여 이슈로 만들지 않았습니다. 경합 테스트는 운영 경로인 `retryable` 로 바꿨습니다.
```


#### 48bd0630-639c-4c2a-9aee-47075b917609


```json
{
  "id": "48bd0630-639c-4c2a-9aee-47075b917609",
  "attachments": [],
  "createdAt": "2026-10-22T12:06:02.609Z",
  "updatedAt": "2026-10-22T12:06:02.589Z",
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
착수합니다. `origin/dev`(4bea4df04)에서 `.worktrees/app-1388` 을 팠습니다.
1. 삭제 경로별 기존 IT·락 구조를 먼저 읽습니다(노트 삭제·화자 분리 조립·녹음 수신·멤버 변경).
2. 경합을 CountDownLatch/ExecutorService 로 재현하는 IT 를 경로마다 하나씩 쓰고, 최종 DB·아웃박스·저장소 상태를 단언합니다.
3. 실패하는 재현은 PR 에서 빼고 별도 이슈로 남깁니다.
```

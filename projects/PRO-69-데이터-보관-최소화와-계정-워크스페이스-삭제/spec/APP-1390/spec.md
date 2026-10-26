# APP-1390 — 합본 기록 뒤 제출 전에 노트를 지우면 삭제된 회의 녹음이 화자 분리 업체로 나가고 ERROR 가 찍힌다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1390](https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


````markdown
<issue id="3a3c4554-6f86-46c4-855f-bee1c3dd701a" href="https://linear.app/minswon/issue/APP-1388/삭제-경로의-동시성정합성을-지키는-통합-테스트가-없다">APP-1388</issue> 경합 테스트에서 드러났습니다.

## 현상

`AssembleDiarizationJobService.process` 는 `state.recordMerged` 가 성공한 뒤 업체 제출(`api.diarize`)까지 노트·잡이 아직 있는지 다시 보지 않습니다. 그 사이(서명 URL 만들기)에 사용자가 노트를 지우면

1. 잡 행은 CASCADE 로 사라졌는데 업체에 **삭제된 회의의 합본 서명 URL** 을 제출합니다(과금도 나감).
2. `recordSubmitted` 가 실패해 `log.error("화자 분리 제출 기록 실패 …")` 가 찍힙니다 — 정상 사용자 행동이 ERROR 알람이 됩니다.

S3 합본은 두 번째 `NOTE_AUDIO_PURGE`(lease + 5분 지연)가 줍지만, 그 전까지 업체는 서명 URL 로 받아 갈 수 있습니다.

## 재현

`AssembleDiarizationJobServiceIT` 의 `MergedAudioStore.presignedGetUrl` 에 훅을 두고, 그 안에서 실제 `DeleteNoteService` 를 부릅니다.

```kotlin
beforePresign = { beforePresign = null; deleteNoteService(f.userId, f.noteId) }
enqueueSubmitOk("provider-after-delete")
service()()
// 기대: 「화자 분리 제출 기록 실패」 없음, 업체 요청 없음
// 실제: ERROR 한 줄 + 업체 요청 도착
```

## 심각도

중간 — 창은 짧지만(서명 URL 생성) 삭제한 녹음이 외부로 나가는 개인정보 문제이고, PRO-69 의 「데이터 보관 최소화」와 정면으로 어긋납니다. 계정·워크스페이스 삭제가 노트를 대량으로 지우면 창에 걸릴 확률이 오릅니다.

## 고칠 자리(제안)

제출 직전에 `state.exists(jobId)`(또는 lease 확인)를 한 번 더 보고, 없으면 합본을 지우고 INFO 로 끝냅니다. 그래도 남는 창(확인 뒤 제출 중 삭제)은 `recordSubmitted` 실패 시 잡이 없으면 ERROR 대신 INFO 로 낮추고 업체 잡 취소를 고려합니다.
````


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1390",
  "uuid": "c2657f5a-0758-4086-a6b3-93c16685b9b9",
  "title": "합본 기록 뒤 제출 전에 노트를 지우면 삭제된 회의 녹음이 화자 분리 업체로 나가고 ERROR 가 찍힌다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1390/합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의-녹음이-화자-분리-업체로-나가고-error-가-찍힌다",
  "gitBranchName": "feature/app-1390-합본-기록-뒤-제출-전에-노트를-지우면-삭제된-회의",
  "createdAt": "2026-10-22T12:13:57.104Z",
  "updatedAt": "2026-10-22T13:27:31.582Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T13:27:31.544Z",
  "startedAt": "2026-10-22T12:27:36.876Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "0345f6eb-77ba-4298-8cfe-46c07ad12b5b",
      "title": "[APP-1389·1390·1393·1394·1395·1396·1397] 삭제와 겹치는 쓰기를 한 잠금 규칙으로 직렬화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/520"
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
      "startedAt": "2026-10-22T12:13:57.104Z",
      "endedAt": "2026-10-22T12:27:36.913Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T12:27:36.913Z",
      "endedAt": "2026-10-22T13:27:31.565Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T13:27:31.565Z",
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
        "id": "APP-1389",
        "title": "프로젝트 삭제와 노트 생성이 겹치면 진 쪽이 FK 위반 500 으로 끝난다"
      },
      {
        "id": "APP-1388",
        "title": "삭제 경로의 동시성·정합성을 지키는 통합 테스트가 없다"
      },
      {
        "id": "APP-1397",
        "title": "분석 요청 만료 기록과 노트 삭제가 서로 다른 순서로 요청 행을 잠가 교착할 수 있다"
      },
      {
        "id": "APP-1396",
        "title": "녹음 중 노트를 지우면 전사 공백 기록이 FK 위반 WARN 을 되풀이한다"
      },
      {
        "id": "APP-1395",
        "title": "중지 회의 후속 행 스캔 중 노트가 지워지면 FK 위반으로 그 회차의 나머지 생성이 멈춘다"
      },
      {
        "id": "APP-1394",
        "title": "전사 분석 run 거절 기록 중 노트가 지워지면 원래 400 대신 500 이 난다"
      },
      {
        "id": "APP-1393",
        "title": "전사 분석 run 접수와 노트 삭제가 겹치면 FK 위반 500 이 난다"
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



#### 7806a1ec-46bb-4747-b131-b8c1ebc48c67


```json
{
  "id": "7806a1ec-46bb-4747-b131-b8c1ebc48c67",
  "attachments": [],
  "createdAt": "2026-10-22T13:13:03.029Z",
  "updatedAt": "2026-10-22T13:13:02.962Z",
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
설계를 바꿨습니다. 처음 안은 「제출 직전에 다시 확인」이었는데, 그 확인이 잠금 없는 읽기라 확인과 제출 사이 창이 남았습니다. 그래서 구조로 막았습니다(감독 지시: 땜질 대신 복합적으로).

**바뀐 구조**
- 업체 호출 직전에 잡 행을 잠근 짧은 트랜잭션에서 `ASSEMBLING → SUBMITTING` 으로 옮깁니다(`DiarizationJobStateHandler.beginSubmit`).
- 노트 삭제는 CASCADE 로 잡 행을 지우려면 이 잠금을 기다립니다. 그래서 「제출 시작 → 삭제」(이미 낸 회의를 지운 것과 같음) 아니면 「삭제 → 제출 안 함」(`NOTE_DELETED`, 합본 삭제 + INFO) 둘로만 끝납니다.
- 종료 인터럽트 판정(APP-757)은 메모리 표시(`submitStarted`) 대신 DB 단계 `SUBMITTING` 을 봅니다.
- 제출 중인 채 lease 가 만료된 잡(작업자가 업체 호출 도중 죽음)은 다시 집지 않고, 워치독이 실패로 마감합니다.
- 마이그레이션 `V20261022_2208__diarization_submitting_stage.sql`: 단계 CHECK 제약에 `SUBMITTING` 을 더합니다.

**같은 점검에서 나온 것**
- 같은 부류 다섯 곳: APP-1393·1394·1395·1396·1397. 재현 테스트로 교착을 확인한 1397 도 포함입니다.
- 규칙 정본: `harness/rules/architecture.md`, `NoteSessionLock.kt` KDoc 의 「삭제와 겹치는 쓰기」.
- 모두 PR #520 에 이슈별 커밋으로 올립니다.

**일부러 안 한 것**
- 업체 잡 취소: 포트에 취소 API 가 없습니다.
- 외부 호출 동안 잠금 유지: 그동안 삭제가 막힙니다.
```


#### 958c3324-77f5-43d4-bfc5-e7a7781bec1f


```json
{
  "id": "958c3324-77f5-43d4-bfc5-e7a7781bec1f",
  "attachments": [],
  "createdAt": "2026-10-22T12:27:39.583Z",
  "updatedAt": "2026-10-22T12:27:39.555Z",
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
착수합니다. APP-1389 와 한 브랜치(`feature/app-1390-delete-race`)·PR 하나로 올립니다.

1. `AssembleDiarizationJobService.process` 의 합본 기록 → 서명 URL → 제출 흐름과 lease 규칙을 먼저 읽습니다.
2. 제출 직전에 잡·노트 존재를 다시 보고, 사라졌으면 합본을 지우고 INFO 로 끝냅니다. 남는 창(제출 중 삭제)은 `recordSubmitted` 실패 시 잡이 없으면 INFO 로 낮춥니다.
3. 이슈 본문 재현을 `AssembleDiarizationJobServiceIT` 에 통과 테스트로 넣습니다.
```

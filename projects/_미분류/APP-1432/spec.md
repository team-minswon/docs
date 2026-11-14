# APP-1432 — 노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1432/노트-회의-길이가-미시작-세션진행-중-세션에서-0이-되고-전사-durationms와-노트-recordeddurationms가)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상 (운영 감사 2026-10-24, read-only)

1. 전사 `recording.durationMs`가 정렬상 **마지막 세션**을 쓴다. `started_at` NULL(READY_TIMEOUT 등 미시작 세션)이 NULLS LAST로 마지막에 와서 `0`이 된다. ENDED 165건 중 2건(최대 7,994,920ms 차이).
2. 진행 중 세션은 길이가 `0`이다(`endedAt ?: return 0`). 계약 문구 "OPEN 이면 지금까지"와 다르다.
3. 다음 세션의 원점이 활성화 순간 `sumEndedDurationMs`로 굳는데, 앞 세션이 봉인 전이면 벽시계를 더한다. 나중에 봉인돼 캡처 길이로 줄어도 원점은 그대로라 공백으로 덮이지 않는 무음이 축에 남는다. 세션 16개, 노트 8개, 최대 +340,700ms.
4. 노트 `recordedDurationMs`는 종료 세션 **길이 합**이고 전사 `durationMs`는 마지막 세션 끝이다. 규칙이 둘이다. 3번이 있으면 합이 축 끝보다 짧다(6노트).

## 할 일

* 회의 길이를 한 함수로 계산한다: 시작한 세션만 보고 `max(noteOffsetMs + 길이)`를 쓴다. 진행 중 세션은 전사에서 지금까지로, 노트에서 원점까지로 센다(화면이 activeSessionStartedAt부터 잰다). 읽을 때 계산하므로 백필하지 않는다.
* 활성화 원점도 같은 함수로 계산한다. 봉인 전 앞 세션의 길이는 audio_objects의 캡처 끝에서 잰다. 앞으로 생길 데이터에만 적용하고 기존 데이터는 백필하지 않는다.
* 세그먼트가 세션 캡처 길이를 넘는 1건(STT_PROVIDER_ERROR)은 범위 밖이다.
```

### Linear 댓글 원문

#### 댓글 7c2a5154-0623-43b7-ba46-5dd561655c8f

```json
{
  "id": "7c2a5154-0623-43b7-ba46-5dd561655c8f",
  "attachments": [],
  "createdAt": "2026-10-24T13:55:50.529Z",
  "updatedAt": "2026-10-24T13:55:50.493Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/535 (dev `4cf942ae7`, 배포하지 않았습니다)

**된 것**
- `MeetingAxis.lengthMs` 하나로 전사 `durationMs`, 노트 `recordedDurationMs`, 활성화 원점을 계산합니다. 미시작 세션은 축에서 뺍니다. 진행 중 세션은 전사에서 지금까지, 노트에서 원점까지로 셉니다.
- 봉인 전 앞 세션 뒤의 원점은 audio_objects 캡처 끝으로 잽니다. 앞으로만 적용합니다.
- SQL `sumEndedDurationMs`를 지웠습니다.
- 검증: 로컬 `spotlessCheck build`, CI, `clean openapi3`(157경로), asyncapi validate. 회귀 IT 3개와 `MeetingAxisTest.LengthMs`를 추가했습니다.

**안 된 것**
- 계약 미러(docs `openapi3-server.yml`과 asyncapi 전사 구간의 설명 문구)를 아직 옮기지 않았습니다. 응답 모양은 그대로입니다.
- 앞 세션이 봉인 전인 동안 노트 `recordedDurationMs`는 그 세션을 벽시계로 셉니다. 봉인되면 맞아집니다.
- 결함 5(1건)와 기존 데이터 백필은 범위 밖입니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 e9774795-383e-49bb-a2b1-403373bb7eec

```json
{
  "id": "e9774795-383e-49bb-a2b1-403373bb7eec",
  "attachments": [],
  "createdAt": "2026-10-24T13:38:04.093Z",
  "updatedAt": "2026-10-24T13:38:04.050Z",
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
착수 메모입니다.

- `MeetingAxis.lengthMs(spans, now?)`를 둡니다. 전사 `durationMs`, 노트 `recordedDurationMs`, 활성화 원점이 모두 이 함수를 씁니다.
- SQL `sumEndedDurationMs`는 지웁니다. 활성화 원점은 Kotlin에서 계산하고, 봉인 전 세션은 `AudioObject.measure`의 캡처 폭으로 잽니다.
- 백필은 하지 않습니다. 계약은 필드 설명만 바뀌고 모양은 그대로입니다(REST `recordedDurationMs`·`durationMs`, asyncapi `recordedDurationMs`).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1432",
  "uuid": "c5a1ab4b-141b-4207-baa0-525fcfe1fa8c",
  "title": "노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1432/노트-회의-길이가-미시작-세션진행-중-세션에서-0이-되고-전사-durationms와-노트-recordeddurationms가",
  "gitBranchName": "feature/app-1432-노트-회의-길이가-미시작-세션진행-중",
  "createdAt": "2026-10-24T13:37:56.775Z",
  "updatedAt": "2026-10-24T17:35:59.794Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:55:41.944Z",
  "startedAt": "2026-10-24T13:37:56.836Z",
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
      "id": "29e484c4-b4c9-4949-ace7-a7a0349d0d5c",
      "title": "[APP-1432] 회의 길이를 시작한 세션의 회의 축 끝 하나로 계산",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/535"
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
      "startedAt": "2026-10-24T13:37:56.775Z",
      "endedAt": "2026-10-24T13:55:41.961Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:55:41.961Z",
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
    "relatedTo": [
      {
        "id": "APP-1448",
        "title": "노트 정보 탭의 타이포 위계를 세우고 기록 시간 문구를 회의 축 길이에 맞춘다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1432",
  "uuid": "c5a1ab4b-141b-4207-baa0-525fcfe1fa8c",
  "title": "노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T13:37:56.775Z",
  "updatedAt": "2026-10-24T17:35:59.794Z",
  "url": "https://linear.app/minswon/issue/APP-1432/노트-회의-길이가-미시작-세션진행-중-세션에서-0이-되고-전사-durationms와-노트-recordeddurationms가"
}
```

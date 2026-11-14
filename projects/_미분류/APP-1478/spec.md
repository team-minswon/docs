# APP-1478 — 쓰지 않는 녹음 디스크 저장소 코드와 export 걷기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1478/쓰지-않는-녹음-디스크-저장소-코드와-export-걷기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="a4e57aa7-04cd-41ba-a8dd-5f2ed72ae504" label="APP-705" href="https://linear.app/minswon/issue/APP-705/녹음-끊김-경험-30초-재개-창-알림-디스크-보관-제거-재부착-로그" /> 에서 녹음 조각을 IndexedDB 에 남기는 경로를 걷었습니다. 다만 `lib/transcription/audio-store.ts`·`fake-audio-store.ts` 파일은 「삭제는 따로 묻는다」며 남겨 두었습니다. 지금 쓰는 것은 계정 탈퇴 때 예전에 만든 IndexedDB 를 지우는 `deleteAudioStore` 하나뿐입니다(`lib/storage/user-flags.ts`).

남은 코드는 「새로고침 뒤에도 소리가 남는다」는 오해를 낳습니다. <issue id="6f9c609a-5e0a-4724-b4f4-bf1940a7b90b" label="APP-1474" href="https://linear.app/minswon/issue/APP-1474/끊김-안내의-녹음은-이-기기에-저장-중을-실제-보존-범위로-고치기" /> 의 문구 오류도 이 오해에서 나왔습니다.

## 하는 것

- [X] `deleteAudioStore` 만 남기고 저장소 구현과 가짜 구현을 지웁니다. 옛 브라우저에 남은 DB 를 지우는 동작은 유지합니다.
- [X] 제품 코드에서 쓰지 않는 `isRecordingStoppable` 을 지우고, 파일 안에서만 쓰는 상수(`GLOBAL_RECORDING_EXIT_DURATION`·`AUDIO_METER_INTERVAL_MS`·`DUAL_INPUT_GAIN`·`clientCommandSchema`·`serverEventSchema`)의 export 를 뺍니다.

## 완료 기준

- [ ] 타입 검사·관련 테스트 통과.
```

### Linear 댓글 원문

#### 댓글 f8772e31-d3f7-451d-9908-6ebc5e67c2e6

```json
{
  "id": "f8772e31-d3f7-451d-9908-6ebc5e67c2e6",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:12.802Z",
  "updatedAt": "2026-11-01T07:03:12.771Z",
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
완료. web `a92ef04a`. 디스크 저장소 구현·가짜 구현(약 250줄)과 미사용 export 삭제, 탈퇴 시 옛 IndexedDB 삭제는 유지.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1478",
  "uuid": "52974fe7-ca0c-40bb-bacd-acd2209f450d",
  "title": "쓰지 않는 녹음 디스크 저장소 코드와 export 걷기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1478/쓰지-않는-녹음-디스크-저장소-코드와-export-걷기",
  "gitBranchName": "feature/app-1478-쓰지-않는-녹음-디스크-저장소-코드와",
  "createdAt": "2026-11-01T04:46:51.107Z",
  "updatedAt": "2026-11-01T07:05:13.874Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:13.853Z",
  "startedAt": "2026-11-01T04:46:51.213Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-01T04:46:51.107Z",
      "endedAt": "2026-11-01T07:05:13.868Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:13.868Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1474",
        "title": "끊김 안내의 「녹음은 이 기기에 저장 중」을 실제 보존 범위로 고치기"
      },
      {
        "id": "APP-1479",
        "title": "녹음 흐름 web 코드의 엉킨 부분 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1478",
  "uuid": "52974fe7-ca0c-40bb-bacd-acd2209f450d",
  "title": "쓰지 않는 녹음 디스크 저장소 코드와 export 걷기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:46:51.107Z",
  "updatedAt": "2026-11-01T07:05:13.874Z",
  "url": "https://linear.app/minswon/issue/APP-1478/쓰지-않는-녹음-디스크-저장소-코드와-export-걷기"
}
```

# APP-1479 — 녹음 흐름 web 코드의 엉킨 부분 정리

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1479/녹음-흐름-web-코드의-엉킨-부분-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 시작·일시정지·재개·종료와 분석 대기 화면을 조사하는 중에, 한 일을 여러 곳에서 하거나 읽기 어렵게 엉킨 코드가 보였습니다. 쓰지 않는 코드는 <issue id="52974fe7-ca0c-40bb-bacd-acd2209f450d" label="APP-1478" href="https://linear.app/minswon/issue/APP-1478/쓰지-않는-녹음-디스크-저장소-코드와-export-걷기" /> 에서 걷었습니다.

## 하는 것

- [ ] `components/transcription`·`lib/transcription` 과 회의 종료·분석 흐름 화면에서 중복·엉킨 부분을 동작 변경 없이 정리합니다.
- [ ] 정리하기 전에 해당 동작을 잡는 테스트가 있는지 확인하고, 없으면 테스트부터 씁니다.

## 안 하는 것

* 상태 모델·서버 계약 변경
* 새 추상화 도입

## 완료 기준

- [ ] 타입 검사·lint·관련 테스트가 통과하고, 바꾼 단위마다 커밋한다.
```

### Linear 댓글 원문

#### 댓글 f109ebce-8c83-4a34-9bf2-5b88cd168871

```json
{
  "id": "f109ebce-8c83-4a34-9bf2-5b88cd168871",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:14.683Z",
  "updatedAt": "2026-11-01T07:03:14.666Z",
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
완료. web `a92ef04a`. 녹음 활성 판정 통합(isRecordingLive·ACTIVE_PHASES), 문구 상수 이동, 낡은 주석 정정, 낡은 계약 사본(asyncapi·승인 카드 예시) 갱신. 동작 변경 없음 — 기존 테스트로 전후 통과 확인. 후보로만 남김: flow-notice 4단계 표시의 done 분기, provider 의 긴 덩어리 둘.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1479",
  "uuid": "de3b2fcc-38fb-48a8-9c0c-1a6ec9da11b8",
  "title": "녹음 흐름 web 코드의 엉킨 부분 정리",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1479/녹음-흐름-web-코드의-엉킨-부분-정리",
  "gitBranchName": "feature/app-1479-녹음-흐름-web-코드의-엉킨-부분-정리",
  "createdAt": "2026-11-01T04:54:55.309Z",
  "updatedAt": "2026-11-01T07:05:15.352Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:15.320Z",
  "startedAt": "2026-11-01T04:54:55.397Z",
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
      "startedAt": "2026-11-01T04:54:55.309Z",
      "endedAt": "2026-11-01T07:05:15.342Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:15.342Z",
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
        "id": "APP-1478",
        "title": "쓰지 않는 녹음 디스크 저장소 코드와 export 걷기"
      },
      {
        "id": "APP-1480",
        "title": "녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1479",
  "uuid": "de3b2fcc-38fb-48a8-9c0c-1a6ec9da11b8",
  "title": "녹음 흐름 web 코드의 엉킨 부분 정리",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:54:55.309Z",
  "updatedAt": "2026-11-01T07:05:15.352Z",
  "url": "https://linear.app/minswon/issue/APP-1479/녹음-흐름-web-코드의-엉킨-부분-정리"
}
```

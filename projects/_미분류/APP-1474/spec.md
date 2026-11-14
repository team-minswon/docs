# APP-1474 — 끊김 안내의 「녹음은 이 기기에 저장 중」을 실제 보존 범위로 고치기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1474/끊김-안내의-녹음은-이-기기에-저장-중을-실제-보존-범위로-고치기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

연결이 끊기면 녹음 안내가 「연결이 끊겼어요 · 받아쓰기·실시간 분석 멈춤 · 녹음은 이 기기에 저장 중」이라고 말합니다. 실제로는 서버가 저장을 확인하기 전의 소리가 탭 메모리 버퍼(`realtime-session.ts`)에만 있습니다. 탭을 닫거나 새로고침하면 사라집니다. IndexedDB 저장소(`audio-store.ts`)는 녹음 경로에 연결돼 있지 않습니다.

문구가 기기에 안전하게 남는다고 읽혀, 사용자가 끊긴 동안 탭을 닫아도 된다고 판단할 수 있습니다. 마지막 발화를 잃는 경로입니다.

## 하는 것

- [ ] 문구를 「녹음은 이 탭에 모아 두는 중 · 연결될 때까지 탭을 열어 두세요」로 바꿉니다. 마무리 중 문구와 같은 표현을 씁니다.

## 안 하는 것

* IndexedDB 에 소리를 남겨 새로고침 뒤 이어 올리는 기능. 세션 재부착·순번·중복 제거 계약까지 바뀌는 별도 작업입니다.

## 완료 기준

- [ ] 관련 테스트 문구를 갱신하고 통과한다.
```

### Linear 댓글 원문

#### 댓글 8b428811-4f00-4745-bad3-2109a3fa9b08

```json
{
  "id": "8b428811-4f00-4745-bad3-2109a3fa9b08",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:11.839Z",
  "updatedAt": "2026-11-01T07:03:11.811Z",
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
완료. web `a92ef04a`. 끊김 안내와 도움말 ko·en 을 탭 보존 범위로. 디스크 보관(새로고침 뒤 이어 올리기)은 하지 않음 — 재부착·순번 계약까지 바뀌는 별도 작업.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1474",
  "uuid": "6f9c609a-5e0a-4724-b4f4-bf1940a7b90b",
  "title": "끊김 안내의 「녹음은 이 기기에 저장 중」을 실제 보존 범위로 고치기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1474/끊김-안내의-녹음은-이-기기에-저장-중을-실제-보존-범위로-고치기",
  "gitBranchName": "feature/app-1474-끊김-안내의-「녹음은-이-기기에-저장",
  "createdAt": "2026-11-01T04:43:19.145Z",
  "updatedAt": "2026-11-01T07:05:07.413Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:07.388Z",
  "startedAt": "2026-11-01T04:43:19.211Z",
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
    "Bug"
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
      "startedAt": "2026-11-01T04:43:19.145Z",
      "endedAt": "2026-11-01T07:05:07.405Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:07.405Z",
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
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1474",
  "uuid": "6f9c609a-5e0a-4724-b4f4-bf1940a7b90b",
  "title": "끊김 안내의 「녹음은 이 기기에 저장 중」을 실제 보존 범위로 고치기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:19.145Z",
  "updatedAt": "2026-11-01T07:05:07.413Z",
  "url": "https://linear.app/minswon/issue/APP-1474/끊김-안내의-녹음은-이-기기에-저장-중을-실제-보존-범위로-고치기"
}
```

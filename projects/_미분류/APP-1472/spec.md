# APP-1472 — 녹음 시작·회의 종료 요청에 응답 시한 두기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1472/녹음-시작회의-종료-요청에-응답-시한-두기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 세션 생성(`POST .../transcription-sessions`)과 회의 종료 요청에 응답 시한이 없습니다. 연결이 반쯤 끊기면 fetch 는 몇 분이 지나도 실패하지 않습니다.

* 시작: 독이 「녹음 시작 중」에 머물고 취소 수단이 없습니다. 그동안 회의 종료 버튼과 데스크톱 앱 종료도 막힙니다(`isRecordingStarting`).
* 종료: 회의 종료 창은 요청이 떠 있는 동안 닫을 수 없습니다(<issue id="7b910b90-473c-48a3-b850-f80bba543f21" label="APP-1105" href="https://linear.app/minswon/issue/APP-1105/회의-종료-확인창이-우측-상단-닫기-버튼과-배경-클릭으로-닫히지-않고-참여자-1명-안내가-사실과-어긋납니다" />). 응답이 오지 않으면 창에 갇힙니다. <issue id="25f2ad4c-337d-48c8-aeb0-9ad4c196d600" label="APP-1139" href="https://linear.app/minswon/issue/APP-1139/첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고-앱을-다시-켜야-됩니다" /> 의 만들기 창과 같은 모양입니다.

## 하는 것

- [ ] 두 요청에 <issue id="25f2ad4c-337d-48c8-aeb0-9ad4c196d600" label="APP-1139" href="https://linear.app/minswon/issue/APP-1139/첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고-앱을-다시-켜야-됩니다" /> 의 `timeoutMs`(20초)를 줍니다.
- [ ] 시한이 지나면 시작은 실패 문구로 끝나고, 종료 창은 다시 누를 수 있게 풀립니다.

## 안전성

* 시작: 서버는 같은 사용자의 READY 세션을 200 으로 돌려줍니다(멱등). 시한 뒤 다시 눌러도 세션이 둘 생기지 않습니다.
* 종료: 서버가 이미 끝냈다면 다시 누를 때 `MEETING_ALREADY_ENDED` 로 수렴합니다.

## 완료 기준

- [ ] 응답이 오지 않는 시작·종료 요청이 20초 뒤 사용자가 다시 시도할 수 있는 상태로 풀린다(단위 테스트).
```

### Linear 댓글 원문

#### 댓글 c5c88218-3d3d-41e1-9440-f69afd25bb89

```json
{
  "id": "c5c88218-3d3d-41e1-9440-f69afd25bb89",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:08.662Z",
  "updatedAt": "2026-11-01T07:03:08.621Z",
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
완료. web `a92ef04a`(main push, Vercel). 녹음 세션 생성·회의 종료에 20초 시한(`REQUEST_TIMEOUT_MS` 로 세 곳 통합), 시작 실패면 사유와 상관없이 노트 재조회. 시한 오류 뒤 종료 창이 풀리는 테스트, 재조회 테스트는 수정 전 실패 확인. 남은 한계: 시한 실패 직후 약 1분은 서버에 남은 READY 때문에 회의 종료가 막힐 수 있음(만료 뒤 APP-1476 이 닫음).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1472",
  "uuid": "97c87e6a-9c14-4e81-98c4-857f88d266c6",
  "title": "녹음 시작·회의 종료 요청에 응답 시한 두기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1472/녹음-시작회의-종료-요청에-응답-시한-두기",
  "gitBranchName": "feature/app-1472-녹음-시작회의-종료-요청에-응답-시한",
  "createdAt": "2026-11-01T04:43:07.378Z",
  "updatedAt": "2026-11-01T07:05:04.135Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:04.093Z",
  "startedAt": "2026-11-01T04:43:07.462Z",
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
      "startedAt": "2026-11-01T04:43:07.378Z",
      "endedAt": "2026-11-01T07:05:04.123Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:04.123Z",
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
        "id": "APP-1476",
        "title": "만료된 READY 녹음 세션을 감시 작업이 닫기"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1472",
  "uuid": "97c87e6a-9c14-4e81-98c4-857f88d266c6",
  "title": "녹음 시작·회의 종료 요청에 응답 시한 두기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:07.378Z",
  "updatedAt": "2026-11-01T07:05:04.135Z",
  "url": "https://linear.app/minswon/issue/APP-1472/녹음-시작회의-종료-요청에-응답-시한-두기"
}
```

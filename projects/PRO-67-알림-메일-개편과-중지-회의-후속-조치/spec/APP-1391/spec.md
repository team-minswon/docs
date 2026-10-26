# APP-1391 — 요청 DTO 리스트 필드에 건 @Valid 로 운영 로그에 HV000271 경고가 뜬다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1391](https://linear.app/minswon/issue/APP-1391/요청-dto-리스트-필드에-건-valid-로-운영-로그에-hv000271-경고가-뜬다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

운영 로그에 Hibernate Validator WARN `HV000271: Using @Valid on a container (java.util.List) is deprecated. You should apply the annotation on the type argument(s). Affected element: consents`.

## 원인

origin/dev 전수 검사 결과 리스트 자체에 `@field:Valid` 를 단 곳이 둘이다.

* `api/.../user/presentation/api/dto/RecordConsentRequest.kt` — `consents: List<ConsentItem>`
* `api/.../diarization/presentation/api/dto/AssignSpeakersRequest.kt` — `assignments: List<Item>`

## 할 일

* 두 곳을 `List<@Valid X>`(타입 인자) 꼴로 바꾼다
* 컨테이너 필드에 `@Valid` 를 거는 것을 막는 소스 검사 테스트 추가
* harness 규칙에 한 줄 추가
* 잘못된 요소가 여전히 400 인지 테스트로 확인
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1391",
  "uuid": "d44bc014-c688-4d16-a833-1c73799db3fb",
  "title": "요청 DTO 리스트 필드에 건 @Valid 로 운영 로그에 HV000271 경고가 뜬다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1391/요청-dto-리스트-필드에-건-valid-로-운영-로그에-hv000271-경고가-뜬다",
  "gitBranchName": "feature/app-1391-요청-dto-리스트-필드에-건-valid-로-운영-로그에-hv000271",
  "createdAt": "2026-10-22T12:16:15.455Z",
  "updatedAt": "2026-10-22T12:31:29.579Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T12:31:29.553Z",
  "startedAt": "2026-10-22T12:16:15.536Z",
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
      "id": "453e3fdb-ecd5-4b86-b3fc-f69db2e8d93c",
      "title": "[APP-1391] 리스트 필드 @Valid 를 타입 인자로 옮겨 HV000271 경고 제거",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/519"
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
      "startedAt": "2026-10-22T12:16:15.455Z",
      "endedAt": "2026-10-22T12:31:29.574Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T12:31:29.574Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 19b56cc2-420b-447f-b5fd-980fa7feceec


```json
{
  "id": "19b56cc2-420b-447f-b5fd-980fa7feceec",
  "attachments": [],
  "createdAt": "2026-10-22T12:31:09.431Z",
  "updatedAt": "2026-10-22T12:31:09.399Z",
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
PR https://github.com/team-minswon/heymoa-server/pull/519 — 로컬 `spotlessCheck build` 통과, CI Build and format 통과. 병합·배포는 대기.
```


#### 9875dc9c-11d4-436a-8a77-08840714984f


```json
{
  "id": "9875dc9c-11d4-436a-8a77-08840714984f",
  "attachments": [],
  "createdAt": "2026-10-22T12:17:00.944Z",
  "updatedAt": "2026-10-22T12:17:00.929Z",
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
착수 — 워크트리 `.worktrees/app-1391`(origin/dev). origin/dev 전수 검사(주석 제외, 생성자 여러 줄 포함)로 컨테이너에 건 `@Valid` 는 이슈의 두 곳뿐임을 확인. 둘을 `List<@Valid X>` 로 옮기고 소스 검사 `ContainerValidAnnotationTest`·규칙 한 줄(exception-handling.md)·동의 요소 검증 400 DocsTest 를 더한다.
```

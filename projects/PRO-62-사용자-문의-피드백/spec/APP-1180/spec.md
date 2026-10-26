# 내 문의 탭이 조회 중·실패를 빈 목록으로 그리지 않는다

- 이슈: [APP-1180](https://linear.app/minswon/issue/APP-1180)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

「내 문의」 탭은 조회가 아직 오지 않았거나 실패했을 때도 「아직 보낸 문의가 없어요」를 보였다. 옛 server 에 새 web 이 닿으면(`GET /v1/feedbacks` 404) 오류인데 빈 상태로 보인다.

## 이렇게 만들었다

조회 중에는 skeleton, 요청 오류나 200 이 아닌 응답에는 오류 문구와 다시 시도, 성공했는데 비었을 때만 빈 상태. 사이드바 숫자는 실패하면 0 이라 그대로 둔다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1180](https://linear.app/minswon/issue/APP-1180/내-문의-탭이-조회-실패나-로딩-중에도-아직-보낸-문의가-없어요로-보입니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

「내 문의」 탭은 조회가 아직 오지 않았거나 실패했을 때도 문의가 없는 것으로 그립니다. 옛 server 에 새 web 이 닿으면(`GET /v1/feedbacks` 404) 실제로는 오류인데 빈 상태로 보입니다.

## 할 일

* 로딩 중에는 skeleton, 실패하면 오류 문구와 다시 시도, 성공했는데 비었을 때만 빈 상태
* 사이드바 뱃지는 실패하면 숫자를 그리지 않습니다(지금도 0이라 그대로)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1180",
  "uuid": "f9fb614b-1ea2-48e7-abcd-601d17ba4f2d",
  "title": "「내 문의」 탭이 조회 실패나 로딩 중에도 「아직 보낸 문의가 없어요」로 보입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1180/내-문의-탭이-조회-실패나-로딩-중에도-아직-보낸-문의가-없어요로-보입니다",
  "gitBranchName": "feature/app-1180-「내-문의」-탭이-조회-실패나-로딩-중에도-「아직-보낸",
  "createdAt": "2026-10-18T06:10:51.897Z",
  "updatedAt": "2026-10-18T07:42:35.063Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T07:01:56.119Z",
  "startedAt": "2026-10-18T06:10:51.962Z",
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
      "startedAt": "2026-10-18T06:10:51.897Z",
      "endedAt": "2026-10-18T07:01:56.138Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T07:01:56.138Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글



#### f2475246-d0b7-48e5-bb6d-64c5fcb7b1aa


```json
{
  "id": "f2475246-d0b7-48e5-bb6d-64c5fcb7b1aa",
  "attachments": [],
  "createdAt": "2026-10-18T07:01:54.610Z",
  "updatedAt": "2026-10-18T07:01:54.574Z",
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
머지: dev 에 반영, main ff 로 배포(3cc11ec7).

**된 것**
- 「내 문의」 탭이 조회 중에는 skeleton, 실패(요청 오류 또는 200 이 아닌 응답)에는 오류 문구와 다시 시도, 성공했는데 비었을 때만 빈 상태를 보입니다. 시험 3개 추가, vitest·lint·typecheck 통과

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

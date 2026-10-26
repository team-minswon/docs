# 요약 탭 안내 카드의 아이콘을 평범한 선 아이콘으로 바꾼다

- 이슈: [APP-1178](https://linear.app/minswon/issue/APP-1178)
- 프로젝트: [PRO-64 회의 종료 유도](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

카드 셋의 아이콘이 그라데이션 원 안에 있어 색이 어색하다는 피드백이 있었다.

## 이렇게 만들었다

원을 없애고 본문 톤(muted)의 선 아이콘만 둔다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1178](https://linear.app/minswon/issue/APP-1178/요약-탭-안내-카드의-그라데이션-아이콘이-어색합니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

회의 종료 전 요약 탭 안내 카드 셋의 아이콘이 그라데이션 원 안에 들어 있어 색이 어색하다는 피드백이 있었습니다.

## 할 일

원을 없애고 평범한 선 아이콘만 둡니다. 색은 본문 톤(muted)으로 맞춥니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1178",
  "uuid": "f7a5de99-878c-482e-b091-af01ef15fbb3",
  "title": "요약 탭 안내 카드의 그라데이션 아이콘이 어색합니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1178/요약-탭-안내-카드의-그라데이션-아이콘이-어색합니다",
  "gitBranchName": "feature/app-1178-요약-탭-안내-카드의-그라데이션-아이콘이-어색합니다",
  "createdAt": "2026-10-18T04:37:45.362Z",
  "updatedAt": "2026-10-18T07:42:41.565Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T04:39:11.374Z",
  "startedAt": "2026-10-18T04:37:45.411Z",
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
      "startedAt": "2026-10-18T04:37:45.362Z",
      "endedAt": "2026-10-18T04:39:11.393Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T04:39:11.393Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-64] 회의 종료 유도",
  "projectId": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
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
    "id": "P-APP-72",
    "uuid": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
    "name": "[PRO-64] 회의 종료 유도",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:16.117Z",
    "url": "https://linear.app/minswon/project/pro-64-회의-종료-유도-1dd7cbd7a421"
  }
}
```


### 댓글



#### b78a9245-1141-4af5-91f2-1f2a0a1f910c


```json
{
  "id": "b78a9245-1141-4af5-91f2-1f2a0a1f910c",
  "attachments": [],
  "createdAt": "2026-10-18T04:39:10.074Z",
  "updatedAt": "2026-10-18T04:39:10.054Z",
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
머지: dev 에 squash 했습니다.

**된 것**
- 안내 카드 아이콘의 그라데이션 원을 없애고 muted 색 선 아이콘만 둡니다 (관련 테스트·typecheck·build 통과)

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

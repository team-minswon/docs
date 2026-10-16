# APP-1056 — dev 영속 통합 시험 3건이 시각 정밀도 차이로 실패합니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1056/dev-영속-통합-시험-3건이-시각-정밀도-차이로-실패합니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

dev(e3029f2a·fc56c316·fd2158d2)에서 `./gradlew :test`를 돌리면 아래 3건이 실패합니다. <issue id="00f17f8e-db24-4975-93b8-1d7fa19e367a" href="https://linear.app/minswon/issue/APP-1049/인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev-병합">APP-1049</issue> 게이트에서 발견했고, 그 변경 없이 dev만 돌려도 같은 3건이 실패합니다.

* `AgentDelegationRepositoryIT`
  * `사용 기록은 만료를 뒤로 밀고 저장해야 반영된다`
  * `회수는 저장해야 반영되고 이미 회수된 위임의 처음 사유는 그대로다` (`:66`)
* `NotificationRepositoryImplIT`
  * `읽음 처리한 모델은 저장해야 반영된다` (`:45`)

## 추정 원인

* `Instant`는 나노초까지 들고 있는데 Postgres `timestamptz`는 마이크로초까지만 저장합니다.
* 그래서 저장하기 전 모델의 시각과 다시 읽은 시각이 달라져서 `isEqualTo` 단언이 깨지는 것으로 보입니다.
* 실행 환경의 시계 해상도에 따라 통과하기도 해서 CI(`CI_TESTS=false`)에서는 드러나지 않았습니다.

## 할 일

* 시험이 쓰는 시각을 마이크로초로 잘라서 넣거나, 단언을 DB 정밀도에 맞춥니다. 운영 코드가 정밀도를 맞춰야 하는지는 원인을 확인하고 정합니다.
* 고친 뒤 루트 `:test`가 dev에서 초록인지 확인합니다.

## 관련

* <issue id="00f17f8e-db24-4975-93b8-1d7fa19e367a" href="https://linear.app/minswon/issue/APP-1049/인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev-병합">APP-1049</issue> ④ 댓글
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1056",
  "uuid": "2f9a589a-3de3-483a-98b0-f894b996b7c1",
  "title": "dev 영속 통합 시험 3건이 시각 정밀도 차이로 실패합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1056/dev-영속-통합-시험-3건이-시각-정밀도-차이로-실패합니다",
  "gitBranchName": "feature/app-1056-dev-영속-통합-시험-3건이-시각-정밀도-차이로",
  "createdAt": "2026-10-12T00:06:59.770Z",
  "updatedAt": "2026-10-12T07:53:08.642Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server",
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-12T00:06:59.770Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      },
      {
        "id": "APP-1074",
        "title": "회의 뒤 요약에 주제 한 줄 요약 칸이 없고, 옛 요약 칸·개념 요약·의미 없어진 플래그가 남아 있습니다 (server)"
      },
      {
        "id": "APP-1063",
        "title": "워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다"
      },
      {
        "id": "APP-1062",
        "title": "에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다"
      }
    ],
    "duplicateOf": null
  }
}
```

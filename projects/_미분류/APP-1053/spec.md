# APP-1053 — 모듈 분리 뒤 CI 빌드 잡의 Check formatting 이 33초에서 64초로 늘었다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1053/모듈-분리-뒤-ci-빌드-잡의-check-formatting-이-33초에서-64초로-늘었다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

dev push 의 `Build and format` 잡이 10-01\~07 평균 약 153초에서 10-08\~10 약 198초로 늘었다. 스텝별로 보면 `Build`(bootJar)는 85\~96초로 그대로이고 `Check formatting`(`./gradlew spotlessCheck`)만 약 33초에서 약 64초로 두 배가 됐다(10-08 모듈 분리 PR 연속 병합 시점).

## 추정 원인

`heymoa.kotlin-conventions` 가 모든 모듈(core·persistence·infra·api·realtime·루트)에 spotless 를 걸어 `spotlessKotlin`·`spotlessKotlinGradle` 이 모듈마다 돈다(약 12개 태스크). 직렬이라 ktlint 준비 비용이 모듈 수만큼 든다.

## 방향

CI 에서 Gradle 을 `--parallel` 로 돌려 모듈 태스크를 병렬로 하고, PR 빌드 시간으로 효과를 잰다. 효과가 없으면 되돌린다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1053",
  "uuid": "8bcca826-229a-4dc2-aff0-33fc6085a7ba",
  "title": "모듈 분리 뒤 CI 빌드 잡의 Check formatting 이 33초에서 64초로 늘었다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1053/모듈-분리-뒤-ci-빌드-잡의-check-formatting-이-33초에서-64초로-늘었다",
  "gitBranchName": "feature/app-1053-모듈-분리-뒤-ci-빌드-잡의-check-formatting-이-33초에서",
  "createdAt": "2026-10-10T06:33:11.515Z",
  "updatedAt": "2026-10-10T06:40:32.507Z",
  "archivedAt": null,
  "completedAt": "2026-10-10T06:40:32.476Z",
  "startedAt": "2026-10-10T06:33:11.563Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "9c242ceb-a43b-41b6-9ec9-f70862cc74f0",
      "title": "[APP-1053] 빌드 잡의 Gradle 을 병렬로 돌립니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/447"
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
      "startedAt": "2026-10-10T06:33:11.515Z",
      "endedAt": "2026-10-10T06:40:32.498Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-10T06:40:32.498Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

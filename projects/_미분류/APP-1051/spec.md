# APP-1051 — CI 이미지 잡이 도커 빌드 기록 아티팩트를 쌓아 Actions 저장공간 한도에 닿는다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1051/ci-이미지-잡이-도커-빌드-기록-아티팩트를-쌓아-actions-저장공간-한도에-닿는다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

`image` 잡의 `docker/build-push-action@v6` 가 판마다 `*.dockerbuild` 빌드 기록 아티팩트를 올린다(약 0.1MB, 보관 90일). 2026-10-10 기준 159개·11MB 가 쌓였다. 같은 날 `boot-jar`(110MB, 보관 1일) 5개와 합쳐 558MB 가 되어 GitHub Actions 기본 저장공간 0.5GB 를 100% 채웠다는 알림이 왔다.

## 방향

`image` 잡 Build and push 스텝에 `DOCKER_BUILD_RECORD_UPLOAD: false` 를 넣어 빌드 기록 아티팩트를 아예 안 만든다. `boot-jar` 는 보관 1일이 이미 최소라 그대로 둔다.

## 이미 한 것

10-10 에 오래된 `boot-jar` 4개와 `*.dockerbuild` 159개를 삭제해 109MB 로 줄였다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1051",
  "uuid": "78b28d42-1fc0-4f1d-b987-15e4f624f074",
  "title": "CI 이미지 잡이 도커 빌드 기록 아티팩트를 쌓아 Actions 저장공간 한도에 닿는다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1051/ci-이미지-잡이-도커-빌드-기록-아티팩트를-쌓아-actions-저장공간-한도에-닿는다",
  "gitBranchName": "feature/app-1051-ci-이미지-잡이-도커-빌드-기록-아티팩트를-쌓아-actions",
  "createdAt": "2026-10-10T05:34:07.108Z",
  "updatedAt": "2026-10-10T05:44:20.456Z",
  "archivedAt": null,
  "completedAt": "2026-10-10T05:44:20.404Z",
  "startedAt": "2026-10-10T05:34:07.516Z",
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
      "id": "06a2e3e6-86ee-40cc-b991-8d45e6693cb0",
      "title": "[APP-1051] 도커 빌드 기록 아티팩트 업로드를 끕니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/445"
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
      "startedAt": "2026-10-10T05:34:07.108Z",
      "endedAt": "2026-10-10T05:34:33.351Z"
    },
    {
      "state": {
        "id": "4dc4e15f-2adc-49a2-afb2-d92a379515bb",
        "name": "In Review",
        "type": "started"
      },
      "startedAt": "2026-10-10T05:34:33.351Z",
      "endedAt": "2026-10-10T05:44:20.425Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-10T05:44:20.425Z",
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

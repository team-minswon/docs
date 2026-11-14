# APP-1439 — 화자 도크 ◀ ▶가 짧은 발화를 건너뛰고 큰 덩어리로만 이동

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1439/화자-도크-가-짧은-발화를-건너뛰고-큰-덩어리로만-이동)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 증상

노트 스크립트 탭 아래 화자 도크의 띠에는 짧은 발화(<issue id="56695747-55a4-48fd-897b-fb72e3f4b1a2" label="APP-1437" href="https://linear.app/minswon/issue/APP-1437/화자-띠에서-짧은-발화맞장구가-사라지고-눌러도-그-발화로-가지-않음" />)도 보이는데, 줄 오른쪽 `<` `>`는 1.5초 이상 발화(`stepTargets`)만 밟아 바로 앞뒤 발화가 아니라 큰 덩어리로 건너뛴다.

## 원인

`DockRow`가 이동 대상으로 `stat.stepTargets`(<issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" label="APP-1163" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다" /> 맞장구 건너뛰기)를 썼고, 세로선 기준에 ±500ms 여유를 두어 0.5초 안에 이어진 짧은 발화도 건너뛸 수 있었다.

## 수정

* 도크 ◀ ▶는 그 화자의 모든 발화(`utterances`)를 세로선(`currentMs`, 이동 시 그 발화의 시작 시각) 기준으로 엄격히 바로 앞·뒤로 이동. 경계에서는 버튼 비활성.
* 맞장구 건너뛰기는 화자 패널의 지정 흐름(「지정하러 가기 / 다음 발화로」)에만 남김. 도크와는 별개 버튼.

## 완료 기준

* 짧은 발화 사이를 차례로 이동, 경계 비활성, 세로선 기준 테스트
* lint·typecheck·test:run·build 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1439",
  "uuid": "e4c81149-2a1f-41d4-9def-d7cd2c94313a",
  "title": "화자 도크 ◀ ▶가 짧은 발화를 건너뛰고 큰 덩어리로만 이동",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1439/화자-도크-가-짧은-발화를-건너뛰고-큰-덩어리로만-이동",
  "gitBranchName": "feature/app-1439-화자-도크-가-짧은-발화를-건너뛰고-큰",
  "createdAt": "2026-10-24T16:34:42.657Z",
  "updatedAt": "2026-10-24T17:32:16.776Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:16.755Z",
  "startedAt": null,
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-24T16:34:42.657Z",
      "endedAt": "2026-10-24T17:32:16.768Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:16.768Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1437",
        "title": "화자 띠에서 짧은 발화(맞장구)가 사라지고 눌러도 그 발화로 가지 않음"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1439",
  "uuid": "e4c81149-2a1f-41d4-9def-d7cd2c94313a",
  "title": "화자 도크 ◀ ▶가 짧은 발화를 건너뛰고 큰 덩어리로만 이동",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T16:34:42.657Z",
  "updatedAt": "2026-10-24T17:32:16.776Z",
  "url": "https://linear.app/minswon/issue/APP-1439/화자-도크-가-짧은-발화를-건너뛰고-큰-덩어리로만-이동"
}
```

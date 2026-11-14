# APP-1448 — 노트 정보 탭의 타이포 위계를 세우고 기록 시간 문구를 회의 축 길이에 맞춘다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1448/노트-정보-탭의-타이포-위계를-세우고-기록-시간-문구를-회의-축-길이에-맞춘다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

노트 「정보」 탭에서 섹션 제목(회의 맥락·회의 정보), 소제목(주제·배경), 본문, 표 라벨(진행자 등)과 값의 글자 크기가 12\~14px 사이로 거의 같아 위계가 보이지 않는다.

「누적 기록 시간 · 종료된 구간만 합산」 설명도 틀렸다. <issue id="c5a1ab4b-141b-4207-baa0-525fcfe1fa8c" label="APP-1432" href="https://linear.app/minswon/issue/APP-1432/노트-회의-길이가-미시작-세션진행-중-세션에서-0이-되고-전사-durationms와-노트-recordeddurationms가" /> 이후 `recordedDurationMs`는 종료 세션 길이의 합이 아니라 회의 축의 끝이고, 진행 중이면 원점부터 지금까지 자란다.

## 할 일

* 두 섹션이 같은 머리글(16 semibold)을 쓰고 얇은 선으로 구분된다
* 라벨은 13 medium · muted · 약간의 자간, 값과 본문은 14\~15 · ink, 배경 글은 줄간격 1.7에 빈 줄을 문단으로 나눈다. 주제 값은 medium
* 라벨은 「기록 길이」로 바꾸고 설명을 지운다(랜딩 복제본도 같게)

## 완료 기준

* lint·typecheck·test:run·build 통과
* 1440 전후 스크린샷으로 위계 확인
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1448",
  "uuid": "f5e8bad5-5f30-4049-9151-65ee3c90d426",
  "title": "노트 정보 탭의 타이포 위계를 세우고 기록 시간 문구를 회의 축 길이에 맞춘다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1448/노트-정보-탭의-타이포-위계를-세우고-기록-시간-문구를-회의-축-길이에-맞춘다",
  "gitBranchName": "feature/app-1448-노트-정보-탭의-타이포-위계를-세우고",
  "createdAt": "2026-10-24T17:35:59.545Z",
  "updatedAt": "2026-10-29T04:49:46.732Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T04:49:46.707Z",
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
    "Improvement"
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
      "startedAt": "2026-10-24T17:35:59.545Z",
      "endedAt": "2026-10-29T04:49:46.723Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T04:49:46.723Z",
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
        "id": "APP-1432",
        "title": "노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1448",
  "uuid": "f5e8bad5-5f30-4049-9151-65ee3c90d426",
  "title": "노트 정보 탭의 타이포 위계를 세우고 기록 시간 문구를 회의 축 길이에 맞춘다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:35:59.545Z",
  "updatedAt": "2026-10-29T04:49:46.732Z",
  "url": "https://linear.app/minswon/issue/APP-1448/노트-정보-탭의-타이포-위계를-세우고-기록-시간-문구를-회의-축-길이에-맞춘다"
}
```

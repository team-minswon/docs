# APP-1444 — 화자 도크에서 끝 근처 발화로 이동하면 세로선이 다른 화자 줄로 튀는 문제

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1444/화자-도크에서-끝-근처-발화로-이동하면-세로선이-다른-화자-줄로-튀는-문제)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 증상

김민수 줄의 `>`로 회의 끝 근처 발화로 이동하면, 세로선과 활성 줄이 강상진 쪽으로 가고 김민수 줄 화살표가 엉뚱하게 비활성/다른 위치를 가리킨다.

## 원인

도크의 지금 위치(`currentMs`)는 스크롤 뒤 **화면 가운데 줄**의 시각으로 잰다(`note-archive.tsx` measure). 끝 근처 발화는 가운데로 올 수 없어, 가운데에 걸린 다른 화자의 줄 시각이 지금 위치가 된다.

## 수정

이동하면 `currentMsStore.pin(이동한 발화 시각)`으로 고정하고, 사용자가 직접 스크롤(wheel·touch·pointer·key)하기 전까지 스크롤 측정이 덮지 않게 한다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1444",
  "uuid": "16fa26a8-fee4-4abf-b369-98a9236fce07",
  "title": "화자 도크에서 끝 근처 발화로 이동하면 세로선이 다른 화자 줄로 튀는 문제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1444/화자-도크에서-끝-근처-발화로-이동하면-세로선이-다른-화자-줄로-튀는-문제",
  "gitBranchName": "feature/app-1444-화자-도크에서-끝-근처-발화로-이동하면",
  "createdAt": "2026-10-24T17:04:12.682Z",
  "updatedAt": "2026-10-24T17:32:09.369Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:09.338Z",
  "startedAt": "2026-10-24T17:04:12.747Z",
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
      "startedAt": "2026-10-24T17:04:12.682Z",
      "endedAt": "2026-10-24T17:32:09.360Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:09.360Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1444",
  "uuid": "16fa26a8-fee4-4abf-b369-98a9236fce07",
  "title": "화자 도크에서 끝 근처 발화로 이동하면 세로선이 다른 화자 줄로 튀는 문제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:04:12.682Z",
  "updatedAt": "2026-10-24T17:32:09.369Z",
  "url": "https://linear.app/minswon/issue/APP-1444/화자-도크에서-끝-근처-발화로-이동하면-세로선이-다른-화자-줄로-튀는-문제"
}
```

# APP-1029 — Google Drive 문서를 프로젝트 지식으로 읽거나 결과를 저장할 수 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1029/google-drive-문서를-프로젝트-지식으로-읽거나-결과를-저장할-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

프로젝트와 관련된 문서(기획서·회의록 초안)가 Drive 에 있어도 에이전트와 분석이 읽지 못하고, 회의 요약을 Drive 에 남길 방법도 없습니다.

## 생각해 둘 것 (착수 전 설계)

* 읽기(선택한 폴더·문서를 프로젝트 컨텍스트로) vs 쓰기(요약 내보내기). 권한 범위 최소화.
* 문서 내용이 분석 입력이 되면 출처·신뢰 등급 모델(프로젝트 지식)과 어떻게 만나는지.
* 개인정보·권한 변경 시 반영.

나중에 떠올리려고 올린 후보입니다. 범위는 착수 때 정합니다.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1029",
  "uuid": "c7884b65-7e42-443c-80f5-20028f743ce4",
  "title": "Google Drive 문서를 프로젝트 지식으로 읽거나 결과를 저장할 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1029/google-drive-문서를-프로젝트-지식으로-읽거나-결과를-저장할-수-없다",
  "gitBranchName": "feature/app-1029-google-drive-문서를-프로젝트-지식으로-읽거나-결과를",
  "createdAt": "2026-10-09T02:58:50.762Z",
  "updatedAt": "2026-10-09T08:11:51.170Z",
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
    "heymoa-ai",
    "heymoa-server",
    "heymoa-web"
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
      "startedAt": "2026-10-09T02:58:50.762Z",
      "endedAt": "2026-10-09T08:10:51.726Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-10-09T08:10:51.726Z",
      "endedAt": "2026-10-09T08:11:51.164Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T08:11:51.164Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-60] 외부 도구 연동 확장",
  "projectId": "b4df4448-2b00-48e9-b026-53baa2298e5b",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

# APP-1145 — 음성 파일 보관·파기 정책을 확정하고 개인정보 처리방침의 「확인 중」 문구를 사실로 바꾼다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1145/음성-파일-보관파기-정책을-확정하고-개인정보-처리방침의-확인-중-문구를-사실로-바꾼다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

개인정보 처리방침 6항은 「노트를 삭제하면 노트·스크립트·요약이 삭제된다. 저장된 음성 파일의 파기는 별도 절차로 이루어지며 그 주기는 현재 확인 중」이라고 적습니다. 그런데 **운영 로그를 보면 노트를 삭제할 때 서버가 오디오를 바로 정리합니다**(2026-10-16 삭제 사례: `노트 오디오 정리 완료: objectCount=38`, ai 쪽 `삭제된 노트 정리 완료 rows=116`). 즉 방침이 실제보다 불확실하게 적혀 있습니다. 반대로 **계정 삭제, 워크스페이스 삭제, 회의를 삭제하지 않고 방치한 경우의 보관 기간**은 정해진 것이 없습니다.

## 하는 일 (초안)

* 실제 동작을 코드에서 확인해 표로 정리합니다: 노트 삭제, 계정 삭제, 워크스페이스 삭제, 프로젝트 삭제, 화자 분리용 임시 링크 만료, 백업·로그 보관
* 보관 기간 정책(예: 회의 후 N일, 사용자 삭제 즉시)을 정하고 필요한 파기 작업(스케줄러)을 둡니다
* 확정한 내용으로 처방 문구를 고칩니다(「확인 중」 삭제)

## 먼저 정할 것

* 사용자가 삭제하지 않은 음성의 기본 보관 기간(법무·비용)

## 하지 않는 것

법령상 보관 기간 해석(법무 검토 대상)
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1145",
  "uuid": "d93b9baa-05dc-44b8-a515-dd7210a3440e",
  "title": "음성 파일 보관·파기 정책을 확정하고 개인정보 처리방침의 「확인 중」 문구를 사실로 바꾼다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1145/음성-파일-보관파기-정책을-확정하고-개인정보-처리방침의-확인-중-문구를-사실로-바꾼다",
  "gitBranchName": "feature/app-1145-음성-파일-보관파기-정책을-확정하고-개인정보",
  "createdAt": "2026-10-16T14:15:59.570Z",
  "updatedAt": "2026-10-16T14:15:59.570Z",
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
      "startedAt": "2026-10-16T14:15:59.570Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "parentId": "APP-1140",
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

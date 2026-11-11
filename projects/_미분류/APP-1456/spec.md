# APP-1456 — 사용 가이드의 한도와 규칙 페이지 및 참조 링크 제거

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1456/사용-가이드의-한도와-규칙-페이지-및-참조-링크-제거)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

사용자 요청으로 `/help/fix/limits` 페이지를 제거합니다. 한국어와 영어 가이드에 같은 페이지와 연결 링크가 남아 있습니다.

## 하는 것

* 한국어·영어 한도 페이지와 등록 ID를 제거합니다.
* 관련 가이드 링크와 그룹 소개를 정리하고 검색·사이트맵에서 빠짐을 확인합니다.
* 로컬 squash merge 후 dev와 main에 push합니다.

## 안 하는 것

* 서비스의 실제 사용 한도는 바꾸지 않습니다.

## 완료 기준

* 두 언어 주소가 404이고 가이드 참조 링크가 남지 않습니다.
* 저장소 필수 검증을 통과하고 dev·main 원격이 머지 커밋을 가리킵니다.

우선순위는 별도 긴급도 지정이 없어 Medium으로 둡니다.

## 구현과 검증

한국어·영어 본문, 등록 ID, 참조 링크 14곳과 그룹 소개를 정리했습니다. 두 언어 주소의 404와 검색 색인·사이트맵 제외를 E2E로 확인했습니다.

전체 단위 테스트 3,303개, lint(기존 경고 2개), typecheck, 프로덕션 빌드를 통과했습니다. 전체 E2E는 287개 통과·1개 제외였고 병렬 실행에서 실패한 meeting-review.spec.ts:147 및 skeleton-geometry.spec.ts:159 파일은 단일 worker 재실행에서 33개 모두 통과했습니다. 검증 중 발견한 오래된 채팅 예시·승인 대기 제목 조건과 타임라인 버튼 선택자도 제품 코드 변경 없이 바로잡았습니다.

로컬 dev squash merge: [https://github.com/team-minswon/heymoa-web/commit/23b5412](<https://github.com/team-minswon/heymoa-web/commit/23b5412>)

운영 배포 dpl_2TZurhxigc9ijuiZ5zBoEAepVzvu가 READY이며 main 커밋 23b5412b와 일치합니다. heymoa.app의 한국어·영어 삭제 주소는 모두 404이고, 운영 sitemap과 두 언어 검색 색인에서도 limits 경로가 빠짐을 확인했습니다. 원격 dev·main 모두 23b5412b입니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1456",
  "uuid": "57a9d165-ee13-4f18-8ddc-295b682c3ff2",
  "title": "사용 가이드의 한도와 규칙 페이지 및 참조 링크 제거",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1456/사용-가이드의-한도와-규칙-페이지-및-참조-링크-제거",
  "gitBranchName": "feature/app-1456-사용-가이드의-한도와-규칙-페이지-및",
  "createdAt": "2026-10-26T11:37:42.121Z",
  "updatedAt": "2026-10-26T12:01:51.622Z",
  "archivedAt": null,
  "completedAt": "2026-10-26T11:59:07.381Z",
  "startedAt": "2026-10-26T11:37:42.184Z",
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
      "startedAt": "2026-10-26T11:37:42.121Z",
      "endedAt": "2026-10-26T11:59:07.405Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-26T11:59:07.405Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

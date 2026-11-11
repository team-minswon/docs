# APP-1535 — 메일 템플릿과 api 대상 단위 테스트의 api 모듈 이동 · 규칙 문서의 이력 문단 축소

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1535/메일-템플릿과-api-대상-단위-테스트의-api-모듈-이동-규칙-문서의-이력-문단-축소)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

메일 본문을 그리는 코드는 `api` 모듈인데 템플릿은 조립 모듈 리소스에 있어, api 테스트가 템플릿을 못 읽고 그 단위 테스트들이 루트에 남아 있었습니다. 같은 이름의 테스트 클래스가 두 모듈에 갈려 있기도 했습니다. 매 세션 로드되는 규칙 문서에는 이슈별 이동 이력이 한 문단으로 이어 붙어 있었습니다.

## 하는 것

- [X] `templates/email` 을 `api/src/main/resources` 로 옮긴다(클래스패스 경로는 그대로)
- [X] 대상이 api 에 있고 Spring 전체 컨텍스트를 안 쓰는 단위 테스트 37개를 `api/src/test` 로 옮긴다
- [X] 두 모듈에 갈린 `MeetingAnalysisLifecycleLogTest` 를 하나로 합친다
- [X] rule `architecture` 「모듈 의존 방향」의 이력을 걷고 규칙만 남긴다. 지워진 `compose.yml` 을 가리키던 서술 정정

## 안 하는 것

* 루트에 남은 core·infra·realtime 대상 단위 테스트 이동
* `architecture` 의 애그리거트별 규약을 영속 파일 KDoc 으로 옮기는 일

## 완료 기준

- [X] `./gradlew :api:build` 가 옮긴 테스트를 포함해 통과
- [X] `./gradlew spotlessCheck build` 통과

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 5-1 · 6-1
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1535",
  "uuid": "009572b7-74b1-4058-9a37-837c961064bd",
  "title": "메일 템플릿과 api 대상 단위 테스트의 api 모듈 이동 · 규칙 문서의 이력 문단 축소",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1535/메일-템플릿과-api-대상-단위-테스트의-api-모듈-이동-규칙-문서의-이력-문단-축소",
  "gitBranchName": "feature/app-1535-메일-템플릿과-api-대상-단위-테스트의",
  "createdAt": "2026-11-10T02:10:13.932Z",
  "updatedAt": "2026-11-10T03:13:32.286Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:32.262Z",
  "startedAt": "2026-11-10T02:10:14.001Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-10T02:10:13.932Z",
      "endedAt": "2026-11-10T03:13:32.278Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:32.278Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-74] heymoa-server 안정화와 구조 정리",
  "projectId": "63dda584-7312-4924-8fb1-2b6b856ca125",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

# APP-1007 — REST·WebSocket 계약 정리가 밀려 있다 (경로 재배치, 페이지네이션 통일, 미사용 엔드포인트)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1007/restwebsocket-계약-정리가-밀려-있다-경로-재배치-페이지네이션-통일-미사용-엔드포인트)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
PRO-57 PRD가 「안 하는 것」으로 못 박은 후속입니다. 계약을 바꾸므로 heymoa-web·heymoa-ai·docs 미러가 같이 움직입니다. 시기는 미정입니다.

## 현상

* 경로 구조가 일관되지 않습니다(재배치 대상).
* 목록 API의 페이지네이션 방식이 통일되어 있지 않습니다.
* web이 쓰지 않는 엔드포인트가 남아 있습니다. 템플릿 리터럴 URL을 정규식 자리표시자로 보정해 조사했을 때 후보가 7개 나왔습니다. 목록은 이슈를 시작할 때 다시 뽑아 확인합니다(낡을 수 있습니다).

## 할 일

* 세 가지를 한 번에 할지 나눌지 정하고, web·ai 영향과 docs 계약 미러 순서를 정합니다.
* `./gradlew clean openapi3`로 계약을 다시 생성하고 AsyncAPI도 검증합니다.
```

## 댓글 원문

### 댓글 85145cc2-83df-40ac-8823-88ab9340b762

```json
{
  "id": "85145cc2-83df-40ac-8823-88ab9340b762",
  "attachments": [],
  "createdAt": "2026-10-08T09:01:41.226Z",
  "updatedAt": "2026-10-08T09:01:41.175Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/430 (병합·운영 배포 td 87)

**된 것**
- `GET /v1/notes/{noteId}/transcription-sessions/current`를 server에서 제거해 배포했습니다(경로 89→88, 연산 108→107). 전체 테스트 4,729건 실패 0.
- 계약 미러 순서대로 맞췄습니다: docs 미러 team-minswon/docs#194 병합 → server 병합 → 배포. web 사본·생성 클라이언트·목은 web 로컬 dev에 `0a7f8a7`로 squash했고 push는 아직 하지 않았습니다(다음 web push 때 함께 나갑니다).
- codex(gpt-6.1-sol) 적대적 리뷰: server는 지적 1건(계약 미러 → 위 순서로 처리), web 미러는 지적 없음.
- 배포 후 확인(읽기 전용): ECS 롤아웃 COMPLETED 2/2, ERROR 로그 0건, WARN은 Flyway outOfOrder 안내 2건.

**안 된 것**
- 경로 재배치, 목록 페이지네이션 통일, 안건(agenda) CRUD 처리는 이번에 하지 않았습니다. 이유: 클라이언트가 깨지는 변경이라 web·ai와 함께 설계가 필요하고, 안건은 제품 결정이 필요합니다. 후속 이슈로 분리했습니다.

**설계와 달라진 것**
- 이슈 본문의 「후보 7개」 중 실제 미사용은 이 1개(+ 안건 4개)였고, `auth/session`·연동 authorize/callback은 오탐이라 남겼습니다.
```

### 댓글 2a4d556e-012a-49ca-b684-800893246090

```json
{
  "id": "2a4d556e-012a-49ca-b684-800893246090",
  "attachments": [],
  "createdAt": "2026-10-08T08:11:40.773Z",
  "updatedAt": "2026-10-08T08:11:40.720Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다(①). plan 문서 없이 갑니다. 파일 하나 안에서 끝나는 제거라서입니다.

**범위 판단** (web·ai·desktop 코드를 조사한 결과)
- **지금 합니다:** `GET /v1/notes/{noteId}/transcription-sessions/current` 제거. web(app·components·hooks·lib·desktop·e2e)과 ai 어디에도 호출이 없고 web 목(lib/mocks)에만 있습니다. server → docs 계약 미러 → web 미러(로컬 커밋) 순서로 갑니다.
- **하지 않습니다:** 노트 안건(agenda) CRUD 4개. UI는 없지만 분석 입력(`MeetingAnalysisSource.agendas`)이 안건을 읽는 살아 있는 제품 개념이라 삭제는 제품 결정이 필요합니다.
- **오탐으로 확인돼 남깁니다:** `GET /v1/auth/session`(lib/auth/api.ts가 직접 fetch), 연동 `authorize`·`callback`(브라우저 리다이렉트).
- **이번에 하지 않습니다:** 경로 재배치와 페이지네이션 통일은 클라이언트가 깨지는 변경이라 web·ai와 함께 설계해야 합니다. 현황은 키셋 방식 둘(afterX+hasMore, cursor)이 공존하고, 목록 16개가 무제한입니다.

**배포 순서:** 다른 세션이 server td 86(APP-1012)을 배포 중이라 그것이 끝난 뒤에 배포합니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1007",
  "uuid": "51b22362-e043-449e-9e6d-ae40bf60fddc",
  "title": "REST·WebSocket 계약 정리가 밀려 있다 (경로 재배치, 페이지네이션 통일, 미사용 엔드포인트)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1007/restwebsocket-계약-정리가-밀려-있다-경로-재배치-페이지네이션-통일-미사용-엔드포인트",
  "gitBranchName": "feature/app-1007-restwebsocket-계약-정리가-밀려-있다-경로-재배치",
  "createdAt": "2026-10-08T05:20:47.577Z",
  "updatedAt": "2026-10-08T09:28:44.946Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T08:47:42.096Z",
  "startedAt": "2026-10-08T08:10:54.062Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "heymoa-server",
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "497e5220-538c-4d0d-a484-208513c38383",
      "title": "[APP-1007] 계약에서 쓰지 않는 현재 전사 세션 조회 경로를 제거한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/194"
    },
    {
      "id": "ed4702a0-4819-40e2-bbb3-93d7e3db1976",
      "title": "[APP-1007] 쓰지 않는 현재 전사 세션 조회 엔드포인트를 제거합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/430"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-08T05:20:47.577Z",
      "endedAt": "2026-10-08T08:10:54.076Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T08:10:54.076Z",
      "endedAt": "2026-10-08T08:47:42.111Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T08:47:42.111Z",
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
    "relatedTo": [
      {
        "id": "APP-1012",
        "title": "Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기"
      },
      {
        "id": "APP-962",
        "title": "배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림"
      },
      {
        "id": "APP-1015",
        "title": "목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다"
      }
    ],
    "duplicateOf": null
  }
}
```

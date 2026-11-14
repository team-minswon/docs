# APP-1326 — 자동 종료 안내 메일 본문에 템플릿 원문이 그대로 찍힌다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1326/자동-종료-안내-메일-본문에-템플릿-원문이-그대로-찍힌다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

자동 종료 안내 메일(<issue id="67517477-1a00-45fb-81f8-55a43abe7a7b" label="APP-1318" href="https://linear.app/minswon/issue/APP-1318/자동-종료-안내-메일" />) 카드 본문 자리에 `<div th:fragment="mailBody">…` 템플릿 원문이 이스케이프된 글자로 찍힌다.

## 원인

공통 틀 `layout.html` 의 본문 자리(프래그먼트 파라미터) 이름이 `body` 인데, `MeetingAutoEndNoticeEmailContent` 가 같은 이름 `body` 로 문장 변수를 넣어 틀이 본문 조각 대신 그 값을 다루게 됐다. 기존 시험은 "문장 포함"만 확인해 원문 속 같은 문장에 속았다.

## 할 일

* 문장 변수 이름을 `summary` 로 바꾼다
* 모든 메일 종류 렌더 HTML 에 `th:` 속성·`&lt;div` 가 없음을 확인하는 시험을 둔다(같은 이름 충돌 재발 방지)

## 완료 조건

* 자동 종료 안내 미리보기 HTML 에 원문이 없고 h1·문장이 정상 렌더
* `./gradlew spotlessCheck build` 통과
```

### Linear 댓글 원문

#### 댓글 963038e6-965f-4d0b-bbee-b045eb62b120

```json
{
  "id": "963038e6-965f-4d0b-bbee-b045eb62b120",
  "attachments": [],
  "createdAt": "2026-10-21T18:47:39.795Z",
  "updatedAt": "2026-10-21T18:47:39.773Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/2f442b87 (dev, PR #500). 운영 배포 전입니다.

**된 것**
- 공통 틀 본문 자리 이름 `body` 와 겹치던 변수를 `summary` 로 바꿨습니다. 메일 6종 렌더 HTML 에 `th:` 속성·`&lt;div` 가 없는지 `MailPreviewExportTest` 가 지킵니다. 시험 메일(제목 [시험2])로 사용자 주소에서 정상 표시 확인 요청

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 9e8c171a-135c-4d83-9f74-eaa3c60a1917

```json
{
  "id": "9e8c171a-135c-4d83-9f74-eaa3c60a1917",
  "attachments": [],
  "createdAt": "2026-10-21T18:29:57.170Z",
  "updatedAt": "2026-10-21T18:29:57.123Z",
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
착수합니다. 워크트리 `heymoa-server/.worktrees/fix-autoend-body`(브랜치 `fix/autoend-mail-body`, origin/dev 598bcf2b 기반). 변수 이름을 `summary` 로 바꾸고, 메일 전 종류에 대해 렌더 HTML 에 템플릿 원문이 새지 않는지 보는 시험을 추가합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1326",
  "uuid": "14a5d5d9-3be4-4fbc-b048-e1d092dcb9aa",
  "title": "자동 종료 안내 메일 본문에 템플릿 원문이 그대로 찍힌다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1326/자동-종료-안내-메일-본문에-템플릿-원문이-그대로-찍힌다",
  "gitBranchName": "feature/app-1326-자동-종료-안내-메일-본문에-템플릿",
  "createdAt": "2026-10-21T18:29:47.258Z",
  "updatedAt": "2026-10-21T18:47:33.064Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:47:33.036Z",
  "startedAt": "2026-10-21T18:29:47.457Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "268afe73-303d-4283-b572-336a36c53413",
      "title": "[APP-1326·1327] 자동 종료 안내 본문 원문 노출 수정 · 메일 로고 고딕 · 초대 문구 · 회의 결과/공유 메일 공통 틀 이전",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/500"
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
      "startedAt": "2026-10-21T18:29:47.258Z",
      "endedAt": "2026-10-21T18:47:33.057Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:47:33.057Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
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
  "id": "APP-1326",
  "uuid": "14a5d5d9-3be4-4fbc-b048-e1d092dcb9aa",
  "title": "자동 종료 안내 메일 본문에 템플릿 원문이 그대로 찍힌다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T18:29:47.258Z",
  "updatedAt": "2026-10-21T18:47:33.064Z",
  "url": "https://linear.app/minswon/issue/APP-1326/자동-종료-안내-메일-본문에-템플릿-원문이-그대로-찍힌다"
}
```

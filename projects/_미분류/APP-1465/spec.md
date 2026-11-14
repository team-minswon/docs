# APP-1465 — 빌드 CSS 경고 제거 — 사용 가이드 검색 ::highlight 규칙을 컴포넌트로 이동 (web)

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1465/빌드-css-경고-제거-사용-가이드-검색-highlight-규칙을-컴포넌트로-이동-web)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
`pnpm build`와 Vercel 빌드가 `::highlight(help-search*)`를 「유효한 pseudo-element가 아니다」라며 경고합니다(CSS 최적화기가 못 읽음). 규칙은 `app/globals.css`에서 `components/help/help-search.tsx`의 `<style>`로 옮겨 경고를 없앱니다. 스타일 값은 그대로입니다.

- [ ] 빌드 로그에 `Parsing CSS source code failed`가 없다
- [ ] 가이드 검색의 일치 강조가 그대로 보인다
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1465",
  "uuid": "e314c882-4c63-4904-9204-ac0e2c2b9bfb",
  "title": "빌드 CSS 경고 제거 — 사용 가이드 검색 ::highlight 규칙을 컴포넌트로 이동 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1465/빌드-css-경고-제거-사용-가이드-검색-highlight-규칙을-컴포넌트로-이동-web",
  "gitBranchName": "feature/app-1465-빌드-css-경고-제거-사용-가이드-검색",
  "createdAt": "2026-10-29T14:14:49.986Z",
  "updatedAt": "2026-10-29T14:21:30.104Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T14:21:30.062Z",
  "startedAt": "2026-10-29T14:14:50.141Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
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
      "startedAt": "2026-10-29T14:14:49.986Z",
      "endedAt": "2026-10-29T14:21:30.090Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T14:21:30.090Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1465",
  "uuid": "e314c882-4c63-4904-9204-ac0e2c2b9bfb",
  "title": "빌드 CSS 경고 제거 — 사용 가이드 검색 ::highlight 규칙을 컴포넌트로 이동 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-29T14:14:49.986Z",
  "updatedAt": "2026-10-29T14:21:30.104Z",
  "url": "https://linear.app/minswon/issue/APP-1465/빌드-css-경고-제거-사용-가이드-검색-highlight-규칙을-컴포넌트로-이동-web"
}
```

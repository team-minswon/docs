# APP-1238 — 사용 가이드 페이지마다 「최종 수정일」 표시가 있어 군더더기입니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1238/사용-가이드-페이지마다-최종-수정일-표시가-있어-군더더기입니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드 각 페이지 머리말에 「최종 수정일 2026년 10월 18일」이 보입니다. 날짜를 갱신하지 않으면 거짓이 되고 독자에게 도움이 되지 않습니다.

## 하는 것

* 화면에 보이는 「최종 수정일」 문구와 그 자리(머리말 한 줄)를 제거합니다. 머리말 높이가 달라져도 어색하지 않게 간격만 맞춥니다.
* 검색 엔진용 구조화 데이터의 `dateModified` 는 그대로 둡니다(보이지 않는 값이라 SEO 에 쓰임). 시험이 이 문구를 단언하면 같이 고칩니다.

## 완료 기준

* `/help` 허브와 모든 가이드·상황 페이지에서 「최종 수정일」 텍스트가 사라지고 시험·lint·typecheck·build 통과
```

### Linear 댓글 원문

#### 댓글 c539d60b-bf42-41ab-b2f2-c2af2e2227eb

```json
{
  "id": "c539d60b-bf42-41ab-b2f2-c2af2e2227eb",
  "attachments": [],
  "createdAt": "2026-10-18T14:06:03.149Z",
  "updatedAt": "2026-10-18T14:06:03.132Z",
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
## 완료 (⑤)
**된 것**
- 가이드 머리말(`HelpPageFrame`)의 「최종 수정일 …」 한 줄을 화면에서 제거했습니다. 미사용이 된 `HELP_MODIFIED_LABEL` 도 삭제.
- `dateModified`(JSON-LD)·sitemap `lastModified`(`HELP_MODIFIED`)는 그대로, 처리방침·이용약관의 시행일 표시는 건드리지 않았습니다.
- 게이트: test:run 2703 통과, lint(경고 2, 기존)·typecheck·build 통과. 프리렌더 HTML 에서 「최종 수정일」 문구 없음 확인.
- dev·main 반영: 934d16c2 (로컬 squash).

**안 된 것**: 없음.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1238",
  "uuid": "183141b4-6586-466f-9577-d671a0c54573",
  "title": "사용 가이드 페이지마다 「최종 수정일」 표시가 있어 군더더기입니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1238/사용-가이드-페이지마다-최종-수정일-표시가-있어-군더더기입니다",
  "gitBranchName": "feature/app-1238-사용-가이드-페이지마다-「최종-수정일」-표시가-있어",
  "createdAt": "2026-10-18T13:53:22.670Z",
  "updatedAt": "2026-10-18T14:06:04.450Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:06:04.417Z",
  "startedAt": "2026-10-18T13:53:22.702Z",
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
      "startedAt": "2026-10-18T13:53:22.670Z",
      "endedAt": "2026-10-18T14:06:04.441Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:06:04.441Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

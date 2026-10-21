# APP-1232 — 사용 가이드에서 찾고 싶은 낱말을 검색할 수 없습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1232/사용-가이드에서-찾고-싶은-낱말을-검색할-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
/help 에 검색 입력을 달고 본문의 일치 구간을 하이라이트합니다. 개수·이전/다음 이동, / 와 Esc 단축키, 접근성, 약관 등 다른 문서에는 영향 없음.
```

### Linear 댓글 원문

#### 댓글 eaa515af-d2ea-479b-aa1b-adab3e3d18f3

```json
{
  "id": "eaa515af-d2ea-479b-aa1b-adab3e3d18f3",
  "attachments": [],
  "createdAt": "2026-10-18T13:42:51.294Z",
  "updatedAt": "2026-10-18T13:42:51.204Z",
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
머지: dev/main fa7398b1 (APP-1231 410488c9, APP-1235 3161dc04, APP-1236 bf365d35, APP-1232 fa7398b1)

**된 것**
- `/help` 를 허브 + `/help/<그룹>/<페이지>` 주제 주소로 나누고 옛 `#앵커`는 리다이렉트합니다 (매핑 표 시험).
- 전체 검색(색인 JSON, 발췌, `?q=`, 본문 하이라이트·이전/다음, `/` 키, ⌘K 팔레트). 같은 페이지 안 `?q=` 이동도 입력·강조가 따라옵니다.
- 영상은 MSW 목 화면을 Playwright 로 녹화한 것이며 AI 생성이 아닙니다. 8개 클립 + 정지 화면, public/help 합계 약 3MB.
- 사이트 전반 SEO (HeyMoa·헤이모아). Lighthouse SEO·접근성 100 (/, /help, 상황 페이지).
- 검증: test:run 2703 통과, lint 에러 0, typecheck, build, e2e(help-search·deep-links·smoke·noindex) 통과, 1440·1024 가로 스크롤 없음.
- codex 적대적 리뷰 10건(P2 7·P3 3)을 모두 반영했습니다.

**안 된 것**
- 같은 검색어로 같은 페이지의 다른 섹션으로 옮길 때 활성 일치 위치는 갱신하지 않습니다(브라우저 앵커 이동만).
- Search Console 인증값은 환경변수 슬롯만 있고 값은 비어 있습니다.

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1232",
  "uuid": "576624e9-be35-4435-a8fe-50046cab1758",
  "title": "사용 가이드에서 찾고 싶은 낱말을 검색할 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1232/사용-가이드에서-찾고-싶은-낱말을-검색할-수-없습니다",
  "gitBranchName": "feature/app-1232-사용-가이드에서-찾고-싶은-낱말을-검색할-수",
  "createdAt": "2026-10-18T12:02:45.214Z",
  "updatedAt": "2026-10-18T13:42:52.541Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T13:42:52.519Z",
  "startedAt": "2026-10-18T12:02:45.280Z",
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
      "startedAt": "2026-10-18T12:02:45.214Z",
      "endedAt": "2026-10-18T13:42:52.535Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T13:42:52.535Z",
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
    "relatedTo": [
      {
        "id": "APP-1231",
        "title": "사용 가이드가 현재 제품과 어긋나 있습니다"
      },
      {
        "id": "APP-1236",
        "title": "사용 가이드에 설명 이미지·영상을 넣고 재현 가능한 캡처 파이프라인을 둠"
      },
      {
        "id": "APP-1235",
        "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임"
      }
    ],
    "duplicateOf": null
  }
}
```

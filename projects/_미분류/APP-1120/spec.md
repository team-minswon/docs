# APP-1120 — 회의록 이메일 보내기를 운영에서 켠다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1120/회의록-이메일-보내기를-운영에서-켠다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="a3a2324f-dbd5-4954-a1ad-08380a03628c" href="https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송">APP-1114</issue>의 「공유하기 → 이메일로 보내기」는 `SHARE_MAIL_ENABLED = shouldEnableMocking()`로 막혀 있어 목 환경에서만 보입니다(`components/notes/review/review-board.tsx`). 서버 발송 API(<issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한">APP-1113</issue>)가 운영에 올라가기 전에 버튼이 404·500을 내지 않게 하려던 임시 게이트입니다. 서버가 배포됐으므로 게이트를 걷습니다.

## 하는 것

- [ ] `SHARE_MAIL_ENABLED` 게이트를 지워 공유하기 메뉴와 넓은 화면 메일 버튼이 항상 보이게 합니다
- [ ] 게이트에 기대던 테스트·주석을 맞춥니다

## 완료 기준

- [ ] 목이 꺼진 빌드에서도 공유하기 메뉴에 「이메일로 보내기」가 보입니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

* 선행: <issue id="a3a2324f-dbd5-4954-a1ad-08380a03628c" href="https://linear.app/minswon/issue/APP-1114/회의록-이메일-보내기-받는-사람-입력-붙임-선택-pdf-첨부-발송">APP-1114</issue>, <issue id="3c710c73-0ceb-4036-9718-9746058f2183" href="https://linear.app/minswon/issue/APP-1113/회의록-메일-공유-계약-pdf-검증-ses-첨부-발송-발송-제한">APP-1113</issue> 운영 배포
```

### Linear 댓글 원문

#### 댓글 380611dd-70b3-45ad-bfbf-8cf6566c5a52

```json
{
  "id": "380611dd-70b3-45ad-bfbf-8cf6566c5a52",
  "attachments": [],
  "createdAt": "2026-10-16T06:22:39.712Z",
  "updatedAt": "2026-10-16T06:22:39.679Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/7fbebf5 (dev, main 승격 완료)

**된 것**
- `review-board.tsx`의 `SHARE_MAIL_ENABLED = shouldEnableMocking()` 게이트를 지웠습니다. 공유하기 메뉴의 「이메일로 보내기」와 메일 창이 운영에서도 보입니다
- 낡은 주석(「준비 중」·「발송 API가 켜진 곳에만」)을 지금 동작에 맞췄습니다
- 게이트가 사라지며 `review-tab.test.tsx`에서도 메일 창이 마운트되어 `useAuth` 오류가 났습니다. `share-mail-dialog.test.tsx`와 같은 방식으로 `useAuth`를 목으로 바꿨습니다(제품은 `app/providers.tsx`가 감쌉니다)
- 검증 5종 통과(test 2440 · e2e 105). codex 리뷰 지적 없음

**안 된 것**
- 운영 화면에서 직접 보내 보는 확인은 아직 하지 않았습니다
- 반송 알림·앱 알림은 APP-1114에 적은 대로 서버가 SES 이벤트를 받게 될 때 함께 합니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1120",
  "uuid": "619c8436-ec12-468f-945d-886e2858c602",
  "title": "회의록 이메일 보내기를 운영에서 켠다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1120/회의록-이메일-보내기를-운영에서-켠다",
  "gitBranchName": "feature/app-1120-회의록-이메일-보내기를-운영에서-켠다",
  "createdAt": "2026-10-16T06:06:37.257Z",
  "updatedAt": "2026-10-16T06:22:36.627Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T06:22:36.505Z",
  "startedAt": "2026-10-16T06:06:37.331Z",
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
    "Feature"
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
      "startedAt": "2026-10-16T06:06:37.257Z",
      "endedAt": "2026-10-16T06:22:36.604Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T06:22:36.604Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1114",
        "title": "회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송"
      },
      {
        "id": "APP-1113",
        "title": "회의록 메일 공유 — 계약 · PDF 검증 · SES 첨부 발송 · 발송 제한"
      }
    ],
    "duplicateOf": null
  }
}
```

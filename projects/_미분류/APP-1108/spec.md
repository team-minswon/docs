# APP-1108 — 노트 내용을 항목별이 아니라 한 번에 복사·내보낼 수 없습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1108/노트-내용을-항목별이-아니라-한-번에-복사내보낼-수-없습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

요약 탭에는 요약·주제·결정·할 일 섹션마다 복사 버튼이 따로 있습니다. 회의록 전체를 다른 곳에 옮기려면 섹션마다 눌러 붙여 넣어야 합니다(2026-10-15 사용자 요청). 복사·내보내기·공유의 틀을 만들고, **첫 단계로 한 번에 복사**부터 시작합니다.

참고(사용자 제공, 동작 확인용):

* Tiro 공유 링크 `https://tiro.ooo/s/jSKhcqGdtmysDRbgDwyY` — 구현 전에 동작을 열어 봅니다.
* 복사 버튼을 문서 본문 위쪽 도구줄에 두고 메뉴로 형식을 고르는 방식(텍스트 / HTML / 마크다운)과, 복사를 아래쪽에 두는 방식 둘이 있습니다. 어느 쪽이 맞는지 정합니다.
* 공유하기 메뉴는 PDF·Word·이메일 내보내기와 Slack·Teams·Notion 등 연동 공유로 나뉩니다.

## 하는 것 (1단계)

- [ ] 요약 탭 전체(요약·주제·결정·할 일)를 한 번에 복사하는 동작을 만듭니다. 섹션별 복사 버튼은 유지할지 정합니다
- [ ] 복사 형식은 텍스트·마크다운을 먼저 두고 HTML 은 필요하면 더합니다. 형식을 만드는 순수 함수는 `lib/` 에 둡니다
- [ ] 복사 버튼의 자리(위 도구줄 또는 아래쪽)를 정합니다
- [ ] 이후 내보내기·공유가 같은 형식 함수를 쓰도록 틀을 잡습니다

## 안 하는 것

* PDF·Word·이메일 내보내기, Slack·Teams·Notion 등 외부 연동 공유(후속 이슈)
* 서버 변경

## 완료 기준

- [ ] 한 번의 동작으로 요약 전체가 클립보드에 들어가고, 형식별 출력은 단위 테스트가 지킵니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 후속: 내보내기(PDF·Word·이메일), 외부 연동 공유
```

## 댓글 원문

### 댓글 73b116bb-3b76-4057-81f1-b0e0be985ef0

```json
{
  "id": "73b116bb-3b76-4057-81f1-b0e0be985ef0",
  "attachments": [],
  "createdAt": "2026-10-15T10:57:09.926Z",
  "updatedAt": "2026-10-15T10:57:09.905Z",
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
머지: 329093d (dev → main ff)

**된 것**
- 요약 탭 머리에 「복사」 메뉴를 두었습니다. 머리말·요약·주제·결정·할 일을 한 문서로 만들어 텍스트 또는 마크다운(.md)으로 한 번에 복사합니다.
- 섹션마다 있던 복사 버튼은 뺐습니다. 전사 복사와 레거시 요약 화면의 복사는 그대로입니다.
- 「공유하기」 메뉴의 틀을 두었습니다. PDF·Word·이메일 내보내기와 Slack·Teams·Notion 공유가 항목으로 보이고, 누르면 "준비 중"을 알립니다.
- PostHog 이벤트를 둘 더했습니다. `summary_copied`는 형식(text/markdown)만 싣고, `export_requested`는 대상(pdf·word·email·slack·teams·notion)만 싣습니다. 회의 내용이나 id는 싣지 않습니다. 「준비 중」 항목 클릭 수가 어디부터 만들지 정하는 신호가 됩니다.
- 요약 조회가 끝나지 않았거나 실패했으면 복사를 막습니다. 요약·주제가 빠진 문서가 성공 토스트와 함께 복사되는 것을 codex 리뷰(P2)가 짚어 고쳤습니다.
- 검증은 vitest 2347개, lint, typecheck, build, e2e 97개가 모두 통과했습니다. 머리 배치는 데스크톱과 375px에서 스크린샷으로 확인했습니다. 모바일은 아이콘만 보입니다.

**안 된 것**
- 실제 내보내기(PDF·Word·이메일)와 외부 연동 공유는 안 했습니다. 이 이슈의 범위 밖이고 후속입니다.
- HTML 복사는 안 했습니다.
- 복사 버튼은 위쪽에만 두었습니다. 아래쪽에도 둘지는 정하지 않았습니다.
- Tiro 링크는 열어보지 못했습니다. 사용자가 준 화면 캡처만 참고했습니다.

**설계와 달라진 것**
- 이슈에는 "섹션별 복사 유지 여부를 정한다"고 적었는데, 사용자 지시로 제거했습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1108",
  "uuid": "8a171622-7bc8-44ff-9638-4efa15c5e9e4",
  "title": "노트 내용을 항목별이 아니라 한 번에 복사·내보낼 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1108/노트-내용을-항목별이-아니라-한-번에-복사내보낼-수-없습니다",
  "gitBranchName": "feature/app-1108-노트-내용을-항목별이-아니라-한-번에-복사내보낼-수",
  "createdAt": "2026-10-15T10:41:29.513Z",
  "updatedAt": "2026-10-15T11:52:11.032Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T10:57:11.431Z",
  "startedAt": "2026-10-15T10:48:17.218Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-15T10:41:29.513Z",
      "endedAt": "2026-10-15T10:48:17.252Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T10:48:17.252Z",
      "endedAt": "2026-10-15T10:57:11.488Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T10:57:11.488Z",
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
        "id": "APP-1114",
        "title": "회의록 이메일 보내기 — 받는 사람 입력 · 붙임 선택 · PDF 첨부 발송"
      },
      {
        "id": "APP-1111",
        "title": "회의록 PDF 내보내기와 요약·타임라인·녹취록 전체 복사"
      },
      {
        "id": "APP-1109",
        "title": "복사한 회의록 머리말에 참석자가 인원수만 나오고 이름이 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

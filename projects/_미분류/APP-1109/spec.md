# APP-1109 — 복사한 회의록 머리말에 참석자가 인원수만 나오고 이름이 없습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1109/복사한-회의록-머리말에-참석자가-인원수만-나오고-이름이-없습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

요약·전사를 복사하면 머리말이 「2026년 10월 13일 오후 8:05 · 참석자 4명」으로만 나오고 누가 참석했는지 이름이 없습니다(2026-10-15 사용자 지적). 복사본은 화면 밖(Notion·Slack·이메일)으로 나가므로 누가 있었는지가 문서에 남아야 합니다. 머리말은 `headingLines`(`lib/notes/copy-markdown.ts`) 한 곳에서 만들어 전사·요약·요약 전체 복사가 모두 같은 문제를 가집니다.

## 하는 것

- [ ] `NoteMeta` 에 참석자 이름 목록을 싣고(`toNoteMeta`), 머리말이 「참석자 이름1, 이름2 …」로 이름을 보여줍니다. 인원수만 남기지 않습니다
- [ ] 이름이 많을 때의 상한(예: 8명 + 「외 N명」)을 둡니다
- [ ] 전사·요약·요약 전체 복사의 기존 테스트를 새 머리말에 맞춥니다

## 안 하는 것

* 이메일 등 이름 외 식별 정보를 싣는 것
* PostHog 등 분석 이벤트에 이름을 싣는 것(싣지 않습니다)

## 완료 기준

- [ ] 복사본 머리말에 참석자 이름이 나오고, 상한을 넘으면 「외 N명」이 붙음 (단위 테스트)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="8a171622-7bc8-44ff-9638-4efa15c5e9e4" href="https://linear.app/minswon/issue/APP-1108/노트-내용을-항목별이-아니라-한-번에-복사내보낼-수-없습니다">APP-1108</issue>
```

## 댓글 원문

### 댓글 0e056965-f1ff-4662-b87d-408740f9a6bc

```json
{
  "id": "0e056965-f1ff-4662-b87d-408740f9a6bc",
  "attachments": [],
  "createdAt": "2026-10-15T11:12:38.340Z",
  "updatedAt": "2026-10-15T11:12:38.313Z",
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
머지: a87e5cb (dev → main ff)

**된 것**
- 복사본 머리말이 인원수 대신 참석자 이름을 적습니다. 8명을 넘으면 「외 N명」으로 접고, 이름을 모르면 인원수만 적습니다.
- 복사본을 검토하다 빠진 정보를 같은 이슈에서 더했습니다.
  - 머리말 사실 줄에 기록 시간, 프로젝트, 확정됨·검토 중 여부를 붙였습니다.
  - 주제에 `[00:07]` 시각을 붙였습니다. 번호는 요약이 주는 이름표(1·2·5·4·3)가 아니라 시간순 목록 번호로 바꿨습니다.
  - 결정·할 일에 나온 시각과 속한 주제를 붙였습니다.
- 복사·공유하기 버튼의 높이와 모서리를 옆의 보기 전환 컨트롤에 맞췄습니다(32px 알약).
- 검증은 vitest 2352개, lint, typecheck, build, e2e 97개가 모두 통과했고 codex 리뷰는 지적이 없었습니다.

**안 된 것**
- 주제별 상세(설명·결론·남은 일)는 복사본에 싣지 않았습니다. 복사본이 서너 배로 불어납니다. 필요하면 옵션으로 둡니다.
- 버튼 순서([복사][공유하기][전환])는 바꾸지 않았습니다. [전환][복사][공유하기]로 동작 버튼을 오른쪽 끝에 모으는 안이 있습니다.

**설계와 달라진 것**
- 이슈는 참석자 이름만 다뤘는데, 복사본 점검 요청으로 위 보강이 같은 이슈에 들어왔습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1109",
  "uuid": "7f4acf61-a0f5-4bc7-83b1-13060368d1f6",
  "title": "복사한 회의록 머리말에 참석자가 인원수만 나오고 이름이 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1109/복사한-회의록-머리말에-참석자가-인원수만-나오고-이름이-없습니다",
  "gitBranchName": "feature/app-1109-복사한-회의록-머리말에-참석자가-인원수만-나오고",
  "createdAt": "2026-10-15T11:01:56.752Z",
  "updatedAt": "2026-10-15T11:12:39.835Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T11:12:39.813Z",
  "startedAt": "2026-10-15T11:01:56.866Z",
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
    "Bug"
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
      "startedAt": "2026-10-15T11:01:56.752Z",
      "endedAt": "2026-10-15T11:12:39.827Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T11:12:39.827Z",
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
        "id": "APP-1108",
        "title": "노트 내용을 항목별이 아니라 한 번에 복사·내보낼 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

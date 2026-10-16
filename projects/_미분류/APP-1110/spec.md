# APP-1110 — 참여자 추가 팝업에서 멤버·외부인 관리 설정으로 바로 갈 수 없습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1110/참여자-추가-팝업에서-멤버외부인-관리-설정으로-바로-갈-수-없습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

참여자 추가 팝업(`NoteParticipantsField`)에는 후보를 고르는 목록만 있고, 멤버나 외부인을 관리하는 설정 → 멤버 화면으로 가는 길이 없습니다. 후보에 없는 사람이 있거나 외부인을 정리하려면 사용자가 팝업을 닫고 설정을 직접 찾아 열어야 합니다(2026-10-15 사용자 요청).

## 하는 것

- [ ] 팝업 맨 위(검색창 위)에 「멤버·외부인 관리」 줄을 두고, 누르면 팝업을 닫고 설정 → 멤버 섹션을 엽니다(`useWorkspaceShell().openSettings("members")`)
- [ ] 워크스페이스 셸 밖(설정을 열 수 없는 곳)에서는 줄을 보이지 않습니다

## 안 하는 것

* 팝업 안에서 멤버 초대·외부인 삭제 등 관리 기능을 하는 것

## 완료 기준

- [ ] 줄을 누르면 팝업이 닫히고 설정의 멤버 섹션이 열림 (단위·e2e)
- [ ] 셸 밖에서는 줄이 없음 (단위 테스트)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="8e58e86b-d739-47ab-8f38-d9acf90a2a80" href="https://linear.app/minswon/issue/APP-1106/참여자-선택창이-외부인을-추가할-수-있다는-것을-알려-주지-않습니다">APP-1106</issue>
```

## 댓글 원문

### 댓글 4f4ac388-13af-4c8f-b58b-6181cc9e845a

```json
{
  "id": "4f4ac388-13af-4c8f-b58b-6181cc9e845a",
  "attachments": [],
  "createdAt": "2026-10-15T11:29:08.784Z",
  "updatedAt": "2026-10-15T11:29:08.766Z",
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
머지: bc40886 (dev → main ff)

**된 것**
- 참여자 추가 팝업 맨 위(검색창 위)에 「멤버·외부인 관리」 줄을 두었습니다. 누르면 팝업을 닫고 설정의 멤버 섹션을 엽니다.
- 설정을 열 수 없는 곳(워크스페이스 셸 밖)에서는 줄을 그리지 않습니다. 이를 위해 셸 밖에서 던지지 않는 `useOpenSettings()`를 더했습니다.
- 검증은 vitest 2354개, lint, typecheck, build, e2e 98개가 모두 통과했습니다(e2e에는 팝업에서 설정 멤버 섹션이 열리는 시나리오 추가). codex 리뷰는 지적이 없었습니다.

**안 된 것**
- 팝업 안에서 멤버 초대·외부인 삭제 같은 관리 기능은 안 했습니다(범위 밖).
- 외부인 전용 섹션이 설정에 따로 있는지는 확인하지 못했고, 멤버 섹션으로 보냅니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1110",
  "uuid": "85cd59fc-a3be-4bf5-9fd9-12ab46989530",
  "title": "참여자 추가 팝업에서 멤버·외부인 관리 설정으로 바로 갈 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1110/참여자-추가-팝업에서-멤버외부인-관리-설정으로-바로-갈-수-없습니다",
  "gitBranchName": "feature/app-1110-참여자-추가-팝업에서-멤버외부인-관리-설정으로-바로",
  "createdAt": "2026-10-15T11:18:51.206Z",
  "updatedAt": "2026-10-16T03:32:44.305Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T11:29:10.032Z",
  "startedAt": "2026-10-15T11:18:51.311Z",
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
      "startedAt": "2026-10-15T11:18:51.206Z",
      "endedAt": "2026-10-15T11:29:10.070Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T11:29:10.070Z",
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
        "id": "APP-1106",
        "title": "참여자 선택창이 외부인을 추가할 수 있다는 것을 알려 주지 않습니다"
      },
      {
        "id": "APP-1117",
        "title": "에이전트 빈 대화 화면이 무엇을 할 수 있는지 알려 주지 못하고 제안이 아래쪽에 치우쳐 있습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1101 — 마우스로 쓰는 중에도 「본문으로 건너뛰기」가 화면 왼쪽 위에 떠서 가립니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1101/마우스로-쓰는-중에도-본문으로-건너뛰기가-화면-왼쪽-위에-떠서-가립니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

최근 제품 화면을 쓰는 중에 「본문으로 건너뛰기」 링크가 왼쪽 위에 떠서 거슬린다는 사용자 보고가 있었습니다(2026-10-14). 언제 뜨는지는 아직 재현하지 못했습니다.

이 링크는 `app/layout.tsx` 의 키보드용 skip link 입니다. 평소 `sr-only` 로 숨어 있다가 `focus:` 일 때 `fixed top-3 left-3 z-50` 으로 나타납니다. 주석에 따르면 `focus-visible` 이 아니라 `focus` 를 쓴 것은 키보드로만 닿는 링크라고 봤기 때문입니다. 그런데 키보드가 아닌 경로로 이 링크가 포커스를 받으면 마우스 사용자에게도 보입니다.

## 하는 것

- [ ] 마우스 사용 중 링크가 뜨는 경로를 재현합니다. 확인할 후보는 다음 넷입니다
  * 다이얼로그·시트가 닫히며 포커스가 문서 처음으로 돌아가는 경우
  * 라우트 이동 뒤 Next.js 가 포커스를 옮기는 경우
  * 데스크톱 앱(PRO-55) 창이 다시 포커스될 때 첫 포커스 요소로 가는 경우
  * 탭 숨김 뒤 복귀
- [ ] 원인 경로에 맞춰 키보드 사용자만 보이게 고칩니다(예: `focus-visible`, 또는 프로그램 포커스가 링크로 가지 않게 하는 처리). 키보드 첫 Tab 에서는 지금처럼 보여야 합니다

## 안 하는 것

* skip link 제거. 키보드 사용자의 접근성 기능이라 남깁니다

## 완료 기준

- [ ] 재현 경로를 이슈 댓글에 적고, 그 경로로 마우스만 쓸 때 링크가 보이지 않음
- [ ] 페이지 첫 Tab 키에서는 링크가 보이고 Enter 로 `#main` 으로 이동함 (e2e 또는 vitest)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

거슬리지만 기능을 막지는 않아 3 Medium 입니다.

---

* 선행: 없음
* 후속: 없음
```

## 댓글 원문

### 댓글 1d073d57-9c99-4171-b196-436776f73854

```json
{
  "id": "1d073d57-9c99-4171-b196-436776f73854",
  "attachments": [],
  "createdAt": "2026-10-15T06:05:19.959Z",
  "updatedAt": "2026-10-15T06:05:19.919Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/0b1049b (dev 로컬 squash → main ff)

**된 것**
- skip link 의 `focus:` 클래스를 `focus-visible:` 로 바꿨습니다. 키보드 Tab 으로 닿을 때는 보이고 Enter 로 `#main` 으로 갑니다. 마우스로 누른 뒤 프로그램이 링크에 포커스를 줘도 숨은 채로 있습니다.
- e2e `skip-link.spec.ts` 2건: 첫 Tab 에서 보임·뷰포트 안·Enter 이동, 마우스 뒤 프로그램 포커스에서는 숨음(옛 코드에서 이 테스트가 실패함을 확인).
- 검증: vitest 2339 · lint · typecheck · build · e2e 97 통과(APP-1102 와 합친 `dev` 에서). codex 리뷰: P3 두 건 중 한 건 채택(뷰포트 안 검사), 한 건 기각(재현 안 된 경로).

**안 된 것**
- **사용자가 본 실제 경로를 재현하지 못했습니다.** 다이얼로그 닫기·Esc, 삭제 다이얼로그 취소, 라우트 이동에서는 포커스가 skip link 로 가지 않았습니다. 이 변경은 방어적 수정이고, 증상이 사라지는지는 확인하지 못했습니다.
- 데스크톱 앱 창 재포커스와 탭 숨김 뒤 복귀는 실행해 보지 못했습니다. 클릭 없이 곧바로 `focus()` 되는 경우에는 `:focus-visible` 이 참이라 링크가 그대로 뜰 수 있습니다.
- Safari·Firefox 는 확인하지 못했습니다.

**설계와 달라진 것**
- 없습니다. 다시 뜨면 어떤 조작 직후였는지 알려 주세요.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1101",
  "uuid": "abe9ae32-af67-4e02-aa0f-590fc9cbdd2b",
  "title": "마우스로 쓰는 중에도 「본문으로 건너뛰기」가 화면 왼쪽 위에 떠서 가립니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1101/마우스로-쓰는-중에도-본문으로-건너뛰기가-화면-왼쪽-위에-떠서-가립니다",
  "gitBranchName": "feature/app-1101-마우스로-쓰는-중에도-「본문으로-건너뛰기」가-화면-왼쪽",
  "createdAt": "2026-10-14T12:04:43.080Z",
  "updatedAt": "2026-10-15T06:05:16.391Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:05:16.349Z",
  "startedAt": "2026-10-15T05:42:35.664Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-14T12:04:43.080Z",
      "endedAt": "2026-10-15T05:42:35.682Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T05:42:35.682Z",
      "endedAt": "2026-10-15T06:05:16.381Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:05:16.381Z",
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
        "id": "APP-1102",
        "title": "회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기"
      }
    ],
    "duplicateOf": null
  }
}
```

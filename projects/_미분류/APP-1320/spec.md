# APP-1320 — 하네스에 반복 지시(모달·줄바꿈·push 정책 등)가 빠져 있음

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1320](https://linear.app/minswon/issue/APP-1320/하네스에-반복-지시모달줄바꿈push-정책-등가-빠져-있음). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
사용자가 여러 번 말한 지시가 web 하네스에 없어 매 세션 다시 정정받고 있습니다.

**반영할 것**

* 확인·경고는 화면 상시 노출 대신 shadcn `AlertDialog` 모달(`window.confirm` 금지)
* 한국어 줄바꿈(전역 `keep-all` 의존, 날짜·제목·버튼 문구 안 갈리게, 조사 고아 줄, 제목 balance)
* 정렬·배치를 기존 Dialog/AlertDialog 와 맞추고 숫자로 확인
* 데스크톱(1440·1024) 기준, 390px 새로 안 만듦
* merging skill·issue-tracking: 커밋 제목 항상 `[APP-N]`, dev push 금지·모아서 `origin/main` 만, PRO 브랜치, codex 리뷰는 요청 시, e2e 불안정 테스트 재실행 기록

문서(하네스)만 바뀝니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1320",
  "uuid": "17295fff-6200-45f4-ab59-a6ce6f15e57e",
  "title": "하네스에 반복 지시(모달·줄바꿈·push 정책 등)가 빠져 있음",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1320/하네스에-반복-지시모달줄바꿈push-정책-등가-빠져-있음",
  "gitBranchName": "feature/app-1320-하네스에-반복-지시모달줄바꿈push-정책-등가-빠져",
  "createdAt": "2026-10-21T16:50:27.961Z",
  "updatedAt": "2026-10-21T16:53:45.925Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:53:45.901Z",
  "startedAt": "2026-10-21T16:50:28.081Z",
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
      "startedAt": "2026-10-21T16:50:27.961Z",
      "endedAt": "2026-10-21T16:53:45.918Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:53:45.918Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### d863eb79-04fc-4ca6-8d3f-338e66665aa4


```json
{
  "id": "d863eb79-04fc-4ca6-8d3f-338e66665aa4",
  "attachments": [],
  "createdAt": "2026-10-21T16:53:44.657Z",
  "updatedAt": "2026-10-21T16:53:44.613Z",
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
머지: 로컬 `dev` `85d5fe87` (push 안 함 — 다음 묶음 push 때 `origin/main` 으로 나갑니다)

**된 것**
- `rules/ui-text-layout.md` 신설: 데스크톱(1440·1024) 기준, 확인·경고는 `AlertDialog`(`window.confirm` 금지, 푸터 순서 유지), 한국어 줄바꿈(전역 keep-all·nowrap·balance·조사 고아 줄, 실제 폭 렌더 확인), 정렬을 `getBoundingClientRect` 로 확인. `.claude/rules` 심링크로 보이는 것 확인
- `skills/merging`: 커밋 제목 항상 `[APP-N]`, 원격 PR 금지·`dev` push 금지·모아서 `git push origin dev:main`(조상 확인 뒤), PRO 브랜치 squash → dev 병합, codex 는 요청 시만, e2e 불안정 테스트는 `--workers=1` 재실행 뒤 기록, 워크트리는 dev 머지 뒤 정리
- `rules/issue-tracking`: chore bare 예외 삭제, PRO 브랜치, codex 문구·Done 시점 정정. README 표·CLAUDE.md 한 줄
- 검사: hook 자체검사 통과, `pnpm lint`(경고 2, 오류 0)·`pnpm typecheck` 통과

**안 된 것**
- 운영 반영(push)은 사용자 몫입니다
- `code-review` skill·`AGENTS.md` 의 codex 설명은 리뷰 방법이라 그대로 두었습니다

**설계와 달라진 것**
- 없습니다
```


#### 1541670d-c2b3-4265-ad41-09051619b74a


```json
{
  "id": "1541670d-c2b3-4265-ad41-09051619b74a",
  "attachments": [],
  "createdAt": "2026-10-21T16:50:37.331Z",
  "updatedAt": "2026-10-21T16:50:37.307Z",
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
착수합니다.
- 메모리의 사용자 지시 원문(feedback-*)과 지금 merging skill·issue-tracking 문구를 대조합니다
- UI 지시(모달·줄바꿈·정렬·데스크톱)는 새 rule `ui-text-layout` 하나로 모읍니다. DESIGN.md 값은 복사하지 않고 기준과 확인 방법만 적습니다
- merging·issue-tracking 의 커밋 제목·push·PRO 브랜치·codex 문구를 고칩니다
- 문서만 바뀌므로 게이트는 lint·typecheck·hook 자체검사, dev 로컬 squash 까지만 하고 push 하지 않습니다
```

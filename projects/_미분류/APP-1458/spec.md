# APP-1458 — 설정 임시 참여자 탭의 추가 버튼과 이름 입력 창

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1458/설정-임시-참여자-탭의-추가-버튼과-이름-입력-창)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

설정 → 「임시 참여자」 탭 머리글의 「추가」 버튼으로 이름만 넣어 임시 참여자를 만들 수 있습니다. 만든 사람은 목록에 「회의록 0개」로 바로 나타나고, 회의의 「참여자 추가」 후보에도 보입니다.

## 왜 필요한가

지금 임시 참여자는 회의 화면의 「참여자 추가」 창에서 이름을 쳐 「"이름" 추가」를 눌러야만 생기고, 만드는 순간 그 회의에 붙습니다. 설정 탭은 목록·이름 변경·연동·삭제만 있어서, 회의 전에 사람을 미리 세워 둘 수 없습니다.

## 하는 것

- [ ] 머리글 오른쪽에 「추가」 버튼(MCP 연결 탭의 「새 연결」과 같은 자리·크기). 멤버 누구에게나 보입니다
- [ ] 이름 하나만 받는 확인 창(`AlertDialog`). 30자 상한·글자 수 표시는 이름 변경 창과 같습니다
- [ ] 성공하면 워크스페이스 임시 참여자 쿼리를 다시 읽고 창을 닫습니다. 실패하면 창을 열어 둔 채 서버 문구를 입력 아래에 보입니다(전역 토스트는 끕니다)
- [ ] `openapi3.yml` 미러 갱신과 `pnpm orval`, MSW 목 DB·핸들러 추가

## 안 하는 것

* 회의 화면의 「참여자 추가」 창은 바꾸지 않습니다
* 이름 변경·연동·삭제 권한(ADMIN)은 그대로입니다

## 완료 기준

- [ ] 목 모드에서 「추가」 → 이름 입력 → 「추가」로 목록 인원이 하나 늘고 새 행이 「회의록 0개」로 보입니다
- [ ] 실패 응답이면 창이 닫히지 않고 서버 문구가 보입니다(`guests-settings.test.tsx`)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck` 통과

## 의존 관계

* 선행: <issue id="49c61180-0bfd-4e73-915d-89b710805106" label="APP-1457" href="https://linear.app/minswon/issue/APP-1457/회의-없이-임시-참여자를-만드는-워크스페이스-api" /> (서버 API). 서버가 배포되기 전에 `main`으로 올리면 버튼이 404를 받습니다
* 후속: 없음

설계: docs `projects/_미분류/APP-1457/spec.md`
```

### Linear 댓글 원문

#### 댓글 1ae6fade-af21-4a2e-81ef-ab26fe8b332a

```json
{
  "id": "1ae6fade-af21-4a2e-81ef-ab26fe8b332a",
  "attachments": [],
  "createdAt": "2026-10-27T05:57:25.921Z",
  "updatedAt": "2026-10-27T05:57:25.892Z",
  "parentId": "10f0f897-9443-4cef-a11f-e5dace1e863d",
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
운영 반영했습니다. server APP-1457 배포(리비전 `heymoa-server:148`)를 확인한 뒤 `dev`를 `origin/main`으로 fast-forward(`23b5412b..e038a640`, 이 커밋 하나)했고, Vercel 운영 배포가 완료됐습니다.
```

#### 댓글 10f0f897-9443-4cef-a11f-e5dace1e863d

```json
{
  "id": "10f0f897-9443-4cef-a11f-e5dace1e863d",
  "attachments": [],
  "createdAt": "2026-10-27T05:43:07.427Z",
  "updatedAt": "2026-10-27T05:43:07.368Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: 로컬 `dev` `e038a640` (`origin/dev` `23b5412b` 위 squash, push 안 함)

**된 것**
- 설정 → 임시 참여자 탭 머리글의 「추가」로 이름만 넣어 임시 참여자를 만들고, 목록에 「회의록 0개」로 섭니다 (목 모드 화면, `guests-settings.test.tsx`)
- 1440·1024에서 `getBoundingClientRect()`로 확인: 「추가」 버튼이 목록과 오른쪽 끝, 제목과 윗선이 맞고(1440 1138/134, 1024 930/96), 창 제목·설명은 한 줄입니다
- `pnpm test:run`·`lint`·`typecheck`·`build`·`test:e2e` 통과

**안 된 것**
- 운영에 안 나갔습니다. `origin/main`으로 올리지 않았고, server APP-1457 배포 뒤에 올립니다
- 실서버와의 왕복은 확인하지 않았습니다(목 모드)

**막히거나 우회한 것 (④)**
- 같은 워크트리에서 `pnpm build` 직후 e2e를 돌려 `.next`가 섞여 76건이 빈 화면으로 깨졌습니다. `.next`를 지우고 3100에 dev를 먼저 데운 뒤 다시 돌려 285 통과 · 4 실패였고, 실패한 파일만 `--workers=1`로 다시 돌려 56건 모두 통과했습니다. 병렬에서만 흔들린 곳: `agent-panel.spec.ts:132`, `meeting-review.spec.ts:147`(완료·실패 두 건), `skeleton-geometry.spec.ts:81`
- 메인 트리 `dev`에 남아 있던 커밋 안 된 실험 한 줄(`components/heymoa/landing/tokens.ts`의 `--tv-lav` 회색)은 버리고 `dev`를 최신으로 당겼습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 e2202004-ad65-4cae-98cb-6dccc393ce96

```json
{
  "id": "e2202004-ad65-4cae-98cb-6dccc393ce96",
  "attachments": [],
  "createdAt": "2026-10-27T05:09:47.950Z",
  "updatedAt": "2026-10-27T05:09:47.918Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수·설계 확정입니다. plan 없이 갔습니다(설정 탭 한 화면 안의 변경입니다).

- 설계: docs `projects/_미분류/APP-1457/spec.md` (server APP-1457과 같은 문서)
- 브랜치: `feature/app-1458-settings-guest-add` @ `2014104d` (로컬, `dev` 머지 전)
- 정한 것: 머리글 오른쪽 「추가」 버튼(MCP 연결 탭 「새 연결」과 같은 자리), 이름 하나만 받는 창, 실패 시 창을 닫지 않고 서버 문구 표시. 멤버 누구에게나 보입니다
- 확인한 것: `pnpm test:run`(3,305건)·`lint`·`typecheck` 통과, 목 모드 화면에서 「추가」로 만든 사람이 「회의록 0개」로 목록에 서는 것
- 남은 것: `pnpm build`·`pnpm test:e2e`는 `dev` 머지 전에 돌립니다. server(APP-1457)가 배포되기 전에는 `main`으로 올리지 않습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1458",
  "uuid": "30ab6f9c-f938-4081-98ef-010a66b8f770",
  "title": "설정 임시 참여자 탭의 추가 버튼과 이름 입력 창",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1458/설정-임시-참여자-탭의-추가-버튼과-이름-입력-창",
  "gitBranchName": "feature/app-1458-설정-임시-참여자-탭의-추가-버튼과",
  "createdAt": "2026-10-27T04:59:03.636Z",
  "updatedAt": "2026-10-27T05:57:25.892Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T05:43:06.058Z",
  "startedAt": "2026-10-27T04:59:03.730Z",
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
      "startedAt": "2026-10-27T04:59:03.636Z",
      "endedAt": "2026-10-27T05:43:06.077Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T05:43:06.077Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1457",
        "title": "회의 없이 임시 참여자를 만드는 워크스페이스 API"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

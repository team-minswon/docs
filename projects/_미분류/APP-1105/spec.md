# APP-1105 — 회의 종료 확인창이 우측 상단 닫기 버튼과 배경 클릭으로 닫히지 않고 참여자 1명 안내가 사실과 어긋납니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1105/회의-종료-확인창이-우측-상단-닫기-버튼과-배경-클릭으로-닫히지-않고-참여자-1명-안내가-사실과-어긋납니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

회의 종료 확인창(`components/notes/meeting-end-dialog.tsx`)은 `AlertDialog` 로 그려져 있습니다. Base UI 의 알림 대화상자는 배경을 눌러도 닫히지 않고 우측 상단 닫기(X) 버튼도 없습니다. 사용자가 확인창을 열었다가 빠져나가려면 하단 「닫기」를 찾아야 하고, 일반 대화상자와 달라 어색하다는 지적이 있었습니다(2026-10-15).

또 참여자가 1명일 때 안내가 「화자 수를 미리 알려 주지 못합니다」라고 말하는데, <issue id="cfc17a42-a388-425a-bc97-c6af1c22fee0" href="https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server">APP-1104</issue> 로 server 가 참여자 1명이어도 화자 수(`maxSpeakers=1`)를 화자 분리에 넘기게 됩니다. 이제 1명으로 종료하면 말한 사람이 1명으로 처리되므로, 여러 명이 말했다면 참여자를 지정해야 한다는 안내로 바꿔야 합니다.

## 하는 것

- [ ] 확인창을 공용 `Dialog`(`components/ui/dialog.tsx`)로 바꿔 우측 상단 닫기(X) 버튼과 배경 클릭·Esc 닫기를 둡니다
- [ ] 종료 요청이 떠 있는 동안(`isPending`·녹음 시작 중)에는 닫히지 않게 막습니다
- [ ] 참여자 1명 이하일 때 문구를 「참여자가 1명이라 말한 사람이 1명으로 처리됩니다. 여러 명이 말했다면 먼저 참여자를 지정해 주세요」로 바꿉니다. 0명이면 같은 취지로 「참여자가 없어 화자 수 없이 분리됩니다」입니다. 2명 이상 문구는 그대로입니다
- [ ] 버튼 구성(`닫기`·`참여자 지정하러 가기`·`회의 종료`)과 접근성 설명(`aria-describedby`) 안의 참여자 안내는 유지합니다

## 안 하는 것

* server 화자 수 규칙. <issue id="cfc17a42-a388-425a-bc97-c6af1c22fee0" href="https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server">APP-1104</issue> 에서 합니다
* 다른 확인창(삭제 등)의 알림 대화상자 전환. 되돌릴 수 없는 삭제는 알림 대화상자가 맞습니다

## 완료 기준

- [ ] 확인창에 닫기(X) 버튼이 있고 배경 클릭·Esc 로 닫힘 (`meeting-end-dialog.test.tsx`)
- [ ] 종료 요청 중에는 배경 클릭·X·Esc 로 닫히지 않음
- [ ] 참여자 1명·0명·2명 이상 문구가 각각 맞음
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: <issue id="cfc17a42-a388-425a-bc97-c6af1c22fee0" href="https://linear.app/minswon/issue/APP-1104/참여자-한-명으로-종료한-회의의-화자-분리가-화자-수-힌트-없이-돕니다-server">APP-1104</issue> (server, 화자 수 규칙. 이 문구는 그 배포와 같이 나가야 사실과 맞습니다)
* 후속: 없음
* 관련: <issue id="40af0dfd-4570-45a0-9158-a4e2c38bfcd1" href="https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내">APP-1098</issue>, <issue id="e5a52e56-26e7-428e-be0c-d77f2a0af18d" href="https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기">APP-1102</issue>
```

## 댓글 원문

### 댓글 2c1fb2bc-c6f1-457f-9156-868ebf975922

```json
{
  "id": "2c1fb2bc-c6f1-457f-9156-868ebf975922",
  "attachments": [],
  "createdAt": "2026-10-15T07:03:30.814Z",
  "updatedAt": "2026-10-15T07:03:30.760Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/eed1f89 (dev 로컬 squash → main ff) · Vercel 운영 배포 성공. 선행 APP-1104 는 운영에 먼저 배포됐습니다(`heymoa-server:104`).

**된 것**
- 회의 종료 확인창을 `AlertDialog` 에서 공용 `Dialog` 로 바꿨습니다. 우측 상단 X, 배경 클릭, Esc 로 닫힙니다. 하단 버튼은 `취소` · `참여자 지정하러 가기` · `회의 종료` 입니다(X 의 이름이 「닫기」라 이름이 겹치지 않게 취소로 바꿈).
- 종료 요청이나 녹음 시작이 진행 중이면 닫히지 않습니다. 이때 X 는 그리지 않고 취소는 잠급니다(배경·Esc 는 닫기 가드가 막음).
- 사이드 뷰에서 노트 시트 위에 열릴 때도 배경이 그려지도록 `DialogOverlay` 에 `forceRender` 를 줬습니다(안 주면 중첩 대화상자의 배경이 안 그려져 e2e 음영 테스트가 깨졌습니다). 다른 중첩 Dialog 에도 영향이 있고, 의도한 시각 변화입니다.
- 참여자 안내 문구: 1명은 「참여자가 1명이라 말한 사람이 1명으로 처리됩니다. 여러 명이 말했다면 먼저 참여자를 지정해 주세요…」, 0명은 「참여자가 없어 화자 수를 정하지 않고 나눕니다…」, 2명 이상은 기존 문구입니다. 1명 이하는 경고 톤입니다.
- 검증: vitest 2339 · lint · typecheck · build · e2e 97 통과. 확인창 테스트 12건(닫기 X·Esc·진행 중 잠금·문구·참여자 지정 이동 등), e2e 의 `alertdialog` 참조 3곳을 이름 있는 `dialog` 로 고쳤습니다.

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P3 진행 중에도 X·취소가 활성처럼 보임 → 채택(X 숨김·취소 잠금)
- P3 닫기 차단 테스트가 경로를 다 덮지 않음 → 일부만 반영(X·취소·Esc). 배경 클릭·녹음 시작 중·실패 후 재닫기는 미반영
- P3 음영 e2e 가 이중 음영·포커스 순환을 안 봄 → 미반영, 런타임 확인 남음

**안 된 것**
- 중첩 상태의 포커스 순환과 겹친 음영의 시각 확인은 하지 못했습니다(목 화면에서 모양만 확인).
- 실제 스크린리더 낭독은 확인하지 못했습니다.
- e2e 는 부하 때문에 간헐적으로 시간 초과가 났고(`새 노트` 버튼 대기 등) 다시 돌려 통과했습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1105",
  "uuid": "7b910b90-473c-48a3-b850-f80bba543f21",
  "title": "회의 종료 확인창이 우측 상단 닫기 버튼과 배경 클릭으로 닫히지 않고 참여자 1명 안내가 사실과 어긋납니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1105/회의-종료-확인창이-우측-상단-닫기-버튼과-배경-클릭으로-닫히지-않고-참여자-1명-안내가-사실과-어긋납니다",
  "gitBranchName": "feature/app-1105-회의-종료-확인창이-우측-상단-닫기-버튼과-배경",
  "createdAt": "2026-10-15T06:34:14.979Z",
  "updatedAt": "2026-10-15T07:03:25.046Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T07:03:24.783Z",
  "startedAt": "2026-10-15T06:34:15.061Z",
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
      "startedAt": "2026-10-15T06:34:14.979Z",
      "endedAt": "2026-10-15T07:03:25.006Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T07:03:25.006Z",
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
    "blockedBy": [
      {
        "id": "APP-1104",
        "title": "참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1098",
        "title": "회의 종료 확인창의 참여자 지정 안내"
      },
      {
        "id": "APP-1102",
        "title": "회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기"
      }
    ],
    "duplicateOf": null
  }
}
```

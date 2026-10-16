# APP-1098 — 회의 종료 확인창의 참여자 지정 안내

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

server 는 회의가 종료되는 순간의 노트 참여자 수를 화자 분리 잡에 고정하고(`CreateDiarizationJobOnMeetingEnd`), 2명 이상이면 pyannote 요청에 `maxSpeakers` 로 싣습니다(`DiarizationProperties.forMeeting`). 그래서 참여자는 **종료 전에** 지정돼 있어야 화자 분리에 반영되고, 종료 뒤에 추가하면 반영되지 않습니다.

지금 회의 종료 확인창(`components/notes/meeting-end-dialog.tsx`)은 이 사실을 알려 주지 않습니다. 종료를 확정하기 직전에 참여자 지정을 안내해, 사용자가 닫기로 돌아가 참여자를 채운 뒤 종료할 수 있게 합니다.

## 하는 것

- [ ] 회의 종료 확인창에 현재 참여자 수와 "말한 사람을 모두 참여자로 지정하면 화자 분리가 정확해진다"는 안내를 표시
- [ ] 버튼은 기존 그대로 `닫기`(취소)와 `회의 종료`(확인)

## 안 하는 것

* 확인창 안에서 참여자를 편집하는 기능. 닫기로 돌아가 기존 참여자 편집 UI 를 씁니다
* server 의 화자 수 힌트 규칙 변경. `maxSpeakers` 는 상한이라 실제보다 적게 지정하면 오히려 나빠지므로 안내 문구는 "모두"를 강조합니다

## 완료 기준

- [ ] 중지됨·기록 중 회의에서 종료를 누르면 확인창에 참여자 수와 안내가 보임 (`meeting-end-dialog.test.tsx`)
- [ ] `pnpm test:run && pnpm verify` 통과

우선순위는 사용자 요청 기능이고 장애가 아니라 3 Medium 으로 둡니다.

---

* 선행: 없음
* 후속: 없음
```

## 댓글 원문

### 댓글 89a83dec-c6f9-43b8-aa64-ad64e8f19308

```json
{
  "id": "89a83dec-c6f9-43b8-aa64-ad64e8f19308",
  "attachments": [],
  "createdAt": "2026-10-14T12:05:08.372Z",
  "updatedAt": "2026-10-14T12:05:08.338Z",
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
main 승격: https://github.com/team-minswon/heymoa-web/commit/64ac41a (APP-1099 와 함께 ff). 목 데이터 브라우저에서 확인창 모양과 「참여자 지정하러 가기」 → `view=full&tab=details` 이동을 확인했습니다.
```

### 댓글 3b50e835-71a7-4f7f-850d-d64310777fa5

```json
{
  "id": "3b50e835-71a7-4f7f-850d-d64310777fa5",
  "attachments": [],
  "createdAt": "2026-10-14T11:54:06.129Z",
  "updatedAt": "2026-10-14T11:54:06.093Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f003614 (dev, 로컬 squash)

**된 것**
- 회의 종료 확인창에 「참여자를 지정하셨나요? (현재 N명)」와 함께, 말한 사람보다 참여자가 적으면 화자가 합쳐질 수 있고 종료 뒤 추가한 참여자는 이번 화자 분리에 반영되지 않는다는 안내를 넣었습니다. 창의 `aria-describedby`가 가리키는 설명 안에 있어 스크린리더가 창을 열 때 읽습니다.
- 버튼은 `닫기` · `참여자 지정하러 가기` · `회의 종료`입니다. 가운데 버튼은 창을 닫고 정보 탭으로 보내며 side·full 뷰는 그대로 둡니다. 종료 요청 중에는 비활성입니다.
- 검증: `pnpm test:run`(2323) · `lint` · `typecheck` · `build` · `test:e2e`(95) 통과, `meeting-end-dialog.test.tsx`에 안내·이동·pending 차단 테스트를 더했습니다.

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 종료 pending 중 이동 가능 → 채택, 버튼 비활성
- P2 안내가 접근성 설명 밖 → 채택, `AlertDialogDescription` 안으로 이동
- P3 문구가 서버 동작보다 넓게 단정 → 채택, 문구 정정
- P3 부모 연결(note-panel → 정보 탭) 통합 테스트 없음 → 일부 채택. 대화상자 단위 테스트만 더했고, 탭 이동은 기존 `handleTabChange` 경로를 그대로 씁니다

**안 된 것**
- `main` 승격(운영 배포)은 하지 않았습니다. 사용자 확인 뒤 진행합니다.
- 브라우저에서 직접 눌러 보는 확인은 하지 않았습니다(e2e는 기존 시나리오만).

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1098",
  "uuid": "40af0dfd-4570-45a0-9158-a4e2c38bfcd1",
  "title": "회의 종료 확인창의 참여자 지정 안내",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내",
  "gitBranchName": "feature/app-1098-회의-종료-확인창의-참여자-지정-안내",
  "createdAt": "2026-10-14T11:43:18.571Z",
  "updatedAt": "2026-10-15T06:34:15.220Z",
  "archivedAt": null,
  "completedAt": "2026-10-14T11:53:59.787Z",
  "startedAt": "2026-10-14T11:43:26.816Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-14T11:43:18.571Z",
      "endedAt": "2026-10-14T11:43:26.832Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-14T11:43:26.832Z",
      "endedAt": "2026-10-14T11:53:59.809Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-14T11:53:59.809Z",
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
        "id": "APP-1099",
        "title": "회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다"
      },
      {
        "id": "APP-1105",
        "title": "회의 종료 확인창이 우측 상단 닫기 버튼과 배경 클릭으로 닫히지 않고 참여자 1명 안내가 사실과 어긋납니다"
      },
      {
        "id": "APP-1104",
        "title": "참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)"
      },
      {
        "id": "APP-1102",
        "title": "회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기"
      },
      {
        "id": "APP-1100",
        "title": "회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```

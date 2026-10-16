# APP-1106 — 참여자 선택창이 외부인을 추가할 수 있다는 것을 알려 주지 않습니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1106/참여자-선택창이-외부인을-추가할-수-있다는-것을-알려-주지-않습니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

참여자 선택창(`NoteParticipantsField`, 정보 탭의 「참여자 선택」)에는 이름·이메일 검색 입력만 보입니다. 계정이 없는 사람을 임시 참여자(외부인)로 그 자리에서 만드는 「＋ "이름" 추가」 버튼은 **사용자가 목록에 없는 이름을 치기 전에는 나타나지 않아서**, 목록에 외부인이 있어도 새 외부인을 추가할 수 있다는 것을 알 방법이 없습니다(2026-10-15 사용자 지적). 종료 확인창(<issue id="e5a52e56-26e7-428e-be0c-d77f2a0af18d" href="https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기">APP-1102</issue>)이 참여자 지정을 유도하는 만큼 이 발견성이 중요합니다.

## 하는 것

- [ ] 선택창이 열려 있고 입력이 비어 있을 때, 목록 아래에 「목록에 없는 사람은 이름을 입력해 외부인으로 추가할 수 있습니다」 안내를 항상 보입니다(후보 조회가 끝났고 실패가 없을 때만)
- [ ] 검색 입력의 placeholder 를 이름을 입력하면 된다는 것을 드러내게 바꿉니다
- [ ] 이름을 입력해 「＋ "이름" 추가」가 떴을 때 그 버튼이 계정 없이 외부인으로 추가된다는 보조 문구를 붙입니다. 버튼 이름(접근 이름)은 그대로 둡니다(기존 테스트·e2e 가 이 이름으로 집습니다)

## 안 하는 것

* 외부인 생성 규칙 변경(정확히 같은 이름이 있으면 안 뜨는 규칙, 후보를 다 못 읽었으면 못 만드는 규칙)
* 이메일 입력 추가. 이름 말고는 묻지 않습니다

## 완료 기준

- [ ] 선택창을 열면(입력 비어 있음) 외부인 추가 안내가 보이고, 입력하면 사라지며, 조회 중·실패 중에는 안 보임 (`note-participants-field.test.tsx`)
- [ ] 「＋ "이름" 추가」 버튼 아래 보조 문구가 보임
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="e5a52e56-26e7-428e-be0c-d77f2a0af18d" href="https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기">APP-1102</issue>
```

## 댓글 원문

### 댓글 c49ca91d-8731-41de-9126-ccf31e10d0b4

```json
{
  "id": "c49ca91d-8731-41de-9126-ccf31e10d0b4",
  "attachments": [],
  "createdAt": "2026-10-15T10:41:17.942Z",
  "updatedAt": "2026-10-15T10:41:17.859Z",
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
머지: f57425b (dev → main ff)

**된 것**
- 검색창 문구를 "이름으로 검색 또는 외부인 추가"로 바꿨고, 이름을 치면 추가 버튼 아래에 "계정 없이 이 회의의 외부인으로 추가됩니다."를 보여줍니다.
- 버튼 이름을 "참여자 선택"에서 "참여자 추가"로 바꿨습니다.
- 체크할 때마다 바로 저장합니다. 요청은 한 번에 하나만 나가고, 도는 동안 더 고르면 끝난 뒤 마지막 상태를 이어서 보냅니다. 409 충돌이 나면 남이 넣은 사람을 살린 채 다시 보냅니다.
- 열 때 이미 골라져 있던 사람이 위에 섭니다. 고르는 중에는 순서가 안 바뀝니다.
- 검증은 vitest 2341개, lint, typecheck, build, e2e 97개가 모두 통과했습니다.

**설계와 달라진 것**
- 원래 "닫을 때 한 번 저장"하던 방식을 바꿨고, 그에 맞춰 닫을 때 저장을 전제하던 테스트를 고쳤습니다. 저장이 도는 동안 트리거를 잠그던 동작도 없앴습니다.
- codex 리뷰에서 P1 하나(충돌 병합 결과가 대기 중인 선택에서 빠짐)와 P2 하나(화면 선택에 반영 안 됨)가 나왔고 둘 다 고쳤습니다. 회귀 테스트는 수정을 빼면 실패하는 것까지 확인했습니다. 3차 리뷰는 지적 없음입니다.

**안 된 것**
- 화면에서 눈으로 확인하는 스크린샷은 찍지 않았습니다. 팝업 폭(288px)에 새 문구가 한 줄에 들어가는지 육안 확인이 남았습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1106",
  "uuid": "8e58e86b-d739-47ab-8f38-d9acf90a2a80",
  "title": "참여자 선택창이 외부인을 추가할 수 있다는 것을 알려 주지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1106/참여자-선택창이-외부인을-추가할-수-있다는-것을-알려-주지-않습니다",
  "gitBranchName": "feature/app-1106-참여자-선택창이-외부인을-추가할-수-있다는-것을",
  "createdAt": "2026-10-15T10:09:42.992Z",
  "updatedAt": "2026-10-16T03:32:44.305Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T10:41:19.222Z",
  "startedAt": "2026-10-15T10:09:43.118Z",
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
      "startedAt": "2026-10-15T10:09:42.992Z",
      "endedAt": "2026-10-15T10:41:19.247Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T10:41:19.247Z",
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
      },
      {
        "id": "APP-1117",
        "title": "에이전트 빈 대화 화면이 무엇을 할 수 있는지 알려 주지 못하고 제안이 아래쪽에 치우쳐 있습니다"
      },
      {
        "id": "APP-1110",
        "title": "참여자 추가 팝업에서 멤버·외부인 관리 설정으로 바로 갈 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

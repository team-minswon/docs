# APP-1102 — 회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="40af0dfd-4570-45a0-9158-a4e2c38bfcd1" href="https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내">APP-1098</issue> 에서 회의 종료 확인창에 참여자 수와 안내 문구를 넣고 「참여자 지정하러 가기」로 정보 탭에 보냈습니다. 사용해 보니 두 가지가 아쉽습니다.

* 확인창이 참여자 **수**만 말하고 **누가** 들어 있는지는 보여 주지 않아, 사용자가 확인창 안에서 빠진 사람이 있는지 판단하지 못합니다.
* 「참여자 지정하러 가기」가 정보 탭만 열어 주기 때문에, 사용자가 그 탭에서 「참여자 선택」 버튼을 다시 찾아 눌러야 합니다.

server 는 회의가 종료되는 순간의 참여자 수를 화자 분리의 최대 화자 수(`maxSpeakers`)로 씁니다. 참여자가 실제 발화자보다 적으면 화자가 합쳐지고, 종료 뒤에 추가한 참여자는 이번 화자 분리에 반영되지 않습니다. 그래서 종료 직전에 이 정보를 이해하기 쉽게 보여 주는 것이 중요합니다.

## 하는 것

- [ ] 확인창에 현재 참여자를 아바타와 이름으로 보여 줍니다. 많으면 줄바꿈하고 `NoteParticipantAvatars` 와 같은 아바타를 씁니다
- [ ] 참여자가 1명 이하이면 안내를 경고 톤으로 바꿉니다(server 는 2명 미만이면 화자 수 힌트를 보내지 않습니다)
- [ ] 「참여자 지정하러 가기」를 누르면 정보 탭으로 이동하면서 **참여자 선택창이 열린 상태**로 보여 줍니다. view(side·full)는 지금처럼 유지합니다
- [ ] 열림 요청은 한 번만 소비합니다. 탭을 오가거나 새로고침해도 다시 열리지 않습니다

## 안 하는 것

* 확인창 안에서 참여자를 직접 편집하는 것. 정보 탭의 기존 선택창을 씁니다
* server 의 화자 수 힌트 규칙 변경

## 완료 기준

- [ ] 확인창이 참여자 이름·아바타를 보이고, 1명 이하일 때 경고 톤이 됨 (`meeting-end-dialog.test.tsx`)
- [ ] 「참여자 지정하러 가기」 뒤 정보 탭에서 선택창이 열려 있음 (vitest 또는 e2e), 다시 마운트하면 열리지 않음
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

우선순위는 기능이 막히지는 않는 개선이라 3 Medium 입니다.

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="40af0dfd-4570-45a0-9158-a4e2c38bfcd1" href="https://linear.app/minswon/issue/APP-1098/회의-종료-확인창의-참여자-지정-안내">APP-1098</issue>
```

## 댓글 원문

### 댓글 1f44c6c7-e5ae-4393-9a32-8fc1dc0a6e33

```json
{
  "id": "1f44c6c7-e5ae-4393-9a32-8fc1dc0a6e33",
  "attachments": [],
  "createdAt": "2026-10-15T06:05:26.788Z",
  "updatedAt": "2026-10-15T06:05:26.716Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/13bdaa5 (dev 로컬 squash → main ff)

**된 것**
- 종료 확인창이 현재 참여자를 아바타와 이름 칩으로 보입니다. 참여자가 2명 미만이면 경고 톤(`--el-warning-strong`)으로 「화자 수를 미리 알려 주지 못합니다. 여러 명이 말했다면 참여자를 지정하면 화자 분리가 더 정확해집니다」를 보입니다. 2명 이상이면 「말한 사람이 모두 들어 있나요?…」입니다. 전부 접근성 설명(`aria-describedby`) 안에 있습니다.
- 「참여자 지정하러 가기」가 창을 닫고 정보 탭으로 이동하며 참여자 선택창을 엽니다. view(side·full)는 그대로입니다. 목 데이터 브라우저에서 확인했습니다(`view=full&tab=details`, 선택창 7명 후보, 검색 입력에 포커스).
- 열림 요청은 노트와 도착 여부를 함께 들어 한 번만 소비합니다. 탭을 직접 고르거나, 도착 뒤 바깥 경로로 탭을 떠나거나, 닿기 전에 노트가 바뀌면 버립니다. 저장 중이라 트리거가 잠겨 못 열면 요청을 거두지 않고 풀린 뒤 엽니다.
- 검증: vitest 2339 · lint · typecheck · build · e2e 97 통과(APP-1101 과 합친 `dev` 에서). 테스트: 확인창 칩·경고, 필드 자동 열림 4건(열림·요청 없음·재렌더 후 안 열림·저장 중 지연), 패널 3건(요청·거둠, 탭 이탈, 노트 변경).

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 저장 중 요청 소비 → 채택, 열렸을 때만 거둠
- P2 요청이 다른 노트로 넘어감 → 채택, 노트·도착 여부로 묶음
- P3 테스트 공백 → 채택, 위 테스트 추가
- 미확인으로 남긴 것: 확인창이 닫히는 애니메이션과 선택창 열림의 포커스 충돌(목 환경에서는 문제 없음), 많은 참여자 명단의 스크린리더 초기 낭독 길이

**안 된 것**
- 실제 스크린리더 읽힘은 확인하지 못했습니다.
- 운영 데이터로 직접 눌러 보지는 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1102",
  "uuid": "e5a52e56-26e7-428e-be0c-d77f2a0af18d",
  "title": "회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1102/회의-종료-확인창의-참여자-표시와-참여자-지정하러-가기의-선택창-바로-열기",
  "gitBranchName": "feature/app-1102-회의-종료-확인창의-참여자-표시와-「참여자-지정하러",
  "createdAt": "2026-10-15T05:42:21.787Z",
  "updatedAt": "2026-10-15T10:09:43.371Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:05:21.261Z",
  "startedAt": "2026-10-15T05:42:42.343Z",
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
      "startedAt": "2026-10-15T05:42:21.787Z",
      "endedAt": "2026-10-15T05:42:42.356Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T05:42:42.356Z",
      "endedAt": "2026-10-15T06:05:21.272Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:05:21.272Z",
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
        "id": "APP-1098",
        "title": "회의 종료 확인창의 참여자 지정 안내"
      },
      {
        "id": "APP-1106",
        "title": "참여자 선택창이 외부인을 추가할 수 있다는 것을 알려 주지 않습니다"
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
        "id": "APP-1101",
        "title": "마우스로 쓰는 중에도 「본문으로 건너뛰기」가 화면 왼쪽 위에 떠서 가립니다"
      }
    ],
    "duplicateOf": null
  }
}
```

# 임시 참여자를 설정의 별도 탭으로 나누고 참여자 추가 팝업의 관리 줄을 아래에 고정한다

- 이슈: [APP-1185](https://linear.app/minswon/issue/APP-1185) — 선행 구현 [APP-495](https://linear.app/minswon/issue/APP-495)(설정 멤버 화면의 임시 참여자 관리)
- 프로젝트: [PRO-41 화자 지정의 대상과 범위](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

설정의 멤버 탭 아래에 임시 참여자 목록이 붙어 있어 멤버와 섞여 읽힌다. 참여자 추가 팝업의 「멤버·외부인 관리」는 맨 위에 있어 목록을 스크롤하면 보이지 않고, 이름도 실제로 가는 곳(임시 참여자)과 맞지 않는다.

## 이렇게 만든다

- 설정의 워크스페이스 그룹에 「임시 참여자」 탭을 멤버 아래에 둔다. 임시 참여자 목록을 그 탭으로 옮기고 멤버 탭에는 멤버 · 초대 · 나가기만 남긴다. 목록은 전원이 보고 연동 · 삭제만 ADMIN 이다(APP-495 의 규칙 그대로).
- 참여자 추가 팝업의 관리 줄은 이름을 「임시 참여자 관리」로 바꾸고 **목록 밖 맨 아래에 고정한다.** 목록(`ComboboxList`)만 스크롤되고 이 줄은 그 밖이라 스크롤해도 남는다. 누르면 팝업을 닫고 설정의 임시 참여자 탭을 연다.
- 시작하기 체크리스트의 「팀원 초대하기」는 멤버 탭 그대로다.

## 시험

- 설정 대화상자의 탭 전환, 팝업의 관리 줄 위치 · 이름 · 이동 대상, 임시 참여자 연동 e2e 를 새 위치로 고쳤다.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1185/임시-참여자가-설정-멤버-탭에-섞여-있고-참여자-추가-팝업의-관리-줄이-맨-위에-있어-스크롤하면-사라집니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

설정의 멤버 탭 아래에 임시 참여자 목록이 붙어 있어 멤버와 섞여 읽힙니다. 참여자 추가 팝업의 「멤버·외부인 관리」는 맨 위에 있어 목록을 스크롤하면 보이지 않고, 이름도 실제 가는 곳(임시 참여자)과 맞지 않습니다.

## 할 일

* 설정에 「임시 참여자」 탭을 멤버 아래에 두고 임시 참여자 목록을 그리로 옮깁니다(멤버 탭에는 멤버·초대·나가기만)
* 참여자 추가 팝업의 관리 줄을 「임시 참여자 관리」로 바꾸고 목록 밖 맨 아래에 고정합니다. 누르면 설정의 임시 참여자 탭을 엽니다
* 관련 시험과 e2e 를 새 위치에 맞춥니다

## 하는 일 아닌 것

임시 참여자 목록·연동·삭제 동작 변경, 시작하기 체크리스트의 「팀원 초대하기」 링크(멤버 탭 그대로)
```

### Linear 댓글 원문

#### 댓글 25065bb9-62cc-41a8-a8b3-63d70b1d6067

```json
{
  "id": "25065bb9-62cc-41a8-a8b3-63d70b1d6067",
  "attachments": [],
  "createdAt": "2026-10-18T07:30:51.572Z",
  "updatedAt": "2026-10-18T07:30:51.507Z",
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
머지: dev 에 반영, main ff 로 배포(32a08a77). **커밋 제목에 번호를 APP-1184 로 잘못 적었습니다**(실제 이슈는 APP-1185). 이미 main 에 올라가 이력은 고치지 않았습니다 — 이 이슈의 커밋은 32a08a77 입니다.

**된 것**
- 설정에 「임시 참여자」 탭을 멤버 아래에 두고 목록을 옮겼습니다(멤버 탭은 멤버·초대·나가기만)
- 참여자 추가 팝업의 관리 줄을 「임시 참여자 관리」로 바꾸고 목록 밖 맨 아래에 고정했습니다. 누르면 설정의 임시 참여자 탭이 열립니다
- 시험·e2e 를 새 위치에 맞췄고 vitest 2540·lint·typecheck·build 통과, e2e 는 기존 실패 1건 외 통과. 팝업은 목 화면 스크린샷으로 확인

**안 된 것**
- e2e `smoke.spec.ts` 「assigns a workspace member who is not yet a participant…」 1건은 이미 실패하던 것

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1185",
  "uuid": "21ed10fe-f3d5-4684-9cc4-c4dd4ba48d27",
  "title": "임시 참여자가 설정 멤버 탭에 섞여 있고 참여자 추가 팝업의 관리 줄이 맨 위에 있어 스크롤하면 사라집니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1185/임시-참여자가-설정-멤버-탭에-섞여-있고-참여자-추가-팝업의-관리-줄이-맨-위에-있어-스크롤하면-사라집니다",
  "gitBranchName": "feature/app-1185-임시-참여자가-설정-멤버-탭에-섞여-있고-참여자-추가",
  "createdAt": "2026-10-18T07:30:39.027Z",
  "updatedAt": "2026-10-18T07:42:49.889Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T07:30:53.831Z",
  "startedAt": "2026-10-18T07:30:39.183Z",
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
      "startedAt": "2026-10-18T07:30:39.027Z",
      "endedAt": "2026-10-18T07:30:53.851Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T07:30:53.851Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-41] 화자 지정의 대상과 범위",
  "projectId": "16be3760-7c07-45f3-8dbf-a46f6445f8ad",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1184",
        "title": "검토 완료 시 기존 할 일 변경의 일괄 적용"
      }
    ],
    "duplicateOf": null
  }
}
```

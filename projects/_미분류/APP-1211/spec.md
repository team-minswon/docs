# APP-1211 — 설정 창과 탭이 주소에 남지 않아 뒤로 가기·새로고침·링크 공유로 같은 화면에 돌아올 수 없습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1211/설정-창과-탭이-주소에-남지-않아-뒤로-가기새로고침링크-공유로-같은-화면에-돌아올-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

설정 창(워크스페이스·계정)과 그 탭은 셸의 로컬 상태(`workspace-app-shell.tsx` 의 `settingsSection`)라 뒤로 가기로 닫히지 않고, 새로고침하면 사라지며, 「멤버 탭」 같은 주소를 줄 수 없습니다.

## 할 일

* `?settings=<section>` 으로 주소에 남깁니다. 같은 화면 상태라 라우터가 아니라 `history.pushState/replaceState`(rule architecture). 열기 = push, 탭 바꾸기 = replace(뒤로 가기 한 번에 창이 닫힘), 닫기 = 그 항목 제거
* 지금 창을 여는 자리를 모두 같은 길로: 온보딩 체크리스트(members), 채팅 시작 카드(integrations), 참석자 필드(guests), 연동 OAuth 복귀(`provider`·`status` 쿼리 → integrations), 사이드바·워크스페이스 메뉴. 딥링크로 들어오면 창이 열린 채 시작
* 이미 쓰는 쿼리(`newMeeting`, `provider`, `status`, 노트 `view`·`tab`)와 충돌하지 않게. 권한 없는 탭·없는 값은 기본 탭으로
* 단위·e2e(뒤로 가기로 닫힘, 새로고침 유지, 딥링크)

## 선행

멤버 표시 이름(pro-41)·용어 사전 탭(PRO-61 web)이 `settings-dialog.tsx` 를 고치는 중이라 그 둘이 dev 에 들어간 뒤 착수합니다.
```

### Linear 댓글 원문

#### 댓글 c001555b-8a01-499e-8be2-fee23052e5e6

```json
{
  "id": "c001555b-8a01-499e-8be2-fee23052e5e6",
  "attachments": [],
  "createdAt": "2026-10-18T11:11:39.578Z",
  "updatedAt": "2026-10-18T11:11:39.518Z",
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
## 완료 (main 62e47388)

**된 것**
- `?settings=<section>`: 열기 = pushState, 탭 변경 = replaceState, 닫기 = push 로 연 창이면 `history.back()`, 딥링크·새로고침·OAuth 복귀로 열린 창이면 쿼리만 replace 로 제거. 다른 쿼리·해시는 그대로 병합.
- 열기 자리는 이미 전부 셸 컨텍스트의 `openSettings` 한 길(사이드바 계정·워크스페이스 메뉴, 온보딩 members, 채팅 카드 integrations, 참석자 guests, 프로젝트 용어 사전 terms) — 호출부는 그대로 두고 셸 안쪽만 URL 기반으로 바꿈. OAuth 복귀는 `router.replace`(RSC 왕복) 대신 `history.replaceState` 한 번으로 `?settings=integrations` 로 치환.
- 모르는 값은 기본 탭(워크스페이스 일반)으로 열고 주소를 고침. 첫 커밋 뒤에만 열어 hydration 불일치 없음.
- 시험: vitest 2628 통과, e2e `settings-url.spec.ts` 3건 + workspace-navigation·member-rename·term-dictionary·deep-links 통과, lint·typecheck·build 통과.

**설계와 달라진 것**
- 노트 전체 화면 `covered` 시 창을 닫는 별도 로직은 불필요해져 제거: 창이 주소에서 파생되므로 노트 주소로 가면 `settings` 가 없어 저절로 닫힘. 전체 화면 노트 안 「임시 참여자 관리」는 계속 열림.
- 권한으로 숨겨진 탭은 현재 없어 모르는 값만 처리.

**안 된 것**
- codex 리뷰는 지시로 생략. 새로고침 뒤 뒤로 가기는 Next 가 `_rsc` 1회를 보냄(Next 동작, 새로고침 없이는 0건). smoke 2건 실패(`assigns a workspace member…`는 기존, `clears the note row spinner…`는 에이전트 안내 카드가 클릭을 가리는 기존 문제로 무관).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1211",
  "uuid": "decc7f36-3520-436f-ab78-de63a7b3621d",
  "title": "설정 창과 탭이 주소에 남지 않아 뒤로 가기·새로고침·링크 공유로 같은 화면에 돌아올 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1211/설정-창과-탭이-주소에-남지-않아-뒤로-가기새로고침링크-공유로-같은-화면에-돌아올-수-없습니다",
  "gitBranchName": "feature/app-1211-설정-창과-탭이-주소에-남지-않아-뒤로",
  "createdAt": "2026-10-18T09:03:14.020Z",
  "updatedAt": "2026-10-18T11:11:41.030Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T11:11:40.995Z",
  "startedAt": "2026-10-18T10:48:59.587Z",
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
      "startedAt": "2026-10-18T09:03:14.020Z",
      "endedAt": "2026-10-18T10:48:59.597Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T10:48:59.597Z",
      "endedAt": "2026-10-18T11:11:41.017Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T11:11:41.017Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

# 기본 프로젝트가 생긴 만큼 체크리스트 · 도움말 · 목을 맞춘다

- 이슈: [APP-1183](https://linear.app/minswon/issue/APP-1183)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 선행: APP-1179

## 무엇이 문제인가

서버가 워크스페이스마다 「일반」 프로젝트를 만들게 되어 새 사용자는 프로젝트가 이미 있다. 그런데 시작하기 체크리스트의 첫 단계가 「프로젝트 만들기」라 시작부터 끝난 단계로 보이고, 사용 가이드는 프로젝트부터 만들라고 안내한다. 목 서버도 워크스페이스를 만들 때 프로젝트를 만들지 않아 실제와 달랐다.

## 이렇게 만든다

- 체크리스트에서 「프로젝트 만들기」 단계를 뺀다. 필수 단계는 3개에서 2개(첫 회의 기록 · 요약 검토 완료)가 되고 초대는 선택이다. 저장된 옛 `project` 완료 표시는 읽을 때 알려진 단계만 남기는 필터가 걸러 낸다.
- 사용 가이드는 「일반」 프로젝트가 기본이고 나누고 싶으면 사이드바 「+」로 더 만든다고 안내한다.
- 목의 `createWorkspace` 가 「일반」 프로젝트를 함께 만든다. `DESIGN.md` 의 빈 상태 표에는 새 워크스페이스가 프로젝트 0 상태가 아니라는 것을 적었다.
- **프로젝트 0 빈 상태와 「첫 프로젝트 만들기」 흐름은 그대로 둔다.** 이미 프로젝트가 없는 기존 워크스페이스가 이 화면을 받는다.

## 시험

- 체크리스트 진행 계산 · 컴포넌트 시험을 필수 2단계로 고쳤다. 프로젝트 0 e2e 는 따로 심어 둔 빈 워크스페이스를 쓰므로 그대로 통과한다.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1183/기본-프로젝트가-생겨도-시작하기-체크리스트와-도움말이-프로젝트-만들기를-첫-단계로-안내합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

서버가 워크스페이스마다 「일반」 프로젝트를 만들게 되어(<issue id="05c5038b-b6e1-47a6-bfbe-e1ec52c167ac" href="https://linear.app/minswon/issue/APP-1179/가입하거나-워크스페이스를-만들어도-프로젝트가-없어-회의를-만들기-전에-프로젝트부터-만들어야-합니다">APP-1179</issue>) 새 사용자는 프로젝트가 이미 있습니다. 그런데 시작하기 체크리스트의 첫 단계가 「프로젝트 만들기」라 시작부터 끝난 단계로 보이고, 사용 가이드는 프로젝트부터 만들라고 안내합니다. 목 서버도 워크스페이스를 만들 때 프로젝트를 안 만들어 실제와 다릅니다.

## 할 일

* 체크리스트에서 「프로젝트 만들기」 단계를 뺍니다(저장된 옛 `project` 완료 표시는 읽을 때 무시됨)
* 사용 가이드 문구를 「일반」 프로젝트가 기본이고 더 만들 수 있다는 안내로 바꿉니다
* 목의 `createWorkspace` 가 「일반」 프로젝트를 함께 만들게 합니다. DESIGN.md 의 빈 상태 표에 새 워크스페이스는 해당 없음을 적습니다

## 하는 일 아닌 것

프로젝트 0 빈 상태 화면과 「첫 프로젝트 만들기」 흐름은 그대로 둡니다 — 이미 프로젝트가 없는 기존 워크스페이스가 받습니다.
```

### Linear 댓글 원문

#### 댓글 7f70ce3a-77fb-4f5b-8345-f59195ec7297

```json
{
  "id": "7f70ce3a-77fb-4f5b-8345-f59195ec7297",
  "attachments": [],
  "createdAt": "2026-10-18T07:11:18.110Z",
  "updatedAt": "2026-10-18T07:11:18.098Z",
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
머지: dev 에 반영, main ff 로 배포(e821fde1).

**된 것**
- 시작하기 체크리스트에서 「프로젝트 만들기」 단계를 뺐습니다(필수 3 → 2). 저장된 옛 `project` 완료 표시는 읽을 때 걸러집니다
- 사용 가이드를 「일반」 프로젝트가 기본이고 더 만들 수 있다는 문구로 바꿨습니다
- 목의 `createWorkspace` 가 「일반」 프로젝트를 함께 만듭니다. DESIGN.md 빈 상태 표에 새 워크스페이스는 해당 없음을 적었습니다
- vitest 2540·lint·typecheck·build 통과, e2e 110 통과

**안 된 것**
- e2e `smoke.spec.ts` 「assigns a workspace member who is not yet a participant…」 1건은 dev 에서도 이미 실패(무관)
- 이미 프로젝트가 없는 기존 워크스페이스는 서버가 채우지 않아 프로젝트 0 빈 상태가 남습니다(그 화면은 그대로 둠)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1183",
  "uuid": "f29a9618-4b72-4862-beae-be0736a14f6b",
  "title": "기본 프로젝트가 생겨도 시작하기 체크리스트와 도움말이 「프로젝트 만들기」를 첫 단계로 안내합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1183/기본-프로젝트가-생겨도-시작하기-체크리스트와-도움말이-프로젝트-만들기를-첫-단계로-안내합니다",
  "gitBranchName": "feature/app-1183-기본-프로젝트가-생겨도-시작하기-체크리스트와-도움말이",
  "createdAt": "2026-10-18T07:11:09.772Z",
  "updatedAt": "2026-10-18T07:42:45.363Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T07:11:19.381Z",
  "startedAt": "2026-10-18T07:11:09.895Z",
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
      "startedAt": "2026-10-18T07:11:09.772Z",
      "endedAt": "2026-10-18T07:11:19.399Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T07:11:19.399Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1179",
        "title": "가입하거나 워크스페이스를 만들어도 프로젝트가 없어 회의를 만들기 전에 프로젝트부터 만들어야 합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

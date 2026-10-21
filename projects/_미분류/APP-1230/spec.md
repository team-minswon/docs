# APP-1230 — smoke 시험 「참여자 아닌 멤버를 화자로 고른다」가 검색 없이 후보를 찾다 실패합니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1230/smoke-시험-참여자-아닌-멤버를-화자로-고른다가-검색-없이-후보를-찾다-실패합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

`e2e/smoke.spec.ts` 의 「assigns a workspace member who is not yet a participant and checks them in」이 dev 에서 실패합니다. 화자 지정 목록을 열면 이 회의 참여자만 보이고 한지원([jiwon@heymoa.com](<mailto:jiwon@heymoa.com>))이 없어 option 을 30초 기다리다 끝납니다.

## 원인(조사 중 확정)

제품 회귀가 아니라 시험이 낡았습니다. <issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다">APP-1163</issue>(bde09d3f)이 의도적으로 「화자 후보 기본 목록은 이 회의 참여자만, 비참여 멤버는 검색해야 보임」으로 바꿨는데 이 e2e 는 검색 없이 열자마자 찾습니다.

## 할 일

* e2e 에서 이름을 검색한 뒤 고르도록 고치고, 검색 전에는 안 보인다는 점도 확인
* 단위 시험으로 「비참여 멤버는 검색 전엔 숨고 검색하면 후보」를 고정
```

### Linear 댓글 원문

#### 댓글 8350f742-d276-44c4-8a9b-01a51cea0bf0

```json
{
  "id": "8350f742-d276-44c4-8a9b-01a51cea0bf0",
  "attachments": [],
  "createdAt": "2026-10-18T11:57:37.563Z",
  "updatedAt": "2026-10-18T11:57:37.524Z",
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
머지: dev/main 4d9fdaaa

**원인**
- 제품 회귀가 아니라 시험이 낡았습니다. 처음 깨진 커밋은 bde09d3f(APP-1163, 10-17)입니다. 「화자 후보 기본 목록은 이 회의 참여자만, 비참여 멤버는 검색해야 보임」으로 의도해서 바꿨는데(note-archive 의 `searchOnly`), e2e 는 검색 없이 목록을 열자마자 한지원을 찾았습니다.

**된 것**
- e2e 가 검색 전에는 안 보임을 확인하고 이름을 친 뒤 고르도록 수정, 통과
- speaker-assign-menu 단위 시험에 「비참여 멤버는 검색 전 숨고 검색하면 후보」 추가
- test:run 2651 통과, lint 오류 0, typecheck, build, e2e smoke·workspace-navigation 63건 통과
- 4100 목 서버에서 검색 전·후 화면 확인

**안 된 것**
- 없습니다. 참고: 목 시드에 한지원 멤버와 같은 이름의 임시 참여자(외부)가 둘 다 있어 검색하면 두 줄이 뜹니다(시험 데이터 특성, 손대지 않음).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1230",
  "uuid": "83e5f780-a360-4be4-b9c4-287ee1f9992c",
  "title": "smoke 시험 「참여자 아닌 멤버를 화자로 고른다」가 검색 없이 후보를 찾다 실패합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1230/smoke-시험-참여자-아닌-멤버를-화자로-고른다가-검색-없이-후보를-찾다-실패합니다",
  "gitBranchName": "feature/app-1230-smoke-시험-「참여자-아닌-멤버를-화자로-고른다」가-검색",
  "createdAt": "2026-10-18T11:54:36.273Z",
  "updatedAt": "2026-10-18T11:57:39.037Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T11:57:38.991Z",
  "startedAt": "2026-10-18T11:54:36.373Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T11:54:36.273Z",
      "endedAt": "2026-10-18T11:57:39.030Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T11:57:39.030Z",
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
        "id": "APP-1163",
        "title": "화자 패널에서 그 사람의 다음 발화로 차례로 이동해 누구인지 알아보고 지정하게 합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

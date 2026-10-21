# APP-1215 — 「더 보기」 버튼이 누르면 폭이 바뀌고 무엇을 하는 버튼인지 안 읽힙니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1215/더-보기-버튼이-누르면-폭이-바뀌고-무엇을-하는-버튼인지-안-읽힙니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

노트 목록의 「이전 기록 더 보기」 등 목록 끝 「더 보기」 버튼이 밋밋하고, 누르면 문구가 「불러오는 중」으로 바뀌며 폭이 달라집니다. 사용자 요청: 아래 화살표가 가볍게 움직이고, 누르면 스피너로 바뀌는 느낌. 비슷한 버튼도 같이.

## 할 일

* 「더 불러오기」 버튼을 공용 `LoadMoreButton` 하나로 통일(문구 + `ChevronDown`, hover/focus 때 화살표 2px 내려감, 로딩 때 화살표 자리에 spinner·같은 폭·비활성, 스크린리더 문구)
* 이어 붙은 항목은 짧은 fade 로 들어옴, `prefers-reduced-motion` 존중
* 대상: 노트 목록 · 할 일 · 이전 대화 · 알림 · 에이전트 사용 내역. 임시 참여자 설정은 <issue id="5286573f-c896-4ff4-ab7d-4398316a660e" href="https://linear.app/minswon/issue/APP-1210/임시-참여자-이름을-고치면-행이-찌그러지고-연동-후보에-얼굴이-없습니다">APP-1210</issue> 이 같은 파일을 크게 고치는 중이라 제외

<issue id="446a2152-b01e-4e68-94c3-095e7b22758b" href="https://linear.app/minswon/issue/APP-1212/할-일-필터를-바꿀-때-화면이-버벅이고-빈-상태가-스칩니다">APP-1212</issue> 와 같은 로딩 경험 작업입니다.
```

### Linear 댓글 원문

#### 댓글 4c10f534-4c08-4b2e-977d-6821045d9bb4

```json
{
  "id": "4c10f534-4c08-4b2e-977d-6821045d9bb4",
  "attachments": [],
  "createdAt": "2026-10-18T09:51:51.069Z",
  "updatedAt": "2026-10-18T09:51:51.007Z",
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
머지: dev·main `dd39cad9`

**된 것**
- 공용 `components/ui/load-more-button.tsx` 하나로 통일했습니다. 적용한 곳: 노트 목록 「이전 기록 더 보기」, 할 일, 이전 대화, 알림, 에이전트 사용 내역.
- 문구 + `ChevronDown` 구성입니다. 가리키거나 포커스하면 화살표가 2px 내려가고(200ms ease-out), 떠나면 돌아옵니다. 반복 bounce 는 넣지 않았습니다. 목록 끝에 늘 떠 있는 버튼이 혼자 움직이면 시선을 끌기 때문입니다. `prefers-reduced-motion` 이면 화살표가 움직이지 않습니다.
- 누르면 화살표 자리만 spinner 로 바뀝니다. 폭·높이는 125.3×28 로 같고(실측), 버튼은 비활성·`aria-busy` 가 되며 `role=status` 로 「이전 기록 불러오는 중」 등을 알립니다. 전에는 문구가 「불러오는 중」으로 바뀌어 폭이 달라졌습니다.
- 「더 보기」로 붙은 노트만 200ms fade 로 들어옵니다(실측 12개 중 새 6개). 폴링으로 바뀐 목록, 더 보기 도중 범위를 바꾼 목록은 움직이지 않습니다.
- 모두 불러오면 버튼이 사라집니다. 기존 동작 그대로이고, 노트 머리글에 이미 「N개의 회의 기록」이 있어 「모두 봤어요」는 넣지 않았습니다.
- 캡처: 기본·hover·로딩·도착·완료 (`scratchpad/filter-loading/more-*.png`)

**안 된 것**
- 임시 참여자 「더 보기」는 APP-1210 이 같은 파일을 크게 고친 직후라 바꾸지 않았습니다.
- 승인 카드의 「N건 더 보기」는 불러오기가 아니라 펼치기(`details`)라 대상에서 뺐습니다.
- 움직임 줄이기 설정에서도 spinner 는 돕니다. 진행 표시라 다른 `Button loading` 과 같게 두었습니다.

**설계와 달라진 것**: 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1215",
  "uuid": "3451354d-aabb-4afa-a7fa-627ca08950b5",
  "title": "「더 보기」 버튼이 누르면 폭이 바뀌고 무엇을 하는 버튼인지 안 읽힙니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1215/더-보기-버튼이-누르면-폭이-바뀌고-무엇을-하는-버튼인지-안-읽힙니다",
  "gitBranchName": "feature/app-1215-「더-보기」-버튼이-누르면-폭이-바뀌고-무엇을-하는",
  "createdAt": "2026-10-18T09:33:46.805Z",
  "updatedAt": "2026-10-18T09:51:57.093Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:51:56.997Z",
  "startedAt": "2026-10-18T09:33:46.864Z",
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
      "startedAt": "2026-10-18T09:33:46.805Z",
      "endedAt": "2026-10-18T09:51:57.086Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:51:57.086Z",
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
        "id": "APP-1212",
        "title": "할 일 필터를 바꿀 때 화면이 버벅이고 빈 상태가 스칩니다"
      },
      {
        "id": "APP-1210",
        "title": "임시 참여자 이름을 고치면 행이 찌그러지고 연동 후보에 얼굴이 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

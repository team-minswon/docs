# APP-1591 — 기한 칸의 날짜 고르기를 shadcn 달력으로 바꾼다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1591/기한-칸의-날짜-고르기를-shadcn-달력으로-바꾼다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

기한 칸(`components/heymoa/due-cell.tsx`)은 숨긴 `<input type="date">` 를 `showPicker()` 로 열어 브라우저 기본 달력을 씁니다. 브라우저·운영체제마다 모양이 다르고 디자인 시스템과 따로 놉니다.

## 할 일

* shadcn Calendar·Popover 컴포넌트와 `react-day-picker` 를 추가합니다.
* `DueCell` 이 칩을 누르면 팝오버 안의 달력을 엽니다. 날짜를 고르면 바로 저장하고 닫습니다.
* 「기한 없음」 버튼으로 기한을 지울 수 있게 합니다(지금은 브라우저 달력의 삭제 버튼).
* 요일·월 표기는 화면 언어(ko·en)를 따릅니다.
* `DueCell` 을 쓰는 5곳(검토 줄, 할 일 변경 제안, 할 일 목록, 할 일 상세, 새 할 일 창)을 1440·1024 에서 확인합니다.
* `input[type=date]` 에 기대는 단위·e2e 테스트를 달력 조작으로 바꿉니다.
```

### Linear 댓글 원문

#### 댓글 5acb6afd-1ea7-4bb4-93d1-4ae9e9574402

```json
{
  "id": "5acb6afd-1ea7-4bb4-93d1-4ae9e9574402",
  "attachments": [],
  "createdAt": "2026-11-12T01:36:45.153Z",
  "updatedAt": "2026-11-12T01:36:44.982Z",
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
머지: 로컬 dev `2f2eda0c`, `origin/main` 에 push 했습니다(APP-1587 `546e76ff` 와 함께).

**된 것**
- 기한 칩을 누르면 팝오버 달력이 뜨고, 날짜를 누르면 바로 저장하고 닫힙니다. 기한이 있으면 구분선 아래 「기한 없음」으로 지웁니다. 목 모드 1440·1024 에서 검토 줄·할 일 목록·새 할 일 창을 확인했습니다(저장 요청에 고른 날짜와 `null` 이 실림, 달력이 화면 안에 들어옴, 창 안에서 달력을 닫아도 창은 유지).
- 요일·월 표기가 화면 언어를 따릅니다(ko 「2026년 11월 · 일 월 화…」).
- 달력 면은 메뉴와 같은 흰 바탕·`rounded-panel`·`shadow-e3`, 칸 32px 입니다.
- 검사: test:run 3671 · lint(기존 경고 2) · typecheck · build · e2e 307 · auth 11 · oauth 27 통과.

**안 된 것**
- 할 일 상세 창과 할 일 변경 제안 안의 달력은 눈으로 확인하지 않았습니다. 같은 `DueCell` 이고, 제안은 단위·e2e 테스트가 달력 조작으로 덮습니다.
- 「오늘 · 내일」 같은 빠른 선택은 넣지 않았습니다.

**설계와 달라진 것**
- shadcn CLI(`shadcn add calendar popover`)가 레지스트리 의존성으로 무관한 npm 패키지 `cn` 을 설치하려 해 CLI 설치를 쓰지 않았습니다. 레지스트리 소스(`base-nova`)를 받아 import 만 이 레포에 맞게 고쳐 넣었고, 추가한 패키지는 `react-day-picker@10.0.2` 하나입니다(`date-fns` 는 달력 소스가 쓰지 않아 뺐습니다).
- 달력을 열 때 자동 포커스를 주지 않습니다. 고른 날짜에 두꺼운 포커스 테두리가 생겨서 뺐습니다.
```

#### 댓글 dd02e829-1d75-4d28-837e-2f3b29aa42dd

```json
{
  "id": "dd02e829-1d75-4d28-837e-2f3b29aa42dd",
  "attachments": [],
  "createdAt": "2026-11-12T01:16:21.251Z",
  "updatedAt": "2026-11-12T01:16:21.217Z",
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
착수합니다. shadcn CLI 로 Calendar·Popover(`base-nova`)를 넣고 `react-day-picker` 를 더한 뒤, `components/heymoa/due-cell.tsx` 의 숨긴 날짜 입력을 팝오버 달력으로 바꿉니다. 이어서 `DueCell` 을 쓰는 5곳을 목 모드 1440·1024 에서 확인하고, 날짜 입력에 기대던 테스트를 달력 조작으로 고칩니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1591",
  "uuid": "d438014a-d2f7-4555-9397-e861ba0ac247",
  "title": "기한 칸의 날짜 고르기를 shadcn 달력으로 바꾼다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1591/기한-칸의-날짜-고르기를-shadcn-달력으로-바꾼다",
  "gitBranchName": "feature/app-1591-기한-칸의-날짜-고르기를-shadcn",
  "createdAt": "2026-11-12T01:13:17.334Z",
  "updatedAt": "2026-11-12T08:02:23.124Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T01:36:46.436Z",
  "startedAt": "2026-11-12T01:16:00.170Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-12T01:13:17.334Z",
      "endedAt": "2026-11-12T01:16:00.182Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-12T01:16:00.182Z",
      "endedAt": "2026-11-12T01:36:46.452Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T01:36:46.452Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1601",
        "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다"
      },
      {
        "id": "APP-1587",
        "title": "요약 탭 검토 줄 배치와 문구를 정리한다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1591",
  "uuid": "d438014a-d2f7-4555-9397-e861ba0ac247",
  "title": "기한 칸의 날짜 고르기를 shadcn 달력으로 바꾼다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T01:13:17.334Z",
  "updatedAt": "2026-11-12T08:02:23.124Z",
  "url": "https://linear.app/minswon/issue/APP-1591/기한-칸의-날짜-고르기를-shadcn-달력으로-바꾼다"
}
```

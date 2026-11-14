# APP-1587 — 요약 탭 검토 줄 배치와 문구를 정리한다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1587/요약-탭-검토-줄-배치와-문구를-정리한다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

11-12 dev 목 모드(1440·1024)에서 요약 탭을 찍고 재서 찾은 디자인 문제를 한 번에 정리합니다.

## 할 일

**A. 줄 배치**

* 접힌 줄 아래 빈 제안 상자가 10px 여백을 차지해 줄 높이가 57/47px 로 갈리는 것
* 체크·글·연필은 가운데, 시각·스위치·화살표는 위에 붙는 세로 정렬 섞임
* 「더 불러오기」 줄 배경이 좌우 8px 잘리는 것
* 할 일 줄 글 칸이 좁아 일찍 꺾이는 것(기한 칸 고정 폭 과다)
* 연필이 할 일 줄 한가운데 뜨는 것(<issue id="9cdcc57e-64e6-44a1-8d86-4a7b9ba59928" label="APP-1569" href="https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다" />) → 스위치 옆 고정 열로
* 좁은 줄에서 펼친 내용 들여쓰기가 사라진 것(<issue id="9cdcc57e-64e6-44a1-8d86-4a7b9ba59928" label="APP-1569" href="https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다" />)

**B. 순서와 문구**

* 스위치 안내 문장이 주제 목록 아래에 붙는 것
* 스위치를 안 켰을 때 하단 띠 문구
* 「더 불러오기」에 남은 개수가 없는 것
* 주제를 펼치면 요약과 이어짐 줄 순서가 바뀌는 것
* 관계 상자에 회의 이름이 두 번 나오는 것

**C. 작은 것**

* 시각·눈금·연필 글자 대비 2.52:1
* 주제 줄 개수 아이콘 열 어긋남
* 요약↔그래프 전환 때 위쪽이 튀는 것
```

### Linear 댓글 원문

#### 댓글 7a14d2e7-095d-4289-8178-17c70280a139

```json
{
  "id": "7a14d2e7-095d-4289-8178-17c70280a139",
  "attachments": [],
  "createdAt": "2026-11-12T01:15:57.709Z",
  "updatedAt": "2026-11-12T01:15:57.519Z",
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
머지: 로컬 dev `546e76ff` (아직 push 하지 않아 운영에는 나가지 않았습니다)

**된 것** (목 모드 1440·1024 에서 46개 줄을 재서 확인)
- 줄 높이: 빈 제안 상자가 차지하던 10px 가 없어졌습니다.
- 세로 정렬: 아이콘·연필·시각·스위치·화살표가 모두 첫 글줄 가운데(23px)에 섭니다.
- 「나머지 결정 N개」로 연 줄의 배경이 처음 보이는 줄과 같은 폭입니다.
- 할 일 글 칸이 238px → 264px 로 넓어졌습니다(기한 칸 150 → 124px, 연필은 스위치 옆 68px 고정 열).
- 연필·「수정」은 글자가 있던 자리에서 바로 고칩니다. 누른 뒤 0.8초 동안 아래 줄 위치·줄 높이가 변하지 않았습니다.
- 저장 중에는 줄을 `inert` 로만 잠급니다. 스위치·칩이 한꺼번에 흐려지거나 「기한 정하기」가 사라졌다 돌아오지 않습니다. 0.3초를 넘기면 흐려집니다.
- 문구: 하단 띠 「프로젝트에 추가할 항목을 고르지 않았습니다.」, 펼침 버튼 「나머지 결정 N개」, 스위치 안내는 결정 머리 아래.
- 주제 줄: 펼쳐도 요약 자리·글자 크기가 같고, 개수 아이콘 열이 맞습니다. 「…브레인스토밍 에서」 띄어쓰기도 붙였습니다.
- 관계 상자: 지난 회의 이름이 한 번만 나오고, 근거가 내용 칸 아래에 섭니다.
- 할 일 줄의 빈 네모를 할 일 아이콘으로 바꿨습니다.
- 검사: test:run 3670 · lint(기존 경고 2) · typecheck · build · e2e 307 · auth 11 · oauth 27 모두 통과.

**안 된 것**
- 그래프 보기에서 주제 이름이 점·선과 겹치는 것은 손대지 않았습니다. 요약 문단 폭만 요약 보기와 맞췄습니다.
- 저장 뒤 검토본을 한 번 더 조회하는 요청은 그대로입니다(화면 영향 없음).
- 기한 달력은 [APP-1591](https://linear.app/minswon/issue/APP-1591) 로 따로 합니다.

**설계와 달라진 것**
- 연필 동작이 「줄을 펼치며 수정 창 열기」(APP-1569)에서 「제자리 수정」으로 바뀌었습니다. 입력이 원문을 가리므로, 고치는 사이 원문이 바뀌면 입력 아래에 「최신 내용: …」을 보여 줍니다.
- 줄 잠금이 버튼 비활성에서 `inert` 로 바뀌었습니다.
```

#### 댓글 14f19668-beff-4c54-93c7-1b3f1b58d4a0

```json
{
  "id": "14f19668-beff-4c54-93c7-1b3f1b58d4a0",
  "attachments": [],
  "createdAt": "2026-11-12T00:35:17.236Z",
  "updatedAt": "2026-11-12T00:35:17.225Z",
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
착수합니다. 줄 배치(A)부터 `review-row.tsx`·`review-section.tsx`·`review-board.tsx` 에서 고치고, 이어서 문구·순서(B), 대비·아이콘 열·보기 전환(C) 순으로 갑니다. 각 묶음을 고친 뒤 목 모드 1440·1024 에서 `getBoundingClientRect` 로 재서 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1587",
  "uuid": "408a9e49-a9db-4945-92dd-d44ed13dc37a",
  "title": "요약 탭 검토 줄 배치와 문구를 정리한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1587/요약-탭-검토-줄-배치와-문구를-정리한다",
  "gitBranchName": "feature/app-1587-요약-탭-검토-줄-배치와-문구를",
  "createdAt": "2026-11-12T00:34:59.749Z",
  "updatedAt": "2026-11-12T01:15:58.989Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T01:15:58.967Z",
  "startedAt": "2026-11-12T00:34:59.810Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-12T00:34:59.749Z",
      "endedAt": "2026-11-12T01:15:58.982Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T01:15:58.982Z",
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
        "id": "APP-1591",
        "title": "기한 칸의 날짜 고르기를 shadcn 달력으로 바꾼다"
      },
      {
        "id": "APP-1569",
        "title": "검토 항목 줄에 수정 표시를 상시로 보이게 한다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1587",
  "uuid": "408a9e49-a9db-4945-92dd-d44ed13dc37a",
  "title": "요약 탭 검토 줄 배치와 문구를 정리한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T00:34:59.749Z",
  "updatedAt": "2026-11-12T01:15:58.989Z",
  "url": "https://linear.app/minswon/issue/APP-1587/요약-탭-검토-줄-배치와-문구를-정리한다"
}
```

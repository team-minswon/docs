# APP-1569 — 검토 항목 줄에 수정 표시를 상시로 보이게 한다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

11-11 문의(feedbackId `0S6PR0218HRWY`)에서 "정해지지 않은 걸 결정·할 일로 넣어서 수정이 안 된다, 오타 수정도"라는 피드백이 들어왔습니다.

운영 조회 결과, 그 노트는 확정 전 검토 단계(REVIEWABLE)였습니다. 검토 항목 38개 모두 수정·제외 이력이 없었고, 서버에 수정 요청도 오지 않았습니다. 로컬 목 모드에서 재현해 보니 기능은 정상 동작합니다. 다만 수정·제외 버튼은 줄을 눌러 펼쳐야만 나오고, 접힌 줄에는 고칠 수 있다는 표시가 없습니다.

## 할 일

* 검토 탭의 접힌 항목 줄에 연필 아이콘을 상시 표시합니다. 편집 가능(`canEdit` 이고 포함된 항목)할 때만 보입니다.
* 연필을 누르면 줄이 펼쳐지고 바로 수정 입력창이 열립니다.

## 안 하는 것

* 안내 문장 추가는 하지 않습니다. 상시 문구는 읽히지 않습니다.
* 항목 종류 바꾸기(결정 → 질문)는 server API 가 필요하므로 보류합니다. 대부분 제외로 해결됩니다.
```

### Linear 댓글 원문

#### 댓글 315743d2-5abc-41e1-98ab-ffa103cfa816

```json
{
  "id": "315743d2-5abc-41e1-98ab-ffa103cfa816",
  "attachments": [],
  "createdAt": "2026-11-11T09:21:20.609Z",
  "updatedAt": "2026-11-11T09:21:20.571Z",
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
머지: 로컬 dev `39e43735` (아직 push 하지 않아 운영에는 나가지 않았습니다)

**된 것**
- 접힌 검토 항목 줄의 내용 칸 끝에 연필 버튼이 보입니다. 편집 가능하고 포함된 항목에만 보이며, 누르면 줄이 펼쳐지고 수정 창에 바로 포커스가 갑니다. 목 모드 1024·1440 에서 확인했고, 단위 검사 2개를 더했습니다.
- 담당·기한 배치 기준을 줄 폭(`@container/row`)으로 바꿨습니다. 1024 옆창 배치에서 할 일 내용 칸이 14px → 320px 로 펴졌습니다. 1440 넓은 배치와 스위치 열 위치(771px)는 그대로입니다.
- 머지 전 검사: test:run 3650 · lint(기존 경고 2) · typecheck · build 통과. e2e 기본 299 통과, 2건 실패(`account-deletion.spec.ts:12`, `notification-modal.spec.ts:257`)는 단독 `--workers=1` 실행에서 22개 모두 통과해 병렬 실행 때만 흔들리는 테스트로 봤습니다. auth 11·oauth 27 통과.

**안 된 것**
- 항목 종류 바꾸기(결정 → 질문)는 server API 가 필요해 하지 않았습니다.
- 운영 반영은 다른 커밋과 모아 main 으로 올릴 때 됩니다.

**설계와 달라진 것**
- 배치 기준 변경(위 댓글)이 추가됐습니다.
```

#### 댓글 bdedf7b1-a2b6-464c-b9d6-1742d5c50d86

```json
{
  "id": "bdedf7b1-a2b6-464c-b9d6-1742d5c50d86",
  "attachments": [],
  "createdAt": "2026-11-11T09:13:27.010Z",
  "updatedAt": "2026-11-11T09:13:26.992Z",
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
설계와 다르게 간 점이 있습니다. 1024 화면에서 회의 정리 창을 옆에 열면 할 일 줄의 내용 칸이 14px 로 짓눌리는 기존 문제를 발견했습니다. 담당·기한을 한 줄에 펼치는 기준이 화면 폭(`sm:`)이었기 때문입니다. 연필을 넣으면 0px 이 되어, 같은 컴포넌트에서 기준을 줄 폭(`@container/row`, `@xl`)으로 바꿨습니다. 그 결과 좁은 칸에서는 담당·기한이 둘째 줄로 내려갑니다(1024 옆창 배치에서 내용 칸 320px). 1440 에서는 넓은 배치가 그대로이고, 스위치 열 위치도 바뀌지 않았습니다(771px).
```

#### 댓글 229913d9-dc19-4190-a4e5-4ff5714a91c8

```json
{
  "id": "229913d9-dc19-4190-a4e5-4ff5714a91c8",
  "attachments": [],
  "createdAt": "2026-11-11T09:10:08.966Z",
  "updatedAt": "2026-11-11T09:10:08.934Z",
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
착수합니다. `components/notes/review/review-row.tsx` 의 접힌 줄 오른쪽(시각·스위치 옆)에 연필 버튼을 둡니다. 누르면 줄을 펼치면서 수정 입력창을 엽니다. 편집 가능하고 포함된 항목에서만 보입니다. 단위 검사는 `review-parts.test.tsx` 에 더하고, 1440·1024 에서 배치를 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1569",
  "uuid": "9cdcc57e-64e6-44a1-8d86-4a7b9ba59928",
  "title": "검토 항목 줄에 수정 표시를 상시로 보이게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다",
  "gitBranchName": "feature/app-1569-검토-항목-줄에-수정-표시를-상시로",
  "createdAt": "2026-11-11T09:09:56.512Z",
  "updatedAt": "2026-11-12T00:34:59.981Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T09:21:21.930Z",
  "startedAt": "2026-11-11T09:09:56.602Z",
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
      "startedAt": "2026-11-11T09:09:56.512Z",
      "endedAt": "2026-11-11T09:21:21.945Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T09:21:21.945Z",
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
        "id": "APP-1587",
        "title": "요약 탭 검토 줄 배치와 문구를 정리한다"
      },
      {
        "id": "APP-1567",
        "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1569",
  "uuid": "9cdcc57e-64e6-44a1-8d86-4a7b9ba59928",
  "title": "검토 항목 줄에 수정 표시를 상시로 보이게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-11T09:09:56.512Z",
  "updatedAt": "2026-11-12T00:34:59.981Z",
  "url": "https://linear.app/minswon/issue/APP-1569/검토-항목-줄에-수정-표시를-상시로-보이게-한다"
}
```

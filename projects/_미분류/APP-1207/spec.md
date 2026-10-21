# APP-1207 — 할 일 목록에서 내용·프로젝트·담당·기한 열이 구분되지 않습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1207/할-일-목록에서-내용프로젝트담당기한-열이-구분되지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

워크스페이스 「할 일」 목록(`/w/{workspaceId}/tasks`)에서 열 머리글(내용·프로젝트·담당·기한) 아래 행이 모두 비슷한 회색 글자라 열이 구분되지 않습니다.

* 프로젝트 이름이 같은 회색 글자로 모든 줄에 반복됩니다. 한 프로젝트로 거르거나 프로젝트가 하나뿐이면 이 열의 정보량이 0입니다
* 「담당 정하기」·「기한 정하기」 자리표시가 실제 값과 같은 무게로 보입니다
* 그룹 머리글(기한 지남 / 이번 주 / 다음 주 이후 / 기한 없음)이 약해 묶음 경계가 안 읽힙니다

## 할 일

* 열마다 다른 시각 언어(프로젝트 = 폴더 아이콘 + 작은 글자, 담당 = 아바타, 기한 = 달력 아이콘 + 오른쪽 정렬 날짜·상태색)
* 값 없는 자리표시는 평소 아이콘만, 줄 hover/focus 때 글자가 드러나게
* 한 프로젝트일 때 프로젝트 열 숨김, 그룹 머리글 위계, hover 색 규칙(`--el-surface-strong`/55)
* 기존 토큰만 사용, DESIGN.md 에 할 일 표 규칙 반영
```

### Linear 댓글 원문

#### 댓글 a396323c-d1f8-4a6b-be33-a6183f83763f

```json
{
  "id": "a396323c-d1f8-4a6b-be33-a6183f83763f",
  "attachments": [],
  "createdAt": "2026-10-18T09:05:47.847Z",
  "updatedAt": "2026-10-18T09:05:47.769Z",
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
머지: dev·main `827d3ef8` (로컬 squash)

**된 것**
- 열마다 모양을 다르게 했습니다. 프로젝트는 `Badge outline`+폴더 아이콘에 말줄임과 `Tooltip`(500ms)으로 전체 이름을 보이고, 담당은 얼굴+이름, 기한은 오른쪽 정렬 `tabular-nums` 날짜이며 지난 기한은 빨강입니다
- 보이는 프로젝트가 하나면(거르기 또는 프로젝트가 하나뿐) 프로젝트 칸을 아예 뺍니다. 시험을 추가했습니다
- 빈 담당·기한은 점선 원·달력 아이콘(`--el-muted`, 3:1 이상)만 둡니다. 「담당 정하기·기한 정하기」 글은 sm 이상에서 줄 hover·포커스 때 150ms 로 나타나고, 좁은 화면에서는 늘 보입니다. 검토 화면은 `quiet` 를 쓰지 않아 그대로입니다
- 묶음 머리는 먹색 13px(기한 지남은 빨강)이고, 열 머리글 밑에 hairline 을 두었습니다. 줄 hover·포커스는 `--el-surface-strong`/55 입니다
- 끝내거나 다른 묶음으로 옮겨 떠나는 줄은 `motion/react` `AnimatePresence` 로 180ms 동안 옅어지며 접히고, 그동안 `inert` 입니다. 움직임 줄이기 설정이면 꺼집니다
- 「이력·수정」은 lg 이상에서 hover 때만 보입니다(좁은 폭에서 제목이 사라지던 문제를 codex 가 지적)
- 검증: vitest 2564 통과, lint 경고 1(기존), typecheck, build 통과. 1440·1024px 에서 전·후, hover, 툴팁, 거르기, 완료 퇴장을 Playwright 로 캡처해 확인했습니다. codex 는 세 번 돌렸고 P2 를 모두 반영했습니다

**안 된 것**
- 묶음의 마지막 줄이 떠나면 묶음째 빠지므로 접히는 움직임이 없습니다(P3, DESIGN.md 에 알려진 한계로 적음)
- 스켈레톤에는 묶음 머리 간격이 없어 도착할 때 조금 밀립니다(P3, 이전부터 있던 차이가 8px 커졌습니다)
- e2e 전체는 돌리지 않았습니다. 3100 은 다른 세션이 쓰고 있어 3300 에서 skeleton-geometry·workspace-navigation·smoke 만 돌렸습니다. smoke 「assigns a workspace member who is not yet a participant」 1건이 실패하는데, 변경 전 dev 에서도 똑같이 실패합니다(이번 변경과 무관)
- 키보드로는 프로젝트 툴팁을 열 수 없습니다. 줄마다 탭 멈춤이 늘어나서 일부러 그렇게 두었고, 내용을 눌러 여는 이력 시트에 프로젝트가 나옵니다

**설계와 달라진 것**
- 처음에는 프로젝트를 일반 글로 두었지만, 사용자 지시(shadcn 컴포넌트, 절제된 애니메이션)를 받고 Badge·Tooltip·motion 으로 바꿨습니다
```

#### 댓글 3433f622-d88e-4720-b4dd-4602650a3dd9

```json
{
  "id": "3433f622-d88e-4720-b4dd-4602650a3dd9",
  "attachments": [],
  "createdAt": "2026-10-18T08:39:43.091Z",
  "updatedAt": "2026-10-18T08:39:43.071Z",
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
착수합니다. `components/tasks/task-row.tsx`·`all-tasks.tsx`와 공용 `AssigneeCell`·`DueCell`을 봅니다.
1. 목 모드에서 1440·1024px 전 캡처
2. 열마다 다른 시각 언어 + 빈 자리표시를 줄 hover/focus 때만 드러내기 + 한 프로젝트일 때 프로젝트 열 숨김 + 그룹 머리글 위계
3. 후 캡처로 다듬고 게이트·codex 리뷰 뒤 dev squash
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1207",
  "uuid": "7d0773bf-e723-4afe-90c1-a99bce98cee1",
  "title": "할 일 목록에서 내용·프로젝트·담당·기한 열이 구분되지 않습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1207/할-일-목록에서-내용프로젝트담당기한-열이-구분되지-않습니다",
  "gitBranchName": "feature/app-1207-할-일-목록에서-내용프로젝트담당기한-열이-구분되지",
  "createdAt": "2026-10-18T08:39:26.726Z",
  "updatedAt": "2026-10-18T09:17:35.093Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:05:49.278Z",
  "startedAt": "2026-10-18T08:39:26.799Z",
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
      "startedAt": "2026-10-18T08:39:26.726Z",
      "endedAt": "2026-10-18T09:05:49.301Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:05:49.301Z",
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
      }
    ],
    "duplicateOf": null
  }
}
```

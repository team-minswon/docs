# APP-1131 — 타임라인의 안건 그룹을 열고 닫을 때 애니메이션을 줍니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1131/타임라인의-안건-그룹을-열고-닫을-때-애니메이션을-줍니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

종료된 회의의 타임라인은 안건 그룹이 접힌 채 시작합니다(<issue id="1a79eb94-99f6-41b8-8fda-8a847f22e31f" href="https://linear.app/minswon/issue/APP-1122/종료된-회의의-타임라인을-항목이-접힌-채-맨-위부터-보여줍니다">APP-1122</issue>). 그룹 머리를 누르면 항목 목록이 바로 나타나고 사라져서 열고 닫는 것이 뚝뚝 끊겨 보입니다.

## 할 일

* 안건 그룹을 열면 목록이 위에서 아래로 부드럽게 펼쳐지고(높이·투명도), 닫으면 접히면서 사라집니다. 짧게(200ms 안팎) 합니다
* 처음 그려질 때는 움직이지 않습니다. 사용자가 누른 뒤에만 움직입니다(기록 중 목록, 종료 직후 기본 접힘, 관계 링크로 한꺼번에 펼치는 경우 제외 여부는 아래 참고)
* `prefers-reduced-motion`이면 애니메이션 없이 바로 바뀝니다
* 접힌 그룹의 항목을 DOM에 남기지 않는 성능 특성은 유지합니다(닫는 애니메이션이 끝나면 내립니다)

## 안 하는 것

항목(근거) 펼침 애니메이션(이미 있음), 그룹 순서·내용 변경.
```

### Linear 댓글 원문

#### 댓글 0b0d644a-b1eb-4f1b-9a99-e691847bf73f

```json
{
  "id": "0b0d644a-b1eb-4f1b-9a99-e691847bf73f",
  "attachments": [],
  "createdAt": "2026-10-16T08:21:26.491Z",
  "updatedAt": "2026-10-16T08:21:26.468Z",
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
머지: dev에 로컬 squash (main은 아직 올리지 않았습니다)

**된 것**
- 안건 그룹을 열면 목록이 높이와 투명도로 위에서 아래로 펼쳐지고(0.2초), 닫으면 접히면서 사라진 뒤 DOM에서 내려갑니다(접힌 그룹의 수백 줄을 들고 있지 않는 특성 유지). 기존 `motion/react`의 `AnimatePresence`를 씁니다
- 처음 그릴 때(기록 중 목록, 종료 직후 기본 접힘)는 움직이지 않습니다. `prefers-reduced-motion`이면 바로 바뀝니다
- 관계 링크로 대상 항목에 이동할 때는 그룹을 처음부터 열린 높이로 둬서 `scrollIntoView`가 접힌 배치를 재지 않게 했습니다(codex 리뷰가 짚은 결함을 고쳤습니다)
- 검증: vitest 2459개, lint·typecheck·build, 실제 브라우저에서 그룹 높이를 25ms마다 재서 열 때 49→387→474→519→549px, 닫을 때 540→277→142→80→48→30px로 부드럽게 변하는 것을 확인했습니다. codex 리뷰 재검토 지적 없음

**안 된 것**
- 눈으로 본 영상·스크린샷은 없습니다(높이 수치로 확인)
- 항목(근거) 펼침은 이미 애니메이션이 있어 건드리지 않았습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1131",
  "uuid": "1bda7a79-475b-450f-9faf-3f272790825a",
  "title": "타임라인의 안건 그룹을 열고 닫을 때 애니메이션을 줍니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1131/타임라인의-안건-그룹을-열고-닫을-때-애니메이션을-줍니다",
  "gitBranchName": "feature/app-1131-타임라인의-안건-그룹을-열고-닫을-때-애니메이션을",
  "createdAt": "2026-10-16T08:15:14.768Z",
  "updatedAt": "2026-10-16T15:56:53.229Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:21:27.864Z",
  "startedAt": "2026-10-16T08:15:15.079Z",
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
    "Feature"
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
      "startedAt": "2026-10-16T08:15:14.768Z",
      "endedAt": "2026-10-16T08:21:27.909Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:21:27.909Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1122",
        "title": "종료된 회의의 타임라인을 항목이 접힌 채 맨 위부터 보여줍니다"
      },
      {
        "id": "APP-1154",
        "title": "회의 타임라인 전환 개선과 긴 항목 추가 시 하단 추종 유지"
      }
    ],
    "duplicateOf": null
  }
}
```

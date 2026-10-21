# APP-1122 — 종료된 회의의 타임라인을 항목이 접힌 채 맨 위부터 보여줍니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1122/종료된-회의의-타임라인을-항목이-접힌-채-맨-위부터-보여줍니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의가 끝난 뒤 타임라인 탭을 열면 목록이 맨 아래로 스크롤된 채 시작하고 안건 그룹이 모두 펼쳐져 있습니다. 진행 중인 회의는 새 항목을 따라 아래로 붙는 지금 방식이 맞지만, 끝난 회의는 처음부터 훑어 읽는 문서입니다.

## 할 일

* 기록 중(진행 중)인 타임라인은 지금처럼 맨 아래를 따라갑니다. 바꾸지 않습니다
* 회의가 종료된 노트의 타임라인은 **안건 그룹이 접힌 채**, **맨 위부터** 보여줍니다
* 보고 있던 회의가 종료되는 순간에도 같은 상태(접힘 + 맨 위)로 바뀝니다
* 사용자가 그룹을 펼치거나 접은 것, 관계 링크로 이동한 것은 그대로 지킵니다
* 단위 테스트: 종료 노트의 초기 접힘·스크롤 0, 진행 중 노트의 추종 유지, 종료 전환

## 안 하는 것

진행 중 타임라인의 추종 방식, 스크립트·요약 탭, 항목(근거) 펼침 기본값.
```

### Linear 댓글 원문

#### 댓글 0471d9bf-072b-470e-8b29-f642f562cd5a

```json
{
  "id": "0471d9bf-072b-470e-8b29-f642f562cd5a",
  "attachments": [],
  "createdAt": "2026-10-16T06:41:54.667Z",
  "updatedAt": "2026-10-16T06:41:54.640Z",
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
머지: 9ad8bb6 (dev, 로컬 squash)

**된 것**
- 종료된 회의의 타임라인은 안건 그룹이 접힌 채 맨 위(scrollTop 0)에서 시작합니다. 단위 테스트로 확인했습니다
- 기록 중에는 이전처럼 펼친 채 최신을 따라갑니다. 기존 추종 테스트가 그대로 통과합니다
- 보던 회의가 종료되면 접히고 맨 위로 이동합니다(전환 테스트). 그룹을 눌러 펼치기, 관계 링크로 이동하면 전부 펼치기는 유지됩니다
- 검증: vitest 2442개, lint·typecheck·build, 타임라인 관련 e2e 18개 통과, codex 리뷰 지적 없음

**안 된 것**
- 안건 머리가 없는 묶음은 접을 손잡이가 없어 접지 않고 그대로 펼쳐 둡니다
- 실제 브라우저에서 눈으로 확인하지는 못했습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1122",
  "uuid": "1a79eb94-99f6-41b8-8fda-8a847f22e31f",
  "title": "종료된 회의의 타임라인을 항목이 접힌 채 맨 위부터 보여줍니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1122/종료된-회의의-타임라인을-항목이-접힌-채-맨-위부터-보여줍니다",
  "gitBranchName": "feature/app-1122-종료된-회의의-타임라인을-항목이-접힌-채-맨-위부터",
  "createdAt": "2026-10-16T06:38:08.549Z",
  "updatedAt": "2026-10-16T15:56:53.311Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T06:41:52.770Z",
  "startedAt": "2026-10-16T06:38:08.595Z",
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
      "startedAt": "2026-10-16T06:38:08.549Z",
      "endedAt": "2026-10-16T06:41:52.887Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T06:41:52.887Z",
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
        "id": "APP-1154",
        "title": "회의 타임라인 전환 개선과 긴 항목 추가 시 하단 추종 유지"
      },
      {
        "id": "APP-1131",
        "title": "타임라인의 안건 그룹을 열고 닫을 때 애니메이션을 줍니다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1092 — 데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1092/데스크탑-앱-메뉴-막대에서-내가-녹음하지-않고-뷰어로-보는-진행-중-회의도-볼-수-있게-한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

메뉴 막대 팝오버(회의 타임라인)는 내가 직접 녹음 중일 때만 채워집니다. 웹이 `reportMeetingTimeline` 을 내가 녹음하는 노트에서만 보내고, 네이티브(`recording-tray.ts` 의 `reportTimeline`)도 녹음 중이 아니면 받은 값을 버립니다. 다른 사람이 녹음하는 진행 중 회의를 뷰어로 보고 있어도 메뉴 막대에서는 볼 수 없습니다.

## 할 일

* 웹: 내가 녹음 중이 아니고 열어 둔 노트의 회의가 진행 중(`ACTIVE`)이면 그 노트의 타임라인을 같은 방식(10초 하트비트)으로 보고합니다. 내 녹음이 있으면 그쪽이 우선입니다. 노트를 닫거나 회의가 끝나면 `null` 로 지웁니다
* 네이티브: 녹음 중이 아니어도 받은 타임라인을 팝오버에 보여 줍니다. 상태 표시는 「회의 보는 중」, 「녹음 중지」는 비활성입니다. 보는 동안 창이 숨겨져도 하트비트가 늦춰지지 않게 백그라운드 스로틀을 끕니다
* 계약(`MeetingTimelineSnapshot`)은 바꾸지 않습니다. 옛 앱에서는 지금처럼 아무것도 안 보입니다
* 단위 테스트를 맞춥니다(`apps/desktop/test`, vitest)

## 안 하는 것

* 뷰어로 보는 회의의 시간·경과 표시(서버가 시작 시각을 주는 경로가 계약에 없습니다)
* 팝오버에서 노트 이동(「HeyMoa 열기」는 창만 띄웁니다)

## 배포

* 네이티브 변경이라 데스크탑 앱을 새 빌드해 배포해야 반영됩니다. 웹 변경은 먼저 나가도 옛 앱에 영향이 없습니다
```

## 댓글 원문

### 댓글 0ce20cdd-6fd9-4888-a24e-1dd487654de8

```json
{
  "id": "0ce20cdd-6fd9-4888-a24e-1dd487654de8",
  "attachments": [],
  "createdAt": "2026-10-13T12:14:28.371Z",
  "updatedAt": "2026-10-13T12:14:28.348Z",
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
머지: dev 0732c5b (squash). main 승격은 아직 하지 않았습니다

**된 것**
- 웹: 내가 녹음하지 않아도 열어 둔 노트의 회의가 진행 중(`ACTIVE`)이면 그 타임라인을 10초마다 보고하고, 노트를 닫거나 조회가 실패하면 지웁니다. 내 녹음이 있으면 그쪽이 우선입니다
- 네이티브: 녹음 중이 아니어도 받은 타임라인을 팝오버에 그리고 상태를 「회의 보는 중」으로 표시합니다. 숨은 창의 스로틀을 끄고, 60초 동안 갱신이 없으면 비웁니다. 뷰어일 때 「현재 회의 열기」는 창만 띄웁니다(이전 녹음 노트로 보내지 않습니다)
- 계약은 그대로입니다. 옛 앱은 지금처럼 아무것도 안 보입니다
- 검증: vitest 2311·desktop 119·lint·typecheck·build·e2e 95 통과, codex 리뷰 3회전 끝에 지적 없음

**안 된 것**
- 실제 Electron 앱에서 눈으로 확인하지 못했습니다. 모의 환경 테스트만 했습니다
- 뷰어로 보는 회의의 경과 시간은 표시하지 않습니다(시작 시각을 주는 경로가 계약에 없습니다)
- 반영에는 데스크탑 앱 새 빌드·배포가 필요합니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1092",
  "uuid": "d156f5e4-939e-465f-bdbb-b7e0c0124449",
  "title": "데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1092/데스크탑-앱-메뉴-막대에서-내가-녹음하지-않고-뷰어로-보는-진행-중-회의도-볼-수-있게-한다",
  "gitBranchName": "feature/app-1092-데스크탑-앱-메뉴-막대에서-내가-녹음하지-않고-뷰어로",
  "createdAt": "2026-10-13T12:01:10.352Z",
  "updatedAt": "2026-10-13T13:18:18.169Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T12:14:25.476Z",
  "startedAt": "2026-10-13T12:01:10.836Z",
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
      "startedAt": "2026-10-13T12:01:10.352Z",
      "endedAt": "2026-10-13T12:14:25.505Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T12:14:25.505Z",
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
        "id": "APP-1096",
        "title": "메뉴 막대 팝오버에서 뷰어로 보던 회의를 끝내고 진행 중 회의 목록으로 돌아간다"
      },
      {
        "id": "APP-1094",
        "title": "메뉴 막대에서 뷰어로 보는 회의가 얼마나 진행됐는지 경과 시간을 보여 준다"
      },
      {
        "id": "APP-1093",
        "title": "데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다"
      }
    ],
    "duplicateOf": null
  }
}
```

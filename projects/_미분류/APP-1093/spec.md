# APP-1093 — 데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1093/데스크탑-메뉴-막대-팝오버에-진행-중인-회의-목록을-보여-주고-눌러서-연다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

[APP-1092](<https://linear.app/minswon/issue/APP-1092>) 로 뷰어로 보는 회의도 메뉴 막대에서 볼 수 있게 됐지만, 그 노트를 앱에서 먼저 열어야 합니다. 지금 워크스페이스에서 진행 중인 회의가 무엇인지 메뉴 막대에서는 알 수 없고, 알려면 앱 창을 열어 노트를 찾아야 합니다.

## 할 일

* 웹: 열려 있는 워크스페이스의 노트 목록(`getWorkspaceNotes`, 최근 쪽)에서 `meetingStatus` 가 `ACTIVE` 인 회의를 30초마다 메뉴 막대로 보고합니다. 항목은 노트 id·제목·시작 시각만 담습니다(`reportActiveMeetings`, 새 optional 브리지 메서드). 녹음 중이거나 뷰어로 보는 회의가 있으면 그 노트는 목록에서 먼저 보입니다
* 계약·네이티브: `ActiveMeeting[]` 를 검증(개수 20, 문자열 길이 제한)해 트레이가 메모리에만 들고, 갱신이 90초 멈추면 비웁니다. 로그아웃·문서 교체 때 비웁니다
* 팝오버: 타임라인이 없을 때(또는 맨 위에) 「진행 중인 회의」 목록을 보여 주고, 항목을 누르면 앱 창을 띄워 그 노트로 이동합니다(`open-note` 액션, noteId 는 목록에 있던 값만 받습니다). 이동 뒤에는 <issue id="d156f5e4-939e-465f-bdbb-b7e0c0124449" href="https://linear.app/minswon/issue/APP-1092/데스크탑-앱-메뉴-막대에서-내가-녹음하지-않고-뷰어로-보는-진행-중-회의도-볼-수-있게-한다">APP-1092</issue> 의 뷰어 타임라인이 이어받습니다
* 단위 테스트를 맞춥니다

## 안 하는 것

* 열지 않은 회의의 타임라인을 팝오버에서 바로 보기(노트별 실시간 구독이 필요해 따로 합니다)
* 여러 워크스페이스를 가로지르는 목록(지금 열린 워크스페이스만)

## 배포

* 계약에 optional 메서드를 더하는 네이티브 변경이라 앱 새 빌드가 필요합니다. 옛 앱에서는 웹이 메서드가 없음을 보고 아무것도 보내지 않습니다
```

## 댓글 원문

### 댓글 e89b754c-0356-4eb9-b31b-8aaae4e62d94

```json
{
  "id": "e89b754c-0356-4eb9-b31b-8aaae4e62d94",
  "attachments": [],
  "createdAt": "2026-10-13T12:44:30.527Z",
  "updatedAt": "2026-10-13T12:44:30.471Z",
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
머지: dev·main d3cfe05 (squash, main 은 5336440 까지 ff)

**된 것**
- 웹(`DesktopActiveMeetings`): 열린 워크스페이스의 노트 목록(첫 쪽)에서 진행 중(`IN_PROGRESS`) 회의를 30초 폴링(숨은 창 포함)으로 읽어 `reportActiveMeetings` 로 보냅니다. 조회가 멈추면 보고도 멈추고, 워크스페이스를 옮기는 동안 남은 이전 목록은 보내지 않습니다
- 네이티브: 목록을 검증(최대 20개, 문자열 길이 제한, id 중복 거부)해 메모리에만 두고 150초 갱신이 없으면 비웁니다. 팝오버는 타임라인이 없고 녹음 중도 아니면 「진행 중인 회의」 목록을 보여 주고, 누르면 앱 창을 띄워 그 노트의 전사 화면으로 이동합니다(목록에 있던 id 만 받습니다)
- 계약은 optional 메서드 두 개(`reportActiveMeetings`, `subscribeOpenNote`)만 추가했습니다. 옛 앱에서는 웹이 아무것도 보내지 않습니다
- 검증: vitest 2314·desktop 121·lint·typecheck·build·e2e 95 통과, codex 리뷰 2회전 끝에 지적 없음

**안 된 것**
- 실제 Electron 앱에서 확인하지 못했습니다(모의 환경 테스트만)
- 첫 쪽(30개)만 봅니다. 진행 중 회의보다 새로 만든 노트가 30개 넘게 쌓이면 목록에서 빠집니다(코드에 ponytail 주석)
- 목록 조회가 실패하면 팝오버에는 「회의 없음」처럼 보입니다(실패 상태를 따로 전하지 않습니다)
- 열지 않은 회의의 타임라인을 팝오버에서 바로 보는 것은 하지 않았습니다
- 반영에는 데스크탑 앱 새 빌드가 필요합니다

**설계와 달라진 것**
- 진행 중 상태 값이 이슈 초안의 `ACTIVE` 가 아니라 목록 응답의 `IN_PROGRESS` 입니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1093",
  "uuid": "af2c6dab-cd64-4abd-8a16-8994d1572613",
  "title": "데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1093/데스크탑-메뉴-막대-팝오버에-진행-중인-회의-목록을-보여-주고-눌러서-연다",
  "gitBranchName": "feature/app-1093-데스크탑-메뉴-막대-팝오버에-진행-중인-회의-목록을",
  "createdAt": "2026-10-13T12:32:56.284Z",
  "updatedAt": "2026-10-13T13:18:18.169Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T12:44:25.069Z",
  "startedAt": "2026-10-13T12:32:56.377Z",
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
      "startedAt": "2026-10-13T12:32:56.284Z",
      "endedAt": "2026-10-13T12:44:25.092Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T12:44:25.092Z",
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
        "id": "APP-1092",
        "title": "데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다"
      },
      {
        "id": "APP-1096",
        "title": "메뉴 막대 팝오버에서 뷰어로 보던 회의를 끝내고 진행 중 회의 목록으로 돌아간다"
      },
      {
        "id": "APP-1094",
        "title": "메뉴 막대에서 뷰어로 보는 회의가 얼마나 진행됐는지 경과 시간을 보여 준다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-1126 — 사이드바에 데스크톱 앱 받기 항목과 웹·앱 차이 설명 창을 둡니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1126/사이드바에-데스크톱-앱-받기-항목과-웹앱-차이-설명-창을-둡니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

대시보드 카드(<issue id="4175a42a-1724-454f-a1f8-38fbd1cb1911" href="https://linear.app/minswon/issue/APP-1124/대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내-카드를-둡니다">APP-1124</issue>)는 목록 위에서만 보이고 노트를 열면 사라집니다. 사이드바에는 항상 떠 있는 자리가 있어, 데스크톱 앱이 있다는 것과 웹과 무엇이 다른지를 거기서 알릴 수 있습니다.

## 할 일

* 워크스페이스 사이드바(계정 메뉴 위)에 모니터 다운로드 아이콘과 「데스크톱 앱 받기」 항목을 둡니다. hover하면 툴팁으로 「온라인 회의도 녹음할 수 있어요」를 말하고, 누르면 `/download`로 갑니다
* 그 옆 도움말(ⓘ) 버튼으로 「웹과 데스크톱 앱, 무엇이 다른가요?」 창을 엽니다. 슬라이드 세 장을 넘겨 보고 그림으로 설명합니다
  1. 녹음하는 소리: 웹은 내 마이크만, 앱은 내 마이크와 컴퓨터에서 나는 소리(화상회의 상대방 목소리)까지
  2. 창을 닫아도 녹음이 이어지고, Mac은 메뉴 막대에서 지금 회의의 타임라인을 바로 봅니다
  3. 같은 계정·같은 기록, Mac(정식)·Windows(베타) 안내와 다운로드 링크
* 데스크톱 앱 안과 하이드레이션 중에는 그리지 않습니다. 설명은 도움말(`/help/desktop`)로 확인된 사실만 씁니다

## 안 하는 것

대시보드 카드 제거(<issue id="4175a42a-1724-454f-a1f8-38fbd1cb1911" href="https://linear.app/minswon/issue/APP-1124/대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내-카드를-둡니다">APP-1124</issue>는 그대로 둠), OS별 맞춤 버튼, 닫음 상태 저장.
```

### Linear 댓글 원문

#### 댓글 21690ea5-270f-4f3e-a120-339252555b1f

```json
{
  "id": "21690ea5-270f-4f3e-a120-339252555b1f",
  "attachments": [],
  "createdAt": "2026-10-16T07:54:24.246Z",
  "updatedAt": "2026-10-16T07:54:24.203Z",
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
- 사이드바 계정 메뉴 위에 「데스크톱 앱 받기」(모니터 아이콘) 항목과 도움말(ⓘ) 버튼을 둡니다. hover하면 「온라인 회의도 녹음할 수 있어요」, 「웹과 뭐가 다른가요?」 툴팁이 뜹니다
- ⓘ를 누르면 「웹과 데스크톱 앱, 무엇이 다른가요?」 창이 열리고 세 장을 이전·다음·점으로 넘겨 봅니다. 1) 웹은 내 마이크만, 앱은 마이크와 컴퓨터에서 나는 소리까지 비교 그림 2) 창을 닫아도 녹음이 이어지고 Mac은 메뉴 막대에서 타임라인을 보는 모형 3) Mac(서명·공증)·Windows(베타) 안내와 다운로드 링크
- 앱 안과 하이드레이션 중에는 그리지 않습니다. 설명은 `/help/desktop`으로 확인된 사실만 씁니다
- 검증: vitest 2452개(단위 테스트 5개 추가), lint·typecheck·build, codex 리뷰 지적 없음. 목 환경에서 Playwright로 항목과 슬라이드 세 장을 찍어 확인했습니다

**안 된 것**
- 툴팁 hover 화면은 스크린샷에 잡히지 않아 눈으로는 확인하지 못했습니다(동작은 base-ui 툴팁 기본)
- 대시보드 카드(APP-1124)와 같은 말을 두 곳에서 합니다. 하나로 줄일지는 사용자 판단입니다
- main 배포 전에 서명된 릴리즈가 나와야 합니다(APP-1123과 같은 이유)

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1126",
  "uuid": "5c2d8326-c58c-4e87-9dda-3c2338cf23ef",
  "title": "사이드바에 데스크톱 앱 받기 항목과 웹·앱 차이 설명 창을 둡니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1126/사이드바에-데스크톱-앱-받기-항목과-웹앱-차이-설명-창을-둡니다",
  "gitBranchName": "feature/app-1126-사이드바에-데스크톱-앱-받기-항목과-웹앱-차이-설명",
  "createdAt": "2026-10-16T07:46:49.479Z",
  "updatedAt": "2026-10-16T09:28:11.343Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:54:25.599Z",
  "startedAt": "2026-10-16T07:46:49.570Z",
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
      "startedAt": "2026-10-16T07:46:49.479Z",
      "endedAt": "2026-10-16T07:54:25.615Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:54:25.615Z",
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
        "id": "APP-1123",
        "title": "웹의 데스크톱 앱 안내를 Mac 정식 출시로 바꿉니다 (Windows는 베타 유지)"
      },
      {
        "id": "APP-1124",
        "title": "대시보드에 온라인 회의를 기록하는 데스크톱 앱 안내 카드를 둡니다"
      },
      {
        "id": "APP-1136",
        "title": "대시보드 데스크톱 앱 카드에도 웹과 앱의 차이 보기(?) 버튼을 둡니다"
      }
    ],
    "duplicateOf": null
  }
}
```

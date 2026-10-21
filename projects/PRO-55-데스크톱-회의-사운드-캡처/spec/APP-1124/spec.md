# APP-1124 — 대시보드에 온라인 회의를 기록하는 데스크톱 앱 안내 카드를 둡니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1124/대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내-카드를-둡니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

브라우저로 대시보드(회의 목록)를 쓰는 사람은 컴퓨터에서 나는 소리까지 녹음하는 데스크톱 앱이 있다는 것을 알 길이 없습니다. 온라인 회의를 기록하려는 사람이 앱을 찾아 설치하도록 대시보드에서 안내합니다.

## 할 일

* 워크스페이스 대시보드(회의 목록) 위쪽에 아이콘이 있는 안내 카드를 둡니다. 온라인 회의 기록이 된다는 점과 `/download` 링크를 말합니다
* 데스크톱 앱 안에서는 보이지 않습니다(`useDesktopApp() === false`일 때만). 모바일 폭에서도 숨깁니다
* 닫을 수 있고, 닫으면 이 브라우저에서 다시 보이지 않습니다(localStorage, 접근이 막혀도 화면은 정상)
* 링크 클릭은 기존 `desktop_download_clicked` 이벤트로 남깁니다
* 프로젝트가 하나도 없는 온보딩 화면에서는 보이지 않습니다

## 안 하는 것

OS별 맞춤 다운로드 버튼, 서버 저장(닫음 상태는 브라우저 안), Zoom·Webex 등 특정 앱 지원 약속(도움말과 같은 수준으로만 말합니다).
```

### Linear 댓글 원문

#### 댓글 55815d52-1038-4809-9028-278ee67891e0

```json
{
  "id": "55815d52-1038-4809-9028-278ee67891e0",
  "attachments": [],
  "createdAt": "2026-10-16T07:39:02.653Z",
  "updatedAt": "2026-10-16T07:39:02.439Z",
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
- 대시보드(모든 노트·프로젝트 목록)의 제목 아래, 목록 위에 「온라인 회의도 기록하세요」 카드를 둡니다. 모니터 다운로드 아이콘과 「데스크톱 앱 받기」 링크(`/download`), 닫기 버튼이 있습니다
- 브라우저에서만 보입니다. 데스크톱 앱 안과 하이드레이션 중에는 그리지 않고, 모바일 폭(md 미만)에서도 숨깁니다
- 닫으면 이 브라우저에 기억합니다(localStorage). 저장이 막혀도 화면은 정상입니다
- 링크 클릭은 기존 `desktop_download_clicked`로 남깁니다
- 검증: vitest 2447개(카드 단위 테스트 5개 추가), lint·typecheck·build, codex 리뷰 지적 없음. 목 환경 화면을 Playwright로 찍어 확인했습니다

**안 된 것**
- 프로젝트가 없는 온보딩 화면에는 카드를 두지 않았습니다(범위 밖)
- 카드 문구는 「컴퓨터에서 나는 소리까지 녹음해 화상회의 상대방의 목소리도 담을 수 있습니다」로, 도움말과 같은 수준입니다. Zoom·Webex 등 개별 앱 지원은 약속하지 않습니다
- main 배포 전에 서명된 릴리즈가 나와야 합니다(APP-1123과 같은 이유)

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1124",
  "uuid": "4175a42a-1724-454f-a1f8-38fbd1cb1911",
  "title": "대시보드에 온라인 회의를 기록하는 데스크톱 앱 안내 카드를 둡니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1124/대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내-카드를-둡니다",
  "gitBranchName": "feature/app-1124-대시보드에-온라인-회의를-기록하는-데스크톱-앱-안내",
  "createdAt": "2026-10-16T07:34:52.518Z",
  "updatedAt": "2026-10-16T09:28:11.343Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:39:03.991Z",
  "startedAt": "2026-10-16T07:34:52.591Z",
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
      "startedAt": "2026-10-16T07:34:52.518Z",
      "endedAt": "2026-10-16T07:39:04.005Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:39:04.005Z",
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
        "id": "APP-1136",
        "title": "대시보드 데스크톱 앱 카드에도 웹과 앱의 차이 보기(?) 버튼을 둡니다"
      },
      {
        "id": "APP-1126",
        "title": "사이드바에 데스크톱 앱 받기 항목과 웹·앱 차이 설명 창을 둡니다"
      }
    ],
    "duplicateOf": null
  }
}
```

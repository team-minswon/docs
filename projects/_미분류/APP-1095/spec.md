# APP-1095 — Mac 메뉴 막대 팝오버가 다른 데스크탑(Space)에서 안 열리고 창이 있던 Space로 화면이 넘어간다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1095/mac-메뉴-막대-팝오버가-다른-데스크탑space에서-안-열리고-창이-있던-space로-화면이-넘어간다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

데스크탑 여러 개(Mission Control Space)를 쓸 때, 메뉴 막대 아이콘을 눌러도 팝오버가 지금 보는 데스크탑에 뜨지 않고 팝오버 창이 마지막에 있던 데스크탑으로 화면이 넘어갑니다. 「HeyMoa 열기」로 여는 메인 창도 같습니다. `meeting-popover.ts` 의 팝오버 `BrowserWindow` 가 Space 를 가리지 않는 설정이 없고, 메인 창은 `window.show()`·`focus()` 만 부릅니다(`recording-tray.ts`·`main.ts`).

## 할 일

* 팝오버 창을 모든 데스크탑에서 보이게 합니다(`setVisibleOnAllWorkspaces(true, { visibleOnFullScreen, skipTransformProcessType })`, 풀스크린 앱 위에서도 뜨도록 `pop-up-menu` 레벨). Dock 아이콘이 사라지지 않게 `skipTransformProcessType` 를 켭니다
* 메인 창을 열 때(메뉴 막대·두 번째 실행·Dock 활성화) 지금 보는 Space 로 가져옵니다: 열기 직전에 모든 Space 에 보이게 했다가 바로 되돌립니다
* macOS 에서만 적용합니다. 단위 테스트를 맞춥니다

## 안 하는 것

* 창이 여러 모니터에 걸칠 때의 위치 기억

## 배포

* 네이티브 변경이라 앱 새 빌드가 필요합니다. Space 동작은 실제 Mac 에서만 확인됩니다
```

## 댓글 원문

### 댓글 d6fe0e2f-994a-4729-8998-f59044f13ceb

```json
{
  "id": "d6fe0e2f-994a-4729-8998-f59044f13ceb",
  "attachments": [],
  "createdAt": "2026-10-13T12:59:48.704Z",
  "updatedAt": "2026-10-13T12:59:48.685Z",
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
머지: dev·main (squash 후 main ff, 커밋 제목 `[APP-1095]`)

**된 것**
- 팝오버 창: macOS 에서 모든 데스크탑(Space)에 보이게(`setVisibleOnAllWorkspaces`, 풀스크린 위 표시, Dock 변환 생략) 하고 `pop-up-menu` 레벨로 둡니다. 메뉴 막대를 누른 데스크탑에 뜹니다
- 메인 창: 메뉴 막대·두 번째 실행·Dock 활성화·로그인 복귀로 열 때 `showOnCurrentSpace` 가 모든 Space 에 보이게 했다가 되돌려, 지금 보는 Space 에 띄웁니다
- 검증: desktop 124·lint·typecheck 통과, codex 리뷰 지적 없음

**안 된 것**
- 실제 Mac 의 Space 전환·풀스크린 위 동작은 확인하지 못했습니다. 메인 창을 Space 에 다시 고정하는 순서(켰다 끄기)가 기대대로 되는지 실기기에서 봐야 합니다
- 반영에는 앱 새 빌드가 필요합니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1095",
  "uuid": "bc8d1de6-2611-4a99-ba1d-50cc6d121ff1",
  "title": "Mac 메뉴 막대 팝오버가 다른 데스크탑(Space)에서 안 열리고 창이 있던 Space로 화면이 넘어간다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1095/mac-메뉴-막대-팝오버가-다른-데스크탑space에서-안-열리고-창이-있던-space로-화면이-넘어간다",
  "gitBranchName": "feature/app-1095-mac-메뉴-막대-팝오버가-다른-데스크탑space에서-안",
  "createdAt": "2026-10-13T12:57:47.597Z",
  "updatedAt": "2026-10-13T12:59:47.617Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T12:59:47.559Z",
  "startedAt": "2026-10-13T12:57:47.767Z",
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
    "Bug"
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
      "startedAt": "2026-10-13T12:57:47.597Z",
      "endedAt": "2026-10-13T12:59:47.588Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T12:59:47.588Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

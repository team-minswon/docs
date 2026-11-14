# APP-1568 — 데스크톱 0.1.5 공개 릴리스와 Homebrew 배포 정보를 갱신합니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1568/데스크톱-015-공개-릴리스와-homebrew-배포-정보를-갱신합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선" />의 데스크톱 기능 개선을 사용자가 설치할 수 있도록 공개 배포 저장소 `team-minswon/homebrew-tap`의 0.1.5 릴리스·cask·설치 안내를 갱신합니다.

## 하는 것

* 서명·공증된 Mac ARM 및 Windows x64 산출물과 업데이트 메타데이터·고정 파일·SHA256SUMS를 같은 draft에 준비하고 검증 후 공개합니다.
* 공개 파일의 해시·크기·업데이트 피드를 재검증하고 Homebrew cask를 0.1.5로 갱신합니다.
* 자동 업데이트 기본 켜짐(신규·미설정), 명시적 끄기 보존, 녹음·미전송 오디오 보호를 README와 caveats에 반영합니다.

## 완료 기준

* 공개 latest 다운로드와 업데이트 피드가 0.1.5 파일을 가리킵니다.
* cask 생성 테스트·Ruby 문법·brew audit을 통과하고 tap main에 게시합니다.

## 안 하는 것

Windows 코드 서명 도입, Intel Mac 신규 배포, 사용자 녹음 강제 종료는 포함하지 않습니다.
```

### Linear 댓글 원문

#### 댓글 feda89ff-c636-4b2e-9f79-3a196512b3a3

```json
{
  "id": "feda89ff-c636-4b2e-9f79-3a196512b3a3",
  "attachments": [],
  "createdAt": "2026-11-11T10:19:49.443Z",
  "updatedAt": "2026-11-11T10:19:49.419Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 배포 완료 기록입니다. [0.1.5 공개 릴리스](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.5), [서명·공증 및 실제 업데이트 설치 CI](https://github.com/team-minswon/heymoa-web/actions/runs/42989711561), tap main `56f2351c1f24f0f1993b29989f0fff8f28e10aba`를 확인했습니다. 공개 파일·피드의 크기/해시와 brew audit이 통과했고, 이 Mac의 /Applications/HeyMoa.app도 0.1.5입니다. 로컬 설치는 정상 종료 후 검증된 번들 교체 방식으로 진행했으며, 로컬 앱 내 재시작 경로를 성공으로 기록하지 않습니다. 실제 설치 앱에서 불투명도 95%→100%를 조작했고 PostHog `desktop_panel_opacity_changed` 수신(2026-11-11 18:24 KST)까지 확인했습니다. 추가 회의 목록·요약 조회 및 갱신 개선은 APP-1567의 0.1.6 범위로 이어갑니다. Windows 실물 오디오·SmartScreen은 확인하지 않았고 Windows 설치 파일은 서명 없는 베타입니다.
```

#### 댓글 29b55446-5834-47a8-b73b-468fd712bf8f

```json
{
  "id": "29b55446-5834-47a8-b73b-468fd712bf8f",
  "attachments": [],
  "createdAt": "2026-11-11T08:16:38.463Z",
  "updatedAt": "2026-11-11T08:16:38.438Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
APP-1567의 로컬 병합 커밋을 main에 게시한 뒤 Mac·Windows 패키지 빌드를 실행하겠습니다. 두 OS의 실제 업데이트 설치·설정 보존 검사를 통과한 파일을 같은 draft에 모아 공개하고, 공개 해시·피드 검증 후 cask와 설치 안내를 갱신하겠습니다. 사용자 기기의 재시작은 녹음 보호 검사가 허용할 때만 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1568",
  "uuid": "6efa27c4-8c92-4932-98f6-9e5a25c7edf8",
  "title": "데스크톱 0.1.5 공개 릴리스와 Homebrew 배포 정보를 갱신합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1568/데스크톱-015-공개-릴리스와-homebrew-배포-정보를-갱신합니다",
  "gitBranchName": "feature/app-1568-데스크톱-015-공개-릴리스와-homebrew-배포",
  "createdAt": "2026-11-11T08:15:54.413Z",
  "updatedAt": "2026-11-11T10:19:51.251Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T10:19:51.209Z",
  "startedAt": "2026-11-11T08:15:54.503Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "homebrew-tap",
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
      "startedAt": "2026-11-11T08:15:54.413Z",
      "endedAt": "2026-11-11T10:19:51.242Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T10:19:51.242Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "parentId": "APP-1567",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1568",
  "uuid": "6efa27c4-8c92-4932-98f6-9e5a25c7edf8",
  "title": "데스크톱 0.1.5 공개 릴리스와 Homebrew 배포 정보를 갱신합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1567",
  "createdAt": "2026-11-11T08:15:54.413Z",
  "updatedAt": "2026-11-11T10:19:51.251Z",
  "url": "https://linear.app/minswon/issue/APP-1568/데스크톱-015-공개-릴리스와-homebrew-배포-정보를-갱신합니다"
}
```

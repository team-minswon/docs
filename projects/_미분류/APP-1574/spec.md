# APP-1574 — 데스크톱 0.1.6 공개 릴리스와 Homebrew 갱신

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1574/데스크톱-016-공개-릴리스와-homebrew-갱신)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선" />에서 개선한 메뉴 막대의 회의 목록·요약·타임라인 조회와 갱신 동작을 기존 설치 사용자에게 배포합니다. 변경 대상은 공개 배포 저장소 `team-minswon/homebrew-tap`의 릴리스와 cask입니다.

## 하는 것

- [ ] 검증된 Mac ARM 서명·공증 파일과 Windows x64 설치 파일, 업데이트 피드·고정 파일·SHA256SUMS를 같은 draft에 준비해 공개합니다.
- [ ] 공개 바이트·해시·피드 검증 후 cask를 갱신하고 테스트·brew audit을 통과합니다.

## 안 하는 것

Windows 코드 서명, Intel Mac 신규 배포, 사용자 녹음 강제 종료는 포함하지 않습니다.

## 완료 기준

- [ ] 최신 공개 릴리스와 고정 다운로드·업데이트 피드가 같은 0.1.6 산출물을 가리킵니다.
- [ ] Homebrew main에 검증된 cask가 게시되고, 이 Mac의 업데이트 결과를 실제 상태로 기록합니다.

우선순위는 기존 설치 사용자의 기능 개선 배포이므로 Medium으로 둡니다.

선행: <issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선" />
```

### Linear 댓글 원문

#### 댓글 7cc8ec09-384a-4ecf-8855-4093b2d56353

```json
{
  "id": "7cc8ec09-384a-4ecf-8855-4093b2d56353",
  "attachments": [],
  "createdAt": "2026-11-11T11:22:21.282Z",
  "updatedAt": "2026-11-11T11:22:21.173Z",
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
⑤ 0.1.6 공개와 Homebrew 갱신을 완료했습니다. [공개 릴리스](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.6)는11개 파일 전부 draft의 로컬 크기·SHA256과 일치한 뒤 공개했습니다. 공개 manifest(양 OS 실제 다운로드 바이트)·latest.yml/latest-mac.yml 검증, cask생성4테스트·Ruby문법·brew audit --online 통과. tap main `658fefa` 게시 및 설치된 tap동기화 완료입니다. [CI43005956446](https://github.com/team-minswon/heymoa-web/actions/runs/43005956446) 재실행에서 Mac·Windows 실제 설치와 프로필 보존, Mac서명·공증 검사가 통과했습니다. 이 Mac에서도 앱 설정의 재시작을 키보드로 실행해 실제0.1.6과 최신 버전 표시를 확인했고, 설치 번들의 codesign/spctl도 통과했습니다. 수동 번들 교체나 강제 종료는 하지 않았습니다. 초기 정상 종료에서는 적용 전 상태였으므로 자동 종료 설치 경로를 로컬 성공으로 기록하지 않습니다. 실제 재실행에서 랜딩에 머무는 웹 진입 문제는 별도 후속 이슈로 이어갑니다. Windows 파일은 서명 없는 베타이며 실물 오디오·SmartScreen 수용은 하지 않았습니다.
```

#### 댓글 fbe5035b-5eab-47a6-9443-aa57a591e999

```json
{
  "id": "fbe5035b-5eab-47a6-9443-aa57a591e999",
  "attachments": [],
  "createdAt": "2026-11-11T10:56:20.157Z",
  "updatedAt": "2026-11-11T10:56:20.119Z",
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
Windows job은 실제 업데이트 설치·녹음/미전송 오디오 차단·프로필 보존까지 통과했고 받은 latest.yml 바이트/크기/SHA512 검증도 통과했습니다. Mac job은 패키징·공증 및 다운로드/보호 smoke를 통과했지만 test-update-install.mjs:274의 교체 후 Playwright 재연결에서 앱이 exit0으로 종료돼 실패했습니다. 교체된 ASAR 버전 검사는 그 앞에서 통과했으며, 자동 재실행 앱과 테스트 재실행의 단일 인스턴스 잠금 경합으로 추정합니다. 공개는 보류하고 같은 소스32d53bf3의 실패한 Mac job만 재실행해 확인합니다. 아직 Mac 실제 설치 수용 성공으로 기록하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1574",
  "uuid": "1a32789f-172a-4a86-bc77-31d3282673cd",
  "title": "데스크톱 0.1.6 공개 릴리스와 Homebrew 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1574/데스크톱-016-공개-릴리스와-homebrew-갱신",
  "gitBranchName": "feature/app-1574-데스크톱-016-공개-릴리스와-homebrew",
  "createdAt": "2026-11-11T10:20:07.246Z",
  "updatedAt": "2026-11-11T11:22:22.744Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T11:22:22.724Z",
  "startedAt": "2026-11-11T10:20:07.326Z",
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
      "startedAt": "2026-11-11T10:20:07.246Z",
      "endedAt": "2026-11-11T11:22:22.738Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T11:22:22.738Z",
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
  "id": "APP-1574",
  "uuid": "1a32789f-172a-4a86-bc77-31d3282673cd",
  "title": "데스크톱 0.1.6 공개 릴리스와 Homebrew 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1567",
  "createdAt": "2026-11-11T10:20:07.246Z",
  "updatedAt": "2026-11-11T11:22:22.744Z",
  "url": "https://linear.app/minswon/issue/APP-1574/데스크톱-016-공개-릴리스와-homebrew-갱신"
}
```

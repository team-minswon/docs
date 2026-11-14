# APP-1581 — 데스크톱 0.1.7 공개 릴리스와 Homebrew 갱신

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1581/데스크톱-017-공개-릴리스와-homebrew-갱신)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="8ca6edae-c96f-452a-8289-4fce2ef52f6c" label="APP-1580" href="https://linear.app/minswon/issue/APP-1580/메뉴-막대-회의록의-여백과-중첩-배경-때문에-읽는-공간이-부족합니다" />에서 개선한 작은 회의 창의 목록·타임라인 위계와 모션, 불투명도 범위를 기존 설치 사용자에게 배포합니다. 변경 대상은 공개 배포 저장소 team-minswon/homebrew-tap의 릴리스와 cask입니다. 소스는 heymoa-web main d01a8a85d96c8cf60a30a6b2066e4e3df2a4e05a이며 CI43018355953에서 플랫폼별 검증을 수행합니다.

## 하는 것

* Mac ARM 서명·공증 및 Windows x64 설치·업데이트·프로필 보존 검증을 통과한 산출물을 같은 draft에 준비해 공개합니다.
* 고정 파일·업데이트 피드·SHA256SUMS와 공개 바이트를 검증한 뒤 Homebrew cask를 갱신하고 테스트·audit을 통과합니다.
* 이 Mac에서는 녹음·미전송 오디오 보호를 유지한 앱 내 업데이트로 설치 결과를 확인합니다.

## 안 하는 것

Windows 코드 서명, Intel Mac 신규 파일, 사용자 녹음 강제 종료, 업데이트 보호 완화는 포함하지 않습니다.

## 완료 기준

* 최신 공개 릴리스·고정 다운로드·업데이트 피드가 같은0.1.7 산출물을 가리킵니다.
* Homebrew main에 검증된 cask가 게시됩니다.
* 이 Mac의 실제 적용 여부와 PostHog 수신, 수동 검증하지 못한 범위를 기록합니다.

기존 설치 사용자에게 승인된 개선을 전달하는 배포 작업이므로 Medium으로 둡니다.
```

### Linear 댓글 원문

#### 댓글 4c418662-fbb1-4ab9-ad24-e09cb9cce995

```json
{
  "id": "4c418662-fbb1-4ab9-ad24-e09cb9cce995",
  "attachments": [],
  "createdAt": "2026-11-11T12:33:48.688Z",
  "updatedAt": "2026-11-11T12:33:48.643Z",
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
공개 릴리스: https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.7
Homebrew: https://github.com/team-minswon/homebrew-tap/commit/84c79eb
CI: https://github.com/team-minswon/heymoa-web/actions/runs/43018355953

**된 것**
- 소스d01a8a85의 Mac ARM·Windows x64 빌드, 실제 설치·업데이트·프로필 보존·보호 검사가 모두 성공했습니다. Mac 서명·공증·staple도 통과했습니다.
- 새 폴더의0.1.7 산출물11개를 준비해 로컬 피드·해시·ASAR allowlist와 실제 버전·레이아웃·20% 경계·클릭 보호 코드를 확인했습니다. draft441660413의 모든 파일 크기와 GitHub SHA256이 로컬과 일치했습니다. alstn113 계정으로21:26KST에 정식 공개했습니다. 기존0.1.6 파일은 교체하지 않았습니다.
- release-manifest의 공개 바이트 검증이 통과했고 공개 latest-mac.yml/latest.yml은 로컬 검증본과 바이트 단위로 같았습니다. heymoa.app의 Mac·Windows 고정 주소도 최신 고정 파일로 연결됩니다.
- Mac ZIP SHA256은 cb5dd33739ed0706fedfc0d11f8db5e0f24dd5d4c470cf44765a325588c05f78입니다. cask 생성의 공개 재다운로드 검증, 관련3테스트, Ruby 문법, 온라인 brew audit이 통과했습니다. source main과 이 Mac의 installed tap을84c79eb로 맞췄고 모두 clean입니다.
- /Applications/HeyMoa.app은0.1.6→0.1.7을 실제 앱 내 재시작으로 적용했습니다. 현재0.1.7·최신 버전, 로그인·자동 업데이트 선택 보존, 불투명도20%→100% 복원과 기존 핀·위치 보존을 확인했습니다. 설치 앱 codesign deep/strict와 spctl Notarized Developer ID도 통과했습니다. 수동 번들 교체·강제 종료·사용자 녹음 중지는 하지 않았습니다.
- PostHog659761 실제 수신: installing21:27:25 UUID01a1ca93-ca24-7339-9287-4059fb02cf9e → current0.1.7 21:27:32 UUID01a1ca93-e55b-7554-9fc5-4122ab71ad45. 불투명도0.2 21:28:33 UUID01a1ca94-d424-736f-bd5e-6ee518bfb47b →1.0 21:28:40 UUID01a1ca94-edac-7e00-8118-4eaa5411d37d.

**안 된 것**
- Windows 코드 서명·실기기 오디오·SmartScreen 수동 검증은 포함하지 않았습니다. Windows는 서명 없는 베타입니다.
- 실제 트레이 팝업 수동 조작은 도구 접근 제약으로 미확인입니다. renderer 캡처·자동검사·동일한 설치 ASAR 코드와 실제 업데이트·설정 조작을 구분해 기록했습니다.

**설계와 달라진 것**
- 없습니다. Mac·Windows가 모두 통과한 같은0.1.7 파일만 공개했고 보호 조건은 유지했습니다.
```

#### 댓글 a60f3784-19a3-444b-aba5-b5abe80948b6

```json
{
  "id": "a60f3784-19a3-444b-aba5-b5abe80948b6",
  "attachments": [],
  "createdAt": "2026-11-11T12:20:58.149Z",
  "updatedAt": "2026-11-11T12:20:58.116Z",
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
검증한 main 소스 d01a8a85의0.1.7 산출물을 준비합니다.
Windows 실제 설치·업데이트·프로필 보존은 통과했고 Mac의 같은 검증을 확인 중입니다.
플랫폼 모두 통과한 파일만 새 임시 폴더에서 피드·해시·서명 검증한 뒤 같은 draft에 게시합니다.
공개 바이트와 Homebrew audit 뒤 이 Mac에서 앱 내 업데이트 결과를 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1581",
  "uuid": "9d5d1dda-6327-4da4-b714-f3035c1b91e9",
  "title": "데스크톱 0.1.7 공개 릴리스와 Homebrew 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1581/데스크톱-017-공개-릴리스와-homebrew-갱신",
  "gitBranchName": "feature/app-1581-데스크톱-017-공개-릴리스와-homebrew",
  "createdAt": "2026-11-11T12:20:10.192Z",
  "updatedAt": "2026-11-11T12:33:47.467Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T12:33:47.383Z",
  "startedAt": "2026-11-11T12:20:10.749Z",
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
      "startedAt": "2026-11-11T12:20:10.192Z",
      "endedAt": "2026-11-11T12:33:47.451Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T12:33:47.451Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "parentId": "APP-1580",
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
  "id": "APP-1581",
  "uuid": "9d5d1dda-6327-4da4-b714-f3035c1b91e9",
  "title": "데스크톱 0.1.7 공개 릴리스와 Homebrew 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1580",
  "createdAt": "2026-11-11T12:20:10.192Z",
  "updatedAt": "2026-11-11T12:33:47.467Z",
  "url": "https://linear.app/minswon/issue/APP-1581/데스크톱-017-공개-릴리스와-homebrew-갱신"
}
```

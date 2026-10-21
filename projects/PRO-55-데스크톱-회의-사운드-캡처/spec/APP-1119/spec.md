# APP-1119 — 데스크톱 Mac 앱에 Developer ID 서명과 Apple 공증을 적용합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1119/데스크톱-mac-앱에-developer-id-서명과-apple-공증을-적용합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

Apple Developer Program에 가입해 Developer ID 인증서와 App Store Connect API 키를 마련했습니다. 지금 Mac 설치 파일은 `identity: null`인 unsigned beta라 설치할 때 "확인되지 않은 개발자" 경고가 뜹니다.

## 할 일

* Mac 빌드에 hardened runtime, entitlements(마이크 `audio-input` 포함), 공증(notarize)을 켭니다
* `desktop-artifacts.yml` Mac job이 repository secret(`MAC_CERT_P12_BASE64`, `MAC_CERT_PASSWORD`, `APPLE_API_KEY_P8_BASE64`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`)으로 서명·공증하게 합니다. secret이 없으면 unsigned로 조용히 넘어가지 않고 실패합니다
* 빌드 뒤 `codesign`·`stapler`·`spctl`로 서명과 공증을 검증합니다
* Windows는 이번 범위가 아닙니다

## 안 하는 것

GitHub Release 게시, Homebrew cask, 자동 업데이트, Windows 코드 서명. 문서(`apps/desktop/docs/release.md`)는 CI에서 실제 공증이 통과한 뒤 사실대로 고칩니다.

## 확인 기준

수동 실행한 Build HeyMoa Desktop(dev)의 Mac arm64·Intel job에서 서명·공증 검증 단계가 통과합니다.
```

### Linear 댓글 원문

#### 댓글 25317793-d13a-4d54-a385-56ec955797f6

```json
{
  "id": "25317793-d13a-4d54-a385-56ec955797f6",
  "attachments": [],
  "createdAt": "2026-10-16T09:50:55.766Z",
  "updatedAt": "2026-10-16T09:50:55.711Z",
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
머지: 70fddc0 (dev, 로컬 squash), 이후 보강 871e3ca·fab0aa3. dev와 main 모두 반영됐습니다.

**된 것**
- Mac 빌드에 hardened runtime, entitlements(마이크 `audio-input` 포함), 공증을 켰고, `desktop-artifacts.yml`의 Mac job이 repository secret 5개로 서명·공증합니다. secret이 하나라도 비면 unsigned로 넘어가지 않고 실패합니다
- 빌드 뒤 `codesign`·`stapler`·`spctl`로 서명과 공증을 검증하는 단계를 두었습니다. Mac job에 40분 상한, 서명·공증 상세 로그, Apple 서버 연결 오류에 대한 패키징 재시도(최대 3번)를 더했습니다
- 서명 릴리즈 0.1.0·0.1.1이 CI에서 Mac arm64·Intel 모두 통과했고, 받은 산출물에서 `Developer ID Application: minsu kim`, hardened runtime, staple, `Notarized Developer ID`를 확인했습니다. 내 Mac에서 공개 URL·Homebrew로 받아 설치해 Gatekeeper 경고 없이 열리는 것도 확인했습니다
- 공증 시간: 첫 계정은 약 30분, 이후 약 4분

**안 된 것**
- Windows 코드 서명은 이번 범위가 아닙니다(베타·서명 없음 안내)

**설계와 달라진 것**
- 처음에는 시간 상한만 두었으나, Intel 러너에서 staple이 Apple 서버(CloudKit)에 닿지 못해 두 번 실패해 재시도를 추가했습니다(APP-1125)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1119",
  "uuid": "7ef1eda8-4f76-49c1-b459-32a059b0a969",
  "title": "데스크톱 Mac 앱에 Developer ID 서명과 Apple 공증을 적용합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1119/데스크톱-mac-앱에-developer-id-서명과-apple-공증을-적용합니다",
  "gitBranchName": "feature/app-1119-데스크톱-mac-앱에-developer-id-서명과-apple-공증을",
  "createdAt": "2026-10-16T06:01:54.602Z",
  "updatedAt": "2026-10-16T09:50:57.339Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T09:50:57.310Z",
  "startedAt": "2026-10-16T06:01:54.732Z",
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
      "startedAt": "2026-10-16T06:01:54.602Z",
      "endedAt": "2026-10-16T09:50:57.332Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T09:50:57.332Z",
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
        "id": "APP-1125",
        "title": "데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다"
      },
      {
        "id": "APP-1123",
        "title": "웹의 데스크톱 앱 안내를 Mac 정식 출시로 바꿉니다 (Windows는 베타 유지)"
      }
    ],
    "duplicateOf": null
  }
}
```

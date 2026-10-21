# APP-1133 — homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1133/homebrew-tap-cask를-서명된-010으로-갱신하고-unsigned-안내를-걷어냅니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

서명·공증된 `desktop-v0.1.0` 릴리즈가 공개됐습니다(사용자가 Publish). 공개 파일은 `release-manifest.mjs`로 해시·크기를 확인했습니다. 공개 tap의 cask는 아직 beta.1(서명 없음)을 가리킵니다.

## 할 일

* tap 저장소에서 `scripts/update-cask.mjs 0.1.0`으로 `Casks/heymoa.rb`의 버전·sha256을 갱신합니다(공개된 두 Mac ZIP을 다시 검증합니다)
* cask caveats의 「unsigned beta … Gatekeeper」 문구와 README의 「현재 베타는 서명·공증이 적용되지 않아…」 문장을 지우고 서명된 앱에 맞게 고칩니다
* `brew audit`과 실제 설치로 확인하고, 웹 `main`을 올립니다(웹 문구는 dev에 이미 있음)

## 안 하는 것

Windows cask(없음), 자동 업데이트.
```

### Linear 댓글 원문

#### 댓글 0f428cd2-b1ce-4a81-97a5-8a0f1dc59ae8

```json
{
  "id": "0f428cd2-b1ce-4a81-97a5-8a0f1dc59ae8",
  "attachments": [],
  "createdAt": "2026-10-16T08:28:22.544Z",
  "updatedAt": "2026-10-16T08:28:22.512Z",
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
머지: tap `a1a30fd` (main), 웹 main 승격 `3eb807a`

**된 것**
- 공개된 `desktop-v0.1.0`의 두 Mac ZIP 해시·크기를 다시 검증해 `Casks/heymoa.rb`를 0.1.0으로 갱신했습니다(sha256 arm `e440fd89…`, intel `beabfc38…`). 한 token `heymoa`를 유지합니다
- cask caveats의 「unsigned beta… Gatekeeper」 문구를 「signed with a Developer ID certificate and notarized by Apple」로, README의 「서명·공증이 적용되지 않아…」 문장을 「Mac 앱은 Apple 서명·공증을 받았습니다」로 고치고 생성 스크립트와 테스트(4개 통과)도 맞췄습니다
- `release-manifest.mjs`로 공개 파일 해시·크기를 확인했고(downloads.json), 웹 `main`을 `dev`로 fast-forward해 운영 배포가 시작됩니다(APP-1123·1124·1126·1127·1129·1131·1132 포함)

**안 된 것**
- `brew audit`은 이 Mac의 Command Line Tools가 낡아 실행하지 못했습니다(`sudo xcode-select --install` 필요)
- 실제 `brew install --cask` 설치는 아직입니다
- `downloads.json`의 `signing` 필드가 여전히 `unsigned-beta`로 나옵니다(manifest 도구가 서명 상태를 보지 않아 고정값). 웹에서 쓰는 곳은 없습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1133",
  "uuid": "cffc787d-365f-4ef4-867e-19ff33f336bd",
  "title": "homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1133/homebrew-tap-cask를-서명된-010으로-갱신하고-unsigned-안내를-걷어냅니다",
  "gitBranchName": "feature/app-1133-homebrew-tap-cask를-서명된-010으로-갱신하고-unsigned",
  "createdAt": "2026-10-16T08:26:04.728Z",
  "updatedAt": "2026-10-16T09:33:24.768Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:28:23.773Z",
  "startedAt": "2026-10-16T08:26:04.797Z",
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
      "startedAt": "2026-10-16T08:26:04.728Z",
      "endedAt": "2026-10-16T08:28:23.793Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:28:23.793Z",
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
        "id": "APP-1130",
        "title": "데스크톱 릴리즈를 draft로 만들고 사용자가 Publish로 승인하게 합니다"
      },
      {
        "id": "APP-1125",
        "title": "데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다"
      },
      {
        "id": "APP-1137",
        "title": "homebrew-tap cask를 0.1.1로 갱신합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

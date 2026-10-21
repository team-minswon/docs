# APP-1125 — 데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1125/데스크톱-앱-010-서명공증-릴리즈-파일을-준비합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

Mac 앱의 서명·공증은 CI에서 통과했습니다(<issue id="7ef1eda8-4f76-49c1-b459-32a059b0a969" href="https://linear.app/minswon/issue/APP-1119/데스크톱-mac-앱에-developer-id-서명과-apple-공증을-적용합니다">APP-1119</issue>, arm64 검증 통과). 이를 담은 첫 정식 버전 0.1.0 설치 파일을 만들어 게시할 수 있는 상태로 준비합니다. Windows는 이번 범위가 아닙니다(베타·서명 없음 유지).

## 할 일

* `apps/desktop/package.json` 버전을 0.1.0으로 올립니다(beta.1·beta.2보다 높은 버전으로 인식되어 `brew upgrade`가 이어집니다)
* dev에서 Build HeyMoa Desktop을 실행해 Mac arm64·Intel 두 job의 서명·공증·staple·spctl 검증이 모두 통과하는지 확인합니다
* 산출물(DMG·ZIP, SHA256SUMS)을 받아 로컬에서 `codesign`·`spctl`·`stapler`·checksum을 다시 확인합니다
* 게시 직전에 파일·checksum·릴리즈 본문을 사용자에게 알리고 승인받습니다

## 안 하는 것

GitHub Release 게시(승인 후 사용자 브라우저 `minswon-official`로), homebrew-tap cask 갱신(릴리즈 게시 뒤), main 푸시(웹 배포).
```

### Linear 댓글 원문

#### 댓글 40c32cdf-9892-455a-a06f-a9681bce7738

```json
{
  "id": "40c32cdf-9892-455a-a06f-a9681bce7738",
  "attachments": [],
  "createdAt": "2026-10-16T07:51:32.711Z",
  "updatedAt": "2026-10-16T07:51:32.694Z",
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
머지: fab0aa3 (dev, 로컬 squash). 릴리즈 게시는 사용자가 직접 합니다.

**된 것**
- 앱 버전을 0.1.0으로 올렸습니다(80e1196)
- 서명 빌드를 두 번 돌려 확인했습니다. Mac arm64는 codesign·stapler·spctl(`Notarized Developer ID`)까지 통과했고, 두 번째 run에서는 공증이 약 4분으로 줄었습니다(첫 계정은 30분대였습니다)
- Mac Intel은 electron-builder의 staple이 Apple 서버(CloudKit)에 닿지 못해 두 번 실패했습니다(`-1005 network connection was lost`). 서명·공증 자체는 성공했습니다. 그래서 Mac 패키징을 실패하면 최대 3번 다시 하게 했습니다. 재시도를 넣은 뒤로 Intel을 다시 돌리지는 않았습니다
- `apps/desktop/docs/release.md`를 「서명 릴리즈 절차 (Mac 0.1.0)」 8단계 표로 고쳤습니다(빌드 → 산출물 → 로컬 재확인 → 내 Mac 설치 확인 → Release 게시 → manifest → cask → 웹 main 배포), 서명 확인 명령과 설치 확인 방법 포함

**안 된 것**
- 재시도를 넣은 workflow로 Intel Mac 빌드가 통과하는지는 확인 전입니다(릴리즈 직전 한 번 돌려야 합니다)
- GitHub Release 게시, cask 갱신, main 푸시는 하지 않았습니다. cask caveats와 README의 「unsigned beta」 문구를 지우는 것까지 문서에 적어 두었습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1125",
  "uuid": "774636fd-81a7-44b5-a1de-85c2e60a3d6b",
  "title": "데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1125/데스크톱-앱-010-서명공증-릴리즈-파일을-준비합니다",
  "gitBranchName": "feature/app-1125-데스크톱-앱-010-서명공증-릴리즈-파일을-준비합니다",
  "createdAt": "2026-10-16T07:40:11.250Z",
  "updatedAt": "2026-10-16T08:34:54.908Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:51:33.970Z",
  "startedAt": "2026-10-16T07:40:11.320Z",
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
      "startedAt": "2026-10-16T07:40:11.250Z",
      "endedAt": "2026-10-16T07:51:33.985Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:51:33.985Z",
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
        "id": "APP-1119",
        "title": "데스크톱 Mac 앱에 Developer ID 서명과 Apple 공증을 적용합니다"
      },
      {
        "id": "APP-1135",
        "title": "데스크톱 앱 0.1.1 서명·공증 릴리즈 draft를 준비합니다"
      },
      {
        "id": "APP-1134",
        "title": "온보딩의 컴퓨터 소리 안내가 첫 녹음 전에는 설정 목록에 HeyMoa가 없다는 것을 말하게 합니다"
      },
      {
        "id": "APP-1133",
        "title": "homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다"
      },
      {
        "id": "APP-1130",
        "title": "데스크톱 릴리즈를 draft로 만들고 사용자가 Publish로 승인하게 합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

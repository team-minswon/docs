# APP-1135 — 데스크톱 앱 0.1.1 서명·공증 릴리즈 draft를 준비합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1135/데스크톱-앱-011-서명공증-릴리즈-draft를-준비합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

0.1.0 온보딩의 컴퓨터 소리 안내가 첫 설치 직후에는 거짓이었습니다(<issue id="777c9472-394e-41ab-bc68-91850f6f507a" href="https://linear.app/minswon/issue/APP-1134/온보딩의-컴퓨터-소리-안내가-첫-녹음-전에는-설정-목록에-heymoa가-없다는-것을-말하게-합니다">APP-1134</issue>, dev에서 고침). 앱 코드 변경이라 반영하려면 새 버전이 필요합니다.

## 할 일

* 앱 버전을 0.1.1로 올립니다
* dev에서 서명 빌드를 돌려 Mac arm64·Intel·Windows 모두 통과하는지, 받은 산출물의 checksum·`codesign`·`stapler`·`spctl`을 확인합니다
* 공개 tap 저장소에 draft 릴리즈 `desktop-v0.1.1`을 만듭니다(파일 첨부). 공개(Publish)는 사용자가 직접 합니다

## 안 하는 것

릴리즈 공개, cask 갱신(공개 뒤), 앱 기능 변경(문구 한 줄뿐).
```

### Linear 댓글 원문

#### 댓글 d7d04500-ffdd-48ec-8031-98698509cdbf

```json
{
  "id": "d7d04500-ffdd-48ec-8031-98698509cdbf",
  "attachments": [],
  "createdAt": "2026-10-16T08:49:42.436Z",
  "updatedAt": "2026-10-16T08:49:42.415Z",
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
머지: 034b885 (dev, 로컬 squash). 릴리즈 공개는 사용자가 합니다.

**된 것**
- 앱 버전을 0.1.1로 올렸고(desktop 테스트 128개 통과), dev에서 서명 빌드를 돌렸습니다(run 38874676998). Mac arm64·Intel·Windows 모두 통과했습니다
- 받은 산출물을 로컬에서 확인했습니다: SHA256SUMS 5개 일치, 두 Mac 앱 모두 `codesign` 통과, Authority `Developer ID Application: minsu kim`, `stapler` 성공, `spctl`이 `Notarized Developer ID`, 앱 버전 0.1.1
- 공개 tap에 draft 릴리즈 `desktop-v0.1.1`을 만들고 Mac DMG·ZIP 4개, Windows EXE, SHA256SUMS를 붙였습니다. 공개하지 않았습니다

**안 된 것**
- 릴리즈 공개(Publish), cask 갱신(공개 뒤 `update-cask.mjs 0.1.1`), 설치 확인은 하지 않았습니다. 바뀐 것이 온보딩 문구 한 줄뿐이라 이번에 낼지는 사용자가 정합니다(안 내면 draft를 지우면 됩니다)

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1135",
  "uuid": "c31766a9-d03b-474b-b155-33500c727474",
  "title": "데스크톱 앱 0.1.1 서명·공증 릴리즈 draft를 준비합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1135/데스크톱-앱-011-서명공증-릴리즈-draft를-준비합니다",
  "gitBranchName": "feature/app-1135-데스크톱-앱-011-서명공증-릴리즈-draft를-준비합니다",
  "createdAt": "2026-10-16T08:34:54.297Z",
  "updatedAt": "2026-10-16T09:33:24.765Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:49:43.821Z",
  "startedAt": "2026-10-16T08:34:54.361Z",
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
      "startedAt": "2026-10-16T08:34:54.297Z",
      "endedAt": "2026-10-16T08:49:43.845Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:49:43.845Z",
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
        "id": "APP-1134",
        "title": "온보딩의 컴퓨터 소리 안내가 첫 녹음 전에는 설정 목록에 HeyMoa가 없다는 것을 말하게 합니다"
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

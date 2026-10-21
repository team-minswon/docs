# APP-1130 — 데스크톱 릴리즈를 draft로 만들고 사용자가 Publish로 승인하게 합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1130/데스크톱-릴리즈를-draft로-만들고-사용자가-publish로-승인하게-합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

지금 릴리즈 절차 문서는 사용자가 브라우저에서 처음부터 릴리즈를 만들어 게시하게 되어 있고 CLI 계정(`alstn113`)으로는 draft도 만들지 않게 했습니다. 사용자가 「draft는 Claude가 만들고, 승인은 내가 Publish로 한다」로 바꾸기로 했습니다.

## 할 일

* 0.1.0 Mac·Windows 설치 파일과 SHA256SUMS를 담은 draft 릴리즈 `desktop-v0.1.0`을 공개 tap 저장소(`team-minswon/homebrew-tap`)에 만듭니다. 서명·공증과 checksum은 게시 전에 로컬에서 다시 확인합니다
* `apps/desktop/docs/release.md`의 게시 규칙을 고칩니다: draft 생성은 CLI로 해도 되고, **Publish(공개)는 사용자가 직접** 누릅니다. 누가 공개했는지는 저장소 Activity·Audit log에서 확인합니다

## 안 하는 것

릴리즈 공개(Publish), cask 갱신, main 푸시.
```

### Linear 댓글 원문

#### 댓글 7ce321ce-0033-4df5-b208-edcfee593899

```json
{
  "id": "7ce321ce-0033-4df5-b208-edcfee593899",
  "attachments": [],
  "createdAt": "2026-10-16T08:14:31.573Z",
  "updatedAt": "2026-10-16T08:14:31.556Z",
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
머지: 65ab4a2 (dev, 로컬 squash)

**된 것**
- 서명 빌드 run(dev 55834e3)에서 Mac arm64·Intel·Windows 세 job이 모두 통과했습니다. Intel은 재시도를 넣은 뒤 처음으로 통과했습니다
- 받은 산출물로 로컬에서 다시 확인했습니다: SHA256SUMS 5개 일치, 두 Mac 앱 모두 `codesign --verify --deep --strict` 통과, Authority가 `Developer ID Application: minsu kim (W75JRZSAPM)`, hardened runtime, `stapler validate` 성공, `spctl`이 `source=Notarized Developer ID`, 앱 버전 0.1.0
- 공개 tap 저장소에 **draft** 릴리즈 `desktop-v0.1.0`을 만들고 Mac DMG·ZIP 4개, Windows EXE, SHA256SUMS를 붙였습니다(크기가 로컬 파일과 일치). 공개는 하지 않았습니다
- `release.md`의 게시 규칙을 「draft는 CLI로 만들 수 있고 공개(Publish)는 사용자가 직접」으로 고쳤습니다

**안 된 것**
- 릴리즈 공개(Publish)는 사용자가 합니다. 공개 뒤에 manifest 확인, cask 갱신(caveats 「unsigned beta」 삭제), 웹 main 푸시가 이어집니다
- 사용자가 브라우저로 받은 파일로 내 Mac 설치 확인(Gatekeeper)은 아직입니다
- 이 문서 변경은 코드가 아니라 codex 리뷰를 따로 받지 않았습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1130",
  "uuid": "567281fd-cf8d-4f1f-9995-1ace949fabc3",
  "title": "데스크톱 릴리즈를 draft로 만들고 사용자가 Publish로 승인하게 합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1130/데스크톱-릴리즈를-draft로-만들고-사용자가-publish로-승인하게-합니다",
  "gitBranchName": "feature/app-1130-데스크톱-릴리즈를-draft로-만들고-사용자가-publish로",
  "createdAt": "2026-10-16T08:13:24.941Z",
  "updatedAt": "2026-10-16T08:26:05.433Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:14:32.887Z",
  "startedAt": "2026-10-16T08:13:24.995Z",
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
      "startedAt": "2026-10-16T08:13:24.941Z",
      "endedAt": "2026-10-16T08:14:32.909Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:14:32.909Z",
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
        "id": "APP-1133",
        "title": "homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다"
      }
    ],
    "duplicateOf": null
  }
}
```

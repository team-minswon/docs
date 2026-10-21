# APP-1123 — 웹의 데스크톱 앱 안내를 Mac 정식 출시로 바꿉니다 (Windows는 베타 유지)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1123/웹의-데스크톱-앱-안내를-mac-정식-출시로-바꿉니다-windows는-베타-유지)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

Mac 앱이 Developer ID 서명·Apple 공증을 받게 되어(<issue id="7ef1eda8-4f76-49c1-b459-32a059b0a969" href="https://linear.app/minswon/issue/APP-1119/데스크톱-mac-앱에-developer-id-서명과-apple-공증을-적용합니다">APP-1119</issue>, arm64는 codesign·stapler·spctl 검증 통과) 「베타 · 서명 없음」 안내가 더는 맞지 않습니다. Windows는 아직 서명이 없고 실제 설치·녹음 검증이 진행 중이라 베타 안내를 유지합니다.

## 할 일

* `/download`, `/help`, `/help/desktop`, 랜딩(FAQ·works-with)의 문구에서 Mac은 베타·서명 없음·Gatekeeper 차단 안내를 걷어내고 정식으로 말합니다
* Windows는 「베타」와 SmartScreen 경고 안내를 그대로 둡니다
* 문구를 바꾼 곳의 테스트를 맞춥니다

## 순서와 제약

* 웹 문구는 `dev`에만 먼저 반영합니다. `main` **푸시(= 운영 배포)는 서명된 릴리즈를 게시하고 homebrew-tap cask를 갱신한 뒤에 합니다.** 그 전에 배포하면 옛 unsigned 파일을 받는 사용자에게 거짓 안내가 됩니다
* homebrew-tap(`Casks/heymoa.rb`의 버전·sha256·caveats, README)은 서명된 릴리즈 파일이 나온 뒤 `scripts/update-cask.mjs`로 갱신합니다. 이 이슈에서는 변경 목록만 정리합니다

## 안 하는 것

릴리즈 게시, cask 수정, Windows 문구 변경, 앱 버전 올리기.
```

### Linear 댓글 원문

#### 댓글 83284da2-91ec-4ae7-b68a-04a4fd6aef32

```json
{
  "id": "83284da2-91ec-4ae7-b68a-04a4fd6aef32",
  "attachments": [],
  "createdAt": "2026-10-16T07:33:02.410Z",
  "updatedAt": "2026-10-16T07:33:02.386Z",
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
- `/download`, `/help`, `/help/desktop`, 랜딩 FAQ·works-with에서 Mac의 「베타·서명 없음·실행 차단」 안내를 걷어내고, Mac은 Apple 서명·공증을 받은 앱이라고 말합니다
- Windows는 「베타」와 SmartScreen 경고, 실제 검증 진행 중 안내를 그대로 둡니다
- 도움말 최종 수정일을 2026년 10월 16일로 바꿨습니다
- 검증: vitest 2442개, lint·typecheck·build 통과, codex 리뷰 지적 없음. 남은 「베타」는 전부 Windows 문맥입니다

**안 된 것 (main 푸시 전에 필요)**
- **서명된 Mac 릴리즈가 아직 게시되지 않았습니다.** 지금 게시된 beta.1·beta.2 파일은 unsigned라, 이 문구를 운영에 올리면 옛 파일을 받는 사용자에게 거짓 안내가 됩니다
- Intel Mac 빌드는 stapler 네트워크 오류로 검증 단계에서 한 번 실패했습니다. 재시도를 넣었고 아직 다시 돌리지 않았습니다
- homebrew-tap 변경이 필요합니다: `Casks/heymoa.rb`의 `version`·`sha256`(릴리즈 게시 후 `scripts/update-cask.mjs`로 생성), caveats의 「unsigned beta」 문구 삭제, README의 「현재 베타는 서명·공증이 적용되지 않아…」 문장 삭제
- `apps/desktop/docs/release.md`의 「unsigned beta」 설명도 릴리즈 게시 뒤에 고칩니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1123",
  "uuid": "65f844cf-6d4d-4375-8730-c1a5854dedd0",
  "title": "웹의 데스크톱 앱 안내를 Mac 정식 출시로 바꿉니다 (Windows는 베타 유지)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1123/웹의-데스크톱-앱-안내를-mac-정식-출시로-바꿉니다-windows는-베타-유지",
  "gitBranchName": "feature/app-1123-웹의-데스크톱-앱-안내를-mac-정식-출시로-바꿉니다",
  "createdAt": "2026-10-16T07:30:38.837Z",
  "updatedAt": "2026-10-16T08:28:22.669Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:33:03.658Z",
  "startedAt": "2026-10-16T07:30:39.712Z",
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
      "startedAt": "2026-10-16T07:30:38.837Z",
      "endedAt": "2026-10-16T07:33:03.676Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:33:03.676Z",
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
        "id": "APP-1119",
        "title": "데스크톱 Mac 앱에 Developer ID 서명과 Apple 공증을 적용합니다"
      },
      {
        "id": "APP-1133",
        "title": "homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다"
      },
      {
        "id": "APP-1132",
        "title": "Windows 안내를 「베타」로만 간단히 적습니다 (검증 중 문구 정리)"
      },
      {
        "id": "APP-1126",
        "title": "사이드바에 데스크톱 앱 받기 항목과 웹·앱 차이 설명 창을 둡니다"
      },
      {
        "id": "APP-1125",
        "title": "데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다"
      },
      {
        "id": "APP-1124",
        "title": "대시보드에 온라인 회의를 기록하는 데스크톱 앱 안내 카드를 둡니다"
      }
    ],
    "duplicateOf": null
  }
}
```

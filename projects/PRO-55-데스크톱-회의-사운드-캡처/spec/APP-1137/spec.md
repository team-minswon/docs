# APP-1137 — homebrew-tap cask를 0.1.1로 갱신합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1137/homebrew-tap-cask를-011로-갱신합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

`desktop-v0.1.1`이 공개됐습니다(사용자가 Publish). cask는 아직 0.1.0을 가리킵니다.

## 할 일

* 공개 파일을 `release-manifest.mjs`로 확인하고, tap 저장소에서 `scripts/update-cask.mjs 0.1.1`로 `Casks/heymoa.rb`를 갱신합니다
* tap 테스트를 통과시키고 main에 올립니다

## 안 하는 것

릴리즈 본문 변경, Windows cask.
```

### Linear 댓글 원문

#### 댓글 9ee5aa71-8ee1-4834-917c-84cbbb7dac77

```json
{
  "id": "9ee5aa71-8ee1-4834-917c-84cbbb7dac77",
  "attachments": [],
  "createdAt": "2026-10-16T09:34:43.137Z",
  "updatedAt": "2026-10-16T09:34:43.067Z",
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
머지: tap main (cask 0.1.1)

**된 것**
- 공개된 `desktop-v0.1.1`의 파일을 `release-manifest.mjs`로 확인했고(해시·크기 일치), `update-cask.mjs 0.1.1`이 두 Mac ZIP을 다시 검증해 `Casks/heymoa.rb`의 버전·sha256을 갱신했습니다. tap 테스트 4개 통과, cask 문법 확인

**안 된 것**
- `brew audit`·실제 `brew install`은 이 Mac의 Command Line Tools가 낡아 못 했습니다(이미 직접 설치한 앱이 있어 brew 설치와 충돌하기도 합니다)

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1137",
  "uuid": "c6132a1f-9292-478a-bba6-a051336bc684",
  "title": "homebrew-tap cask를 0.1.1로 갱신합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1137/homebrew-tap-cask를-011로-갱신합니다",
  "gitBranchName": "feature/app-1137-homebrew-tap-cask를-011로-갱신합니다",
  "createdAt": "2026-10-16T09:33:24.191Z",
  "updatedAt": "2026-10-16T09:34:44.722Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T09:34:44.671Z",
  "startedAt": "2026-10-16T09:33:24.242Z",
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
      "startedAt": "2026-10-16T09:33:24.191Z",
      "endedAt": "2026-10-16T09:34:44.704Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T09:34:44.704Z",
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
        "id": "APP-1133",
        "title": "homebrew-tap cask를 서명된 0.1.0으로 갱신하고 unsigned 안내를 걷어냅니다"
      },
      {
        "id": "APP-1135",
        "title": "데스크톱 앱 0.1.1 서명·공증 릴리즈 draft를 준비합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

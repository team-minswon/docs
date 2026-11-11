# APP-1552 — 데스크톱 0.1.4 Homebrew 배포 정보 갱신

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1552/데스크톱-014-homebrew-배포-정보-갱신)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

데스크톱 업데이트 기능을 포함한 0.1.4 공개와 함께 Homebrew 설치 정보도 같은 릴리스로 맞춥니다. 변경 대상은 homebrew-tap 저장소입니다.

## 하는 것

- [X] 공개된 Mac ARM ZIP의 해시를 검증해 Cask 버전과 SHA256을 갱신합니다.
- [X] 앱 내 업데이트를 지원하지 않는다는 기존 안내를 설정의 업데이트 기능과 기본 꺼짐 정책에 맞춥니다.

## 안 하는 것

* 앱 기능 변경, Intel Mac 배포 추가

## 완료 기준

- [X] 공개 릴리스 ZIP·체크섬과 Cask가 일치합니다.
- [X] 생성 스크립트 테스트와 Cask 구문·감사를 확인합니다.

우선순위는 0.1.4 배포에 수반되는 정보 갱신이므로 Medium으로 둡니다.

선행: <issue id="f848c446-1d5f-4680-874d-27bf018f0194" label="APP-1551" href="https://linear.app/minswon/issue/APP-1551/데스크톱-앱-업데이트-설정과-녹음-보호-설치" />
```

### Linear 댓글 원문

#### 댓글 d8d66157-3c1f-4618-b888-b8889c1aa7aa

```json
{
  "id": "d8d66157-3c1f-4618-b888-b8889c1aa7aa",
  "attachments": [],
  "createdAt": "2026-11-11T05:54:00.874Z",
  "updatedAt": "2026-11-11T05:54:00.837Z",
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
공개 [Desktop 0.1.4](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.4)의 Mac ARM ZIP을 직접 다운로드해 크기·SHA256을 검증한 뒤 cask와 업데이트 안내를 갱신했습니다.

머지·배포: [de6f1b1](https://github.com/team-minswon/homebrew-tap/commit/de6f1b1).

검증: Node 검사 4개, Ruby 문법, brew audit --cask --online team-minswon/tap/heymoa 통과했습니다. 공개 버전·해시·다운로드 URL을 사용하며 자동 업데이트 기본 꺼짐과 설정 경로를 안내합니다.

실제 사용 중인 로컬 HeyMoa 앱은 교체하지 않았습니다. Mac·Windows의 실제 업데이트 설치 및 프로필 보존은 APP-1551의 disposable CI에서 검증했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1552",
  "uuid": "b2826f49-35c8-48b2-b811-cf793ebf458c",
  "title": "데스크톱 0.1.4 Homebrew 배포 정보 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1552/데스크톱-014-homebrew-배포-정보-갱신",
  "gitBranchName": "feature/app-1552-데스크톱-014-homebrew-배포-정보-갱신",
  "createdAt": "2026-11-11T05:23:35.065Z",
  "updatedAt": "2026-11-11T05:54:07.869Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T05:53:58.490Z",
  "startedAt": "2026-11-11T05:23:35.157Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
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
      "startedAt": "2026-11-11T05:23:35.065Z",
      "endedAt": "2026-11-11T05:53:58.513Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T05:53:58.513Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1551",
        "title": "데스크톱 앱 업데이트 설정과 녹음 보호 설치"
      }
    ],
    "duplicateOf": null
  }
}
```

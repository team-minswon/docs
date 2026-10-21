# APP-1147 — 데스크톱 설치 파일 직접 다운로드와 Homebrew 안내

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1147/데스크톱-설치-파일-직접-다운로드와-homebrew-안내)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

다운로드 화면의 주 버튼이 GitHub 릴리즈 목록으로 이동해서 사용자가 설치 파일을 다시 찾아야 합니다. Homebrew 설치 명령도 별도 도움말 안에 있어 찾기 어렵습니다.

## 하는 것

* Mac Apple Silicon·Intel 및 Windows 설치 파일을 다운로드 화면에서 바로 받도록 연결합니다.
* Mac 영역에 Homebrew 설치 명령을 표시합니다.
* GitHub 릴리즈 목록은 버전 기록을 확인하는 보조 링크로 둡니다.

## 안 하는 것

새 데스크톱 바이너리와 자동 업데이트 기능은 만들지 않습니다.

## 완료 기준

* 다운로드 링크가 공개된 실제 설치 파일 URL을 가리킵니다.
* 로그인하지 않고 설치 파일과 Homebrew 명령을 찾을 수 있습니다.
* 화면 e2e 및 기존 검사 통과.

선행: 없음
```

### Linear 댓글 원문

#### 댓글 bbfe7110-1b61-4c43-94d8-e76c25bac059

```json
{
  "id": "bbfe7110-1b61-4c43-94d8-e76c25bac059",
  "attachments": [],
  "createdAt": "2026-10-16T14:36:43.565Z",
  "updatedAt": "2026-10-16T14:36:43.534Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/81daf613

다운로드 화면에서 Mac Apple Silicon·Intel DMG와 Windows EXE를 직접 받습니다. Homebrew 설치·업데이트 명령도 같은 화면에서 확인할 수 있습니다. GitHub 목록은 버전 기록 보조 링크로 남겼습니다.

검증: 공개 설치 파일 URL 3개 모두 HTTP 200, 단위 2,464개·lint·typecheck·build 통과. 전체 E2E는 104개 통과 후 기존 그래프 닫기 버튼의 부분 일치 1건을 정확한 이름으로 고쳤으며, 해당 파일과 다운로드 E2E 5개 재실행 통과. Codex 리뷰에서 수정할 결함은 발견되지 않았습니다. 375px 화면도 확인했습니다.

새 바이너리는 만들지 않았습니다. 공개 다운로드 버전은 릴리즈 게시·파일 검증 후 함께 갱신하도록 배포 문서에 적었습니다. main 승격과 운영 확인을 이어서 진행합니다.
```

#### 댓글 ba520702-3c05-4228-898e-d4d4efdb2fd0

```json
{
  "id": "ba520702-3c05-4228-898e-d4d4efdb2fd0",
  "attachments": [],
  "createdAt": "2026-10-16T14:33:56.650Z",
  "updatedAt": "2026-10-16T14:33:56.629Z",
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
전체 E2E 105개 중 기존 그래프 테스트 1개에서 「닫기」 부분 일치가 데스크톱 안내 닫기와 그래프 닫기 버튼 둘에 매칭돼 실패했습니다. 제품 코드는 바꾸지 않고 해당 테스트 3곳의 버튼 이름을 정확히 일치시키겠습니다. 나머지 104개와 단위 2,464개, lint·typecheck·build는 통과했습니다.
```

#### 댓글 eeb2e9a3-d57a-4e62-aa1b-29d2ff3a3820

```json
{
  "id": "eeb2e9a3-d57a-4e62-aa1b-29d2ff3a3820",
  "attachments": [],
  "createdAt": "2026-10-16T14:28:38.980Z",
  "updatedAt": "2026-10-16T14:28:38.962Z",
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
다운로드 화면에서 Mac 두 종류와 Windows 설치 파일을 바로 받도록 바꾸겠습니다. 기존 도움말의 Homebrew 명령을 Mac 카드에도 표시하고, GitHub 릴리즈는 보조 링크로 남깁니다. 공개된 0.1.1 자산을 확인했으며 바이너리 재배포는 필요하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1147",
  "uuid": "46a87bbd-dde6-4984-9683-77f725d6433c",
  "title": "데스크톱 설치 파일 직접 다운로드와 Homebrew 안내",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1147/데스크톱-설치-파일-직접-다운로드와-homebrew-안내",
  "gitBranchName": "feature/app-1147-데스크톱-설치-파일-직접-다운로드와-homebrew-안내",
  "createdAt": "2026-10-16T14:27:41.943Z",
  "updatedAt": "2026-10-16T14:36:34.194Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T14:36:34.144Z",
  "startedAt": "2026-10-16T14:27:42.026Z",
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
      "startedAt": "2026-10-16T14:27:41.943Z",
      "endedAt": "2026-10-16T14:36:34.174Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T14:36:34.174Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

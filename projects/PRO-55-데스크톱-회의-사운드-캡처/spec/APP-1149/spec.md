# APP-1149 — 첫 녹음에서 종료된 소리 입력을 정상 입력으로 받아들입니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1149/첫-녹음에서-종료된-소리-입력을-정상-입력으로-받아들입니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

첫 녹음이 AUDIO_CAPTURE_FAILED로 실패하고 재시작 뒤 성공한 제보의 원인을 조사합니다. 해당 제보의 원인은 아직 미확정입니다. 별도로 Electron 공식 문서상 macOS 시스템 오디오 권한 문제는 오류 대신 종료된 오디오 트랙을 반환할 수 있는데, 현재 앱은 트랙 개수만 검사해 유효한 입력으로 받아들입니다. 입력 확보 뒤 서버 연결을 기다리는 동안 트랙이 끝나도 시작 시 다시 검증하지 않습니다.

## 하는 것

* 종료된 마이크·시스템 오디오 입력으로 녹음 시작에 성공하지 않도록 검증합니다.
* 종료된 입력과 권한 거부·일반 캡처 실패를 구분하고 실패 때 열린 입력을 해제합니다.
* 첫 캡처 및 서버 연결을 기다린 뒤 시작하는 경로에 회귀 검사를 둡니다.
* Electron 44.5.1과 macOS 권장 권한 흐름을 확인하고 제보 원인과 확인된 코드 결함을 구분해 기록합니다.

## 안 하는 것

근거 없이 권한 문제로 단정하거나 자동 앱 재시작·무제한 재시도·OS 권한 우회는 하지 않습니다. 다운로드 페이지는 변경하지 않습니다.

## 완료 기준

* 처음부터 종료된 입력과 시작 전 종료된 입력 모두 성공으로 처리하지 않습니다.
* 정상·음소거된 live 트랙은 유지하고 실패·취소 시 자원을 해제합니다.
* 단위·데스크톱 검사와 코드 리뷰를 통과합니다.
* 실제 첫 권한 환경 미검증은 해결 완료와 구분합니다.

근거: [https://www.electronjs.org/docs/latest/api/desktop-capturer](<https://www.electronjs.org/docs/latest/api/desktop-capturer>)
선행: 없음
```

### Linear 댓글 원문

#### 댓글 c1d3aa8c-c10e-449a-b361-87bec8ab3291

```json
{
  "id": "c1d3aa8c-c10e-449a-b361-87bec8ab3291",
  "attachments": [],
  "createdAt": "2026-10-16T17:29:16.957Z",
  "updatedAt": "2026-10-16T17:29:16.898Z",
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
반영: 웹 main/dev `9eb1a72d`, 데스크톱 [0.1.2 공개 릴리스](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.2). 문서 검증 기록은 docs main `efc3117c`에 반영했습니다.

종료된 입력을 첫 캡처와 실제 녹음 시작 직전에 검사하고 실패·취소 시 입력을 해제합니다. 정상 live 트랙의 음소거 상태는 유지합니다. 데스크톱 자동 검사 136개 통과. 제보 당시의 원인은 단정하지 않습니다.

Mac 배포 파일은 서명·공증과 공개 파일 해시 검증을 통과했습니다. Homebrew도 0.1.2로 갱신했습니다.
```

#### 댓글 95a2204c-b644-4c57-bf66-d19c7bdbcc0a

```json
{
  "id": "95a2204c-b644-4c57-bf66-d19c7bdbcc0a",
  "attachments": [],
  "createdAt": "2026-10-16T14:58:03.591Z",
  "updatedAt": "2026-10-16T14:58:03.443Z",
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
Electron 44.5.1 공식 문서와 Apple Core Audio 설명을 확인했습니다. 권한 요청은 실제 녹음 시 유지하며, 살아 있는 트랙인지 입력 확보 직후와 녹음 시작 직전에 검증하겠습니다. 무음·음소거는 종료와 구분합니다. 커스텀 캡처와 시스템 선택기 사이에 차이가 있다는 Electron 이슈도 있지만, 실험적 선택기로 전환하거나 OS 권한을 우회하지 않습니다. 제보의 원인이라고 단정하지 않고 확인된 입력 검증 결함부터 고칩니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1149",
  "uuid": "959f2325-f1cb-457c-9e3f-1062b772d2a2",
  "title": "첫 녹음에서 종료된 소리 입력을 정상 입력으로 받아들입니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1149/첫-녹음에서-종료된-소리-입력을-정상-입력으로-받아들입니다",
  "gitBranchName": "feature/app-1149-첫-녹음에서-종료된-소리-입력을-정상-입력으로",
  "createdAt": "2026-10-16T14:57:46.647Z",
  "updatedAt": "2026-10-16T17:29:18.338Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:29:18.306Z",
  "startedAt": "2026-10-16T14:57:46.741Z",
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
    "Bug"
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
      "startedAt": "2026-10-16T14:57:46.647Z",
      "endedAt": "2026-10-16T17:29:18.330Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:29:18.330Z",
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
        "id": "APP-1153",
        "title": "macOS 첫 녹음에서 화면 권한 창과 녹음 오류가 함께 나타납니다"
      },
      {
        "id": "APP-1150",
        "title": "랜딩 다운로드를 OS별 파일과 설치 안내로 연결"
      }
    ],
    "duplicateOf": null
  }
}
```

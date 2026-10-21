# APP-1150 — 랜딩 다운로드를 OS별 파일과 설치 안내로 연결

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1150/랜딩-다운로드를-os별-파일과-설치-안내로-연결)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

랜딩에서 자신의 OS에 맞는 앱을 바로 받고, 다운로드 페이지에서 설치를 마무리할 수 있게 합니다.

## 하는 것

* 상단 메뉴는 「앱 다운로드」로 표시하고, 히어로의 「예시 회의 먼저 보기」는 OS별 다운로드 버튼으로 바꿉니다.
* 확인된 Mac CPU에 맞는 파일과 Windows 설치 파일을 내려받기 시작한 뒤 현재 탭을 /download로 이동합니다. Mac CPU를 모르면 Apple Silicon·Intel을 선택합니다. 모바일·미확인 OS는 /download로 연결합니다.
* 히어로 버튼은 OS·로딩 상태 모두 180px로 고정하고 흰색 배경, OS 로고, 글자 없는 로딩 스피너를 사용합니다.
* 랜딩 시연의 단계 표시를 조금 키웁니다.
* 워크스페이스 하단 사이드바 다운로드 항목을 제거하고, 닫기 없는 회색 배너에 OS 아이콘과 다운로드 버튼을 표시합니다. 물음표는 웹·앱 차이를 설명하는 3단계 모달로 연결합니다. 데스크톱 앱 안에서는 배너를 숨깁니다. 다운로드 버튼의 광택 애니메이션은 제거합니다.
* Windows의 베타 문구는 다운로드 페이지·도움말·비교 창에서 제거합니다.
* /download는 설치 방법과 다시 다운로드, Homebrew 설치를 중심으로 간결하게 구성합니다. 노란 안내·주의 카드는 제거하고 Windows 설치 방법은 본문에 1·2·3 순서로 적습니다. 설정·업데이트 설명을 줄이고 버전 기록 링크를 제거합니다.

## 범위 밖

Windows 설치 안내 모달은 만들지 않습니다. 새 앱 바이너리·Homebrew 버전 변경과 녹음 권한 문제(<issue id="959f2325-f1cb-457c-9e3f-1062b772d2a2" href="https://linear.app/minswon/issue/APP-1149/%EC%B2%AB-%EB%85%B9%EC%9D%8C%EC%97%90%EC%84%9C-%EC%A2%85%EB%A3%8C%EB%90%9C-%EC%86%8C%EB%A6%AC-%EC%9E%85%EB%A0%A5%EC%9D%84-%EC%A0%95%EC%83%81-%EC%9E%85%EB%A0%A5%EC%9C%BC%EB%A1%9C-%EB%B0%9B%EC%95%84%EB%93%A4%EC%9E%85%EB%8B%88%EB%8B%A4">APP-1149</issue>)는 별도 작업입니다. 사용자 승인에 따라 검증과 리뷰 후 dev에 로컬 squash merge하고 main으로 승격·배포합니다.

## 완료 기준

* OS별 파일 선택·미확인 환경 대체 경로와 고정 너비가 테스트됩니다.
* Mac·Windows에서 다운로드 시작과 /download 이동을 브라우저 테스트로 확인합니다.
* Windows 설치 방법이 순서대로 표시되며 노란 카드·버전 기록 링크가 제거됩니다.
* 필요한 검증과 코드 리뷰를 통과합니다.
```

### Linear 댓글 원문

#### 댓글 7da40c93-789f-4957-86e2-b4ae5cefa02b

```json
{
  "id": "7da40c93-789f-4957-86e2-b4ae5cefa02b",
  "attachments": [],
  "createdAt": "2026-10-16T17:31:06.216Z",
  "updatedAt": "2026-10-16T17:31:06.189Z",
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
웹 dev에 로컬 squash 후 main fast-forward·push 완료: `2c0164b7`. Vercel production READY를 확인했습니다. 랜딩·워크스페이스 다운로드, 사용 가이드 메뉴, 설치 안내 및 공개 0.1.2 다운로드 링크가 반영됐습니다. 웹 단위 2497개·E2E 109개, lint·typecheck·build와 리뷰 통과. Homebrew 0.1.2 공개 및 실제 파일 SHA 검증도 완료했습니다. Windows 지원 범위는 Windows 11 x64이며 베타 표시는 제거했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1150",
  "uuid": "8c4274ee-2bdb-40a9-9a9e-992b51d6a167",
  "title": "랜딩 다운로드를 OS별 파일과 설치 안내로 연결",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1150/랜딩-다운로드를-os별-파일과-설치-안내로-연결",
  "gitBranchName": "feature/app-1150-랜딩-다운로드를-os별-파일과-설치-안내로-연결",
  "createdAt": "2026-10-16T15:00:38.477Z",
  "updatedAt": "2026-10-16T17:31:08.285Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:31:08.260Z",
  "startedAt": "2026-10-16T15:00:38.560Z",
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
      "startedAt": "2026-10-16T15:00:38.477Z",
      "endedAt": "2026-10-16T17:31:08.279Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:31:08.279Z",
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
        "id": "APP-1149",
        "title": "첫 녹음에서 종료된 소리 입력을 정상 입력으로 받아들입니다"
      }
    ],
    "duplicateOf": null
  }
}
```

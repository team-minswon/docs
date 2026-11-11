# APP-1553 — 구버전 데스크톱 앱의 업데이트 안내

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1553/구버전-데스크톱-앱의-업데이트-안내)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

앱 내 업데이트를 지원하지 않는 기존 0.1.2·0.1.3 사용자도 새 설치 파일로 전환할 수 있어야 합니다. 원격 웹 화면에서 업데이트 기능 지원 여부를 확인해 구버전 앱에 안내합니다. 변경 대상은 heymoa-web입니다.

## 하는 것

- [X] 기존 앱의 대시보드에 업데이트 안내와 OS에 맞는 공식 설치 파일 링크를 제공합니다.
- [X] 앱 내 업데이트 지원 앱과 일반 브라우저에서는 안내를 숨깁니다.
- [X] 녹음·미전송 오디오가 있을 때는 업데이트를 미루도록 안내하고 다운로드 시작을 막습니다.

## 안 하는 것

* 구버전 앱 강제 종료·강제 설치, 외부 이메일/메시지 발송

## 완료 기준

- [X] 0.1.2·0.1.3 및 Mac/Windows 링크, 최신 앱·브라우저 숨김을 검사합니다.
- [X] 녹음·전송 상태 전이와 구버전 외부 링크 정책을 검증합니다.
- [X] 두 데스크톱 폭과 한국어·영어에서 화면을 확인합니다.

기존 사용자 전환에 필요한 개선으로 Medium을 지정합니다.
```

### Linear 댓글 원문

#### 댓글 9f4a011b-49fb-4361-8174-b803c5c0d5d5

```json
{
  "id": "9f4a011b-49fb-4361-8174-b803c5c0d5d5",
  "attachments": [],
  "createdAt": "2026-11-11T05:43:15.700Z",
  "updatedAt": "2026-11-11T05:55:04.086Z",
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
[f8218f58](https://github.com/team-minswon/heymoa-web/commit/f8218f58b30d5f95df53529a14d969aeeb8abd15)까지 main에 반영했고, 운영 배포 dpl_DfRpjDS9hRxvtwauLhp1NyAhVW1k가 READY입니다. 공개 Desktop 0.1.4의 설치 파일과 업데이트 피드를 검증한 후 안내를 배포했습니다.

- 기존 대시보드 프로모션 자리를 재사용하며 팝업·오버레이·중복 배너는 없습니다.
- 업데이트 기능이 없는 기존 앱에만 표시하고, 최신 앱과 일반 브라우저에서는 숨깁니다.
- Mac은 네이티브 architecture가 arm64일 때만 안내합니다. 기존 Intel Mac에 실행 불가능한 ARM 파일을 권하지 않습니다.
- 녹음 또는 미전송 오디오가 있으면 받기 버튼이 비활성화됩니다.
- 0.1.2/0.1.3의 실제 외부 링크 정책에서 Windows EXE·Mac ARM DMG 주소를 허용하는지 검사했습니다. 고정 웹 다운로드 두 OS 모두 최종 HTTP 200, 공개 파일 해시·크기 확인 완료했습니다.
- 1440/1024px × 한/영 화면에서 위치·높이·텍스트 넘침·버튼 간격을 검사하고 네 장의 화면도 직접 확인했습니다.
- 최종 검증: 단위 3641개, E2E 301개, 인증 11개, OAuth 27개, lint(기존 경고 2개), typecheck, production build 통과했습니다. 배포 이후 해당 deployment의 error/fatal 런타임 로그는 없습니다.

미검증: 사용자별 실제 로그인 세션을 가진 구버전 바이너리에서의 클릭은 실행하지 않았습니다. 구버전 정책 코드와 브라우저 통합 검사로 확인했습니다.
```

#### 댓글 4b655b63-c6e3-440c-8a4a-1a1697752ea4

```json
{
  "id": "4b655b63-c6e3-440c-8a4a-1a1697752ea4",
  "attachments": [],
  "createdAt": "2026-11-11T05:36:04.148Z",
  "updatedAt": "2026-11-11T05:36:04.064Z",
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
사용자 요청에 따라 기존 앱 전환 안내를 구현합니다. 대시보드의 기존 앱 안내 자리를 재사용하고 모달·화면 위 오버레이·중복 배너는 추가하지 않습니다.
업데이트 메서드가 없는 기존 셸에만 표시하고, OS별 공식 설치 파일은 기존 파일명 목록에서 가져옵니다. 녹음·미전송 오디오 상태와 두 화면 폭·두 언어의 줄바꿈 및 정렬을 검사하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1553",
  "uuid": "a9ae0612-a336-4c2d-b5bb-ef85601196fc",
  "title": "구버전 데스크톱 앱의 업데이트 안내",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1553/구버전-데스크톱-앱의-업데이트-안내",
  "gitBranchName": "feature/app-1553-구버전-데스크톱-앱의-업데이트-안내",
  "createdAt": "2026-11-11T05:34:53.345Z",
  "updatedAt": "2026-11-11T05:59:19.785Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T05:43:14.490Z",
  "startedAt": "2026-11-11T05:34:53.400Z",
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
      "startedAt": "2026-11-11T05:34:53.345Z",
      "endedAt": "2026-11-11T05:43:14.509Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T05:43:14.509Z",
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
      },
      {
        "id": "APP-1554",
        "title": "데스크톱 업데이트 분석 이벤트와 수신 검증"
      }
    ],
    "duplicateOf": null
  }
}
```

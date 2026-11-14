# APP-1578 — 데스크톱 앱을 재실행하면 랜딩에 머물러 회의 목록이 준비되지 않습니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1578/데스크톱-앱을-재실행하면-랜딩에-머물러-회의-목록이-준비되지-않습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%ED%8C%9D%EC%97%85-%EA%B3%A0%EC%A0%95%EC%9D%B4%EB%8F%99%ED%88%AC%EB%AA%85%EB%8F%84%EC%99%80-%EC%97%85%EB%8D%B0%EC%9D%B4%ED%8A%B8-%EC%95%88%EB%82%B4-%EA%B0%9C%EC%84%A0" />의 0.1.6을 실제 앱 내 업데이트로 설치한 뒤 확인했습니다. 앱이 기본 주소 `/`로 시작하면서 로그인된 사용자에게도 랜딩만 보여 주고, 공용 보고기는 랜딩에서도 마운트되지만 워크스페이스 경로가 없어 회의 목록을 조회할 수 없습니다. 사용자가 대시보드 링크를 눌러야 워크스페이스 범위가 정해집니다. 메뉴 막대에서 바로 회의록을 고르는 흐름을 끊습니다.

## 하는 것

- [X] 로그인된 데스크톱 앱이 랜딩으로 시작하면 서버 조회로 확인한 워크스페이스 목록에서 마지막 사용 범위 또는 첫 범위를 열어 회의 목록을 준비합니다.
- [X] 조회 중·실패·워크스페이스 없음과 비로그인 상태에서는 잘못된 경로로 이동하지 않고, 새 앱에는 범위 선택·실패 상태를 알립니다.
- [X] 일반 브라우저·마케팅 정적 렌더링과 녹음·미전송 오디오 보호는 유지합니다.

## 안 하는 것

네이티브 바이너리 재배포, 로그인 자동 승인, 워크스페이스 자동 생성과 업데이트 보호 완화는 포함하지 않습니다. 이미 공개된0.1.6은 교체하지 않고 웹 진입 동작을 배포합니다.

## 완료 기준

- [X] 인증·워크스페이스 조회의 대기/실패/빈 결과와 마지막 범위 검증을 단위 검사 및 실제 브라우저에서 확인합니다.
- [X] 전체 웹 게이트를 통과하고 운영 배포 뒤 설치된0.1.6을 재실행해 제품 진입과 회의 조회를 확인합니다.

기본 회의 조회를 막는 실제 재실행 문제이므로 Medium으로 둡니다.

선행: <issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선" />
```

### Linear 댓글 원문

#### 댓글 d1a34019-d9aa-4f9e-bd30-038d41641900

```json
{
  "id": "d1a34019-d9aa-4f9e-bd30-038d41641900",
  "attachments": [],
  "createdAt": "2026-11-11T11:39:44.304Z",
  "updatedAt": "2026-11-11T11:42:22.339Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/2c2d24294b7a5afab60d14a0461f05fea072bbc5

**된 것**
- 기존 관리 worktree에서 최신 dev 기준으로 작업하고 다른 세션 변경을 보존해 dev에 squash했습니다. dev:main push 후 Vercel dpl_Bi7pusmPbZsKv27dtMsGzVKU93aT가 READY이며 heymoa.app·www.heymoa.app에 연결됐습니다.
- 설치 앱의 로그인된 랜딩 진입은 새로 확인한 소속 목록으로 마지막/첫 워크스페이스를 엽니다. 실패·0개·익명을 구분하고 일반 브라우저는 자동 이동하지 않습니다.
- 단위 301파일/3,667개, 타입·빌드, lint 0오류(기존 경고2개), 최종 브라우저305+인증11+OAuth27개 통과했습니다. E2E는 회의 목록이 네이티브 브리지로 전달되는 것까지 확인합니다.
- 실제 claude-opus-5-5 인증·시작 경로 검토에서 P1/P2가 없었습니다. 검토의 E2E 보강 의견을 반영했습니다.
- 운영 배포 뒤 /Applications/HeyMoa.app 0.1.6을 UI의 정상 종료로 닫고 재실행했습니다. 초기 인증 확인 뒤 클릭 없이 기존 워크스페이스 /w/0RSQB39CHT4ZV로 자동 진입하고 실제 회의 목록이 나타났습니다. 로그인·설정이 보존됐고, 바이너리를 다시 교체하지 않았습니다.
- HeyMoa PostHog 프로젝트659761에서 실제 앱 업데이트 이벤트 installing(20:17:24 KST, UUID01a1ca53-ae36-7115-8acd-c0e2df8c29e9) → current0.1.6(20:17:29, UUID01a1ca53-c1a9-7314-a4f9-384a8f586d08)과 설정 불투명도0.95→1.0(20:27:47/50) 수신을 확인했습니다.

**안 된 것**
- 실제 운영 데이터로 메뉴 막대 팝업을 직접 조작하는 검사는 이 환경의 상태 항목 접근 제약으로 수행하지 못했습니다. 팝업 자체는 기존 네이티브/renderer186검사와 화면 fixture, 이번 브리지 전달 E2E로 확인했고, 실제 앱에서는 자동 진입·회의 목록 표시·업데이트·설정 조작을 확인했습니다.
- Windows 실기기 녹음·SmartScreen을 수동 확인하지 않았습니다. 공개 Windows는 서명 없는 베타이며 CI의 설치·업데이트·프로필 보존·안전 차단 검사는 통과했습니다.
- 목록/상세 API가 서로 모순될 때의 순환 등 speculative P3는 재현되지 않아 확장하지 않았습니다.

**설계와 달라진 것**
- 최초 원인 설명을 바로잡았습니다. 공용 보고기는 랜딩에도 이미 마운트되지만 워크스페이스 경로가 없어 회의 목록을 조회하지 못하는 것이 원인입니다.
```

#### 댓글 482924fc-6687-45ce-abcc-7b42f5c8cbe6

```json
{
  "id": "482924fc-6687-45ce-abcc-7b42f5c8cbe6",
  "attachments": [],
  "createdAt": "2026-11-11T11:24:41.711Z",
  "updatedAt": "2026-11-11T11:24:41.684Z",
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
데스크톱 0.1.6을 실제 재실행해 로그인 상태에서도 랜딩에 머무는 현상을 확인했습니다.
기존 관리 worktree에서 최신 dev를 기준으로 별도 브랜치를 만들어 수정합니다.
서버에서 다시 확인한 소속 워크스페이스로만 이동하고, 일반 브라우저와 녹음·업데이트 안전 조건은 유지합니다.
웹 검사와 배포 후 실제 설치 앱에서 시작 경로를 확인하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1578",
  "uuid": "e6216b71-4b8f-4626-8393-c71be6d2eb81",
  "title": "데스크톱 앱을 재실행하면 랜딩에 머물러 회의 목록이 준비되지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1578/데스크톱-앱을-재실행하면-랜딩에-머물러-회의-목록이-준비되지-않습니다",
  "gitBranchName": "feature/app-1578-데스크톱-앱을-재실행하면-랜딩에",
  "createdAt": "2026-11-11T11:22:18.335Z",
  "updatedAt": "2026-11-11T11:42:20.625Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T11:39:42.913Z",
  "startedAt": "2026-11-11T11:22:18.445Z",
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
      "startedAt": "2026-11-11T11:22:18.335Z",
      "endedAt": "2026-11-11T11:39:42.947Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T11:39:42.947Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "parentId": "APP-1567",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1578",
  "uuid": "e6216b71-4b8f-4626-8393-c71be6d2eb81",
  "title": "데스크톱 앱을 재실행하면 랜딩에 머물러 회의 목록이 준비되지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": "APP-1567",
  "createdAt": "2026-11-11T11:22:18.335Z",
  "updatedAt": "2026-11-11T11:42:20.625Z",
  "url": "https://linear.app/minswon/issue/APP-1578/데스크톱-앱을-재실행하면-랜딩에-머물러-회의-목록이-준비되지-않습니다"
}
```

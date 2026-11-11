# APP-1551 — 데스크톱 앱 업데이트 설정과 녹음 보호 설치

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1551/데스크톱-앱-업데이트-설정과-녹음-보호-설치)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

현재 데스크톱 앱은 설치 파일을 직접 받아 교체해야 합니다. 설정에서 업데이트를 확인하고 다운로드한 뒤 재시작해 적용할 수 있게 합니다. 사용자가 자동 업데이트를 켜면 자동 확인·다운로드와 안전한 앱 종료 시 적용을 제공합니다.

## 하는 것

- [X] 설정에 현재 버전, 업데이트 확인·다운로드 진행률·재시작과 자동 업데이트 선택을 제공합니다.
- [X] Electron 메인 프로세스가 공개 GitHub Releases에서 업데이트를 받고 설정을 기기에 저장합니다.
- [X] 녹음 중, 미전송 오디오 보유, 상태 확인 불가 시 업데이트 설치·재시작을 차단합니다.
- [X] 빌드·패키지 검증·배포 산출물에 업데이트 메타데이터를 포함합니다.
- [X] 사용자 추가 요청에 따라 웹 운영 배포와 Mac·Windows 0.1.4 설치 파일을 검증해 공개합니다.

## 안 하는 것

* 구버전 사용 차단, 강제 재시작

## 완료 기준

- [X] 자동 업데이트 선택이 재실행 후에도 유지되고 수동 확인과 자동 다운로드가 같은 업데이트 상태를 사용합니다.
- [X] 녹음·미전송 오디오·상태 미확인 시 설치가 실행되지 않는 테스트가 통과합니다.
- [X] 다운로드 실패 재시도와 구버전 앱 안내를 확인합니다.
- [X] 타입 검사·관련 단위 테스트·설정 화면 검사를 통과합니다.

우선순위는 사용자 요청 기능이며 긴급 장애 수정으로 확정되지 않아 Medium으로 지정합니다.

선행: 없음
```

### Linear 댓글 원문

#### 댓글 c6e43b47-fd3c-4f44-9d34-c1689839579e

```json
{
  "id": "c6e43b47-fd3c-4f44-9d34-c1689839579e",
  "attachments": [],
  "createdAt": "2026-11-11T05:54:21.527Z",
  "updatedAt": "2026-11-11T05:54:21.486Z",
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
[Desktop 0.1.4](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.4)를 정식 Latest로 공개했습니다. Mac ARM·Windows x64 설치 파일, 고정 파일, SHA256SUMS, 업데이트 메타데이터·blockmap 11개를 모두 게시했습니다.

- [CI #42967455663](https://github.com/team-minswon/heymoa-web/actions/runs/42967455663), 소스 d7eb8bc1138b9441cbb6be76ab5aeb25863d9797: 두 OS에서 실제 다운로드→설치→재실행, 녹음·미전송 오디오 차단, 프로필 유지 통과했습니다. 테스트 baseline은 같은 코드의 0.0.1이며 0.1.4로 실제 교체됩니다.
- Mac 최종 공개 ZIP의 Developer ID·hardened runtime·공증·staple·spctl을 로컬에서도 재검증했습니다.
- draft의 11개 파일 이름·크기·GitHub SHA256 digest를 로컬과 대조했습니다. 공개 후 release-manifest로 버전별/고정 다운로드 파일을 다시 다운로드해 해시·크기·동일 바이트를 검증했습니다. 두 공개 업데이트 피드와 웹 고정 다운로드 HTTP 200도 확인했습니다.
- 설정 웹 화면은 운영 배포 완료됐으며, 구버전 앱의 대시보드 안내는 APP-1553에서 마지막 배포 확인 중입니다. Homebrew는 APP-1552에서 0.1.4로 갱신했습니다.

제한: Windows 설치 파일은 기존처럼 코드 서명이 없습니다. 이번 검사에서 실제 마이크·시스템 소리 하드웨어 녹음은 수행하지 않았으며 사용 중인 로컬 앱을 교체하지 않았습니다.
```

#### 댓글 85929ccb-f99a-41f3-afe5-b3fc8503e95d

```json
{
  "id": "85929ccb-f99a-41f3-afe5-b3fc8503e95d",
  "attachments": [],
  "createdAt": "2026-11-11T05:42:09.943Z",
  "updatedAt": "2026-11-11T05:42:09.906Z",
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
실제 설치 QA 실패 원인을 좁혀 수정했습니다.

- Windows: windows-2022의 OS build 20348은 앱 최소 지원 build 22000보다 낮아 지원 불가 대화상자에서 멈췄습니다. windows-2025로 변경하고 지원 OS assert를 추가했습니다.
- Mac: 테스트 baseline을 --dir로 만들면 app-update.yml이 빠져 다운로드가 ENOENT로 실패했습니다. 정식 배포와 같은 ZIP target으로 생성하고 설정 파일 존재를 검사합니다.
- 제품 OS 지원 범위나 설치 안전장치는 변경하지 않았습니다. 데스크톱 테스트 160개 재통과, QA 스크립트 구문·diff 검사 통과했습니다.
- d7eb8bc1을 main에 반영했고 [실제 설치 QA 재실행](https://github.com/team-minswon/heymoa-web/actions/runs/42967455663) 중입니다. 공개 0.1.4 릴리스는 통과 후 게시합니다.
```

#### 댓글 1ac44df7-84eb-45ea-a3ab-5503c81806b8

```json
{
  "id": "1ac44df7-84eb-45ea-a3ab-5503c81806b8",
  "attachments": [],
  "createdAt": "2026-11-11T05:32:09.661Z",
  "updatedAt": "2026-11-11T05:32:09.644Z",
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
첫 배포 빌드의 패키징·실제 다운로드 검사는 두 OS 모두 통과했으나 실제 설치 QA에서 멈췄습니다. Windows는 NSIS 설치 후 Playwright가 이전 앱의 CDP 연결을 완료하지 못했고, Mac은 실서비스 문서를 바꿔 끼운 검사에서 완료 상태를 받지 못했습니다.
검사 시작 전 앱 인스턴스를 정리하고, 네이티브 IPC는 그대로 사용하되 React·인증 효과가 없는 같은 origin의 전용 검사 문서로 격리합니다. 네이티브/렌더러 로그도 수집해 재검증하겠습니다. 아직 0.1.4는 draft이며 공개하지 않았습니다.
```

#### 댓글 0e392bbb-4df8-42ed-9ee6-b60ff9904b77

```json
{
  "id": "0e392bbb-4df8-42ed-9ee6-b60ff9904b77",
  "attachments": [],
  "createdAt": "2026-11-11T05:22:36.097Z",
  "updatedAt": "2026-11-11T05:22:36.027Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/e9fc19dccd5ab7fd541ad7109224e90da5e0fc30

**된 것**
- 설정의 업데이트 확인·자동 다운로드·진행률·재시작 적용과 기기별 자동 업데이트 선택을 구현했습니다.
- 모든 설치를 네이티브 녹음 보호 검사로 보냅니다. 녹음·미전송 오디오·미확인/오래된 상태에서 차단하고 설치 실패 시 종료 보호를 복구합니다.
- 웹 단위 3,634개·데스크톱 160개·기본 E2E 296개·인증 11개·OAuth 27개, 타입 검사·빌드·린트를 통과했습니다. 린트는 기존 경고 2개입니다.
- 실제 패키지의 업데이트 다운로드·무결성·설치 차단 smoke를 확인했습니다.

**안 된 것**
- 아직 운영에 공개하지 않았습니다. 사용자 요청에 따라 이어서 웹 운영 배포와 Mac 서명·공증/Windows 설치 파일 빌드 및 실제 업데이트 설치 QA를 진행한 뒤 0.1.4를 공개합니다.

**설계와 달라진 것**
- 초기 개발 경로 컴파일로 실패하던 가입 동의 E2E의 첫 화면 대기를 명시했습니다. API 검증은 유지했습니다.
```

#### 댓글 5cefe5d3-1f8d-4882-a4da-cdf2049461cf

```json
{
  "id": "5cefe5d3-1f8d-4882-a4da-cdf2049461cf",
  "attachments": [],
  "createdAt": "2026-11-11T05:19:35.036Z",
  "updatedAt": "2026-11-11T05:19:34.992Z",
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
검증 중 두 가지를 확인했습니다.
- 회의 검토 단위 테스트 `components/notes/review/review-tab.test.tsx:510,1388`은 전체 병렬 실행에서 시간 초과가 났지만 단독 실행 70개는 모두 통과했습니다.
- 가입 동의 E2E `e2e/agent-oauth/login-consent.spec.ts:123`은 단독에서도 실패했습니다. trace에서 동의 저장 204·워크스페이스 조회 200을 확인했고, 첫 제품 경로의 개발 서버 컴파일을 기다리다 기본 5초 URL 검증이 끝났습니다. 이 첫 이동의 대기를 명시적으로 늘리고 동의 기록 검증은 유지합니다.
- 공개 전 실제 업데이트 수용을 위해 CI에서 이전 버전을 설치하고 새 버전 교체·재실행·녹음/미전송 오디오 차단·프로필 보존까지 검사하도록 보강했습니다.
```

#### 댓글 4c1abc7b-b5a8-401e-8aa1-df2cf38d30da

```json
{
  "id": "4c1abc7b-b5a8-401e-8aa1-df2cf38d30da",
  "attachments": [],
  "createdAt": "2026-11-11T05:03:51.247Z",
  "updatedAt": "2026-11-11T05:03:51.235Z",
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
기존 설정 화면과 Electron 녹음 종료 보호 로직을 확인했습니다.
업데이트 확인·다운로드·설치는 메인 프로세스가 소유하고, 설정 화면에는 상태와 자동 업데이트 선택을 연결하겠습니다.
녹음·미전송 오디오·확인 불가 상태에서는 설치를 차단하고, 패키징 메타데이터와 관련 테스트까지 검증하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1551",
  "uuid": "f848c446-1d5f-4680-874d-27bf018f0194",
  "title": "데스크톱 앱 업데이트 설정과 녹음 보호 설치",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1551/데스크톱-앱-업데이트-설정과-녹음-보호-설치",
  "gitBranchName": "feature/app-1551-데스크톱-앱-업데이트-설정과-녹음",
  "createdAt": "2026-11-11T05:03:41.078Z",
  "updatedAt": "2026-11-11T07:49:14.525Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T05:22:33.172Z",
  "startedAt": "2026-11-11T05:03:41.142Z",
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
      "startedAt": "2026-11-11T05:03:41.078Z",
      "endedAt": "2026-11-11T05:22:33.185Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T05:22:33.185Z",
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
        "id": "APP-1567",
        "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선"
      },
      {
        "id": "APP-1554",
        "title": "데스크톱 업데이트 분석 이벤트와 수신 검증"
      },
      {
        "id": "APP-1553",
        "title": "구버전 데스크톱 앱의 업데이트 안내"
      },
      {
        "id": "APP-1552",
        "title": "데스크톱 0.1.4 Homebrew 배포 정보 갱신"
      }
    ],
    "duplicateOf": null
  }
}
```

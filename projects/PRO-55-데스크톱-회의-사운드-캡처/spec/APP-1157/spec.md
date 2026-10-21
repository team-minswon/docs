# APP-1157 — 데스크톱 다운로드 고정 주소와 릴리스 파일 자동 연결

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1157/데스크톱-다운로드-고정-주소와-릴리스-파일-자동-연결)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

웹 다운로드가 특정 앱 버전에 고정되어 새 릴리스마다 웹 코드 수정과 배포가 필요합니다. Next.js 고정 주소를 공개 정식 릴리스의 고정 파일명으로 연결합니다.

## 하는 것

* 랜딩·내비게이션·워크스페이스·설치 안내의 공통 다운로드 링크를 고정 주소로 통일합니다.
* Next.js에서 OS·CPU 허용 목록에 맞는 최신 공개 파일로 임시 리다이렉트합니다. 파일 전달은 GitHub가 담당합니다.
* 데스크톱 CI가 버전별 파일과 같은 내용의 고정 파일명 및 checksum을 준비하고 공개 검증에서 둘을 대조합니다.
* 현재 0.1.2 릴리스에 검증한 고정 파일을 추가한 뒤 웹을 배포합니다.
* CLAUDE.md에 규칙 위치를 연결하고 릴리스 절차에 업로드·검증 조건을 기록합니다.

## 범위 밖

Spring 서버·앱 바이너리 코드·Homebrew의 버전별 ZIP 계약은 변경하지 않습니다. 자동 업데이트와 Windows 10 지원은 추가하지 않습니다.

## 완료 기준

* 버전 상수를 수정하지 않고 새 정식 릴리스가 웹 다운로드에 연결됩니다.
* 잘못된 OS·CPU 입력은 설치 안내로 돌아갑니다.
* 다운로드 시작·안내 이동·Apple Silicon 단일 Mac 다운로드 및 공개 파일 checksum 검증이 통과합니다.
* 검증·리뷰 후 dev 로컬 squash, main fast-forward·push 및 운영 검증을 마칩니다.

선행: 없음

## 지원 범위 변경

사용자 요청으로 신규 Mac 배포는 Apple Silicon만 제공합니다. Intel 선택 메뉴·Mac x64 빌드·고정 주소·공개 필수 파일·지원 안내를 제거하고 Windows x64는 유지합니다. 과거 Intel 릴리스 파일과 당시 검증 기록은 삭제하거나 다시 쓰지 않습니다. Homebrew 변경은 별도 이슈에서 처리합니다.
```

### Linear 댓글 원문

#### 댓글 ecebe678-a7d2-4231-8f30-ff78384415e7

```json
{
  "id": "ecebe678-a7d2-4231-8f30-ff78384415e7",
  "attachments": [],
  "createdAt": "2026-10-16T18:07:10.696Z",
  "updatedAt": "2026-10-16T18:07:10.639Z",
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
운영 반영 및 검증 완료.

- web adbfbdd5: dev 로컬 squash → main fast-forward, minswon-official push 완료. Vercel production dpl_BSGuSfwsAvNfhJGEGkinfxTyZZDt READY 및 heymoa.app 도메인 연결 확인.
- 운영 /download/app?os=mac&arch=arm64, Windows x64 모두 307/no-store → GitHub 최신 정식 고정 파일 → HTTP 200. 파일 크기 각각 132410914 / 112549472 bytes 일치. Mac x64는 /download로 복귀.
- 운영 브라우저에서 Mac Apple Silicon 단일 버튼, Windows 11 x64, 사용 가이드 및 고정 href 확인. Intel 중단 안내는 추가하지 않음.
- 검증: Vitest 2502, E2E 111, 데스크톱 137, lint/typecheck/build 및 최종 리뷰 통과. 공개 지원 파일 5개 checksum 검증 완료.
- docs a16a4e0c, Homebrew ee38551 반영. Homebrew APP-1158 Done 및 brew audit 통과.
- CLAUDE.md와 desktop-downloads 규칙에 고정 URL·릴리스 파일 준비/검증 절차 기록. 이전 앱이 같은 출처 팝업을 차단하는 업데이트 안내는 기존 외부 릴리스 링크 유지.
- 기존 0.1.2 바이너리 재사용. 이번 작업에서 앱 재설치·권한 초기화·새 바이너리 배포는 하지 않음.
```

#### 댓글 b308cfa4-ffcc-48ed-ba40-d886fed5beeb

```json
{
  "id": "b308cfa4-ffcc-48ed-ba40-d886fed5beeb",
  "attachments": [],
  "createdAt": "2026-10-16T17:55:23.016Z",
  "updatedAt": "2026-10-16T17:55:22.806Z",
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
전수 조사에서 구버전 데스크톱 창 정책의 호환성 제약을 확인했습니다. `externalUrl`은 같은 origin URL을 외부 브라우저로 열지 않고 새 창 자체도 거부합니다. 따라서 구버전 로그인·외부 연동의 업데이트 안내와 앱 안에서도 쓰는 설치 도움말의 공식 배포 링크는 기존 외부 릴리스 URL을 유지합니다. 일반 랜딩·내비게이션·워크스페이스·설치 파일 링크는 Next.js 고정 주소로 통일합니다. 보안 정책을 넓히거나 새 앱 바이너리를 덮어쓰지 않습니다.

추가 사용자 결정에 따라 신규 Mac 배포는 Apple Silicon만 남깁니다. 웹 CPU 선택, Mac x64 패키지 명령·CI, 공개 파일 필수 목록, 앱 소스의 지원 판정·안내를 정리했습니다. 과거 Intel 파일·검증 기록은 보존하고 현재 0.1.2 ARM·Windows 공개 파일을 재사용합니다. Homebrew 변경은 APP-1158에서 처리합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1157",
  "uuid": "dc87c5be-c743-4da4-bfee-73d28c72210d",
  "title": "데스크톱 다운로드 고정 주소와 릴리스 파일 자동 연결",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1157/데스크톱-다운로드-고정-주소와-릴리스-파일-자동-연결",
  "gitBranchName": "feature/app-1157-데스크톱-다운로드-고정-주소와-릴리스-파일-자동-연결",
  "createdAt": "2026-10-16T17:38:47.082Z",
  "updatedAt": "2026-10-16T18:07:12.941Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T18:07:12.903Z",
  "startedAt": "2026-10-16T17:38:47.138Z",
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
      "startedAt": "2026-10-16T17:38:47.082Z",
      "endedAt": "2026-10-16T18:07:12.930Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T18:07:12.930Z",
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
        "id": "APP-1158",
        "title": "Homebrew Mac 배포를 Apple Silicon 전용으로 전환"
      }
    ],
    "duplicateOf": null
  }
}
```

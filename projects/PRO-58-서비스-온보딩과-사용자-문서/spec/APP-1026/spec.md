# APP-1026 — 데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1026/데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

데스크톱 앱(PRO-55)은 Mac(arm64/x64)·Windows(x64) 설치 파일을 GitHub Releases 로 배포하고 brew tap 도 제공하지만(<issue id="af188bd4-0555-4d31-9ffe-9654093e9d60" href="https://linear.app/minswon/issue/APP-895/앱-아이콘과-macwindows-설치-파일을-만들고-github로-배포하기">APP-895</issue>), 사용자가 설치하고 처음 회의를 녹음하기까지의 설명이 없습니다. 인증서가 없는 상태라 설치할 때 OS 경고가 뜨는 점, 시스템 소리 권한, 브라우저 로그인 연결, 메뉴 막대/트레이, 종료할 때의 녹음 보호 같은 것을 사용자가 스스로 알아내야 합니다.

## 하는 일 (초안)

* 설치: 다운로드 위치, Mac(brew 또는 dmg)·Windows 단계, **서명·공증 상태와 OS 경고 우회 안내**(현재 서명 여부를 릴리스에서 확인해 사실대로 씀), 업데이트 방법.
* 첫 실행: 브라우저 로그인 → 앱 연결, 마이크와 컴퓨터 소리 권한 허용(OS별 화면), 입력 상태 표시 읽는 법.
* 회의 녹음: 마이크와 컴퓨터 소리 함께 녹음, Zoom·Webex 상대방 소리, 메뉴 막대/트레이로 상태 확인, 「녹음 종료」와 「앱 종료」의 차이, 종료할 때 미전송 보호.
* 문제 해결: 소리가 안 들어옴, 권한 거부, 녹음이 끊김(메인 창 멈춤으로 인한 중단 <issue id="5aea5971-f180-49be-8404-aaf90a698f62" href="https://linear.app/minswon/issue/APP-1014/데스크톱-앱에서-메인-창이-잠깐만-멈춰도-녹음이-끊깁니다">APP-1014</issue> 이력), 블루투스·절전, 로그인 안 됨.
* 미지원 환경(Electron/OS 행렬 밖)에서 시작이 막히는 이유.

## 하지 않는 것

* 앱 기능 변경, 인증서·자동 업데이트 구축(별도), 문서 위치 결정(「도움말 문서」 이슈).

## 알아 둘 것

* <issue id="86bbd7bc-14c6-40d7-96d1-e7db3539fb37" href="https://linear.app/minswon/issue/APP-896/mac-관찰회귀보안-리뷰와-베타-배포-검증-정리">APP-896</issue> 의 Mac·Windows 실제 캡처 검증(Zoom/Webex 상대방 소리, 권한 거부, Bluetooth, sleep/wake)은 「이번 마감 범위 제외 — 미검증」이었습니다. 가이드가 약속하는 동작은 **실제로 확인한 것만** 씁니다.

## 완료 기준

* 새 Mac·Windows 에서 가이드만 보고 설치부터 첫 녹음까지 성공한 기록이 있다.
* 서명·권한 안내가 현재 릴리스의 실제 상태와 일치한다.
```

## 댓글 원문

### 댓글 bf3976c6-da2b-44d1-ae95-d50723c795f4

```json
{
  "id": "bf3976c6-da2b-44d1-ae95-d50723c795f4",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:22.480Z",
  "updatedAt": "2026-10-12T04:04:22.433Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [986cbaa](https://github.com/team-minswon/heymoa-web/commit/986cbaa4fbfada86f23d58d4783a7fa00c4d9227)

**된 것**
- `/help/desktop` 데스크톱 앱 사용법을 만들었습니다. 항목은 7개입니다.
  - **설치**: 지원 환경, DMG·EXE, Homebrew, 서명 없음 경고, SHA256SUMS
  - **첫 실행과 로그인**
  - **회의 녹음**
  - **메뉴 막대와 트레이**: 상태 줄 읽는 법
  - **녹음 중지와 앱 종료**: 종료 확인 창의 세 갈래
  - **업데이트**
  - **막힐 때**
- 화면 문구는 아래에서 그대로 옮겼습니다.
  - 앱 코드: `apps/desktop/src`(트레이·종료 확인·`policy.ts`)와 `renderer/onboarding.*`
  - 공개 릴리스 `desktop-v0.1.0-beta.1`: 서명·공증 없음, 파일 이름, tap README의 brew 명령
- 도움말 「데스크톱 앱」 항목은 세 줄로 줄이고 이 페이지로 잇습니다. 다운로드 페이지에서도 잇습니다.
- 다운로드 페이지 Windows 카드에 「Windows 11」을 적었습니다. 앱은 그 밖의 환경에서 시작하지 않습니다(`policy.ts`).
- 같이 한 것
  - 약관·처리방침·도움말 맨 아래의 문의 상자와 다운로드 페이지의 「웹으로 돌아가기」를 뺐습니다.
  - 처리방침의 「아래 연락처로」는 그 상자를 가리키고 있었으므로 메일 주소를 직접 적었습니다.
- 게이트 5종을 통과했고, codex 2회에서 지적이 없었습니다. 320px 폭에서 넘치는 곳이 없음을 확인했습니다.

**안 된 것**
- 완료 기준 「새 Mac·Windows에서 가이드만 보고 첫 녹음까지」는 사람이 해야 하는 확인이라 남아 있습니다.
- Zoom·Webex 상대방 소리, Bluetooth, 절전에서 깨어난 뒤의 녹음은 APP-896에서 미검증이라 「확인 중」으로만 적었습니다.
- 공개 릴리스는 beta.1이라 APP-1014 수정(메인 창이 잠깐 멈춰도 3초까지 버팀)이 들어 있지 않습니다. 「막힐 때」는 두 버전 모두에 맞는 문장으로 썼습니다.
- 코드로 보면 컴퓨터 소리 권한 거부(`AUDIO_PERMISSION_DENIED`)와 옛 앱(`DESKTOP_CAPTURE_UPDATE_REQUIRED`)은 일반 문구 「녹음을 시작하지 못했습니다」로 떨어집니다. 가이드는 그 문구에서 권한 확인으로 안내합니다. 전용 문구를 만드는 것은 앱·웹 변경이라 이번 범위 밖입니다.
- `apps/desktop/docs/release.md`는 아직 「GitHub Release와 Homebrew cask를 게시하지 않았다」고 적고 있습니다. 실제로는 10/5에 게시됐습니다.

**설계와 달라진 것**
- 「미지원 환경」은 따로 항목을 두지 않고 「설치」 첫 줄에 넣었습니다.
```

### 댓글 66fd47a3-f111-4671-9359-7612d6e023fe

```json
{
  "id": "66fd47a3-f111-4671-9359-7612d6e023fe",
  "attachments": [],
  "createdAt": "2026-10-12T03:45:41.791Z",
  "updatedAt": "2026-10-12T03:45:41.708Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 브랜치 `feature/app-1026-desktop-guide` 는 프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서` 에서 땄습니다.

1. 앱 코드(`apps/desktop/src`)와 다운로드 페이지·릴리스 주소에서 설치·서명·첫 실행·녹음·종료 동작을 짚습니다.
2. 도움말(APP-1024 `/help`) 아래에 데스크톱 가이드 한 쪽을 두고 `/help#desktop`·`/download` 에서 잇습니다.
3. 코드로 확인되는 동작만 씁니다. APP-896 에서 미검증으로 남은 실제 캡처(Zoom·Webex 상대방 소리, Bluetooth, 절전 복귀)는 약속하지 않고 「확인되지 않은 환경」으로 적습니다.
4. 완료 기준의 「새 Mac·Windows 에서 가이드만 보고 첫 녹음까지」는 사람이 해야 하는 확인이라 머지 뒤에도 남깁니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1026",
  "uuid": "a3586759-d8b5-4996-81f5-01aa20394ba0",
  "title": "데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1026/데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가-없다",
  "gitBranchName": "feature/app-1026-데스크톱-앱-설치와-컴퓨터-소리-녹음-사용법-가이드가",
  "createdAt": "2026-10-09T02:29:32.488Z",
  "updatedAt": "2026-10-12T05:08:00.499Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:36.186Z",
  "startedAt": "2026-10-12T03:45:28.584Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T02:29:32.488Z",
      "endedAt": "2026-10-09T02:58:28.302Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-09T02:58:28.302Z",
      "endedAt": "2026-10-09T06:34:24.183Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T06:34:24.183Z",
      "endedAt": "2026-10-12T03:45:29.144Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T03:45:29.144Z",
      "endedAt": "2026-10-12T04:04:36.203Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:36.203Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      },
      {
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      },
      {
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      },
      {
        "id": "APP-1014",
        "title": "데스크톱 앱에서 메인 창이 잠깐만 멈춰도 녹음이 끊깁니다"
      },
      {
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      }
    ],
    "duplicateOf": null
  }
}
```

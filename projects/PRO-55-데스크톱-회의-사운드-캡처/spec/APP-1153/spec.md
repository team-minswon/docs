# APP-1153 — macOS 첫 녹음에서 화면 권한 창과 녹음 오류가 함께 나타납니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1153/macos-첫-녹음에서-화면-권한-창과-녹음-오류가-함께-나타납니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 확인한 것

0.1.0에서 첫 녹음을 세 번 실패하고 앱 재시작 뒤 성공한 제보가 있습니다. 이후 사용자가 제공한 화면에서 macOS 화면 녹화 권한 창과 AUDIO_CAPTURE_FAILED 토스트가 함께 나타나는 것을 확인했습니다. 수정한 서명 앱에서 사용자 승인으로 권한을 초기화하고 첫 녹음을 검증했습니다. 마이크와 컴퓨터 소리를 허용한 뒤 앱 재시작 없이 녹음이 시작됐습니다. 과거 제보 당시의 원인은 확정하지 않습니다.

## 하는 것

* Mac에서 버리는 영상 트랙 때문에 전체 화면 소스를 조회하던 경로를 제거합니다. Electron이 지원하는 격리된 로컬 WebFrameMain 영상 소스와 loopback 오디오를 사용합니다.
* 컴퓨터 소리 권한은 첫 녹음에서 요청하며, 온보딩에는 사전 설정 열기 대신 짧은 안내를 둡니다.
* <issue id="959f2325-f1cb-457c-9e3f-1062b772d2a2" href="https://linear.app/minswon/issue/APP-1149/첫-녹음에서-종료된-소리-입력을-정상-입력으로-받아들입니다">APP-1149</issue>의 종료된 오디오 입력 검증을 함께 적용합니다.
* 일반 실패 토스트를 짧게 하고 데스크톱 권한 도움말로 연결합니다. 재시작을 모든 실패의 필수 조치로 단정하지 않습니다.

## 검증

* 사용자 승인하에 권한만 초기화했으며 앱 재설치 없이 첫 녹음을 확인했습니다. 사용자가 마이크·컴퓨터 소리 팝업을 모두 허용했다고 확인했습니다.
* 권한 허용 뒤 같은 앱 프로세스에서 실제 녹음 시작을 확인했습니다.
* 데스크톱 자동 검사 136개와 Mac 서명·공증·공개 파일 해시 검증을 통과했습니다.
* Intel Mac·Windows 실기기와 거부 뒤 설정 변경 조합은 미검증입니다.

## 범위

기존 사용자의 OS 권한을 임의로 초기화하거나 박동우 님께 질문을 보내지 않습니다. 녹음 원음·발언을 진단 파일에 남기지 않습니다. 자동 녹음 재시도·앱 강제 재시작·Windows 10 지원 확대는 하지 않습니다.

## 완료 기준

자동 회귀 검사와 최초 권한 상태의 실제 앱 증거를 함께 남기고, 허용 후 재시도·재실행 필요 조건을 확인합니다. 자동 테스트 성공을 최초 권한 검증의 증거로 대체하지 않습니다.
```

### Linear 댓글 원문

#### 댓글 424bef04-d3d0-40d7-ab37-92fb614b07e4

```json
{
  "id": "424bef04-d3d0-40d7-ab37-92fb614b07e4",
  "attachments": [],
  "createdAt": "2026-10-16T17:29:19.511Z",
  "updatedAt": "2026-10-16T17:29:19.457Z",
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

마이크 권한을 먼저 요청하고 시스템 오디오 권한은 첫 녹음에서 요청합니다. 전체 화면 소스 조회를 격리된 로컬 프레임으로 대체하고 크기가 0인 캡처 창을 수정했습니다. 사용자의 명시적 승인으로 권한만 초기화한 뒤, 재설치 없이 두 권한을 허용하고 앱 재시작 없이 실제 녹음 시작을 확인했습니다. 사용자가 두 팝업 허용을 확인했습니다. Intel Mac·Windows 실기기 및 거부 후 설정 변경 조합은 별도 미검증입니다.

Mac 배포 파일은 서명·공증과 공개 파일 해시 검증을 통과했습니다. Homebrew도 0.1.2로 갱신했습니다.
```

#### 댓글 4f61a4af-9712-4095-a4a8-54455d1b8f00

```json
{
  "id": "4f61a4af-9712-4095-a4a8-54455d1b8f00",
  "attachments": [],
  "createdAt": "2026-10-16T16:48:43.026Z",
  "updatedAt": "2026-10-16T16:48:43.004Z",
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
추가 실패 지점 확인 및 로컬 수정:

- 설치된 로컬 0.1.2의 Chromium 로그에서 `Invalid resolutions constraints: 0x0` 뒤 AUDIO_CAPTURE_FAILED 확인. macOS 권한 자체만으로 설명할 수 없는 숨김 캡처 창 결함입니다.
- 실제 Electron 44.5.1 최소 비교 실험: 기존 framed 1×1 창은 client height 0 및 getDisplayMedia 미완료, frameless 32×32 창은 16×16 자기 프레임 비디오 캡처 성공. 실험은 audio:false로 수행했습니다.
- 캡처 시작 전에 macOS 마이크 상태 확인: not-determined면 즉시 askForMediaAccess, denied/restricted면 즉시 AUDIO_PERMISSION_DENIED. 승인 후에만 시스템 오디오 캡처를 요청합니다. 요청 중 취소되면 늦게 승인해도 캡처하지 않습니다.
- 숨김 창을 frameless 32×32, 버릴 비디오 트랙은 16×16로 변경. 준비 중 UI에 권한 확인/연결/마무리 상태 표시.
- native 136개 테스트, local-inputs 7개 테스트, 웹 typecheck 및 변경 파일 lint 통과. 기존 앱/권한 재설정 없음.

아직 설치된 앱에 이 추가 수정은 반영하지 않았습니다. 실제 시스템 오디오 첫 승인→양쪽 입력→녹음 전체 흐름은 검증 전이며 완료 처리하지 않습니다.
```

#### 댓글 d859e06a-d196-48b3-9686-5a799e7165e5

```json
{
  "id": "d859e06a-d196-48b3-9686-5a799e7165e5",
  "attachments": [],
  "createdAt": "2026-10-16T16:33:43.848Z",
  "updatedAt": "2026-10-16T16:33:43.709Z",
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
사용자 요청으로 이 Mac의 기존 0.1.1 앱과 프로필·설정을 로컬 비공개 백업한 뒤 Homebrew 앱을 제거했습니다. `tccutil reset All app.heymoa.desktop`이 성공했고, 같은 Developer ID/Team ID로 서명한 로컬 테스트용 0.1.2 앱을 /Applications에 설치했습니다. codesign --verify --deep --strict와 ASAR allowlist가 통과했습니다. 첫 실행 ‘녹음 준비’ 화면에서 마이크가 ‘아직 확인하지 않음’이고 Mac 컴퓨터 소리의 사전 설정 열기 버튼이 없는 것을 확인했습니다. 현재 사용자 직접 권한 허용·첫 녹음 검증을 기다리는 상태입니다. 로컬 서명 빌드로 공증·공개 배포·Homebrew 갱신은 하지 않았습니다. 로그인 브라우저 완료 문서는 서버 미배포라 이번 앱 교체만으로는 확인되지 않습니다.
```

#### 댓글 8ef85167-d9c9-4781-a1e6-6f289eccd0fe

```json
{
  "id": "8ef85167-d9c9-4781-a1e6-6f289eccd0fe",
  "attachments": [],
  "createdAt": "2026-10-16T16:26:49.410Z",
  "updatedAt": "2026-10-16T16:26:49.381Z",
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
로컬 코드 수정과 자동 검증을 마쳤습니다. Mac은 격리된 로컬 프레임의 영상 소스와 loopback 오디오를 사용하며 전체 화면 조회를 하지 않습니다. Windows 화면 소스 조회는 유지합니다. 종료된 입력 검증(APP-1149), 짧은 온보딩과 오류 안내, 데스크톱 권한 도움말 연결을 포함했습니다. 웹 단위 2497개, 네이티브 131개, 타입 검사와 변경 파일 lint가 통과했고 코드 리뷰에서 수정 필요 결함은 발견되지 않았습니다. 아직 새 권한 상태의 실제 서명 Mac 앱에서 첫 허용·거부·재시도를 확인하지 못했으므로 해결 완료나 배포 완료로 표시하지 않습니다. 새 바이너리 배포 전입니다.
```

#### 댓글 57c9e1f8-d221-4a2f-b0e9-3b5e5059bc30

```json
{
  "id": "57c9e1f8-d221-4a2f-b0e9-3b5e5059bc30",
  "attachments": [],
  "createdAt": "2026-10-16T16:20:18.320Z",
  "updatedAt": "2026-10-16T16:20:18.277Z",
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
사용자 제공 화면에서 첫 화면 녹화 권한 창과 일반 AUDIO_CAPTURE_FAILED 토스트가 동시에 표시되는 것을 확인했습니다. Mac 캡처는 버리는 비디오 트랙 때문에 desktopCapturer로 전체 화면을 조회합니다. Electron의 WebFrameMain 비디오 소스로 로컬 캡처 프레임을 사용하여 불필요한 화면 조회를 제거하고, CoreAudioTap 시스템 오디오 권한은 첫 녹음에서 요청하도록 정리합니다. 온보딩의 선행 설정 열기와 긴 오류 안내도 줄입니다. 최초 권한 허용 후 재시작 필요 여부는 실기기 확인 전 단정하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1153",
  "uuid": "4805a86a-732d-4598-927e-004e55174d30",
  "title": "macOS 첫 녹음에서 화면 권한 창과 녹음 오류가 함께 나타납니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1153/macos-첫-녹음에서-화면-권한-창과-녹음-오류가-함께-나타납니다",
  "gitBranchName": "feature/app-1153-macos-첫-녹음에서-화면-권한-창과-녹음-오류가-함께",
  "createdAt": "2026-10-16T15:26:52.497Z",
  "updatedAt": "2026-10-16T17:29:52.588Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:29:20.865Z",
  "startedAt": "2026-10-16T16:20:17.253Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-16T15:26:52.497Z",
      "endedAt": "2026-10-16T16:20:17.277Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-16T16:20:17.277Z",
      "endedAt": "2026-10-16T17:29:20.883Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:29:20.883Z",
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
      },
      {
        "id": "APP-1155",
        "title": "데스크톱 로그인 후 브라우저에 Google 로딩 화면이 남습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

# APP-896 — Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-896/mac-관찰회귀보안-리뷰와-베타-배포-검증-정리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

가짜 stream·빌드 통과는 OS 권한과 실제 회의 캡처의 증거가 아닙니다.

## 하는 것

- 이번 마감 범위 제외 — 미검증·미측정: qa.md의 Mac·Windows 실제 캡처·장치 변경·종료·인증·설치 시나리오를 실행합니다.
- [X] 독립·적대적 리뷰로 bridge·인증·capture lifecycle 결함을 해결합니다.
- [X] 웹 필수 검증·browser 검증·패키지 크기와 미검증 조건을 보고합니다.

## 안 하는 것

미실행 검증을 성공으로 기재하지 않습니다.

## 완료 기준

- 이번 마감 범위 제외 — 미검증·미측정: 웹 필수 게이트 통과, 실제 OS 증거와 명령/아티팩트 경로 보존
- 이번 마감 범위 제외 — 미검증·미측정: Zoom/Webex 상대방 소리·마이크·권한 거부·Bluetooth·sleep/wake·종료 검증
- [X] 리뷰 결함 해결, Windows 미실측은 완료와 구분
- Windows 실기기 검증 취소: 사용자 요청에 따라 실제 Windows 설치·로그인·캡처·종료와 전체 OS 수용을 프로젝트 완료 조건에서 제외합니다.

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: <issue id="af188bd4-0555-4d31-9ffe-9654093e9d60" href="https://linear.app/minswon/issue/APP-895/mac-windows-설치-파일과-github-다운로드-배포-구축">APP-895</issue>

Source: PRO-55-I07 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I07-desktop-acceptance.md @ f5002a4

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 웹·desktop 회귀, 독립·적대적 리뷰의 결함 해결, 가능한 Mac 관찰 및 미검증 범위의 QA 기록를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.
```

### Linear 댓글 원문

#### 댓글 d8d826db-569f-4002-acf6-dd021ce2b036

```json
{
  "id": "d8d826db-569f-4002-acf6-dd021ce2b036",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:52.088Z",
  "updatedAt": "2026-10-05T22:44:52.056Z",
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
반영: web dev/main `2e14edb`, 공개 native source `497c8d9`, [docs main 마감 기록](https://github.com/team-minswon/docs/commit/3a276cfdc69397268074330302d7fdaff7cea2aa)

**된 것**
- 웹·desktop 회귀, 독립·적대적 리뷰의 결함 해결, 가능한 Mac 관찰 및 미검증 범위의 QA 기록를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 065efda3-3764-4d77-a998-56d571a1e829

```json
{
  "id": "065efda3-3764-4d77-a998-56d571a1e829",
  "attachments": [],
  "createdAt": "2026-10-05T13:07:22.681Z",
  "updatedAt": "2026-10-05T13:07:22.617Z",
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
전체 검증 최종 기록(완료 판정 아님)

- 운영 df660d2 Production READY, 최초 방문 anonymous session200/no-store/no-cookie/CORS, 실제 Mac 로그인 유지/할 일→모든 노트/개인 에이전트 초기 패널 확인.
- 실제 권한 실패 무한 대기 결함을 로컬 be60a3c7c4e1580b18a19c6cc288a6494614ac69 (tree9229de0, fix/app-896/capture-cancel-settle)로 수정. capture-host.ts와 회귀 테스트 두 파일만 변경. nativePromise가 미결정이어도 수명주기 폐기가 호출을 확실히 종료함.
- native80/desktop typecheck/scoped TS ESLint와 mandatory gate(웹2071, lint/typecheck/build, E2E84) 모두 통과. codex exec review --base dev exit0, 새 결함 없음.
- 후보 Mac 패키지와10모듈 해시가 같은 QA에서 actual getSources 권한 거부 후 AUDIO_CAPTURE_FAILED13ms, 다시 시도8ms로 종료됨. 실제로 더 이상 시작 대기에 갇히지 않음.
- 아직 운영/설치 앱에는 후보 미반영. merge/push/Actions/Release 없음.
- 실제 PCM 성공, Zoom/Webex 통화·최종 전사/stop drain, Windows/Intel Mac 실제 설치/실행, 최신 최종3플랫폼 설치 파일/Homebrew 배포는 미검증 유지. QA의 macOS screen denied/mic not-determined 때문에 새 접근 권한 확인 후 계속해야 함.

검증표 app896-whole-verification.md, before-fix-evidence.json/evidence.json/candidate-module-hashes.json/actual screenshot 저장. 기존 QA PID72288 및 이전 증거 보존. docs PRO에서 검증표 갱신 중. 이슈 In Progress 유지.
```

#### 댓글 5914f8ee-19e3-4354-99c0-84eb2ab8fbce

```json
{
  "id": "5914f8ee-19e3-4354-99c0-84eb2ab8fbce",
  "attachments": [],
  "createdAt": "2026-10-05T13:00:17.487Z",
  "updatedAt": "2026-10-05T13:00:17.071Z",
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
전체 실제 검증 중 새 수명주기 결함 발견: 최신 설치 앱(df660d2)의 10개 캡처 모듈과 동일 해시를 사용하는 별도 Mac QA에서 화면 입력 선택 실패 → local-host-disposed는 발생하지만 acquire-failed가 없고 'OS 권한 및 로컬 입력 확인 중'이 계속 남습니다. 폐기된 창의 executeJavaScript Promise가 끝나지 않는 경로를 재현하는 회귀 테스트와 명시적인 수명주기 취소 처리를 로컬 브랜치에서 구현 중입니다. 원래 화면 입력 실패 원인은 QA-only native 진단으로 조사 중이며, 이를 운영 권한 오류로 단정하지 않습니다.

운영 웹 main df660d2 Vercel READY와 heymoa.app alias 확인. 최초 방문 cookie-less GET /v1/auth/session은 200 anonymous/no-store/Set-Cookie 없음/CORS 정상. 설치된 Mac 앱에서 할 일 → 모든 노트 실제 이동 확인. Windows 실제 실행 환경은 현재 확인되지 않아 미검증 유지.
```

#### 댓글 4d05187b-3266-4e71-beb4-54c8621816f5

```json
{
  "id": "4d05187b-3266-4e71-beb4-54c8621816f5",
  "attachments": [],
  "createdAt": "2026-10-05T12:50:27.641Z",
  "updatedAt": "2026-10-05T12:50:27.602Z",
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
사용자 요청으로 전체 실제 수용 검증을 시작합니다. 현재 소스 df660d23의 최근 전체 게이트와 아이콘 설치 증거를 기준으로 Mac 앱 로그인·탐색·녹음 입력·종료 보호·세션 및 패키지를 확인합니다. 별도 Audio QA 앱의 기존 기록은 유지합니다.

독립 리뷰는 인증/캡처 경계와 실제 검증 누락을 확인하고, 배포 검증은 Windows 실행 환경과 현재 설치본을 확인합니다. 실제 회의·장치·Windows에 접근하지 못한 항목은 성공으로 표시하지 않고 구체적인 미검증 조건을 기록하겠습니다.
```

#### 댓글 fbf7ce9b-1ae4-487c-9480-7730a52374a5

```json
{
  "id": "fbf7ce9b-1ae4-487c-9480-7730a52374a5",
  "attachments": [],
  "createdAt": "2026-10-05T11:38:00.041Z",
  "updatedAt": "2026-10-05T11:38:00.021Z",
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
Mac 실제 설치본에서 브라우저 로그인 후 데스크톱 워크스페이스 복귀를 확인했습니다. 종료 오류 수정 edcdf26e를 재설치한 뒤 세션 유지, 워크스페이스 이동, 정상 Quit에서 오류창 없이 종료되는 동작도 확인했습니다. 최신 설치본을 다시 켜두었고 Audio QA 앱은 유지했습니다.

데스크톱 Actions #4는 Mac ARM·Intel·Windows 전체 빌드 성공: https://github.com/team-minswon/heymoa-web/actions/runs/37303611133 (actor minswon-official). 설치 파일의 소스·아이콘 일치 검증 중입니다.

증거는 로컬 `pro-55-final-native-qa/installed-cleanup-fixed-workspace.png`, `installed-cleanup-fixed-proof.json`에 보존했습니다. 실제 Mac 회의 캡처/권한/입출력 검사, Dock·메뉴바 실제 화면 여백, Windows 실제 실행 수용 검사는 아직 완료하지 않았습니다. CI 빌드를 실제 Windows QA로 표시하지 않습니다.
```

#### 댓글 f0be3420-b434-4b8e-8e7a-395b40eae7c9

```json
{
  "id": "f0be3420-b434-4b8e-8e7a-395b40eae7c9",
  "attachments": [],
  "createdAt": "2026-10-05T11:17:20.914Z",
  "updatedAt": "2026-10-05T11:21:50.097Z",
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
사용자 확인 후 실제 Mac Google 로그인 QA를 재개했습니다. 약관 동의 대기는 해소됐습니다.

- 기존 실행 검증 앱에서 Google 버튼을 실행했고 disabled/spinner가 5분을 넘겼습니다. 로그인 창 닫기→재시도도 즉시복구되지 않았고, 연결된 Chrome 두 프로필의 탭 및 창 목록에서 OAuth 창이 확인되지 않았습니다. 로그인 완료와 앱 복귀는 미검증입니다.
- 기존 ASAR 파일의 auth-policy/auth-session/auth/preload는 설치된 최신 ASAR와 byte identical입니다. 다만 기존 프로세스는17:43KST에 시작했으므로 디스크 비교가 현재 메모리에 로드된 코드 동일성을 입증하지는 않습니다.
- 운영 POST /v1/auth/desktop/start 합성 요청: 일반 HTTP121ms, Electron44.5.1의 별도 격리 프로필 session.fetch254ms, 모두200 success 및유효한authorizeUrl. ticket/state/쿠키는기록하지않았습니다. 현재 앱의IPC/브라우저 실행 성공을증명하지는않습니다.
- 기존 main PID의1초읽기전용sample에서NSWorkspace/openURL차단stack은관찰되지않았습니다. 원인은미확정이며main/IPC/현재실행환경을추가검토해야합니다.
- 정상 Quit 경고는먼저취소했고,이후‘녹음 종료 후 앱 종료’로안전한stop/wait를선택했으나기존PID는계속실행중입니다. 강제종료·녹음폐기는하지않았습니다. 기존QA앱을폐기종료해도되는지사용자확인을요청했으며,별도AudioQAfixture는유지합니다. 최신/Applications앱실제GUI검증은미완료입니다.
- Windows실제QA환경도여전히필요합니다.

APP-896은In Progress유지,Release/Homebrew공개는아직하지않습니다.
```

#### 댓글 5d218c0a-bbd8-4caa-b963-98d861412288

```json
{
  "id": "5d218c0a-bbd8-4caa-b963-98d861412288",
  "attachments": [],
  "createdAt": "2026-10-05T10:39:35.248Z",
  "updatedAt": "2026-10-05T10:39:35.208Z",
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
### OS별 수용 검증 현황 — 2026-10-05

최신 source는 main/dev `9c0d1ac`이며, Desktop Actions #3(run 37296653557)의 모든 job과 플랫폼별 native 75개 검사가 성공했습니다. 설치 파일 5개의 실제 checksum 및 shipping 코드·아이콘 검증도 완료했습니다.

| 환경 | 확인한 범위 | 아직 확인하지 못한 범위 |
|---|---|---|
| Mac ARM | CI 빌드·native 75개·DMG/ZIP checksum·ASAR/ICNS parity·최신 패키지의 Applications 복사 및 hash | 새 설치 앱 실행·로그인 복귀·Dock/tray·실제 마이크와 회의 상대방 소리·중지/종료 |
| Intel Mac | CI 빌드·native 75개·DMG/ZIP checksum·ASAR/ICNS parity | 실제 설치·로그인·권한·캡처·종료·장치 변경 |
| Windows x64 | CI 빌드·native 75개·NSIS checksum·compiled 코드/PNG·ICO 7개 크기 일치 | 실제 설치/제거·로그인·권한·캡처·종료·장치 변경 |

기존 Mac QA 앱에서 메뉴 Quit→보호 경고→취소와 로그인 창 조작을 실제 확인했습니다. 이 앱은 현재 설치한 최신 패키지가 아니므로 새 패키지의 동작 증거로 확대하지 않습니다. Google 로그인 버튼은 서비스 약관 동의를 포함해 사용자 확인을 기다립니다. 실제 로그인 완료·native 복귀·두 입력 PCM/전사는 아직 미검증입니다.

현재 연결된 환경은 Mac입니다. Windows PC/기존 VM 제공 여부를 사용자에게 확인 요청했습니다. 실물 환경이 없으면 Windows Q2~Q6·Q8·Q10을 미검증으로 유지합니다. Zoom/Webex·Bluetooth·sleep/wake 결과도 실행 전에는 성공으로 기록하지 않습니다.

관련 증거: `/Users/kms/.cache/heymoa-harness/app895-actions-37296653557/verification-manifest.json`, `/Users/kms/.cache/heymoa-harness/app895-package-bbcfc53/installed-proof.json`. 공개 Release·cask 미게시이며 이슈·프로젝트 In Progress를 유지합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-896",
  "uuid": "86bbd7bc-14c6-40d7-96d1-e7db3539fb37",
  "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-896/mac-관찰회귀보안-리뷰와-베타-배포-검증-정리",
  "gitBranchName": "feature/app-896-mac-관찰회귀보안-리뷰와-베타-배포-검증-정리",
  "createdAt": "2026-10-05T06:56:10.028Z",
  "updatedAt": "2026-10-09T02:29:32.789Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T22:44:50.905Z",
  "startedAt": "2026-10-05T07:16:04.817Z",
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
  "attachments": [
    {
      "id": "c73b144c-f39f-4b5a-9341-3891ef375114",
      "title": "실제 검증 결과와 남은 완료 조건",
      "subtitle": "",
      "url": "https://github.com/team-minswon/docs/blob/09050cf43d32f018cdd26f4c13b0e770d0507ce7/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%EC%8B%A4%EC%A0%9C-%EC%82%AC%EC%9A%A9-%EA%B2%80%EC%A6%9D%EA%B3%BC-%EB%82%A8%EC%9D%80-%EB%A7%88%EA%B0%90-%EC%A1%B0%EA%B1%B4"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-05T06:56:10.028Z",
      "endedAt": "2026-10-05T07:09:48.935Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:09:48.935Z",
      "endedAt": "2026-10-05T07:16:04.832Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:04.832Z",
      "endedAt": "2026-10-05T22:44:50.923Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:50.923Z",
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
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-901",
        "title": "첫 방문과 만료 세션을 구분하는 인증 상태 API 제공"
      },
      {
        "id": "APP-894",
        "title": "메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기"
      },
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      }
    ],
    "duplicateOf": null
  }
}
```

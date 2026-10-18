# 웹 루트를 유지하는 Electron workspace와 보안 경계

> 운영 웹을 그대로 여는 독립 Electron 앱과 이후 캡처가 사용할 제한된 bridge를 만듭니다.

- 이슈: [APP-890](https://linear.app/minswon/issue/APP-890)
- 프로젝트: [PRO-55](../../prd.md)
- 영향받는 서비스: heymoa-web·Electron
- 계약 변경: optional desktop bridge 신규, 공개 REST·전사 계약 변경 없음
- 근거 계약·ADR: 웹 `lib/transcription/capture-config.ts`·`asyncapi.yml` 유지
- 읽은 문서: docs `origin/main @ ef538da`

## 문제

현재 package.json과 pnpm-workspace.yaml은 단일 웹만 구성합니다. 웹 tsconfig의 전체 TypeScript glob은 새 desktop 코드를 포함하고 pnpm install 정책은 모든 binary 설치 스크립트를 거부합니다. 운영 웹의 기능을 앱에 번들하면 웹 업데이트가 바이너리 업데이트를 요구합니다. 기존 웹 체크아웃의 .next 용량은 캐시를 포함하므로 실제 배포 크기의 기준으로 사용할 수 없습니다.

## 설계

웹 루트를 유지하고 apps/desktop에 독립 package.json·tsconfig·main/preload·정책 함수·node test를 둡니다. TypeScript로 compile하고 런타임은 Electron만 포함합니다. npm metadata에서 Electron과 electron-builder를 확인한 뒤 desktop package에 exact pin합니다. 확정 버전은 `apps/desktop/package.json`의 devDependencies에서 읽습니다. 지원 OS·CPU 정책은 `apps/desktop/src/policy.ts`의 `platformSupport`를 정본으로 두고 macOS와 Windows의 실제 버전을 검사합니다. Linux는 지원하지 않습니다. 지원하지 않는 환경에서는 명확히 안내하고 capture capability를 제공하지 않습니다.

운영 앱의 origin은 검증한 HeyMoa 운영 origin으로 고정합니다. 개발 URL은 app.isPackaged가 false인 개발 실행에서만 loopback host를 허용합니다. BrowserWindow는 nodeIntegration false·contextIsolation true·sandbox true입니다. preload는 raw ipcRenderer·shell·fs를 공개하지 않고 capability 조회·검증된 녹음 요약 보고만 제공합니다. 이후 캡처 grant는 APP-892에서 추가합니다. main은 모든 IPC마다 sender webContents·현재 mainFrame·정확한 URL origin·payload schema를 확인합니다. 외부 frame은 어떤 permission도 얻지 못합니다. 외부 링크는 http(s) URL만 OS 브라우저로 열고 privileged popup을 생성하지 않습니다. navigation과 permission 정책에서 동일 origin 판정을 사용합니다.

원격 웹 정책과 bridge schema의 정본은 `apps/desktop/src/policy.ts`의 `PRODUCTION_ORIGIN`, `applicationUrl`, `trustedSender`, `recordingSummary`입니다. sandbox preload는 로컬 runtime 모듈을 require할 수 없으므로 `apps/desktop/src/preload.ts`는 Electron만 runtime으로 import하고 공유 타입은 type import로 지웁니다. 현재 bridge는 캡처를 제공하지 않고 녹음 요약의 schema 검사만 수행합니다.

navigation hook은 `apps/desktop/src/security.ts`의 `secureContents`가 소유합니다. Electron은 `will-frame-navigate` 뒤에 `will-navigate`를 보내고 앞 이벤트를 취소하면 뒤 이벤트를 보내지 않습니다. 따라서 외부 subframe만 앞 이벤트에서 차단하고 main frame의 외부 이동은 뒤 이벤트에서 차단하며 안전한 OS 브라우저 링크로 전환합니다. 외부 redirect와 webview 부착은 차단하고 popup은 privileged 창을 생성하지 않습니다. 이벤트 순서와 취소에 따른 후속 이벤트 생략은 `apps/desktop/test/security.test.cjs`에서 검증합니다.

로컬 package 명령은 macOS .app을 생성하며 audio usage description과 microphone usage description을 포함합니다. packager files는 compile 결과·metadata·필요한 라이선스만 허용하고 웹 source·.next·웹 node_modules는 포함하지 않습니다. macOS 배포 서명 identity가 없는 상태를 unsigned preview로 기록합니다. 최소 앱은 아직 캡처·인증 교환·트레이를 구현하지 않습니다.

pnpm workspace에서 electron-builder가 루트 웹 dependencies도 수집하므로 `apps/desktop/package.json`의 `build.files`는 node_modules 디렉터리와 그 하위 파일을 명시적으로 제외합니다. runtime JavaScript가 로컬 compile 결과와 Electron만 사용하는 현재 기반 앱의 제약이며, 새 runtime dependency를 도입하면 packager와 검증기를 함께 재검토해야 합니다. `apps/desktop/scripts/verify-package.cjs`의 `listPackage`, `allowed`, 필수 파일 검사로 실제 app.asar 목록을 검증하고 예상하지 않은 파일을 실패로 처리합니다. ASAR 크기는 해당 검증기의 실행 출력에서 읽으며 문서에 복사하지 않습니다.

웹 tsconfig는 desktop을 제외하고 web ESLint/Vitest는 desktop 테스트를 중복 수집하지 않도록 구성합니다. Vercel install에서 Electron 바이너리 다운로드를 피하는 명령을 제공하고 Next root와 기존 build 명령을 유지합니다. 변경 전 웹 build에서 client/static/server tracing 파일 크기를 측정하고 변경 후 같은 조건으로 비교합니다. 이 작업에서 웹 클라이언트 코드를 바꾸지 않으므로 desktop runtime이 웹 trace에 혼입되면 실패입니다.

Vercel 배포는 루트 `vercel.json`의 `installCommand`로 `package.json`의 `install:vercel`을 호출합니다. `scripts/install-vercel.mjs`는 Electron binary 다운로드를 생략하는 환경에서 frozen-lockfile install을 실행합니다. 이 선언은 해당 코드 배포부터 적용하며 dashboard의 기존 build command·root directory·output directory를 변경하지 않습니다. Next 배포 크기는 실제 static/server/tracing 산출물을 기준으로 비교하고 `.next` cache 전체 용량으로 대신하지 않습니다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 웹을 apps/web로 이동 | Vercel root·alias·하네스를 함께 바꿀 이유가 현재 목표에 없음 |
| Next 서버를 앱에 번들 | 운영 웹 기능 재배포·서버 runtime·크기가 모두 중복됨 |
| Electron main을 웹 tsconfig로 빌드 | 서버/렌더러 모듈 경계와 출력이 섞임 |
| 임의 URL을 환경변수로 production에서 허용 | 원격 사이트가 네이티브 bridge에 접근할 수 있음 |

## 범위 밖

APP-892 캡처, APP-891 서버 인증, APP-893 웹 통합, APP-894 트레이, APP-895 공개 Release CI는 별도 이슈입니다. BrowserWindow에 Google 로그인 정책을 우회하는 UA 조작은 하지 않습니다.

## 실패와 되돌리기

IPC 또는 origin 검증 실패는 거부하며 개인정보 없는 진단을 남깁니다. unsupported OS와 offline 웹 오류는 성공 화면으로 숨기지 않습니다. 새 패키징·workspace 설정은 기존 웹을 그대로 유지하므로 해당 커밋 revert로 되돌릴 수 있습니다. 앱 package에 웹 source가 포함되면 빌드 검증이 실패하도록 검사합니다. 인증서가 없으므로 서명·공증과 자동 업데이트 성공은 이 이슈에서 주장하지 않습니다.

기반 앱은 모든 media permission을 거부합니다. 마이크와 시스템 오디오를 허용하는 수명 제한 grant는 APP-892에서 추가하며 기존 웹 Google 로그인과 연결 OAuth의 실제 앱 왕복은 APP-891·APP-893이 구현합니다. 창 종료 보호와 renderer 종료 뒤 녹음 상태 처리는 APP-894 범위입니다. 이번 기반 앱의 실행 성공을 캡처·인증·녹음 복구 검증으로 해석하지 않습니다.

## 열린 질문

운영 origin은 실제 웹 도메인을 확인해 `PRODUCTION_ORIGIN`으로 고정했습니다. Windows 실제 설치·캡처는 APP-896에서 실측하며 현재 개발 Mac에서는 대신 성공을 주장하지 않습니다.

## 성공 기준

- [ ] exact origin·mainFrame·잘못된 payload·외부 navigation·permission 테스트가 통과합니다.
- [ ] desktop typecheck·compile·로컬 .app 패키징과 지원 OS 안내를 확인합니다.
- [ ] 앱 산출물에 웹 source·.next·웹 node_modules가 없습니다.
- [ ] 웹 기존 필수 검증과 production 크기·tracing 혼입 확인이 통과합니다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-890/기존-웹을-그대로-사용하는-macwindows-데스크톱-앱-기반-만들기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

같은 운영 웹을 여는 얇은 앱 기반이 없고 기존 pnpm·TypeScript·Vercel 설정은 단일 웹을 가정합니다.

## 하는 것

- [ ] apps/desktop workspace와 독립 TypeScript 빌드·테스트 명령을 추가합니다.
- [ ] 운영 HTTPS exact origin·메인 frame IPC 검증·최소 preload API·navigation 정책을 구현합니다.
- [ ] 웹 tracing과 desktop packager files allowlist를 분리합니다.
- [ ] 지원 Electron 버전·OS 행렬·미지원 시작 차단을 확정하고 packaged capture 테스트용 로컬 .app 명령을 제공합니다.

## 안 하는 것

캡처 믹싱·로그인 교환·제품 트레이는 후속 초안에서 구현합니다.

## 완료 기준

- [ ] web 기존 검증과 desktop typecheck·보안 계약 테스트 통과
- [ ] 외부 frame·origin·payload 및 popup에 캡처 권한 비노출
- [ ] 앱 패키지에 .next·웹 서버·웹 source 미포함

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: 없음

Source: PRO-55-I01 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I01-desktop-workspace.md @ f5002a4
```

### Linear 댓글 원문

#### 댓글 95ef6160-6792-4643-b925-d437ff83137c

```json
{
  "id": "95ef6160-6792-4643-b925-d437ff83137c",
  "attachments": [],
  "createdAt": "2026-10-05T07:10:22.161Z",
  "updatedAt": "2026-10-05T07:10:22.077Z",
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
반영: web `pro-55/desktop-audio` squash `50a4c5896cf8b01514da1478b8e5e338e206aed5` · docs `docs/pro-55/specs` `b603361b4538c0d808a41aabe53a01d6a6db23f2` (원격 SHA 확인)

**된 것**
- 운영 웹을 여는 Electron workspace와 origin/main-frame/IPC/권한 보안 경계를 구축했습니다.
- desktop 12개 테스트·타입 검사·빌드·macOS arm64 패키징·실제 앱 실행을 확인했습니다.
- 웹 2,018테스트, lint/typecheck/build, Playwright 81개와 Codex·독립 리뷰를 통과했습니다. 병합 직전 `pnpm test:run && pnpm verify`도 통과했습니다(Node 25는 experimental webstorage 비활성화).
- 웹 static/server/trace 크기와 파일 개수는 기존과 동일하며 Electron trace 혼입은 없습니다. Vercel 설치 중 Electron 바이너리를 생략합니다.

**안 된 것**
- 캡처 APP-892, 인증 APP-891·893, 메뉴·트레이 APP-894, 아이콘·릴리스 APP-895, 실제 Windows 검증 APP-896이 남았습니다. 현재 앱은 unsigned 기반 preview이며 캡처 capability는 false입니다.

**설계와 달라진 것**
- Vercel helper의 실제 선택을 vercel.json으로 고정했습니다. pnpm collector가 포함한 웹 의존성을 ASAR에서 명시적으로 제외하고 검증했습니다. docs spec에 반영했습니다.
```

#### 댓글 75a9747c-02ef-4e7a-bf5c-ca35b4a919f0

```json
{
  "id": "75a9747c-02ef-4e7a-bf5c-ca35b4a919f0",
  "attachments": [],
  "createdAt": "2026-10-05T07:08:05.045Z",
  "updatedAt": "2026-10-05T07:08:05.025Z",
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
④ 검증 중 발견한 문제와 처리

독립·적대적 리뷰에서 `will-frame-navigate`가 외부 main frame 탐색을 먼저 취소해 OS 브라우저 열기가 실행되지 않는 P2를 발견했습니다. subframe만 앞 이벤트에서 차단하고 main frame은 `will-navigate`에서 처리하도록 수정했습니다. 실제 이벤트 순서와 취소 동작을 재현하는 회귀 테스트를 추가했고 desktop 12개 테스트가 통과했습니다.

기존 웹 테스트는 로컬 Node 25의 experimental webstorage로 실패했으나 `NODE_OPTIONS=--no-experimental-webstorage`에서 147파일·2,018테스트가 통과했습니다. 웹 lint/typecheck/build와 Playwright 81개도 통과했습니다. macOS arm64 packaged 앱에서 운영 웹 화면을 직접 확인했습니다. Windows 실제 검증과 캡처·인증·트레이는 후속 이슈 범위입니다.
```

#### 댓글 5d42e457-dd45-44e1-9666-27a248c2ae47

```json
{
  "id": "5d42e457-dd45-44e1-9666-27a248c2ae47",
  "attachments": [],
  "createdAt": "2026-10-05T07:08:03.945Z",
  "updatedAt": "2026-10-05T07:08:03.916Z",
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
③ 설계 반영

Vercel 웹 설치에서 Electron 바이너리 다운로드를 생략하도록 루트 `vercel.json`이 `pnpm install:vercel`을 선택하게 했습니다. 운영 Dashboard는 Next.js 자동 설정·루트 디렉터리 비움·Node 24.x 그대로입니다.

패키징에서 pnpm workspace의 웹 의존성이 수집되는 것을 발견해 `node_modules`를 명시적으로 제외하고 ASAR 파일 허용 목록 검사를 추가했습니다. sandbox preload는 Electron 이외의 로컬 런타임 모듈을 import하지 않습니다. 웹 static/server/추적 파일 크기는 수정 전후 동일하며 Electron 파일 혼입이 없습니다.
```

#### 댓글 f625dc94-8d6f-4ed7-b477-a1663443c4f2

```json
{
  "id": "f625dc94-8d6f-4ed7-b477-a1663443c4f2",
  "attachments": [],
  "createdAt": "2026-10-05T06:59:28.204Z",
  "updatedAt": "2026-10-05T06:59:28.175Z",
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
① 착수

전용 worktree /Users/kms/Desktop/heymoa/ws/pro-55-web의 pro-55/desktop-audio에서 feat/app-890/desktop-workspace를 분기했습니다.
수정 전 웹 production build 크기를 측정한 뒤, 독립 Electron package·보안 정책·로컬 .app 패키징을 구현합니다.
웹 root와 기존 캡처·인증 흐름은 이 이슈에서 유지하며, APP892·891·893이 이어서 연결합니다.
계획: docs/issues/APP-890-desktop-workspace/plan.md · spec 10aaa34
```

#### 댓글 e8d97a84-5802-4a2b-a19c-369c8d435e49

```json
{
  "id": "e8d97a84-5802-4a2b-a19c-369c8d435e49",
  "attachments": [],
  "createdAt": "2026-10-05T06:58:50.855Z",
  "updatedAt": "2026-10-05T06:58:50.802Z",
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
② 설계 확정

웹 루트를 유지하고 apps/desktop에 독립 Electron compile·로컬 .app 패키징과 exact origin/mainFrame bridge 검증을 둡니다. 캡처·로그인·트레이는 후속 이슈에서 연결합니다. 운영 origin은 현재 웹의 https://heymoa.app을 확인했습니다.

spec: docs/app-890/desktop-workspace @ 10aaa34 · projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-890/spec.md

현재 Mac 배포 서명 인증서와 Windows 실측이 없으므로 이 범위의 성공을 주장하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-890",
  "uuid": "9d3037da-0c3a-4186-bd85-a841f474ad9c",
  "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-890/기존-웹을-그대로-사용하는-macwindows-데스크톱-앱-기반-만들기",
  "gitBranchName": "feature/app-890-기존-웹을-그대로-사용하는-macwindows-데스크톱-앱",
  "createdAt": "2026-10-05T06:55:51.260Z",
  "updatedAt": "2026-10-05T07:49:50.842Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T07:10:20.760Z",
  "startedAt": "2026-10-05T06:58:53.675Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T06:55:51.260Z",
      "endedAt": "2026-10-05T06:58:53.735Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T06:58:53.735Z",
      "endedAt": "2026-10-05T07:10:20.801Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T07:10:20.801Z",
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
    "blocks": [
      {
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      },
      {
        "id": "APP-892",
        "title": "마이크와 컴퓨터 소리를 함께 녹음해 전사하기"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      },
      {
        "id": "APP-894",
        "title": "메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기"
      },
      {
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      },
      {
        "id": "APP-891",
        "title": "브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)"
      }
    ],
    "duplicateOf": null
  }
}
```

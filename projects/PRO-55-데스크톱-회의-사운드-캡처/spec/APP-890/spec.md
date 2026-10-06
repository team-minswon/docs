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

# 출시와 되돌리기

갱신: 2026-10-05

## 진입 조건

- 운영 웹 인증·bridge 호환·기존 회귀 확인.
- macOS 패키지의 오디오 사용 설명과 실제 nonzero PCM 확인.
- Windows 설치 파일 빌드와 실제 OS 캡처 확인을 별도 판정.
- 개발 서명·Developer ID 서명·공증 여부를 구분.

## 순서

웹·서버 호환 배포→로컬 패키지 실험→GitHub Releases의 제한 테스트 배포→실제 OS 검증→서명·공증 공개 배포 순서입니다. 웹 레포 구현은 APP 브랜치를 로컬 squash로 PRO 브랜치에 합치고 검증 후 PRO를 dev에 반영합니다. remote web PR은 만들지 않습니다. docs는 Moa 문서 검토 묶음을 사용합니다.

| 단계 | 확대 조건 | 중단 조건 |
|---|---|---|
| 내부 테스트 | 설치·로그인·두 입력 실제 PCM·종료 보호 확인 | 무음 성공 표시·로그인 실패·권한 누수 |
| 다운로드 제공 | GitHub Release 경로·checksum·서명 상태 확인 | 다른 산출물 혼입·checksum 불일치 |
| 공개 배포 | Mac Developer ID 서명·공증 및 Windows 배포 정책 확인 | 서명 상태와 안내 불일치 |

현재 확인한 개발 Mac에는 유효한 배포 서명 identity가 없습니다. 사용자가 Apple Developer 계정을 준비하기 전에는 unsigned preview로 명시합니다. macOS 자동 업데이트는 서명 요구를 충족한 뒤 활성화하고 그 전에는 새 버전 다운로드로 안내합니다. Homebrew는 동일 파일을 받는 자체 tap 선택지이며 Gatekeeper 우회 옵션을 제공하지 않습니다.

## 운영 배포 확인 — 2026-10-05

서버와 웹의 호환 배포를 확인했습니다. Mac ARM 설치 앱의 브라우저 로그인 후 native 워크스페이스·계정 표시, 재설치 후 세션 유지와 cleanup 수정 후 정상 종료를 확인했습니다. 실제 회의 캡처·Intel/Windows 수용과 공개 배포는 아직 완료하지 않았습니다.

| 대상 | 배포 근거 | 확인한 범위 |
|---|---|---|
| 서버 | dev `01c0f579`, [PR #347](https://github.com/team-minswon/heymoa-server/pull/347), [Deploy 37290569536](https://github.com/team-minswon/heymoa-server/actions/runs/37290569536) 성공 | ECS revision 77 rollout `COMPLETED`, healthy task 2개, migration 1604 및 startup 성공 |
| 웹 최초 호환 배포 | main·dev `232ec5c`, tree `9164980` | Vercel production `5sfFPBEYm`와 preview `FZoBppeF` 모두 `READY`, production에 `heymoa.app` alias 연결 |
| 아이콘 변경 후 웹 배포 | main·dev `c592dabd103012cef4b9b8c56cb7c4cfb67eeded`, tree `81d520d` | Vercel production `dpl_71yjbqc3JWU66MyKJ1wdMmG4W9mR`와 preview `dpl_65ee399rvrBtTRB72F1qBbQ9bR5m` 모두 도구로 `READY` 확인 |
| APP-894 시작 전 종료 개선 | local PRO `0eb0b01` → main·dev `9c0d1ac808f6abf2123ef1d0cd166ee40d3f13b2`, tree `6ef1e8d85c229c200801722e60553671d9d310cf` | 정상 push와 검증 source `bbcfc53` 대비 tree 일치 확인. Vercel production `dpl_GHE9DqsKEmhjuSPq8nPo5oawfJrc` 및 dev preview `dpl_8nUj2RynjLMLUTNxPFABttENCYPR` 모두 MCP로 `READY` 확인 |
| APP-894 파괴된 창 cleanup | source `4a3c4c0` → PRO·main·dev `edcdf26ebdd01b3f3dbeeb14cdd34a2711d63583`, tree `22e65dff04b6830356347b28bddcfb872694356e` | source와 tree 일치 및 push 확인. 로컬 Mac ARM 패키지를 설치해 로그인 세션 유지·워크스페이스와 예외 없는 native Quit·재실행 확인. Vercel production `dpl_7djdXMHArC93ocBBSjpUjEJTe2rk` 및 dev preview `dpl_D1UDbxoVggGaWtmsqsVNukSawXhq` 모두 `READY` 확인. 원격 main·dev만 같은 SHA인 것도 확인 |

웹은 검증한 로컬 후보를 main·dev에 일반 Git push하여 기존 Vercel 자동 배포로 반영했습니다. 원격 작업 브랜치와 PR은 만들지 않았습니다. dev에 main을 일반 merge하여 두 브랜치의 SHA와 이력을 연결했고 이후 dev→main fast-forward 승격이 가능하도록 했습니다. 데스크톱 Actions는 수동 패키징만 담당합니다.

운영 API에서 쿠키 없는 `GET /v1/auth/session`은 `200 anonymous`, `Cache-Control: no-store`, `Set-Cookie` 없음으로 응답했습니다. 인증이 필요한 `/v1/auth/me`는 `401`을 유지했습니다. desktop start는 `200`, authorize는 `302`, Google 인증 화면 이동도 `302`였으며 Google redirect URI는 기존 HTTPS `/v1/auth/oauth2/callback/google`을 사용했습니다. 이 확인은 Google 계정 인증 완료와 native callback 복귀·쿠키 교환 성공을 포함하지 않습니다.

안전한 상태·경로만 남긴 로컬 증거는 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/operating-session-probe.json`과 `operating-desktop-authorize.json`입니다. 문서에는 token·code·ticket·cookie 원문이나 인증 로그 본문을 옮기지 않습니다.

공개 GitHub Release와 Homebrew cask는 게시하지 않았습니다. Mac ARM의 로그인 복귀·정상 종료 확인과 별도로 실제 회의 녹음·미전송 종료 보호, Dock·메뉴 여백 pixel 모양 및 Intel·Windows 수용 검증이 남아 있습니다. 각 수용 결과는 [qa.md](qa.md)에 구분하여 기록합니다.

## Mac 아이콘 제공 결정 — APP-895

Icon Composer는 구현 중 검토한 도구이며 사용자 요구나 출시 필수 조건이 아닙니다. Composer EULA 승인을 기다리거나 CLI로 우회하지 않습니다. 이번 범위에서는 legacy `.icns`로 사용자가 요청한 Mac 앱 아이콘 형태를 제공합니다. electron-builder 26의 `mac.icon`은 `.icns`를 지원하며 현재 `apps/desktop/scripts/build-icons.mjs`의 `sips`·`iconutil` 경로를 사용합니다. 이 경로는 Icon Composer나 Xcode를 추가로 요구하지 않습니다. modern `.icon` 제작은 필수 범위에서 제외합니다. [electron-builder 26 macOS 설정](https://www.electron.build/v26/docs/mac/#icon)

Apple은 새 macOS에서 기존 둥근 사각형 Mac 아이콘을 template에 맞게 mask 또는 확장한다고 설명합니다. 이 OS 동작과 별도로 최종 패키지의 Dock 표시를 실제로 확인합니다. [Apple WWDC25 세션 220](https://developer.apple.com/videos/play/wwdc2025/220/)

기존 full-bleed master의 새·마이크 그림을 유지하고 Mac legacy용 원본에만 둥근 모서리 alpha를 적용한 자산을 source `8be01ed`에 반영했습니다. 96% inset은 사용하지 않았습니다. Windows의 불투명 ICO와 트레이 20px PNG는 별도 자산으로 유지했습니다. ICNS 검사와 Mac ARM 디렉터리 패키징은 통과했으나 실제 설치·Dock 표시 수용은 아직 완료하지 않았습니다.

이 source는 local PRO `7bc6cd6`을 거쳐 main·dev `c592dabd`에 반영됐으며 source와 배포 commit의 tree가 정확히 일치했습니다. 검증 후 main·dev를 atomic push했고 원격 작업 브랜치와 PR은 만들지 않았습니다. 브라우저에서 확인한 `minswon-official` 계정으로 dev `c592dabd`의 [Desktop Actions 두 번째 실행](https://github.com/team-minswon/heymoa-web/actions/runs/37294440492)을 수동 요청했습니다. source-policy와 Mac ARM·Intel·Windows 패키징이 모두 성공했습니다. 두 Mac 아키텍처의 DMG·ZIP 및 Windows x64 NSIS 설치 파일 총 5개의 SHA-256을 검증했고, ASAR allowlist·compiled 모듈·ICNS·Windows ICO도 검증했습니다. 안전한 전체 hash와 파일별 검증 근거는 `/Users/kms/.cache/heymoa-harness/app895-actions-37294440492/verification-manifest.json`에 있습니다. 이 파일 생성 결과는 실제 설치 앱의 작동이나 공개 Release 게시를 뜻하지 않습니다.

### 아이콘 여백 후속 조정 — 검증·통합 완료

사용자 요청으로 새 Mac 원본의 rounded alpha를 제거하고 coral 정사각형 네 모서리를 불투명하게 채웠으며 새·마이크를 약 8% 확대했습니다. 메뉴바도 18→20px padding 대신 20px·40px 직접 resize로 바꿨습니다. 이전 `8be01ed`의 rounded-alpha 결정은 해당 source의 이력이며 새 로컬 후보에는 이 후속 결정을 적용합니다.

source `8dc8d5f1`은 웹 2071개 테스트·lint·typecheck·build·E2E 84개, native 75개·desktop typecheck·icon 검사와 codex 리뷰를 통과했습니다. 검증한 9개 변경 파일을 main·dev `df660d231d0adb5c4cd6d4a9241a4c81fece8f66`로 통합했고 tree `e3101cf523b8907b583ce350aec465e53aef61fc`가 source와 같습니다. 새 로컬 Mac ARM 패키지의 Applications 재설치·재실행 후 세션 유지·워크스페이스 표시와 설치 hash를 확인했습니다. 사용자 요청에 따른 Dock·SystemUIServer 종료 후 자동 재실행도 PID 변경으로 확인했습니다. 수치·hash·파일 시안 비교와 OS 재실행의 한계는 [qa.md](qa.md)의 후속 확인에 기록합니다. Actions #4는 이전 `edcdf26` 산출물이며 새 아이콘의 Actions 설치 파일은 아직 만들지 않았습니다. 실제 Dock pixel, 새 패키지의 인증·종료 재검증, 회의 캡처와 Intel·Windows 수용은 별도로 남으며 Release·cask는 미게시입니다.

## 빌드 경계

APP-894 후속 source `9c0d1ac`의 [Desktop Actions 세 번째 실행](https://github.com/team-minswon/heymoa-web/actions/runs/37296653557)은 `SUCCESS`로 완료했습니다. actor와 triggering actor는 브라우저에서 확인한 `minswon-official`이며 source-policy와 Mac ARM·Intel·Windows 패키징 네 job 모두 성공했습니다. 각 패키징 job의 native 75개 테스트도 통과했습니다. 다운로드한 설치 파일 5개의 실제 SHA-256과 ASAR·ICNS·ICO parity 검증을 완료했으며 근거는 `/Users/kms/.cache/heymoa-harness/app895-actions-37296653557/verification-manifest.json`입니다. 같은 source의 로컬 Mac ARM 패키지 및 Applications 앱과 두 Mac CI ASAR가 byte 단위로 일치했습니다. 이 CI에는 아래 cleanup 수정이 포함되지 않습니다.

사용자 승인 후 이전 QA 앱의 소리 폐기 종료를 완료하고 Applications 앱에서 실제 Google 로그인 후 native 워크스페이스와 계정 표시를 확인했습니다. Google 중간 선택 UI는 관찰하지 못했고 이전 spinner 원인은 단정하지 않습니다. source `9c0d1ac` 앱의 정상 Quit에서 파괴된 창 getter 오류를 재현하여 cleanup source `4a3c4c0`로 수정했습니다. 새 로컬 Mac ARM 패키지는 ASAR 91860 bytes·SHA-256 `16342848fc20ff9b7322c0c77226de92b40c5d32fe5002e7b590d5ae5cc3dff1`이며 ICNS는 승인 원본과 같습니다. 재설치 후 로그인 세션 유지·워크스페이스 표시, 예외 창 없는 native Quit과 재실행을 확인했습니다. 증거와 이전 앱 진단 한계는 [qa.md](qa.md)에 기록합니다.

20:32 KST에 브라우저 `minswon-official` 계정으로 통합 dev source `edcdf26`의 [Desktop Actions #4](https://github.com/team-minswon/heymoa-web/actions/runs/37303611133)를 수동 실행했습니다. 전체 run이 `SUCCESS`로 완료됐고 source-policy와 Mac ARM·Intel·Windows 세 패키징 job 모두 성공했습니다. actor·source `edcdf26` metadata와 세 패키징 job의 native 75개 테스트 통과를 확인했고, 다운로드한 설치 파일 5개의 실제 SHA-256이 SHA256SUMS와 일치했습니다. 두 Mac ASAR는 91860 bytes·`16342848fc20ff9b7322c0c77226de92b40c5d32fe5002e7b590d5ae5cc3dff1`이며 ICNS와 함께 설치된 로컬 패키지와 byte 단위로 같았습니다. Windows ASAR는 91922 bytes·`82d03d1d83d84d14e79e3bd91fdcd37c619807810a8225c9ec15e8211a5010fb`로 compiled 모듈·PNG는 같고 copied 파일 세 개만 CRLF 차이가 있었습니다. ICO 일곱 frame도 source와 같았습니다. 근거는 `/Users/kms/.cache/heymoa-harness/app894-actions-37303611133/verification-manifest.json`과 같은 폴더의 `installer-checksums.json`·`icon-parity.json`·`inspect/asar-parity.json`입니다. 설치 파일 검증은 실제 Windows 수용이나 공개 Release·cask 게시를 뜻하지 않습니다. 실제 회의 캡처, Dock·메뉴 여백 pixel 모양과 Intel·Windows 수용도 남았습니다. Release·cask는 게시하지 않았습니다.

Electron은 desktop workspace의 dev dependency로 둡니다. 패키징 files allowlist에는 compiled main/preload·아이콘·라이선스만 넣고 `.next`·웹 source·웹 node_modules는 제외합니다. 웹 Vercel install에서는 Electron binary 다운로드를 피하고 기존 root/build command를 유지합니다. CI는 OS·아키텍처별 산출물과 압축/설치 후 크기를 기록합니다. 서명 비밀은 repo에 넣지 않습니다.

I01 작업 전 같은 조건의 웹 production build를 크기 기준선으로 측정합니다. 데스크톱 추가만으로 웹 tracing에 Electron 또는 앱 산출물이 들어가면 실패입니다. 웹 client bundle·서버 tracing 증가 항목은 diff로 조사하고 실제 추가 UI/bridge 코드만 설명 가능한 증가로 인정합니다. 전체 .next cache 용량은 배포 크기로 쓰지 않습니다. app.asar 목록에 허용 목록 밖의 웹 파일이 한 개라도 있으면 실패하며, Chromium 런타임을 제외한 앱 코드 크기와 라이브러리 증가를 분리해서 기록합니다. 임의 MB 한계 대신 실제 포함 파일과 전후 측정으로 판정합니다.

## APP-896 후보 수정 확인 — 당시 운영 반영 전

main·dev `df660d2`와 production Vercel `READY`, 설치 Mac의 빈 워크스페이스 화면 이동 및 운영 익명 session probe는 확인했습니다. 운영 코드 QA의 screen 권한 `denied` 뒤 acquire·UI 대기 장애는 clean 로컬 후보 `be60a3c7c4e1580b18a19c6cc288a6494614ac69`(tree `9229de086c8c8948425bcd2cb1977c1ce83bd979`)에서 수정했습니다. 같은 권한의 실제 검증에서 `getSources` 거절→dispose→`AUDIO_CAPTURE_FAILED` 완료와 UI 오류 표시, 두 번째 재시도의 완료도 확인했습니다. 후보 패키지 allowlist·native 80개·desktop typecheck·수정 TypeScript eslint, 웹 155 files·2071 tests·lint·typecheck·build·E2E 84개 및 `codex exec review --base dev`를 통과했습니다. 통합·push·설치는 아직 하지 않아 운영·설치 앱은 `df660d2`이며 전체 해결·배포 완료로 판정하지 않습니다. 실제 PCM은 권한 거부로 확인하지 못했고 QA 화면·마이크 권한의 사용자 승인도 대기 중입니다. Zoom·Webex 입력별 PCM·통합 전사와 Windows 수용이 남아 있으므로 공개 Release로 확대하지 않습니다. 수정 전·후의 실제 증거와 한계는 [qa.md](qa.md)의 APP-896 실제 검증 표에 기록합니다.

## 최신 배포 기준

웹 dev/main `366e80b`의 production Vercel READY와 운영 별칭을 확인했다. Mac Applications 앱은 녹음 중지 후 재설치·재실행하여 세션 유지·워크스페이스·idle 상태를 확인했다. source 전체 SHA, 설치 ASAR hash와 실제 화면 증거는 [QA 최신 통합 절](qa.md#최신-통합설치-수용-기준)이 소유한다. 앞선 `df660d2` 후보의 미반영 설명은 당시 기록이며 현재 미배포 blocker로 사용하지 않는다.

최초 Mac Google 로그인 성공과 세션 유지가 확인된 범위에도 실제 마이크·운영 회의 전사, 미전송 종료 보호, Intel·Windows 수용은 남아 있다. 데스크톱 workflow는 설치 파일 artifact만 생성하고 웹은 dev/main push 뒤 기존 Vercel 자동 배포를 사용한다. 최신 native 코드에 대한 새 CI 산출물·공개 Release·다운로드 manifest·Homebrew cask는 각각 실제 게시·바이트 검증 후 판정한다. 게시 전 알림과 minswon-official 브라우저 계정 조건을 유지한다.

APP-903 서버 유입 제한은 별도 서버 PR·배포와 계약 미러 통합이 필요하다. 웹 배포 완료를 서버 admission 배포 완료로 해석하지 않는다. 현재 배포·외부 수용의 작업 상태는 Linear에서 관리한다.

## 되돌리기

웹 optional bridge 변경은 기존 브라우저 동작으로 되돌릴 수 있습니다. 앱은 이전 검증 버전 다운로드를 제공하고 호환하지 않는 캡처는 차단합니다. 인증 교환이 추가되면 구 웹 로그인과 병행해 별도 rollback 가능합니다. 기존 미전송 메모리는 프로세스를 강제 종료하면 잃을 수 있으므로 배포·재시작은 녹음이 끝난 뒤 진행합니다.


## 2026-10-06 공개 베타와 운영 배포 확인

- 웹 `dev`·`main`과 원격 두 브랜치는 `2e14edb19a133e71e4df3bb71f54684c991e6520`으로 일치한다. 로컬 squash→main fast-forward→일반 push로 반영했고 웹 원격 PR·feature branch는 생성하지 않았다. Vercel `dpl_D296MYoPn6oVJfiwyctK67Aq21z3`은 production READY이며 `heymoa.app`·`www.heymoa.app` alias를 확인했다. `/download`가 이 운영 버전에 포함된다.
- [공개 베타](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.0-beta.1)는 브라우저에서 `minswon-official` 계정으로 게시했다. native source는 `497c8d9e596801550e793b81030207b0aaa8ee2f`, Mac arm64/x64 ZIP·DMG와 Windows x64 EXE 및 SHA256SUMS를 제공한다. 공개 다운로드 5개 모두 실제 바이트 수·SHA256이 CI 산출물과 일치했다.
- [tap README](https://github.com/team-minswon/homebrew-tap)는 설치·업데이트 명령과 권한/서명 상태를 간단히 안내한다. 공개 Mac ZIP 두 개의 checksum 검증 후 cask를 생성·게시했으며 실제 `brew tap`, `brew info`, `brew fetch`가 성공했다. 실행 중 사용자의 녹음을 보존하기 위해 `brew install`로 앱을 교체하지는 않았다.
- 설치된 `/Applications/HeyMoa.app`과 공개 Mac ARM·Intel ZIP의 app.asar SHA256은 모두 `66d06e56c5e1160019d686589195b8e3c5bef376b6fbd5f39b3655e813457ab2`이다. 첫 실행 온보딩·기존 세션 유지·실제 Mac 메뉴바 타임라인을 확인했다. Spotlight 앱 중복은 정리되어 설치본 한 개만 남았다.
- 통합 gate: web unit 2090개/157파일, lint·typecheck·production build, E2E 88개, desktop typecheck·native 108개가 통과했다. 최종 독립 코드 리뷰에서 수정 필요 결함은 없었다. 패키지 생성과 실제 Windows/Intel Mac 사용 검증은 구분한다.
- Developer ID 서명·Apple 공증·Windows 서명·자동 업데이트는 제공하지 않는다. Windows/Intel Mac 실기 수용, 두 입력의 독립 PCM 검증과 캡처 CPU·메모리·전송 지연의 지속 측정은 남아 있다. 순간 프로세스 샘플을 캡처 성능 검증으로 간주하지 않는다.

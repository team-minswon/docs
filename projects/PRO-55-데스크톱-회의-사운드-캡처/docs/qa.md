# 프로젝트 검증 시나리오

갱신: 2026-10-05

## 검증 범위

테스트 소스·빌드·track 존재만으로 실제 오디오 캡처를 입증하지 않습니다. 권한 없는 무음 입력과 정상 회의의 침묵도 구별해야 합니다. packaged .app의 실제 출력 음원과 마이크를 각각 검증합니다.

| ID | 시작 조건·행동 | 관측 결과 |
|---|---|---|
| Q1 | 브라우저에서 기존 회의 기록 | 기존 마이크·전사·중단·재연결 유지 |
| Q2 | 새 설치 앱에서 로그인·프로젝트·채팅·기록·설정 | 같은 웹 기능 사용, 외부 OAuth 왕복 성공 |
| Q3 | Mac·Windows에서 Zoom·Webex 통화, 헤드셋/스피커 | 상대방 소리·내 마이크 각각 nonzero PCM 및 전사, 중복 발화 확인 |
| Q4 | 마이크/시스템 권한 거부·track 종료·무음 | 해당 입력 오류와 재시도 표시, 불완전 시작 자원 정리 |
| Q5 | Bluetooth·출력 장치 변경·절전 복귀 | 입력 장애를 숨기지 않고 사용자 복구 행동 제공 |
| Q6 | 녹음 중 X·트레이 열기·종료, 미ACK 버퍼 상태 | X는 숨김, 트레이 시간·상태 일치, 종료 손실 확인 |
| Q7 | iframe·외부 origin·popup·navigation·잘못된 payload | IPC·capture grant 거부, 외부에 권한 비노출 |
| Q8 | 시작 도중 종료·reload·renderer crash | 늦은 캡처 결과 해제, 이전 세대 오디오 전송 금지 |
| Q9 | old bridge·웹 업데이트·bridge 없는 브라우저 | 호환 안내·기존 브라우저 동작 유지 |
| Q10 | OS별 빌드·설치·Release 다운로드 | 파일 출처·checksum·서명 상태·크기 확인 |

## 회귀와 운영 확인

### 첫 녹음 권한과 브라우저 인증 완료

Mac의 첫 녹음은 마이크 권한을 먼저 확인합니다. 미정이면 승인 창을 요청하고, 이미 거부됐으면 캡처를 시작하지 않습니다. 승인된 뒤 시스템 오디오를 연결하며, 두 입력의 살아 있는 오디오 트랙을 확인해야 녹음 준비가 끝납니다. 구현 정본은 web의 `apps/desktop/src/capture-host.ts`와 `lib/desktop/local-inputs.ts`입니다. 시스템 오디오를 위해 화면 목록을 가져오지 않고 격리된 앱 내부 프레임을 사용합니다. 숨김 창에 실제 그릴 영역이 없으면 캡처가 멈추므로 창과 비디오 입력 크기를 회귀 검증합니다.

설치된 로컬 수정 앱에서 HeyMoa 권한만 초기화한 뒤 마이크와 컴퓨터 소리를 모두 허용하고, 앱 재시작 없이 녹음 시간 증가와 입력 표시를 확인했습니다. 승인 팝업 두 개를 사용자가 직접 허용했다는 확인과 앱의 기록 중 화면을 근거로 삼습니다. OS별 모든 승인·거부 조합을 검증한 것은 아닙니다. 이미 거부한 권한을 설정에서 바꾼 경우와 Intel Mac·Windows 실물 녹음은 별도로 확인해야 합니다.

데스크톱 브라우저 인증은 server의 `DesktopAuthCompletionPage`에서 완료 안내와 앱 열기 링크를 남깁니다. 자동 앱 전환을 시도하기 전에 주소의 일회용 인증 쿼리를 지우고 응답 캐시를 금지합니다. 브라우저 인증 완료 안내는 앱의 토큰 교환 성공을 뜻하지 않으며, 외부 공급자 인증으로 이어지는 리다이렉트는 유지합니다.

### 공통 회귀

웹 AGENTS/CLAUDE의 필수 검증과 실제 browser 경로를 수행합니다. bridge 보안·캡처 수명주기는 독립 리뷰와 적대적 리뷰를 받습니다. Windows 실제 머신이 없으면 빌드 검증만 기록하고 Q3~Q6의 Windows 실측은 미검증으로 남깁니다. force quit/crash 후 메모리 복구는 지원한다고 주장하지 않습니다.

실제 Windows 환경이 없으면 Q2 로그인, Q8 수명주기, Q10 설치·실행도 Windows 미검증입니다. CI의 compilation·unit test·installer 생성은 그 범위의 증거만 제공합니다. 수용 검증은 architecture.md의 OS·아키텍처 지원 기준별로 구분합니다.

## 운영 배포 후 수용 현황 — 2026-10-05

APP-894 시작 전 종료 개선은 source `bbcfc53`에서 전체 관문(웹 155 files·2071 tests, lint·typecheck·build, E2E 84개), native 75개·desktop typecheck 및 독립 적대적·최종 codex 리뷰를 통과했습니다. local PRO `0eb0b01`을 거쳐 main·dev `9c0d1ac`에 반영됐으며 tree가 정확히 일치했습니다. 이 source의 Vercel production·dev preview는 모두 `READY`로 확인했고 [Desktop Actions #3](https://github.com/team-minswon/heymoa-web/actions/runs/37296653557)은 `SUCCESS`로 완료했습니다. source-policy와 세 패키징 job 모두 성공했으며 각 패키징 job에서 native 75개 테스트가 통과했습니다.

CI #3 설치 파일 5개의 실제 바이트 SHA-256 검증과 shipping ASAR allowlist 검사를 완료했습니다. 두 Mac ASAR는 91838 bytes·`4f0768de17fa09973d1ca90eb648417941700dd1a2347d70b511ca2892eb9a20`로 로컬 최신 패키지와 같았고 ICNS도 승인 원본과 같았습니다. Windows ASAR는 91900 bytes·`1108d4d2cb146532d1121e9de406f2b84f302823fe198ddd1827b79638c8252b`이며 compiled TypeScript·PNG는 Mac과 동일하고 copied worklet·HTML·license 세 파일만 CRLF 차이가 있었습니다. Windows ICO 일곱 frame도 원본과 일치했습니다. 안전한 hash와 한계는 `/Users/kms/.cache/heymoa-harness/app895-actions-37296653557/verification-manifest.json`, 같은 폴더의 `installer-checksums.json`·`icon-parity.json`·`inspect/asar-parity.json`에 보존했습니다. artifact ZIP archive digest 자체는 독립 재해시하지 않았으며 이 검증에서 앱을 실행하지 않았습니다.

source `9c0d1ac`의 로컬 Mac ARM `package:dir`는 allowlist·compiled/assets parity 검증을 통과했습니다. ASAR는 91838 bytes·SHA-256 `4f0768de17fa09973d1ca90eb648417941700dd1a2347d70b511ca2892eb9a20`이고 ICNS는 승인 원본과 동일했습니다. 같은 패키지로 `/Applications/HeyMoa.app`을 갱신하고 두 hash 일치를 확인했습니다. 근거는 `/Users/kms/.cache/heymoa-harness/app895-package-bbcfc53/package-proof.json`과 `installed-proof.json`입니다. 이 패키지와 아래 종료 cleanup 수정 후 패키지를 구분합니다.

사용자 승인으로 이전 QA 앱의 소리 폐기 종료를 완료했으며 별도 AudioQA fixture는 유지했습니다. 이후 source `9c0d1ac`의 Applications 앱에서 실제 브라우저 Google 버튼을 통한 로그인 후 desktop 워크스페이스와 로그인 계정 표시를 확인했습니다. 근거는 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/installed-native-login-success.png`입니다. Google 중간 계정 선택 UI는 빠르게 완료되어 관찰하지 못했습니다. 이전 spinner의 원인은 확정하지 않습니다. 이 앱의 정상 Quit에서도 파괴된 BrowserWindow의 `webContents` getter를 재조회하는 종료 cleanup 오류를 재현했습니다.

APP-894 cleanup source `4a3c4c0`는 웹 155 files·2071 tests, lint·typecheck·build, E2E 84개, native 75개·desktop typecheck와 최종 codex 리뷰를 통과했습니다. PRO를 거쳐 main·dev `edcdf26ebdd01b3f3dbeeb14cdd34a2711d63583`에 반영됐고 tree `22e65dff04b6830356347b28bddcfb872694356e`가 source와 같았습니다. 로컬 Mac ARM 디렉터리 패키지 ASAR는 91860 bytes·SHA-256 `16342848fc20ff9b7322c0c77226de92b40c5d32fe5002e7b590d5ae5cc3dff1`로 검증했습니다. 최신 Applications 앱으로 재설치한 뒤 로그인 세션 유지·워크스페이스 표시와 native Quit의 예외 창 없는 프로세스 종료를 확인했고 다시 실행했습니다. ICNS SHA-256은 승인 원본 `6a40558df8518913236f524c656b5117043427615295663cbce4205e1861b047`과 같았습니다. 실제 Dock·메뉴 여백의 pixel 모양은 아직 직접 확인하지 못했습니다. 재실행 후 워크스페이스 화면 근거는 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/installed-cleanup-fixed-workspace.png`입니다. 브라우저 `minswon-official` 계정으로 20:32 KST에 source `edcdf26`의 [Desktop Actions #4](https://github.com/team-minswon/heymoa-web/actions/runs/37303611133)를 dev에서 수동 실행했으며 전체 run은 `SUCCESS`이며 source-policy와 Mac ARM·Intel·Windows 세 패키징 job 모두 성공했습니다. actor·source `edcdf26` metadata와 세 패키징 job의 native 75개 테스트 통과를 확인했고, 다운로드한 설치 파일 5개의 실제 SHA-256이 SHA256SUMS와 일치했습니다. 두 Mac ASAR는 91860 bytes·`16342848fc20ff9b7322c0c77226de92b40c5d32fe5002e7b590d5ae5cc3dff1`이며 ICNS와 함께 설치된 로컬 패키지와 byte 단위로 같았습니다. Windows ASAR는 91922 bytes·`82d03d1d83d84d14e79e3bd91fdcd37c619807810a8225c9ec15e8211a5010fb`로 compiled 모듈·PNG는 같고 copied 파일 세 개만 CRLF 차이가 있었습니다. ICO 일곱 frame도 source와 같았습니다. 근거는 `/Users/kms/.cache/heymoa-harness/app894-actions-37303611133/verification-manifest.json`과 같은 폴더의 `installer-checksums.json`·`icon-parity.json`·`inspect/asar-parity.json`입니다. 설치 파일 검증은 실제 Windows 수용이나 공개 Release·cask 게시를 뜻하지 않습니다. 한편 CI #3은 이전 source `9c0d1ac`의 증거입니다. 실제 회의 캡처·Intel 및 Windows 환경 수용과 Release·cask는 미완료입니다.

[rollout.md](rollout.md)의 서버·웹 배포는 완료했습니다. 운영 익명 session probe, 보호 API의 `401`, desktop start→authorize→Google 인증 화면의 HTTP 이동을 확인했습니다. 실제 Google 로그인 및 앱 복귀를 대신하는 결과로 판정하지 않습니다.

설치된 기존 앱과 웹 main `232ec5c`의 compiled desktop 모듈을 비교했습니다. `auth-policy.js`, `auth-session.js`, `auth.js`, `preload.js`를 포함한 12개 모듈은 byte 단위로 일치했습니다. `main.js`는 앱 메뉴 변경으로 일치하지 않아 기존 설치 앱을 최종 패키지와 같다고 주장하지 않습니다. 비교 근거는 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/auth-parity-232ec5c/module-comparison.json`이며 인증 비밀은 포함하지 않습니다.

| 수용 대상 | 현재 판정 | 남은 확인 |
|---|---|---|
| Q2 운영 로그인 | Mac ARM Applications 앱의 브라우저 로그인 후 native 워크스페이스·계정 표시 및 재설치 후 세션 유지 확인 | 프로젝트·채팅·기록·설정 전체 기능, Intel·Windows 로그인 수용 |
| Q3~Q6 운영 캡처·종료 | 운영 코드의 시작 실패 재현, 후보 전체 관문과 실제 권한 거부·재시도 완료 확인. 오디오 수용 미검증 | 후보 통합·운영 반영, QA 화면·마이크 권한 승인 및 실제 입력별 PCM·전사, 녹음 중 창 닫기와 앱 종료 보호 |
| Q8 운영 앱 수명주기 | cleanup 수정 후 Mac ARM 앱의 정상 native Quit과 재실행 확인 | reload·시작 취소·녹음 중 종료와 미전송 보호의 실제 수용 |
| Q10 최종 패키지·아이콘 | CI #3 및 새 cleanup 로컬 패키지 검증, Mac ARM 설치 앱 실행·로그인·정상 종료 확인 | 새 runtime CI 설치 파일, Dock·메뉴 여백 pixel 확인, 캡처 및 Intel·Windows GUI 수용 |
| Q10 공개 다운로드·Homebrew | 미게시 | 최종 검증 파일·checksum·배포 안내를 확인한 뒤 Release와 cask 게시 |

컴퓨터 도구로 로그인 창과 종료/취소 조작을 확인했고, 사용자 승인 후 Google 버튼을 실행했습니다. 이전 QA 앱에서는 버튼의 disabled·spinner가 5분 넘게 지속됐으며 로그인 창을 닫고 다시 실행해도 같은 상태였습니다. Chrome의 모든 확인 가능한 프로필·창에서 새 OAuth 창은 관찰하지 못했습니다. 운영 `POST /v1/auth/desktop/start`는 별도 HTTP 요청에서 121ms·`200`, Electron 44.5.1의 격리 프로필 `session.fetch`에서는 254ms·`200`과 유효한 authorize URL을 확인했습니다. 이 결과를 기존 앱 프로필이나 실제 로그인 성공으로 확대하지 않습니다.

spinner 상태의 main 프로세스를 1초 샘플링한 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/main-auth-pending.sample.txt`에서는 정상 `NSApplication`·`CFRunLoop` idle 스택을 관찰했고, `NSWorkspace`·`openURL`·LaunchServices 차단 스택은 관찰하지 못했습니다. 그 시점의 샘플만으로 이전 구간의 정체나 원인을 확정하지 않습니다. 디스크 ASAR의 인증 모듈 일치는 실행 중 메모리에 로드된 코드까지 증명하지 않습니다. 이전 앱의 안전한 종료 요청은 대기했으나 이후 사용자 승인에 따른 별도 폐기 확인으로 종료했습니다. 최신 설치 앱의 로그인·정상 종료 결과는 위에 별도로 기록하며 실제 캡처 수용은 미검증입니다. 실제 Windows 환경도 제공되지 않았으므로 기존 CI 설치 파일 생성 결과를 Windows 로그인·실행·캡처 수용으로 확대하지 않습니다. 실제 수용 검증이 남은 Linear 이슈는 `In Progress`를 유지합니다.

APP-895의 Composer EULA 대기는 출시 필수 조건에서 제거했습니다. [rollout.md](rollout.md)의 legacy ICNS 결정에 따라 Mac 전용 rounded-alpha 자산 반영과 ICNS 변환·검사를 완료했습니다. Windows ICO와 트레이 PNG는 유지했습니다. 최종 Dock·설치 수용은 아직 미검증입니다.

아이콘 source `8be01ed`는 웹 155개 파일·2071개 테스트, lint·typecheck·build, E2E 84개 및 `codex review --base dev`의 findings 없음으로 검증했습니다. Native 70개 테스트·desktop typecheck·icon 검사와 Mac ARM 디렉터리 패키징도 통과했습니다. 패키지 Resources의 ICNS hash는 원본과 일치했고 ASAR는 27개 allowlist entry·90712 bytes이며 `node_modules` entry는 없었습니다. 이 값은 해당 빌드의 관측 결과이며 이후 산출물의 합격 기준으로 고정하지 않습니다.

[Desktop Actions 37294440492](https://github.com/team-minswon/heymoa-web/actions/runs/37294440492)은 실제 배포 source `c592dabd`로 완료됐으며 source-policy와 세 패키징 job 모두 성공했습니다. actor와 triggering actor는 `minswon-official`입니다. 두 Mac 아키텍처의 DMG·ZIP과 Windows NSIS 총 5개 설치 파일의 checksum을 독립 검증했고 모든 ASAR가 shipping allowlist를 통과했습니다. 두 Mac ASAR는 로컬 검증본과 byte 단위로 같았고 Windows의 compiled TypeScript 모듈도 같았습니다. Windows 복사 파일인 worklet·HTML·license 세 파일의 차이는 CRLF뿐입니다. 두 Mac ICNS 및 Windows ICO의 일곱 PNG frame도 각각 원본과 byte 단위로 일치했습니다. 파일별 SHA-256과 한계는 `/Users/kms/.cache/heymoa-harness/app895-actions-37294440492/verification-manifest.json`에서 확인합니다. 이 실행에는 후속 APP-894 시작 전 종료 개선이 포함되지 않으며 artifact ZIP archive digest 자체는 독립 재해시하지 않았습니다.

당시 검증한 Mac ARM 패키지를 `/Applications/HeyMoa.app`에 복사한 뒤 ICNS와 ASAR hash가 원본과 같은 것을 확인했습니다. 설치 ICNS의 SHA-256은 `6a40558df8518913236f524c656b5117043427615295663cbce4205e1861b047`이며 근거는 `/Users/kms/.cache/heymoa-harness/pro-55-icons/followup/installed-8be01ed-proof.json`입니다. 당시 실행 앱은 별도 `pro-55-release-web/release/mac-arm64/HeyMoa.app`의 이전 QA 버전이었으며 이후 사용자 승인으로 종료했습니다. 그 이전 앱 화면을 최신 패키지의 수용 증거로 쓰지 않습니다. 최신 설치 앱의 별도 로그인·종료 확인에도 실제 Windows·Intel GUI 수용 및 Release·Homebrew 게시는 미완료입니다.

APP-897 공통 타입 소비자 통합은 fresh 검증에서 웹 2071개, native 70개, E2E 84개 통과와 웹 tracing에 desktop 파일이 포함되지 않음을 확인하여 `Done`으로 정리했습니다. 이는 프로젝트 전체나 실제 OS 수용 완료를 뜻하지 않습니다. 운영 로그 확인에서는 2026-10-05 18:53:28.511 KST에 의도적으로 수행한 쿠키 없는 synthetic `POST /v1/auth/refresh`의 `INFO MISSING_TOKEN` 1건이 Grafana에 도착했습니다. 새 session probe가 refresh를 호출했다는 증거나 과거 모든 refresh 실패 원인의 분류로 사용하지 않습니다. 토큰·쿠키·사용자 식별자 및 로그 본문은 기록하지 않습니다.

## 아이콘 여백 후속 확인 — 2026-10-05

사용자가 요청한 여백 축소를 위해 built-in imagegen으로 새 Mac `source-mac.png`를 만들었습니다. 기존 rounded alpha 모서리를 제거하고 coral 정사각형의 네 모서리까지 불투명하게 채웠으며 새·마이크 그림을 약 8% 확대했습니다. 메뉴바 자산은 18px 그림을 20px canvas에 padding하던 단계를 없애고 20px·40px로 직접 resize합니다. alpha 16 기준 실제 그림 높이는 17→20px, Retina는 34→40px로 늘었습니다.

source `8dc8d5f1`의 9개 변경 파일은 웹 2071개 테스트·lint·typecheck·build·E2E 84개, native 75개·desktop typecheck·icon 검사와 codex 리뷰를 통과했습니다. main·dev `df660d231d0adb5c4cd6d4a9241a4c81fece8f66`의 tree `e3101cf523b8907b583ce350aec465e53aef61fc`와 검증 source가 정확히 같습니다. 새 Mac ARM 패키지를 `/Applications/HeyMoa.app`에 재설치·재실행한 뒤 로그인 세션 유지와 워크스페이스 표시를 확인했습니다. 설치 ASAR는 91005 bytes·SHA-256 `e21f2960405bfa1bb871691a411a3d266b39ad0723a84b53e89544d9853b6801`, ICNS는 `db4cbf81020fddc3210a5af56bc902a65b1f12440e9fbe1ba5829b6ed5b491d4`로 직접 확인했습니다. `/Users/kms/.cache/heymoa-harness/app895-tight-icons-preview/comparison.png`는 파일 시안 비교이며 실제 Dock pixel 실측이 아닙니다.

사용자의 Dock·메뉴바 재실행 요청에 따라 Activity Monitor에서 Dock과 SystemUIServer를 종료하고 launchd의 자동 재실행을 확인했습니다. 읽기 전용 `ps`에서 PID는 Dock 2004→19999, SystemUIServer 2005→20039였고 앱은 로그인된 워크스페이스를 계속 표시했습니다. 통합 tree와 OS 재실행 근거는 `/Users/kms/.cache/heymoa-harness/app895-tight-icons-installed-proof.json`에 추가했습니다. 이 확인은 실제 Dock·메뉴바 glyph pixel 관찰을 포함하지 않습니다.

Actions #4는 이전 source `edcdf26`의 설치 파일 검증입니다. 새 아이콘 source는 main·dev에 통합했으나 추가 Actions 설치 파일은 만들지 않았습니다. 이번 재실행은 새 Google/native 인증 왕복이나 정상 Quit 재검증을 포함하지 않습니다. 기존 인증·종료의 확인 범위와 남은 실제 캡처·Windows/Intel 수용 및 Release·cask 미게시 상태를 유지합니다.

## APP-896 초기 실제 검증 표 — source df660d2

이 절은 main·dev `df660d2` 당시의 실패 재현과 후보 검증이다. 후속 통합 상태는 아래 최신 통합 절을 따른다. 설치 Mac 앱의 사용 화면과 실제 캡처 모듈의 QA를 구분한다. `/Users/kms/.cache/heymoa-harness/app896-full-native-v2/module-hashes.json`에서 당시 production ASAR와 QA의 캡처·preload 관련 모듈 10개 hash가 일치함을 확인했다. 이 일치는 QA 전용 shell·프로필까지 shipping 앱과 같다는 뜻은 아니다.

| 대상 | 실제 관측 | 판정·남은 확인 |
|---|---|---|
| 운영 익명 인증 | 쿠키 없는 `GET /v1/auth/session`은 `200 anonymous`, `no-store`, `Set-Cookie` 없음. `https://heymoa.app` origin의 CORS credentials 확인 | 익명 탐침 확인. 모든 실제 인증 왕복의 완료를 대신하지 않음 |
| 설치 Mac 화면 이동 | 할 일→모든 노트 이동 성공, 빈 워크스페이스와 개인 agent 패널의 초기 빈 상태 표시 | 해당 화면 흐름 확인. 데이터가 많은 워크스페이스의 소요 시간은 측정하지 않음 |
| 최신 캡처 모듈 | production과 일치하는 10개 모듈로 native QA 실행 | 현재 코드의 실패 재현 근거. 실제 PCM·전사 성공 근거는 아님 |
| Mac 권한·캡처 시작 | 운영 코드 QA에서는 native screen `denied`·microphone `not-determined` 상태에서 `getSources` reject→dispose 뒤 acquire·UI가 대기했다. 같은 권한의 수정 후보에서는 `AUDIO_CAPTURE_FAILED`와 UI 오류 표시로 첫 시도·재시도가 완료됨 | **후보 전체 관문·리뷰와 실제 실패·재시도 검증 완료, 운영 미반영**. 통합·설치와 QA 권한 승인이 남고 실제 PCM은 권한에 막혀 미검증 |
| 실제 Zoom·Webex 회의 | 입력별 오디오·통합 전사 검증 미완료 | 시스템·마이크 nonzero PCM, 전사·중복 발화·권한 실패 복구를 확인해야 함 |
| Windows 실제 수용 | 실제 Windows 환경 없음 | 설치·로그인·캡처·종료 수용 미검증. CI 빌드를 실제 수용으로 확대하지 않음 |

수정 후보는 부모 `df660d2` 위의 clean 로컬 `fix/app-896/capture-cancel-settle` @ `be60a3c7c4e1580b18a19c6cc288a6494614ac69`, tree `9229de086c8c8948425bcd2cb1977c1ce83bd979`입니다. 웹 155 files·2071 tests, lint·typecheck·build·E2E 84개(58.4초)가 exit 0으로 통과했고 native 80개·desktop typecheck·수정 TypeScript eslint도 통과했습니다. `codex exec review --base dev`는 exit 0이며 새로운 결함을 찾지 못했습니다. Mac 패키지 allowlist 검사는 통과했고 ASAR는 91925 bytes·SHA-256 `b746fbf71ee61d9ff5bd5f2dd38049fc87831a657af87fec745fa9adb9f1ebba`입니다. `/Users/kms/.cache/heymoa-harness/app896-full-native-v2/candidate-module-hashes.json`에서 QA 모듈 10개가 이 후보와 같음을 확인했습니다. 소스 통합·push·Applications 설치는 아직 하지 않았으며 운영과 설치 앱은 `df660d2`를 유지합니다.

실제 권한 `denied`를 유지한 검증에서 `native-getSources` reject→`local-host-disposed`→`acquire-failed AUDIO_CAPTURE_FAILED`가 첫 시도 13ms, 두 번째 재시도 8ms에 완료됐고 UI는 오류를 표시하며 대기를 끝냈습니다. 이는 이 두 시도의 관측값이며 일반 시작 시간의 보장값이 아닙니다. 수정 전 증거는 `/Users/kms/.cache/heymoa-harness/app896-full-native-v2/before-fix-evidence.json`, 수정 후보 UI 근거는 `/Users/kms/.cache/heymoa-harness/app896-permission-failure-fixed.png`에 보존했습니다. 운영에는 아직 적용하지 않았고 실제 PCM은 권한 거부로 검증하지 못했습니다.

이전 QA와 PID `72288`의 관측 자료는 보존한다. 이전 QA와 당시 production 사이에 다른 모듈 5개가 있어 그 결과를 최신 코드의 수용으로 사용하지 않는다. 실패·재시도 검증도 실제 회의 캡처 성공으로 바꾸어 기록하지 않는다. 이 절의 통합·설치 대기는 당시 상태이고 아래 후속 결과로 구분한다. 실제 마이크·운영 전사와 Windows 수용이 끝나기 전에는 APP-896 전체 수용이나 Release 준비 완료를 선언하지 않는다.

## 이전 통합·설치 후보 확인

웹 dev/main `366e80ba1e549e1ebfdbc3763cfc2ee597f9000a`의 production `dpl_AaG8qw5shkKmJ2RvMFva7SLbjNYa`가 READY이고 `heymoa.app`·`www.heymoa.app` 별칭이 연결된 것을 확인했다. 이 source에는 전사 렌더 경계, 타임라인 초기 최신 위치와 빈 snapshot 읽기 위치 보존, 입력 경고 줄바꿈 및 팝오버 개선이 포함된다. 이전 절의 후보 미반영 설명은 현재 배포 상태가 아니다. 테스트·리뷰 근거는 각 [spec](../spec/APP-912/spec.md)과 Linear의 해당 source 기록을 따른다.

`/Applications/HeyMoa.app` 설치 ASAR SHA-256은 `1ac154f4db27acdebbaef4b8cf4e15bf37e1f0133fab5eebe77cfdb2f5907b3e`다. 사용자 승인으로 녹음을 중지한 뒤 종료·재실행했고 실제 CUA에서 워크스페이스·계정 표시와 idle 상태를 확인했다. 증거는 `/Users/kms/.cache/heymoa-harness/installed-layout-login-retained.png`다. 이는 세션 유지의 증거이며 새로운 Google consent 왕복·마이크 캡처·전사 수용의 증거로 확대하지 않는다. Mac 최초 실제 로그인 왕복은 위 `installed-native-login-success.png`가 별도 증거다.

별도 QA 앱에서는 시스템 테스트 음원의 nonzero PCM과 중지 뒤 tail drain·PCM count 고정을 확인했다. 마이크 말소리, 최신 shipping 앱의 마이크+시스템 통합 전사, Zoom/Webex 상대방 소리, Bluetooth·절전 복귀·미전송 Quit, Intel·Windows 실제 설치·로그인·캡처는 아직 미검증이다. 이 후보를 확인한 시점에는 공개 Release·다운로드 manifest·Homebrew cask와 brew 설치도 미완료였다. 최신 공개·배포 상태는 아래 2026-10-06 확인 절을 따른다. 앱 세션 유지만으로 실제 캡처·종료 수용을 완료 처리하지 않는다.

## 첫 실행 안내·메뉴 상태 통합 — 2026-10-06

main·dev `497c8d9e596801550e793b81030207b0aaa8ee2f`는 local squash 후 main fast-forward로 반영했다. 웹 2,090개·E2E 87개, lint·typecheck·build, native 105개·desktop typecheck·Mac ARM 패키지 allowlist를 통과했고 통합 codex 리뷰에서 새 확정 결함이 없었다. Vercel production `dpl_ESYBB6xnEfauXvgWyKjseRPkfNKK`는 같은 SHA로 READY이며 heymoa.app에 연결됐다.

설치 앱 ASAR SHA-256은 `66d06e56c5e1160019d686589195b8e3c5bef376b6fbd5f39b3655e813457ab2`다. 정상 종료·복구 가능한 백업 후 교체해 실제 첫 실행 소리 설정 화면과 현재 OS 마이크 상태 표시를 확인했다. 시작 버튼은 기존 쿠키 세션을 보존한 운영 웹으로 이동했다. 자동 권한 요청이나 녹음은 시작하지 않았다. 사용자 동작으로 시작된 회의의 실제 메뉴바에 시간·녹음 중 상태·타임라인 항목이 표시되는 것을 관측했다. 이후 녹음 중 상태를 확인하여 종료·재시작 검증은 중단하고 녹음을 유지했다. 재실행 생략 분기 및 권한 거부·저장 실패는 회귀 테스트 증거이며 실제 Windows OS 승인 증거는 아니다.

[Desktop Actions #5](https://github.com/team-minswon/heymoa-web/actions/runs/37338127947)는 minswon-official이 같은 source로 실행했다. 최종 결과 및 공개 Release·Homebrew 검증은 별도 갱신하며 CI 패키징을 실제 Windows 로그인·캡처 수용으로 간주하지 않는다.

## APP-894 종료 보호 자동 검증 재대조 — 2026-10-06

`497c8d9` 기준으로 APP-894 spec과 실제 main·tray·lifecycle·preload·웹 행동 수신 경계를 다시 대조했다. 관련 기존 테스트 43개를 통과했고, 실제 main entry와 CaptureHost·tray를 함께 실행하는 통합 회귀를 보강했다. 캡처 요청이 대기 중일 때 종료를 기다리도록 선택한 뒤 native host 해제와 비활성·미전송 없음 웹 보고가 어느 순서로 도착하든 첫 신호만으로 종료하지 않고 둘째 신호 후 한 번만 종료되는 것을 검증한다. Electron OS 경계는 테스트 더블이며 실제 녹음이나 앱 조작은 하지 않았다. 보강 후 native 108개와 desktop typecheck가 통과했다. runtime·권한·인증·공유 계약은 수정하지 않았으며 웹 전체 관문은 위 `497c8d9` 통합 결과를 따른다.

| 종료 보호 기준 | 자동 검증 근거 | 실제 수용 상태 |
|---|---|---|
| 최초 landing의 무녹음 종료, host가 있으면 stale idle로 종료 금지 | main-lifecycle·recording-lifecycle의 시작 전/획득 중 회귀 | 이전 설치 앱의 idle Quit 확인. 현재 진행 중 녹음을 대상으로 재시작하지 않음 |
| 활성·failed/stopped 미전송·완료 상태 구분 | lifecycle 상태와 tray 경과 시간·입력 장애·미전송 표시 회귀 | 최신 설치 앱의 녹음 시간·상태·타임라인 수신 관측. 실제 미전송 장애 상황은 미검증 |
| 창 X는 숨김, 현재 회의 열기는 복귀, stop은 백그라운드에서 전달 | tray close·고정 행동·background throttling·웹 stop phase guard 회귀 | 실제 녹음 중 숨김 전후 입력·전사 지속과 복귀 확인이 남음 |
| 종료 대기·취소·늦은 완료·renderer 소실·강제 손실 별도 확인 | main 통합의 두 신호 순서 회귀와 lifecycle의 wait/cancel/discard/unknown 회귀 | 실제 미전송 상태에서 기다림·취소·완료 후 정상 종료 수용이 남음. 사용 중 녹음을 멈추거나 폐기하지 않음 |
| 종료 취소 시 OAuth 보존, 실제 종료 시 정리 | 실제 main·broker·jar·tray 연결 회귀 | 기존 로그인 왕복·세션 유지 증거와 구분. 실제 OAuth 진행 중 Quit 취소는 미검증 |
| destroyed 창의 listener/timer cleanup과 beforeunload 보호 | destroyed getter·반복 dispose·명시 discard 전후 회귀 | 이전 cleanup 수정 설치 앱에서 예외 없는 정상 Quit 확인. Windows 실측은 없음 |

현재 자동 검증에서 새 확정 종료 보호 결함이나 메뉴바 UX 결함을 발견하지 않았다. 실제 Mac의 미전송 Quit·숨김 중 녹음 지속, Intel·Windows 실제 메뉴/창/로그인/캡처 수용은 자동 테스트로 완료 처리하지 않는다. APP-894는 이 실장비 수용이 남아 In Progress를 유지한다.


## 2026-10-06 공개 베타와 운영 배포 확인

최신 운영 웹 `2e14edb`·설치 native `497c8d9`의 web2090/E2E88/desktop108 gate와 실제 Mac 관찰, 공개 5파일 checksum·ASAR 일치·brew info/fetch 결과는 [배포 checkpoint](../spec/APP-895/spec.md#2026-10-06-공개-베타와-운영-배포-확인)에 기록한다. 실제 Windows/Intel Mac·독립 두 입력 PCM·캡처 지속 성능은 미검증이다.

메뉴바 적대적 재검토는 `dev/main@2e14edb`에서 새로 조치할 확정 결함을 찾지 못했다. 무회의 헤더, 중지할 때 메인 창을 앞으로 띄우지 않는 경계, 목록 추종·중앙 아래 화살표, 긴 제목·근거 영역, 키보드·접근성·reduced motion, 오류·권한·녹음 상태와 입력 크기 제한을 현재 코드 및 기존 회귀와 대조했다. 이는 소스·자동 검증의 결론이며 실제 다중 모니터·OS 접근성 수용을 대신하지 않는다. 사용자 녹음과 설치 앱은 변경하지 않았다.

## 실제 사용 검증과 남은 마감 조건

2026-10-06에 기존 브라우저와 설치 Mac 앱의 표시 상태를 다시 확인했다. 브라우저 검증에는 CUA의 Playwright DOM/locator API를 사용했다. Playwright Test 전체 실행이나 실제 OAuth 왕복 테스트로 확대하지 않는다.

| 대상 | 이번에 확인한 사실 | 증명의 한계 |
|---|---|---|
| 인앱 `env-001.realillust.com` | 사용자가 로그인한 뒤 계정 메뉴와 워크스페이스가 표시됨 | 해당 계정에는 프로젝트가 없었다. 운영 도메인의 세션을 증명하지 않음 |
| 인앱 `heymoa.app` | 별도 임시 탭에서 로그인 화면 표시 | 당시 인앱 운영 도메인의 관찰이다. Chrome이나 앱의 전체 로그인 상태를 뜻하지 않음 |
| 기존 Chrome `heymoa.app` | 로그인된 계정 메뉴와 기존 회의 목록 표시 | 지정한 `heymoa / 통합 / 운영검증`은 확인한 워크스페이스 선택지에서 찾지 못함 |
| `/Applications/HeyMoa.app` | 중지된 `테스트 (10/06)` 노트에서 전사, 정보 화면의 누적 기록 시간, 타임라인 7개 표시를 확인 | 이 노트는 사용자가 지정한 운영검증 노트와 다르다. 입력별 nonzero PCM이나 채팅 새 요청 성공을 증명하지 않음 |
| 설치 앱 타임라인 근거 펼침 | 항목 클릭을 시도할 시점에 조작할 앱 창이 없어 검증을 마치지 못함. 앱 목록에는 실행 중으로 표시됨 | 원인·펼침 성공·창 숨김 중 녹음 지속을 판정하지 않음. 재실행·녹음·종료·저장 조작은 하지 않음 |

앞서 기록한 ‘로그인 세션 없음’은 인앱 운영 도메인만의 관찰로 정정한다. 브라우저 프로필과 도메인을 확인한 뒤 같은 노트에서 검증하며, 다른 도메인의 로그인 성공을 근거로 인증 결함 또는 정상 여부를 판정하지 않는다. 토큰·쿠키·전사 본문은 문서에 저장하지 않는다.

작업 상태의 정본은 Linear다. 아래는 기존에 남아 있던 실측 조건이다. 사용자 요청에 따라 프로젝트 마감 범위에서 제외했으며, 통과한 것으로 바꾸지 않는다.

| 순서·이슈 | 마지막으로 해야 할 작업 | 완료로 판정할 증거 |
|---|---|---|
| 1 · [APP-892](../spec/APP-892/spec.md) | packaged Mac에서 마이크만, 시스템 음원만 각각 입력하고 혼합 입력을 확인 | 각 입력의 독립 nonzero PCM과 기존 PCM 형식 유지. 들리는 소리나 완성 전사만으로 입력 두 개를 추정하지 않음 |
| 2 · [APP-893](../spec/APP-893/spec.md) | 같은 계정·환경·검증 노트에서 외부 연동 왕복, 기록·전사·채팅·설정과 앱 복귀 확인 | 실제 화면 흐름과 호출 성공. 기존 채팅 기록 조회는 새 채팅 실행 검증과 구분 |
| 3 · [APP-894](../spec/APP-894/spec.md) | 녹음 중 창 숨김·복귀·메뉴 중지, 미전송 상태의 종료 취소·폐기, 정상 완료 뒤 Quit 확인 | 트레이 phase와 실제 입력·미전송 상태 일치, 숨김 중 캡처 지속 및 종료 보호의 실제 관찰. 사용자 녹음에 시험용 장애를 주입하지 않음 |
| 4 · [APP-895](../spec/APP-895/spec.md) | 승인된 테스트 캡처로 CPU·메모리·전송 지연 측정 | 기존 패키지·웹 크기 근거와 실제 캡처 측정의 연결. 이전 40초 RSS/프로세스 평균 CPU 관찰은 전송 지연 또는 지속 성능 측정으로 대체하지 않음 |
| 5 · APP-896 | 위 Mac 결과와 실제 Intel Mac·Windows, Zoom/Webex·권한 거부·Bluetooth·sleep/wake·종료 수용 | OS별 설치·실행·인증·입력·종료 증거표. Windows CI 패키징 성공을 실제 Windows 사용 검증으로 바꾸지 않음 |
| 독립 · [APP-910](../spec/APP-910/spec.md) | 인증된 전사 조회의 TTFB·HTTP 지연·DB 스팬·발화 수·응답 바이트 측정 | [측정 절차](../spec/APP-910/docs/measurement-plan.md)에 따른 동일 요청의 비용 분리. 현재 호출 가능한 도구 목록에 Grafana MCP가 없으며 브라우저 로그인만으로 조회 완료를 주장하지 않음 |

## 웹 다운로드 고정 주소와 릴리스 검증

APP-1157부터 제품의 설치 파일 링크는 heymoa-web의 `lib/desktop/downloads.ts`를 공유한다. Next.js의 `app/(static)/download/app/route.ts`가 OS·CPU 허용 목록에 맞는 GitHub 최신 정식 릴리스의 고정 파일명으로 임시 연결한다. 설치 파일은 GitHub가 전달하며 Spring 서버는 관여하지 않는다. 웹에 앱 버전이나 버전별 설치 파일 주소를 복사하지 않는다. Mac은 Apple Silicon만 제공하고 CPU 선택 메뉴를 두지 않는다. Intel·그 밖의 잘못된 입력은 설치 안내로 보낸다.

데스크톱 CI는 버전별 설치 파일과 같은 바이트의 고정 파일명을 준비하고 최종 체크섬에 포함한다. 모든 플랫폼의 버전별 파일·고정 파일·체크섬을 draft에 올린 뒤 정식 공개하고 Latest로 지정한다. `release-manifest.mjs`가 공개 파일의 크기·해시와 고정 파일·원본의 일치를 검증한다. 최초 전환에서는 기존 공개 릴리스의 고정 파일 검증을 먼저 마친 뒤 웹을 배포한다.

Homebrew는 Apple Silicon 아키텍처 요구사항과 버전별 ARM ZIP·해시를 사용한다(APP-1158). 고정 주소는 앱 자동 업데이트 또는 Cask 버전 갱신을 대신하지 않는다. Intel 신규 배포와 CI는 중단하되 과거 파일·검증 기록과 이미 설치된 앱은 삭제하지 않는다. 구체적인 파일명과 명령은 구현 저장소의 공통 목록·`apps/desktop/docs/release.md`가 소유한다. 이 변경은 앱 바이너리의 캡처 코드나 실기기 검증 범위를 바꾸지 않는다.

## 프로젝트 마감 범위 확정

2026-10-06 사용자가 Windows 실기기 검증을 취소하고 완료한 작업을 기준으로 프로젝트를 마감하도록 요청했다. 이 요청을 기존의 전체 OS 수용 조건보다 우선하여 적용한다. Windows 설치 파일·checksum·CI 결과는 유지하되 실제 Windows 설치·로그인·캡처·종료 검증은 취소한다.

APP-892·893·894는 캡처·인증·메뉴 및 종료 보호 구현과 확보한 자동·Mac 검증 범위로, APP-895는 아이콘·설치 파일·공개 Release·Homebrew 배포 범위로 마감한다. APP-896은 수행한 회귀·독립/적대적 리뷰·Mac 관찰과 미검증 범위 보고로 마감한다. APP-910은 부분 조회 계약 설계와 재현 가능한 측정 절차 작성으로 마감한다. 이번 요청에 따라 별도 QA 이슈를 만들거나 프로젝트를 계속 열어두지 않는다.

독립 두 입력 PCM의 최종 설치본 재검증, 전체 외부 연동 왕복, 실제 미전송 종료·장치 변경·sleep/wake, Intel Mac 수용, 지속 캡처 성능과 운영 전사 조회 비용 측정은 미검증 또는 미측정으로 보존하며 이번 완료 범위에서 제외한다. 구현 완료가 이 조건들의 통과를 뜻하지 않는다. 운영 성능 개선이나 실제 Windows 수용 완료를 주장하지 않는다.

프로젝트의 완료 결과는 운영 웹을 재사용하는 앱, 브라우저 로그인 교환·소리 캡처·메뉴바·첫 실행 안내, 웹 회귀 및 보안 리뷰, 공개 unsigned 베타와 Homebrew 설치 경로다. 서명·공증·자동 업데이트·Windows 실기기 수용은 제공한 결과에 포함하지 않는다.

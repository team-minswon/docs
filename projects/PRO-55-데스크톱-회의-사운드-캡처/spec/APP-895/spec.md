# 앱 아이콘과 Mac·Windows 설치 파일 및 배포 준비

갱신: 2026-10-06

**마감 범위**: 사용자 요청으로 아이콘·설치 파일·공개 Release·checksum·Homebrew 및 웹 빌드 분리 검증을 기준으로 마감한다. Windows 실기기 검증은 취소하고, 지속 캡처 CPU·메모리·전송 지연 미측정은 이번 완료 범위에서 제외한다. [프로젝트 마감 범위와 증거](../../docs/qa.md#프로젝트-마감-범위-확정)를 따른다.

> 승인된 앱 아이콘으로 OS별 설치 파일을 만들고, 검증된 실제 릴리즈만 다운로드와 Homebrew 안내에 연결한다.

- 이슈: [APP-895](https://linear.app/minswon/issue/APP-895)
- 프로젝트: [PRO-55](../../prd.md)
- 영향받는 서비스: heymoa-web · Electron
- 계약 변경: 없음
- 근거 계약·ADR: [출시 조건](../../docs/rollout.md) · [검증 범위](../../docs/qa.md)
- 읽은 문서: docs `origin/docs/pro-55/specs @ 8d0c6f7`

## 문제

현재 앱의 패키지 설정에는 브랜드 아이콘과 OS별 배포 산출물 절차가 없다. Mac 디렉터리 패키지 검사는 있지만 Windows 설치 파일과 실제 다운로드 연결 검사는 없다. 운영 웹의 데스크톱 runtime은 아직 배포되지 않았고 유효한 Mac 배포 서명 identity도 없다. 빌드 성공만으로 설치·로그인·회의 녹음이 동작한다고 판정할 수 없다.

## 설계

사용자가 승인한 squircle 원본과 기술 변환용 PNG를 desktop build 자산으로 보존한다. 원본 provenance와 변환 명령을 함께 두며 macOS ICNS와 Windows ICO에 같은 앱 그림을 사용한다. APP-894 메뉴 막대 template 자산은 별도다. 앱 아이콘은 패키지 외부 OS 리소스로 배치하며 ASAR 코드 allowlist에 웹 소스나 원본 이미지를 추가하지 않는다.

desktop package의 build 설정과 스크립트가 OS·아키텍처·설치 형식·산출물 이름을 소유한다. Mac은 각 아키텍처의 DMG·ZIP, Windows는 x64 NSIS를 만들고 모든 unpacked ASAR를 검사한다. 수동 GitHub Actions workflow는 테스트·패키지·checksum 산출물을 artifact로 보존하며 Release를 자동 생성하거나 게시하지 않는다. 원격 PR·feature/PRO 브랜치 push는 하지 않는다. 사용자 승인에 따라 검증·로컬 병합 뒤 main/dev push로 기존 Vercel 자동 배포를 사용하며 Actions는 desktop 수동 빌드에만 사용한다. workflow_dispatch는 파일이 기본 main에 등록된 뒤 가능하다.

수동 빌드 source는 trusted 웹 저장소의 dev/main ref만 허용한다. 임의 commit·fork·feature ref와 서명 비밀·publication 입력은 받지 않으며 source policy 실패 시 package job도 실행하지 않는다. checkout은 dispatch의 commit을 사용하고 자격 증명을 저장하지 않는다. dev/main에서의 artifact 생성과 production release 출시는 별도 판정한다. 실제 workflow가 기본 브랜치에 게시되기 전에는 GitHub dispatch가 불가능하다.

다운로드와 Homebrew의 공개 저장소는 확인된 `team-minswon/homebrew-tap`이다. README와 공개 자산 검증 스크립트가 게시된 public 저장소이며 초기 배포는 Mac 중심 beta다. cask·릴리즈 공개 여부는 게시 시점에 다시 확인한다. 앱 package version이 beta 버전과 산출물 이름을 소유한다. Windows 산출물은 별도 실제 수용 뒤 다운로드 manifest에 명시적으로 포함한다.

웹의 manifest 준비 도구는 이미 공개된 GitHub Release의 실제 asset URL과 다운로드 바이트를 확인한다. tap의 `scripts/update-cask.mjs`는 공개된 두 Mac ZIP과 SHA256SUMS를 다시 검증한 뒤 단일 Casks/heymoa.rb를 원자적으로 생성한다. beta와 stable을 별도 token으로 동시에 설치해 같은 앱 ID·protocol이 충돌하지 않게 한다. 미게시 draft·빈 릴리즈·architecture 누락·hash 불일치는 실패하고 기존 cask를 변경하지 않는다. cask는 버전별 실제 URL·architecture별 SHA를 사용하며 Gatekeeper 우회나 quarantine 제거를 포함하지 않는다. minor OS 기준은 앱의 native policy·번들 최소 버전과 cask의 실제 full-version 승인 조건으로 강제한다.

실제 파일·checksum·최종 QA가 준비되면 사용자에게 Release 필요성과 구체 내용을 먼저 알린다. 사용자가 브라우저 게시를 승인했고 실제 브라우저 GitHub 메뉴에서 확인한 login은 minswon-official이다. 게시 직전 같은 브라우저 login을 다시 확인하며 CLI alstn113 게시·기능 QA 전 게시는 차단한다. 계정 자동 전환이나 fallback은 하지 않는다. tap 직접 반영은 사용자가 허용했지만 Release 생성·발행에는 이 별도 조건을 적용한다.

공개 게시 전에는 APP-893 runtime·인증과 APP-894 종료 보호가 통합되고 운영 웹·서버 호환 배포를 실제 앱으로 검증해야 한다. 웹 `/download`는 OS별 설치·권한·수동 업데이트를 안내하는 공개 정적 페이지다. footer와 구형 앱의 로그인·연동 업데이트 오류에서 접근하며, 공식 `team-minswon/homebrew-tap/releases` 목록으로 연결한다. 특정 버전의 미게시 asset URL이나 설치 가능 상태를 만들지 않는다. 파일 URL·hash의 검증은 공개 Release 기반 manifest·cask 도구가 소유한다. 개발자 계정 없는 beta는 Developer ID 서명·공증 없는 상태를 표시하고 Apple의 앱별 수동 승인 절차를 안내한다. Homebrew로 설치해도 동일한 OS 승인 제약이 남는다.

## 검토한 다른 안

| 대안 | 제외 이유 |
|---|---|
| 태그 push 즉시 공개 릴리즈 | 운영 웹 호환과 실제 OS 수용 확인 전에 사용자가 불완전 앱을 받게 된다 |
| 미리 고정한 다운로드 URL과 cask | 배포 저장소·asset·hash가 없는 상태에서 작동하는 다운로드처럼 보인다 |
| Mac에서 Windows 빌드만으로 지원 완료 | 설치·권한·loopback은 실제 Windows 검증이 필요하다. CI는 Windows runner로 구성한다 |
| brew quarantine 제거 | 설치 경로가 코드 서명·공증을 대체하지 않으며 앱별 사용자 승인 경계를 훼손한다 |

## 범위 밖

Apple Developer 계정 구매·인증서 발급, 자동 업데이트, APP-893 제품 runtime·APP-894 메뉴 막대 구현은 이 준비 작업에 포함하지 않는다. tap 직접 반영과 실제 설치는 범위에 포함하되 Release 생성은 최종 QA·minswon-official 브라우저 확인·사용자 alert 관문 뒤 수행한다. 웹 다운로드 UI는 공식 Release 목록으로 연결하며 자동 버전 조회·다운로드·업데이트는 추가하지 않는다. 실제 Windows·Intel Mac 수용은 APP-896에서 별도 확인한다.

## 실패와 되돌리기

패키지 allowlist·아이콘 컨테이너·checksum 실패는 프로세스 오류로 처리하고 산출물 제공을 중단한다. 준비 workflow는 artifacts만 생성하므로 실패 시 다시 빌드하면 된다. 잘못 게시된 릴리즈의 교체는 immutable URL과 hash를 바꾸므로 새 버전으로 재게시하고 이전 링크를 철회한다. beta를 signed로 표시하지 않으며 서명 전환은 실제 codesign·공증·Gatekeeper와 Windows 서명 검사 증거가 있어야 한다.

## 열린 질문

- [X] 공개 베타 소스·운영 웹 READY·가능한 Mac 기능 QA·minswon-official 게시 계정 확인과 사전 알림을 완료했다. 실제 Windows/Intel Mac 수용과 캡처 성능 측정은 별도 미완료 항목으로 유지한다.
- [ ] Developer ID·Windows 서명 도입은 사용자의 배포 정책 결정이 필요하다.
- [ ] Intel Mac·Windows 실물 설치와 OS 입력 수용 환경은 APP-896에서 확보해야 한다.

## 성공 기준

- [X] 로컬 Mac 패키지에 승인된 앱 아이콘이 포함되고 실제 Dock에서 확인된다.
- [X] ICNS·ICO에 필요한 크기와 PNG alpha가 보존되고 재생성 절차가 있다.
- [X] 수동 CI 정의가 OS별 설치 파일과 checksum을 만들며 ASAR allowlist를 검사한다.
- [X] 실제 공개 asset이 없으면 다운로드 manifest·cask 생성이 실패한다.
- [X] unsigned 설치 안내와 출시 전 운영 웹·인증·종료 보호 검증 조건이 명시된다.

## 공식 근거

## 2026-10-05 사용자 후속: Dock 배경과 메뉴 막대 점유율

Dock 스크린샷에서 타일 주변 여백이 크고 메뉴 막대 심볼이 작다는 사용자 제보를 반영합니다. 임의의 96% inset을 기준으로 삼지 않고 코럴 배경을 square canvas 전체와 네 모서리까지 채운 불투명 image_gen 원본을 사용합니다. 기존 새·마이크 정체성은 유지하며 PNG→ICNS/ICO에는 기술 축소만 적용합니다. 실제 OS가 적용하는 Dock 외곽판·마스크와 Mac14/15 표시는 새 패키지 설치 후 확인합니다.

메뉴 막대 template은 기존 16px에서 20px logical canvas로 바꾸고, 확대된 monochrome 원본을 18px로 기술 축소해 가운데 배치합니다. 최소 1px 보호 여백을 남겨 crest 끝부분의 clipping을 피합니다. @2x는 40px canvas/36px 심볼입니다. OS 메뉴 막대 높이·입력 권한·IPC·종료 보호는 변경하지 않습니다.

원본/96% 폐기시안/full-bleed 및 기존16px/수정20px을 같은 배경의 실제크기로 비교하고 format 검증을 수행합니다. 실행 중인 사용자 앱은 자동 교체·종료하지 않습니다. 운영 인증 복귀 문제 검증과 부모 조율 전에는 새 패키지·Release로 반영하지 않습니다. 읽은 docs 정본은 origin/docs/pro-55/specs@f993635입니다.

최신 macOS의 공식 Icon Composer `.icon`은 electron-builder26.15.3이 `Assets.car`·`CFBundleIconName`과 legacy ICNS를 함께 포함하는 경로로 확인했습니다. 현재 opaque source·포맷 검증만 준비된 상태이며 pre26 fallback과 실제 Dock 모서리 검증을 완료로 처리하지 않습니다. Icon Composer 첫 실행 EULA는 사용자 action-time 동의가 필요해 Agree를 누르지 않고 GUI 생성 작업을 보류했습니다. CLI로 이 동의 단계를 우회하지 않습니다.

실제 패키지의 About/Hide/Quit 메뉴가 npm 패키지 이름 `@heymoa/desktop`을 노출한 P3도 같은 후속에서 고칩니다. Electron 초기화가 최상위 package name을 내부 앱명으로 사용하고 build.productName은 번들 OS명만 바꿉니다. main 진입점에서 단일 인스턴스 lock과 ready 이전에 기존 userData/sessionData 경로를 읽고, 내부 표시명을 HeyMoa로 설정한 뒤 두 경로를 그대로 재지정합니다. 최상위 package.productName을 추가하거나 사용자 프로필을 이동하지 않습니다. 실제 main 모듈 회귀는 별도로 override된 사용자·쿠키 경로, lock이 사용하는 프로필과 persist:heymoa 세션 저장소가 보존되는지 확인합니다. 기존 사용자 앱을 재실행하거나 로그인 쿠키를 읽지 않습니다.

- [Apple 앱별 승인](https://support.apple.com/guide/mac-help/open-a-mac-app-from-an-unidentified-developer-mh40616/mac)
- [electron-builder 플랫폼 빌드](https://www.electron.build/v26/docs/features/multi-platform-build/)
- [Homebrew cask URL·SHA 계약](https://docs.brew.sh/Cask-Cookbook)


## 2026-10-06 다운로드 진입과 베타 배포 자산 검증

웹 `/download`는 `force-static` 서버 페이지이며 API 요청이나 버전 polling을 추가하지 않는다. 기존 글꼴·색상과 footer 서비스 링크를 사용한다. 구형 앱의 OAuth 차단 오류에는 공식 Release 페이지를 외부 브라우저로 여는 “새 버전 보기” 행동을 추가하며, 내장 Google 인증으로 우회하지 않는다. 첫 실행의 마이크 설정과 녹음 시 컴퓨터 오디오 권한 확인을 구분하고, 자동 업데이트가 없으므로 녹음 중지·앱 종료 후 수동 설치를 안내한다. Windows 실기 검증은 APP-896에 남겨 둔다.

웹 구현 commit `4bad88cb4390afcf507bfed0fa9bcdc253af8122`는 native source와 구분한다. 웹 unit 2090개·lint·typecheck·production build, 기존 E2E 87개와 익명 footer→다운로드 진입/OAuth 미시작 회귀 1개가 통과했다. 독립 코드 리뷰에서 수정 필요 결함은 없었다.

Desktop Actions `37338127947`은 `minswon-official`이 dev `497c8d9e596801550e793b81030207b0aaa8ee2f`에서 실행했고 Mac arm64/x64·Windows x64 패키징이 모두 성공했다. 설치 파일 5개의 실제 바이트 수·각 SHA256과 통합 SHA256SUMS를 확인했다. 이는 실제 Windows 설치·권한·PCM 수용을 대신하지 않는다. 이 checkpoint 시점에는 공개 Release/cask 게시 전이며, 공개 후 실제 URL·hash 재검증과 사용자 설치 경로 확인이 남아 있다.


## 2026-10-06 공개 베타와 운영 배포 확인

- 웹 `dev`·`main`과 원격 두 브랜치는 `2e14edb19a133e71e4df3bb71f54684c991e6520`으로 일치한다. 로컬 squash→main fast-forward→일반 push로 반영했고 웹 원격 PR·feature branch는 생성하지 않았다. Vercel `dpl_D296MYoPn6oVJfiwyctK67Aq21z3`은 production READY이며 `heymoa.app`·`www.heymoa.app` alias를 확인했다. `/download`가 이 운영 버전에 포함된다.
- [공개 베타](https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.0-beta.1)는 브라우저에서 `minswon-official` 계정으로 게시했다. native source는 `497c8d9e596801550e793b81030207b0aaa8ee2f`, Mac arm64/x64 ZIP·DMG와 Windows x64 EXE 및 SHA256SUMS를 제공한다. 공개 다운로드 5개 모두 실제 바이트 수·SHA256이 CI 산출물과 일치했다.
- [tap README](https://github.com/team-minswon/homebrew-tap)는 설치·업데이트 명령과 권한/서명 상태를 간단히 안내한다. 공개 Mac ZIP 두 개의 checksum 검증 후 cask를 생성·게시했으며 실제 `brew tap`, `brew info`, `brew fetch`가 성공했다. 실행 중 사용자의 녹음을 보존하기 위해 `brew install`로 앱을 교체하지는 않았다.
- 설치된 `/Applications/HeyMoa.app`과 공개 Mac ARM·Intel ZIP의 app.asar SHA256은 모두 `66d06e56c5e1160019d686589195b8e3c5bef376b6fbd5f39b3655e813457ab2`이다. 첫 실행 온보딩·기존 세션 유지·실제 Mac 메뉴바 타임라인을 확인했다. Spotlight 앱 중복은 정리되어 설치본 한 개만 남았다.
- 통합 gate: web unit 2090개/157파일, lint·typecheck·production build, E2E 88개, desktop typecheck·native 108개가 통과했다. 최종 독립 코드 리뷰에서 수정 필요 결함은 없었다. 패키지 생성과 실제 Windows/Intel Mac 사용 검증은 구분한다.
- Developer ID 서명·Apple 공증·Windows 서명·자동 업데이트는 제공하지 않는다. Windows/Intel Mac 실기 수용, 두 입력의 독립 PCM 검증과 캡처 CPU·메모리·전송 지연의 지속 측정은 남아 있다. 순간 프로세스 샘플을 캡처 성능 검증으로 간주하지 않는다.


Homebrew 후속: tap `main@e8442d90766cdf1852b86d39253551167af35e2c`에서 폐기 예정 `verified:`와 Ruby `preflight`를 지원되는 declarative `preflight_steps run`으로 교체했다. OS 버전 조회 실패와 14.0/14.1은 거부하고 14.2/14.10/후속 major는 허용하는 실행 회귀를 포함한 node 테스트 3개·Ruby syntax·독립 리뷰가 통과했다. 실제 설치된 tap을 fast-forward한 뒤 brew info/fetch도 deprecation 경고 없이 성공했다. macOS 14.2 경계를 유지하며 권한·quarantine·기존 앱은 변경하지 않았다.

설치 앱의 읽기 전용 자원 관찰: 40초/2초 간격 20표본에서 HeyMoa 프로세스 합산 RSS450.59~456.73MiB, ps OS평균 CPU 합산 최대16.5%였다. 녹음을 시작·중지하거나 전사/오디오를 수집하지 않았다. 이 표본은 통제된 캡처 benchmark·구간별 CPU·전송 지연을 측정하지 않으므로 최적화 완료의 근거로 사용하지 않는다.

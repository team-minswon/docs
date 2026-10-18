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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-895/앱-아이콘과-macwindows-설치-파일을-만들고-github로-배포하기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

패키지 빌드·출처·서명·다운로드 경로가 없으며 desktop dependency가 웹 배포 크기를 늘릴 수 있습니다.

## 하는 것

- [X] Mac arm64/x64·Windows x64 설치 파일 CI와 GitHub Releases checksum·서명 상태 안내를 제공합니다.
- [X] 웹 다운로드 경로와 새 버전 안내를 구현하고 자체 brew tap을 실제 릴리스 URL·SHA로 생성합니다.
- [X] Vercel install/build에서 Electron 바이너리 다운로드·tracing 혼입을 피하고 크기를 기록합니다.

## 안 하는 것

인증서 없는 상태에서 서명·공증 완료나 Mac 자동 업데이트 성공을 주장하지 않습니다.

## 완료 기준

- [X] OS별 패키지 build 및 가능한 환경 설치·실행
- [X] 실제 다운로드 링크·checksum 일치, unsigned preview와 signed 배포 구분
- [X] 웹 build 유지·desktop files allowlist 검사·크기 측정·비밀 repo 비포함
- [X] 작업 전후 웹 bundle·tracing 차이를 설명하고 app.asar 실제 목록에 웹 source·서버·테스트·비밀 파일이 없는지 검사

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: <issue id="2161846b-78b7-4286-b0c6-f60553ca4b81" href="https://linear.app/minswon/issue/APP-893/데스크톱-로그인과-기존-웹-기록-runtime-통합">APP-893</issue>, <issue id="2abbe3f2-f674-4f33-aa4e-bccc78aab936" href="https://linear.app/minswon/issue/APP-894/메뉴-막대-녹음-상태와-창-종료-보호-구현">APP-894</issue>

Source: PRO-55-I06 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I06-desktop-release.md @ f5002a4

## 추가 요청: 앱 아이콘과 최적화

- [X] 기존 HeyMoa 브랜드를 기준으로 macOS Dock용 ICNS·Windows ICO 및 설치/실행 아이콘을 구성합니다.
- [X] 메뉴 막대에는 작은 크기에서 식별되는 monochrome template 아이콘을 사용합니다.
- [X] 실제 패키지의 아이콘 표시를 확인하고 원본·변환 절차를 보존합니다.
- 이번 마감 범위 제외 — 미검증·미측정: 웹 배포 크기·Electron 패키지 크기·캡처 중 CPU/메모리/전송 지연을 측정해 필요한 최적화를 반영합니다.

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 Mac ARM·Intel·Windows 설치 파일, 공개 unsigned 베타·checksum·ASAR 검사, 아이콘·웹 빌드 분리 및 Homebrew tap/info/fetch를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.
```

### Linear 댓글 원문

#### 댓글 05945355-3d2f-469f-bc5d-88459387115e

```json
{
  "id": "05945355-3d2f-469f-bc5d-88459387115e",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:48.779Z",
  "updatedAt": "2026-10-05T22:44:48.750Z",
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
- Mac ARM·Intel·Windows 설치 파일, 공개 unsigned 베타·checksum·ASAR 검사, 아이콘·웹 빌드 분리 및 Homebrew tap/info/fetch를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 d55a4efc-ffbb-4498-a032-5f254b985802

```json
{
  "id": "d55a4efc-ffbb-4498-a032-5f254b985802",
  "attachments": [],
  "createdAt": "2026-10-05T16:29:55.497Z",
  "updatedAt": "2026-10-05T16:29:55.445Z",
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
설치 앱을 중지·변경하지 않고 40초 동안 2초 간격으로 프로세스 자원만 읽었습니다(20표본). HeyMoa 프로세스 합산 RSS 450.59~456.73 MiB, ps의 OS 평균 CPU 합산 최대16.5%였습니다. 전사/오디오/계정 값은 수집하지 않았습니다. 이는 통제된 캡처 benchmark나 구간별 CPU·전송 지연이 아니므로 최적화 완료·성능 개선율로 주장하지 않습니다. 지속 캡처 성능 체크는 미완료 유지합니다.

Homebrew 후속도 main@e8442d9 게시·실제 tap ff 뒤 info/fetch 경고 없이 성공했습니다. macOS14.2 검사와 권한 승인 경계는 유지됐습니다.
```

#### 댓글 eeb95e09-3540-4ff7-b0dc-142c99d2391f

```json
{
  "id": "eeb95e09-3540-4ff7-b0dc-142c99d2391f",
  "attachments": [],
  "createdAt": "2026-10-05T16:24:35.124Z",
  "updatedAt": "2026-10-05T16:24:34.987Z",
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
공개 베타 게시 완료: https://github.com/team-minswon/homebrew-tap/releases/tag/desktop-v0.1.0-beta.1 (작성자·asset uploader 모두 minswon-official). Mac ARM/Intel ZIP·DMG, Windows EXE의 공개 실제 바이트 수·SHA256을 모두 CI와 대조했습니다. brew tap/info/fetch 성공, cask·짧은 README main 반영. 운영 /download는 2e14edb production READY입니다. 최신 web 2090 unit/88 E2E + desktop108 gate/리뷰 통과. 설치 Mac 앱과 공개 Mac ZIP 두 개의 ASAR hash도 동일합니다.

배포·아이콘·웹 제외 검증 체크는 완료로 갱신했습니다. 추가 요청에 포함된 캡처 CPU/메모리/전송 지연의 지속 측정은 아직 입증하지 못해 해당 체크와 이슈는 In Progress를 유지합니다. 현재 사용자 녹음은 재시작/설치로 중단하지 않았습니다. Windows·Intel Mac 실기 사용 검증은 APP-896에 남아 있습니다. docs/pro-55/specs@0f463e5에 최신 증거를 기록했습니다.
```

#### 댓글 933061a8-221d-4249-b7b9-d55be650868b

```json
{
  "id": "933061a8-221d-4249-b7b9-d55be650868b",
  "attachments": [],
  "createdAt": "2026-10-05T16:15:20.165Z",
  "updatedAt": "2026-10-05T16:15:20.115Z",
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
배포 준비 검증 갱신:

- 최신 Desktop Actions #5 (37338127947): minswon-official, dev 497c8d9, Mac arm64/x64·Windows x64 모두 성공. CI 설치 파일 5개를 내려받아 각각 실제 바이트 수와 SHA256을 검증하고 통합 SHA256SUMS를 준비했습니다. 아직 공개 Release/cask 게시 전입니다.
- 웹 /download 정적 설치·수동 업데이트 안내 및 footer 진입을 구현했습니다. 구형 데스크톱 로그인·연동 오류에도 공식 Release 페이지로 나가는 '새 버전 보기' 행동을 연결했습니다. 자동 업데이트·버전 polling이나 OAuth 우회는 추가하지 않았습니다.
- 웹 unit2090 / lint / typecheck / production build / 기존 E2E87 + 익명 다운로드 진입 회귀1 모두 통과. 독립 코드 리뷰에서도 수정 필요 결함 없음.
- 다운로드 UI는 웹 변경이며, 위 CI 설치 파일의 native source 497c8d9와 구분합니다. 공개 Release는 minswon-official 브라우저에서 진행 예정이고 cask는 공개된 자산 재검증 후 게시합니다.
- 실제 Windows 설치·권한·PCM 녹음 검증은 APP-896에 남아 있습니다. CI 패키징 성공으로 실기 QA를 완료 처리하지 않습니다.
```

#### 댓글 e0942a82-32f6-4e55-90c3-2d8ba933fa6e

```json
{
  "id": "e0942a82-32f6-4e55-90c3-2d8ba933fa6e",
  "attachments": [],
  "createdAt": "2026-10-05T16:08:57.810Z",
  "updatedAt": "2026-10-05T16:08:57.787Z",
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
최신 native source 497c8d9의 Desktop Actions #5(37338127947)를 minswon-official 브라우저 계정으로 실행 중입니다. 공개 베타 Release와 Homebrew cask 게시를 진행할 준비이며, 공개 전 CI artifact 실제 바이트 checksum 검증을 수행합니다. 현재 tap에 cask가 없는 이유는 실제 공개 Release가 아직 없어서입니다. 첫 실행 온보딩을 반영한 caveats 문구와 웹 다운로드 진입 경로를 함께 마무리합니다. Windows 패키징 성공을 실제 OS 로그인·녹음 QA로 표현하지 않습니다.
```

#### 댓글 d8276b28-df0f-4834-8db0-4913515da543

```json
{
  "id": "d8276b28-df0f-4834-8db0-4913515da543",
  "attachments": [],
  "createdAt": "2026-10-05T15:25:40.097Z",
  "updatedAt": "2026-10-05T15:25:40.074Z",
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
통합 리뷰에서 발견한 CI 준비 누락을 수정했습니다.

새 메뉴바 렌더러 테스트는 실제 Chromium의 CSS·스크롤 동작을 확인하지만, 기존 워크플로는 의존성 설치 후 Chromium 바이너리 없이 테스트를 시작했습니다. 깨끗한 Mac·Windows runner에서 `chromium.launch()`가 실패할 수 있어 `pnpm install --frozen-lockfile` 다음에 `pnpm exec playwright install chromium` 단계를 추가했습니다.

- 기존 데스크톱 단위 테스트와 실제 브라우저 검증을 모두 유지했습니다.
- `Build HeyMoa Desktop` 이름, Node 24 actions, matrix·권한·패키징 단계는 그대로입니다.
- actionlint, YAML 의미 비교, Playwright 설치 dry-run, diff check와 Codex 리뷰를 통과했습니다.
- 로컬 `fix/app-895/ci-chromium`에서 커밋했습니다. 원격 Actions 실행·push·PR은 하지 않았으며 실제 CI 재실행 확인은 남아 있습니다.
```

#### 댓글 94b40ec4-1cc5-4174-b0ce-8b208fb0424d

```json
{
  "id": "94b40ec4-1cc5-4174-b0ce-8b208fb0424d",
  "attachments": [],
  "createdAt": "2026-10-05T15:10:48.582Z",
  "updatedAt": "2026-10-05T15:10:48.534Z",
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
데스크톱 Actions Node 20 경고 후속 수정은 로컬 검증을 완료했습니다. 커밋 `1e4aab1` (`fix/app-895/node24-actions`, dev `5361133` 기준).

- 워크플로 이름: `Build HeyMoa Desktop`
- Node 24를 직접 사용하는 최소 major: checkout v5, setup-node v5, upload-artifact v6, pnpm/action-setup v5. 강제 전환 환경변수는 필요 없습니다.
- pnpm/action-setup의 `cache: false`, `run_install: null`, `package_json_file: package.json` 기본값을 전후 대조했습니다. `packageManager: pnpm@10.30.1`을 그대로 읽으며 자동 의존성 설치를 추가하지 않습니다. setup-node의 기존 명시적 `cache: pnpm`이 자동 감지보다 우선하므로 이중 캐시도 없습니다.
- Node 24 action은 Actions Runner 2.327.1 이상이 필요합니다. 현재 GitHub hosted Mac/Windows matrix를 유지했습니다.
- YAML 파싱, actionlint v1.7.12, diff check, 기존 설정 의미 비교, Codex 리뷰 통과. 이름/action 참조 외 trigger·matrix·권한·source guard·앱 Node 버전·패키징·unsigned artifact 설정은 동일합니다.

공식 근거: [checkout v5](https://github.com/actions/checkout/releases/tag/v5.0.0), [setup-node v5](https://github.com/actions/setup-node/releases/tag/v5.0.0), [upload-artifact v6](https://github.com/actions/upload-artifact/releases/tag/v6.0.0), [pnpm v5](https://github.com/pnpm/action-setup/releases/tag/v5.0.0), [pnpm 입력 기본값](https://raw.githubusercontent.com/pnpm/action-setup/v5/action.yml), [setup-node 캐시 분기](https://raw.githubusercontent.com/actions/setup-node/v5/src/main.ts).

실제 원격 Actions 재실행·릴리스는 수행하지 않았습니다. 로컬 통합 및 이후 수동 빌드에서 확인할 단계가 남아 APP-895 전체 완료로 처리하지 않습니다. Mac arm64 capacity 안내는 action 런타임 경고와 별도입니다.
```

#### 댓글 6bb1614c-a527-4ff3-af59-26e719d64975

```json
{
  "id": "6bb1614c-a527-4ff3-af59-26e719d64975",
  "attachments": [],
  "createdAt": "2026-10-05T14:51:50.042Z",
  "updatedAt": "2026-10-05T14:51:50.017Z",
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
Homebrew tap 준비 코드를 원격 main에 직접 반영했습니다: 002af45. 짧은 README(2b64cb9)는 그대로 유지했고 PR·Release·Actions 실행은 하지 않았습니다.

scripts/update-cask.mjs는 이미 공개된 desktop-vVERSION의 arm64/x64 ZIP 및 SHA256SUMS를 확인하고 두 파일의 실제 size/SHA를 다시 검증한 뒤 Casks/heymoa.rb를 만듭니다. 누락 architecture·다른 저장소 URL·빈 파일·hash 불일치는 실패합니다. CLI Release 게시 금지 정책 검사도 함께 게시했습니다. Node 테스트 4개와 생성 cask Ruby 문법 확인을 통과했고 codex review에서 actionable 결함이 없었습니다.

아직 실제 Release 파일이 없어 cask·설치 명령은 게시하지 않았습니다. 최종 앱 QA와 공개 Release가 남아 전체 이슈는 In Progress를 유지합니다.
```

#### 댓글 b528c40d-015f-4b20-8234-55e48104caf1

```json
{
  "id": "b528c40d-015f-4b20-8234-55e48104caf1",
  "attachments": [],
  "createdAt": "2026-10-05T14:50:32.922Z",
  "updatedAt": "2026-10-05T14:50:32.796Z",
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
PRO-55 초안 I06과 현재 코드·배포 증거를 대조했습니다. Mac arm64/x64·Windows installer CI run37303611133은 minswon-official 계정으로 성공했고 checksum/ASAR 검증 기록이 있습니다. 원격 Desktop workflow375218773은 active이며 dev/main은 df660d2입니다. 최신 로컬 native 후속 변경·메뉴바 팝오버는 이전 CI artifact에 포함되지 않습니다.

현재 tap Releases는 0개입니다. 검증 scripts를 원격 main에 준비하고 README는 사용자가 요청한 짧은 안내로 수정 중입니다. 실제 공개 arm64/x64 ZIP+SHA256SUMS가 나온 뒤 updater가 다운로드 size/hash를 재검증하고 cask를 만듭니다. 공개 Release는 minswon-official 브라우저로만 진행하며 alstn113 CLI 게시를 금지합니다.

남은 항목: 최종 source 설치 파일, 실제 공개 Release와 SHA cask, 웹 다운로드 경로·새 버전 안내, 지원 OS 수용 및 캡처 성능 측정. 기존 구버전 업데이트 toast만 있으므로 다운로드 안내 전체 완료로 체크하지 않았습니다. 최신 packaged 마이크+시스템 실제 PCM 및 Windows 수용 검증이 남아 APP-895와 프로젝트는 완료 처리하지 않습니다.
```

#### 댓글 8eb670b8-0cba-4871-9437-e79c5c471783

```json
{
  "id": "8eb670b8-0cba-4871-9437-e79c5c471783",
  "attachments": [],
  "createdAt": "2026-10-05T14:49:34.008Z",
  "updatedAt": "2026-10-05T14:49:33.987Z",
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
공개 tap에 minswon-official 브라우저 계정으로 README를 main에 직접 게시했습니다: `d41b310`. 사용자 요청에 따라 지원 환경·현재 배포 상태·설치 안내만 남기도록 더 간단히 수정 중입니다. 아직 공개 Release/cask는 없으며, 설치 파일과 SHA가 확인돼야 설치 명령이 실제로 동작합니다. README/cask 코드 변경은 Git 직접 반영 가능하지만 Actions·Release는 minswon 브라우저에서만 처리하고 PR은 만들지 않습니다. 배포 작업과 PRO-55 초안 전체 누락 감사를 병렬로 진행합니다.
```

#### 댓글 5c1a5678-948d-4275-9d71-3e0c15712fee

```json
{
  "id": "5c1a5678-948d-4275-9d71-3e0c15712fee",
  "attachments": [],
  "createdAt": "2026-10-05T13:59:51.243Z",
  "updatedAt": "2026-10-05T14:05:26.622Z",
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
최종 메뉴바 아이콘은 사용자가 선택한 네 번째 시안(새와 마이크가 함께 있는 형태)으로 확정했습니다. 기존 20px/40px 템플릿 PNG와 해당 원본을 그대로 복원했으며 /Applications/HeyMoa.app을 교체 후 재실행했습니다. 설치된 app.asar의 두 메뉴바 PNG가 선택한 원본과 바이트 단위로 일치합니다. 패키지 allowlist·아이콘 검증·codex 리뷰를 통과했습니다. Dock은 기존 로고를 유지합니다.

중복 테스트 앱 10개와 이전 설치본·빌드 사본은 휴지통으로 이동했습니다. 휴지통 사본도 앱으로 다시 등록되지 않도록 백업 확장자로 보존했습니다. 디자인 이미지 폴더 두 개의 `.app` 확장자를 제거하고 design.pen 참조도 수정했습니다. 로그인 데이터와 QA 증거는 유지했습니다.

직전 통합 검증에서 웹 2,071개·E2E 84개·데스크톱 80개 테스트 및 lint/typecheck/build를 통과했습니다. Next tracing manifest 19개에서 Electron 런타임·apps/desktop 파일은 0개입니다. 변경은 로컬 dev에 squash merge했으며 원격 PR/push/Release는 하지 않았습니다. 실제 배포와 Homebrew cask 게시가 남아 있어 이슈는 In Progress를 유지합니다.
```

#### 댓글 134890d2-2c36-449d-999f-801f95b19a8d

```json
{
  "id": "134890d2-2c36-449d-999f-801f95b19a8d",
  "attachments": [],
  "createdAt": "2026-10-05T13:51:20.728Z",
  "updatedAt": "2026-10-05T13:51:20.709Z",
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
메뉴바 아이콘에서 마이크를 제거하고 작은 크기에서도 알아볼 수 있는 새 실루엣으로 교체합니다. macOS에 등록된 여러 패키지·Audio QA 앱을 정리하고 /Applications의 본 앱을 다시 실행해 확인하겠습니다. 변경은 로컬 squash merge로 처리하며 원격 PR을 만들지 않습니다.
```

#### 댓글 1b632633-f22c-4e12-8b09-2200b3d131a8

```json
{
  "id": "1b632633-f22c-4e12-8b09-2200b3d131a8",
  "attachments": [],
  "createdAt": "2026-10-05T12:17:29.912Z",
  "updatedAt": "2026-10-05T12:24:50.130Z",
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
사용자 추가 요청에 따라 아이콘 자체의 여백을 줄였습니다.

Dock 원본의 투명 둥근 모서리를 제거해 코럴 배경을 네 모서리까지 채우고 새·마이크 그림을 약 8% 확대했습니다. 메뉴바 원본을 크게 편집하고 18→20px 투명 padding을 제거했습니다. alpha≥16 기준 그림 높이는 17→20px, Retina 34→40px입니다.

신규 local package를 /Applications/HeyMoa.app에 재설치하고 정상 재실행·로그인 세션 유지를 확인했습니다. 설치본 ICNS·ASAR 내부 tray PNG가 최신 원본과 일치합니다. 사용자 요청으로 Dock과 SystemUIServer도 재실행했습니다: PID 2004→19999, 2005→20039. 최신 HeyMoa 앱과 별도 Audio QA 앱은 실행을 유지했습니다.

Native 75개, desktop typecheck, icons:verify, 웹 2071개, lint/typecheck/build, E2E 84개 및 최종 codex 리뷰를 모두 통과했습니다. 소스 8dc8d5f1 → 프로젝트 브랜치 → dev/main df660d23 통합, 최종 tree e3101cf5는 검증받은 tree와 같습니다. binary squash 충돌은 검증된 9개 파일로 해결했습니다. 원격 feature branch나 PR은 생성하지 않았습니다.

검증 기록: `/Users/kms/.cache/heymoa-harness/app895-tight-icons-installed-proof.json`. 비교 사진: `app895-tight-icons-preview/comparison.png` — 파일 시안 비교이며 실제 Dock 화면은 아닙니다. 실제 OS 화면 미관 수용은 직접 관찰하지 못했습니다. 기존 Actions #4는 이전 아이콘 빌드이고 새 아이콘은 현재 로컬 앱에 반영됐습니다. Release는 게시하지 않았습니다.
```

#### 댓글 6b8993fe-1fa3-409d-acd6-b1e2c0a6453d

```json
{
  "id": "6b8993fe-1fa3-409d-acd6-b1e2c0a6453d",
  "attachments": [],
  "createdAt": "2026-10-05T11:40:59.918Z",
  "updatedAt": "2026-10-05T11:40:59.897Z",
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
데스크톱 Actions #4의 최종 설치 파일 검증을 마쳤습니다. 실행·triggering 계정 minswon-official, 소스 edcdf26e, 네 job success 및 플랫폼별 Native 75개 통과를 확인했습니다.

5개 설치 파일의 실제 SHA256이 SHA256SUMS와 일치합니다. Mac ARM/Intel의 app.asar(91,860 bytes)와 ICNS가 현재 /Applications 설치본과 byte 동일합니다. Windows 코드·PNG도 동일하며 복사 파일 3개에만 CRLF 차이가 있습니다. Windows ICO 7개 프레임은 모두 원본과 같습니다.

로컬 검증 기록: `/Users/kms/.cache/heymoa-harness/app894-actions-37303611133/verification-manifest.json`, `installer-checksums.json`, `icon-parity.json`, `inspect/asar-parity.json`.

현재 Mac 앱은 최신 설치본으로 다시 실행했습니다. 실제 OS Dock·메뉴바 여백의 시각 수용, 실제 Windows 동작, Release·Homebrew cask 게시는 아직 완료하지 않았습니다.
```

#### 댓글 8cef7d10-91c6-48da-a8e7-b3bc8ecef70f

```json
{
  "id": "8cef7d10-91c6-48da-a8e7-b3bc8ecef70f",
  "attachments": [],
  "createdAt": "2026-10-05T11:32:14.277Z",
  "updatedAt": "2026-10-05T11:32:14.258Z",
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
최신 아이콘을 포함한 /Applications/HeyMoa.app을 종료 후 다시 설치·실행했습니다. 현재 실행 중인 설치본은 종료 오류 수정 edcdf26e와 같은 소스입니다. ICNS SHA256 `6a40558df8518913236f524c656b5117043427615295663cbce4205e1861b047`로 원본과 설치본이 일치합니다.

Dock 원본은 96% inset을 제거한 코럴 배경이 가장자리까지 채워진 둥근 사각형입니다. 메뉴바도 최신 template asset을 사용합니다. 실제 OS Dock·메뉴바 화면 여백은 자동화 도구가 해당 표면을 제공하지 않아 직접 시각 검증하지 못했습니다. 파일 반영과 실행 교체는 완료했으며 시각 수용을 완료로 표시하지 않습니다.
```

#### 댓글 f638665b-5b53-4227-be22-a6333defbd66

```json
{
  "id": "f638665b-5b53-4227-be22-a6333defbd66",
  "attachments": [],
  "createdAt": "2026-10-05T10:44:54.464Z",
  "updatedAt": "2026-10-05T10:44:54.441Z",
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
배포 안내의 오래된 ‘아직 로컬 준비 상태’ 문구를 실제 운영 배포·Desktop Actions #3 성공·설치 파일 검증과 남은 실제 수용/공개 게시로 구분했습니다. local `d772f81` → PRO `603e19d` → main/dev `f682dc81a05284d53ec8f2b3f830981c582cf011` 통합·정상 Git push 완료, Vercel Production·Preview 모두 READY 확인했습니다.

변경은 `apps/desktop/docs/release.md` 한 파일 3문단이며 runtime·패키지 설정·아이콘은 직전 source 9c0d1ac와 동일합니다. 설치 파일 #3를 새로 빌드하거나 공개하지 않았습니다. 저장소 필수 관문 155파일·2,071개, lint/typecheck/build, E2E 84개 및 최종 codex --base dev exit 0 통과했습니다.

실제 GUI·Google 로그인 복귀·캡처·Intel/Windows 수용 및 Release/cask는 미완료이고 In Progress를 유지합니다. 별도 docs QA의 잘못된 도구 읽기 전용 설명도 PRO 68ce476에 정정했습니다.
```

#### 댓글 c1fd6f4f-b86d-43bb-aa6f-92673eae73d2

```json
{
  "id": "c1fd6f4f-b86d-43bb-aa6f-92673eae73d2",
  "attachments": [],
  "createdAt": "2026-10-05T10:00:19.043Z",
  "updatedAt": "2026-10-05T10:35:54.896Z",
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
### 최신 설치 파일 검증 완료 — 2026-10-05

아이콘의 별도 96% inset을 제거하고 Mac 둥근 사각형 타일 경계까지 배경을 채웠습니다. 메뉴 막대 template 심볼도 확대했습니다. 공식 ICNS 경로를 사용하므로 Icon Composer EULA 수락은 필요하지 않습니다.

- 최신 source: main/dev `9c0d1ac808f6abf2123ef1d0cd166ee40d3f13b2`, tree `6ef1e8d85c229c200801722e60553671d9d310cf`. 새 종료 보호 코드 포함.
- [Desktop Actions #3](https://github.com/team-minswon/heymoa-web/actions/runs/37296653557): actor·triggering_actor minswon-official, source-policy·Mac ARM·Intel·Windows 모두 성공. 플랫폼별 native 75개 통과.
- 설치 파일 5개(DMG/ZIP 각 Mac architecture 및 Windows EXE)를 다운로드해 실제 SHA256SUMS 일치 확인. 두 Mac ASAR 91,838B와 ICNS가 최신 로컬 패키지와 byte 동일합니다.
- Windows ASAR 91,900B: compiled JS·PNG 자산 동일, 복사 파일 3개는 CRLF 차이뿐입니다. EXE 내 ICO 7개 크기도 원본과 byte 동일합니다. ASAR allowlist 통과, 웹 번들·node_modules 혼입 없음.
- 최신 local Mac ARM package를 /Applications/HeyMoa.app에 반영하고 ASAR·ICNS 해시 일치 확인. 현재 실행 중인 앱은 이전 테스트 패키지이며, 새 설치 앱의 실행·Dock·tray 표시를 확인한 것은 아닙니다.

실제 Google 로그인 복귀·마이크+시스템 소리 전사·녹음/전송 중 종료·Intel/Windows 설치 GUI 검증은 남아 있습니다. Google 버튼의 서비스 약관 동의는 컴퓨터 조작 정책상 사용자 확인 대기입니다. 기존 앱·오디오 fixture를 강제 종료하거나 데이터를 버리지 않았습니다.

공개 Release·다운로드 URL·Homebrew cask는 아직 없습니다. 기능 QA 후 먼저 사용자에게 알리고 minswon-official 계정으로만 게시합니다. In Progress를 유지합니다.

로컬 증거: `/Users/kms/.cache/heymoa-harness/app895-actions-37296653557/verification-manifest.json`, `/Users/kms/.cache/heymoa-harness/app895-package-bbcfc53/installed-proof.json`. Artifact archive digest는 API metadata이며 설치 파일 바이트의 독립 checksum 검사와 구분했습니다.
```

#### 댓글 fd220872-e323-4579-bd25-a9a3c37caa21

```json
{
  "id": "fd220872-e323-4579-bd25-a9a3c37caa21",
  "attachments": [],
  "createdAt": "2026-10-05T09:25:47.019Z",
  "updatedAt": "2026-10-05T09:25:46.995Z",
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
④ 표시명 통합 검증

기존 userData·sessionData 경로를 먼저 보존한 뒤 앱 표시명을 HeyMoa로 설정하도록 수정했습니다. 로그인 쿠키가 저장되는 프로필 경로가 앱 표시명 변경으로 바뀌지 않도록 실제 compiled main을 실행하는 회귀 테스트 2개를 red→green으로 확인했습니다.

문서 결정과 미검증 경계를 docs PRO `34722db`에 반영한 뒤, 코드 source `2f106fb7`를 로컬 PRO `e7a55e9`로 squash했습니다. 로컬 dev `ce5562d`와 PRO의 tree `9164980c`가 동일하고 clean입니다. 웹 원격 PR·feature branch push는 수행하지 않았습니다.

전체 웹 2,071 tests, native 70 tests, lint·타입 검사·production build 통과. 통합 첫 실행에서는 알려진 로컬 Node25 native localStorage 충돌 옵션을 빠뜨려 실패했으나, NODE_OPTIONS=--no-experimental-webstorage로 실행하여 전체 통합 관문을 다시 통과했습니다. 제품 코드를 이 환경 문제에 맞춰 우회하지 않았습니다.

실행 중인 앱에는 아직 표시명·새 아이콘을 반영하지 않았고 실제 Dock·메뉴 확인은 남았습니다. Icon Composer 법적 약관 수락은 사용자 답변을 기다리고 있습니다. 최종 Release와 Homebrew cask는 아직 미게시입니다.
```

#### 댓글 dfbcb8ff-8886-49b1-9884-9c67c947e78a

```json
{
  "id": "dfbcb8ff-8886-49b1-9884-9c67c947e78a",
  "attachments": [],
  "createdAt": "2026-10-05T09:11:19.049Z",
  "updatedAt": "2026-10-05T09:25:24.354Z",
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
④ 데스크톱 수동 workflow 등록과 첫 빌드 검증

기본 main에 workflow-only `4092042`이 직접 FF push로 등록됐습니다. workflow를 제외한 이전 main `a27ae43` 대비 Git diff는 0이며 기존 운영 웹 코드는 바뀌지 않았습니다.

승인 브라우저 계정 `minswon-official`의 [Actions run 37289062238](https://github.com/team-minswon/heymoa-web/actions/runs/37289062238)이 전체 success입니다. API에서 actor/triggering_actor와 head SHA를 확인했습니다. Mac arm64·Intel·Windows x64 모두 native 68개 테스트와 설치 파일 패키징·ASAR allowlist를 통과했습니다.

세 artifact를 실제 다운로드했고 Mac DMG/ZIP 4개와 Windows NSIS EXE 1개 모두 포함된 SHA256SUMS와 일치했습니다. Windows NSIS 안의 HeyMoa.exe는 PE machine 0x8664(x64)이며 ASAR도 배포용 검사기로 재검증했습니다. Windows ASAR와 Mac의 차이는 LICENSE/capture.html/worklet 세 텍스트 파일의 CRLF뿐입니다. 두 Mac ASAR SHA는 동일합니다.

증거: 로컬 `app895-actions-37289062238/evidence.json`과 run 전문 로그. 이 run의 source `a5f355ee47b52c3399ab7e6c5a811d9fed78c943`는 APP902/EULA 및 후속 guard 동기화 전 historical 버전입니다. 최종 출시 파일로 취급하지 않습니다.

공개 Release·Homebrew cask 등록·새 Actions 실행·원격 수정은 하지 않았습니다. 실제 Windows11 설치·로그인·두 입력 녹음 QA와 최종 source/EULA 확정·운영 인증 배포 수용이 남아 In Progress를 유지합니다.
```

#### 댓글 62769655-7e86-4190-9ce7-7de3f9baf9d2

```json
{
  "id": "62769655-7e86-4190-9ce7-7de3f9baf9d2",
  "attachments": [],
  "createdAt": "2026-10-05T08:59:29.145Z",
  "updatedAt": "2026-10-05T08:59:29.086Z",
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
Dock 배경을 모서리까지 채우는 불투명 image_gen 원본과 20px/@2x40px template 심볼을 로컬 commit 832e71c에 준비했습니다. PNG alpha255, ICNS/ICO 크기·컨테이너, tray 바깥행/열 alpha0, codex review를 확인했습니다. 실행 중 사용자 앱은 변경하지 않았습니다. 공식 Icon Composer .icon→Assets.car 및 pre26 legacy fallback 통합은 아직 남아 있습니다. Icon Composer 첫 실행 EULA에서 Agree를 누르지 않았으며, 법적 약관 수락은 사용자 확인 뒤 진행해야 합니다. docs checkpoint a9787a3은 specs 정본 f993635 기준으로 후속 범위를 기록했습니다.
```

#### 댓글 4cd874a0-8d02-4823-9473-40ff3b8b3e1a

```json
{
  "id": "4cd874a0-8d02-4823-9473-40ff3b8b3e1a",
  "attachments": [],
  "createdAt": "2026-10-05T08:55:37.902Z",
  "updatedAt": "2026-10-05T08:55:37.714Z",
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
아이콘 설계 사용자 피드백 반영: 96% 점유율은 시안의 임의 inset 기준이며 고정 요구사항이 아닙니다. 아직 실행 중 앱에는 수정 아이콘을 반영하지 않았습니다.

사용자는 다른 Mac 앱처럼 아이콘 배경 전체를 색으로 채우는 방향을 요청했습니다. Dock 원본 배경은 불투명 full-bleed로 변경하고 운영체제의 둥근 모서리 표시와 macOS 14/15의 legacy ICNS 표시 호환성을 확인합니다. Apple 공식 App icons 가이드 역시 배경의 full-bleed/opaque를 권장합니다: https://developer.apple.com/design/human-interface-guidelines/app-icons/

메뉴바 template 아이콘 확대는 별도 작업이며, source PNG와 포맷 산출물 검증 및 실제 Dock/메뉴바 확인 전에는 적용 완료로 기록하지 않습니다.
```

#### 댓글 ed5279e1-9c3a-491a-890a-e3fa288fbd5e

```json
{
  "id": "ed5279e1-9c3a-491a-890a-e3fa288fbd5e",
  "attachments": [],
  "createdAt": "2026-10-05T08:52:58.915Z",
  "updatedAt": "2026-10-05T08:52:57.738Z",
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
추가 사용자 요청을 같은 이슈에서 진행합니다: Dock 아이콘의 투명 여백 축소 및 메뉴 막대 template 심볼 확대. 전용 로컬 feat/app-895/icon-spacing에서 원본 provenance·작은 크기 전후 PNG·ICNS/ICO·18px/@2x template을 준비합니다. 실행 중인 사용자 앱은 변경/종료하지 않고 패키지 재생성·최종 반영은 운영 로그인 검증과 부모 조율 뒤 진행합니다. 기능 브랜치 push/PR는 하지 않습니다. 기존 실제 로그인·트레이·캡처 QA 미확인 항목을 성공으로 처리하지 않습니다.
```

#### 댓글 6f008be5-9b46-4fd1-afcc-c5bf913528de

```json
{
  "id": "6f008be5-9b46-4fd1-afcc-c5bf913528de",
  "attachments": [],
  "createdAt": "2026-10-05T08:50:28.355Z",
  "updatedAt": "2026-10-05T08:50:28.331Z",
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
추가 메뉴바 아이콘 피드백도 함께 반영합니다. Dock 아이콘의 투명 바깥 여백과 별개로, tray template 심볼의 실제 표시 점유율을 높이고 밝은/어두운 메뉴바 대비를 점검합니다. OS 메뉴바 높이와 클릭 영역은 유지하며 심볼을 더 또렷하게 조정합니다.
```

#### 댓글 6f25a139-b54e-43f7-bf96-0874c8ad9fc9

```json
{
  "id": "6f25a139-b54e-43f7-bf96-0874c8ad9fc9",
  "attachments": [],
  "createdAt": "2026-10-05T08:49:20.673Z",
  "updatedAt": "2026-10-05T08:49:20.613Z",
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
추가 사용자 피드백: Dock에서 HeyMoa 아이콘 주변 여백이 많아 보임. macOS rounded-square 외형은 유지하면서 내부 심볼 점유율을 높이고 전후 미리보기로 다른 앱 대비 광학 크기를 확인하는 수정 진행. 기존 배포 후보를 최종 승인으로 간주하지 않으며, 수정 후 실제 패키지 아이콘을 다시 확인할 예정.
```

#### 댓글 667b1de6-068f-4de1-8a1e-7d9ccbd9c84e

```json
{
  "id": "667b1de6-068f-4de1-8a1e-7d9ccbd9c84e",
  "attachments": [],
  "createdAt": "2026-10-05T08:37:46.688Z",
  "updatedAt": "2026-10-05T08:37:46.659Z",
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
④ 최종 local PRO `bf3dbe0`(APP894·899·900 포함) 위 APP895 검증 완료: native 68개, 웹 153파일·2050테스트(workers2), lint/typecheck/production build, E2E 84개(workers2), Codex 독립 리뷰 no findings. 양 Mac beta.1 DMG/ZIP 및 ASAR allowlist·외부 checksum 검사 통과. 이전 Intel 패키지가 남아 있던 폴더는 scratch로 보존하고 새 양 아키텍처로 검증했습니다.

최신 spec checkpoint `e97a05a`: 원격 PR·feature/PRO push 없이 검증·로컬 병합 뒤 main/dev push 및 기존 Vercel 자동 배포는 승인됐습니다. Actions는 desktop 수동 artifact 전용이며 기본 main에 workflow가 등록된 뒤 dispatch 가능합니다. 실제 앱 기능/운영 웹·서버 연결, Intel·Windows 실물, public Release·brew 설치는 아직 미완료입니다. 준비 코드 통합과 실제 게시의 검증 결과를 구분하며 사용자 alert와 minswon-official 브라우저 게시 조건을 유지합니다.
```

#### 댓글 69703421-acc1-45d3-96c2-18efc8236fa3

```json
{
  "id": "69703421-acc1-45d3-96c2-18efc8236fa3",
  "attachments": [],
  "createdAt": "2026-10-05T08:36:39.830Z",
  "updatedAt": "2026-10-05T08:36:39.807Z",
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
웹·데스크톱 배포 경계를 사용자 요청에 맞춰 바로잡았습니다.

웹은 로컬 검증·병합 후 `main`·`dev`에 push하면 기존 Vercel Git 연동으로 자동 배포합니다. 별도의 CLI 웹 배포나 웹용 GitHub Actions는 추가하지 않습니다. 원격 PR 및 작업용 feature/PRO 브랜치는 만들지 않습니다.

GitHub Actions는 데스크톱 설치 파일의 수동 빌드에만 사용합니다. workflow 파일은 기본 브랜치에 반영돼 있어야 하며, 빌드 소스는 검증된 `main`·`dev`로 제한합니다. Release 게시 계정·최종 QA·사전 알림 조건은 그대로 유지합니다.
```

#### 댓글 3013bab2-c7fd-4d91-97be-5b2f6e29da85

```json
{
  "id": "3013bab2-c7fd-4d91-97be-5b2f6e29da85",
  "attachments": [],
  "createdAt": "2026-10-05T08:29:23.116Z",
  "updatedAt": "2026-10-05T08:33:37.053Z",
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
배포 계정과 발행 순서를 사용자 요청에 맞춰 확정했습니다.

사용자가 로그인해 지정한 GitHub 브라우저에서 user navigation heading과 Profile 링크를 확인했으며, 정확한 로그인 계정은 `minswon-official`입니다. 이 브라우저 계정으로만 Release를 처리합니다. CLI의 실제 인증 계정은 `alstn113`이므로 CLI로 Release를 생성·발행하지 않으며 자동 계정 전환이나 다른 계정으로의 발행도 하지 않습니다.

사용자는 로그인한 웹사이트 계정으로 Release를 처리하도록 승인했습니다. 실제 최종 설치 파일·체크섬·기능 검증을 준비한 뒤 Release 필요성을 먼저 알리고 해당 브라우저로 발행합니다.

Homebrew tap은 `team-minswon/homebrew-tap`이며 `heymoa/homebrew-tap` 로컬 체크아웃을 확인했습니다. tap 전용 PR 없이 준비 중입니다. 공개 Release와 다운로드 링크는 아직 생성되지 않았습니다.
```

#### 댓글 1a0eb070-301d-4e34-869e-d319aef1da23

```json
{
  "id": "1a0eb070-301d-4e34-869e-d319aef1da23",
  "attachments": [],
  "createdAt": "2026-10-05T08:32:49.424Z",
  "updatedAt": "2026-10-05T08:32:49.400Z",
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
③ 실제 public tap `team-minswon/homebrew-tap`을 확인하고 Mac 우선 unsigned beta `0.1.0-beta.1` 준비로 구체화했습니다. Spec checkpoint `a78c90b`, APP895 로컬 branch를 APP894 PRO `6931a36` 위로 rebase했습니다. tap 도구는 실제 공개 ZIP byte/hash 검증 뒤에만 단일 `heymoa` cask를 생성하며 가짜 URL/cask를 만들지 않습니다. tap 도구·게시 채널 정책 4테스트 및 native 68테스트 통과했습니다.

사용자 승인 게시 방식은 실제 브라우저에서 확인한 `minswon-official`입니다. CLI `alstn113` 생성·게시, 계정 전환/fallback은 금지합니다. 최종 앱 기능 QA·설치 파일·checksum 준비 후 Release 내용을 먼저 알리고 브라우저 계정을 재확인합니다. 현재 운영 웹·서버 기능 배포와 물리적 OS 수용이 남아 있어 Release/cask/brew 설치를 완료로 표시하지 않습니다. 웹 원격 push·PR·workflow dispatch 없이 로컬 준비를 계속합니다.
```

#### 댓글 ac7e26a8-20b7-4b76-a217-1ba69915567f

```json
{
  "id": "ac7e26a8-20b7-4b76-a217-1ba69915567f",
  "attachments": [],
  "createdAt": "2026-10-05T08:16:15.350Z",
  "updatedAt": "2026-10-05T08:16:15.331Z",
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
③ 수동 빌드 소스 조건 확정

데스크톱 전용 workflow_dispatch는 trusted 웹 저장소의 dev/main에서 unsigned beta 산출물만 만들도록 제한했습니다. feature ref·임의 commit·fork, 서명 비밀·게시 입력은 받지 않고 checkout 자격 증명도 보존하지 않습니다. Vercel·웹 배포 설정은 변경하지 않습니다.
실제 workflow가 GitHub 기본 브랜치에 반영되기 전에는 dispatch할 수 없고, dev/main의 build 성공도 production 출시로 판정하지 않습니다. 현재 모든 웹 구현은 로컬만 유지합니다.
Spec 갱신: https://github.com/team-minswon/docs/blob/b709907/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-895/spec.md
```

#### 댓글 1c0a4ec9-adff-4594-b610-226d3e866031

```json
{
  "id": "1c0a4ec9-adff-4594-b610-226d3e866031",
  "attachments": [],
  "createdAt": "2026-10-05T08:12:39.438Z",
  "updatedAt": "2026-10-05T08:12:39.420Z",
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
④ 패키지 검증 우회 수정

독립 리뷰에서 Windows ASAR 파일 목록이 역슬래시 경로를 반환해 설치 파일 생성 후 allowlist 검사가 실패하는 문제를 확인했습니다. OS 경로를 슬래시로 정규화하고 Windows 형식 경로의 정상 패키지·인증 모듈 누락·웹 소스·비밀 파일 거부 회귀 테스트로 수정했습니다.
Mac arm64·Intel 설치 파일 생성은 확인했지만 Windows runner 실행과 실제 OS 설치·녹음은 아직 검증하지 않았습니다. 공개 Release·tap은 만들지 않았습니다.
```

#### 댓글 6a2eaa4b-295c-4d7c-bc03-4c80b9d47f15

```json
{
  "id": "6a2eaa4b-295c-4d7c-bc03-4c80b9d47f15",
  "attachments": [],
  "createdAt": "2026-10-05T08:06:03.219Z",
  "updatedAt": "2026-10-05T08:06:03.197Z",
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

승인된 squircle 원본으로 앱 ICNS·ICO를 만들고, Mac DMG/ZIP과 Windows x64 NSIS를 독립 설치 산출물로 준비합니다. 수동 CI는 패키지·checksum artifact만 만들고 Release를 자동 게시하지 않습니다.
공개된 실제 GitHub asset을 내려받아 검증해야 다운로드 manifest와 Homebrew cask를 생성하도록 하겠습니다. 가짜 URL이나 Gatekeeper 우회 옵션은 넣지 않습니다.
운영 웹 runtime·인증·종료 보호 수용 전 출시는 막고, 웹 다운로드 UI는 실제 릴리즈 manifest가 생긴 뒤 연결합니다. 현재 웹 변경은 로컬 커밋만 유지합니다.
Spec: https://github.com/team-minswon/docs/blob/7753bcd/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-895/spec.md
```

#### 댓글 1e1fc646-50df-41fb-80af-9a48182bc9fd

```json
{
  "id": "1e1fc646-50df-41fb-80af-9a48182bc9fd",
  "attachments": [],
  "createdAt": "2026-10-05T08:03:42.763Z",
  "updatedAt": "2026-10-05T08:03:42.739Z",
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

로컬 PRO `9bab9e8`에서 별도 작업 트리를 만들어 승인된 squircle 앱 아이콘과 패키징 구성을 확인합니다.
Mac ICNS·Windows ICO, OS별 설치 파일 및 checksum 준비, unsigned beta 설치 안내를 순서대로 구성하겠습니다.
운영 웹의 데스크톱 runtime과 로그인 연결이 배포·검증되기 전에는 앱을 출시하지 않습니다. 웹 원격 push·PR과 실제 GitHub/Homebrew 게시 없이 로컬 결과를 준비합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-895",
  "uuid": "af188bd4-0555-4d31-9ffe-9654093e9d60",
  "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-895/앱-아이콘과-macwindows-설치-파일을-만들고-github로-배포하기",
  "gitBranchName": "feature/app-895-앱-아이콘과-macwindows-설치-파일을-만들고-github로",
  "createdAt": "2026-10-05T06:56:06.550Z",
  "updatedAt": "2026-10-09T02:29:32.789Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T22:44:46.497Z",
  "startedAt": "2026-10-05T07:16:04.730Z",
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
      "id": "55d211f0-4054-45b3-a067-d224b48cf36a",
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
      "startedAt": "2026-10-05T06:56:06.550Z",
      "endedAt": "2026-10-05T07:09:47.128Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:09:47.128Z",
      "endedAt": "2026-10-05T07:16:04.747Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:04.747Z",
      "endedAt": "2026-10-05T22:44:46.523Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:46.523Z",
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
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      },
      {
        "id": "APP-894",
        "title": "메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      }
    ],
    "duplicateOf": null
  }
}
```

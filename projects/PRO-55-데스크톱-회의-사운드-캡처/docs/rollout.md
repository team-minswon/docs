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

## 빌드 경계

Electron은 desktop workspace의 dev dependency로 둡니다. 패키징 files allowlist에는 compiled main/preload·아이콘·라이선스만 넣고 `.next`·웹 source·웹 node_modules는 제외합니다. 웹 Vercel install에서는 Electron binary 다운로드를 피하고 기존 root/build command를 유지합니다. CI는 OS·아키텍처별 산출물과 압축/설치 후 크기를 기록합니다. 서명 비밀은 repo에 넣지 않습니다.

I01 작업 전 같은 조건의 웹 production build를 크기 기준선으로 측정합니다. 데스크톱 추가만으로 웹 tracing에 Electron 또는 앱 산출물이 들어가면 실패입니다. 웹 client bundle·서버 tracing 증가 항목은 diff로 조사하고 실제 추가 UI/bridge 코드만 설명 가능한 증가로 인정합니다. 전체 .next cache 용량은 배포 크기로 쓰지 않습니다. app.asar 목록에 허용 목록 밖의 웹 파일이 한 개라도 있으면 실패하며, Chromium 런타임을 제외한 앱 코드 크기와 라이브러리 증가를 분리해서 기록합니다. 임의 MB 한계 대신 실제 포함 파일과 전후 측정으로 판정합니다.

## 되돌리기

웹 optional bridge 변경은 기존 브라우저 동작으로 되돌릴 수 있습니다. 앱은 이전 검증 버전 다운로드를 제공하고 호환하지 않는 캡처는 차단합니다. 인증 교환이 추가되면 구 웹 로그인과 병행해 별도 rollback 가능합니다. 기존 미전송 메모리는 프로세스를 강제 종료하면 잃을 수 있으므로 배포·재시작은 녹음이 끝난 뒤 진행합니다.

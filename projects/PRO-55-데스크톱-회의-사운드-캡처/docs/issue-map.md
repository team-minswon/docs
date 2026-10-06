# 이슈 지도

갱신: 2026-10-05

초안 ID와 APP 번호 대응만 관리합니다. 상태·담당·일정은 Linear에서 관리합니다.

## 구현 순서

```mermaid
flowchart LR
    I01["PRO-55-I01 · 웹 루트를 유지하는 Electron workspace와 보안 경계 구축"]
    I02["PRO-55-I02 · 시스템 브라우저 로그인과 데스크톱 일회용 세션 교환 구현"]
    I03["PRO-55-I03 · 마이크와 시스템 소리 캡처 및 기존 PCM 전사 연결"]
    I04["PRO-55-I04 · 데스크톱 로그인과 기존 웹 기록 runtime 통합"]
    I05["PRO-55-I05 · 메뉴 막대 녹음 상태와 창 종료 보호 구현"]
    I06["PRO-55-I06 · Mac Windows 설치 파일과 GitHub 다운로드 배포 구축"]
    I07["PRO-55-I07 · 실제 회의 캡처와 배포 수용 검증 및 적대적 리뷰"]
    I01 --> I03
    I01 --> I04
    I02 --> I04
    I03 --> I04
    I04 --> I05
    I04 --> I06
    I05 --> I06
    I06 --> I07
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [PRO-55-I01](issues/PRO-55-I01-desktop-workspace.md) | 웹 루트를 유지하는 Electron workspace와 보안 경계 구축 | heymoa-web | 없음 | [APP-890](https://linear.app/minswon/issue/APP-890/웹-루트를-유지하는-electron-workspace와-보안-경계-구축) |
| [PRO-55-I02](issues/PRO-55-I02-desktop-auth-exchange.md) | 시스템 브라우저 로그인과 데스크톱 일회용 세션 교환 구현 | heymoa-server | 없음 | [APP-891](https://linear.app/minswon/issue/APP-891/시스템-브라우저-로그인과-데스크톱-일회용-세션-교환-구현) |
| [PRO-55-I03](issues/PRO-55-I03-dual-audio-capture.md) | 마이크와 시스템 소리 캡처 및 기존 PCM 전사 연결 | heymoa-web | PRO-55-I01 | [APP-892](https://linear.app/minswon/issue/APP-892/마이크와-시스템-소리-캡처-및-기존-pcm-전사-연결) |
| [PRO-55-I04](issues/PRO-55-I04-desktop-web-integration.md) | 데스크톱 로그인과 기존 웹 기록 runtime 통합 | heymoa-web | PRO-55-I01, PRO-55-I02, PRO-55-I03 | [APP-893](https://linear.app/minswon/issue/APP-893/데스크톱-로그인과-기존-웹-기록-runtime-통합) |
| [PRO-55-I05](issues/PRO-55-I05-recording-tray.md) | 메뉴 막대 녹음 상태와 창 종료 보호 구현 | heymoa-web | PRO-55-I04 | [APP-894](https://linear.app/minswon/issue/APP-894/메뉴-막대-녹음-상태와-창-종료-보호-구현) |
| [PRO-55-I06](issues/PRO-55-I06-desktop-release.md) | Mac Windows 설치 파일과 GitHub 다운로드 배포 구축 | heymoa-web | PRO-55-I04, PRO-55-I05 | [APP-895](https://linear.app/minswon/issue/APP-895/mac-windows-설치-파일과-github-다운로드-배포-구축) |
| [PRO-55-I07](issues/PRO-55-I07-desktop-acceptance.md) | 실제 회의 캡처와 배포 수용 검증 및 적대적 리뷰 | heymoa-web | PRO-55-I06 | [APP-896](https://linear.app/minswon/issue/APP-896/실제-회의-캡처와-배포-수용-검증-및-적대적-리뷰) |

## 우선순위

| 초안 | Linear priority | 근거 |
|---|---|---|
| PRO-55-I01 | 2 High | 모든 앱 구현의 보안·빌드 경계 선행 |
| PRO-55-I02 | 2 High | 신규 사용자의 로그인 진입을 차단하는 계약 |
| PRO-55-I03 | 2 High | 프로젝트 핵심 사용자 결과인 사운드 캡처 |
| PRO-55-I04 | 2 High | 실제 인증·캡처를 웹 제품 흐름에 연결 |
| PRO-55-I05 | 3 Medium | 종료 손실·상태 확인을 지원 |
| PRO-55-I06 | 3 Medium | 검증 가능한 설치·다운로드 제공 |
| PRO-55-I07 | 2 High | 완료 판단의 실제 OS·리뷰 증거 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-55-I02 | 기존 서버 OAuth·쿠키·redirect 규칙을 spec으로 확정 |
| PRO-55-I06 | 서명 인증서 없음: unsigned preview를 명시, 자동 업데이트 제한 |
| PRO-55-I07 | 실제 Windows 머신 확보 또는 미검증으로 보존 |

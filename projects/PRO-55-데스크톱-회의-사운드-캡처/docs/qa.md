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

웹 AGENTS/CLAUDE의 필수 검증과 실제 browser 경로를 수행합니다. bridge 보안·캡처 수명주기는 독립 리뷰와 적대적 리뷰를 받습니다. Windows 실제 머신이 없으면 빌드 검증만 기록하고 Q3~Q6의 Windows 실측은 미검증으로 남깁니다. force quit/crash 후 메모리 복구는 지원한다고 주장하지 않습니다.

실제 Windows 환경이 없으면 Q2 로그인, Q8 수명주기, Q10 설치·실행도 Windows 미검증입니다. CI의 compilation·unit test·installer 생성은 그 범위의 증거만 제공합니다. 수용 검증은 architecture.md의 OS·아키텍처 지원 기준별로 구분합니다.

## 운영 배포 후 수용 현황 — 2026-10-05

[rollout.md](rollout.md)의 서버·웹 배포는 완료했습니다. 운영 익명 session probe, 보호 API의 `401`, desktop start→authorize→Google 인증 화면의 HTTP 이동을 확인했습니다. 실제 Google 로그인 및 앱 복귀를 대신하는 결과로 판정하지 않습니다.

설치된 기존 앱과 웹 main `232ec5c`의 compiled desktop 모듈을 비교했습니다. `auth-policy.js`, `auth-session.js`, `auth.js`, `preload.js`를 포함한 12개 모듈은 byte 단위로 일치했습니다. `main.js`는 앱 메뉴 변경으로 일치하지 않아 기존 설치 앱을 최종 패키지와 같다고 주장하지 않습니다. 비교 근거는 `/Users/kms/.cache/heymoa-harness/pro-55-final-native-qa/auth-parity-232ec5c/module-comparison.json`이며 인증 비밀은 포함하지 않습니다.

| 수용 대상 | 현재 판정 | 남은 확인 |
|---|---|---|
| Q2 운영 로그인 | 미검증 | 사용자의 Google 인증 완료, native 복귀, 앱 session 확인 및 웹 기능 사용 |
| Q3~Q6 운영 캡처·종료 | 미검증 | 실제 입력별 PCM·전사, 권한 오류, 녹음 중 창 닫기와 앱 종료 보호 |
| Q8 운영 앱 수명주기 | 미검증 | 최종 설치 앱의 reload·시작 취소·종료 정리 |
| Q10 최종 패키지·아이콘 | 미검증 | full-bleed 앱 아이콘과 설치 파일·Dock·설치 실행, Composer EULA 승인 |
| Q10 공개 다운로드·Homebrew | 미게시 | 최종 검증 파일·checksum·배포 안내를 확인한 뒤 Release와 cask 게시 |

현재 컴퓨터 도구는 앱을 읽는 데까지만 사용할 수 있어 직접 사용자 로그인 결과를 기다립니다. 실제 Windows 환경도 제공되지 않았으므로 기존 CI 설치 파일 생성 결과를 Windows 로그인·실행·캡처 수용으로 확대하지 않습니다. Linear 이슈는 `In Progress`를 유지합니다.

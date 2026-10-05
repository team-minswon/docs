# 데스크톱 녹음 소비 코드 통합 검증

초기 검증 source는 `fa52412`다. 아래 초기 테스트 수치는 해당 source의 증거이며 최신 배포 상태는 [QA](../../../docs/qa.md)의 최신 통합 절에서 확인한다. heymoa-web은 원격 작업 브랜치·PR 없이 기능 브랜치를 로컬 squash한 뒤 검증된 dev/main을 push하여 Vercel 자동 배포한다. docs와 server는 별도 저장소다.

## 구현

- 일반 웹은 기존 BrowserRealtimeSession과 마이크 입력을 유지한다. Electron에서는 같은 컨트롤러에 native microphone + system audio 입력을 주입한다.
- 권한 요청의 첫 await 전에 beginCapture를 호출해 preload의 user gesture 검증을 유지한다. capability와 실제 획득을 함께 확인하고 지원하지 않는 버전은 입력을 해제한 뒤 오류로 반환한다. 구형 앱에서 browser getUserMedia로 대체하지 않는다.
- native capture 오류는 사용자에게 마지막 소리 손실 가능성을 알리고 기존 stop/drain으로 서버 세션을 종료한다. 서버 completed 이후에도 손실 안내를 보존한다.
- DesktopRecordingControls는 phase, startedAt, pendingMs, microphone, systemAudio만 main으로 전달한다. note/workspace/session ID와 제목은 native summary에 포함하지 않는다.
- 메뉴의 show-current는 웹이 소유한 현재 workspace/note로 client router 이동한다. stop은 기존 provider stop을 호출한다. 구독은 unmount 시 해제한다.
- failed여도 pendingMs는 그대로 보고한다. 오류 보고가 실패하면 main이 기존 unknown/unsafe 상태를 유지하며 안전한 종료로 추정하지 않는다.

## 확인한 증거

- scoped runtime/capture/provider 3파일 77개 테스트 통과.
- summary·failed pending 보존·행동 연결·unsubscribe 2개 회귀 테스트 통과.
- 전체 웹 테스트: 152파일 2049개 통과.
- 전체 lint, typecheck, production build 통과.
- 인증과 캡처를 합친 desktop 빌드 및 native 테스트 45개 통과.
- 전체 E2E 81개 통과. 로컬 PRO 기준 codex 독립 리뷰는 구체적인 재현 결함을 찾지 못했다. OS 프로토콜 복귀와 cookie 공유는 정적 리뷰 검증 범위 밖이다.
- unsigned Mac arm64 package 생성 및 ASAR allowlist 검증 통과. app.asar 70,913 bytes. 기본 아이콘이며 APP-895 최종 아이콘/설치 파일 증거와 구분한다.

## 아직 남은 검증

- APP-894 native tray/quit 소비자 통합·회귀 검증과 Mac 정상 Quit은 확인했다. 실제 녹음·미전송 상태의 종료 수용은 별도로 확인한다.
- 실제 Mac 마이크 말소리와 최종 패키지의 system audio, Windows/Intel Mac 실행.
- Mac ARM production Google 로그인→앱 워크스페이스·계정 표시, 재설치·재실행의 세션 유지를 확인했다. 외부 연동 provider와 Windows protocol 왕복은 미검증이다.
- 운영 웹 소비자는 main/dev `366e80b`와 production Vercel READY로 반영됐다. packaged 앱이 같은 운영 URL을 사용해도 열린 문서는 재탐색 전 이전 번들일 수 있다. 실제 마이크·전사·지원 OS 수용과 공개 출시는 별도다.
- 설치 파일·다운로드·Homebrew 및 최종 배포는 APP-895/896 수용 조건으로 따로 확인한다.

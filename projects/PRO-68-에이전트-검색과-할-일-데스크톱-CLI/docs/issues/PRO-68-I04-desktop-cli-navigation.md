---
draftId: PRO-68-I04
title: heymoa CLI — Desktop 함께 설치 · 위임 토큰 로그인 · 에이전트 요청 화면 이동
repository: heymoa-web
dependsOn: [PRO-68-I02]
---

# PRO-68-I04 — heymoa CLI — Desktop 함께 설치 · 위임 토큰 로그인 · 에이전트 요청 화면 이동

갱신: 2026-11-09

> **현재 범위에서 제외한 원안입니다.** 사용자 결정으로 Desktop CLI와 에이전트 요청에 따른 Desktop 직접 화면 이동은 PRO-68에서 제외했습니다. 아래 내용은 PRO-68-I04·APP-1370의 원안을 보존하며, 현재 구현 약속이나 프로젝트 완료 기준으로 사용하지 않습니다. 현재 범위는 [PRD의 제외 범위](../../prd.md#안-하는-것)를 따르고, MCP `open_screen`의 기존 웹 주소 반환은 유지합니다.

## 배경

터미널의 에이전트는 HeyMoa Desktop을 조작하지 못한다. Desktop의 `app.heymoa:` 프로토콜은 로그인·연동 콜백만 받고(`auth-policy.ts`의 `nativeCallback`) 나머지 주소는 버린다. 단일 인스턴스 잠금과 `second-instance` 처리가 있어 실행과 앞으로 가져오기는 되지만, 특정 화면으로 이동하는 경로는 없다. 패키지에 명령줄 도구가 없고 Homebrew cask에도 `binary` 항목이 없다.

녹음은 이미 사람만 시작할 수 있다. preload가 사용자 제스처를 검사하고 main 프로세스가 한 번 더 막으므로, 화면을 이동해도 녹음은 시작되지 않는다.

이 이슈가 끝나면 Desktop을 설치하고 로그인한 사용자의 에이전트가 `heymoa` 명령으로 검색·읽기·할 일 변경을 하고, Desktop 창을 필요한 화면으로 연다.

## 하는 것

- [ ] **화면 이동 경로**: `app.heymoa:` 아래에 화면 열기 경로를 더한다. `open_screen`의 화면(새 회의의 녹음 동의 화면, 진행 중 회의, 근거 발화, 회의 검토)만 받고, 허용 목록 밖의 경로·ID 형식·쿼리는 버린다. 실행 중(`open-url`, `second-instance`)과 처음 실행(`process.argv`) 모두에서 동작하고, 창이 만들어진 뒤 이동한다
- [ ] **웹으로 이동 전달**: 트레이의 `heymoa:open-note`처럼 preload 채널로 웹에 이동을 요청하고, 웹은 자기 라우터로 이동한다. 이동한 화면은 녹음을 시작하지 않는다
- [ ] **`heymoa` 명령**: 검색, 회의 요약·안건·전사 읽기, 할 일 목록·생성·변경, 화면 열기를 제공한다. 데이터 명령은 HeyMoa MCP(`/mcp`)의 같은 도구를 부르고, 사람이 읽는 출력과 `--json` 출력을 함께 지원한다. 화면 열기는 Desktop의 화면 이동 경로를 연다
- [ ] **로그인**: `heymoa login`은 Desktop의 로그인 세션으로 위임 토큰(`hm_`)을 받는다. 사용자가 워크스페이스와 할 일 변경 허용 여부를 고르고, 토큰은 OS 보안 저장소(macOS 키체인, Windows 자격 증명 관리자)에 둔다. CLI는 Desktop의 로그인 쿠키를 읽지 않는다. `heymoa logout`은 위임을 회수하고 토큰을 지운다
- [ ] **설치**: Desktop 패키지에 CLI를 넣는다. Homebrew cask에 `binary` 항목을 더하고, Windows 설치 프로그램은 실행 경로(PATH)에 등록한다
- [ ] **안내 문서**: `apps/desktop/docs/release.md`와 Desktop README에 CLI 설치·로그인·명령을 적는다

## 안 하는 것

- 녹음 시작·중지 명령. 에이전트 요청으로 오디오 수집을 시작하지 않는다는 결정을 따른다
- Desktop 없이 따로 배포하는 CLI. Desktop이 없으면 기존 MCP 연결을 쓴다
- 로컬 HTTP 서버나 named pipe 같은 새 로컬 통로. 화면 이동은 OS가 Desktop에 넘겨주는 프로토콜 주소로만 받는다

## 완료 기준

- [ ] Desktop이 꺼져 있을 때 `heymoa open review <meetingId>`를 실행하면 Desktop이 켜지고 그 회의의 검토 화면이 열린다. 켜져 있으면 창이 앞으로 나와 이동한다
- [ ] `heymoa open new-meeting --project <projectId>`로 녹음 동의 화면이 열린다. 사용자가 시작을 누르기 전에는 마이크·시스템 오디오가 수집되지 않고, 화면을 닫으면 빈 회의가 남지 않는다
- [ ] 허용 목록 밖의 `app.heymoa:` 주소(다른 도메인, 모르는 화면, 잘못된 ID 형식)는 아무 동작도 일으키지 않는다
- [ ] Desktop에 로그인한 상태에서 `heymoa login`을 한 번 하면 토큰 입력 없이 `heymoa search "<질문>"`과 `heymoa tasks create ...`가 동작한다. 할 일 변경을 허용하지 않고 로그인했으면 변경 명령이 거부된다
- [ ] 웹 설정의 연결 목록에서 CLI 연결을 회수하면 다음 `heymoa` 명령부터 인증 오류와 다시 로그인하라는 안내가 나온다
- [ ] Homebrew cask로 설치하면 새 터미널에서 `heymoa --help`가 실행된다
- [ ] `pnpm desktop:typecheck`, `pnpm desktop:test`, `pnpm desktop:build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
- 선행 PRD: `projects/PRO-55-데스크톱-회의-사운드-캡처/prd.md`

## 위험과 열린 질문

- CLI를 Desktop의 Electron 런타임으로 실행할지, 단일 실행 파일로 따로 빌드할지 spec에서 정한다. 어느 쪽이냐에 따라 서명·공증 범위가 달라진다.
- Desktop이 꺼져 있을 때 읽기·검색 명령이 동작해야 하는지, Windows를 같은 시점에 출시하는지는 PRD 열린 결정으로 남아 있다.
- 같은 컴퓨터의 다른 프로그램도 `app.heymoa:` 주소를 열 수 있다. 화면 이동만 받고 상태를 바꾸지 않으므로 피해는 원치 않는 창 이동에 그친다. 다만 허용 목록을 넘는 값이 웹 라우터에 닿지 않는지 테스트로 확인한다.

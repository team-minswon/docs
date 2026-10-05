# 데스크톱 인증과 웹 기록 연결

갱신: 2026-10-06

**마감 범위**: 사용자 요청으로 인증·웹 기록 통합 구현, 자동 회귀와 실제 Mac 로그인·화면 관찰을 기준으로 마감한다. 전체 외부 연동 및 핵심 기능의 미실행 시나리오는 이번 완료 범위에서 제외하며 Windows 실기기 검증은 취소한다. [프로젝트 마감 범위와 증거](../../docs/qa.md#프로젝트-마감-범위-확정)를 따른다.

> 사용자가 시스템 브라우저로 로그인한 뒤 같은 웹 화면으로 돌아오고, 데스크톱의 두 오디오 입력을 기존 회의 기록 흐름에서 사용한다.

- 이슈: [APP-893](https://linear.app/minswon/issue/APP-893)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-web · heymoa-server
- 계약 변경: 서버 REST 변경은 APP-891 소유. 앱 로그인·연결 시작과 결과를 전달하는 최소 bridge API 추가
- 근거 계약·ADR: `contracts/README.md` · `contracts/server-web.md` · 프로젝트 `docs/contract.md` · `docs/security.md` · APP-891 spec · APP-892 spec
- 읽은 문서: docs `origin/docs/pro-55/specs @ b603361`, `origin/docs/app-891/desktop-auth-exchange @ b80e019`, `origin/docs/app-892/dual-audio-capture @ 3406c89`

## 문제

`GoogleLoginButton`은 Google OAuth 진입 주소로 현재 문서를 이동한다. 운영 웹에서는 서버가 쿠키를 설정하지만, 시스템 브라우저에서 만든 쿠키는 Electron의 영구 세션에 들어가지 않는다. `workspace-integrations-settings`도 브라우저 이동으로 연결 승인을 시작한다. 데스크톱은 원격 웹을 그대로 열기 때문에 앱 유무와 기능 지원 여부를 확인하지 않으면 기존 웹 동작을 잘못 선택한다.

녹음 runtime은 캡처 구현을 주입할 수 있다. 서버 전사·batcher·ACK를 복제할 필요는 없지만, 앱 입력 상태를 사용자와 메뉴 막대에 전달할 경로는 필요하다.

## 설계

### 인증의 책임

로그인 요청은 현재 사용자 동작과 승인한 main frame의 bridge 호출에서만 시작한다. main process가 랜덤 state와 PKCE verifier를 만들고 메모리에 보관한다. 고정된 서버 경로로 시작 요청을 보내며, 응답의 브라우저 진입 주소는 승인된 API origin·경로·query 형태를 검증한 뒤 OS 브라우저에서 연다. renderer가 서버 주소나 shell 실행 인자를 지정하지 않는다.

앱은 단일 인스턴스를 사용한다. macOS의 open-url과 Windows의 second-instance 및 초기 명령행에서 앱 callback만 읽는다. 소유 도메인의 역순을 사용하는 app.heymoa scheme과 승인한 host·path·query 중복·예상하지 않은 필드 및 pending state를 검증한다. callback을 받았다는 이유만으로 로그인 성공으로 표시하지 않는다. main process가 현재 앱의 Electron session HTTP 경로로 서버와 코드를 교환하고 HttpOnly 쿠키를 받은 뒤에만 성공을 전달한다. cookie 값을 읽어 renderer에 전달하거나 시스템 브라우저 저장소에서 복사하지 않는다.

Google의 OAuth client는 HTTPS 서버 callback으로 코드를 받는 기존 confidential web client다. Electron은 Google client secret을 보유하지 않고 HeyMoa의 로그인 중개 경로에 PKCE로 결합한다. Google에 앱 scheme을 redirect URI로 추가하지 않는다. 서버는 웹과 앱의 Google authorization request를 별도 state-bound HttpOnly cookie로 보관하여 두 로그인이 서로를 덮어쓰지 않게 한다. 변경 근거는 [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252.html), [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html), [Google 서버 OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [Google OAuth 정책](https://developers.google.com/identity/protocols/oauth2/policies)이다. 이 경로는 Google native OAuth를 직접 수행하는 방식과 구분한다.

renderer에는 pending·성공·취소·실패만 전달한다. 로그인 성공 뒤 기존 `/auth/callback` 화면과 `normalizeReturnTo`를 사용해 기존 계정·workspace 조회 및 session gate 초기화를 따른다. code·verifier·token은 웹 주소와 bridge 결과에 넣지 않는다. timeout·중복 시작·창 종료 때 pending verifier를 폐기한다. 같은 callback을 반복해도 성공 처리를 다시 하지 않는다. timeout과 기능 버전은 구현 코드의 정의를 정본으로 둔다.

연결 OAuth는 승인된 workspace와 provider만 받아 서버의 계정 결합 ticket으로 시작한다. 서버가 시스템 브라우저 계정과 앱 계정 일치를 확인한다. callback 결과를 받은 앱은 기존 연결 조회를 다시 수행하며, 실제 연결 상태를 확인하기 전 성공으로 표시하지 않는다. 서버가 실패를 반환하거나 상태가 맞지 않으면 새 연결 시작을 안내한다.

### 웹과 캡처 연결

브라우저에는 기존 Google 로그인과 마이크 녹음 경로를 유지한다. bridge가 있는 경우 capability의 버전과 로그인·캡처 지원 여부를 확인한다. 지원하지 않는 앱에서는 Google을 embedded 화면으로 보내거나 시스템 소리 없이 성공한 것처럼 처리하지 않고 앱 업데이트 또는 웹 사용 방법을 안내한다. 서버 렌더링은 window에 접근하지 않는다.

지원 앱에서는 APP-892의 AudioPort 구현을 기존 recording runtime에 주입한다. 로컬 전용 capture renderer만 mic·system stream을 보유하며 기존 PCM 생성기를 재사용한다. remote renderer의 media 권한은 거부하고, main을 통해 제한된 크기의 PCM과 입력 상태만 전달한다. 단일 미확인 packet과 ACK로 큐를 제한하며 영상·source 객체는 remote에 보내지 않는다. 웹의 batcher·전사 client는 기존 경로를 사용한다. 녹음 시작 전 마이크와 시스템 소리, 다른 앱 소리가 포함될 수 있다는 점을 안내한다. 입력별 상태와 오류를 표시하며 summary는 실제 runtime 상태에서 만들어 main process에 보낸다. 제목·전사·token을 summary에 넣지 않는다. 음량과 summary 갱신은 코드에서 정한 빈도로 제한하고 비활성 상태에서 타이머·입력을 유지하지 않는다.

### 배포와 검증

APP-891 서버 경로와 optional bridge를 이해하는 웹을 먼저 준비하고 앱을 배포한다. 로그인과 캡처 기능 지원은 별도로 판정한다. 실제 packaged 앱에서 브라우저 왕복과 인증된 기존 API 응답을 확인하고, 웹에서는 기존 로그인·refresh·logout·연결 OAuth를 회귀 검증한다. Windows protocol registration과 앱 복귀는 해당 OS에서 판정한다.

Vercel custom install의 기본 pnpm 선택에 의존하지 않는다. root packageManager의 exact version을 node 설치 helper가 실행하며 frozen lockfile과 Electron binary 다운로드 생략을 유지한다. 웹 빌드 명령·root는 기존 구성을 유지하고 실제 cloud deployment는 설치 파일 배포 수용 검증에서 확인한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| Electron 안에서 Google 로그인 또는 UA 위장 | 공급자의 embedded user-agent 정책과 충돌하며 기존 계정 경계를 흐린다 |
| OS 브라우저 쿠키 복사 | 장기 인증정보를 앱이 가져오게 되고 브라우저별 저장소에 의존한다 |
| callback에 access token 전달 | URL과 다른 앱의 protocol 처리에 장기 인증정보가 노출된다 |
| 새 데스크톱용 웹 UI와 전사 client | 웹 기능을 두 번 배포·유지하며 ACK와 녹음 상태가 갈라진다 |
| 앱이 있으면 무조건 새로운 기능 선택 | 구버전 앱의 bridge에서 웹 기능이 깨지고 실제 입력 상태를 숨긴다 |

## 범위 밖

서버 ticket·code의 원자적 소비와 권한 검증은 APP-891, 입력 grant와 PCM 믹싱은 APP-892가 소유한다. 메뉴·창 종료 보호는 APP-894, 아이콘·다운로드·설치와 업데이트는 APP-895, 실제 회의와 OS별 종합 검증은 APP-896이다. 기존 서버 전사 프로토콜과 refresh 회전 정책을 바꾸지 않는다.

## 실패와 되돌리기

브라우저 열기 실패·사용자 취소·잘못된 callback·만료·서버 교환 실패는 pending을 종료하고 재시도 동작을 보여 준다. 세션이 만들어진 뒤 renderer가 이동에 실패하면 기존 API로 인증 상태를 다시 확인한다. 성공을 반복해 세션을 불필요하게 만들지 않는다. 연동 완료 후 상태 조회 실패는 실패한 조회로 표시하고 성공으로 추정하지 않는다.

app callback은 승인된 pending 요청에만 영향을 준다. 외부 URL이나 다른 state는 제품 화면·녹음을 이동시키지 않는다. 개발 URL은 unpackaged loopback으로 한정하고 packaged 앱은 운영 설정을 사용한다. 서버·웹을 먼저 되돌릴 경우 앱 전용 진입만 명확한 오류로 끝나며 브라우저 마이크 경로를 보존한다. 발급한 세션과 저장한 연결은 기존 logout·disconnect로 폐기할 수 있다.

사용자의 전체 구현·검증 지시는 기존 계정과 웹을 재사용하며 단계별 실패를 안내하는 범위에서 자율 진행을 승인했다.

## 열린 질문

- [ ] Electron session의 교환 응답 쿠키가 packaged 앱의 기존 API fetch에 사용되는지 실제 로그인으로 확인한다.
- [ ] macOS와 Windows에서 기본 브라우저의 앱 callback이 단일 앱 인스턴스로 전달되는지 실제 설치본에서 확인한다.
- [ ] APP-892의 실제 두 입력 출력이 기존 runtime까지 도달하는지 packaged 앱과 회의 시나리오로 확인한다.

## 성공 기준

- [ ] 새 앱에서 시스템 브라우저 로그인 후 기존 사용자·workspace API가 인증된 응답을 반환한다.
- [ ] 잘못된 state·중복 query·알 수 없는 callback·취소·만료가 세션을 발급하거나 제품 화면을 이동시키지 않는다.
- [ ] 브라우저의 기존 로그인·refresh·logout과 provider 연결 동작이 유지된다.
- [ ] 다른 브라우저 계정의 연결은 저장되지 않고 승인한 앱 workspace의 실제 상태만 표시한다.
- [ ] bridge 없는 브라우저와 구버전 앱의 동작을 구분해 마이크 회귀와 오해 없는 업데이트 안내를 확인한다.
- [ ] 데스크톱의 두 입력 상태가 실제 runtime 및 summary와 일치하고 비활성 상태에서 캡처 자원이 해제된다.

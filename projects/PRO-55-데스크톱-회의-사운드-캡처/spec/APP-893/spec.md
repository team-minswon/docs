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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-893/데스크톱-앱에서-로그인외부-연동회의-녹음-사용하기-웹)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

bridge가 있어도 웹 provider가 기존 캡처를 선택하면 시스템 소리가 전사로 들어가지 않으며 인증 session도 별도로 이어야 합니다.

## 하는 것

- [X] 브라우저 로그인 진입·callback 및 일회용 교환을 Electron session에 연결합니다.
- [X] 기존 recording runtime에 데스크톱 캡처를 주입하고 source 안내·입력 상태를 노출합니다.
- 이번 마감 범위 제외 — 미검증·미측정: OAuth 연동 왕복·기존 제품 navigation·bridge 버전 호환을 검증합니다.

## 안 하는 것

임의 브라우저 쿠키 가져오기·UA 위장·전사 client 복제는 하지 않습니다.

## 완료 기준

- [X] 새 앱 설치 후 시스템 브라우저 로그인→앱 API 인증 성공
- [X] 설치 Mac 앱의 중지된 테스트 노트에서 전사·정보·타임라인 7개 표시 확인 (2026-10-06)
- 이번 마감 범위 제외 — 미검증·미측정: 웹 핵심 기능·회의 기록·새 채팅 실행·설정 전체 흐름 유지
- [X] bridge 없는 브라우저·구버전 앱에서 이해할 수 있는 fallback/업데이트 안내

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: <issue id="9d3037da-0c3a-4186-bd85-a841f474ad9c" href="https://linear.app/minswon/issue/APP-890/웹-루트를-유지하는-electron-workspace와-보안-경계-구축">APP-890</issue>, <issue id="d0cd4c3a-e408-46c4-a536-c2ca1e16f8d0" href="https://linear.app/minswon/issue/APP-891/시스템-브라우저-로그인과-데스크톱-일회용-세션-교환-구현">APP-891</issue>, <issue id="488650e9-b164-464e-8012-0b6ae7eb3102" href="https://linear.app/minswon/issue/APP-892/마이크와-시스템-소리-캡처-및-기존-pcm-전사-연결">APP-892</issue>

Source: PRO-55-I04 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I04-desktop-web-integration.md @ f5002a4

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 브라우저 로그인 교환·웹 기록 runtime 연결, 실제 Mac 로그인·세션 유지와 전사·정보·타임라인 표시를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.
```

### Linear 댓글 원문

#### 댓글 b934a3d7-df95-424f-9a81-e9dfec28efd6

```json
{
  "id": "b934a3d7-df95-424f-9a81-e9dfec28efd6",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:41.521Z",
  "updatedAt": "2026-10-05T22:44:41.492Z",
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
- 브라우저 로그인 교환·웹 기록 runtime 연결, 실제 Mac 로그인·세션 유지와 전사·정보·타임라인 표시를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 697e119c-f7b4-4bdb-ba72-ef4044cd229a

```json
{
  "id": "697e119c-f7b4-4bdb-ba72-ef4044cd229a",
  "attachments": [],
  "createdAt": "2026-10-05T22:28:25.543Z",
  "updatedAt": "2026-10-05T22:28:25.511Z",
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
앞선 운영 스모크 중단 사유를 정정합니다. ‘로그인 세션 없음’은 당시 Codex 인앱 브라우저의 heymoa.app에서 로그인 화면이 보였다는 제한된 관찰입니다. 사용자의 전체 로그인 상태를 뜻하지 않습니다.

2026-10-06 재확인: CUA Playwright DOM/locator API로 기존 Chrome heymoa.app의 로그인된 워크스페이스와 계정 메뉴를 확인했습니다. 사용자가 새로 로그인한 인앱 브라우저 env-001.realillust.com도 계정 메뉴와 워크스페이스가 보입니다. 같은 인앱 브라우저의 heymoa.app은 로그인 화면을 보여, 브라우저 및 도메인별 인증 상태가 구분됩니다.

요청된 heymoa / 통합 / 운영검증 노트는 확인한 환경에서 찾지 못했습니다. 인앱 env-001 계정은 프로젝트가 없고, Chrome 운영 계정의 워크스페이스 선택지에도 heymoa가 없습니다. 다른 회의 노트를 대신 열거나 새 데이터·녹음·로그인 변경을 하지 않았습니다. 따라서 지정 노트의 스모크는 미실행이며, 인증 결함이나 Playwright 실패로 판정하지 않습니다. 이번 확인은 CUA의 Playwright API를 통한 수동 스모크 관찰로, Playwright Test 전체 테스트 실행과 구분합니다.
```

#### 댓글 49f1c866-2335-49b6-b7f7-5e6a78a61737

```json
{
  "id": "49f1c866-2335-49b6-b7f7-5e6a78a61737",
  "attachments": [],
  "createdAt": "2026-10-05T22:22:38.539Z",
  "updatedAt": "2026-10-05T22:22:38.505Z",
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
사용자가 지정한 `heymoa / 통합 / 운영검증`의 노트 하나로 운영 Playwright 스모크를 시도했습니다. 현재 테스트 브라우저는 익명 세션이어서 지정 노트에 접근하지 못했습니다. 추가 로그인 절차나 제품 데이터 변경 없이 임시 탭을 닫고, 사용자의 '아니면 다 끝내자' 지시에 따라 추가 검증을 종료했습니다. 해당 노트의 제품 흐름 검증을 통과로 기록하지 않으며 기존 실제 수용 항목은 In Progress로 유지합니다.
```

#### 댓글 e3caf816-6a22-4b9f-8e6d-b3ee245ff20a

```json
{
  "id": "e3caf816-6a22-4b9f-8e6d-b3ee245ff20a",
  "attachments": [],
  "createdAt": "2026-10-05T16:14:12.298Z",
  "updatedAt": "2026-10-05T16:14:12.258Z",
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
완료 증거가 있는 항목을 부분 체크했습니다. Mac 새 설치 로그인→운영 API 인증, 온보딩 뒤 쿠키 유지와 데스크톱 캡처 연결·실제 전사/메뉴바 항목 관측, optional/구형 bridge fallback 회귀는 확인했습니다. 외부 제공자 연동 전체 왕복과 웹 핵심 채팅·설정의 실제 데스크톱 수용을 전부 실행한 것으로 표시하지 않아 In Progress 유지합니다. 웹 전체2,090/E2E87·native105·통합 리뷰·Vercel main READY(497c8d9), 설계 및 접근 한계는 docs/pro-55/specs @316206b 요청대조표/runtime/qa에 기록했습니다.
```

#### 댓글 fc945004-72f9-407e-a266-7c9d883a8f83

```json
{
  "id": "fc945004-72f9-407e-a266-7c9d883a8f83",
  "attachments": [],
  "createdAt": "2026-10-05T08:49:19.387Z",
  "updatedAt": "2026-10-05T08:49:19.211Z",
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
사용자 실측 제보: 데스크톱에서 로그인 → 시스템 브라우저 웹 로그인 완료 후 앱으로 복귀하지 않음.

원인 확인: packaged applicationUrl은 https://heymoa.app 고정. 현재 origin/main의 GoogleLoginButton에는 desktopAuthBridge.beginLogin 분기가 없고 일반 /v1/auth/oauth2/authorize/google 경로로 이동함. 데스크톱 대응 웹은 dev a5f355e에만 반영되어 Preview 배포이며 운영 main과 데스크톱 인증 서버는 아직 반영 전. 따라서 현재 설치 앱의 운영 로그인 E2E는 완료로 볼 수 없음.

운영 서버 APP891/APP901와 웹 APP893/APP902 반영을 맞추고 실제 시스템 브라우저 → app.heymoa:/auth/callback → 일회용 코드 교환 → 앱 사용자 세션까지 검증 후 완료 처리. 일반 웹 인증 및 MCP 기존 동작도 회귀 확인.
```

#### 댓글 db444ada-39c4-4f06-a165-5ead33a4abe1

```json
{
  "id": "db444ada-39c4-4f06-a165-5ead33a4abe1",
  "attachments": [],
  "createdAt": "2026-10-05T08:09:55.820Z",
  "updatedAt": "2026-10-05T08:09:55.800Z",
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
통합 갱신: docs PRO f1ba412를 먼저 반영하고 heymoa-web 로컬 PRO(pro-55/desktop-audio)에 798cc70으로 squash했습니다. source fa52412와 target의 tree SHA가 동일하고 target clean입니다.

최종 검증: 웹 2049개 테스트, E2E 81개, native 45개, lint/typecheck/build, unsigned Mac arm64 ASAR allowlist(70,913 bytes) 통과. codex 독립 리뷰에서 구체적 재현 결함은 발견되지 않았습니다. 실제 OS 프로토콜 복귀/쿠키 공유/운영 인증은 미검증이므로 In Progress 유지합니다.

원격 웹은 main/dev만 존재하고 둘 다 기존 a27ae43입니다. 웹 브랜치 push/remote PR는 수행하지 않았습니다. APP894 native 통합 및 실제 운영 웹 호환 검증이 다음 단계입니다.
```

#### 댓글 cabc7bea-be7d-403d-810c-fea9cf9f0e53

```json
{
  "id": "cabc7bea-be7d-403d-810c-fea9cf9f0e53",
  "attachments": [],
  "createdAt": "2026-10-05T08:06:52.144Z",
  "updatedAt": "2026-10-05T08:06:52.122Z",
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
최신 로컬 구현 fa52412까지 검증: 웹 전체 152파일 2049개 테스트 통과, lint/typecheck/production build 통과. 웹 녹음 summary reporter와 show-current/stop 소비자도 연결했으며 metadata-only·failed pending 보존·기존 stop·client router 이동·unsubscribe 2개 회귀 테스트 통과했습니다.

현재 기존 전체 E2E와 로컬 PRO 기준 codex 독립 리뷰를 실행 중입니다. APP894의 통합 blocker 소비자 부재는 코드상 연결했으나 실제 운영 웹 배포·OS 통합 검증이 남아 있어 완료로 표시하지 않습니다. remote push/PR 없음.
```

#### 댓글 f7c66233-32ab-4155-becf-be5e13c4bd63

```json
{
  "id": "f7c66233-32ab-4155-becf-be5e13c4bd63",
  "attachments": [],
  "createdAt": "2026-10-05T08:03:41.381Z",
  "updatedAt": "2026-10-05T08:03:41.355Z",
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
추가 gate: 웹 typecheck 및 변경 범위 ESLint 통과, 인증+캡처가 합쳐진 native 빌드/테스트 45개 통과했습니다. runtime 연결과 자동 stop/drain 수정은 로컬 브랜치에 커밋했습니다. 원격 push/PR는 수행하지 않았습니다.

APP894 통합용 summary/action 연결과 전체 웹·E2E 및 실제 OS 검증이 남아 있습니다. In Progress 유지.
```

#### 댓글 07373994-e997-406f-9c0f-d5469f7c8227

```json
{
  "id": "07373994-e997-406f-9c0f-d5469f7c8227",
  "attachments": [],
  "createdAt": "2026-10-05T08:03:11.077Z",
  "updatedAt": "2026-10-05T08:03:11.052Z",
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
검증 갱신: native recording runtime 연결과 캡처 실패 자동 stop/drain 처리의 scoped 테스트 3파일 77개 통과했습니다.

새 회귀 조건: capability 응답이 늦어도 beginCapture가 클릭 gesture 안에서 즉시 호출됨, 지원하지 않는 capture contract에서는 획득한 native 입력 해제, 오래된 앱에서는 browser getUserMedia로 자동 대체하지 않고 오류 반환, fatal capture 오류는 controller.stop을 1번 호출해 completed를 수신하되 마지막 소리 손실 안내를 유지합니다.

최종 전체 gate 및 APP894 summary/action 통합 전이라 In Progress 유지합니다.
```

#### 댓글 156b483c-c940-44e6-9fed-14f7bf473ef5

```json
{
  "id": "156b483c-c940-44e6-9fed-14f7bf473ef5",
  "attachments": [],
  "createdAt": "2026-10-05T08:02:20.804Z",
  "updatedAt": "2026-10-05T08:02:20.768Z",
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
진행 갱신: 로컬 APP-893을 캡처가 통합된 로컬 pro-55/desktop-audio(9bab9e8) 위로 rebase 완료했습니다. 충돌에서 인증·캡처 IPC와 패키지 allowlist를 모두 유지했습니다.

현재 BrowserRealtimeSession의 audio 주입 경로에 native microphone+system capture를 연결했고, 캡처 오류 시 기존 stop/drain 경로로 서버 세션도 종료하도록 구현 중입니다. 아직 이 변경의 테스트·최종 검증 전이므로 완료로 표시하지 않습니다.

APP-894 통합 의존: 웹의 recording summary reporter와 show-current/stop action listener 연결 후 메뉴 막대/종료 기능을 검증합니다. web push·remote PR 없이 로컬 squash만 사용합니다.
```

#### 댓글 ec67bc30-53d7-416b-a9a1-a718850350c9

```json
{
  "id": "ec67bc30-53d7-416b-a9a1-a718850350c9",
  "attachments": [],
  "createdAt": "2026-10-05T07:55:05.004Z",
  "updatedAt": "2026-10-05T07:55:04.914Z",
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
공통 타입 패키지 PRO d6a70f7 위로 인증 브랜치를 rebase하고 웹/native 인증 중복 타입을 @heymoa/desktop-contracts type-only import로 정리했습니다. 코드 feature commit f711143 + 후속 컴퓨터소리 상태 안내 commit으로 진행 중입니다. 녹음 context에 systemAudio 상태를 연결하고 마이크가 live여도 시스템 입력이 끊기면 누락을 표시합니다. 캡처 종료 손실 오류는 서버 녹음 완료 뒤에도 화면 오류에서 지우지 않고, disconnect에서 입력 상태를 초기화합니다. 관련 4파일94tests, 새 상태·손실 회귀 포함2파일80tests, typecheck/scopedlint 통과.

APP892 capture implementation은 전체2032tests/lint/typecheck/build/81E2E 통과 후 Codex리뷰·최종패키징 관문 진행 중입니다. 아직 native factory를 최종PRO에 합쳐 전체 runtime/실기기E2E로 확인하는 단계가 남아 있어 완료 처리하지 않습니다.
```

#### 댓글 bc86d3a4-efbc-4bbd-9597-52ffc2d428d3

```json
{
  "id": "bc86d3a4-efbc-4bbd-9597-52ffc2d428d3",
  "attachments": [],
  "createdAt": "2026-10-05T07:46:14.861Z",
  "updatedAt": "2026-10-05T07:46:14.807Z",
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
사용자 요청으로 server/web/capture 테스트 품질 병렬 감사 진행 중입니다. Electron 인증은 deadline Clock 주입과 가짜 예약 타이머로 실제 대기 없이 hung start abort/slot 해제/늦은 응답 무시를 검증했습니다. 기한을 넘긴 시작 응답이 타이머 지연 중 브라우저를 열던 결함을 새 회귀 테스트의 수정 전 실패로 확인하고 launch deadline 검사를 추가했습니다. 늦은 exchange 완료도 성공으로 반환하지 않습니다. 외부 취소 navigation의 auth 보존 회귀 포함 desktop31 tests/build 통과.

문서: docs/app-893/desktop-web-runtime@e8a53a6의 docs/test-quality-audit.md. 모의 HTTP 옵션 검증과 실제 Chromium cookie/provider 왕복은 구분합니다. 웹 담당자는 ordinary-browser/native rejection 재시도 및 외부 연동 native분기 누락을 보강 중이고, 서버 담당자는 PKCE 독립 기대값·동시 exchange barrier·cookie jar 적용을 개선 중입니다. 전체 통합/실기기 관문은 아직 남아 있습니다.
```

#### 댓글 df9d8ca2-5800-4eee-9c70-abbcd5aa60a8

```json
{
  "id": "df9d8ca2-5800-4eee-9c70-abbcd5aa60a8",
  "attachments": [],
  "createdAt": "2026-10-05T07:42:13.639Z",
  "updatedAt": "2026-10-05T07:42:13.592Z",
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
APP-891 생성 계약(docs e9070f6)에서 public mirror를 동기화하고 Orval 재생성했습니다. 내부 경로·미사용 내부 스키마를 제외하며 public 67 paths/88 schemas. 기존 API의 의미 변화는 회의 검토 topicOrdinal/확정 검토 오류 예제 업데이트뿐이고 endpoint 삭제/기존 스키마 의미 변경 없음. 형식만 바뀌는 대량 diff를 줄여 mirror diff는 +323/-8입니다. OpenAPI 계약+Google 로그인 버튼 25 tests 통과, single-slash app.heymoa:/ callback 보정 뒤 desktop 27 tests 통과. 전체 통합 체크와 운영 브라우저↔Electron 쿠키 E2E는 남아 있습니다.
```

#### 댓글 2f033c9f-1e6a-47ea-8dba-6fc548d4db8d

```json
{
  "id": "2f033c9f-1e6a-47ea-8dba-6fc548d4db8d",
  "attachments": [],
  "createdAt": "2026-10-05T07:31:42.090Z",
  "updatedAt": "2026-10-05T07:31:42.058Z",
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
③ 공식 인증 자료와 사용자 요청 대조를 반영했습니다.

RFC 8252·9700, Google OAuth 정책·서버 OAuth 가이드와 Electron session 문서를 확인했습니다. Google client secret은 기존 서버만 보유하고, 앱은 시스템 브라우저 승인 후 main 전용 PKCE·state로 HeyMoa 일회용 코드를 교환합니다. prerelease 앱 callback scheme은 소유 도메인 역순 app.heymoa로 보강하며 Google HTTPS callback 설정은 유지합니다.

APP-892 영상 격리 설계에 맞춰 local capture renderer→bounded PCM→기존 recording runtime으로 spec을 수정했습니다. 사용자 질문·요청 전체 대조 기록도 추가했습니다. 각 항목의 문서/이슈/증거와 실제 OS·운영 검증이 남은 부분을 구분합니다.

Docs checkpoint: f4aea26 · [사용자 요청 대조](https://github.com/team-minswon/docs/blob/f4aea26/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-893/docs/user-request-audit.md)

MCP는 기존 /mcp 전용 Bearer 체인과 exact desktop 경로가 겹치지 않고 MCP 코드 변경이 없음을 확인했습니다. 최종 전체 suite의 MCP 결과는 서버 검증 완료 시 추가 확인합니다.
```

#### 댓글 4e25888d-d950-4d2e-843a-5b2834d0399b

```json
{
  "id": "4e25888d-d950-4d2e-843a-5b2834d0399b",
  "attachments": [],
  "createdAt": "2026-10-05T07:25:10.062Z",
  "updatedAt": "2026-10-05T07:25:10.033Z",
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
③ 운영 영향 리뷰 반영: Vercel custom install command가 pnpm 6을 선택하면 lockfile v9 frozen install이 실패하는 경로를 재현했습니다. root packageManager를 pnpm@10.30.1로 고정하고 node 설치 helper가 versioned npx로 설치하도록 변경했습니다. Electron binary 다운로드 생략은 유지하며, 실제 helper 실행에서 frozen install 성공을 확인했습니다. 이 변경은 운영 인증·웹 runtime 통합의 빌드 회귀 방지에 포함합니다. 실제 Vercel 배포 검증은 APP-895/896에서 진행합니다.
```

#### 댓글 e6886d07-1b72-42d5-97cb-d7af59b9bd60

```json
{
  "id": "e6886d07-1b72-42d5-97cb-d7af59b9bd60",
  "attachments": [],
  "createdAt": "2026-10-05T07:17:23.075Z",
  "updatedAt": "2026-10-05T07:17:23.036Z",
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

전용 worktree와 `feat/app-893/desktop-web-runtime` 브랜치에서 앱 인증 broker부터 구현하겠습니다.
APP-891 서버 계약을 사용해 main process에서 PKCE·callback·쿠키 교환을 처리하고 기존 웹 로그인 화면을 연결합니다.
APP-892가 반영되면 캡처 capability와 recording runtime을 통합한 뒤 실제 앱 로그인·오디오와 전체 웹 회귀를 검증하겠습니다.
계획: `docs/issues/APP-893-desktop-web-runtime/plan.md` · spec `641dd92`.
```

#### 댓글 798c7978-eb53-485e-aed8-68276e28383e

```json
{
  "id": "798c7978-eb53-485e-aed8-68276e28383e",
  "attachments": [],
  "createdAt": "2026-10-05T07:15:59.900Z",
  "updatedAt": "2026-10-05T07:15:59.822Z",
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

main process가 state·PKCE verifier를 보관하고 시스템 브라우저를 엽니다. 승인한 앱 callback과 pending 요청이 일치할 때 Electron session의 HTTP 경로로 일회용 코드를 교환하며, renderer에는 결과만 전달합니다. 기존 `/auth/callback`과 returnTo 검증을 재사용해 계정·workspace 조회를 연결합니다.

연결 OAuth는 앱 계정·workspace에 결합한 APP-891 ticket을 사용하고 실제 연결 상태를 다시 조회합니다. 지원 앱의 APP-892 캡처를 기존 runtime에 주입하며, 브라우저와 구버전 앱의 capability를 구분합니다. 서버·캡처 구현을 통합한 뒤 packaged 앱에서 실제 로그인·두 입력·API를 검증하겠습니다.

Spec: docs `docs/app-893/desktop-web-runtime` @ `641dd92` · `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-893/spec.md`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-893",
  "uuid": "2161846b-78b7-4286-b0c6-f60553ca4b81",
  "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-893/데스크톱-앱에서-로그인외부-연동회의-녹음-사용하기-웹",
  "gitBranchName": "feature/app-893-데스크톱-앱에서-로그인외부-연동회의-녹음-사용하기",
  "createdAt": "2026-10-05T06:55:59.630Z",
  "updatedAt": "2026-10-12T07:41:54.138Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T22:44:39.392Z",
  "startedAt": "2026-10-05T07:16:04.561Z",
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
      "id": "5ebcf0d7-aa4b-49b0-ba09-ad06c5cf113e",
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
      "startedAt": "2026-10-05T06:55:59.630Z",
      "endedAt": "2026-10-05T07:09:43.260Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T07:09:43.260Z",
      "endedAt": "2026-10-05T07:16:04.578Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T07:16:04.578Z",
      "endedAt": "2026-10-05T22:44:39.626Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:39.626Z",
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
        "id": "APP-895",
        "title": "앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기"
      },
      {
        "id": "APP-894",
        "title": "메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      },
      {
        "id": "APP-892",
        "title": "마이크와 컴퓨터 소리를 함께 녹음해 전사하기"
      },
      {
        "id": "APP-891",
        "title": "브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-901",
        "title": "첫 방문과 만료 세션을 구분하는 인증 상태 API 제공"
      }
    ],
    "duplicateOf": null
  }
}
```

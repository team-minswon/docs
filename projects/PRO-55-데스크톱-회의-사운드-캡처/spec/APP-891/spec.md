# 데스크톱 브라우저 인증 교환

> 시스템 브라우저에서 인증한 사용자가 Electron의 독립 HTTP 세션으로 로그인하고, 같은 계정의 워크스페이스에 도구를 연결한다.

- 이슈: [APP-891](https://linear.app/minswon/issue/APP-891)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: 서버 Desktop 로그인과 integration 시작 ticket REST 경로 신설
- 근거 계약·ADR: `contracts/README.md` · `contracts/server-web.md` · 프로젝트 `docs/contract.md` · `docs/security.md`
- 읽은 문서: docs `origin/main @ ef538da`

## 문제

현재 Google OAuth 성공은 호출한 브라우저에 세션 쿠키를 설정한다. 외부 브라우저와 Electron은 쿠키를 공유하지 않는다. 기존 returnTo는 웹 상대경로만 허용한다. 연결 OAuth는 인증된 사용자와 ADMIN 권한을 확인하지만 Electron에서 발급한 쿠키를 외부 브라우저로 옮길 수 없다.

## 설계

Desktop 로그인 시작은 랜덤 state와 PKCE challenge를 받아 만료되는 DB flow를 생성한다. 외부 브라우저는 일회용 시작 ticket으로 Google OAuth를 시작한다. OAuth callback은 flow에 인증된 userId를 연결하고 일회용 exchange code를 소유 도메인 역순 private-use scheme인 `app.heymoa:/auth/callback`으로 전달한다. 연결 결과는 `app.heymoa:/integrations/callback`을 사용한다. Google에 등록하는 redirect는 기존 HTTPS 서버 callback을 유지한다. scheme 명명은 [RFC 8252 §7.1](https://www.rfc-editor.org/rfc/rfc8252#section-7.1)의 소유 도메인 역순 기준과 naming authority 없이 single slash를 사용하는 규칙을 따른다. 앱은 state와 verifier를 HTTP로 교환하며, 서버는 DB 행을 잠그고 state·challenge·만료를 검증한 뒤 한 번만 소비한다. 성공 응답은 기존 HttpOnly 쿠키 writer를 사용한다. code와 ticket은 원문을 DB에 저장하지 않는다. TTL은 DesktopAuthProperties가 정하고, PKCE 검증은 DesktopAuthHandler가 소유한다.

연결 ticket은 인증된 앱 사용자의 workspace·provider·state에 결합한다. 외부 브라우저에서 Google 인증을 다시 수행해 원래 사용자와 같은지를 검증하므로 브라우저의 기존 HeyMoa 쿠키에 의존하지 않는다. 일치한 경우 기존 연결 OAuth 시작을 사용하되 provider nonce 쿠키는 웹과 Desktop 채널로 분리한다. `DesktopBrowserAuthHandler.PROVIDER_NONCE_COOKIE_PREFIX`가 Desktop 쿠키 이름을 정한다. callback은 서명을 검증한 state의 Desktop namespace로 채널을 선택한 뒤 그 채널의 nonce만 검증·삭제한다. nonce가 없거나 다르면 다른 채널 쿠키로 대체하지 않고, Desktop DB flow를 소비하거나 일반 웹 연결을 완료하지 않는다. 같은 provider의 웹·Desktop 연동도 시작 및 callback 순서와 무관하게 각자 완료된다. 같은 채널에서 같은 provider를 반복 시작할 때는 기존대로 최신 nonce 하나가 유효하다. provider callback은 기존 token 교환·ADMIN 재검증·workspace lock을 유지하고 결과만 고정된 앱 callback으로 돌려준다. 서로 다른 사용자, ticket 재사용, 만료는 연결을 만들지 않는다.

OAuth request의 직렬화 attributes에 Desktop ticket을 저장하고 Google state가 일치할 때만 context를 읽는다. Spring이 요청 쿠키를 제거한 뒤에도 같은 요청 attribute로 context를 보존한다. 별도의 전역 Desktop ticket 쿠키는 사용하지 않는다. 웹과 Desktop OAuth authorization request는 각각 기존 `oauth2_auth_request`와 신규 `oauth2_desktop_auth_request` HttpOnly 쿠키에 저장해 서로 덮어쓰지 않는다. callback state와 일치하는 요청만 선택·제거하며, 위조·이전 state는 활성 요청을 지우지 않는다. 웹 returnTo 쿠키는 웹 OAuth 시작·완료에서만 다룬다. 따라서 웹과 Desktop 인증이 겹쳐도 각 callback이 독립적으로 완료된다. 웹↔웹 또는 Desktop↔Desktop의 같은 채널 안에서는 기존대로 최신 요청 하나가 유효하다. provider signed nonce에 Desktop namespace를 넣어 DB flow가 만료·소비·cleanup으로 사라져도 일반 웹 연결로 넘어가지 않는다. DB cleanup은 만료 인덱스를 사용하며 한 번에 500행을 처리한다. OAuth success handler가 기존 웹 flow와 Desktop flow를 구분한다. Desktop 인증은 session 발급 Handler를 공유하고 기존 웹 로그인·refresh 정책을 유지한다. 임의 redirect 입력은 받지 않는다. 사용자 입력 오류는 BaseException으로 매핑하고 code·verifier·ticket·token은 로그에 남기지 않는다. 서버 배포 뒤 앱이 경로를 사용한다.

공개 provider callback은 브라우저의 access 쿠키를 인증 근거로 삼지 않는다. CookieBearerTokenResolver는 실제로 지원하는 provider의 정확한 GET callback만 우회하며, controller가 서명 state·채널 nonce·code와 ADMIN 권한을 계속 검증한다. 다른 메서드·알 수 없는 provider·제품 보호 API·MCP Bearer 경계는 늘리지 않는다. 깨지거나 서명이 유효하지 않은 웹 access 쿠키가 남았을 때도 별도로 인증한 Desktop 연동이 JWT 필터의 선행 401로 막히지 않는다. 정상 브라우저가 만료 쿠키를 지우는 경우까지 같은 원인으로 단정하지 않는다.

Desktop provider flow를 조회·소비하는 단계에서 예상하지 못한 DB·인프라 실패는 고정 operation, 알려진 provider와 예외 클래스만 WARN으로 기록한다. 예상된 state·nonce·flow 거절은 WARN을 늘리지 않는다. 실패 응답은 계속 연결을 저장하지 않으며 원문 state·code·nonce·provider error·예외 메시지와 stack을 로그에 남기지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 내장 Google 로그인 또는 UA 변경 | 공급자 정책에 기대고 인증 경계를 흐린다 |
| 브라우저 쿠키 복사 또는 URL JWT 전달 | 장기 인증 정보를 노출하고 서로 다른 HTTP 세션을 결합한다 |
| 메모리 ticket 저장 | 서버 재시작과 다중 인스턴스에서 일회성 보장이 없다 |
| 기존 서명 state만 재사용 | 기존 구현은 TTL·nonce만 검증해 서버 원자적 소비가 없다 |
| provider callback에서 access 쿠키까지 검증 | 외부 브라우저 쿠키가 독립적인 Desktop 인증 결과를 선행 차단한다. callback은 이미 서명·nonce를 검증한다 |

## 범위 밖

Electron callback 수신·bridge 로그인 진입·실제 운영 로그인 UI 검증은 APP-893이 담당한다. provider OAuth 토큰·세션을 renderer로 반환하지 않는다. 기존 refresh 회전 정책은 변경하지 않는다.

## 실패와 되돌리기

입력·만료·계정 불일치·재사용은 교환 또는 연결을 거부한다. 검증 실패가 정상 교환 code를 소비하지 않게 검증과 소비를 같은 DB transaction에서 처리한다. provider 교환 중 실패한 flow는 새 ticket으로 재시도한다. 발급한 로그인 session과 저장한 연결은 기존 logout·disconnect로 폐기할 수 있다. 앱 사용 전에 서버를 되돌리면 기존 웹 인증은 유지되고 Desktop 진입만 실패한다. 사용자 전체 구현 지시는 이러한 분리와 재시도 범위 내 진행을 승인했다.

## 열린 질문

없습니다.

## 성공 기준

- [ ] 실제 HTTP callback은 불량 access 쿠키와 무관하게 서명·nonce 검증을 수행하며, 불량 state·nonce는 연결을 저장하지 않는다.
- [ ] 다른 메서드·provider·보호 API·MCP 경계가 유지되고 예상하지 못한 preclaim 실패는 비밀 없는 로그로 감지된다.
- [ ] 기존 웹 로그인과 refresh·logout 회귀 테스트가 통과한다.
- [ ] 동시 교환·재사용·잘못된 verifier/state·만료·임의 redirect가 세션을 발급하지 않는다.
- [ ] 같은 계정의 연결만 기존 ADMIN 검증 경로로 저장되고 브라우저 계정 불일치를 거부한다.
- [ ] Desktop HTTP 교환은 HttpOnly 쿠키를 설정하고 URL·응답 body·로그에 장기 token을 남기지 않는다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-891/브라우저-로그인-결과를-데스크톱-앱-세션으로-연결하기-서버)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

Google 인증은 embedded user-agent 정책이 있고 OS 브라우저의 HttpOnly 쿠키는 Electron session과 공유되지 않습니다.

## 하는 것

- [X] 기존 OAuth·쿠키·redirect 정책을 조사하고 브라우저 로그인→일회용 code 교환 경로를 구현합니다.
- [X] PKCE·state·짧은 만료·원자적 1회 교환·동일 기기 challenge 결합을 검증합니다.
- [X] 기존 웹 로그인 호환을 유지하며 성공 교환은 Electron HTTP session에서 HttpOnly 쿠키를 설정합니다.
- [X] 앱에서 인증된 계정·workspace에 결합한 일회용 연결 OAuth 시작 ticket과 승인된 callback을 제공하고 브라우저 계정 불일치·만료·재사용을 거부합니다.

## 안 하는 것

Electron callback 수신·웹 로그인 진입 분기는 I04가 담당합니다.

## 완료 기준

- [X] 기존 웹 로그인 회귀 없음
- [X] code 재사용·잘못된 verifier/state·만료·열린 redirect 거부 테스트
- [X] 토큰을 URL·renderer·로그로 전달하지 않고 로그인 후 기존 API 사용
- [X] 브라우저가 다른 계정 또는 미로그인 상태여도 의도한 앱 계정·workspace의 연결만 승인

## 관련 문서

* [PRD](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/prd.md>)
* [책임 경계](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/architecture.md>)
* [앱 계약](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/contract.md>)
* [보안](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/security.md>)
* [출시](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/rollout.md>)
* [검증](<https://github.com/team-minswon/docs/blob/f5002a4/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md>)

---

선행: 없음

Source: PRO-55-I02 · docs projects/PRO-55-데스크톱-회의-사운드-캡처/docs/issues/PRO-55-I02-desktop-auth-exchange.md @ f5002a4
```

### Linear 댓글 원문

#### 댓글 f55052ba-8baa-4323-8cbf-67de79de664f

```json
{
  "id": "f55052ba-8baa-4323-8cbf-67de79de664f",
  "attachments": [],
  "createdAt": "2026-10-05T15:55:39.536Z",
  "updatedAt": "2026-10-05T15:55:39.482Z",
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
반영: 서버 PR #347 (`01c0f579`) dev 및 운영 배포, docs `docs/pro-55/specs` 원격 반영.

**된 것**
- 기존 웹 로그인과 데스크톱 일회 교환, PKCE·state·만료·동시 교환·replay·승인 callback 검증을 완료했습니다. 서버 전체 2,746개 및 MCP 34개 회귀, LINEAR/GITHUB × 웹/데스크톱 MVC 교환·DB 저장 검증 근거를 대조했습니다.
- docs QA의 실제 설치 Mac Google 로그인 후 native 워크스페이스·계정 표시 증거와 현재 앱 재실행 후 로그인 유지도 확인했습니다. 운영 웹 366e80b 배포 READY가 확인되어 과거 ‘웹 미배포’ 설명은 해소됐습니다.

**안 된 것**
- 이 이슈 서버 범위의 남은 항목은 없습니다. Windows 실제 callback·웹 핵심 기능 수용은 APP-893/896, 로그인 시작 유입 제한·정리 운영 보완은 APP-903에서 별도로 진행합니다.

**설계와 달라진 것**
- 없습니다. 운영 보호 후속을 서버 인증 교환 완료와 구분했습니다.
```

#### 댓글 b13f42ee-bf2a-493c-bd5e-ad5c270cd6af

```json
{
  "id": "b13f42ee-bf2a-493c-bd5e-ad5c270cd6af",
  "attachments": [],
  "createdAt": "2026-10-05T14:28:05.856Z",
  "updatedAt": "2026-10-05T14:28:05.799Z",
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
사용자가 요청한 로그인 방식·다른 브라우저로 링크 이동 검토 결과를 기록합니다.

외부 브라우저 인증 → 일회용 code → PKCE 검증 후 앱 세션 발급은 RFC 8252·RFC 9700의 권장 원칙과 맞습니다. 우리 start ticket은 표준 OAuth의 필수 단계가 아니라 기존 서버 Google 로그인과 Electron 세션을 연결하기 위한 자체 시작 식별자입니다. 앱의 verifier·state는 메인 프로세스에 있고, 교환은 Electron 창과 같은 persist:heymoa 세션에서 HttpOnly 쿠키를 설정합니다. 현재 코드는 5분 만료·해시 저장·잠금·원자적 1회 교환·고정 callback을 검증합니다.

브라우저 이동에는 구분이 필요합니다. 아직 열지 않은 최초 /v1/auth/desktop/authorize?ticket= 링크는 앱 요청이 살아 있고 만료 전이라면 다른 브라우저에서 시작할 수 있습니다. 이미 첫 브라우저가 이 주소를 연 경우 STARTED → LAUNCHED로 바뀌므로 같은 시작 링크를 두 번째 브라우저에서 열면 거절합니다. Google 인증 도중 주소를 옮기면 원래 브라우저에 저장된 oauth2_desktop_auth_request 쿠키가 없어 콜백이 인증 요청과 연결되지 않습니다. 중간 /oauth2/authorize 주소를 임의로 복사하는 것은 공식 재시도 경로로 삼지 않는 것이 적절합니다.

권장 후속 방향은 앱에서 이전 요청 취소 → 새 ticket 발급 → 선택한 브라우저에서 처음부터 인증하는 흐름입니다. 복사 기능을 넣는다면 이미 열린 링크를 재사용하지 않아야 합니다. 계정 확인과 실패·만료·앱 복귀 안내도 필요합니다. 브라우저 인증 쿠키는 180초, 앱·flow는 기본 5분이라 사용자에게 보이는 유효 시간도 검토할 여지가 있습니다. 이 코멘트는 코드·공식 문서 검토이며 실제 브라우저 간 복사 테스트나 서버 수정·배포는 수행하지 않았습니다.

시작 요청의 DB 누적 위험은 APP-903의 별도 보완 범위로 유지합니다.

근거: [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252.html), [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html), [Google 네이티브 OAuth 안내](https://developers.google.com/identity/protocols/oauth2/native-app)
```

#### 댓글 322109fe-c92c-4700-8efe-bfa04c272b23

```json
{
  "id": "322109fe-c92c-4700-8efe-bfa04c272b23",
  "attachments": [],
  "createdAt": "2026-10-05T09:19:11.796Z",
  "updatedAt": "2026-10-05T09:45:20.093Z",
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
운영 배포 갱신: 서버 dev 01c0f579 / Deploy37290569536 SUCCESS, ECS revision77 COMPLETED 및 healthy2를 확인했습니다. 실제 desktop start200, authorize302, Google302와 기존 HTTPS callback을 확인했습니다. 웹 main/dev232ec5c의 Vercel Production/Preview 모두 READY이고 heymoa.app 반영을 확인했습니다. 공개 callback 및 MCP 회귀 포함 전체2746tests는 통과했습니다. 실제 Google 사용자 인증 완료와 앱 복귀는 컴퓨터 클릭 도구가 작동하지 않아 사용자 직접 결과를 기다리고 있습니다. In Progress를 유지합니다.
```

#### 댓글 1e3a8b96-6a16-41ac-8b40-a73e865ba71e

```json
{
  "id": "1e3a8b96-6a16-41ac-8b40-a73e865ba71e",
  "attachments": [],
  "createdAt": "2026-10-05T09:14:12.834Z",
  "updatedAt": "2026-10-05T09:14:12.757Z",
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
## ④ 공개 callback 후속 구현·검증

사용자 요청의 적대적 운영 리뷰에서 확인한 P2 경로를 고쳤습니다. 공개 provider callback에 유효 state/nonce/code와 불량 browser access 쿠키가 함께 오면 JWT filter가 controller 전에 401로 거절하고 있었습니다. 정상 만료 쿠키를 브라우저가 삭제하는 상황을 같은 원인으로 단정하지 않습니다.

부모 PRO `dda89f74` 기반 `fix/app-891/public-oauth-callback` @ `6a6c699c640797511b09dc1b2adedced16c1cd94`에 반영했습니다. full tree `d8e0f0628b1e8a39af27221f1f4d27382d74ae05`, 독립 worktree clean입니다. spec은 `docs/app-891/public-oauth-callback` @ `8fba547d053a3ae55a41b9b329ac8846091d9378`, 기존 APP-891 spec 경로입니다.

수정 전 실제 HTTP 회귀 3개 중 정상 callback과 불량 state/nonce의 controller 도달 검사 두 개가 Expected302 but401로 실패했습니다. 수정 후 집중 19개가 통과했습니다. 성공 검사에서는 LINEAR/GITHUB × 웹/Desktop 네 조합을 실제 socket 토큰 교환과 DB 저장까지 검증했습니다. 위조 state·불일치 nonce는 외부 요청·연결 저장·Desktop flow 변경을 하지 않았습니다. POST/HEAD·unknown provider·제품 API·MCP 쿠키 인증 우회도 없었습니다.

P3 관측 gap도 보완했습니다. Desktop preclaim의 DB 장애는 operation/known provider/exception class만 WARN 기록하고, 예상된 flow 거절은 WARN을 늘리지 않습니다. privacy 회귀에서 raw state/code/nonce·exception message·cause stack의 비노출과 fail-closed 응답을 확인했습니다.

최종 `./gradlew spotlessCheck build --max-workers=2`: 2분45초, 전체2,746 tests, failures/errors/skipped0. MCP34도 정상입니다. 독립 `codex exec review --uncommitted`는 수정할 결함을 발견하지 못했고, 같은 worktree Gradle 충돌을 막기 위해 리뷰에서는 빌드/테스트를 실행하지 않았습니다. DTO·DB·REST 계약은 바뀌지 않아 APP-901 생성 계약을 유지합니다.

코드 remote push·PR·배포와 docs land는 부모 통합 조율 대상으로 남깁니다. 실제 운영 Google 및 native callback 검증 전까지 이슈는 In Progress를 유지합니다.
```

#### 댓글 ae5501b4-d587-456b-8eb0-3a08de3a2d73

```json
{
  "id": "ae5501b4-d587-456b-8eb0-3a08de3a2d73",
  "attachments": [],
  "createdAt": "2026-10-05T09:08:10.950Z",
  "updatedAt": "2026-10-05T09:08:10.898Z",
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
## ② 후속 설계 확정

사용자 요청의 적대적 운영 리뷰에서 public provider callback이 브라우저의 불량 access 쿠키 때문에 JWT 필터에서 선행 401이 되는 경로를 확인했습니다. 부모 작업자의 승인으로 지원 provider의 정확한 GET callback만 access 쿠키를 무시하며, controller의 signed state·채널 nonce·code와 ADMIN 검증은 유지합니다. 다른 메서드·unknown provider·보호 API·MCP 우회는 늘리지 않습니다.

Desktop preclaim의 예상하지 못한 DB 실패도 조용한 redirect로 숨기지 않고, 고정 operation·known provider·exception class만 WARN 기록합니다. 예상된 flow/state 거절은 WARN을 늘리지 않습니다. 원문·exception message·stack은 기록하지 않습니다.

spec checkpoint `docs/app-891/public-oauth-callback` @ `8fba547`, 기존 PRO-55 APP-891 spec을 갱신했습니다. 독립 코드 worktree `fix/app-891/public-oauth-callback`, 부모 PRO `dda89f74` 기반, plan 첫 커밋 `a970e894`에서 실제 HTTP red→green 회귀와 로그 안전성·전체 서버 gate를 진행합니다. 원격 서버 push/PR/배포는 부모 조율 전 보류합니다.
```

#### 댓글 00de0e6c-3113-4e3f-869d-06df5e9245d9

```json
{
  "id": "00de0e6c-3113-4e3f-869d-06df5e9245d9",
  "attachments": [],
  "createdAt": "2026-10-05T08:50:25.314Z",
  "updatedAt": "2026-10-05T08:50:25.106Z",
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
후속 통합: 웹/데스크톱 외부 연동 nonce 쿠키 격리 spec은 docs/pro-55/specs f993635에 반영했습니다. 서버 PRO 브랜치를 최신 dev 9f2b7034 위로 rebase하고 nonce 수정까지 통합한 결과 22fd0fb5, tree bb14d6e089df875e7c5658797f5fdc9a1d80f71f입니다. 2,726개 테스트 및 spotless/build/Kover를 통과한 후보 df77193의 tree와 정확히 동일합니다.

운영 배포는 아직 하지 않았습니다. 사용자 앱 로그인 복귀 실패 제보가 있으며 APP901 세션 확인 API와 함께 서버 운영 반영 후 APP893 실제 브라우저→앱 로그인 회귀를 확인해야 하므로 In Progress를 유지합니다.
```

#### 댓글 a0503108-3b5d-4e89-be0a-bb2abaa799c7

```json
{
  "id": "a0503108-3b5d-4e89-be0a-bb2abaa799c7",
  "attachments": [],
  "createdAt": "2026-10-05T08:39:15.698Z",
  "updatedAt": "2026-10-05T08:39:15.657Z",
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
④ 최신 dev 통합 후보 최종 검증

로컬 후보 `verify/pro-55/server-latest-dev` @ `df77193e776985337279634f02d3c97620bb26ec`는 server dev `9f2b70343e597fd88db1927bc5a762f730cffe30` + APP-891 `00cfc52a` + provider nonce 채널 분리 수정입니다. original dev/PRO checkout과 refs는 변경하지 않았습니다.

최종 `./gradlew spotlessCheck build --max-workers=2`: BUILD SUCCESSFUL 3m35s. XML 결과 2,726 tests, failures/errors/skipped 0. 포함된 MCP package 34개와 auth package 57개 모두 실패 0입니다. 관련 OAuth/DB/provider focused29개도 통과했습니다. LINEAR/GITHUB × web-first/Desktop-first 신규 callback 4개는 수정 전 모두 실패, 수정 후 모두 통과했고 Desktop signed state가 웹 nonce 쿠키를 fallback으로 쓰지 않는 검증도 통과했습니다. 이전 같은 WT의 Gradle report 충돌 실패는 제외하고 이번 단일 순차 전체 실행을 최종 근거로 사용합니다.

수정 diff 독립 `codex exec review --uncommitted`는 구체적 결함을 발견하지 못했습니다. 리뷰 환경의 Gradle cache 접근 제한으로 리뷰 자체는 테스트를 실행하지 못했지만 소유 WT의 위 전체 게이트가 실제로 통과했습니다. `git diff --check`와 clean 상태도 확인했습니다. tree `bb14d6e089df875e7c5658797f5fdc9a1d80f71f`입니다.

최종 수정 spec checkpoint `docs/app-891/provider-nonce-isolation` @ `81cab3d22300c1fd92cc741f7ef3a5bb79282fa6`는 push만 완료했고 docs PRO에는 아직 land하지 않았습니다. 공개 REST 계약 변경은 없으므로 기존 계약 미러는 유지합니다.

서버 코드 push·dev/PRO 통합·배포는 부모 조율 전까지 보류했습니다. 운영은 아직 APP-891 없는 ECS76 이미지49df99e이며 실제 Google Desktop flow 검증이 남아 In Progress를 유지합니다.
```

#### 댓글 942b0ac0-218b-4f4e-b62a-32c3c64aeece

```json
{
  "id": "942b0ac0-218b-4f4e-b62a-32c3c64aeece",
  "attachments": [],
  "createdAt": "2026-10-05T08:35:46.510Z",
  "updatedAt": "2026-10-05T08:35:46.489Z",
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
③ 웹·Desktop provider 연동 nonce 채널 분리

최신 server dev9f2b703 위 로컬 통합 후보를 재검토하던 중, Google 로그인 쿠키는 채널이 분리됐지만 provider 연동 nonce 쿠키가 웹과 Desktop에서 같은 이름/path를 쓰는 결함을 발견했습니다. 동일 브라우저·동일 provider에서 두 흐름을 시작하면 먼저 시작한 흐름의 nonce가 덮였습니다.

LINEAR/GITHUB 각각 웹-first/Desktop-first로 실제 발급 쿠키를 브라우저 jar처럼 적용하고 서명 state를 검증하는 callback 회귀 4개를 먼저 작성해 모두 실패하는 것을 확인했습니다. Desktop nonce 이름을 별도로 분리하고, 서명 검증한 state의 Desktop namespace에 따라 nonce 채널을 선택·검증·삭제하도록 수정했습니다. 웹 쿠키로 Desktop nonce를 대신 검증하지 않는 fail-closed 회귀도 추가했습니다. REST 경로·요청·응답은 바꾸지 않습니다.

수정 후 관련 OAuth/DB flow/웹↔Desktop 쿠키 순서 집중 테스트 29개 통과했습니다. 최신 dev 후보 전체 spotlessCheck/build와 수정 diff 독립 리뷰는 진행 중입니다. 수정 전 full 실행을 끝내기 전에 같은 WT에서 focused Gradle를 실행해 binary report가 충돌한 실행은 실패로 기록했으며 통과 근거로 사용하지 않습니다. 최종 후보 전체 검증은 같은 WT에서 순차 실행합니다.

설계 checkpoint: `docs/app-891/provider-nonce-isolation` @ `81cab3d`, `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-891/spec.md`, base `docs/pro-55/specs` @ `3d0d907`. checkpoint만 push했으며 PRO land·서버 push·배포는 아직 하지 않았습니다. 기존 웹 인증과 provider OAuth의 공개 URL은 유지합니다.
```

#### 댓글 ed16866e-f4b7-43f2-a1ee-66b5507fb9c7

```json
{
  "id": "ed16866e-f4b7-43f2-a1ee-66b5507fb9c7",
  "attachments": [],
  "createdAt": "2026-10-05T07:55:41.266Z",
  "updatedAt": "2026-10-05T07:59:28.421Z",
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
테스트 검증 설계를 보강했습니다. 운영 helper로 기대값을 만들던 PKCE 사례는 RFC 7636 독립 벡터로 바꾸고, 동시 교환은 barrier·정확한 실패 예외·DB 세션 한 개 발급으로 확인합니다. 웹/desktop callback 네 순서는 응답의 삭제 쿠키가 다음 요청에 반영되는 jar로 검증합니다. 동일 mock 오류 반복을 합치고 고정 Clock의 만료 경계를 검사합니다. sleep이나 전역 시간 조작은 없습니다.

공통 계정 해석·세션 발급, DB lock, 웹/desktop cookie 분리는 유지했습니다. DesktopBrowserAuthHandler 내부 실패는 고정 operation과 예외 클래스 이름만 기록합니다. 메시지·stack·ticket·state·code·token·URL은 기록하지 않습니다. Refresh/logout/MCP 운영 코드와 기존 테스트는 그대로 유지합니다.

검증: 관련 87개 통과, 최종 clean spotlessCheck build openapi3 2,709개 실패·오류·skip 0입니다. API 계약은 docs mirror와 byte 단위 동일합니다. 최신 PRO base 확인 후 rebase는 변경 없이 완료됐으며 MOA_VERIFY와 merge helper 검증도 통과했습니다.

PRO 반영은 문서 먼저 완료했습니다.
- docs/pro-55/specs: https://github.com/team-minswon/docs/commit/8d0c6f77ef9a2b32e579d3f5ef983ad3f50a9416
- server pro-55/desktop-audio: https://github.com/team-minswon/heymoa-server/commit/1fa2a0712e4dbdeed7f6858122d400d61dd7b3ae
- 검토 문서: https://github.com/team-minswon/docs/blob/docs/pro-55/specs/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-891/test-audit.md

실제 Google 시스템 브라우저→Electron session 쿠키 전달, macOS/Windows 앱 복귀 및 provider 동의 E2E가 남아 있어 In Progress를 유지합니다. dev 통합·배포는 아직 하지 않았습니다. 읽기 전용으로 확인한 현재 ECS에는 별도 preview 서비스가 없으며, PRO는 현재 운영 커밋의 후속 변경을 포함하지 않으므로 실제 배포 전 최신 dev 통합과 검증이 필요합니다.
```

#### 댓글 bb7419b4-7980-4111-aa7a-b33806769334

```json
{
  "id": "bb7419b4-7980-4111-aa7a-b33806769334",
  "attachments": [],
  "createdAt": "2026-10-05T07:15:14.317Z",
  "updatedAt": "2026-10-05T07:36:42.994Z",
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
③ 설계 변경: OAuth context·동시 흐름·native URI

웹과 Desktop Google authorization request를 각각 `oauth2_auth_request`·`oauth2_desktop_auth_request` HttpOnly 쿠키로 분리했습니다. callback state와 일치하는 요청만 선택·제거하고, Desktop 시작·완료는 웹 returnTo를 바꾸지 않습니다. 실제 Spring filter의 remove→success 및 failure의 두 번째 remove에서도 위조 state가 활성 흐름을 지우지 않고 웹·앱 callback이 독립 완료되는 회귀를 확인했습니다.

Provider state에는 서명된 Desktop nonce namespace를 넣어 flow가 만료·소비·cleanup으로 없어져도 일반 웹 연결로 넘어가지 않게 했습니다. cleanup은 expiry index와 최대 500행 batch를 사용합니다. Native 고정 URI는 [RFC 8252 §7.1](https://www.rfc-editor.org/rfc/rfc8252#section-7.1)의 소유 도메인 역순·single slash 기준에 따라 `app.heymoa:/auth/callback`·`app.heymoa:/integrations/callback`입니다. 기존 Google HTTPS callback·scopes·secrets는 유지합니다.

`./gradlew clean spotlessCheck build openapi3` 통과: 2,703 tests, failures/errors/skipped 0, MCP 패키지 34개 포함. 그 이후 native URI 문자열·기대값만 single slash로 보정했습니다. 보정 뒤 Desktop/OAuth scoped 51개, single-slash 연결 직렬화 assertion 포함 callback 단위 6개와 spotlessCheck가 통과했습니다. REST/DB 변경은 없으며 생성 REST에는 private URI가 없어 계약 mirror는 그대로입니다. 독립 리뷰 수정 후 추가 운영 blocker가 없습니다.

최신 구현: [282ba0ca](https://github.com/team-minswon/heymoa-server/commit/282ba0caedb6d9a5312866d3420903c25d35b335), branch `feat/app-891/desktop-auth-exchange`. Spec와 exact REST mirror는 `docs/app-891/desktop-auth-exchange @ e9070f6`입니다. Mirror는 82 paths/115 schemas/internal 15, Desktop REST 4개 추가·삭제 없음입니다. PRO squash·서버 배포·운영 Google/Electron E2E는 부모 조율 단계로 남겨 이슈를 In Progress로 유지합니다.
```

#### 댓글 565f3bd1-92ae-41c9-bff4-5f1cc31fe9a3

```json
{
  "id": "565f3bd1-92ae-41c9-bff4-5f1cc31fe9a3",
  "attachments": [],
  "createdAt": "2026-10-05T07:00:02.068Z",
  "updatedAt": "2026-10-05T07:00:02.034Z",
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
기존 쿠키 로그인·provider 연동을 먼저 보존하며 DB flow와 원자적 PKCE 교환을 구현합니다.
브라우저 Google 계정 확인 뒤 workspace ADMIN 권한을 다시 검증하고 callback 결과를 앱으로 돌려줍니다.
계획: feat/app-891/desktop-auth-exchange — docs/issues/APP-891-desktop-auth-exchange/plan.md
마지막 관문은 ./gradlew spotlessCheck build 및 clean openapi3입니다.
```

#### 댓글 7892ef98-8618-4497-b596-7029fe78cc00

```json
{
  "id": "7892ef98-8618-4497-b596-7029fe78cc00",
  "attachments": [],
  "createdAt": "2026-10-05T06:59:57.225Z",
  "updatedAt": "2026-10-05T06:59:57.175Z",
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
DB flow 잠금으로 짧은 수명의 시작 ticket과 PKCE 교환 code를 한 번만 소비합니다. 앱 callback은 고정하며 세션 token은 기존 HttpOnly 쿠키로만 반환합니다.
연결 ticket은 앱 user/workspace/provider에 결합하고 시스템 브라우저 Google 인증 계정을 다시 확인한 뒤 기존 ADMIN·workspace lock 경로를 사용합니다.
Electron callback 수신과 bridge 통합은 APP-893에서 처리합니다.
Spec: docs/app-891/desktop-auth-exchange @ 11b6a04 — projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-891/spec.md
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-891",
  "uuid": "d0cd4c3a-e408-46c4-a536-c2ca1e16f8d0",
  "title": "브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-891/브라우저-로그인-결과를-데스크톱-앱-세션으로-연결하기-서버",
  "gitBranchName": "feature/app-891-브라우저-로그인-결과를-데스크톱-앱-세션으로-연결하기",
  "createdAt": "2026-10-05T06:55:53.370Z",
  "updatedAt": "2026-10-12T07:41:54.182Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T15:55:37.781Z",
  "startedAt": "2026-10-05T06:59:01.114Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "02d20de7-6587-41de-8886-fe10f0c71226",
      "title": "[PRO-55] 데스크톱 로그인 교환과 첫 방문 인증 상태 API",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/347"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T06:55:53.370Z",
      "endedAt": "2026-10-05T06:59:01.133Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T06:59:01.133Z",
      "endedAt": "2026-10-05T15:55:37.801Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T15:55:37.801Z",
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
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-901",
        "title": "첫 방문과 만료 세션을 구분하는 인증 상태 API 제공"
      },
      {
        "id": "APP-890",
        "title": "기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기"
      }
    ],
    "duplicateOf": null
  }
}
```

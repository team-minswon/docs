# 로그인 확인의 익명과 갱신 후보 구분

> 로그인 확인은 읽기로 끝나며, refresh 쿠키가 없는 방문에 갱신을 요구하지 않는다.

- 이슈: [APP-901](https://linear.app/minswon/issue/APP-901)
- 프로젝트: 없음. 관련 APP-891·APP-893·PRO-55
- 영향받는 서비스: heymoa-server
- 계약 변경: 서버 문서화 테스트가 생성하는 `contracts/specs/openapi3-server.yml`의 세션 읽기 API
- 근거 계약·ADR: `contracts/README.md`의 server owner/source, 기존 보호 API와 MCP 인증
- 읽은 문서: docs origin/main @ da1e401

## 문제

web의 `lib/auth/api.ts`는 로그인 확인 `/me`가 401이면 무조건 refresh를 시도한다. 첫 익명 방문도 해당 분기에 들어간다. SSR proxy는 refresh 쿠키가 없으면 갱신을 건너뛰지만 브라우저에만 있는 API 도메인 쿠키는 SSR에서 보이지 않을 수 있다.

부모 작업자가 실제 로그인된 Grafana UI의 최근 조회에서 InvalidRefreshTokenException 요청을 확인했다. Grafana MCP는 등록되지 않아 UI로 조회했으며 브라우저·node·Electron 요청이 섞여 있었다. 기존 로그에는 실패 사유가 없어 모두 쿠키 없는 익명 요청이라고 단정할 수 없다.

## 설계

읽기 전용 GET `/v1/auth/session`을 별도 로그인 탐침으로 둔다. 응답 상태와 사용자 필드는 새 서버 presentation DTO 및 생성 OpenAPI가 소유한다. application service는 access 쿠키만 기존 JwtDecoder로 검증한다. Bearer 헤더는 이 탐침의 사용자 인증 근거가 아니다. 정확한 GET 경로에만 CookieBearerTokenResolver 예외와 permitAll을 추가하며 다른 메서드·보호 API·MCP 체인은 유지한다.

유효 access와 존재하는 계정은 authenticated다. access 부재·입력 불량·만료는 nonblank refresh 쿠키가 있을 때 refresh_required, 없으면 anonymous다. refresh 존재는 후보일 뿐 인증 권한이 아니다. refresh DB 조회·세션 갱신·Set-Cookie·수명 변경은 없다. 삭제된 계정의 DAO 결과 없음은 anonymous이며 DAO 장애는 오류로 전파한다. UserDao를 직접 재사용해 Service 간 호출을 만들지 않는다.

Nimbus 입력 오류에 해당하는 BadJwtException만 상태 분기로 바꾼다. 일반 JwtException과 인프라 장애는 익명 성공으로 숨기지 않는다. 사용자 정보를 포함한 응답은 no-store다. Spring Security 공식 [JWT 검증 문서](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)와 실제 설치된 sources jar를 근거로 기존 decoder와 입력/인프라 예외 구분을 유지한다.

POST refresh 오류 응답은 그대로 두고 실패 원인을 내부 고정 enum으로 분리한다. InvalidRefreshTokenException과 RefreshTokensService의 enum 심볼이 사유 정본이며 기존 호출의 호환성은 owner가 확인한다. 로그는 enum만 포함하고 token·cookie·user/session ID·예외 메시지·stack을 출력하지 않는다. 실제 통계는 배포 뒤 사유별로 확인한다.

## 검토한 다른 안

- 로그인 표시 쿠키: 실제 HttpOnly 세션과 독립적으로 낡거나 조작될 수 있다.
- SSR 쿠키 부재로 브라우저 갱신 차단: preview/API 도메인 세션 복구를 막는다.
- `/me` 401에 hint 추가: 일반 오류 봉투에 탐침 의미를 섞거나 새 CORS 노출 헤더를 요구한다. 독립 읽기 계약이 상태와 권한을 분명히 한다.
- GET에서 refresh 실행: 상태를 바꾸는 요청과 탐침을 섞는다.

## 범위 밖

web 소비자는 APP-902가 맡는다. 기존 refresh 회전 정책·OAuth·MCP·제품 보호 API 의미와 배포는 변경하지 않는다.

## 실패와 되돌리기

서비스·HTTP 테스트에서 입력 쿠키와 decoder 결과를 분리하고 메서드/path 범위를 검증한다. GET의 Set-Cookie 부재와 DB 갱신 미호출, 실패 사유의 비밀 없는 로그를 확인한다. clean openapi3로 계약을 생성하고 owner 미러를 반영한 뒤 APP-902가 타입을 생성한다. 서버가 먼저 배포되고 web이 뒤따르므로 기존 web은 계속 동작한다. 되돌릴 때 web 소비자를 먼저 이전 탐침으로 되돌리고 새 서버 endpoint를 제거한다. DB 마이그레이션은 없다.

## 열린 질문

운영 실패 원인별 빈도는 내부 reason 로그 배포 뒤 측정한다. 현재 UI 조회를 원인별 통계로 사용하지 않는다.

## 성공 기준

- 쿠키 없는 GET은 anonymous이며 유효 access는 현재 사용자만 제공한다.
- 만료·불량 access의 refresh 존재 후보와 삭제된 계정을 구분한다.
- 입력 오류만 정상 상태로 바꾸고 인프라·DAO 오류는 실패로 남긴다.
- 읽기 요청은 쿠키·세션 DB를 변경하지 않고 cache를 남기지 않는다.
- 다른 경로·메서드와 MCP·보호 API 회귀 및 owner 계약 생성 검증을 통과한다.
- refresh 실패 로그에 고정 사유만 남고 인증 비밀·식별자가 없다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: heymoa-server [PR #347](https://github.com/team-minswon/heymoa-server/pull/347)(「[PRO-55] 데스크톱 로그인 교환과 첫 방문 인증 상태 API」)이 dev `01c0f579`에 병합돼 배포됐다. 구현 브랜치 `feat/app-901/session-probe` @ `68149d5a`(부모 작업의 서버 후보 `22fd0fb5` 위로 rebase)를 서버 PRO 브랜치에 로컬 squash한 커밋이 `dda89f74`이며 두 커밋의 Git tree가 `e47796c`로 같다. 합치는 과정에서 `spotlessCheck`·`build`를 다시 돌려 통과했다(같은 tree라 test는 Gradle up-to-date였고 직전 clean `openapi3` 전체 실행의 결과를 썼다). 구현 계획은 server 레포 `docs/issues/APP-901-session-probe/plan.md`(첫 커밋 `59c61983`)에 있다. spec과 서버 생성 계약은 docs main `232f8f0`에 먼저 반영했다(설계 체크포인트 `3c992cb`, 계약 체크포인트 `31e2fb9`).
- 사유 enum: refresh 거절 사유는 `RefreshTokenFailureReason`(`MISSING_TOKEN`·`SESSION_NOT_FOUND`·`REVOKED`·`EXPIRED`·`UNKNOWN`)이다. 거절 로그는 `reason=<사유>`를 싣고 기존 `INVALID_REFRESH_TOKEN` 401 응답은 그대로다.
- 로컬 검증: `./gradlew clean openapi3 spotlessCheck build --max-workers=2`를 한 worktree에서 순차 실행해 3분 25초에 통과했다. 전체 2,741개 테스트의 실패·오류·skip이 모두 0이며 MCP 34개와 auth 70개가 들어 있다. 생성 REST 계약은 83 paths(public 68·internal 15)이고 `getAuthSession`은 빈 security·state enum·optional user·nullable image를 갖는다. 확인한 회귀는 JWT 입력 오류만 정상 상태로 분기하고 decoder 인프라·DAO 오류는 전파하는 집중 검사, 실제 HTTP의 만료·불량·삭제 계정·Bearer 무시·정확한 메서드/path 보호·Set-Cookie 부재·세션 무변경, refresh 테스트의 `Clock.fixed`와 정확한 만료 경계·reason 단언, 로그에 고정 reason만 남고 원문 메시지·cause·stack이 없다는 것이다. 테스트를 쓰는 중 MockK import/lint와 HS256 만료 JWT fixture가 기본 RS256 인코딩을 전제한 문제를 고친 뒤 집중 검사와 최종 전체 검증을 마쳤다. `codex exec review --uncommitted`는 수정이 필요한 결함을 찾지 못했다(다른 Gradle 실행과 겹치지 않게 리뷰에서는 테스트를 돌리지 않았다).
- 운영 배포 후 검증(2026-10-05 18:54 KST): 서버 Deploy가 성공했고 ECS revision 77의 두 태스크가 HEALTHY였다. 웹 main·dev `232ec5c`는 Vercel production·preview가 READY였다(배포 근거는 [출시](../../PRO-55-데스크톱-회의-사운드-캡처/docs/rollout.md)). 운영 `GET /v1/auth/session`은 쿠키 없음·불량 access 모두 `200 anonymous`, `Cache-Control: no-store`, `Set-Cookie` 없음이었고 기존 보호 API `/v1/users/me`는 401을 유지했다. 쿠키·토큰·사용자 식별자는 증거에 남기지 않았다.
- reason 로그 수집 확인: Grafana에서 18:41 이후의 heymoa-server 로그는 처음에 0건이었다. 수집 경로를 확인하려고 18:53:28에 쿠키 없는 `POST /v1/auth/refresh`를 의도적으로 한 번만 호출했고 응답은 401 `INVALID_REFRESH_TOKEN`·`Set-Cookie` 없음이었다. 같은 시각 Grafana에 `INFO InvalidRefreshTokenException reason=MISSING_TOKEN, method=POST, uri=/v1/auth/refresh` 한 건이 도착했다. 새 사유 로깅과 수집 경로가 운영에서 동작한다는 확인이며 그 한 건은 사용자 장애가 아니라 검증 요청이다. 사유별 실제 빈도는 아직 재지 않았다(위 "열린 질문").
- 미확인: `authenticated`·`refresh_required` 응답을 운영 사용자 세션에서 직접 확인한 기록은 없다. 실제 Google 로그인 뒤 데스크톱 복귀·세션 교환 검증은 이 이슈를 닫을 때 끝나지 않았고 APP-896이 맡았으나, 2026-10-06 PRO-55 마감 범위 확정에서 미실행 실기기 수용은 미검증으로 제외됐다([qa.md](../../PRO-55-데스크톱-회의-사운드-캡처/docs/qa.md#프로젝트-마감-범위-확정)). 이후 Mac ARM 설치 앱의 실제 Google 로그인 복귀는 같은 문서에 성공으로 기록돼 있지만 이 API의 상태별 응답을 따로 확인한 것은 아니다.
- 완료 처리: 처음에는 공통 데스크톱 실기기 QA까지 기다리며 In Progress로 두었다가, 그것이 이 API 구현 범위보다 넓다고 보고 서버 병합·배포·전체 테스트·코드 리뷰·계약 동기화·운영 익명 탐침 검증을 마친 시점(2026-10-05)에 Done으로 정정했다.
- 후속: web 소비자는 [APP-902](../APP-902/spec.md)가 맡는다. 공통 인증 개선이라 데스크톱 프로젝트에 귀속시키지 않고 APP-891·APP-893·APP-896과 관련 이슈로만 연결했다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-901/첫-방문과-만료-세션을-구분하는-인증-상태-api-제공)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

현재 로그인 확인은 보호 API의 401만 보고 refresh를 시도하므로 쿠키가 없는 첫 방문도 잘못된 refresh 요청을 보냅니다. 웹·데스크톱 브라우저가 추가 로그인 표시 쿠키 없이 익명과 복구 후보를 구분하는 읽기 API를 제공합니다. 공통 인증 개선이므로 데스크톱 프로젝트에 귀속시키지 않고 관련 인증 이슈와 연결합니다.

## 하는 것

- [X] 읽기 전용 GET /v1/auth/session에서 authenticated·anonymous·refresh_required 상태를 제공합니다.
- [X] 실제 access 쿠키 검증과 현재 사용자 조회를 재사용하고 refresh 쿠키 존재는 갱신 후보로만 취급합니다.
- [X] 정확한 GET 경로에만 검증 분기를 적용하고 개인정보 응답의 캐시를 막습니다.
- [X] OpenAPI 생성 및 docs 계약 미러를 동기화합니다.

## 안 하는 것

추가 로그인 쿠키, GET 토큰 갱신·DB 세션 변경, refresh token 존재를 인증권한으로 사용, MCP Bearer·기존 보호 API 401 의미 변경은 하지 않습니다.

## 완료 기준

- [X] 쿠키 없음은 200 anonymous, 유효 access는 현재 사용자, 만료·불량 access와 refresh 존재는 refresh_required를 반환합니다.
- [X] GET은 Set-Cookie·세션 수명·refresh DB 상태를 바꾸지 않습니다.
- [X] POST·다른 path·MCP·기존 보호 API 인증 회귀가 유지됩니다.
- [X] 네트워크·DB 장애를 anonymous 성공으로 숨기지 않습니다.

---

* 선행: 없음
* 후속: 웹 로그인 탐침 개선 이슈
* 관련: <issue id="d0cd4c3a-e408-46c4-a536-c2ca1e16f8d0" href="https://linear.app/minswon/issue/APP-891/브라우저-로그인-결과를-데스크톱-앱-세션으로-연결하기-서버">APP-891</issue>·<issue id="2161846b-78b7-4286-b0c6-f60553ca4b81" href="https://linear.app/minswon/issue/APP-893/데스크톱-앱에서-로그인외부-연동회의-녹음-사용하기-웹">APP-893</issue>·PRO-55

설계: docs `projects/_미분류/APP-901/spec.md`

refresh 실패 사유는 내부 고정 enum으로 구분하되 기존 INVALID_REFRESH_TOKEN 401 응답은 유지합니다. 로그에 cookie/token/user/session 식별자와 예외 메시지·stack을 남기지 않습니다.
```

### Linear 댓글 원문

#### 댓글 6c5b2329-e6ae-4feb-a4cd-cb2022c62b5c

```json
{
  "id": "6c5b2329-e6ae-4feb-a4cd-cb2022c62b5c",
  "attachments": [],
  "createdAt": "2026-10-05T14:49:30.040Z",
  "updatedAt": "2026-10-05T14:49:30.003Z",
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
⑤ 완료 상태 정정

서버 PR347이 dev `01c0f579`에 머지되어 배포됐고, 전체 2,741개 테스트와 코드 리뷰, 생성 계약 동기화 및 운영 익명 탐침 검증을 마쳤으므로 API 제공 이슈를 Done으로 정정합니다. 이전 댓글에서 공통 데스크톱 실기기 QA까지 기다리며 상태를 유지한 것은 이 API 구현 범위보다 넓었습니다.

머지: https://github.com/team-minswon/heymoa-server/commit/01c0f579dd93f1a0b51ef6beab3d715712a0dfc1

운영 검증 기록에는 쿠키 없는 GET session의 anonymous200/no-store/Set-Cookie 없음, 보호 API의401 유지가 있습니다. 유효·만료 세션과 입력/인프라 오류 분기는 실제 HTTP 회귀로 검증했습니다. 별도의 운영 사용자 세션·데스크톱 인증 실기기 종합 검증은 APP-896에서 계속 관리하며, 이 정정이 그 검증까지 완료됐다는 뜻은 아닙니다.
```

#### 댓글 e21c5a2a-1048-440a-9fd0-169e1fb65db0

```json
{
  "id": "e21c5a2a-1048-440a-9fd0-169e1fb65db0",
  "attachments": [],
  "createdAt": "2026-10-05T09:23:39.127Z",
  "updatedAt": "2026-10-05T09:54:07.576Z",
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
운영 배포 후 검증 갱신 (2026-10-05 18:54 KST)

- 서버 Deploy 75 성공, ECS revision 77 두 태스크 HEALTHY. 웹 main/dev 232ec5c의 Vercel Production·Preview READY.
- 실제 운영 GET /v1/auth/session: 쿠키 없음·불량 access 모두 200 anonymous, Cache-Control no-store, Set-Cookie 없음. 기존 보호 API /v1/users/me는 401 유지.
- Grafana에서 18:41 이후 heymoa-server 로그 조회: 최초 0건. 로그 수집 확인을 위해 18:53:28에 쿠키 없는 POST /v1/auth/refresh를 의도적으로 딱 한 번 호출했고, 401 INVALID_REFRESH_TOKEN/Set-Cookie 없음.
- Grafana에 같은 시각 INFO InvalidRefreshTokenException reason=MISSING_TOKEN, method=POST, uri=/v1/auth/refresh 한 건 도착 확인. 새 사유 로깅과 수집 경로는 운영에서 동작합니다. 이 한 건은 사용자 장애가 아닌 검증 요청입니다.
- 실제 Google 로그인 후 데스크톱 복귀·세션 교환과 authenticated/refresh_required 운영 사용자 세션 검증은 아직 미완료이므로 In Progress 유지합니다. 쿠키·토큰·사용자 식별자는 증거 기록에 남기지 않았습니다.
```

#### 댓글 e3865666-7785-4633-9114-464783930188

```json
{
  "id": "e3865666-7785-4633-9114-464783930188",
  "attachments": [],
  "createdAt": "2026-10-05T09:01:00.100Z",
  "updatedAt": "2026-10-05T09:00:59.703Z",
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
부모 통합 완료: 검증한 source 68149d5a를 서버 PRO에 local squash한 커밋은 dda89f74입니다. 합치는 과정에서 spotlessCheck/build 관문을 다시 실행하여 통과했고(동일 tree여서 test는 Gradle up-to-date), 직전 clean openapi3 전체 실행의 2,741개 테스트 실패/오류/skip 0 결과를 사용합니다.

spec과 서버 생성 계약은 docs main 232f8f0에 먼저 반영했습니다. APP902는 이 owner 생성 계약으로 실제 Orval 클라이언트를 생성하여 웹 전체 검증 중입니다. 서버 dev 통합/운영 배포 및 브라우저/데스크톱 실제 인증 검증이 남아 In Progress를 유지합니다.
```

#### 댓글 c0640962-c684-4cae-8505-a4a74c763778

```json
{
  "id": "c0640962-c684-4cae-8505-a4a74c763778",
  "attachments": [],
  "createdAt": "2026-10-05T08:59:30.898Z",
  "updatedAt": "2026-10-05T08:59:30.857Z",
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
## ④ 검증·리뷰

`./gradlew clean openapi3 spotlessCheck build --max-workers=2`를 한 worktree에서 순차 실행하여 3분 25초에 통과했습니다. 전체 2,741 tests, failures/errors/skipped 모두 0입니다. 이 중 MCP 34개와 auth 70개도 통과했습니다. 생성 REST 계약은 83 paths(public 68/internal 15)이며 `getAuthSession`은 빈 security, state enum, optional user와 nullable image를 확인했습니다.

JWT 입력 오류만 정상 상태로 분기하고 decoder 인프라·DAO 오류는 전파하는 집중 검사, 실제 HTTP 만료·불량·삭제 계정·Bearer 무시·정확한 메서드/path 보호·Set-Cookie 부재·세션 무변경 회귀를 확인했습니다. refresh 테스트는 Clock.fixed로 바꾸고 정확한 만료 경계 및 reason을 단언합니다. 로그 회귀는 고정 reason을 포함하면서 원문 메시지·cause·stack을 노출하지 않는지 확인했습니다.

`codex exec review --uncommitted` 독립 리뷰는 수정이 필요한 결함을 찾지 못했습니다. 다른 Gradle 실행과의 충돌을 막기 위해 리뷰에서는 테스트를 실행하지 않았으며 로컬 전체 실행이 검증 근거입니다. 최초 테스트 작성 중 MockK import/lint 및 HS256 만료 JWT fixture의 기본 RS256 인코딩 전제를 수정한 뒤 집중 검사와 최종 전체 검증을 완료했습니다.

실제 Google 로그인 및 웹 소비자의 production 검증은 APP-891/893/902 통합·배포 후 부모 작업자가 이어갑니다. API 구현과 생성 계약은 준비됐으며 아직 서버 배포는 하지 않았습니다.
```

#### 댓글 3d4124f7-7494-4275-8f70-9fdbf7196408

```json
{
  "id": "3d4124f7-7494-4275-8f70-9fdbf7196408",
  "attachments": [],
  "createdAt": "2026-10-05T08:59:29.470Z",
  "updatedAt": "2026-10-05T08:59:29.424Z",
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
## ③ 구현

`feat/app-901/session-probe` @ `68149d5a127255b828770084bf715e17f7ebc94f`에 구현했습니다. 부모 작업자의 최신 서버 후보 `22fd0fb5`로 rebase했으며 이전 검증 코드와 tree `e47796c084a5592c48837bfaa3be197694e4bffd`가 정확히 동일합니다. 원본 dev와 APP-891 작업 폴더는 변경하지 않았습니다.

GET `/v1/auth/session`은 실제 access 쿠키를 검증하고 `authenticated`·`anonymous`·`refresh_required`를 반환합니다. `user`는 authenticated에서만 제공합니다. 정확한 GET만 resource resolver를 우회하며 Bearer 헤더, refresh 쿠키 존재를 인증 권한으로 사용하지 않습니다. 읽기 요청은 refresh DB 상태와 쿠키를 변경하지 않습니다. 내부 refresh 거절 reason을 고정 enum으로 구분하며 실패 메시지의 사용자·세션 식별자를 제거했습니다.

생성 owner 계약은 docs `docs/app-901/session-probe` @ `31e2fb99054f335228e5ce9d943a286849fe2656`, `contracts/specs/openapi3-server.yml`에 checkpoint했습니다. APP-902 작성자에게 전달했습니다. 서버 원격 push·PR·배포와 docs land는 부모 작업자의 통합 조율을 기다립니다.
```

#### 댓글 4c4c66d9-b782-4a80-89dc-05856c52e2e7

```json
{
  "id": "4c4c66d9-b782-4a80-89dc-05856c52e2e7",
  "attachments": [],
  "createdAt": "2026-10-05T08:50:01.703Z",
  "updatedAt": "2026-10-05T08:50:01.678Z",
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
## ① 착수

설계 `docs/app-901/session-probe` @ `3c992cb`, `projects/_미분류/APP-901/spec.md`를 현재 인증 코드와 대조했습니다. 독립 서버 worktree의 `feat/app-901/session-probe`에서 진행합니다. 계획 첫 커밋은 `59c61983`, `docs/issues/APP-901-session-probe/plan.md`입니다. 부모 작업자의 통합 조율 지시에 따라 서버 원격 push와 배포는 보류합니다.

정확한 GET 탐침만 쿠키 기반 JWT 검증을 직접 수행하고, 내부 refresh reason은 기존 401 계약을 유지합니다. 입력/인프라 오류 구분, 쿠키·DB 무변경 및 메서드 범위를 검증한 뒤 `./gradlew spotlessCheck build`, clean OpenAPI 생성과 owner 계약 미러, 독립 리뷰를 진행합니다.
```

#### 댓글 ecf8c96e-e587-44ef-b63f-75eeb2f0f8df

```json
{
  "id": "ecf8c96e-e587-44ef-b63f-75eeb2f0f8df",
  "attachments": [],
  "createdAt": "2026-10-05T08:45:13.435Z",
  "updatedAt": "2026-10-05T08:45:13.393Z",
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
② 설계 확정: GET /v1/auth/session 읽기로 익명·유효 사용자·갱신 후보를 구분합니다. refresh 존재는 후보이며 권한이 아니고 GET은 토큰·DB 세션을 바꾸지 않습니다. exact GET만 decoder bypass, 실제 access cookie 검증은 기존 decoder를 재사용합니다. 입력 BadJwt 오류만 상태로 바꾸고 인프라 오류는 전파하며 삭제계정은 익명입니다. 기존 POST refresh 실패 사유는 비밀 없는 내부 enum 로그로 분리하고 API 401은 유지합니다. spec `docs/app-901/session-probe` @3c992cb, `projects/_미분류/APP-901/spec.md`. 서버 담당자가 별도 worktree plan/구현을 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-901",
  "uuid": "454e49ec-d475-40da-94de-e63bc1218185",
  "title": "첫 방문과 만료 세션을 구분하는 인증 상태 API 제공",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-901/첫-방문과-만료-세션을-구분하는-인증-상태-api-제공",
  "gitBranchName": "feature/app-901-첫-방문과-만료-세션을-구분하는-인증-상태-api",
  "createdAt": "2026-10-05T08:41:36.498Z",
  "updatedAt": "2026-10-05T14:49:28.550Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T14:49:28.527Z",
  "startedAt": "2026-10-05T08:44:35.261Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "1259be84-3305-4df3-9195-0a706826b253",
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
      "startedAt": "2026-10-05T08:41:36.498Z",
      "endedAt": "2026-10-05T08:44:35.281Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T08:44:35.281Z",
      "endedAt": "2026-10-05T14:49:28.544Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T14:49:28.544Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-896",
        "title": "Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리"
      },
      {
        "id": "APP-891",
        "title": "브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)"
      },
      {
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      }
    ],
    "duplicateOf": null
  }
}
```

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

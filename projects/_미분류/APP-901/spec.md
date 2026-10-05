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

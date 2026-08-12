- 날짜: 2026-07-23 (근거: APP-122 완료일 · 설계 문서의 "구현 중 뒤집힌 결정" 절 날짜)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: APP-73, APP-121, APP-122

## 요약
APP-121이 `X-Internal-Token` 검증을 컨트롤러 메서드마다 심어 놔서 기본값이 "열림"이었고, 실제로
분석 콜백이 무인증이라 분석 결과 위조가 가능했다. `/internal/**` 전용 Security 필터 체인을 두어
기본값을 "닫힘"으로 뒤집고, 토큰을 상수 시간 비교하며 토큰이 비면 기동 자체를 실패시킨다.

## 맥락
APP-121이 internal 조회 API에 `X-Internal-Token` 검증을 컨트롤러 메서드마다 심어 놨다. 기본값이 "열림"이라 새 엔드포인트를 추가하며 잊으면 조용히 무인증이 된다. 실제로 분석 콜백(`POST /internal/v1/callbacks/analyses/{id}`)이 무인증이었고, 분석 결과 위조가 가능했다.

## 결정
`securityMatcher("/internal/**")`인 Security 필터 체인을 하나 더 두고(`@Order(1)`), `InternalTokenAuthenticationFilter`가 `X-Internal-Token`을 `MessageDigest.isEqual`로 상수 시간 비교한다. **기본값이 닫힘**이라 새 경로가 자동으로 보호된다. 토큰이 빈 문자열이면 기동을 실패시킨다. 계약에는 operation 파라미터가 아니라 `apiKey` security scheme으로 표현한다.

구현 중 세 가지가 반대로 확정됐다.
- 필터를 `@Component` 빈으로 두지 않는다. 빈이면 Boot가 서블릿 필터로도 자동 등록해 `/internal` 밖에서도 돌고, 유효 토큰이 함께 오면 쿠키 인증 주체를 덮어쓴다.
- 계약 정규화는 경로 목록이 아니라 `/internal/` 접두사로 판정한다. 목록을 손으로 관리하면 "등록을 잊으면 어긋나는" 구조를 계약 쪽에 다시 만든다.
- 인증을 `SecurityContextHolder`뿐 아니라 요청 저장소에도 저장한다. `OncePerRequestFilter`는 ASYNC 재dispatch에서 안 돌고 `AuthorizationFilter`는 돌아서, `/internal`에 SSE가 하나 생기면 정상 호출이 거부된다.

## 대안
- 메서드별 검증 유지(APP-121 방식): 이미 한 번 실패했다.
- 서블릿 필터 직접 등록: 401 본문을 손으로 써야 하고 다른 401과 형식이 갈라진다.
- `HandlerInterceptor`: 보안 이후라 늦다.

## 감수한 것
Security 설정이 두 체인으로 갈렸고, 필터를 빈으로 두면 안 된다는 함정을 안고 간다. 무심코 `@Component`를 붙이면 `/internal` 밖에서도 돌아 쿠키 인증 주체를 덮어쓴다. 인증을 `SecurityContextHolder`와 요청 저장소에 이중으로 저장한다. 그리고 계약이 바뀌어(콜백도 헤더 요구) **배포 순서 제약**이 생겼다 — server가 먼저 나가면 AI 콜백이 401을 받아 분석이 안 나온다.

## 이후
`InternalApiAccessHandler`, 전용 예외, 해당 DocsTest가 삭제됐다. 계약이 바뀌었으므로 heymoa-ai 반영 이슈를 신설하고 배포 순서 경고를 남겼다.

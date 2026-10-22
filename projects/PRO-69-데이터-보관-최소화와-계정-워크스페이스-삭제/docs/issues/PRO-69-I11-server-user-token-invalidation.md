---
draftId: PRO-69-I11
title: 사용자 단위 토큰 · 세션 무효화 — 검사 한 곳
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I11 — 사용자 단위 토큰 · 세션 무효화 — 검사 한 곳

## 배경

접근 토큰은 30분 상태 없는 JWT이고 검증은 DB를 보지 않는다. 세션은 토큰 해시로만 찾아 사용자 단위 폐기 수단이 없다. 세션 발급 지점은 웹 로그인·데스크톱 교환·refresh 셋이다. 이 이슈가 끝나면 탈퇴 즉시 같은 토큰의 모든 요청이 거절된다.

## 하는 것

- [ ] 사용자 단위 무효화 시각(제안 `users.tokens_invalid_before`)과 JWT `iat`를 비교하는 검사를 `jwtAuthenticationConverter` 또는 바로 뒤 필터 한 곳에 둔다. 요청마다 DB가 부담이면 Valkey 캐시(사건으로 무효화)
- [ ] MCP OAuth 동의 화면의 쿠키 필터(`AgentOAuthCookieAuthenticationFilter`)가 같은 검사를 쓴다
- [ ] `revokeAllByUserId`로 그 사용자의 세션을 모두 폐기한다
- [ ] 발급 지점 셋(`IssueSessionHandler`, `DesktopAuthHandler` 교환, `RefreshTokensService`)이 삭제된 사용자를 거절한다. 그 사용자의 미완료 데스크톱 인증 흐름을 소비 처리한다

## 안 하는 것

- SSE·WS 연결 종료: I12
- 탈퇴 API: I21

## 완료 기준

- [ ] 무효화 시각 뒤 같은 JWT로 REST가 401이다(테스트)
- [ ] 삭제된 사용자의 refresh·데스크톱 교환·웹 로그인이 거절된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/architecture.md`

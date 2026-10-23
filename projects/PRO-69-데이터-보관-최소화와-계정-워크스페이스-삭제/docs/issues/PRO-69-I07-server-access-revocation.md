---
draftId: PRO-69-I07
title: 탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I07 — 탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인

## 배경

접근 토큰은 30분 상태 없는 JWT이고 검증은 DB를 보지 않는다. 세션은 토큰 해시로만 찾아 사용자 단위 폐기 수단이 없다. 세션 발급 지점은 웹 로그인·데스크톱 교환·refresh 셋이다. SSE는 토큰 만료와 멤버십 재확인으로만 닫히고, WS는 핸드셰이크 한 번 뒤 토큰과 무관하게 산다. 탈퇴·워크스페이스 삭제는 되돌릴 수 없는데 refresh 쿠키는 30일 슬라이딩이라 쿠키 하나로 영구 삭제가 가능하다. 이 이슈가 끝나면 탈퇴 즉시 같은 토큰의 모든 요청과 실시간 연결이 끊긴다. 초안에 있던 「최근 Google 재로그인을 증명받은 삭제 요청만 받는다」는 2026-10-23 사용자 결정으로 뺐다.

## 하는 것

- [ ] 사용자 단위 무효화 시각(제안 `users.tokens_invalid_before`)과 JWT `iat`를 비교하는 검사를 `jwtAuthenticationConverter` 또는 바로 뒤 필터 한 곳에 둔다. 요청마다 DB가 부담이면 Valkey 캐시(사건으로 무효화). MCP OAuth 동의 화면의 쿠키 필터(`AgentOAuthCookieAuthenticationFilter`)도 같은 검사를 쓴다
- [ ] `revokeAllByUserId`로 그 사용자의 세션을 모두 폐기한다. 발급 지점 셋(`IssueSessionHandler`, `DesktopAuthHandler` 교환, `RefreshTokensService`)이 삭제된 사용자를 거절하고, 그 사용자의 미완료 데스크톱 인증 흐름을 소비 처리한다
- [ ] 사용자 세션 폐기 사건을 커밋 뒤 Valkey로 모든 인스턴스에 뿌린다. SSE는 기존 사용자 채널로, WS는 `session.principal.name` 색인을 더해 닫는다. 진행 중 녹음이 있으면 정상 종료(정산) 경로로 끝낸다
- [ ] 워크스페이스 삭제 때 그 워크스페이스 연결도 닫는다(멤버십 재확인으로 충분한지 spec에서 확인)
- [ ] ~~Google `prompt=login` + `max_age`로 재로그인을 시작하고 ID 토큰 `auth_time`을 서버가 검사해 짧은 수명의 증명을 발급한다. 증명은 요청한 사용자·작업 종류에 묶고 한 번만 쓴다(방식·유효 시간은 spec)~~ — **2026-10-23 사용자 결정으로 뺐다**(운영에 나가기 전 제거, 확인은 문구·이름 입력)
- [ ] 계약 미러를 갱신한다

## 안 하는 것

- 탈퇴·워크스페이스 삭제 API: I09·I10
- 화면: I12

## 완료 기준

- [ ] 무효화 시각 뒤 같은 JWT로 REST가 401이고, 삭제된 사용자의 refresh·데스크톱 교환·웹 로그인이 거절된다(테스트)
- [ ] 폐기 사건 뒤 다른 인스턴스의 SSE·WS 연결이 닫힌다(통합 테스트)
- [ ] ~~오래된 `auth_time`·다른 사용자·재사용 증명이 거절된다(테스트)~~ — 재로그인 증명을 뺐으므로 해당 없음
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/security.md`, `docs/contract.md`

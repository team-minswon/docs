---
draftId: PRO-54-I07
title: (2단계) OAuth 인가 서버 골격과 클라이언트 자체 등록
repository: heymoa-server
dependsOn: [PRO-54-I02]
---

# PRO-54-I07 — (2단계) OAuth 인가 서버 골격과 클라이언트 자체 등록

## 제품 결과

토큰 없이 MCP 주소만 등록한 에이전트(Claude Code·Codex CLI 등)가 HeyMoa 의 인가 서버를 스스로 찾아 클라이언트로 등록하고, 사용자를 브라우저의 HeyMoa 로그인과 web 동의 화면 앞까지 데려온다. 사용자는 토큰을 복사하지 않는다. 동의 뒤 위임 생성과 토큰 발급은 [I11](PRO-54-I11-oauth-token-and-delegation.md), 토큰 갱신은 [I14](PRO-54-I14-oauth-refresh-rotation.md)가 잇는다.

## 왜 필요한가

지금 `/mcp` 는 개인 토큰이 없으면 401 만 돌려주고, 에이전트에게 어디서 인가를 받으라고 알리지 않는다. HeyMoa 는 Google 로그인·Linear·GitHub 연동에서 남이 발급한 토큰을 받아 쓰기만 했고, 토큰을 발급하는 쪽이 된 적이 없다. claude.ai·ChatGPT 는 고정 헤더를 보내지 못해 OAuth 로만 붙는다([PRD 연결 방식](../../prd.md#연결-방식--개인-토큰에서-oauth-21-로)).

## 하는 것

- [ ] **인가 서버 구현을 ADR 로 남긴다** — Spring Security 7.1 에 합쳐진 인가 서버(Spring Authorization Server, 이하 SAS)를 쓰고, 토큰 저장은 HeyMoa 테이블로 바꾼다. 근거는 2026-10-05 실측(아래 「위험과 열린 질문」)과 기본값을 바꾼 지점이다
- [ ] **찾기 정보** — 인가 서버 메타데이터와 보호 리소스 메타데이터(`authorization_servers`·`scopes_supported` 포함)를 연다. 토큰 없는 `/mcp` 요청의 401 이 보호 리소스 메타데이터 위치를 알린다. 운영 ALB 뒤에서도 공개 주소(`https://api.heymoa.app`)로 적힌다
- [ ] **클라이언트 자체 등록(DCR, RFC 7591)** — 인증 없이 등록을 받되 HeyMoa scope 만 허용하고, 돌아갈 주소는 loopback(`127.0.0.1`·`localhost`)과 https 만 받는다. 등록 횟수에 상한을 두고, 토큰을 한 번도 받지 않은 등록은 정리한다
- [ ] **인가 요청** — 인가 코드 + PKCE(S256)만 받는다. 돌아갈 주소는 등록한 값과 정확히 일치해야 하고, loopback 은 포트만 달라도 받는다(Claude Code 는 `localhost` 의 임의 포트를 쓴다). 인가 코드는 짧게, 한 번만 쓰인다
- [ ] **사람 확인은 서버 세션 없이** — 지금 로그인 쿠키로 사람을 확인한다. 로그인하지 않았으면 web 로그인으로 보내고, 로그인 뒤 같은 인가 요청으로 돌아오게 한다(web 쪽 경로는 [I08](PRO-54-I08-web-consent-screen.md)). ECS 태스크가 여럿이어도 한 인가 흐름이 어느 태스크에 닿든 이어진다
- [ ] **동의는 web 화면으로 넘긴다** — 동의가 필요한 요청은 web 동의 화면 주소로 보낸다. 동의 결과 처리와 위임 생성은 I11 이다
- [ ] **켜는 시점을 설정으로 둔다** — 401 의 메타데이터 안내와 인가·등록 엔드포인트는 설정으로 켜고, 동의 화면(I08)과 토큰 발급·갱신(I11·I14)이 운영에 나간 뒤 켠다. 먼저 켜면 개인 토큰이 만료된 Claude Code 가 401 안내를 보고 아직 없는 동의 화면으로 사용자를 데려간다
- [ ] **경계 문서** — docs `contracts/server-agent.md` 에 인가 서버 엔드포인트·메타데이터·401 안내를 더한다

## 안 하는 것

- 위임 연결과 토큰 발급 — I11, 토큰 갱신 — I14. 이 초안만으로는 동의 화면 앞에서 멈춘다
- 동의 화면 — web 몫이다(I08)
- CIMD(클라이언트가 자기 정보 URL 을 `client_id` 로 쓰는 등록 방식) — I13. 지원한다고 알리지 않으면 클라이언트는 DCR 로 붙는다
- 토큰 조회(introspection)·철회(revocation) 엔드포인트 — MCP 클라이언트의 연결 흐름에 쓰이지 않는다. 끊기는 위임 회수로 한다

## 완료 기준

- [ ] 설정을 켠 환경에서 토큰 없는 `POST /mcp` 가 401 과 `WWW-Authenticate: Bearer resource_metadata=…` 를 돌려주고, 두 메타데이터가 공개 주소로 응답한다(`curl` 로 확인). 끈 환경에서는 지금과 같은 401 이다
- [ ] 시험: 공개 등록 성공 / 다른 scope·원격 http 주소·`javascript:` 주소 거절 / 상한 초과 거절
- [ ] 시험: 로그인 안 한 인가 요청은 web 로그인으로, 로그인한 요청은 web 동의 화면 주소로 간다. 어느 응답에도 서버 세션 쿠키가 없다
- [ ] 시험: 돌아갈 주소 불일치, PKCE 없음·`plain` 은 거절하고, loopback 의 다른 포트는 받는다
- [ ] 로컬에서 Codex CLI 의 `codex mcp add heymoa --url …` 가 등록을 마치고 로그인 주소를 연다

## 관련 문서

- PRD: [`prd.md`](../../prd.md) — 「연결 방식」, 「하는 것 · 2단계」
- ADR: [ADR-0024](../../../../adr/0024-mcp-stateless-servlet.md) — MCP 의 세션 없는 서블릿 전송. 이 초안이 인가 서버 ADR 을 새로 더한다
- 경계 문서: [`contracts/server-agent.md`](../../../../contracts/server-agent.md)

## 위험과 열린 질문

2026-10-05 실측(Spring Boot 4.1.1 · Spring Security 7.1.1 · Jackson 3, 같은 DB 를 쓰는 인스턴스 둘)에서 Codex CLI 0.160 의 `codex mcp login` 이 끝까지 성공했다. 다만 SAS 기본값 그대로는 막히는 자리가 있어 착수 때 함께 바꾼다.

- 공개 등록에 scope 가 있으면 등록을 거절한다. 보호 리소스 메타데이터가 scope 를 알리면 Codex 는 그 scope 를 넣어 등록하므로 그대로는 붙지 않는다. 빈 scope 거절 수정(spring-security#19765)은 2026-10-05 기준 7.1.x 에 없다
- 인가 엔드포인트 필터가 쿠키 토큰 인증 필터보다 먼저 돌아, 지금 방식 그대로면 로그인한 사람도 「로그인 안 됨」이 된다. 쿠키 인증을 그 앞에 둬야 한다
- HeyMoa 로그인 주체(`UserAuthenticationToken`)는 Jackson 3 허용 목록 밖이라 인가 기록을 읽을 때 실패한다. 인가 서버 쪽에서는 표준 주체로 바꾼다
- SAS 가 주는 테이블 스키마는 `blob` 이라 PostgreSQL 에서 그대로 돌지 않는다. 마이그레이션을 따로 쓴다
- web·server 의 로그인 `returnTo` 는 상대 경로만 받는다(열린 리다이렉트 방어). 로그인 뒤 server 인가 요청으로 돌아오는 길은 web 안의 경로를 거친다 — 방어를 풀지 않는다

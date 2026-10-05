---
draftId: PRO-54-I14
title: (2단계) OAuth refresh 토큰 교체와 재사용 감지
repository: heymoa-server
dependsOn: [PRO-54-I11]
---

# PRO-54-I14 — (2단계) OAuth refresh 토큰 교체와 재사용 감지

## 제품 결과

OAuth 로 붙은 에이전트가 access 토큰이 만료된 뒤에도 사용자를 다시 로그인시키지 않고 이어 쓴다. 이미 교체된 refresh 토큰이 다시 쓰이면 — 빼낸 쪽과 원래 에이전트 중 한쪽이 옛 토큰을 쓰게 되므로 — 그 연결이 끊기고, 연결 화면에서 왜 끊겼는지 구분된다.

## 왜 필요한가

[I11](PRO-54-I11-oauth-token-and-delegation.md)은 짧은 access 토큰만 준다. 그대로면 Claude Code·Codex CLI 사용자는 토큰이 만료될 때마다 브라우저에서 다시 허락해야 한다. 이 에이전트들은 client secret 없는 공개 클라이언트로 붙는데, Spring Authorization Server(SAS) 기본값은 공개 클라이언트에 refresh 토큰을 주지 않고 갱신 요청도 받지 않는다. MCP 사양은 공개 클라이언트의 refresh 토큰을 쓸 때마다 바꾸라고 요구한다.

## 하는 것

- [ ] 공개 클라이언트(`token_endpoint_auth_method=none`)에도 refresh 토큰을 준다
- [ ] 공개 클라이언트의 갱신 요청(`client_id` 만 실린 `grant_type=refresh_token`)을 받는다. 등록된 공개 클라이언트일 때만 받는다
- [ ] refresh 토큰은 쓸 때마다 새로 바꾸고, 이전 access 토큰은 무효가 된다
- [ ] 이미 바뀐 refresh 토큰이 다시 오면 탈취로 보고 그 위임을 회수한다. 회수 사유를 따로 남겨 연결 화면이 사용자 회수·멤버십 종료와 구분한다
- [ ] refresh 토큰은 I11 과 같이 digest 로만 저장한다
- [ ] 위임 판정이 refresh 토큰 수명보다 앞선다 — 회수·만료·멤버십 종료된 위임의 refresh 요청은 거절한다

## 안 하는 것

- 토큰 철회(revocation) 엔드포인트 — 끊기는 위임 회수로 한다
- 연결 화면의 회수 사유 표시 — web 몫이다(I12)

## 완료 기준

- [ ] 시험: access 토큰 만료 뒤 refresh 토큰으로 새 토큰을 받아 도구를 호출한다. refresh 토큰과 access 토큰이 모두 바뀐다
- [ ] 시험: 바뀌기 전 refresh 토큰을 다시 쓰면 위임이 회수되고, 그 위임의 access·refresh 토큰이 모두 거절된다. 회수 사유가 재사용 감지로 남는다
- [ ] 시험: 회수·만료·멤버십 종료된 위임의 refresh 요청은 거절된다
- [ ] 시험: 등록되지 않은 `client_id`, 기밀 클라이언트를 사칭한 `client_id` 만의 갱신 요청은 거절된다
- [ ] 시험: 같은 DB 를 쓰는 인스턴스 둘에 갱신을 번갈아 보내도 이어진다
- [ ] 로컬에서 Codex CLI 가 만료를 지나도 다시 로그인하지 않고 도구를 호출한다

## 관련 문서

- PRD: [`prd.md`](../../prd.md) — 「연결 방식」, 「정한 것」 3
- 경계 문서: [`contracts/server-agent.md`](../../../../contracts/server-agent.md)

## 위험과 열린 질문

- **감지의 한계** — 빼낸 refresh 토큰을 공격자가 먼저 쓰고 원래 에이전트가 그 뒤로 갱신하지 않으면, 공격자의 갱신은 정상 갱신과 구분되지 않아 감지하지 못한다. 원래 에이전트가 다음에 갱신할 때 옛 토큰이 되어 그때 끊긴다. 이 한계는 refresh 토큰 교체 방식 자체의 것이다
- 2026-10-05 실측에서 SAS 의 refresh 토큰 생성기와 클라이언트 인증 자리를 바꿔 공개 클라이언트 갱신이 동작하는 것을 확인했다. 재사용 감지는 SAS 에 없어(옛 refresh 는 거절만 되고 새 토큰은 살아 있다) 직접 만든다
- 정상 클라이언트가 네트워크 재시도로 같은 refresh 토큰을 두 번 보내면 재사용으로 판정돼 연결이 끊긴다. 짧은 유예를 둘지는 spec 에서 정한다

---
draftId: PRO-54-I13
title: (2단계 이후) 클라이언트 정보 문서(CIMD)로 등록 없이 연결
repository: heymoa-server
dependsOn: [PRO-54-I07]
---

# PRO-54-I13 — (2단계 이후) 클라이언트 정보 문서(CIMD)로 등록 없이 연결

## 제품 결과

Claude·ChatGPT 같은 에이전트가 자기 정보를 담은 문서의 URL 을 `client_id` 로 써서 HeyMoa 에 등록 없이 붙는다. 동의 화면 API 가 그 URL 의 도메인(예: `claude.ai`)을 돌려줘, 화면이 실제로 그 회사의 에이전트인지 보여 줄 근거가 생긴다. HeyMoa DB 에 등록 행이 쌓이지 않는다. 화면에 도메인을 보이는 일은 web 이라, 이 초안을 발행할 때 web 초안을 함께 만든다.

## 왜 필요한가

2단계는 클라이언트 자체 등록(DCR, [I07](PRO-54-I07-oauth-authorization-server.md))으로 시작한다. DCR 은 에이전트가 이름을 스스로 적어 사칭할 수 있고, claude.ai 는 연결할 때마다 새로 등록해 행이 쌓인다. MCP 사양(2026-07-28 판)은 CIMD(Client ID Metadata Document)를 권장하고 DCR 을 줄여 갈 대상으로 표시했다. SAS 에는 CIMD 가 없다(spring-security#18375).

**발행 조건**: 아래 중 하나가 생기면 발행한다. 그전에는 초안으로만 둔다.

- 연결 대상 클라이언트(Claude Code·Codex CLI·claude.ai·ChatGPT) 중 하나가 DCR 을 받지 않는다
- 동의 화면의 에이전트 이름 사칭이나 쓰지 않는 등록 누적이 실제 문제가 된다

## 하는 것

- [ ] 인가 서버 메타데이터에 CIMD 지원을 알린다(클라이언트는 이 표시와 `token_endpoint_auth_methods_supported` 의 `none` 이 있을 때만 CIMD 를 고른다)
- [ ] `client_id` URL 의 문서를 가져와 확인한다 — https 만, 내부 주소로 가지 않게(SSRF 방어), 크기·응답 시간 상한, 캐시
- [ ] 문서에 적힌 돌아갈 주소와 인가 요청의 주소가 맞는지 확인한다
- [ ] 동의 화면이 쓰는 API 가 `client_id` 의 도메인을 돌려준다

## 안 하는 것

- DCR 제거 — 클라이언트가 DCR 만 쓰는 경우를 막지 않는다
- 동의 화면에 도메인 표시 — web 이다. 돌아갈 주소의 호스트(`localhost` 등)로는 대신할 수 없어, 발행할 때 web 초안을 따로 만든다

## 완료 기준

- [ ] Claude Code 가 CIMD 로 붙는다(서버 로그의 `client_id` 가 URL)
- [ ] 시험: http URL·내부 주소·상한을 넘는 문서·돌아갈 주소 불일치가 각각 거절된다

## 관련 문서

- PRD: [`prd.md`](../../prd.md) — 「열린 결정」

## 위험과 열린 질문

- 클라우드 egress IP 에서 `claude.ai` 의 클라이언트 문서를 가져오면 403 이 나는 사례가 보고돼 있다(anthropics/claude-code#84263). AWS 에서 가져올 수 있는지 착수 때 실측한다

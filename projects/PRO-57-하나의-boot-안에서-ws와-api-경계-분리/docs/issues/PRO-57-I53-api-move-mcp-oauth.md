---
draftId: PRO-57-I53
title: api 모듈 이전 — MCP · OAuth 인가 서버 · 에이전트 위임 컨트롤러
repository: heymoa-server
dependsOn: [PRO-57-I52]
---

# PRO-57-I53 — api 모듈 이전 — MCP · OAuth 인가 서버 · 에이전트 위임 컨트롤러

## 배경

외부 에이전트 연결은 자체 보안 체인(`McpSecurityConfig`·`AgentOAuthSecurityConfig`)과 필터·핸들러를 가지며 운영에서 켠 기능이다(APP-932). 일반 컨트롤러 이동과 섞이면 인증 회귀의 원인을 가를 수 없다.

## 하는 것

- [ ] `agentdelegation` 의 `presentation` 중 api·mcp·oauth(보안 체인, 필터, 토큰 엔드포인트 핸들러)를 api 모듈로 옮긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 보안 체인의 경로·순서·필터 변경
- OAuth 설정값·켜짐 플래그 변경
- 스케줄러 이동(I55)
- 계약 변경

## 완료 기준

- [ ] `agentdelegation/presentation` 의 mcp·oauth 아래 테스트(`AgentOAuthAuthorizationServerIT`·`AgentOAuthTokenFlowIT`·`AgentOAuthDisabledTest`·`McpToolsIT` 등)가 기준선과 같은 통과·실패 목록이다
- [ ] `ApplicationYamlTest` 가 통과하고 외부 에이전트 OAuth 설정 키의 기본값이 이동 전과 같다
- [ ] `./gradlew :api:build` 가 공용 계층만으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

체인 순서와 자동 구성 제외가 모듈이 달라져도 같아야 한다. 병합 뒤 lab 에서 인가 코드에서 토큰 발급까지의 흐름을 이동 전후 한 번씩 확인한다(운영에서는 시험하지 않는다). 병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-987, heymoa-server PR #402(프로젝트 브랜치에 squash `47d37faf`).

- `agentdelegation/presentation` 의 `api`·`mcp`·`oauth` 27개 파일을 `git mv` 로 `api/src/main/kotlin/<같은 경로>` 에 옮겼다. 내용 불변(보안 체인의 경로·순서·필터, OAuth 설정값·켜짐 플래그 불변). `api/build.gradle.kts` 에 `libs.mcp` 한 줄만 더했다(컴파일러가 요구, 루트에 이미 같은 버전으로 선언). 정리 스케줄러(`presentation/scheduler`)는 APP-998 이 이미 옮겼고, 이 아래 테스트는 초안 지침대로 조립 모듈에 뒀다. 규칙 문서는 `architecture.md` 한 줄·`AGENTS.md` 한 줄.
- 체인 순서와 자동 구성 제외(컴파일이 못 막는 결합): `FilterChainProxy` 의 체인·매처·필터 목록을 출력하는 임시 시험(커밋하지 않고 삭제)을 이동 전·후에 돌렸고 출력이 같았다. 순서는 0 actuator, 1 `/internal/**`, 2 `/mcp`(@Order 2), 3 에이전트 OAuth(@Order 3), 4 any 다. 자동 구성 제외는 루트 `application.yml` 에 그대로 있고(건드리지 않아 외부 에이전트 OAuth 설정 키 기본값도 같음, `ApplicationYamlTest` 통과), STOMP 핸드셰이크 인증 시험도 목록이 같다.
- 테스트: 직전 커밋 `375cb2c6` 을 별도 워크트리에서 전체 빌드해 맞대 3024건이 완전히 같았다(감소·개명·실패 0). `AgentOAuthAuthorizationServerIT`·`AgentOAuthTokenFlowIT`·`AgentOAuthDisabledTest`·`McpToolsIT` 등 OAuth·MCP 관련 12개 클래스 77건이 전부 통과했다.
- `:api:build` 가 core 만으로 통과하고 조립 클래스 import 0건. 계약 해시 동일, 리스너 83줄·인벤토리 1473줄 동일, kover 에 `presentation/{api,mcp,oauth}` 클래스 25개, 실행 jar `BOOT-INF/lib/api.jar`, `docker build` 통과. 임시 PostgreSQL·Valkey 로 `local` 프로필(agent-oauth 켜짐) 단일 jar 기동: `/actuator/health` UP, 로그 ERROR/Exception 0줄, 무인증 `/v1/users/me`·`/internal/x`·`/mcp` 는 401, 인가 서버·보호 리소스 메타데이터는 200. 허용 목록 삭제·추가 0줄. `clean spotlessCheck build` 전체 통과(3분 38초, APP-1002 병합 후 head `025e808f` 위로 rebase 하며 `architecture.md`·`AGENTS.md` 충돌은 양쪽 문장을 합쳐 풀었다).
- 초안과 달라진 점은 없다. APP-944 의 `baseline/*.txt` 는 `c0c98a8a` 기준이라 그 뒤 변화로 이미 달라져 있어 직전 커밋 대 이동 후로 맞댔다.
- 남은 일: 초안이 요구한 「병합 뒤 lab 에서 인가 코드부터 토큰 발급까지의 흐름을 이동 전후 한 번씩 확인」은 이 이슈에서 하지 않았다(운영에서는 시험하지 않음). I47·I59 의 최종 점검에서 확인한다. `architecture.md` 모듈 절·`AGENTS.md`·`api/build.gradle.kts` 는 I33 이 또 고친다.

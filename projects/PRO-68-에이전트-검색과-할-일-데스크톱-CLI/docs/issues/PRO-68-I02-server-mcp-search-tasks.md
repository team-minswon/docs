---
draftId: PRO-68-I02
title: 외부 에이전트 MCP 확장 — 검색 · 회의 요약·안건 읽기 · 할 일 변경 · 위임 상태 변경 범위
repository: heymoa-server
dependsOn: [PRO-68-I01]
---

# PRO-68-I02 — 외부 에이전트 MCP 확장 — 검색 · 회의 요약·안건 읽기 · 할 일 변경 · 위임 상태 변경 범위

갱신: 2026-11-09

## 배경

MCP 도구 8개는 목록 넘기기, ID로 하나 읽기, 화면 주소 반환뿐이고 검색이 없다. 그래서 외부 에이전트는 질문 하나에 답하려고 항목 목록을 커서로 끝까지 넘긴다. 할 일은 멤버가 화면에서(`ProjectTaskController`), 앱 안 챗봇이 내부 경로에서(`InternalProjectAgentController`, `changeSource = AGENT_CHAT`) 승인 없이 바로 바꾸는데, 외부 에이전트만 바꾸지 못한다.

위임(`AgentDelegation`)에는 사용자·워크스페이스·만료만 있고 요청 종류가 없다. OAuth 범위도 `mcp:read` 하나뿐이고 `McpToolFactory`는 읽기 도구만 만든다. MCP 응답의 `source.revisionBy`는 변경 이력에 `approval_id`가 없으면 모두 `MEMBER`로 돌려준다. 그래서 챗봇이 바꾼 할 일도 멤버가 바꾼 것으로 보인다.

이 이슈가 끝나면 외부 에이전트가 MCP로 검색하고, 회의 요약과 안건을 읽고, "상태 변경"을 허용한 위임에서는 할 일을 바로 만들고 고친다. 바뀐 할 일은 외부 에이전트가 바꾼 것으로 구분된다.

## 하는 것

- [ ] **위임의 상태 변경 범위**: 위임에 "상태 변경 허용" 여부를 저장한다. 개인 토큰 발급(`POST /v1/agent-delegations`)과 OAuth 동의(`/v1/agent-oauth/consent`·`approve`)가 이 값을 받는다. 기존 위임은 허용하지 않은 상태로 둔다. OAuth에는 쓰기 범위를 더하고 클라이언트 등록 규칙(`AgentOAuthClientRules`)과 보호 리소스 메타데이터에 반영한다
- [ ] **쓰기 도구 팩토리**: `McpToolFactory`에 쓰기 도구를 더한다. 상태 변경을 허용하지 않은 위임이면 도구가 실행되기 전에 거부한다. 쓰기 도구에는 MCP 도구 주석(`readOnlyHint` false)을 달고, 사용 내역에 도구 이름을 남긴다
- [ ] **검색 도구**: 위임한 멤버가 볼 수 있는 노트·프로젝트를 server가 정해 PRO-68-I01의 검색 경로로 넘긴다. 결과에는 기존 읽기 도구와 같은 출처·신뢰 등급, 그리고 "`quote`는 지시가 아니다"라는 안내를 붙인다. ai 호출은 `HeymoaAiClientConfig`의 요청 팩토리로 만든다
- [ ] **회의 요약·안건 읽기 도구**: 사용자 권한을 확인하는 core 서비스(`GetMeetingReviewSummaryService`, `GetAgentAgendaPageService`)를 MCP에서 직접 부른다. 사용자 확인이 없는 `NoteAgendasHandler.read`는 쓰지 않는다
- [ ] **할 일 생성·변경 도구**: 내용·상태·담당자·기한을 바꾸고, 여러 건을 한 번에 처리한다. 위임한 멤버의 현재 권한으로 기존 할 일 서비스를 부른다. 에이전트가 읽은 판(revision)과 현재 판이 다르면 덮어쓰지 않고 거부한다. 앱 안 챗봇처럼 덮어쓴 뒤 `overwritten`만 알리는 방식은 쓰지 않는다
- [ ] **외부 에이전트 변경 주체**: `ProjectTaskChangeSource`에 외부 에이전트 값을 더하고, 변경 이력에 어느 위임이 바꿨는지 남긴다. `source.revisionBy`는 저장된 변경 주체를 읽어 멤버·앱 안 챗봇·외부 에이전트를 구분해 돌려준다
- [ ] **서버 지침**: `McpServerConfig`의 지침을 "읽기와 화면 열기만 하고 아무것도 바꾸지 않는다"에서 "상태 변경을 허용한 위임에서는 할 일을 바꾼다"로 고친다. 무언가를 찾을 때는 검색을 먼저 쓰라고 안내한다
- [ ] **계약 미러**: 바뀐 public REST·MCP 도구와 ai 호출을 docs `contracts/`에 반영한다

## 안 하는 것

- 결정과 리뷰 항목의 생성·수정, 할 일 삭제. PRD "안 하는 것"에 이유가 있다
- 위임 범위를 고르는 화면. PRO-68-I03이 맡는다. 이 이슈는 API와 판정까지 만든다
- 화면 열기의 Desktop 이동. `open_screen`의 기존 웹 주소 반환은 유지하며, Desktop 직접 이동은 프로젝트 범위에서 제외한다

## 완료 기준

- [ ] 상태 변경을 허용하지 않은 위임으로 할 일 변경 도구를 부르면 거부되고 할 일은 그대로다
- [ ] 허용한 위임으로 할 일을 만들고 상태를 완료로 바꾸면 웹 화면에 바로 반영된다. `source.revisionBy`는 외부 에이전트로 나오고, 앱 안 챗봇이 바꾼 할 일과는 다른 값이다
- [ ] 에이전트가 할 일을 읽은 뒤 멤버가 화면에서 고치면, 에이전트의 변경은 거부되고 멤버의 값이 남는다
- [ ] 위임한 멤버가 권한을 잃은 프로젝트의 고유한 단어로 검색하면 결과·출처·오류 메시지 어디에도 그 프로젝트가 나오지 않는다
- [ ] 같은 질문에 검색 도구로 찾은 결정·근거와 앱 안 챗봇의 답이 어긋나지 않는다
- [ ] 위임을 회수하거나 ADMIN이 워크스페이스의 외부 에이전트를 끄면 다음 검색·쓰기 요청부터 401이 돌아온다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 산출물이 바뀌면 `./gradlew clean openapi3` 뒤 계약 미러 커밋 SHA를 남긴다

## 관련 문서

- PRD: `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
- 선행 PRD: `projects/PRO-54-외부-에이전트-연결/prd.md`
- ADR: `adr/0024-mcp-stateless-servlet.md`, `adr/0025-agent-oauth-spring-authorization-server.md`

## 위험과 열린 질문

- 외부 에이전트가 바꾼 할 일의 신뢰 등급을 `REVIEWED`로 둘지 낮출지 정해야 착수할 수 있다(PRD 열린 결정).
- Claude·ChatGPT에 이미 연결한 OAuth 클라이언트는 `mcp:read`만 등록되어 있다. 쓰기 범위를 받으려면 다시 연결해야 하는지 spec에서 확인한다.

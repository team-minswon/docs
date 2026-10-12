---
draftId: PRO-57-I33
title: api 모듈 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리
repository: heymoa-server
dependsOn: [PRO-57-I32, PRO-57-I53, PRO-57-I55, PRO-57-I27]
---

# PRO-57-I33 — api 모듈 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리

## 배경

채팅 SSE 와 나머지 도메인의 컨트롤러·DTO 가 조립 모듈에 있다. 공용 보안 체인은 I52, MCP·OAuth 는 I53, 큐 소비자·스케줄러는 I55 가 먼저 옮겼다.

## 하는 것

- [ ] PRD 가 정한 api 소속 중 남은 것(채팅 SSE 와 스트림 펌프, agentchat·agentcontext·integration·diarization·notification·project·user 와 전사 REST 의 컨트롤러·DTO)을 api 모듈로 옮긴다
- [ ] 이동이 끝난 조립 모듈에 `Application` 과 설정·리소스만 남는지 확인한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 계약 변경
- 보안 체인·MCP·OAuth·스케줄러·소비자 이동(I52, I53, I55)

## 완료 기준

- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물과 `asyncapi.yml` 을 비교하면 차이가 없다
- [ ] 조립 모듈 `src/main/kotlin` 에 `presentation`·`domain`·`application` 아래 소스가 없고 `Application` 과 설정 클래스만 있다
- [ ] api 모듈에서 realtime 모듈 클래스를, realtime 모듈에서 api 모듈 클래스를 일부러 import 하면 `./gradlew build` 가 컴파일 오류로 실패한다(모든 클래스가 이동한 상태의 Q5 재확인, PRD 핵심 기준)
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

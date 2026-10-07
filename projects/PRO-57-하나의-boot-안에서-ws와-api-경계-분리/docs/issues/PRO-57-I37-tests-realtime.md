---
draftId: PRO-57-I37
title: 테스트 이동 3 — realtime 모듈
repository: heymoa-server
dependsOn: [PRO-57-I34, PRO-57-I31]
---

# PRO-57-I37 — 테스트 이동 3 — realtime 모듈

## 배경

WebSocket·STOMP·전사 단위 테스트는 realtime 에서 폐쇄된다.

## 하는 것

- [ ] realtime 단위·STOMP 테스트와 `AsyncApi*` 계약 테스트를 realtime 모듈로 옮긴다
- [ ] `asyncapi.yml` 을 realtime 모듈의 test 태스크 입력으로 선언한다(루트 `build.gradle.kts` 의 `inputs.file` 선언이 모듈로 간다)
- [ ] 공유 리소스(`openapi/proposal-schemas.yml`)는 I34 가 둔 위치에서 읽는다
- [ ] I22 의 되돌릴 목록에서 이 모듈로 옮긴 테스트만 쓰는 `internal` 선언(공개로 연 것)을 `internal` 로 되돌린다. 모듈 사이 main 코드가 쓰는 선언은 공개로 둔다
- [ ] `harness/rules/testing.md`·`api-contract.md` 의 해당 문장을 같은 PR 에서 고친다

## 안 하는 것

- 테스트 내용 변경
- realtime 모듈만 올린 Spring 컨텍스트 시험(포트 구현이 영속·외부 어댑터 모듈에 있어 기동하지 않는다. 통합 시험은 조립 모듈 컨텍스트를 쓴다)
- api 소유 보안 체인에 기대는 소켓 인증 시험의 이동(전체 컨텍스트 시험이라 조립 모듈에 남긴다)

## 완료 기준

- [ ] 테스트 수와 통과·실패 목록이 기준선과 같다
- [ ] `asyncapi.yml` 만 고친 뒤 realtime 모듈의 test 태스크가 UP-TO-DATE 가 아니라 다시 실행된다
- [ ] `npx --yes @asyncapi/cli validate asyncapi.yml` 가 통과하고 `asyncapi.yml` 이 기준선과 같다
- [ ] realtime 테스트 소스가 api 모듈 클래스를 import 하지 않는다(컴파일로 확인). `NoteTopicWebSocketDocsTest`·`NoteTopicEventListenerTest` 가 쓰던 api 응답 DTO 는 I17 에서 이미 바뀌어 있어야 한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

---
draftId: PRO-57-I19
title: presentation 의 infra 직접 의존 정리 — 모듈 경계를 넘는 것만 끊기
repository: heymoa-server
dependsOn: [PRO-57-I18, PRO-57-I50, PRO-57-I51]
---

# PRO-57-I19 — presentation 의 infra 직접 의존 정리 — 모듈 경계를 넘는 것만 끊기

## 배경

presentation 이 `infra` 를 직접 import 하는 파일이 있다(`rg -l 'import com[.]heymoa[.][a-z]+[.]infra' src/main/kotlin/com/heymoa/*/presentation`). 대부분은 api 나 realtime 에 함께 남을 어댑터·설정이라 같은 모듈의 어댑터를 쓰는 것은 막을 이유가 없다. 끊어야 하는 것은 api·realtime 이 볼 수 없는 모듈(영속·외부 어댑터)로 가는 import 와, 두 모듈이 함께 쓰는데 `infra` 패키지에 놓여 공용 계층으로 올려야 하는 타입(설정·지표)으로 가는 import 다(콜백 읽기·페이로드 DTO 는 앞쪽, 두 모듈이 쓰는 설정과 지표는 뒤쪽). `common` 아래는 I20 이 맡는다.

## 하는 것

- [ ] presentation 의 `infra` import 를 최종 소속(api 에 남음 / realtime 에 남음 / 공용 계층 / 외부 어댑터 모듈)별로 분류해 spec 에 표로 남긴다. 소속은 `docs/architecture.md` 의 api·realtime 표로 판정한다
- [ ] 같은 모듈에 남는 것은 코드를 바꾸지 않고 경계 규칙 테스트(I04)의 허용 항목에 「같은 모듈 내」로 표시한다
- [ ] 공용 계층·외부 어댑터 모듈로 가는 것만 포트나 공용 위치의 타입으로 바꾼다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 컨트롤러 이동
- 계약 변경

## 완료 기준

- [ ] spec 의 분류표에서 공용 계층·외부 어댑터 모듈로 가는 항목이 경계 규칙 테스트(I04)의 허용 목록에서 빠지고, 남은 항목은 모두 「같은 모듈 내」 표시가 있다
- [ ] 계약 산출물이 같은 `dev` 커밋의 이동 전 빌드와 차이가 없다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

I20 이 이 이슈를 선행으로 두지 않으므로 두 이슈가 presentation 의 같은 파일(`infra` 와 `common.infra` 를 둘 다 import 하는 파일. 착수 때 `rg` 로 찾는다)을 함께 바꿀 수 있다. 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-980

- PR: heymoa-server#389(프로젝트 브랜치 squash `f0343397`).
- 분류: 착수 때 허용 목록 22줄을 최종 소속별로 분류했고 표는 heymoa-server `docs/issues/APP-980-presentation-infra-direct-deps/plan.md` 에 있다.
- 포트로 끊은 것: `AgentChatStreamPump` 는 구현 클래스 대신 `AgentChatStreamReadPort` 를, `MeetingAnalysisCallbackReader` 는 `MeetingAnalysisResponseReadPort` 를 받는다. 프로젝트 쪽은 `ProjectAnalysisResponseReadPort` 를 새로 만들었고 `ProjectAnalysisReceiptPayload` 는 `project/application/dto` 로 `git mv`(package 줄만 변경)했다.
- 공용 계층으로 올린 것: `common/infra/ai/AiResultReading.kt`·`HeymoaAiJson.kt` 를 `shared/infra/ai/` 로 `git mv`(로거 없음). `common-ownership.txt` 의 두 줄을 같이 지웠다.
- 같은 모듈에 남긴 것(코드 변경 없음): 13줄 끝에 `같은-모듈-내(api)`(11줄: 에이전트 채팅 구독 실행기, MCP·OAuth 보안 설정과 인가 코드·갱신 토큰 제공자, 데스크톱 로그인 허용 제어, Pyannote 웹훅 검증기, 아웃박스 스케줄러, 분석 발행 설정) 또는 `같은-모듈-내(realtime)`(2줄: 드레인 스케줄러의 ECS 메타데이터 클라이언트, 리스 스케줄러의 실행기 이름 상수) 표시를 붙였다.
- `ModuleBoundaryRuleTest` 에 `it` 1건 추가: 남은 항목마다 표시가 있어야 하고 표시한 소속이 `realtime-owned.txt` 와 맞아야 한다(소스 파일과 import 대상 둘 다). 기존 단언은 안 바꿨다. 허용 목록 `presentation-infra-imports.txt` 22줄 중 9줄 삭제(채팅 펌프 1·회의 분석 4·프로젝트 분석 4), 13줄은 표시로 남김, 새 줄 0. 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`). `./gradlew spotlessCheck build` 전체 통과.
- 설계와 달라진 것: 없다(헤더 주석과 형식 설명만 새 표시 기준으로 고쳤다).
- 안 된 것: 빌드 뒤에 `harness/rules/architecture.md` 한 문장을 고쳤고 그 변경은 빌드를 다시 돌리지 않았다. 테스트·리스너·인벤토리 기준선 대조는 I01 시점 기준선이 낡아 선행 이슈 차이가 나며, 이 이슈는 빈·리스너·테스트 이름을 바꾸지 않았다(감소 10건은 `*MetricsTest` 개명, APP-972). 기준선 갱신은 모듈 컷 단계에서 정한다.
- 남은 위험: I20(APP-986) 이 `common.infra.ai` 를 건드렸다면 `ProjectAnalysisCallbackReader` 등 import 줄과 `common-ownership.txt` 가 겹친다(이쪽은 이미 `shared.infra.ai` 로 바꿨다). APP-973 과 `presentation-infra-imports.txt`·`realtime-owned.txt`·`architecture.md` 가 겹칠 수 있다(서로 다른 줄을 지운 충돌이면 둘 다 지운 것이 정답).

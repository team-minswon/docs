---
draftId: PRO-57-I51
title: application 의 외부 클라이언트 직접 의존 끊기 — ai · 화자 분리 · 도구 연동 · 채팅 스트림 · 인증 흐름 포트
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I51 — application 의 외부 클라이언트 직접 의존 끊기 — ai · 화자 분리 · 도구 연동 · 채팅 스트림 · 인증 흐름 포트

## 배경

application 이 외부 호출·저장소 구현 클래스를 직접 import 한다: ai 요청 읽기·쓰기(분석·프로젝트 요약·채팅), 화자 분리 외부 API 클라이언트, 도구 연동의 토큰·상태 처리, 채팅 스트림 저장소, 인증 흐름의 Spring Data 저장소, 제안 릴레이 잠금. 목록은 `rg -P -l '^import com[.]heymoa[.](?!common)[a-z]+[.]infra[.](?![A-Za-z0-9_.]*(Properties|EXECUTOR|SCHEDULER|Metrics|LifecycleLog))' src/main/kotlin/com/heymoa/*/application` 로 얻는다. 전사 런타임이 쓰는 음성 인식·ECS 클라이언트는 realtime 안에서 함께 이동하므로 포함하지 않는다.

## 하는 것

- [ ] 대상 클래스마다 공용 계층이 소유하는 포트로 바꾸고 구현은 어댑터 쪽 기존 위치에 둔다. 한 모듈만 쓰는 구현의 모듈 이동은 I28 이 맡는다
- [ ] 외부 호출 경계 로그(시작·응답 줄)와 예외·재시도 동작은 바꾸지 않는다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 어댑터 동작 변경과 위치 이동
- 설정 타입(I18)·지표·로그 보조(I50)·`com.heymoa.common` 아래 타입(I20)
- 전사 런타임(음성 인식·ECS 클라이언트를 쓰는 스트림 계층)의 의존 해소
- 외부 호출 경계 로그를 남기는 인터셉터의 시작·응답 줄 수정

## 완료 기준

- [ ] 위 `rg` 명령의 결과에 realtime 안에서 함께 이동하는 전사 런타임 파일만 남는다
- [ ] 외부 어댑터를 검증하는 기존 통합 테스트(목 서버·에뮬레이터·Redis)가 이동 전후 통과한다
- [ ] 외부 호출 경계 로그 두 줄을 단언하는 시험이 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

대상이 여러 도메인(채팅·분석·인증·화자 분리·연동·프로젝트·제안)에 걸친다. 착수 때 겹침이 크면 ai 계열과 나머지로 나눠 두 PR 로 올릴 수 있으나 새 포트의 이름·위치 규칙은 이 초안의 spec 에서 한 번에 정한다. 분석 콜백 처리는 I14 가 같은 파일을 바꾼다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-977

- 병합: heymoa-server PR #387(프로젝트 브랜치에 squash `e313262b`). 상세는 heymoa-server `docs/issues/APP-977-application-external-client-deps/plan.md`, 새 절은 `harness/rules/architecture.md`.
- 한 일: `rg`(`(?!common|shared)` 로 넓힘)가 가리킨 application 파일 25개 중 22개를 포트로 바꿨다. 전사 런타임 3개(`TranscriptionStreamHandler`·`SonioxBranch`·`TranscriptionAttachment`)는 realtime 소속이라 제외했고 지금 `rg` 에 남는 것도 이 3개뿐이다. 변경이 파일마다 import 한두 줄과 생성자 타입뿐이라 쪼개지 않았다(도메인별 agentchat 7·integration 5·analysis 4·diarization 3·project 2·auth 1·proposal 1).
- 포트 규칙: 새 포트 12개, 이름은 `역할 + Port`(읽기·쓰기가 다른 클래스면 `ReadPort`/`WritePort`). 구현 클래스는 이름·패키지·동작을 그대로 두고 포트를 구현만 한다. `PyannoteApi`·`DesktopAuthFlowJpaRepository` 는 포트를 상속하고 `@PostExchange`·`@Query`·`@CircuitBreaker` 는 `override` 에 그대로 둔다. 포트 시그니처에 나오는 infra DTO 6종은 소유 도메인의 `application/dto` 로 `git mv`(package 줄만 변경).
- 검증: 외부 어댑터 통합 테스트(`AgentChatAiClientIT`·`AgentChatCircuitBreakerIT`·`OutboundCircuitBreakerIT` 등)는 import 줄만 고쳐 전부 통과, 외부 호출 경계 로그 두 줄 단언 시험 통과. 계약 해시 동일. 테스트 목록 감소·개명 0건. `presentation-infra-imports.txt` 에서 해소된 2줄 삭제, 추가 0. 프로젝트 브랜치(I14 위)에서 `./gradlew spotlessCheck build` 전체 통과(I14·I20 과 쌓은 최종 상태 3분 14초). 리스너 대조 차이는 다른 이슈(APP-957)의 발행 줄 한 줄이다.
- 초안과 달라진 점: 포트를 `shared/application` 이 아니라 쓰는 도메인의 `application` 패키지에 뒀다(`DesktopConnectionPort` 와 같은 자리. 포트 시그니처가 도메인 DTO 를 쓰는데 `shared` 는 도메인을 import 할 수 없다). `DEFAULT_COUNT`(200)와 `stage` 기본값(`LEGACY`)은 포트로 올렸고 값은 그대로다. I14·I50 과 겹쳐 rebase 충돌이 일곱 파일(import 블록·생성자 인자)에서 났고 수동으로 해소했다.
- 남은 일: application → 같은 도메인 infra import 를 막는 규칙 테스트가 아직 없어 회귀해도 테스트가 못 잡는다. 범위 밖이라 두지 않았고 후속 이슈로 제안만 했다(이슈는 만들지 않음).

---
draftId: PRO-57-I31
title: 전사 STOMP·스케줄러·Soniox 클라이언트의 realtime 모듈 이전
repository: heymoa-server
dependsOn: [PRO-57-I30]
---

# PRO-57-I31 — 전사 STOMP·스케줄러·Soniox 클라이언트의 realtime 모듈 이전

## 배경

전사 STOMP 컨트롤러, 스트림 계층, 리스·드레인 스케줄러, Soniox 클라이언트가 조립 모듈에 있다.

## 하는 것

- [ ] PRD 가 정한 realtime 소속(WebSocket·전사 런타임·연결을 쥔 스케줄러)을 I29 의 판정 목록대로 realtime 모듈로 옮긴다: 전사 STOMP 설정·컨트롤러, 스트림 런타임 클래스(조립 모듈에 남아 있던 `transcription/application` 의 realtime 소속), 리스·드레인 스케줄러(리스 전용 풀 설정 `TranscriptionLeaseSchedulerConfig` 가 realtime 에서 보이게 한다), Soniox 클라이언트, ECS 메타데이터 클라이언트(`transcription/infra/ecs`. 전사 스트림 계층과 드레인 스케줄러만 쓴다)
- [ ] `internal` 선언을 쓰는 테스트(`ChunkRouterTest`·`HandoverSenderTest`·`HandoverReceiverTest`·`UtteranceWriterTest`·`TranscriptionWaitsTest` 등)에 I22 의 방침을 적용한다
- [ ] 조립 모듈의 realtime 의존을 컴파일 의존에서 `runtimeOnly` 로 바꾸고, 조립 모듈 test 소스가 쓰는 realtime 클래스(STOMP 시험 클라이언트 등)는 `testImplementation` 으로만 본다. 조립 모듈 main 소스가 realtime 을 import 하지 못하게 하는 것이 api↔realtime 컴파일 차단의 1차 기준이다. api 모듈이 생긴 뒤의 최종 기준은 I33 이 확인한다
- [ ] I29 의 realtime 소속 목록과 목록 기반 규칙 테스트를 철거한다(이제 realtime 모듈 소스가 목록을 대신하고, 공용 소속 파일이 realtime 을 import 할 수 없다는 것은 컴파일이 막는다). 금지 패키지 규칙(realtime 소스가 분석·프로젝트·제안·화자 분리·인증·연동·에이전트와 api 소속을 import 하지 않는다)은 I23 이 만든 모듈 경계 규칙 테스트로 옮겨 남긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- realtime 을 별도 프로세스로 띄우는 일
- api 모듈 분리와 최종 차단 기준(I33)

## 완료 기준

- [ ] 1차 차단: 조립 모듈 main 소스에 realtime 모듈 클래스를 일부러 import 하면 `./gradlew build` 가 컴파일 오류로 실패하고, realtime 소스에 조립 모듈 클래스를 일부러 import 해도 컴파일 오류로 실패한다(양방향. 되돌린 뒤 통과)
- [ ] 조립 모듈(루트 프로젝트)의 `./gradlew dependencies --configuration compileClasspath` 에 realtime 이 없고 `runtimeClasspath` 에는 있다. `bootJar` 안에 realtime 모듈 jar 가 들어 있고 단일 jar 기동과 WebSocket 접속이 통과한다
- [ ] `TranscriptionAcceptanceTest` 와 WebSocket 계약 테스트가 기준선과 같은 통과·실패 목록이다
- [ ] `./gradlew :realtime:dependencies` 에 api 모듈이 없고 realtime 소스에 api 소속 패키지 import 가 없다
- [ ] `./gradlew :realtime:build` 가 공용 계층만으로 통과한다
- [ ] I29 의 realtime 소속 목록과 목록 기반 규칙 테스트가 철거됐고 금지 패키지 규칙이 모듈 경계 규칙 테스트(I23)에 있다. 일부러 realtime 소스에 분석 패키지 import 를 넣으면 그 규칙 테스트가 실패한다
- [ ] I01 의 컨텍스트 인벤토리 비교(`@Scheduled` 작업·이벤트 리스너·빈 이름 목록)가 기준선과 같고, I17 의 구현체 전수 시험이 통과하며, realtime 의 `@Transactional`·`@Configuration` 클래스가 프록시로 떠 단일 jar 기동이 통과한다
- [ ] STOMP 핸드셰이크 인증(인증 성공·거절)을 검증하는 전체 컨텍스트 시험이 조립 모듈에 남아 이동 전후 같은 결과를 낸다
- [ ] `./gradlew koverXmlReport` 의 `build/reports/kover/report.xml` 에 realtime 클래스가 들어 있다(모듈로 가며 커버리지 집계에서 조용히 빠지지 않는다)
- [ ] 이전·이후 이미지를 번갈아 기동해 같은 점검(헬스체크, WebSocket 접속, 로그 키)이 통과한 기록이 이슈 계획 폴더에 있다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다
- [ ] ACK 불변식(ACK 는 S3 저장 뒤에만 나간다)을 확인하는 기존 인수 테스트가 이동 전과 같은 결과로 통과한다(`docs/qa.md` Q13)

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

조립 모듈의 realtime 의존을 컴파일에서 `runtimeOnly` 로 바꾸면 조립 모듈 main 소스의 realtime import 가 막히지만, 컴파일이 못 막는 결합이 남는다. STOMP 핸드셰이크 인증은 api 소유 보안 체인(경로를 가리지 않는 마지막 체인)이 만든 `Principal` 에 기대고 realtime 은 인증 코드를 갖지 않으므로, 체인 순서나 매처가 바뀌면 소켓 인증이 풀리거나 막힌다. 드레인 신호는 realtime 이 발행하고 api 의 채팅 SSE 가 소비하므로 realtime 이 컨텍스트에 없으면 선제 종료가 오류 없이 사라진다. 그래서 소켓 인증 시험은 realtime 으로 옮기지 않고 조립 모듈의 전체 컨텍스트 시험으로 남기며(I37 도 같다) 드레인 신호는 I16 의 통합 시험이 지킨다. realtime 은 포트 구현이 영속·외부 어댑터 쪽에 있어 단독 컨텍스트로 뜨지 않는다. 병행 중인 내부 REST 작업과 같은 파일을 건드릴 수 있어 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다. 병합 판정과 겹침 계산은 I60 과 같은 squash 를 아는 점검으로 하고, realtime 소속 파일을 건드리는 로컬 보류 브랜치는 이 이슈 전에 병합하거나 폐기를 확정한다. 이전 이미지 교차 기동은 I21 에서 마련한 lab 또는 로컬 compose 에서 한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

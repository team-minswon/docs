---
draftId: PRO-57-I20
title: common 해체 2 — api 공용 · 설정의 소속 정리
repository: heymoa-server
dependsOn: [PRO-57-I10, PRO-57-I29]
---

# PRO-57-I20 — common 해체 2 — api 공용 · 설정의 소속 정리

## 배경

응답 봉투, 전역 예외 핸들러, 보안, HTTP·ai·시계·스케줄링 설정이 `common` 에 섞여 있고, 전역 예외 핸들러와 보안 핸들러가 도메인 타입을 import 한다. 인증 설정(`AuthProperties`)은 api 보안·realtime STOMP 설정·인증 application 이 함께 읽고, application 은 `common.infra` 의 커밋 뒤 실행 보조·제약 위반 판별·트래픽 구분도 쓴다. I10 이 옮긴 순수 타입을 뺀 `common` 의 나머지를 이 초안이 마무리한다.

## 하는 것

- [ ] `common` 아래 파일마다 소속(공용 계층·영속·api·조립 중 하나)을 정해 경계 규칙 테스트(I04)에 분류로 남긴다. 분류에 없는 파일이 생기면 실패한다. 로거를 선언한 클래스는 패키지를 옮기지 않으므로 소속은 위치가 아니라 분류로 표시한다
- [ ] api 공용(응답 봉투·전역 예외 핸들러·보안·검증)은 api 소속으로 분류한다. 전역 예외 핸들러가 모든 도메인 예외를 import 하는 것과 보안 핸들러의 도메인 import 는 api 소속 분류에서만 허용하는 규칙을 남긴다
- [ ] 여러 소비자가 읽는 인증 설정과 application 이 쓰는 도구(커밋 뒤 실행 보조·제약 위반 판별·트래픽 구분)는 공용 계층에서 쓸 수 있는 위치로 옮긴다. http·ai·시계·스케줄링 설정은 소비자를 기준으로 소속을 정한다. 소비자가 둘 이상의 모듈에 걸치면(기본 스케줄러 풀과 `@EnableScheduling` 은 api 와 realtime 이, 시계 빈은 공용 계층과 api·realtime 이 쓴다) api 소속이 아니라 조립 모듈 소속으로 분류하고 분류표에 소비자를 적는다. realtime 소속 여부는 I29 의 목록으로 가른다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 물리 모듈 이동(후속 초안)

## 완료 기준

- [ ] 경계 규칙 테스트가 `common` 아래 모든 파일의 소속 분류를 갖고, 분류에 없는 파일을 추가하면 실패한다
- [ ] `common` 의 presentation 밖 파일이 도메인 패키지를 import 하지 않고, presentation 의 도메인 import 는 api 소속 분류에서만 허용된다(`rg` 와 규칙 테스트로 확인)
- [ ] `rg -l 'import com[.]heymoa[.]common[.]infra' src/main/kotlin/com/heymoa/*/application` 결과가 없다
- [ ] 인증 설정을 읽는 api 보안·realtime STOMP 설정·인증 application 이 같은 한 위치를 가리키고 그 위치가 api 소속 분류가 아니다
- [ ] 기본 스케줄러 풀·`@EnableScheduling`·시계 빈이 조립 모듈 소속으로 분류돼 있고 분류표에 소비자(api·realtime)가 적혀 있다
- [ ] 예외 매핑 소스 스캔 테스트와 전역 예외 핸들러 시험이 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

I19 와 선행 관계가 없어 presentation 의 같은 파일(`infra` 와 `common.infra` 를 둘 다 import 하는 파일. 착수 때 `rg` 로 찾는다)을 함께 바꿀 수 있다. 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다. 기본 스케줄러 풀·`@EnableScheduling`·시계 빈은 realtime 이 런타임에 기대는 구성이라 api 로 옮기지 않는다(I55 도 건드리지 않는다).

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-986

- 병합: heymoa-server PR #388(프로젝트 브랜치에 squash `9f0b4355`). 계획 기록은 heymoa-server `docs/issues/APP-986-common-dissolution-api-shared-settings/plan.md`.
- 한 일: 파일 이동 4건(`git mv`, package·import 줄만 변경): `AuthProperties` → `shared.infra`, `afterCommit`·`DbConstraint`·`Traffic`/`TestTraffic` → `shared.application`. 로거를 선언한 클래스는 옮기지 않았고, 문자열 속 전체 이름은 `rg` 로 점검해 옮긴 타입을 가리키는 곳이 없음을 확인했다. 도착지는 초안이 정하지 않아 설정은 `shared.infra`, application 도구는 `shared.application` 으로 정했다.
- 분류표 `src/test/resources/boundary/common-ownership.txt`: `common` 아래 35개 파일의 소속과 소비자. `common/presentation/**`·`infra/http/*` 는 api, `infra/ai/*`·`MdcTaskDecorator` 는 shared, `infra/persistence/*` 는 persistence, `SchedulingConfig`(소비자 api·realtime)·`ClockConfig`(소비자 shared·api·realtime)는 조립(assembly). 물리 모듈 이동은 하지 않았다(분류만).
- 규칙 테스트 `CommonOwnershipRuleTest`(7건): 분류표에 없는 파일이 생기거나 없는 파일의 줄이 남으면 실패, 소비자 없는 조립 줄, api 가 아닌 소속의 도메인 import(전역 예외 핸들러·보안 핸들러의 도메인 import 는 api 소속에서만 허용), `application` 의 `common.infra` import, `AuthProperties` 가 `shared` 한 곳에만 있어야 함, `realtime-owned.txt` 파일이 분류표에 들어오면 실패. `ModuleBoundaryRuleTest` 에는 `common/presentation` 이 api 소속 `common` 파일을 import 하는 것은 `presentation` 의 infra import 로 세지 않는다는 시험 1건을 보강했다.
- 검증: `application` 의 `common.infra` import 결과 없음, `AuthProperties` 소비자(api 보안·realtime STOMP 설정·인증 application·JWT)가 모두 `com.heymoa.shared.infra.AuthProperties` 를 가리킴, `BaseExceptionMappingTest`·전역 예외 핸들러 시험 통과. 허용 목록 `presentation-infra-imports.txt` 35 → 28줄(I20 몫 5줄: `AuthProperties` 4줄·`OutboundHttpLoggingInterceptor` 1줄, I19 몫 2줄: `AuthCookieWriter`·`TranscriptionStompConfig` 의 `AuthProperties`). 계약 해시 동일, 테스트 감소·개명 0건(늘어난 것 중 이 이슈 몫은 `CommonOwnershipRuleTest` 7건 + `ModuleBoundaryRuleTest` 1건). I14·I51·I50 과 쌓은 최종 상태로 전체 `spotlessCheck build` 통과(3분 14초). `architecture.md` 의 `shared` 구조 그림과 `common` 문단을 갱신했다.
- 초안과 달라진 점: 없다. 리스너·인벤토리 대조 차이는 선행 이슈 몫이고 이 이슈가 만든 인벤토리 차이는 `AuthProperties` 패키지 이름 한 줄뿐이다. 병렬 에이전트의 gradle 중단·힙 부족이 두 번 있어 `-Dorg.gradle.jvmargs=-Xmx3g` 로 재실행해 통과했다(코드 문제 아님).
- 남은 위험: `infra/http/*` 를 api 로 분류한 근거는 소비자가 외부 클라이언트뿐이고 realtime 소속 파일이 `RestClient` 를 쓰지 않는다는 점이다. realtime 에 `RestClient` 소비자가 생기면 조립으로 바꿔야 한다. I19 와 겹칠 수 있는 파일: `presentation-infra-imports.txt`, `common/presentation/api/security/**` import 블록, `architecture.md` 의 `shared` 절, `ModuleBoundaryRuleTest.kt`(허용 목록 줄은 양쪽이 서로 다른 줄을 지운 충돌이면 둘 다 지운 것이 정답).

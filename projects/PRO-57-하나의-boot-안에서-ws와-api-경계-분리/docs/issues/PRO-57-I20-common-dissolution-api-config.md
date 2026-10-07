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

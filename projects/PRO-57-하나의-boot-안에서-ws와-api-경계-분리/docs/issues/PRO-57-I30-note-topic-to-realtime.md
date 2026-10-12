---
draftId: PRO-57-I30
title: 노트 토픽의 realtime 모듈 이전
repository: heymoa-server
dependsOn: [PRO-57-I60, PRO-57-I29, PRO-57-I09, PRO-57-I16, PRO-57-I17]
---

# PRO-57-I30 — 노트 토픽의 realtime 모듈 이전

## 배경

노트 토픽 구독·릴레이·인터셉터가 WebSocket 브로커를 전사와 같이 쓴다. 노트 토픽 인터셉터와 게이지가 전사의 소켓 레지스트리를 import 하고, 전사 STOMP 설정이 노트 토픽 클래스를 import 한다. 두 패키지가 서로 얽혀 있어 한쪽만 옮기면 컴파일되지 않는다.

## 하는 것

- [ ] 노트 토픽 구독·릴레이·인터셉터·지표를 realtime 모듈로 옮긴다
- [ ] 노트 토픽이 쓰는 `TranscriptionSocketRegistry` 를 함께 옮긴다. 전사 STOMP 설정은 노트 토픽 클래스를 import 하므로 조립 모듈에 남아도 컴파일된다(이 시점에 조립 모듈은 realtime 을 컴파일 의존으로 가지며, I31 이 `runtimeOnly` 로 바꾼다). 노트 토픽 재검증 스케줄러 풀의 정의(전사 STOMP 설정)와 사용(노트 토픽 인터셉터)이 모듈을 가로지르므로, 풀 이름이 실제 빈을 가리키는 규칙 테스트(`PackageLayoutTest`)가 두 모듈 소스를 모두 읽는지 확인한다
- [ ] `internal` 선언(`NoteSubscriptionRegistry`, `NoteTopicMetrics` 의 `gauge`·`classify`)을 쓰는 테스트에 I22 의 방침을 적용한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 전사 STOMP 이동(다음 초안)

## 완료 기준

- [ ] `./gradlew :realtime:build` 가 공용 계층만으로 통과한다(조립 모듈·api 클래스를 import 하지 않는다)
- [ ] WebSocket 계약 테스트와 노트 토픽 단위 테스트(`NoteTopicMetricsTest` 포함)가 기준선과 같다
- [ ] I29 의 규칙 테스트 허용 목록에서 노트 토픽 파일의 항목이 모두 빠져 있다(분석·제안·프로젝트 패키지와 api 소속을 import 하지 않는다)
- [ ] I17 의 노트 토픽 이벤트 구현체 전수 시험이 모든 모듈 소스를 읽고 통과하고, I01 의 컨텍스트 인벤토리 비교(`@Scheduled` 작업·이벤트 리스너·빈 이름 목록)가 기준선과 같다
- [ ] realtime 의 `@Transactional`·`@Configuration` 클래스가 프록시로 떠 단일 jar 기동이 통과한다(`kotlin-spring` 적용 점검)
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

이 이슈가 병합된 상태에서 조립 모듈은 realtime 을 컴파일 의존으로 가지며, 노트 토픽 재검증 풀의 정의(전사 STOMP 설정)와 사용(노트 토픽 인터셉터)이 모듈을 가로지른다. 되돌리면 노트 토픽이 조립 모듈로 돌아간 상태이고 그 상태도 컴파일된다. 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다. 병합 판정과 겹침 계산은 I60 과 같은 squash 를 아는 점검으로 하고, realtime 소속 파일을 건드리는 로컬 보류 브랜치는 이 이슈 전에 병합하거나 폐기를 확정한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

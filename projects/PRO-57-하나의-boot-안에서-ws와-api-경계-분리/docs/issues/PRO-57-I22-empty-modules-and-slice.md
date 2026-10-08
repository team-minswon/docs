---
draftId: PRO-57-I22
title: 빈 모듈 선언 — 의존 방향 설정 · Querydsl·KSP 수직 절편
repository: heymoa-server
dependsOn: [PRO-57-I21]
---

# PRO-57-I22 — 빈 모듈 선언 — 의존 방향 설정 · Querydsl·KSP 수직 절편

## 배경

모듈 의존 방향을 설정으로 고정하려면 빈 모듈이 있어야 한다. 투영 DTO·Q 클래스를 어느 모듈이 만들지, 그리고 `internal` 으로 선언된 클래스를 쓰는 테스트가 모듈이 갈린 뒤에도 컴파일되는지는 코드로 확인되지 않았다.

## 하는 것

- [ ] 공용(`core`), 영속, 외부 어댑터, api, realtime 모듈을 선언하고 의존 방향을 설정으로 고정한다. api 와 realtime 은 서로 의존하지 않고 공용 계층만 의존한다. 영속·외부 어댑터 모듈도 공용 계층만 의존하며, 이 둘과 api·realtime 을 의존하는 것은 조립 모듈뿐이다
- [ ] 작은 쿼리 하나(엔티티·`@QueryProjection` 투영 DTO·공용 계층의 포트·영속 모듈의 구현)로 확인하고 결정을 기록한다. 절편은 가장 위험한 엔티티와 같은 모양으로 만든다: 감사 기반 클래스를 상속하는 엔티티, 읽기 전용 열과 네이티브 갱신을 가진 엔티티. 기록할 결정: Q 클래스를 생성하는 모듈(KSP 는 자기 모듈의 소스만 처리한다), 2단계 동안 공용 계층에 임시로 적용하는 영속 규약(KSP·allopen·JPA)과 I46 에서 되돌릴 목록, 투영 DTO 를 최종적으로 공용 계층 밖에 두는 방식, 모듈 사이 `allopen`·프록시·컴포넌트 스캔의 기동 확인
- [ ] `internal` 선언을 단위 테스트가 쓰는 곳의 처리 방침을 정해 기록한다(선언을 공개로 열기, 또는 테스트를 대상 모듈로 함께 옮기기. 테스트가 공용 테스트 지원 코드나 서버 전체 컨텍스트를 쓰면 I34 전에는 옮길 수 없다). 목록은 `rg` 로 `internal` 가시성 선언을 찾고 그 사용 테스트를 대조해 만든다. 공개로 연 선언은 두 가지로 나눠 목록에 적는다: 모듈 사이 main 코드가 쓰는 것(영구)과 이동 전 테스트만 쓰는 것(테스트가 대상 모듈로 옮겨질 때 `internal` 로 되돌린다. I35·I37)
- [ ] 모듈 종류별 플러그인 적용을 기동으로 확인한다: 공용 계층에 `@Service`+`@Transactional`·`@Configuration` 클래스를, realtime 에 `@Component`+`@Transactional` 클래스를 임시로 두고 프록시로 뜨는지 본다(`kotlin-spring` 이 빠지면 컴파일은 되고 기동에서 실패한다)
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 코드 이동
- 스키마 변경
- 마이그레이션 리소스 이동(I54)

## 완료 기준

- [ ] api 모듈과 realtime 모듈에 임시 클래스를 두고 한쪽에서 다른 쪽을 일부러 import 하면 `./gradlew build` 가 컴파일 오류로 실패하고 오류가 위반 위치를 가리킨다(양방향. 되돌린 뒤 통과)
- [ ] 수직 절편 결정과 `internal` 방침이 이슈 계획 폴더(`docs/issues/APP-N-<slug>/`)에 기록돼 있고 I46 에서 되돌릴 임시 항목 목록과 공개로 연 선언의 두 종류 목록(영구·테스트 이동 때 되돌림)이 있다
- [ ] 공용 계층과 realtime 의 임시 `@Transactional`·`@Configuration` 클래스가 단일 jar 기동에서 프록시로 뜬다(모듈마다 `kotlin-spring` 적용이 확인된다)
- [ ] 새 모듈이 모두 같은 컴파일러 옵션·테스트 로케일·포맷 대상·커버리지 필터를 받는다(Q7 대조)
- [ ] `docker build -f deploy/app/Dockerfile .`(기본 타깃)이 모듈 선언 뒤에도 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

공용 계층이 임시로 JPA·Querydsl 어노테이션을 가지는 구간의 규칙(허용 범위, 제거 시점)을 이 초안이 확정한다. 공용 계층의 포트 시그니처에 나오는 라이브러리 타입은 소비 모듈에서도 보여야 해서(보이지 않으면 `Cannot access class` 컴파일 오류) 의존 노출 범위를 이 초안에서 정한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-1000, heymoa-server PR #375, 프로젝트 브랜치 `bca93771`(head `48b1cf04` 위 rebase 뒤 `./gradlew spotlessCheck build` 3분 32초 통과).

- `settings.gradle.kts` 에 `core`·`persistence`·`infra`·`api`·`realtime` 다섯 모듈을 선언했다(소스는 아직 없음). 의존 방향: `persistence`·`infra`·`api`·`realtime` 은 `core` 만 의존하고, 루트(조립 모듈)가 다섯 전부를 의존하며, `core` 는 아무것도 의존하지 않는다(`./gradlew :<모듈>:dependencies` 로 확인). `core`(임시)와 `persistence` 에만 `persistence-conventions`(KSP·Querydsl·kotlin-jpa·allopen)를 붙였다. 새 모듈이 모두 같은 컴파일러 옵션·`LANG`·힙 2g·toolchain 25·`kover`·`spotless` 를 받는다(Q7).
- 양방향 컴파일 차단: `compile-block.sh` 가 `api → realtime`, `realtime → api` 모두 `Unresolved reference` 로 실패하고 오류가 위반 파일(`Importer.kt:3:26`)을 가리킴을 확인했고, 되돌린 뒤 통과한다. I33 최종 재확인도 같은 스크립트를 쓴다.
- 수직 절편 결정(기록 위치는 server 저장소 `docs/issues/APP-1000-empty-modules-and-slice/plan.md`): Q 타입은 엔티티·투영을 선언한 모듈의 KSP 가 만든다. `@QueryProjection` DTO 는 `persistence` 에 두고 `core` 포트는 일반 타입을 돌려준다. `core` 가 임시로 `api(data-jpa)`·`api(hypersistence-utils)` 를 노출하며, I46(APP-950)에서 되돌릴 임시 항목 표와 `internal` 방침(영구 목록 / 테스트 이동 때 되돌릴 목록)이 plan 에 있다. `TranscriptionWaits` 세 선언은 영구 목록에 APP-993(I29)이 열었다고 반영했다.
- 프록시 기동: 확인용 IT 3건이 통과했다(`core` 의 `@Service`+`@Transactional`·`realtime` 의 `@Component`+`@Transactional` 이 CGLIB 프록시, 감사 기반 엔티티 저장, 읽기 전용 열·네이티브 갱신이 모듈을 가로질러 동작). `kotlin-spring` 을 잠깐 빼면 같은 IT 가 기동에서 실패함도 확인한 뒤 원복했다. 절편 코드는 남기지 않았다(새 엔티티를 규칙 테스트가 막고 운영 컨텍스트에 임시 빈을 남기기 싫어서).
- `docker build -f deploy/app/Dockerfile .` 기본 타깃 통과, `bootJar` 의 `BOOT-INF/lib/` 에 다섯 모듈 jar 가 실린다. 계약 해시·리스너 처리 시점 동일, 테스트 목록 감소 0, `BoundaryRuleTest` 허용 목록 변화 없음. `harness/rules/architecture.md` 에 「모듈 의존 방향」 절을 추가했다.
- 초안에 없던 변경: `kotlin-conventions` 에 `java-library` 를 추가하고 `persistence-conventions` 의 `querydsl-jpa` 를 `implementation` 에서 `api` 로 올렸다(포트 시그니처의 라이브러리 타입이 소비 모듈에서 `Unresolved reference` 가 되는 문제를 풀려고).
- 위험: 모듈이 늘거나 소스가 지워진 직후 루트 `:kspKotlin` 이 `Number of loaded files in snapshots differs` 로 실패하는 일이 있었다(작업 중 세 번). `rm -rf build/kspCaches` 나 `clean` 으로 풀리고 CI·Docker 는 영향이 없다. `core` 의 임시 `api` 노출 때문에 `api`·`realtime` 도 JPA 를 컴파일에서 본다(막는 것은 I23 의 규칙 테스트, I46 에서 닫힘). `internal` 목록은 현재 소스 기준이라 I31 소속 확정 뒤 다시 대조해야 한다.

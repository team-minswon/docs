---
draftId: PRO-57-I27
title: 영속 구현의 영속 모듈 이전
repository: heymoa-server
dependsOn: [PRO-57-I26, PRO-57-I19]
---

# PRO-57-I27 — 영속 구현의 영속 모듈 이전

## 배경

Repository, Dao, Querydsl, JPA 설정이 조립 모듈에 있다. 엔티티는 아직 공용 계층에 있다.

## 하는 것

- [ ] 영속 구현(Repository, Dao 구현, `common/infra/persistence` 의 JPA·Querydsl 설정)을 영속 모듈로 옮긴다. 공용 계층이 쓰는 `DbConstraint`·`afterCommit`·감사 필드 기반 타입은 I60·I24 에서 공용 계층에 있으므로 옮기지 않는다
- [ ] I22 에서 정한 투영 DTO·Q 클래스 방식대로 옮긴다
- [ ] I04 허용 목록의 Q 클래스 교차 조인 항목(영속 구현이 다른 도메인의 Q 클래스를 import 하는 곳)을 이 이전에서 처리한다. 영속 구현이 모두 영속 모듈로 가므로 도메인 순서 규칙의 대상에서 영속 구현의 Q 클래스 import 를 제외하는 규칙으로 바꾸고 해당 항목을 목록에서 지운다. 남는 항목은 이유를 적는다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 엔티티 이동(영속 분리 초안)

## 완료 기준

- [ ] 영속 통합 테스트가 이동 전후 같은 결과를 낸다
- [ ] 스프링 컨텍스트가 뜨면서 `@Query` 의 JPQL 검증 오류 없이 통과한다
- [ ] `./gradlew :core:build` 가 영속 모듈 없이 통과한다
- [ ] JPA 감사 설정(`@EnableJpaAuditing`)을 영속 모듈로 옮겨도 엔티티의 생성·수정 시각이 채워진다(영속 통합 테스트가 단언하는지 확인하고 없으면 더한다)
- [ ] I04 허용 목록에 Q 클래스 교차 조인 항목이 남지 않거나, 남는 항목마다 이유가 적혀 있다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

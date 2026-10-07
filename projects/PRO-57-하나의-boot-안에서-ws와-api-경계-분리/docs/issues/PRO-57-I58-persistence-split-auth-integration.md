---
draftId: PRO-57-I58
title: 영속 분리 10 — 인증 · 도구 연동 (세션 토큰 · 데스크톱 인증 흐름 · 도구 연결)
repository: heymoa-server
dependsOn: [PRO-57-I56]
---

# PRO-57-I58 — 영속 분리 10 — 인증 · 도구 연동 (세션 토큰 · 데스크톱 인증 흐름 · 도구 연결)

## 배경

인증과 도구 연동은 세션 토큰의 비관적 락과 이전 토큰 조회(`SessionJpaRepository`)가 있고 `Session` 에 `@Version` 이 없어 락에 의존한다(`RefreshTokensService` 의 KDoc).

## 하는 것

- [ ] auth·integration 의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/auth/**' -g '**/com/heymoa/integration/**'`)를 같은 패턴으로 분리한다. 세션 토큰의 비관적 락 변종은 영속 모듈에 그대로 둔다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 인증 규칙 변경
- 워크스페이스·사용자 분리(I43)

## 완료 기준

- [ ] 세션 토큰 갱신·재사용 감지 테스트가 단언을 바꾸지 않고 통과한다
- [ ] 공용 계층에 이 묶음(auth, integration)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/auth core/src/main/kotlin/com/heymoa/integration` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] `build` 의 통합 테스트 컨텍스트가 기동한다(Spring Data 가 `@Query` JPQL 을 기동 시 검증한다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

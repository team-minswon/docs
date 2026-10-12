---
draftId: PRO-57-I46
title: 공용 계층의 JPA 임시 허용 제거와 경계 허용 목록 비우기
repository: heymoa-server
dependsOn: [PRO-57-I38, PRO-57-I39, PRO-57-I40, PRO-57-I41, PRO-57-I42, PRO-57-I43, PRO-57-I44, PRO-57-I45, PRO-57-I36, PRO-57-I37, PRO-57-I23, PRO-57-I56, PRO-57-I57, PRO-57-I58]
---

# PRO-57-I46 — 공용 계층의 JPA 임시 허용 제거와 경계 허용 목록 비우기

## 배경

모듈 컷 동안 공용 계층이 JPA·Querydsl 어노테이션과 이를 처리하는 KSP 설정을 임시로 가졌다. 엔티티는 앞선 분리 초안들이 옮겼지만, 감사 기반 클래스(`AuditableEntity`)와 영속 설정, 경계 규칙 테스트의 허용 목록이 남아 있다.

## 하는 것

- [ ] 공용 계층에서 JPA·Hibernate·Querydsl 어노테이션과 import 를 모두 제거한다(`AuditableEntity`, `@Embeddable`·`@Converter` 값 타입, 남아 있는 `@QueryProjection` 포함)
- [ ] 공용 모듈 빌드에서 영속 규약 플러그인(KSP·Querydsl·allopen·JPA)을 뗀다. 공용 계층·api·realtime 이 직접 쓰는 `io.hypersistence.tsid.TSID`(`rg -l 'io.hypersistence.tsid.TSID'` 로 찾는다)는 영속 유틸이 아니라 TSID 라이브러리로 직접 선언하고 쓰는 모듈에서 보이게 한다
- [ ] 경계 규칙 테스트의 허용 목록 남은 항목을 해소하거나 이유와 함께 정리하고 임시 규칙을 정식 규칙으로 바꾼다
- [ ] `harness/rules/architecture.md`·`AGENTS.md` 의 임시 허용 문구를 같은 PR 에서 지운다

## 안 하는 것

- 별도 프로세스 분리

## 완료 기준

- [ ] 공용 모듈 소스에서 `rg 'jakarta.persistence|org.hibernate|io.hypersistence.utils|com.querydsl|@QueryProjection|AuditableEntity'` 결과가 비어 있다
- [ ] 공용 모듈의 빌드 설정에 KSP·Querydsl·allopen·JPA 플러그인이 없다
- [ ] 경계 규칙 테스트의 허용 목록이 비어 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

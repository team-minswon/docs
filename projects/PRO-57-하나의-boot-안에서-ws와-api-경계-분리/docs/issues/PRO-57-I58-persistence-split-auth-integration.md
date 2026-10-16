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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-959

- PR: heymoa-server#409(프로젝트 브랜치 squash `6d2690e3`).
- `Account`·`Session`·`DesktopAuthFlow`·`ToolConnection` 을 core 의 순수 도메인 모델로 바꾸고 persistence 에 `AccountEntity`·`SessionEntity`·`DesktopAuthFlowEntity`·`ToolConnectionEntity`(`AuditableJpaEntity` 상속, `from`/`toDomain`/`reflect`)를 뒀다(APP-949 규약). JPA 저장소 4개와 JPQL 이름을 엔티티 기준으로 바꿨다. 세션 토큰·직전 토큰 비관적 락 변종과 만료 흐름 삭제는 persistence 에 그대로 있다. `@QueryProjection` 은 persistence 의 `ToolConnectionStatusRow` 로 옮겼고 core 의 `ToolConnectionStatusProjection` 은 일반 data class 다.
- 변경 감지 의존 지점을 모두 명시 `save` 로 바꿨다(전부 락으로 읽은 뒤 바꾸는 자리): `DesktopAuthHandler` 6곳(launch·authenticate 두 갈래·awaitProvider·claimProvider·exchange·fail), `LogoutService`, `RefreshTokensService`, `PersistToolConnectionHandler`(재연동 분기), `PersistRefreshedTokenHandler`. `save` 반환값을 쓰는 곳은 `IssueSessionHandler` 의 로그와 테스트 fixture 뿐이다.
- 검증: 병합 직전 `clean spotlessCheck build` 3분 35초 통과. 계약 해시·리스너·인벤토리 동일, 테스트 감소·개명 0(늘어난 것은 APP-949 의 2건뿐). `RefreshTokensServiceTest`·`LogoutServiceTest`·`AuthControllerApiTest`·`AuthSessionApiTest` 가 단언 변경 없이 통과. 마이그레이션 변경 0. 허용 목록 `entity-declarations.txt` 4줄 삭제(Account·DesktopAuthFlow·Session·ToolConnection), 추가 0.
- 설계와 달라진 것: `Session` 의 `previousTokenExpiresAt`·`previousTokenHealUntil` 은 코드가 쓰지 않는 레거시 열이라 엔티티에만 두고 도메인 모델에서 뺐다(`reflect` 가 건드리지 않아 DB 값은 보존). `DesktopAuthFlow.phase` 는 문자열 그대로 뒀다. core 단위 테스트 3곳(`LogoutServiceTest`·`RefreshTokensServiceTest`·`DesktopAuthExpiryTest` 의 교환 성공 케이스)에 서비스가 이제 `save` 를 부르므로 `save` 스텁을 더했다(만료 거부 케이스에는 스텁을 두지 않아 저장이 일어나면 실패). 단언 변경 0.
- 남은 위험: `Fixtures.toolConnection` 이 `saveAndFlush` 에서 `save` 로 바뀌어 flush 가 암묵적이다(트랜잭션 안에서 네이티브 쿼리로 바로 읽는 테스트가 새로 생기면 flush 가 필요할 수 있다). 도메인 모델의 `save` 누락은 컴파일이 못 잡고 통합 테스트로만 드러난다. `AuditableJpaEntity` 와 `AuditableEntity` 두 벌은 I46 까지 공존한다.

---
draftId: PRO-57-I57
title: 영속 분리 9 — 전사 발화 · 공백 · 오디오 객체
repository: heymoa-server
dependsOn: [PRO-57-I38, PRO-57-I06]
---

# PRO-57-I57 — 영속 분리 9 — 전사 발화 · 공백 · 오디오 객체

## 배경

전사 도메인의 엔티티 중 세션만 I38 에 있고 발화·공백·오디오 객체가 어느 초안에도 없어 I46 시점에 `@Entity` 가 남는다. 발화는 화자를 붙일 때 바뀐 열만 보내는 `@DynamicUpdate` 에 의존한다.

## 하는 것

- [ ] `TranscriptSegment`·`TranscriptGap`·`AudioObject` 를 같은 패턴으로 분리한다. 화자 갱신이 본문·토큰 JSON 열을 다시 쓰지 않는 영속 의미는 영속 모듈에 그대로 둔다
- [ ] JSON 열(`@JdbcTypeCode`)은 영속 모듈의 매핑으로 옮긴다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 세션 분리(I38)
- 전사 규칙 변경

## 완료 기준

- [ ] I06 의 발화 부분 갱신 테스트(화자 갱신 시 본문이 다시 쓰이지 않음)가 단언을 바꾸지 않고 통과한다
- [ ] 공용 계층에 이 묶음(transcription)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/transcription` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] `build` 의 통합 테스트 컨텍스트가 기동한다(Spring Data 가 `@Query` JPQL 을 기동 시 검증한다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

도메인 모델에서 엔티티로 저장할 때 모든 열이 다시 쓰이면 `@DynamicUpdate` 의 의미가 사라지고 큰 JSON 열이 매번 갱신된다.

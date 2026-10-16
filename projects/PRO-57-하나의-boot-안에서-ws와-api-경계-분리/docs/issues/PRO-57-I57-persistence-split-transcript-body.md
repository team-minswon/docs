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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-954 (heymoa-server#411, 프로젝트 브랜치 squash `2258a6a2`)

- 발화·공백·오디오 객체를 core 순수 모델(`create`/`restore`)과 persistence `XxxEntity`(`AuditableJpaEntity`, `from`/`toDomain`/`reflect`)로 갈랐다. 발화 엔티티는 `@DynamicUpdate` 와 tokens JSON 매핑을 그대로 갖고 `reflect` 는 화자 라벨만 옮겨, `save` 해도 본문·토큰 열은 UPDATE 에 실리지 않는다. 오디오 객체는 불변이라 `reflect` 가 없다. `require` 검증은 `init` 에서 `create` 로 옮겼고 `restore` 는 다시 검증하지 않는다.
- JPA 저장소 3개와 `…RepositoryImpl`, JPQL 엔티티 이름 7곳, 다른 12개 Dao 의 Q 클래스 import 를 고쳤다. `@QueryProjection` 은 persistence 의 `TranscriptSegmentRow` 로 옮겼다.
- 변경 감지 의존 지점은 `MapSpeakersToSegmentsHandler.map` 하나였고 `assignSpeaker` 뒤 `save` 를 명시했다(같은 트랜잭션이라 추가 SELECT 없음).
- 초안에 없던 변경: `TranscriptGapRecorder`(realtime)의 로직. 전에는 JPA 가 넘긴 인스턴스에 id 를 채웠지만 이제 넘긴 인스턴스에는 id 가 없어서, `flush` 가 `save` 반환 모델로 `latest`·`unsaved` 를 갈아 끼운다(`adopt`). 쓰는 사이 `add` 가 늘린 끝은 새 모델로 옮겨 다시 쓸 대기열에 올리고, 쓰기 실패 시 `persisted`/`requeue` 우회는 필요 없어져 지웠다. 새 단위 테스트 1건(`TranscriptGapRecorderTest`)으로 고정했다. 첫 build 실패 2건(`ReadMeetingAnalysisSourceHandlerIT` 에 `save` 추가, `DiarizationViewHandlerIT` 의 Hibernate 통계 키를 `TranscriptSegmentEntity` 로)은 단언 변경 없이 고쳤다.
- 검증: `clean spotlessCheck build` 3분 48초 통과. 기준선 대조에서 계약 해시·리스너 동일, 테스트 감소 0·개명 1(APP-976 몫). I06 부분 갱신 테스트(화자를 붙여도 본문·토큰 열을 다시 쓰지 않음)는 단언 3줄 그대로 통과(준비 코드에 `save(loaded)` 한 줄만 추가). 공용 계층 `core/.../transcription` 의 JPA 매핑 선언 0건. `entity-declarations.txt` 3줄 삭제(AudioObject·TranscriptGap·TranscriptSegment), 추가 0.
- 남은 일: `MapSpeakersToSegmentsHandler` 가 화자가 붙은 발화마다 `save` 를 부른다. 발화가 수백 건이면 무시할 수준이고, 크게 늘면 포트에 일괄 저장을 더하는 것이 다음 걸음이다. 인벤토리 `compare` 는 testFixtures 의 `@Component` 4개(이번 3개 + APP-976 의 `transcriptionSessionStore`)만큼 차이가 나며 운영 빈 변화는 없다. 락 순서(노트 → 세션)와 범위는 바꾸지 않았다.

---
draftId: PRO-57-I40
title: 영속 분리 3 — 분석 요청 · 검토본
repository: heymoa-server
dependsOn: [PRO-57-I39, PRO-57-I14, PRO-57-I48]
---

# PRO-57-I40 — 영속 분리 3 — 분석 요청 · 검토본

## 배경

검토본은 자식 컬렉션 매핑(조기 로딩, cascade, 고아 제거, 정렬)과 수제 버전 확인을 가진다.

## 하는 것

- [ ] 분석 도메인의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/analysis/**'`)와 `@Embeddable` 값 타입을 I14 에서 정한 경계 단위로 분리한다
- [ ] 검토본의 자식 컬렉션 매핑(조기 로딩·cascade·고아 제거·정렬, `MeetingReview` 의 `records`)과 수제 버전 확인(`revision` 증가, `requireVersion`)은 영속 모듈에 두고, 도메인 모델의 항목 추가·삭제·교체가 저장 때 같은 자식 삽입·삭제·순서로 반영되게 한다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 확정 규칙 변경

## 완료 기준

- [ ] I48 의 검토본 동작 테스트가 단언을 바꾸지 않고 이전 전후 통과한다
- [ ] 항목 추가·삭제·교체 뒤 저장된 검토본과 자식 행을 조회해 이전과 같다는 통합 테스트가 있다
- [ ] 공용 계층에 이 묶음(analysis)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/analysis` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

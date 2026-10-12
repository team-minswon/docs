---
draftId: PRO-57-I10
title: common 해체 1 — 순수 타입 이동
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I10 — common 해체 1 — 순수 타입 이동

## 배경

`common` 패키지를 거의 모든 도메인이 import 하고 `common` 도 도메인을 거꾸로 import 해 순환의 중심이다. import 개수가 많아 한 번에 옮기면 병합 충돌이 크다.

## 하는 것

- [ ] 예외 기반 타입, 불변식 유틸, 텍스트 정규화, 재시도 안내 같은 순수 타입(`common` 의 `domain`·`application` 아래)을 I08 이 정한 공용 위치로 옮긴다. 로직·시그니처를 바꾸지 않는 기계적 이동으로 한다
- [ ] 엔티티가 상속하는 감사 필드 기반 타입과 영속 설정은 엔티티 분리가 끝날 때까지 그대로 둔다. 드레인 신호 타입은 I16 이 다룬다

## 안 하는 것

- 응답 봉투·전역 예외 핸들러·보안·설정(다음 초안)

## 완료 기준

- [ ] `common` 의 `domain` 아래에 파일이 남지 않고 `application` 아래에는 I16 이 다루는 신호 타입만 남는다
- [ ] 옮긴 타입이 도메인 패키지를 import 하지 않는다(`rg` 로 확인)
- [ ] 이동 diff 에 package·import 줄 외 변경이 없다(`git diff -M` 으로 확인)
- [ ] 예외 매핑 소스 스캔 테스트가 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-988

- PR: heymoa-server#367(프로젝트 브랜치 squash, SHA 는 기록에 없다. 전체 `./gradlew spotlessCheck build` 통과).
- `common` 의 순수 타입 5개를 `git mv` 로 `com.heymoa.shared` 로 옮겼다: `BaseException`·`RetryLater`·`TextNormalization.kt`(`singleLine`)는 `shared.domain`, `Invariants.kt`(`reject`)는 `shared.application`, `AiResultInvalidException` 은 `shared.application.exception`. import 변경은 main·test 약 120개 파일에 퍼지고 이동 diff 에서 package·import 외 변경은 KDoc 링크 3줄뿐이다.
- `common/domain` 아래에 파일이 남지 않고 `common/application` 아래에는 `LoadBalancerDrainingEvent`(I16 몫)만 남았다. `AuditableEntity` 와 영속 설정은 그대로다. 옮긴 타입은 도메인 패키지를 import 하지 않고(rg 0건) 로거 선언이 없으며 전체 이름 문자열 참조도 0건이다. `BaseExceptionMappingTest` 통과, 기준선 대조(계약 해시·리스너·인벤토리 동일, 테스트 줄어듦·이름 변경 0) 통과.
- 설계와 달라진 것: `BoundaryRuleTest` 의 층 순서를 `common`, `shared` 에서 `shared`, `common` 으로 뒤집었다. 앞 이슈(APP-981)는 예외가 `common.domain.BaseException` 을 상속해 `shared` 를 `common` 위에 뒀지만, 이제 `BaseException` 이 `shared` 에 있고 `common.infra.ai.AiResultReading` 이 `shared` 를 import 하기 때문이다. 허용 목록에 줄을 더하는 대신 순서를 바로잡았고 허용 목록 변화는 없다. `common` 해체(APP-986) 때 사라질 임시 상태다.
- 일괄 치환이 `V22__fold_control_chars_in_names.sql` 주석의 옛 패키지 이름까지 바꿨으나 Flyway 체크섬이 달라지는 변경이라 되돌렸다.
- 남은 위험: 병행 이슈 APP-984·994 와 import 블록이 겹치면 `common.domain.*`→`com.heymoa.shared.…` 로 맞추는 기계적 충돌이 난다(`spotlessApply` 필요). 모듈 분리 때 `shared` 의 예외 기반 타입은 `core` 로 가며 패키지만 바뀐다.

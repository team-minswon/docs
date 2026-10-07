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

---
draftId: PRO-57-I19
title: presentation 의 infra 직접 의존 정리 — 모듈 경계를 넘는 것만 끊기
repository: heymoa-server
dependsOn: [PRO-57-I18, PRO-57-I50, PRO-57-I51]
---

# PRO-57-I19 — presentation 의 infra 직접 의존 정리 — 모듈 경계를 넘는 것만 끊기

## 배경

presentation 이 `infra` 를 직접 import 하는 파일이 있다(`rg -l 'import com[.]heymoa[.][a-z]+[.]infra' src/main/kotlin/com/heymoa/*/presentation`). 대부분은 api 나 realtime 에 함께 남을 어댑터·설정이라 같은 모듈의 어댑터를 쓰는 것은 막을 이유가 없다. 끊어야 하는 것은 api·realtime 이 볼 수 없는 모듈(영속·외부 어댑터)로 가는 import 와, 두 모듈이 함께 쓰는데 `infra` 패키지에 놓여 공용 계층으로 올려야 하는 타입(설정·지표)으로 가는 import 다(콜백 읽기·페이로드 DTO 는 앞쪽, 두 모듈이 쓰는 설정과 지표는 뒤쪽). `common` 아래는 I20 이 맡는다.

## 하는 것

- [ ] presentation 의 `infra` import 를 최종 소속(api 에 남음 / realtime 에 남음 / 공용 계층 / 외부 어댑터 모듈)별로 분류해 spec 에 표로 남긴다. 소속은 `docs/architecture.md` 의 api·realtime 표로 판정한다
- [ ] 같은 모듈에 남는 것은 코드를 바꾸지 않고 경계 규칙 테스트(I04)의 허용 항목에 「같은 모듈 내」로 표시한다
- [ ] 공용 계층·외부 어댑터 모듈로 가는 것만 포트나 공용 위치의 타입으로 바꾼다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 컨트롤러 이동
- 계약 변경

## 완료 기준

- [ ] spec 의 분류표에서 공용 계층·외부 어댑터 모듈로 가는 항목이 경계 규칙 테스트(I04)의 허용 목록에서 빠지고, 남은 항목은 모두 「같은 모듈 내」 표시가 있다
- [ ] 계약 산출물이 같은 `dev` 커밋의 이동 전 빌드와 차이가 없다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

I20 이 이 이슈를 선행으로 두지 않으므로 두 이슈가 presentation 의 같은 파일(`infra` 와 `common.infra` 를 둘 다 import 하는 파일. 착수 때 `rg` 로 찾는다)을 함께 바꿀 수 있다. 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다.

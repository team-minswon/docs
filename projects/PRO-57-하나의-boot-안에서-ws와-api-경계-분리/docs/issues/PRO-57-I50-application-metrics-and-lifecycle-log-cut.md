---
draftId: PRO-57-I50
title: application 의 지표·수명주기 로그 보조 직접 의존 끊기
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I50 — application 의 지표·수명주기 로그 보조 직접 의존 끊기

## 배경

application 이 `<도메인>.infra` 의 지표 클래스(`*Metrics`)와 수명주기 로그 보조(`*LifecycleLog`)를 직접 import 한다(`rg -P -l '^import com[.]heymoa[.](?!common)[a-z]+[.]infra[.][A-Za-z0-9_.]*(Metrics|LifecycleLog)' src/main/kotlin/com/heymoa/*/application`). application 을 공용 계층으로 옮기려면 이 타입들을 공용 계층에서 쓸 수 있어야 한다. `*LifecycleLog` 는 로거를 선언한 클래스라 패키지를 옮기면 로거 이름(`scope_name`)이 바뀌고, 로거 이름은 운영 대시보드·알림이 읽는 값이라 프로젝트는 로거를 선언한 클래스의 패키지 이동을 금지한다(`harness/rules/logging.md`).

## 하는 것

- [ ] 로거를 선언하지 않은 지표 클래스를 공용 위치로 옮긴다. 지표 이름·태그·등록 방식은 그대로다
- [ ] 로거를 선언한 수명주기 로그 클래스는 옮기지 않고, application 의 호출을 공용 계층이 소유하는 포트 뒤로 돌린다. 구현 클래스의 패키지와 로그 문구·레벨은 그대로다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 지표 이름·태그·로그 문구·레벨 변경
- 전사 지표의 프로젝트 저장소 의존 해소(I12)와 분석 → 프로젝트 만료 정리 호출의 해소(I14)
- 설정 타입(I18)·외부 클라이언트(I51)·`com.heymoa.common` 아래 타입(I20)

## 완료 기준

- [ ] 위 `rg` 명령의 결과가 없다
- [ ] 이동 diff 에 package·import 줄 외 변경이 없다(`git diff -M` 으로 확인). 지표 이름·태그·로그 문구를 정의한 줄이 바뀌지 않는다
- [ ] 로거를 선언한 클래스의 패키지가 바뀌지 않았다(`harness/rules/logging.md` 의 의존 목록과 대조)
- [ ] 지표 이름을 단언하는 기존 시험이 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

프로젝트 수명주기 로그는 분석 쪽 만료 정리도 import 하는데 그 호출을 I14 가 프로젝트 쪽으로 옮기고, 전사 지표는 I12 가 의존을 바꾼다. 같은 파일을 둘이 바꾸므로 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다.

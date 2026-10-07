---
draftId: PRO-57-I18
title: application 의 설정 타입 직접 의존 끊기 — Properties · 실행기 이름 상수
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I18 — application 의 설정 타입 직접 의존 끊기 — Properties · 실행기 이름 상수

## 배경

application 이 `<도메인>.infra` 의 설정 타입(`*Properties`)과 실행기·스케줄러 이름 상수를 직접 import 한다(목록은 `rg -P -l '^import com[.]heymoa[.](?!common)[a-z]+[.]infra[.][A-Za-z0-9_.]*(Properties|EXECUTOR|SCHEDULER)' src/main/kotlin/com/heymoa/*/application` 로 얻는다). application 을 공용 계층으로 옮기려면 이 타입들이 공용 계층 쪽에 있어야 한다. I08 이 옮긴 타입은 제외하고 `common` 아래는 I20, 지표·로그 보조는 I50, 외부 클라이언트는 I51 이 맡는다.

## 하는 것

- [ ] application 이 읽는 `@ConfigurationProperties` 데이터 클래스와 실행기·스케줄러 이름 상수를 공용 위치로 옮긴다. prefix·키·기본값·상수 이름은 바꾸지 않는다
- [ ] `@ConfigurationPropertiesScan`(`com.heymoa` 루트)이 옮긴 타입을 그대로 찾는지 기동 시험으로 확인한다
- [ ] `harness/rules/architecture.md` 의 「대기·간격·시한은 Properties 로 받는다」 절 등 이 초안이 어긋나게 만드는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- Properties 의 키·기본값·상수 이름 변경
- 지표·로그 보조의 이동(I50)과 외부 클라이언트 포트(I51)
- `com.heymoa.common` 아래 타입(I20)과 어댑터 위치 이동(후속 초안)

## 완료 기준

- [ ] 위 `rg` 명령의 결과가 없다
- [ ] `rg -o --no-filename -N '@ConfigurationProperties[(][^)]*[)]' src/main/kotlin | sort` 의 목록이 이동 전후 같다
- [ ] 기동을 포함한 `./gradlew spotlessCheck build` 가 기준선과 같은 결과로 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

노트 삭제 서비스처럼 I12 가 바꾸는 파일과 겹친다. 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다.

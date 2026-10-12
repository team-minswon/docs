---
draftId: PRO-57-I32
title: api 모듈 이전 1 — note · proposal · analysis · workspace 컨트롤러와 DTO
repository: heymoa-server
dependsOn: [PRO-57-I52]
---

# PRO-57-I32 — api 모듈 이전 1 — note · proposal · analysis · workspace 컨트롤러와 DTO

## 배경

REST 컨트롤러와 응답 DTO 가 도메인 패키지 안에 있어 realtime 코드와 같은 모듈이다. 도메인 묶음 단위로 옮긴다.

## 하는 것

- [ ] 위 도메인의 컨트롤러·요청·응답 DTO 를 api 모듈로 옮긴다. 응답 DTO 가 domain 타입을 직접 쓰는 것은 그대로 둔다(api→공용 의존은 허용 방향)
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 계약 변경
- 경로 재배치

## 완료 기준

- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물을 비교하면 차이가 없다
- [ ] api 소스에 realtime 소속 패키지 import 가 없고 `./gradlew :api:build` 가 공용 계층만으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

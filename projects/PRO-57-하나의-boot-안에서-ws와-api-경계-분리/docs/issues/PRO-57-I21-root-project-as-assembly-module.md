---
draftId: PRO-57-I21
title: 모듈 뼈대 — 루트 프로젝트를 조립 모듈로 고정 · Docker 빌드의 소스 복사 일반화 · 롤백 리허설
repository: heymoa-server
dependsOn: [PRO-57-I03]
---

# PRO-57-I21 — 모듈 뼈대 — 루트 프로젝트를 조립 모듈로 고정 · Docker 빌드의 소스 복사 일반화 · 롤백 리허설

## 배경

저장소는 Gradle 모듈이 하나라 경계를 만들 자리가 없다. 조립 모듈(`app-boot` 역할)을 새 폴더로 만들어 소스 전체를 옮기면 모든 파일의 경로가 한 번에 바뀌어, 병행 브랜치가 옛 경로에 새로 만드는 파일이 컴파일 대상에서 조용히 빠지고 `deploy/app/Dockerfile` builder 단계의 소스 복사와 CI 의 마이그레이션 점검 경로도 함께 깨진다. 그래서 조립 모듈은 새 폴더가 아니라 지금의 루트 프로젝트로 두고 소스를 옮기지 않는다. 이후 모듈(`core`·`realtime` 등)은 루트 아래 하위 폴더로 추가되고 루트가 모두를 의존한다. 이 초안이 끝나면 모듈 폴더가 늘어도 Docker builder 가 같은 줄로 모두 복사하고, 이전 이미지로 되돌릴 수 있음이 확인돼 있다.

## 하는 것

- [ ] 루트 프로젝트를 조립 모듈로 고정한다. 소스·테스트·리소스는 옮기지 않는다. 이후 모듈은 루트 아래 하위 폴더로 `settings.gradle.kts` 에 선언하고 루트가 모두를 의존한다는 규칙을 설정과 규칙 문서에 적는다
- [ ] `deploy/app/Dockerfile` builder 단계의 소스 복사를 모듈 폴더가 늘어도 다시 고치지 않는 형태로 일반화한다(I03 이 더한 `build-logic` 복사에 이어 모듈 폴더를 함께 복사하고, `.dockerignore` 는 빌드 산출물과 `docs` 를 계속 제외한다). jar 의 이름·위치, 계약 산출물 경로(`build/api-spec/openapi3.yml`), 커버리지 리포트 경로(`build/reports/kover/report.xml`)는 루트 프로젝트가 계속 만들어 기존과 같다
- [ ] 병합 전에 lab 또는 로컬 compose 에서 이전 커밋 이미지와 이 브랜치 이미지를 번갈아 기동해 같은 점검(헬스체크, WebSocket 접속)이 통과하는지 확인하고 기록한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 소스·테스트·리소스 폴더의 이동
- 패키지 변경
- 모듈 선언과 코드 이동(후속 초안)
- jar 이름·위치, CI·Dockerfile 의 단계 구성 변경(소스·모듈 위치를 가리키는 줄만 고친다)

## 완료 기준

- [ ] `./gradlew bootJar` 뒤 `build/libs/` 에 기존 이름의 jar 가 기존 위치에 있고 `java -jar` 로 기동해 `/actuator/health` 가 UP 이다
- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물과 `asyncapi.yml` 을 비교하면 차이가 없다
- [ ] `git diff --stat -M origin/dev...HEAD` 에 소스·테스트·리소스 파일의 변경이 없고 변경이 `deploy`·`settings.gradle.kts`·규칙 문서에 한정된다
- [ ] `docker build -f deploy/app/Dockerfile .`(기본 타깃)이 통과하고, 빈 모듈 폴더를 임시로 하나 더해도 Dockerfile 을 다시 고치지 않고 통과한다(확인 뒤 되돌린다)
- [ ] 이전·이후 이미지 교차 기동 점검 기록이 이슈 계획 폴더에 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

병행 브랜치와의 경로 충돌은 이 이슈가 만들지 않는다(소스를 옮기지 않는다). 파일을 옮기는 이후 이슈가 각자 착수 조건에서 다룬다. Docker 빌드 컨텍스트에 모듈 폴더의 빌드 산출물이 실리지 않는지 `.dockerignore` 로 확인한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

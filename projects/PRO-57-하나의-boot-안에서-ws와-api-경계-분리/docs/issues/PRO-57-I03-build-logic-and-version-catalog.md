---
draftId: PRO-57-I03
title: 빌드 공통 설정 추출 — build-logic 규약 플러그인 · 버전 카탈로그
repository: heymoa-server
dependsOn: [PRO-57-I01]
---

# PRO-57-I03 — 빌드 공통 설정 추출 — build-logic 규약 플러그인 · 버전 카탈로그

## 배경

컴파일러 옵션, toolchain, 테스트 환경(로케일·힙), 포맷, 커버리지, 영속 설정, 계약 생성 설정이 루트 빌드 파일 하나에 있어 모듈을 나누면 새 모듈에서 빠지거나 잘못 적용될 수 있다. 의존성 버전도 한곳에서 읽히지 않는다. 이 초안은 파일을 옮기지 않고 설정만 적용 범위별로 나눈다.

## 하는 것

- [ ] `build-logic` 복합 빌드에 규약 플러그인을 적용 범위별로 만든다: 모든 Kotlin 모듈(컴파일러 옵션·toolchain·포맷·테스트 환경, `kotlin-spring` — 스프링 빈을 가진 클래스가 프록시를 쓰려면 열려 있어야 하므로 빈이 있는 모든 모듈에 필요하다), 영속(KSP·Querydsl·`kotlin-jpa`·allopen — 엔티티를 가진 모듈에 붙고 2단계 동안은 공용 계층도 가진다), 계약 생성(스니펫·정규화·집계), 실행 jar. 루트 `build.gradle.kts` 의 설정을 값 변경 없이 옮기고, 영속 규약은 모듈 이름을 가정하지 않아 엔티티를 임시로 가지는 모듈에도 붙는다
- [ ] 의존성은 `gradle/libs.versions.toml` 로 옮긴다. 카탈로그에는 플러그인, Boot 비관리 라이브러리, 명시적으로 쓰는 BOM 좌표만 두고 Boot 관리 라이브러리의 버전은 BOM 에 맡긴다
- [ ] `deploy/app/Dockerfile` 의 builder 단계(`--target` 없이 부르는 로컬·lab 이미지 빌드가 쓴다)가 복사하는 목록에 `build-logic` 을 더한다. 이 이슈의 Dockerfile 변경은 이것과, builder 가 `gradle.properties` 를 복사하게 하는 한 줄(구현 기록 참조)이다
- [ ] `spotless` 가 `build-logic` 을 검사할지 정하고 `spotlessCheck` 를 통과시킨다
- [ ] 계약 산출물 경로와 jar 경로는 바꾸지 않는다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- LINE `build-recipe-plugin` 도입(모듈 이름의 기술 토큰이 아니라 책임 이름을 쓰는 구조라 이득이 없다)
- 소스 이동(후속 초안)

## 완료 기준

- [ ] 규약 플러그인별 적용 대상이 `build-logic` 의 플러그인 id 와 각 빌드 파일의 `plugins {}` 선언만으로 읽히고, 새 모듈이 공통 설정을 빠뜨릴 수 없다(`kotlin-spring` 은 모든 Kotlin 모듈에, JPA·allopen 은 엔티티를 가진 모듈에만 적용된다)
- [ ] 이동 전·후 `./gradlew dependencies --configuration runtimeClasspath` 와 `testRuntimeClasspath` 의 해석 결과(그룹:이름:버전)가 같다
- [ ] 이동 전·후 `./gradlew clean bootJar` 산출물의 파일 이름 목록(`unzip -Z1`)과 `./gradlew clean openapi3` 산출물 해시가 같다
- [ ] 컴파일러 옵션·테스트 환경(로케일·힙)·커버리지 제외 필터·포맷 대상의 이전·이후 값을 나란히 적은 표가 계획 폴더에 있고 값이 같다
- [ ] 루트 `build.gradle.kts` 에 컴파일러 옵션·테스트 환경·포맷·커버리지·계약 생성 블록이 남아 있지 않다
- [ ] `docker build -f deploy/app/Dockerfile .`(타깃 없음)이 성공한다
- [ ] 버전 카탈로그에 Boot 관리 라이브러리의 개별 버전이 없다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

Boot 의존성 관리가 한 모듈에만 적용되면 버전 없는 선언을 쓰는 다른 모듈이 해석에 실패한다. 이후 모듈마다 같은 BOM 을 적용하는 방법을 이 초안에서 정한다. 또 Docker builder 가 `build-logic` 을 복사받지 못하면 `./gradlew bootJar` 가 설정 단계에서 죽는데, CI 의 prebuilt 경로에서는 안 보이고 로컬·lab 이미지에서만 보인다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-953

- PR: heymoa-server#363(프로젝트 브랜치 squash `8f615c91`).
- `build-logic` 복합 빌드에 규약 플러그인 4개를 만들었다: `heymoa.kotlin-conventions`(모든 Kotlin 모듈·`kotlin-spring`·Boot BOM), `persistence-conventions`(KSP·Querydsl·`kotlin-jpa`·allopen), `contract-conventions`, `boot-jar-conventions`. 루트 `build.gradle.kts` 설정을 값 변경 없이 옮겨 루트에는 `plugins {}`·메타·`dependencies {}` 만 남았다.
- `gradle/libs.versions.toml` 에는 플러그인·Boot 비관리 라이브러리·명시적 BOM 만 둔다. Testcontainers 는 BOM 값과 같아 버전 없는 선언으로 바꿨다.
- 검증: 이동 전(`e0ee79ef`) 대비 `runtimeClasspath` 237개·`testRuntimeClasspath` 354개 해석 결과 동일, `bootJar` 엔트리 2861줄 동일, `openapi3.yml`·`asyncapi.yml` 해시 동일, 컴파일러 옵션·테스트 환경·kover 필터 값 대조표 동일(달라진 것은 포맷 대상이 8개로 늘어난 것 하나, 의도). `docker build -f deploy/app/Dockerfile .` 성공. 기준선 대조(계약·테스트 2914건·리스너·인벤토리) 동일, `./gradlew spotlessCheck build` 통과.
- `AGENTS.md` 의 「Spring Boot 3.5」를 4.1 로 바로잡고 `build-logic`·카탈로그 행을 더했다.
- 설계와 달라진 것: Dockerfile 변경이 한 줄 더 있다. builder 가 `gradle.properties` 를 복사하지 않아 Kotlin 데몬이 기본 힙 512MB 로 뜨는데 `build-logic` 이 컴파일을 한 번 더 하면서 `compileKotlin` 이 OOM 으로 죽었다(두 번 재현). `gradle.properties` 복사 한 줄과 주석을 더해 해결했고, 이 줄이 없으면 Docker 빌드가 실패한다. 계약 규약의 집계 task 와 `restdocs-api-spec-mockmvc` 의존 선언은 옮기지 않고 후속(APP-965 범위)으로 뒀다.
- 남은 위험: `build-logic` 의 Kotlin 은 Gradle 내장 컴파일러(2.3.20)로 컴파일되어 앱(2.3.21)과 다르다(Gradle API 만 써서 지금은 무해). `build-logic` 복사를 뺐을 때 설정 단계에서 죽는지는 시험하지 않았다.

---
draftId: PRO-57-I54
title: 마이그레이션 리소스의 영속 모듈 이전 — Flyway 위치 · 중복 점검 경로
repository: heymoa-server
dependsOn: [PRO-57-I22]
---

# PRO-57-I54 — 마이그레이션 리소스의 영속 모듈 이전 — Flyway 위치 · 중복 점검 경로

## 배경

Flyway 마이그레이션이 조립 모듈의 리소스 폴더(`db/migration`)에 있다. 영속 모듈이 스키마를 소유하도록 옮기되, 실행 jar 안에서도 같은 순서로 도는지 확인해야 한다. 병행 브랜치가 이 폴더에 새 마이그레이션을 계속 추가한다.

## 하는 것

- [ ] Flyway 마이그레이션 리소스를 영속 모듈의 같은 상대 경로(`db/migration`)로 옮기되 파일 내용과 버전 번호는 그대로 둔다
- [ ] CI 의 마이그레이션 버전 중복 점검 경로와 `harness/rules/data-migration.md`·`AGENTS.md` 의 경로 문구를 같은 PR 에서 고친다

## 안 하는 것

- 마이그레이션 내용·번호 변경(체크섬이 바뀐다)
- 스키마 변경
- 코드 이동

## 완료 기준

- [ ] `git diff -M --stat` 에서 마이그레이션 파일이 이름 변경만 보인다
- [ ] 빈 DB 에 새 `bootJar` 를 기동하면 Flyway 가 마이그레이션을 전부 적용하고 적용 개수가 이동 전과 같으며 헬스체크가 통과한다
- [ ] 같은 버전 두 개를 일부러 만들면 CI 의 중복 점검 명령이 새 경로에서 그것을 잡아낸다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

병행 브랜치가 옛 경로에 새 마이그레이션을 추가하면 두 곳에 흩어진다(Flyway 는 클래스패스의 두 위치를 모두 읽어 오류 없이 돈다). 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합하고 병합 뒤 옛 경로가 비어 있는지 확인한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

### APP-992

- 병합: 프로젝트 브랜치 커밋 `0a5be9b6`(heymoa-server PR #384). 계획 기록은 heymoa-server `docs/issues/APP-992-migration-resources-persistence/plan.md`.
- 한 일: `src/main/resources/db/migration` 의 Flyway 마이그레이션 81개를 `persistence/src/main/resources/db/migration` 으로 `git mv` 했다. `git diff -M` 에서 전부 이름 변경만 남고 내용·파일 이름·버전 번호는 그대로다(체크섬 불변). 고친 곳은 `.github/workflows/ci.yml` 「Check migration versions」의 `ls` 경로, `harness/rules/data-migration.md` 경로 문구(옛 경로에는 파일을 두지 않는다는 문장 추가) 둘뿐이다. `application.yml` 의 `locations: classpath:db/migration` 은 클래스패스 경로라 그대로다. 옛 경로를 가정하는 코드는 `rg` 전수 조사(Kotlin 테스트·build 스크립트·Dockerfile·`.dockerignore`·APP-944 스크립트)에서 없었다.
- 검증: 빈 DB 적용은 통합 테스트(`AbstractIntegrationTest`) 전체 통과로 확인했고 `bootJar` 의 `BOOT-INF/lib/persistence.jar` 안에 `db/migration/V*` 가 81개 있으며 옛 경로는 비어 있다. `docker build -f deploy/app/Dockerfile .` 기본 타깃 성공. `V8__dup.sql` 을 일부러 더하고 CI 점검 명령을 새 경로에서 그대로 돌리자 `DUP=[8]` 로 잡혔고 지운 뒤 결과가 비었다. `./gradlew spotlessCheck build` 전체 통과(4분 56초, 프로젝트 브랜치 `54e4cc1f` 위), 계약 해시 동일, 테스트 감소·개명 0건. 헬스체크용 컨테이너 기동은 따로 하지 않았다(통합 테스트와 jar·Docker 빌드로 갈음).
- 초안과 달라진 점: 없다. 작업 시점에 원격에는 `origin/dev` 와 프로젝트 브랜치뿐이었고 두 브랜치의 마이그레이션 이력이 같아 충돌이 없었다.
- 남은 위험(병합 전 점검): dev 가 그 사이 옛 경로에 새 마이그레이션을 더하면 git 이 rename 을 따라가지 못해 옛 경로에 새 파일로 남는다. Flyway 는 클래스패스 두 위치를 모두 읽으므로 버전이 다르면 오류 없이 섞이고 같으면 기동이 죽으며, CI 점검은 새 경로만 봐서 못 잡는다. 프로젝트 브랜치를 dev 에 병합하기 전에 `git ls-tree -r origin/dev -- src/main/resources/db/migration` 이 비어 있는지 확인하고, 남아 있으면 같은 PR 에서 persistence 쪽으로 옮겨야 한다(마무리 점검 목록에 추가했다).

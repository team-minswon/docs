# Flyway 마이그레이션 번호를 시각으로 매기고 out-of-order 를 켠다

> Linear APP-623 · Done · heymoa-server, Improvement · 생성 2026-09-14 · 완료 2026-09-14
> 프로젝트: 없음
> 연결: [APP-623] Flyway 마이그레이션 번호를 시각으로 매기고 out-of-order 를 켠다 — https://github.com/team-minswon/heymoa-server/pull/212
> 연결: registry: heymoa-server 마이그레이션 번호는 시각으로 매기고 옮기지 않는다 — https://github.com/team-minswon/heymoa-harness/pull/2

## 현상

마이그레이션 번호가 `origin/dev 최댓값 + 1` 순번이라 브랜치 둘이 같은 번호를 잡는다. 이미 두 번 번호를 옮겼다 — `7d80ed71 마이그레이션을 V34~V38 로 옮깁니다`, `d368beb5 V33~V37 로 당깁니다`. 한 번 어느 DB 에 적용된 번호를 옮기면 그 DB 는 「적용된 버전이 사라졌다」로 기동에 실패하므로, 지금까지는 운영 전이라 통했을 뿐이다.

## 무엇을 바꾸나

1. **번호는 만든 시각.** 다음 파일부터 `V{yyyyMMdd}_{HHmm}__{slug}.sql`. Flyway 는 `_` 를 `.` 로 읽어 `20260914.2130` 처럼 정렬하므로 기존 V1\~V46 뒤에 온다. 기존 파일은 손대지 않는다.
2. `spring.flyway.out-of-order: true`**.** 먼저 만든 브랜치가 나중에 머지되면 낮은 번호가 늦게 도착한다. 기본값은 이것을 거부한다.
3. **CI 에서 같은 버전 파일 둘이면 실패.** `ci.yml` 의 build 잡에 열 줄.
4. 저장소 안 하네스 `harness/rules/data-migration.md` 의 「V 번호는 최댓값+1」절을 「시각으로 매긴다, 적용된 번호는 옮기지 않는다」로 바꾸고, 같은 규칙을 가리키는 `harness/rules/issue-tracking.md`·`harness/README.md` 도 맞춘다. team-minswon/heymoa-harness 레지스트리는 건드리지 않는다.

## 안 하는 것

* 기존 V1\~V46 재명명. 이력 테이블과 어긋난다.
* Liquibase 등 도구 교체.

## 다 됐다고 판단하는 기준

* 두 브랜치가 각자 마이그레이션을 만들어 어느 순서로 머지해도 번호 충돌·기동 실패가 없다.
* 같은 버전 파일이 둘이면 CI 가 빨간불.
* 규칙 문서와 레지스트리가 같은 말을 한다.

## 근거

`git log --diff-filter=R -- src/main/resources/db/migration` 의 번호 이동 커밋 2건. Flyway 문서 「Versioned Migrations — version with underscores」, `outOfOrder` 옵션.

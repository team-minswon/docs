---
draftId: PRO-57-I47
title: 아키텍처 규칙 최종 대조 — 검증 시나리오 전체 실행 · 롤백 리허설 · 브랜치 리베이스
repository: heymoa-server
dependsOn: [PRO-57-I46, PRO-57-I54, PRO-57-I61]
---

# PRO-57-I47 — 아키텍처 규칙 최종 대조 — 검증 시나리오 전체 실행 · 롤백 리허설 · 브랜치 리베이스

## 배경

구조 전환 이슈마다 규칙 문서를 고쳤지만 최종 구조와 문서의 일치를 한 번 확인해야 하고, 운영 점검은 병합 뒤에만 할 수 있다.

## 하는 것

- [ ] `harness/rules/architecture.md`, `AGENTS.md` 의 구조 설명, `testing.md` 의 테스트 배치 설명, `data-migration.md` 의 경로 문구가 최종 모듈 구조와 일치하는지 대조해 어긋남을 고친다
- [ ] `docs/qa.md` 의 검증 시나리오를 전부 실행하고 결과를 기록한다
- [ ] 최종 이미지와 이전 이미지를 lab 또는 로컬 compose 에서 번갈아 기동해 I21 과 같은 롤백 리허설을 되풀이하고 기록한다
- [ ] 프로젝트 브랜치를 `dev` 위로 rebase 한다

## 안 하는 것

- 별도 프로세스 분리

## 완료 기준

- [ ] `settings.gradle.kts` 의 모듈 이름 각각이 `AGENTS.md`·`harness/rules/architecture.md` 에 적힌 디렉터리 경로와 일치하고 그 경로가 실제로 존재한다(대조 명령이 기록돼 있다)
- [ ] `AGENTS.md`·`harness/` 의 경로 표기가 실제 구조(루트 조립 모듈과 각 모듈 폴더)와 일치한다 — 문서가 가리키는 경로가 모두 존재하고, 존재하는 모듈 폴더가 모두 문서에 있다(대조 명령이 기록돼 있다)
- [ ] `docs/qa.md` 의 검증 시나리오가 모두 통과로 기록돼 있다
- [ ] 롤백 리허설 기록이 있고 두 점검의 결과가 기준선과 같다
- [ ] 시작 커밋 이후 `.github`·`deploy` 의 변경이 소스 위치를 가리키는 줄에 한정되고 jar 이름·위치와 단계 구성은 같다(`git diff <시작 커밋>..HEAD -- .github deploy` 로 확인)
- [ ] 프로젝트 브랜치가 `dev` 위로 충돌 없이 rebase 되고 rebase 뒤 `./gradlew spotlessCheck build` 가 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

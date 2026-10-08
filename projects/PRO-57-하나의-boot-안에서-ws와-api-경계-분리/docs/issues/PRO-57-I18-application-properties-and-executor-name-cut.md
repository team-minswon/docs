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

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-974, heymoa-server PR #377, 프로젝트 브랜치 `a2142061`.

- application 이 읽는 `@ConfigurationProperties` 데이터 클래스 12개를 `git mv` 로 `com.heymoa.shared.infra` 로 옮겼다. prefix·키·기본값은 불변이고 파일 내용은 package 줄만 바뀌었으며, 같은 패키지에서 import 없이 쓰던 13곳에 import 를 추가했다.
- 실행기·스케줄러 이름 상수 3개(`ANALYSIS_DISPATCH_EXECUTOR`·`OUTBOX_KICK_EXECUTOR`·`SUMMARY_REDISPATCH_SCHEDULER`)를 각 Config 의 companion 에서 `shared/infra/ExecutorNames.kt` 최상위 `const val` 로 옮겼다(이름 불변, 로거를 선언한 Config 클래스는 옮기지 않음).
- 완료 기준: 넓힌 `rg` 결과 없음, `@ConfigurationProperties` 17줄 목록이 이동 전후 `diff` 가 비어 있음, `@ConfigurationPropertiesScan`(`com.heymoa` 루트)이 새 위치를 그대로 찾아 기동 통합 테스트가 전부 통과(인벤토리에 Properties 빈 12개가 새 패키지 이름으로 뜸).
- `backward-imports.txt` 에서 `DeleteNoteService → diarization.infra.DiarizationProperties` 1줄 삭제(추가 0, APP-947 이 지운 줄과 겹쳐 둘 다 지움). 규칙 문서는 `architecture.md` 의 `shared/infra` 구조 줄에서 `(후속)` 삭제, 「대기·간격·시한」 절에 Properties 를 둘 자리 한 문장 추가, `AGENTS.md` infra 줄 정렬.
- 프로젝트 브랜치 head(`998e2d3a`) 위 rebase 뒤 `./gradlew spotlessCheck build` 전체 통과(6분 6초). 계약 해시 동일, 테스트 목록 감소·개명 0건.
- 초안과 달라진 점: (1) `ToolProvider` 를 `integration/domain` 에서 `shared/domain` 으로 옮겼다. `IntegrationProperties` 가 `Map<ToolProvider, …>` 를 들고 있어 안 옮기면 `shared` 가 도메인을 import 하게 된다. 열거형이고 영속이 이름 문자열이라 안전하며 전체 이름 문자열(JPQL 등) 참조가 없음을 `rg` 로 확인했다. (2) `FlacEncoder.ENCODE_TIMEOUT` 을 `DiarizationProperties` companion 으로 옮겼다(값 10분 동일). (3) 완료 기준 `rg` 는 목적지 `shared.infra` 도 잡으므로 `(?!common)` 을 `(?!common|shared)` 로 넓혀 돌렸다.
- 기준선 차이: 리스너 대조는 `@Order` 두 줄(APP-966), 인벤토리는 Properties 빈 이름의 패키지 변경과 앞선 이슈가 더한 빈 둘이다. 기준선 갱신은 모듈 컷 단계에서 정한다.

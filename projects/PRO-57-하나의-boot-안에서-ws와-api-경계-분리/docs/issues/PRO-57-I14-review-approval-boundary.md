---
draftId: PRO-57-I14
title: 분석의 프로젝트 후방 의존 해소 — 읽기 포트 · 만료 정리 · 검토본 확정 경계
repository: heymoa-server
dependsOn: [PRO-57-I05, PRO-57-I11, PRO-57-I48]
---

# PRO-57-I14 — 분석의 프로젝트 후방 의존 해소 — 읽기 포트 · 만료 정리 · 검토본 확정 경계

## 배경

층 순서를 거스르는 import 는 분석에서 프로젝트로 가는 방향이다. 분석 입력 조립이 프로젝트 저장소를, 콜백 처리와 대체 대상 조회가 프로젝트 지식 조회를, 만료 정리가 프로젝트 분석 요청 저장소와 수명주기 로그를 쓴다. 분석 DTO 의 프로젝트 지식 타입은 I08 이 옮겨 푼다. 회의 검토본 확정은 한 REPEATABLE_READ 트랜잭션에서 분석의 검토본을 읽고 프로젝트 지식을 쓰지만 프로젝트 → 분석 방향이라 허용 방향이고, 확정의 소속은 영속 분리(I40)가 쓰는 묶음 단위의 입력이다.

## 하는 것

- [ ] 확정이 한 트랜잭션으로 바꾸는 범위(검토본 읽기 → 프로젝트 지식 쓰기 → 승인 기록 → 이벤트 발행)와 소속을 spec 으로 고정하고 경계 선언에 반영한다
- [ ] 분석 입력 조립의 프로젝트 조회는 I11 의 포트로 바꾼다. 분석 입력이 읽는 값 전부가 포트 값에 있는지 I11 과 맞춘다
- [ ] 콜백 검증과 대체 대상 조회의 프로젝트 지식 읽기는 분석 쪽이 소유하는 읽기 포트(구현은 프로젝트)로 바꾼다
- [ ] 프로젝트 분석 요청 만료 정리(만료 정리 핸들러의 프로젝트 몫)를 프로젝트 쪽으로 옮기거나 포트로 푼다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 확정 규칙·승인 충돌 판정·REPEATABLE_READ 격리·재시도 방식 변경
- 검토본 응답 계약 변경
- 프로젝트 → 분석 방향 import 해소(허용 방향)
- 프로젝트 지식 타입의 위치 이동(I08)

## 완료 기준

- [ ] `rg -l 'import com[.]heymoa[.]project' src/main/kotlin/com/heymoa/analysis/application src/main/kotlin/com/heymoa/analysis/domain` 결과가 없다
- [ ] 확정 통합 테스트와 확정 인수 테스트가 이동 전후 같은 결과를 낸다
- [ ] I05 의 처리 시점 기준선 테스트가 같은 목록으로 통과한다
- [ ] 경계 규칙 테스트(I04)의 허용 목록에서 분석 → 프로젝트의 application·domain 항목이 빠진다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

확정은 같은 트랜잭션·스냅샷 안에서 읽어야 한다. 읽기 포트를 끼운 뒤에도 REPEATABLE_READ 트랜잭션 안에서 호출되는지 확인한다. 만료 정리가 프로젝트 수명주기 로그를 쓰므로 I50 과 같은 파일을 바꾼다. 경계의 소속은 이 초안의 spec 이 정한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-952, heymoa-server PR #386(프로젝트 브랜치에 squash `1dcfb3a5`). APP-972·977·986 과 겹쳐 rebase 충돌 셋을 손으로 풀었다(`RecordExpiredAnalysisRequestsHandler`·`ReceiveMeetingAnalysisCallbackService`·`backward-imports.txt`).

- 분석 입력 조립(`ReadMeetingAnalysisSourceHandler`)의 프로젝트 조회를 APP-994 의 `ProjectReader` 로 바꿨다. 분석 입력이 읽는 `workspaceId`·`approvalVersion` 이 이미 `ProjectView` 에 있어 포트 값은 늘리지 않았다.
- 콜백 검증과 대체 대상 조회의 프로젝트 지식 읽기는 분석이 소유한 `ProjectKnowledgeReader`(`hasNode`·`hasTask`·`nodeOrigins`)로 읽고, 구현은 `project/application/ProjectKnowledgeReaderImpl` 이다.
- 만료 정리의 프로젝트 몫은 분석이 소유한 포트 `ProjectAnalysisExpiryRecorder` 로 풀었고 구현은 프로젝트 application 의 `RecordExpiredProjectAnalysisRequestsHandler` 다. 초안이 「옮기거나 포트로 푼다」로 열어 둔 것을 포트로 택한 이유는, 핸들러를 둘로 쪼개면 스케줄러가 트랜잭션 두 개를 돌려 커밋이 갈라지기 때문이다. 수명주기 로그는 APP-972 의 `ProjectAnalysisLifecycle` 포트를 받는다.
- 확정 경계(별도 spec 은 없고 plan 이 그 역할): 확정은 한 `REPEATABLE_READ` 트랜잭션에서 검토본 읽기, 프로젝트 지식 쓰기, 승인 기록, 이벤트 발행을 하며 소속은 프로젝트다(프로젝트 → 분석 방향이라 허용 방향). `BoundaryRuleTest` KDoc 과 `harness/rules/architecture.md` 에 반영했고 확정 규칙·격리·재시도는 건드리지 않았다.
- 새 포트 구현에는 `@Transactional` 을 달지 않았다. 입력 조립은 `CaptureMeetingAnalysisRequestHandler` 의 `REPEATABLE_READ` 트랜잭션 안에서, 콜백 검증은 `ReceiveMeetingAnalysisCallbackService` 의 `@Transactional` 안에서 불리므로 호출자의 격리와 스냅샷을 그대로 쓴다.
- 허용 목록에서 분석 → 프로젝트 5줄 삭제(추가 0). 완료 기준 `rg` 결과 없음. 확정 통합·인수 테스트와 `EventListenerTimingBaselineTest` 통과, 계약 해시 동일, 테스트 목록 감소·개명 0건. 기존 테스트 수정은 `ReceiveMeetingAnalysisCallbackServiceIT` 가 서비스를 생성자로 직접 만드는 곳의 인자 타입뿐이다.
- `./gradlew spotlessCheck build` 전체 통과(단독 4분 4초, APP-977·986 과 쌓은 최종 상태 3분 14초). 계약 해시·테스트 대조는 APP-972 위로 rebase 하기 전 상태에서 했고, rebase 뒤에는 전체 빌드로 갈음했다.
- 만료 정리의 로그·카운터 호출 순서가 한 칸 달라졌다(DB 처리 순서·`afterCommit` 등록 순서·로그 문구·키·레벨·로거 이름은 같다). `ProjectAnalysisLifecycleLog`·`RecordExpiredAnalysisRequestsHandler` 의 패키지는 옮기지 않았다.

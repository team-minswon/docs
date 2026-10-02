# 프로젝트 요약 접수의 락 경합 재시도 보강

> 할 일을 빠르게 연달아 완료해도 요약 접수의 락 경합이 재시도로 풀리고, 끝내 못 풀려도 ERROR 알람 대신 WARN으로 남는다.

- 이슈: [APP-831](https://linear.app/minswon/issue/APP-831)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 147227e` · server `dev @ a36b0b2c`
- 구현: heymoa-server PR #328 (`dev` 병합 후 `463e97f2`)

## 문제

2026-10-02 08:47 KST(Loki·CloudWatch 로그, Tempo trace `d201db9d…`)에 한 프로젝트의 할 일 약 100개를 15초 안에 완료 처리했다. 할 일 수정은 projects 행을 `FOR UPDATE`로 잠그고 `approvalVersion`을 올린 뒤(`UpdateProjectTaskService`), 커밋 뒤 이벤트로 요약 접수를 비동기 executor(`AnalysisDispatchExecutorConfig`)에 넘긴다.

접수(`CaptureProjectSummaryRequestHandler`)는 `REPEATABLE_READ` + `REQUIRES_NEW`다. 첫 쿼리(`requireMember`)에서 스냅샷이 잡히고 그 뒤에 projects 행을 `FOR NO KEY UPDATE`로 잠근다. 스냅샷 뒤에 같은 행이나 `project_concept_summaries` 행이 다른 트랜잭션에서 커밋되면 Postgres가 `could not serialize access due to concurrent update`로 거부한다. 낙관락(`@Version`)이 아니라 DB가 판정하는 충돌이다.

`retryOnCaptureRace`(`ProjectAnalysisCaptureRetry.kt`)는 `ConcurrencyFailureException`을 한 번만 다시 시도하고, 두 번째 실패는 그대로 올린다. 주석은 "두 번째도 실패하면 경합이 아니라 다른 문제"라는 전제를 둔다. 이 전제는 같은 프로젝트에 요청이 몰리는 버스트에서 맞지 않는다.

올라온 예외는 `CannotAcquireLockException`이고 `BaseException`이 아니라서, `RequestProjectSummaryOnKnowledgeChanged.request`의 `RuntimeException` 분기가 `log.error`로 남긴다. 같은 구간의 `ProjectKnowledgeConflictException` 2건(접수하려던 판이 이미 낡음)은 `BaseException` 분기라 WARN이었다.

관측된 영향: 사용자 요청은 한 번에 59ms로 끝났다. 요약은 08:48:25에 `SUCCEEDED`로 종결됐다. ERROR 1건이 `#alert`로 갔다. 재시도가 소진된 접수의 요약은 접수되지 않았다.

## 설계

세 가지를 바꾼다. 모두 server 코드이고 데이터·계약은 바뀌지 않는다.

1. **재시도 확대.** `retryOnCaptureRace`가 `ConcurrencyFailureException`에 대해 시도 상한까지 새 트랜잭션으로 다시 시도하고, 시도 사이에 짧은 무작위 대기를 둔다. 상한과 대기는 `AnalysisProperties`의 `captureRetryAttempts`·`captureRetryBackoff`로 받는다. 기다리는 시간을 코드에 박지 않고 Properties로 받는 것이 이 레포의 아키텍처 규칙이고, 시험은 대기를 0으로 준다. 값은 코드와 `application.yml`이 정본이며 이 문서에 적지 않는다. 대기는 dispatch executor 스레드를 잡으므로 접수 한 건이 길어져 큐가 밀리지 않는 선으로 둔다. 최초 저장 경합(`DataIntegrityViolationException`) 경로는 한 번만 다시 시도하되, 두 종류의 실패가 섞여도 접수를 부르는 전체 횟수는 같은 상한을 넘지 않는다(구현 검토에서 확정).
2. **소진 시 WARN.** 상한까지 풀리지 않으면 마지막 예외를 그대로 올리는 의미는 유지한다. `RequestProjectSummaryOnKnowledgeChanged.request`가 `ConcurrencyFailureException`을 `BaseException`과 같이 WARN으로 남긴다. 로그에는 `projectId`와 예외 이름을 싣는다.
3. **요약이 굳는지 확인.** 마지막 변경의 접수가 끝내 실패해도 요약은 `GENERATING`으로 굳지 않는다. `ProjectConceptSummary.begin`은 접수가 성공한 요청에서만 호출되고, 앞선 요청의 결과는 `succeed`가 더 새로우면 저장한다(APP-676). 읽기 경로의 `stale`이 낡았음을 알린다. 다음 변경 계기가 다시 요청해서 최신으로 만든다. 이 사실을 시험으로 고정한다(아래 검증).

검증은 시험을 먼저 쓴다.

- 단위: `CaptureProjectSummaryRequestServiceTest`에 `ConcurrencyFailureException`이 상한 안에서 풀리는 경우와 소진되는 경우를 추가한다. 지금은 이 경로의 시험이 없다.
- 단위: 리스너가 `ConcurrencyFailureException`에 ERROR를 남기지 않는 것을 로그 수준으로 확인한다.
- 통합: `CaptureProjectSummaryRequestServiceIT`의 `runConcurrently`로 같은 프로젝트에 서로 다른 요청 셋을 동시에 접수한다. 시도 상한이 셋이면 접수 하나는 다른 두 접수에만 질 수 있어 끝내 지는 접수가 없어야 한다. 상한을 1로 줄이면(`ANALYSIS_CAPTURE_RETRY_ATTEMPTS=1`) 이 시험이 `CannotAcquireLockException`(`project_concept_summaries` 배치 update)으로 빨개지는 것을 확인했고, 운영에서 본 실패의 로컬 재현이다.
- 통합: 최신 판의 접수가 거부돼도 앞 요청이 `generationRequestId`로 남아 그 완료가 요약을 `SUCCEEDED`로 만드는 것을 고정한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 접수 격리 수준을 `READ_COMMITTED`로 낮춘다 | 접수는 원본을 한 스냅샷으로 읽어야 한다(`ReadProjectKnowledgeHandler`는 호출자가 `REPEATABLE_READ`를 준다는 전제). 충돌은 줄지만 읽기 일관성을 잃는다 |
| 같은 프로젝트 접수를 직렬화한다(advisory lock·키별 큐) | 구조 변경이다. 인스턴스가 둘 이상이라 프로세스 안 잠금으로는 부족하고 DB 수준 잠금이 필요하다. 재시도 조정으로 부족할 때 후속으로 다룬다 |
| 접수 요청을 합친다(디바운스) | 버스트 한가운데의 이벤트를 버려도 되는지 따로 설계해야 한다. 마찬가지로 후속이다 |
| ERROR 로그는 두고 알람 규칙에서 이 scope를 뺀다 | 로그 수준이 알람의 입력이다. scope별 예외를 알람 규칙에 늘리면 이후 비슷한 경합마다 규칙이 늘어난다 |
| 소진된 접수를 큐에 다시 넣는다 | 다음 변경 계기가 다시 요청하고 `stale`이 낡음을 알려서 필요하지 않다. 큐·DLQ 경로가 늘어난다 |

## 범위 밖

- 접수 직렬화·요청 합치기: 재시도 확대 뒤에도 소진이 관측되면 후속 이슈로 낸다.
- 격리 수준, dispatch executor 크기, DB 풀 크기.
- Grafana 알람 규칙.
- 밀린 분석 요청의 404 로그: [APP-832](https://linear.app/minswon/issue/APP-832)가 다룬다. 두 이슈는 서로 독립이다.

## 실패와 되돌리기

- 감지: WARN `접수 경합 재시도`와 소진 WARN의 빈도로 본다. 재시도가 늘어도 소진이 계속 나오면 상한이 모자란 것이다. 소진은 알람이 아니라 로그 검색으로만 보이는 것이 이 설계의 대가다.
- 소진되면 그 접수의 요약은 낡은 채 남고(`stale`) 다음 변경에서 갱신된다. 사용자가 바로 볼 수 있는 것은 낡았다는 표시뿐이다. 이 위험은 받아들인다. 근거는 요약이 승인 사실의 파생 설명이고 확정 조건이 아니라는 `RequestProjectSummaryHandler`의 정의다.
- 구현 검토(codex 적대적 검토)가 이 위험의 한 면을 다시 짚었다. 버스트의 마지막 변경 접수가 상한까지 지고 그 뒤 변경이 없으면 요약은 기약 없이 낡게 남는다. 이 경우 ERROR 알람이 WARN이 되므로 사람이 모른다. 큐가 차서 접수를 넘기지 못하는 기존 경로(`TaskRejectedException`)도 같은 성질이다. 받아들이는 것은 그대로이고, 소진이 실제로 관측되면 접수 직렬화·합치기나 읽을 때 재요청을 후속으로 다룬다.
- 시도 사이 대기가 dispatch 스레드(2개)를 잡아 접수 지연이 늘 수 있다. 큐가 차면 `TaskRejectedException` WARN이 이미 남고, 요약은 다음 변경이 다시 요청한다.
- 되돌리기: 코드 변경만 있고 데이터·스키마·계약 변경이 없다. 직전 이미지 태그로 ECS 태스크 정의를 되돌리면 끝난다. 못 되돌리는 지점은 없다.

## 열린 질문

없음. 상한과 대기 값은 구현에서 정했고 정본은 `AnalysisProperties`와 `application.yml`이다.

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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-831/할-일-완료를-빠르게-연달아-누르면-프로젝트-요약-접수의-락-경합이-error-알람이-됩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

2026-10-02 08:47 KST에 한 프로젝트의 할 일 약 100개를 15초 안에 완료 처리하자 `#alert` 로 `heymoa-server ERROR 1건` 알람이 왔습니다. 할 일을 수정할 때마다 프로젝트 승인 판(`approvalVersion`)이 오르고, 커밋 뒤 개념 요약 접수가 비동기로 이어집니다. 접수 트랜잭션(`CaptureProjectSummaryRequestHandler`, REPEATABLE_READ)은 첫 쿼리에서 스냅샷을 잡은 뒤 projects 행을 잠그는데, 그 사이 다른 트랜잭션이 같은 행(projects, project_concept_summaries)을 커밋하면 Postgres가 `could not serialize access due to concurrent update` 로 거부합니다.

`retryOnCaptureRace` 는 이 실패를 한 번만 다시 시도하고, 두 번째도 실패하면 예외를 그대로 올립니다. 그 예외(`CannotAcquireLockException`)는 `BaseException` 이 아니라서 `RequestProjectSummaryOnKnowledgeChanged` 가 `log.error` 로 남깁니다. 같은 구간의 `ProjectKnowledgeConflictException` 2건은 WARN 이었습니다.

사용자 요청은 59ms에 끝났고 요약은 08:48:25 에 `SUCCEEDED` 로 종결돼 유실은 없었습니다. 끝나면 빠른 연속 클릭에서 재시도가 대부분 풀리고, 소진돼도 ERROR 알람이 울리지 않아야 합니다. 마지막 접수가 끝내 실패해도 요약은 `GENERATING` 으로 굳지 않고 낡음 표시(`stale`)로 남습니다(코드로 확인, spec 참조).

## 하는 것

- [ ] 같은 프로젝트에 접수를 동시에 걸어 `CannotAcquireLockException` 이 재시도 뒤에도 ERROR 로 남는 것을 재현하는 통합 시험을 먼저 추가합니다
- [ ] 접수 재시도의 횟수와 대기를 늘립니다. 값은 plan 에서 정합니다
- [ ] 재시도가 소진된 동시성 실패는 ERROR 가 아니라 WARN 으로 남깁니다
- [ ] 마지막 변경의 접수가 끝내 실패해도 요약이 `GENERATING` 으로 굳지 않고 이전 결과로 `SUCCEEDED` 에 남는 것을 시험으로 고정합니다

## 안 하는 것

* 같은 프로젝트의 접수를 직렬화하거나 합치는 구조 변경. 재시도 조정으로 부족할 때 후속 이슈로 다룹니다.
* 격리 수준, executor 크기, DB 풀 크기 변경
* Grafana 알람 규칙 변경

## 완료 기준

- [ ] 같은 프로젝트에 접수를 동시에 걸어도 ERROR 로그 없이 최신 판의 요청이 보관되는 시험이 통과합니다
- [ ] `./gradlew spotlessCheck build` 가 통과합니다
- [ ] 배포 뒤 할 일을 연속 완료해도 `heymoa-server` ERROR 가 0건이고 요약이 `SUCCEEDED` 로 끝납니다

우선순위는 3 Medium 입니다. 사용자 영향은 없지만 ERROR 알람이 `#alert` 로 가서 진짜 장애와 섞이므로 낮추지 않았습니다.

설계: docs `projects/_미분류/APP-831/spec.md`

---

* 선행: 없음
* 후속: 없음
* 관련: <issue id="3b52a1aa-63df-4739-afee-c15f11a7d16c" href="https://linear.app/minswon/issue/APP-662/예외-핸들러가-남의-사정과-정상-흐름을-errorwarn-으로-올린다">APP-662</issue> (예외 핸들러의 ERROR·WARN 소음 정비), <issue id="156b0f4f-f113-43ea-abb7-a4cc188f6189" href="https://linear.app/minswon/issue/APP-787/server-프로젝트-분석-요청을-아웃박스큐로-발행">APP-787</issue> (프로젝트 분석 요청 발행)
```

### Linear 댓글 원문

#### 댓글 5cc6feb9-cf30-4a1d-8971-1aba657b8f1e

```json
{
  "id": "5cc6feb9-cf30-4a1d-8971-1aba657b8f1e",
  "attachments": [],
  "createdAt": "2026-10-02T01:00:33.961Z",
  "updatedAt": "2026-10-02T01:00:33.768Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료

반영: https://github.com/team-minswon/heymoa-server/pull/328 (`dev` `463e97f2`) · 운영 배포 server `heymoa-server:69` 이미지 `70d24678` (2026-10-02 09:52 KST 시작, 2/2 롤아웃 완료)

**된 것**
- 요약 접수의 락 경합을 상한 3회까지, 시도 사이 쉬며 재시도합니다. 소진은 ERROR 가 아니라 WARN(`개념 요약 접수 경합이 재시도 뒤에도 풀리지 않았습니다`)입니다. 시험을 먼저 써서 빨간 것을 확인한 뒤 구현했고, `./gradlew spotlessCheck build` 2,561건 실패 0 입니다.
- lab A/B(같은 시험, 할 일 60개를 12개씩 동시 완료): 운영 버전(`a36b0b2c`)은 ERROR 23건·재시도 WARN 29건, 이 변경(`70d24678`)은 **ERROR 0건**·재시도 WARN 26건·소진 WARN 9건이었고 요약은 승인 판 120 = 요약 판 120 으로 최신까지 `SUCCEEDED` 였습니다.
- 전체 시나리오(녹음·화자 지정·분석·요약 수정·검토 완료·할 일 수정·에이전트 채팅) lab `smoke` 4/4 통과, 서버 ERROR 0.
- 운영 배포 뒤 최근 10분 server 로그: INFO 98, WARN 2(기동 시 Flyway 안내), ERROR 0.

**안 된 것**
- 소진이 0은 아닙니다. 이렇게 몰리면(동시 12) 소진이 남고, 마지막 변경의 접수가 소진된 뒤 변경이 없으면 요약은 낡은 채 남습니다(WARN 이라 사람이 모릅니다). spec 에서 받아들인 위험이고 PR Notes 에 적었습니다. 소진이 운영에서 관측되면 접수 직렬화·합치기나 읽을 때 재요청을 후속으로 냅니다. 후속 이슈는 아직 만들지 않았습니다.
- 운영에서 실제 연속 완료는 해보지 않았습니다(시험 데이터를 운영에 만들지 않으려고 lab 에서만 재현). 다음 번 연속 완료 때 `heymoa error logs` 알람이 울리지 않는지가 마지막 확인입니다.

**설계와 달라진 것**
- 상한·대기를 코드 상수가 아니라 `AnalysisProperties` 로 받습니다(③ 댓글). 전체 시도 상한을 하나로 셉니다(codex 검토, ③).

docs: `projects/_미분류/APP-831/spec.md` (main `1bc00b6`)
```

#### 댓글 2cfe97ef-ad3e-4e22-8966-739fd9d9a031

```json
{
  "id": "2cfe97ef-ad3e-4e22-8966-739fd9d9a031",
  "attachments": [],
  "createdAt": "2026-10-02T00:36:48.185Z",
  "updatedAt": "2026-10-02T00:36:48.144Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
③ 설계와 달라진 것

- **상한·대기를 코드 상수가 아니라 `AnalysisProperties` 로 받습니다.** spec 은 "코드 상수"라고 적었지만 이 레포 아키텍처 규칙이 기다리는 시간을 코드에 박지 말고 Properties 로 받으라고 정하고(`Sleeper` 같은 래퍼로 가상 시간을 만드는 것도 금지), 시험은 `Duration.ZERO` 로 대기를 줄입니다. 값은 `capture-retry-attempts`(3)·`capture-retry-backoff`(PT0.04S)입니다.
- **전체 시도 상한을 하나로 셉니다.** codex 적대적 검토가 짚었습니다. 기본 키 중복 재시도가 상한에 안 세어져 중복 1회 + 경합 2회면 접수가 4번 불렸습니다. 시험을 먼저 써서 빨간 것을 확인하고 고쳤습니다(`dd4bc8d8`).

spec 의 결정(소진은 WARN, 구조 변경은 후속)은 그대로입니다. PR: https://github.com/team-minswon/heymoa-server/pull/328
```

#### 댓글 079db475-55f8-413c-b13d-ac4521335ffa

```json
{
  "id": "079db475-55f8-413c-b13d-ac4521335ffa",
  "attachments": [],
  "createdAt": "2026-10-02T00:14:38.323Z",
  "updatedAt": "2026-10-02T00:14:38.301Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수

브랜치 `fix/app-831/summary-capture-retry` ← `dev`, plan 은 `docs/issues/APP-831-summary-capture-retry/plan.md` (`e04ac514`) 입니다.

작업 순서
1. 재시도 시험(`ConcurrencyFailureException` 이 상한 안에서 풀림·소진)을 먼저 쓰고 빨간 것을 본 뒤 `retryOnCaptureRace` 를 늘립니다.
2. 리스너 시험(소진은 WARN, 그 밖의 `RuntimeException` 은 ERROR)을 먼저 쓰고 `RequestProjectSummaryOnKnowledgeChanged` 에 분기를 추가합니다.
3. 동시 접수 IT 와 접수 실패 시 요약 상태 IT 를 추가합니다.

마지막 관문은 `./gradlew spotlessCheck build` 입니다. server CI 는 `bootJar` 만 돌려서 머지 전 로컬 `build` 가 시험의 유일한 관문입니다.
```

#### 댓글 badd57dc-03ae-4e14-8558-d9646d926d24

```json
{
  "id": "badd57dc-03ae-4e14-8558-d9646d926d24",
  "attachments": [],
  "createdAt": "2026-10-02T00:11:48.647Z",
  "updatedAt": "2026-10-02T00:11:48.606Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정

**정한 것**
- 접수 재시도를 1회에서 상한 N회로 늘리고 시도 사이에 짧은 무작위 대기를 둡니다. 값은 plan 에서 정하고 동시 시험으로 확인합니다.
- 재시도가 소진된 `ConcurrencyFailureException` 은 `RequestProjectSummaryOnKnowledgeChanged` 가 ERROR 가 아니라 WARN 으로 남깁니다.
- 시험을 먼저 씁니다. 지금은 `ConcurrencyFailureException` 경로의 시험이 없습니다.

**코드로 확인한 것**
- 마지막 접수가 끝내 실패해도 요약은 `GENERATING` 으로 굳지 않습니다. `begin` 은 접수가 성공한 요청에서만 호출되고, 앞선 요청의 결과는 `succeed` 가 더 새로우면 저장합니다(APP-676). 요약은 `SUCCEEDED` 로 남고 읽기 경로의 `stale` 이 낡았음을 알립니다. 다음 변경이 다시 요청해 최신으로 만듭니다. 앞선 설명에서 "앞 요청의 결과는 버려진다"고 한 것은 부정확했습니다.

**일부러 안 한 것**
- 같은 프로젝트의 접수 직렬화·요청 합치기, 격리 수준·executor·풀 크기, 알람 규칙. 재시도 확대 뒤에도 소진이 관측되면 후속으로 냅니다.

**받아들인 위험**
- 소진되면 그 접수의 요약은 낡은 채 남고 다음 변경에서 갱신됩니다. 소진은 알람이 아니라 로그 검색으로만 보입니다.

spec: docs 브랜치 `docs/app-831/summary-capture-retry` @ `4a5625d`
`projects/_미분류/APP-831/spec.md`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-831",
  "uuid": "645efcda-d59b-4076-9431-ab4d2352b68e",
  "title": "할 일 완료를 빠르게 연달아 누르면 프로젝트 요약 접수의 락 경합이 ERROR 알람이 됩니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-831/할-일-완료를-빠르게-연달아-누르면-프로젝트-요약-접수의-락-경합이-error-알람이-됩니다",
  "gitBranchName": "feature/app-831-할-일-완료를-빠르게-연달아-누르면-프로젝트-요약",
  "createdAt": "2026-10-02T00:08:46.815Z",
  "updatedAt": "2026-10-02T01:14:01.161Z",
  "archivedAt": null,
  "completedAt": "2026-10-02T00:39:25.723Z",
  "startedAt": "2026-10-02T00:09:38.992Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Bug"
  ],
  "attachments": [
    {
      "id": "5fbd3bb9-8c30-4842-a808-19b3b17b6654",
      "title": "[APP-831] 할 일 완료를 빠르게 연달아 누르면 프로젝트 요약 접수의 락 경합이 ERROR 알람이 됩니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/328"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-02T00:08:46.815Z",
      "endedAt": "2026-10-02T00:09:38.992Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T00:09:38.992Z",
      "endedAt": "2026-10-02T00:10:27.156Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-02T00:10:27.156Z",
      "endedAt": "2026-10-02T00:13:00.019Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T00:13:00.019Z",
      "endedAt": "2026-10-02T00:39:25.742Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-02T00:39:25.742Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-787",
        "title": "server 프로젝트 분석 요청을 아웃박스·큐로 발행"
      },
      {
        "id": "APP-833",
        "title": "연속 완료로 요약 접수 재시도가 소진되면 요약이 다시 요청되지 않아 낡은 채 남습니다"
      }
    ],
    "duplicateOf": null
  }
}
```

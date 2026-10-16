# 분석 요청 한도 만료와 늦은 callback 의 기록

> 회의 분석·프로젝트 요약 요청이 시간 한도를 넘긴 것과, 넘긴 뒤 callback 이 와서 수락된 것을 요청 행의 열·카운터·로그로 남긴다. 끝나면 「분석 실패」로 보인 요청이 몇 건이고 그중 몇 건이 늦은 callback 으로 되돌아갔는지 셀 수 있다. 사용자에게 보이는 상태 판정과 callback 수락 규칙은 그대로다.

- 이슈: [APP-874](https://linear.app/minswon/issue/APP-874) — 관련 [APP-871](https://linear.app/minswon/issue/APP-871)(ai 쪽 만료 뒤 재전송)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음. 새 열은 응답 DTO(`MeetingAnalysisFlowStatus`·`ProjectConceptSummaryResult`)에 싣지 않고, callback 수신 형식도 그대로다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 heymoa-server `feat/app-874/analysis-request-expiry-record @ 74c3da97`(PR [#340](https://github.com/team-minswon/heymoa-server/pull/340), base `origin/dev @ 08f65ffa`), plan `docs/issues/APP-874-analysis-request-expiry-record/plan.md`

## 문제

**한도는 읽는 시점에 계산하는 값이라 아무것도 남지 않는다.** 회의 분석 요청은 `MeetingAnalysisRequest.expired(requestTimeout, now)` 를, 프로젝트 요약은 `AnalysisProperties.projectSummaryExpired` 를 읽기 경로(`ReadMeetingAnalysisFlowHandler.statusOf`, `ReadProjectConceptSummaryService`)가 부를 때마다 계산한다. 한도 값은 `AnalysisProperties.requestTimeout`·`projectSummaryTimeout` 이 소유한다. 만료를 적는 상태 열도, 카운터도, 로그도 없다. 그래서 사용자에게 「분석 실패」로 보인 요청이 몇 건인지, 언제 만료됐는지 알 수 없다.

**늦은 callback 은 수락되지만 기록이 없다.** callback 수신(`ReceiveMeetingAnalysisCallbackService`, `ReceiveProjectSummaryCallbackService`)에는 만료 검사가 없다. 한도를 넘긴 뒤 온 정상 callback 도 저장되고, 회의 흐름은 `ANALYSIS_FAILED` 에서 `REVIEWABLE` 로 돌아간다. 이 복귀가 몇 번 일어났는지 남지 않는다.

ai 쪽 임대·가시성 연장 개선(APP-871·APP-872)의 효과를 보려면 이 둘의 분모가 있어야 한다. 「만료 뒤 복귀」 건수는 지금까지 잰 적이 없다 — 이 설계가 그 수를 처음 만든다.

## 설계

### 열

`meeting_analysis_requests` 와 `project_analysis_requests` 에 NULL 허용 열 둘을 더한다(마이그레이션 `V20261005_1448__analysis_request_expiry.sql`).

| 열 | 누가 적나 | 뜻 |
|---|---|---|
| `expired_at` | 1분 스윕 | 한도를 넘겼는데 callback 이 없던 행. 한 번만 적힌다 |
| `late_callback_at` | callback 수락 | 한도를 넘긴 뒤 수락한 callback 의 시각 |

둘 다 있으면 「만료로 보였다가 늦은 callback 으로 되돌아간 요청」이다. `late_callback_at` 만 있으면 스윕이 지나가기 전에 늦은 callback 이 먼저 온 요청이다.

프로젝트 쪽은 요약 행(`project_concept_summaries`)이 아니라 **요청 행**에 둔다. 읽기 판정의 `generationRequestedAt` 은 `ProjectConceptSummaryQueryDaoImpl` 이 요청 행 `created_at` 을 조인한 값이라 같은 시계이고, 요약 행은 요청마다 덮어써 이력이 남지 않는다.

마이그레이션은 `SET LOCAL lock_timeout` 을 건다. `ADD COLUMN` 자체는 순간이지만 ACCESS EXCLUSIVE 잠금을 얻으려고 callback 의 `FOR UPDATE` 트랜잭션 뒤에 설 수 있고, 그 뒤로 모든 읽기·쓰기가 줄을 선다. 상한을 넘으면 새 태스크 기동만 실패하고 도는 태스크는 그대로다(`V20260929_2224` 와 같은 판단). 값은 마이그레이션 파일이 소유한다.

### 만료 스윕

`AnalysisRequestExpiryScheduler`(`analysis/presentation/scheduler/`, 주기는 그 `@Scheduled` 가 소유)가 `RecordExpiredAnalysisRequestsHandler.record(now)` 를 부른다. 핸들러는 회의와 프로젝트 각각에 대해:

1. 후보 id 를 읽는다 — `now - 한도` 전에 만들어졌고 `callback_body`·`expired_at` 이 비어 있는 행. 회의는 `rejected_at` 이 있는 행도 뺀다(프로젝트 요청 행에는 그 열이 없다). 각 레포지토리의 `findExpiryCandidateIds(deadline)`.
2. 행마다 `markExpired(id, now)` — `where id = :id and expired_at is null and callback_body is null`(회의는 `and rejected_at is null` 도) 조건부 UPDATE 이고 바뀐 행 수를 돌려준다. 후보를 읽은 뒤 UPDATE 전에 callback(회의는 거절도)이 먼저 커밋되면 UPDATE 가 그 행을 다시 보고 0 을 돌려주므로, 이미 결과가 있는 행에는 `expired_at` 이 적히지 않는다.
3. 1 을 받은 행만 센다. 0 보다 크면 커밋 뒤에 카운터를 그만큼 올리고 INFO 로그 한 줄(`회의 분석 요청 만료 기록 완료: count=…`, `프로젝트 분석 요청 만료 기록 완료: count=…`)을 남긴다. 트랜잭션이 롤백되면 둘 다 남지 않는다 — 행에 없는 것을 세면 다음 주기가 같은 행을 또 센다.

server 가 여러 대라도 ShedLock 류 없이 행 잠금이 가른다. 두 인스턴스가 같은 후보를 읽어도 조건부 UPDATE 에서 한쪽만 1 을 받으므로 한 번만 센다. 스윕 실패는 스케줄러가 잡아 `분석 요청 만료 기록 실패: exception=…` WARN 으로 남기되, 같은 예외 유형이 이어지면 유형이 바뀔 때만 다시 적는다. 다음 주기에 같은 후보를 다시 집는다.

### 늦은 callback 기록

두 callback 서비스는 수락이 정해진 뒤 `storeCallback` 바로 앞에서 엔티티의 `recordLateCallback(timeout, clock.instant())` 를 부른다. 그 메서드는 `expired_at` 이 이미 있거나 지금 한도를 넘겼으면 `late_callback_at = now` 를 적고 참을 돌려준다. 참이면 커밋 뒤에 카운터를 올리고 INFO 로그(`회의 분석 늦은 콜백 기록 완료`·`프로젝트 분석 늦은 콜백 기록 완료`, `sweptAsExpired` 로 스윕이 먼저 지나갔는지 표시)를 남긴다. 기록은 같은 트랜잭션·같은 행 잠금(`findByIdForUpdate`) 안이고, 카운터·로그는 `afterCommit` 이다 — flush·commit 이 실패해 롤백되면 카운터가 오르지 않고, ai 가 재시도해 수락되는 그때 한 번만 오른다.

지각 판정을 스윕 결과에 기대지 않고 callback 이 스스로 하므로, 「한도 경과 → callback 도착 → 다음 스윕」 순서에서도 지각을 놓치지 않는다. 한도 판정 식은 회의는 `MeetingAnalysisRequest.expired`, 프로젝트는 `ProjectAnalysisRequest.expired`(읽기 판정 `AnalysisProperties.projectSummaryExpired` 와 같은 식)이고, 한도와 정확히 같은 시각은 아직 만료가 아니다.

거절(400)된 callback, 같은 본문 재수신(204), 다른 본문(409)에서는 적지 않는다 — 「수락」이 아니다.

```mermaid
flowchart LR
    S[1분 스윕] -->|한도 경과 · callback 없음 · expired_at 없음| E[expired_at = now<br/>analysis.request.expired]
    C[callback 수락] -->|expired_at 있음 또는 한도 경과| L[late_callback_at = now<br/>analysis.callback.late]
    C -->|한도 안| N[기록 없음]
```

### 카운터

`AnalysisRequestMetrics`(`Metrics.globalRegistry`)가 소유한다.

| 지표 | 태그 | 뜻 |
|---|---|---|
| `analysis.request.expired` | `kind`(`meeting`·`project`) | 스윕이 `expired_at` 을 새로 적은 행 수 |
| `analysis.callback.late` | `kind` | 한도를 넘긴 뒤 수락한 callback 수 |

기동 때 `kind` 마다 0 으로 등록한다. 첫 사건에서 계열이 태어나면 `increase()` 가 그 사건을 못 센다(APP-755 에서 확인한 함정).

두 카운터 모두 **커밋 뒤**(`afterCommit`)에 올린다. 트랜잭션 안에서 바로 올리면 롤백된 스윕·callback 도 세고, callback 재시도 때 같은 행을 두 번 센다. 값은 행(`expired_at`·`late_callback_at`)과 같은 수를 가리켜야 한다.

### 바꾸지 않는 것

`statusOf`·`ReadProjectConceptSummaryService` 의 읽기 판정과 callback 수락 규칙은 그대로다. 새 열을 상태로 쓰지 않는다 — 만료 기록을 상태로 쓰면 늦은 callback 의 `ANALYSIS_FAILED → REVIEWABLE` 복귀와 경합한다.

### 롤링 배포 호환

Flyway 가 새 태스크 기동 때 열을 더한다. 열이 NULL 허용이고 기존 값을 덮지 않으므로, 옛 인스턴스는 새 열을 몰라도 INSERT·SELECT 가 그대로 돈다(JPA 가 열을 명시). 배포가 섞인 동안 옛 인스턴스가 받은 늦은 callback 은 `late_callback_at` 이 남지 않는다 — 그 구간의 지각 수는 모자라게 센다. 스윕은 새 인스턴스만 돌리고, 옛 인스턴스가 수락한 행은 `callback_body` 가 있어 후보에서 빠진다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 만료를 상태 열로 두고 읽기 판정이 그것을 보게 하기 | 늦은 callback 의 `ANALYSIS_FAILED → REVIEWABLE` 복귀와 경합하고, 사용자에게 보이는 동작이 바뀐다. 이 이슈는 기록 전용이다 |
| 스윕만으로 지각을 판정(`expired_at` 이 있는 행에 온 callback 만 지각) | 한도 경과와 다음 스윕 사이에 온 callback 을 놓친다. callback 쪽이 스스로 한도를 계산해야 순서와 무관하다 |
| ShedLock 등 분산 잠금으로 스윕을 한 인스턴스만 돌리기 | 의존성이 없고(`build.gradle.kts` 에 없음) 기존 스케줄러도 행 단위 조건부 UPDATE 로 가른다. rowcount 로 충분하다 |
| 후보 전체를 한 번의 `UPDATE … WHERE created_at < :deadline AND …` 로 갱신 | 한 문장으로 끝나지만 행별 로그·검증 경로가 기존 스케줄러 방식과 달라진다. 후보 수가 작아 행별 UPDATE 비용이 문제되지 않는다 |
| 프로젝트 쪽 기록을 요약 행에 두기 | 요약 행은 요청마다 덮어써 이력이 남지 않는다 |
| 열 대신 로그·카운터만 남기기 | 「만료 뒤 되돌아간 요청」을 행 단위로 다시 볼 수 없고, 다중 인스턴스에서 한 번만 세는 근거(조건부 UPDATE)가 없다 |

## 범위 밖

- 만료 요청의 거절, 재요청 정책 — 이번은 기록만 한다.
- Grafana 패널·알람.
- 지표의 `traffic` 라벨(시험·사용자 분리). 분석 계열 지표 전체의 과제다.
- 거절(400)된 늦은 callback 의 기록. 회의는 `rejected_at` 이 이미 남는다.
- 스윕 후보 조회용 부분 인덱스. 아래 「실패와 되돌리기」의 조건이 보이면 추가한다.
- ai 쪽 만료 뒤 보관 결과 재전송: [APP-871](https://linear.app/minswon/issue/APP-871).

## 실패와 되돌리기

| 실패 | 감지 | 영향 · 복구 |
|---|---|---|
| 마이그레이션이 `lock_timeout` 에 걸림 | 새 태스크 기동 실패(Flyway 오류), 배포가 안정화되지 않음 | 도는 태스크는 그대로. 트래픽이 적을 때 다시 배포한다 |
| 스윕 예외 | `분석 요청 만료 기록 실패` WARN(유형이 바뀔 때만) · `analysis.request.expired` 가 늘지 않음 | 사용자 동작 영향 없음. 다음 주기에 같은 후보를 다시 집는다 |
| 스윕 후보 조회가 느려짐 | 스윕 주기 지연, DB 의 순차 스캔 부하 | 두 표의 후보 조회는 인덱스가 없어 순차 스캔이다(있는 인덱스는 `note_id`·`project_id`·`run`). 지금은 표가 작아 받아들인다. 느려지면 `(created_at) WHERE callback_body IS NULL AND expired_at IS NULL` 부분 인덱스를 더한다 |
| 롤링 배포 중 옛 인스턴스가 늦은 callback 수락 | 감지 못함 | 그 구간의 `late_callback_at` 이 빠진다. 기록 누락뿐이고 상태는 정상이다 |
| 후보를 읽은 뒤 UPDATE 전에 callback(회의는 거절)이 먼저 커밋됨 | UPDATE 가 0 을 돌려줘 세지 않음 | UPDATE 조건이 `callback_body`(회의는 `rejected_at` 도)를 같이 보므로 그 행에는 `expired_at` 이 적히지 않는다. 그 callback 은 한도를 넘겼으면 `late_callback_at` 만 남아 「스윕 전에 온 늦은 callback」으로 읽힌다 — 만료 수가 지각 수보다 작을 수 있고 그것이 맞다 |
| 스윕·callback 트랜잭션 롤백 | 행도 카운터도 그대로 | 카운터는 `afterCommit` 이라 롤백에 오르지 않는다. 스윕은 다음 주기가, callback 은 ai 재시도가 다시 적는다 |

되돌리기: 코드 revert 만으로 기록이 멈추고, 열은 남아도 무해하다. 열까지 지우려면 두 표에서 `expired_at`·`late_callback_at` 을 `DROP COLUMN` 한다. 잃는 것은 기록뿐이고 기존 값은 덮인 적이 없어 못 되돌리는 지점이 없다.

사용자 결정: 열 이름은 `expired_at`·`late_callback_at` 그대로, 거절된 callback 은 기록하지 않는다, 부분 인덱스는 이번에 안 넣고 순차 스캔 위험을 받는다.

## 열린 질문

- [ ] 만료 기록 건수와 늦은 callback 비율의 실제 크기. 운영에 카운터가 쌓인 뒤 APP-871·APP-872 효과 판단에 쓴다.
- [ ] 두 표의 행 수가 언제 부분 인덱스가 필요한 규모가 되는가. 스윕 소요가 보이면 다시 본다.

## 성공 기준

- [ ] 한도를 넘겼고 callback 이 없는 요청에 스윕을 두 번 돌려도 `expired_at` 이 한 값이고, 한도 안의 요청과 callback 이 있는 요청은 건드리지 않는다 — `RecordExpiredAnalysisRequestsHandlerIT`.
- [ ] 한도를 넘긴 뒤 온 callback 이 수락되고 `late_callback_at` 이 적히며, 읽기 판정 결과는 이전과 같다(회의 `REVIEWABLE`, 프로젝트 `SUCCEEDED`) — `ReceiveMeetingAnalysisCallbackServiceIT`·`ReceiveProjectSummaryCallbackServiceIT`.
- [ ] 스윕이 지나가기 전에 온 늦은 callback 도 `late_callback_at` 이 적히고, 한도 안 callback 에는 적히지 않는다.
- [ ] 후보를 읽은 뒤 callback(회의는 거절도)이 먼저 커밋된 행에는 `markExpired` 가 0 을 돌려주고 `expired_at` 이 비어 있다 — `RecordExpiredAnalysisRequestsHandlerIT`.
- [ ] 스윕·늦은 callback 트랜잭션이 롤백되면 카운터가 오르지 않고, 다시 돌린 뒤에야 한 번 오른다 — 세 IT 의 롤백 시험.
- [ ] 기동 직후 `analysis.request.expired`·`analysis.callback.late` 가 `kind` 마다 0 으로 있다.
- [ ] 마이그레이션이 빈 DB 와 기존 데이터 DB 에 모두 적용된다.
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-server PR #340, dev `103d08b9`(2026-10-05). 마이그레이션 `V20261005_1448`. 브랜치 `feat/app-874/analysis-request-expiry-record`, plan 은 server 저장소 `docs/issues/APP-874-analysis-request-expiry-record/plan.md`.
- 구현 중 달라진 두 곳(codex 교차 리뷰 P2 두 건 수용, 커밋 `74c3da97`)은 위 설계에 이미 반영했다. 둘 다 행과 카운터가 다른 수를 가리키게 하는 경합이었고, 이 이슈의 목적(12분 SLI 의 분모)이 그 수의 정확성이라 고쳤다. 만료 UPDATE 는 `callback_body is null`(회의는 `rejected_at is null` 도)을 같은 문장에서 확인한다. 카운터 `analysis.request.expired`·`analysis.callback.late` 는 트랜잭션 안이 아니라 `afterCommit` 에서 올린다.
- 시험: `RecordExpiredAnalysisRequestsHandlerIT` 에 「후보를 읽은 뒤 callback·거절이 먼저 커밋되면 `markExpired` 0·`expired_at` NULL」과 「스윕 롤백이면 카운터 불변, 재실행에서 +1」을, 두 callback IT 에 「늦은 callback 롤백이면 카운터 불변·`late_callback_at` NULL, 재시도에서 +1」을 더했다. `./gradlew spotlessCheck build` 2,634건 통과(dev `2c11eeb1` 위로 rebase 한 뒤). 교차 리뷰 2회차에서 더 나온 결함은 없다.
- 미확인: 이슈 종료(2026-10-05) 시점에는 배포 전이었다. 배포 뒤 확인할 것은 마이그레이션 `V20261005_1448` 적용과 만료 기록 카운터 노출이다. 이후 server Deploy run 37279457443(SHA `49df99e6`, 2026-10-05)에 포함돼 운영에 나갔다(워크플로 기록). 마이그레이션 적용과 카운터 노출 확인은 이슈에 기록되지 않았다.
- 관련: APP-871(ai 쪽 만료 뒤 재전송), APP-875, APP-879.

# 아웃박스 행을 커밋 직후 한 번 더 시도한다

> 아웃박스에 쓴 행은 poller 주기(최대 10초)를 기다리지 않고 커밋 직후 전용 풀에서 한 번 더 발행을 시도한다. poller 는 그대로 정본이다.

- 이슈: [APP-797](https://linear.app/minswon/issue/APP-797)
- PR: [heymoa-server#316](https://github.com/team-minswon/heymoa-server/pull/316)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거: [PRO-47 아웃박스](../../PRO-47-SQS-도입/docs/아웃박스.md) 「커밋 직후 시도」

## 문제

아웃박스 행은 poller 가 집을 때까지 큐로 나가지 않는다. 초대 메일, 노트 삭제 정리, 회의·프로젝트 분석 요청이 모두 커밋 뒤 최대 한 주기를 기다린다. 아직 사용자가 바로 결과를 보는 경로는 없어서 급하지 않지만, 이 지연은 모든 이벤트가 공통으로 진다.

## 설계

```mermaid
flowchart LR
    TX["커밋"] -->|"OutboxEventSaved"| K["kick 스레드 (@Async)"]
    K -->|"id 로 SKIP LOCKED"| P["발행 + PUBLISHED"]
    POL["poller"] -->|"같은 잠금·같은 코드"| P
```

- `OutboxEventRepository.save` 가 `OutboxEventSaved` 를 낸다. 호출하는 네 곳은 코드를 바꾸지 않는다. 트랜잭션 밖 저장은 알림이 버려지고 poller 가 보낸다.
- `OutboxCommitKick` 이 AFTER_COMMIT 에 받아 `@Async("outboxKickExecutor")` 로 전용 풀에서 `PublishOutboxHandler.publishById` 를 부른다.
- `publishById` 는 poller 와 같은 조건(`PENDING`, `next_attempt_at <= now`)을 `FOR UPDATE SKIP LOCKED` 로 id 하나에 건다. 집지 못하면 조용히 끝나고, 집으면 poller 와 같은 `publish` 로 발행·표시·실패 처리를 한다.
- 전용 풀은 스레드 2, 대기열 200이고 가득 차면 예외 없이 WARN 만 남기고 버린다. 제출이 요청 스레드의 커밋 콜백 안이라 거부 예외가 새면 이미 커밋된 요청이 오류로 끝나기 때문이다.
- 설정 `outbox.kick.enabled`(기본 켜짐)로 끈다. 검사 프로필은 `OutboxDrain` 의 결정성을 지키려고 끈다.
- AFTER_COMMIT 콜백이 도는 동안 그 트랜잭션의 커넥션은 아직 풀로 돌아가지 않았고, 거기서 `REQUIRED` 트랜잭션을 부르면 이미 커밋된 트랜잭션에 참여해 쓰기가 저장되지 않는다. 일을 풀로 넘기면 새 스레드에서 `@Transactional` 이 새 트랜잭션을 열어 둘 다 피한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 요청 스레드에서 동기로 발행 | 외부 왕복이 응답을 늦추고, 커밋한 트랜잭션의 커넥션이 묶인 채 새 트랜잭션이 커넥션을 하나 더 쓴다 |
| executor 에 직접 `execute` 제출 | 기존 관례(`RequestMeetingAnalysisOnMeetingSettled` 등)이고 거부 예외를 호출부에서 잡을 수 있다. 처음 이렇게 구현했다가 `@Async` 로 바꾸기로 했다 |
| `PROCESSING` 상태와 lease 로 SQS 호출을 트랜잭션 밖으로 | 컬럼·마이그레이션·만료 회수·건당 트랜잭션 둘이 늘어난다. 지금은 DB 락이 곧 lease 라 죽어도 자동으로 풀린다 |
| poller 주기만 줄이기 | 코드는 가장 적지만 빈 조회가 주기마다 나간다. 지연이 필요한 경로가 생기면 먼저 이쪽을 본다 |

## 범위 밖

- SQS 클라이언트 API 타임아웃 설정(커넥션을 쥐는 시간의 상한)
- `MdcTaskDecorator` 와 `AnalysisDispatchExecutorConfig` 의 같은 구현 합치기
- 풀 크기·대기열 값의 실측 조정

## 실패와 되돌리기

- 감지: 로그의 「아웃박스 즉시 발행 실패」·「즉시 발행을 버립니다」 WARN, Hikari `pending` 알람(`heymoa-hikari-pending`).
- 되돌리기: 환경변수 `OUTBOX_KICK_ENABLED=false` 로 끄면 이전 동작(poller 만)이다. 스키마 변경이 없어 코드 되돌림도 안전하다.
- 시도를 잃어도 행은 `PENDING` 이라 유실이 없다. 크래시 때 중복은 poller 단독일 때와 같고 소비자 멱등이 막는다.

## 열린 질문

- 풀 스레드 둘이 SQS 호출 동안 커넥션을 쥐는 것이 Hikari 풀 10 에서 문제가 되는 규모는 어디인가.

## 성공 기준

- [x] 아웃박스 행을 쓰고 커밋하면 poller 없이 발행되고 `PUBLISHED` 가 된다(통합 시험)
- [x] 미룬 행은 미룬 시각 전에 나가지 않는다
- [x] 롤백하면 발행 시도가 없다
- [x] kick 이 보내는 동안 poller 는 같은 행을 집지 못한다
- [x] 풀이 가득 차도 제출이 예외 없이 버려진다
- [x] `./gradlew spotlessCheck build` 통과

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- PR: [heymoa-server#316](https://github.com/team-minswon/heymoa-server/pull/316), 병합 `45455f59`(2026-10-01). 로컬 `./gradlew spotlessCheck build` 2365건과 CI `Build and format` 통과. PRO-47 아웃박스·큐 규격은 docs main `7b4529f` 로 갱신했다.
- 설계와 달라진 것: 처음에는 executor 직접 제출로 만들었다가 사용자 요청으로 `@Async` 로 바꿨고, 풀이 가득 찼을 때 WARN 으로 남기는 거부 핸들러와 MDC 전파를 더했다. 이 저장소에서 `@Async`/`@EnableAsync` 를 쓰는 첫 곳이다(기존 관례는 AFTER_COMMIT 리스너가 executor 에 직접 제출).
- 시험: 커밋 후 발행·PUBLISHED, 전용 풀 스레드에서 실행, 롤백이면 미발행, 트랜잭션 밖 저장이면 미시도, 미룬 행 미발행, kick 이 보내는 동안 poller 가 못 집음, 풀이 가득 차도 제출이 던지지 않음. 시험을 먼저 써서 빨간 것을 확인한 뒤 구현했다. spec·plan 은 구현 전에 쓰지 않았다.
- 운영: 이슈 종료 시점에 운영 배포는 하지 않았다. 배포 뒤 확인할 것은 초대 메일이 poller 주기보다 빨리 도착하는지, 로그에 「아웃박스 즉시 발행 실패」·「즉시 발행을 버립니다」 WARN 이 없는지다. 문제가 있으면 `OUTBOX_KICK_ENABLED=false`. kick 이 실제로 poller 보다 빠른지는 배포 뒤에야 확인된다.
- 안 한 것: `codex exec review --base dev` 는 돌리지 않았다. 후속 후보(이슈 미생성)는 위 「범위 밖」의 SQS 클라이언트 API 타임아웃과 `MdcTaskDecorator`·`AnalysisDispatchExecutorConfig` 합치기다.

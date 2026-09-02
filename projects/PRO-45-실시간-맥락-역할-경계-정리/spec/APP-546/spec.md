# outbox 테이블 없는 커밋 직후 발행 — run 행의 `published_at` 과 즉시 스위퍼

> apply 가 커밋한 명제 변경이 스케줄러 tick 을 기다리지 않고 노트 토픽으로 나가고, `context_outbox_events` 표가 사라지며, 발행 대기는 `transcript_analysis_runs.published_at` 하나로 표시한다.

- 이슈: [APP-546](https://linear.app/minswon/issue/APP-546) — 선행 [APP-543](https://linear.app/minswon/issue/APP-543), 후행 [APP-547](https://linear.app/minswon/issue/APP-547)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](../../prd.md) — PRD 는 docs 브랜치 `docs/pro-45/realtime-context-boundary` 에 있고 아직 main 에 없다
- 영향받는 서비스: heymoa-server · heymoa-web (계약 미러만)
- 계약 변경: `contracts/specs/asyncapi-web-server.yml` 의 노트 토픽 구간 — `ProposalChangedPayload`·`TranscriptAnalysisRunAppliedPayload` 에서 `eventId`·`changeOrdinal` 제거, `sendNoteTopicEvent` 설명의 정렬·dedupe 줄 갱신. 원본은 `heymoa-server/asyncapi.yml` 이고 미러는 사람이 별도 브랜치로 옮긴다
- 근거 계약·ADR: [ADR-0018](../../../../adr/0018-after-commit-best-effort.md) 토픽 발행은 커밋 뒤 best-effort · [ADR-0006](../../../../adr/0006-db-row-as-queue.md) DB 행이 큐 · [ADR-0007](../../../../adr/0007-dispatch-after-commit.md) 커밋 뒤 디스패치 · [ADR-0001](../../../../adr/0001-tsid-external-id.md) 외부 식별자 — `runId`·`proposalId` 가 그것이다
- 읽은 문서: docs `origin/main @ c678f0b` · PRD `origin/docs/pro-45/realtime-context-boundary @ 2a441d5` · Linear APP-546 본문(댓글 없음) · heymoa-server `origin/pro-45/실시간-맥락-역할-경계-정리 @ e59e85a9`

## 문제

**발행이 tick 을 기다린다.** apply 트랜잭션은 변경마다 outbox 행 하나(판을 만든 변경만)와 run 이 끝났다는 행 하나(`REJECTED_OUTPUT` 이 아닌 run 만)를 `context_outbox_events` 에 넣는다. 그 행은 `ContextOutboxRelayScheduler` 가 `context-classification.outbox-relay.interval` 주기로 `RelayContextOutboxService` 를 돌려 집는다. 스위퍼는 advisory lock(`PostgresAdvisoryRelayLease`) 아래 미발행 행을 `SKIP LOCKED` 로 집고, `change_id` 로 원장을 읽어 그 변경 시점까지의 판·인용을 `ProposalViewerQueryDao.findRevisionsOfChange` 로, run 행은 구간을 `TranscriptAnalysisRunQueryDao.findAppliedRanges` 로 투영해 Spring `ApplicationEvent` 로 낸다. 그 이벤트를 `NoteTopicEventListener` 가 AFTER_COMMIT 에서 받아 `NoteTopicRelay` 로 Valkey 에 발행하고, 각 인스턴스의 구독자가 자기 STOMP 브로커로 민다. 뷰어는 커밋 뒤 최대 한 tick 을 기다린다.

**outbox 표가 "아직 안 보냈다" 하나만 말한다.** APP-543 뒤 이 표에 payload 는 없고 `id`·`note_id`·`run_id`·`change_id`·`published_at`·`failed_at`·`failure_code`·시각 둘만 남았다. `failed_at`·`failure_code` 는 옛 격리 경로의 잔재라 지금 코드 어디도 쓰지 않는다(엔티티가 `updatable = false` 로만 읽는다). run 완료와 그 run 의 변경 행은 `ApplyTranscriptAnalysisRunHandler` 한 트랜잭션에서 커밋되므로, 변경 행이 있는데 run 이 끝나지 않은 상태는 없다.

**메시지 식별자가 outbox 행에 묶여 있다.** 노트 토픽의 두 메시지는 `eventId`(outbox 행 TSID)와 `changeOrdinal`(한 변경이 만든 판의 순번)을 공개 식별자로 든다. 계약 설명은 명제 상태 dedupe 를 이미 `(proposalId, revision)` 으로 정해 두었고, run 메시지는 `runId` 를 든다. PRD 대로 web 은 이 계약을 아직 어디서도 쓰지 않는다.

**미발행이 쌓이는 것을 보는 지표가 없다.** 스위퍼가 남기는 것은 중계 완료 로그 한 줄이다. Valkey 가 죽어 있는 동안 행이 얼마나 쌓였고 가장 오래된 것이 얼마나 됐는지는 DB 를 열어야 안다.

**끄는 스위치가 하나뿐이다.** `context-classification.outbox-relay.enabled` 가 스케줄러 빈 생성만 가르고, 조건은 기동 시점에만 읽힌다.

**배포 형상.** 서버는 ECS Fargate 이고 서비스가 `minimumHealthyPercent: 0` 이라 옛 태스크가 다 사라진 뒤 새 태스크가 뜬다. Valkey 클라이언트(Lettuce)에는 명령 타임아웃 설정이 없다.

## 설계

### 발행 대기 표시

`transcript_analysis_runs` 에 `published_at` 을 둔다. 발행 대기 run 은 **끝났고(`completed_at` 있음), 거절되지 않았고(`rejection_reason` 없음), `published_at` 이 비어 있는 행**이다. 이 조건의 부분 인덱스를 `completed_at` 순으로 둔다. `proposal_changes` 는 건드리지 않는다 — append-only 그대로다. `context_outbox_events` 는 지운다.

발행 단위가 run 인 이유는 run 완료와 변경 행이 한 트랜잭션이라 "run 이 끝났다" 가 곧 "그 run 의 변경이 전부 커밋됐다" 이고, run 메시지가 그 run 의 변경 메시지 뒤에 나가야 한다는 순서 규칙이 run 단위로 표시하면 저절로 지켜지기 때문이다.

### 스위퍼

`PublishTranscriptAnalysisRunService` 가 그 자리다(`RelayContextOutboxService` 를 대체한다). advisory lock 을 잡은 뒤 발행 대기 run 을 `completed_at`, `id` 순으로 `SKIP LOCKED` 를 걸어 `context-classification.outbox-relay.batch-size` 만큼 집고, run 하나마다 아래 순서로 처리한다.

1. 그 run 의 `proposal_changes` 를 `id` 오름차순으로 읽고, 변경마다 `findRevisionsOfChange` 가 돌려주는 판을 그 순서대로 `ProposalChanged` 로 낸다. 판을 만들지 않은 변경(REAFFIRM)은 낼 것이 없다.
2. `findAppliedRanges` 에서 그 run 의 구간을 찾아 `TranscriptAnalysisRunApplied` 로 낸다. 구간이 없는 run(`REJECTED_OUTPUT`)은 낼 것이 없다.
3. `published_at` 을 찍는다. 집는 쿼리가 `published_at IS NULL` 인 행만 잠가서 주므로 한 번만 찍히는 것은 그 조건이 지키고, 표시 자체는 엔티티의 상태 전이 메서드(`complete`·`reject` 와 같은 모양)로 한다. 낼 것이 하나도 없던 run 도 표시해 대기열에서 뺀다.

이벤트는 지금처럼 스위퍼 트랜잭션 안에서 `ApplicationEvent` 로 내고, `NoteTopicEventListener` 가 그 트랜잭션의 AFTER_COMMIT 에서 Valkey 로 보낸다. 투영·DB 실패는 스위퍼 트랜잭션을 되돌려 표시가 남지 않으므로 다음 기회에 같은 run 을 다시 집는다. 커밋 뒤 브로커 발행 실패는 ADR-0018 대로 best-effort 이고 web 이 재연결 시 REST 로 수렴한다 — 지금과 같다.

```mermaid
flowchart LR
    APPLY["apply 커밋<br/>(changes + run.completed_at)"] -->|AFTER_COMMIT| KICK["스케줄러 풀에 스위퍼 한 번 얹기<br/>(대기 중이면 합침)"]
    TICK["@Scheduled tick"] --> SWEEP
    KICK --> SWEEP["스위퍼<br/>advisory lock → 대기 run 집기<br/>변경 id 순 판 → run 구간 → published_at"]
    SWEEP -->|ApplicationEvent, AFTER_COMMIT| RELAY["NoteTopicEventListener → Valkey → STOMP"]
```

### 커밋 직후 발행

`ApplyTranscriptAnalysisRunHandler` 가 run 을 완료하는 트랜잭션 안에서 "run 이 끝났다" 는 `ApplicationEvent`(`TranscriptAnalysisRunCompletedEvent`)를 낸다. `TranscriptAnalysisPublishScheduler`(`ContextOutboxRelayScheduler` 를 대체한다)가 `@TransactionalEventListener(AFTER_COMMIT)` 로 그것을 받아 **기존 `taskScheduler` 빈에 스위퍼 실행을 하나 얹는다.** 요청 스레드에서 스위퍼를 직접 돌리지 않는다. AFTER_COMMIT 안에서 `REQUIRED` 트랜잭션을 열면 이미 끝난 트랜잭션에 합류해 커밋이 안 되는 함정이 있고, Valkey 가 멎었을 때 apply 응답이 클라이언트 타임아웃만큼 막히는 것도 피한다.

같은 클래스에 `@Scheduled` tick 과 이 리스너를 두므로 `context-classification.outbox-relay.enabled` 하나가 둘을 같이 가른다. 끄면 run 행에 `published_at` 이 비어 쌓이고, 켜면 tick 이 오래된 순으로 흘려보낸다.

얹기는 `AtomicBoolean` 하나로 합친다. 이미 얹혀 있으면 또 얹지 않고, 스위퍼가 시작할 때 내린다. 풀이 얹기를 거부하면(셧다운 중) 플래그를 내리고 WARN 만 남긴다. 스위퍼가 lock 을 못 잡으면(다른 인스턴스가 쓸고 있음) 그대로 끝나고, 그 run 은 그쪽 배치가 집거나 다음 tick 이 집는다.

### 테스트 프로파일

kick 은 스위퍼와 같은 `enabled` 로 켜지므로 테스트 프로파일도 켠다. tick 주기는 길게 두어(`src/test/resources/application-test.yml`) 스위퍼를 직접 부르는 검사에 끼어들지 않게 하고, 인수 테스트는 스위퍼를 부르지 않고 kick 이 보낸 메시지를 받는다. kick 은 스케줄러 스레드에서 돌아 검사 경계를 넘으므로, 표를 비우기 전에 발행 대기가 0 이 되기를 기다리는 확장(`TranscriptAnalysisPublishDrainExtension`)을 통합·API 검사 기반 클래스에 둔다.

### 계약

`asyncapi.yml` 의 `ProposalChangedPayload` 에서 `eventId`·`changeOrdinal` 을, `TranscriptAnalysisRunAppliedPayload` 에서 `eventId` 를 뺀다. `occurredAt`(run 의 `completed_at`)은 남는다. `sendNoteTopicEvent` 설명에서 outbox 정렬·`changeOrdinal` 순서·`(eventId, changeOrdinal)` 식별·`eventId` dedupe 줄을 지우고, 발행 순서(run 완료 순 → 변경 id 순 → run 메시지 마지막)와 식별자(명제 `(proposalId, revision)`, run `runId`)를 적는다. `NoteTopicMessage` 두 DTO 와 이벤트 DTO 에서 같은 필드를 지우고, 그 필드를 단언하던 계약·문서화·인수 테스트를 새 식별자로 옮긴다. docs 미러의 노트 토픽 구간은 사람이 별도 브랜치로 옮긴다.

### 지표

`TranscriptAnalysisMetrics` 에 게이지 둘을 둔다. 발행 대기 run 수와 가장 오래된 대기 run 의 나이(초)다. 둘 다 스크레이프 때 발행 대기 조건 한 쿼리로 읽는다. 스위퍼를 꺼 둔 동안에도 값이 나오게 하려는 것이라 tick 에 묻히지 않는다. 이름은 `contextclassification.publish.pending`·`contextclassification.publish.oldest_age_seconds` 로 하고, 기존 지표처럼 `Metrics.globalRegistry` 에 등록한다.

### 마이그레이션

V 번호는 브랜치를 팔 때 `origin/dev` 최댓값 + 1 로 정한다(지금 기준 V44). 한 파일에서 컬럼과 부분 인덱스를 더하고, `context_outbox_events` 의 run 행(`change_id IS NULL`)이 발행됐으면 그 `published_at` 을 run 에 복사하고, 표를 지운다. 미발행 행이 있던 run 과 옛 격리 행(`failed_at`)의 run 은 `NULL` 로 남겨 배포 뒤 스위퍼가 다시 보낸다. 판을 만들지 않았거나 거절된 run 도 `NULL` 로 두고 첫 tick 이 표시만 하게 둔다. SQL 주석에 이 규칙과 되돌리기(아래)를 적는다.

### 배포 순서

서버만 나간다. apply 요청 계약은 그대로라 ai 는 무관하고, web 은 소비자가 없어 미러만 옮긴다. 지금 형상(`minimumHealthyPercent: 0`)에서는 옛 태스크와 새 태스크가 겹치지 않아 표를 지우는 순간 옛 코드가 그 표에 쓰는 구간이 없다.

배포 전에 프로덕션 사본에서 `context_outbox_events` 의 미발행 행(`published_at IS NULL`)과 격리 행(`failed_at IS NOT NULL`)을 센다. 배포 직후 스위퍼가 한꺼번에 내보낼 양이다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `published_at` 을 `proposal_changes` 와 `transcript_analysis_runs` 둘 다에 둔다(이슈 본문) | 발행 단위가 run 이라 변경 행의 표시는 중복이다. 컬럼·인덱스·UPDATE 가 두 벌이 되고 `proposal_changes` 의 append-only 가 깨진다 — 본문이 스스로 위험으로 적은 항목이다. 얻는 것은 run 안에서 일부만 나가고 죽었을 때 그 일부의 재전송을 피하는 것뿐인데, 그 중복은 계약이 `(proposalId, revision)` 으로 이미 흡수한다 |
| apply 트랜잭션이 직접 투영해 보내고 자기 run 만 표시한다. 스위퍼는 남은 것만 | 발행 경로가 둘이 되어 정렬·표시 규칙을 각각 지켜야 하고, 두 인스턴스가 같은 run 을 동시에 보낼 수 있다. 스위퍼를 즉시 한 번 돌리면 새 코드가 리스너 하나다 |
| AFTER_COMMIT 콜백 안에서 스위퍼를 동기로 돌린다 | 요청 스레드가 투영과 브로커 발행을 기다린다. Valkey 가 멎으면 apply 응답이 Lettuce 타임아웃만큼 막혀 ai 의 실시간 주기가 선다. 지금은 apply 가 바로 돌아오고 tick 이 그 타임아웃을 먹는다 |
| 얹는 자리를 전용 executor 로 둔다 | 설정 클래스 하나가 는다. Valkey 장애 때 스위퍼가 공용 스케줄러 풀을 물고 있을 위험은 지금 tick 이 이미 같은 풀에서 지고 있어 나빠지지 않는다. 전용 풀은 워치독과 갈라야 할 때 올리면 된다 |
| `changeOrdinal` 을 남긴다 | 식별에 안 쓰이는 필드가 계약에 남는다. 그 값의 역할이던 "한 변경 안의 순서" 는 보내는 순서가 정한다. web 이 붙기 전이 이름을 바꾸는 마지막으로 싼 시점이라는 PRD 판단과 같다 |
| 지표를 스위퍼 tick 에서 갱신한다 | 스위퍼를 끄면 지표도 멈춘다. 쌓이는 것을 보려는 지표가 쌓일 때 안 보인다 |
| 옛 격리 행의 run 을 발행된 것으로 채워 안 보낸다 | 격리라는 개념을 한 번 더 살린다. 지금은 원장에서 투영하므로 옛 디코드 실패가 재현되지 않고, 끝난 회의는 구독자가 없어 메시지가 채널에서 버려진다 |
| 브로커 발행이 성공한 뒤에만 `published_at` 을 찍는다 | 스위퍼가 presentation 의 `NoteTopicRelay` 를 직접 불러야 하고 ADR-0018 을 이 경로만 예외로 뒤집는다. 얻는 것은 Valkey 장애 구간의 메시지 재전송인데, web 은 재연결 시 REST 로 수렴하므로 그 구간의 메시지는 어차피 버려진다 |
| 스케줄러 주기를 늘린다 | tick 이 죽은 뒤 줍는 용도만 남지만, 부분 인덱스 쿼리 하나라 비용이 거의 없고 줄일 이유가 실측이 아니다 |
| 표시를 `UPDATE … WHERE published_at IS NULL` 쿼리로 한다 | 집는 쿼리가 이미 `published_at IS NULL` 인 행만 잠가서 주므로 같은 보장을 두 번 적는 셈이고, 엔티티의 다른 상태 전이(`complete`·`reject`)와 모양이 갈린다 |

## 범위 밖

- apply 요청 계약과 원장 구조. APP-543 이 끝낸 모양 그대로다.
- 소켓 전달 보장. ADR-0018 대로 best-effort 이고 web 은 재연결 시 REST 로 수렴한다.
- 순서 보장 방식(advisory lock 과 `setPreservePublishOrder`). 그대로 둔다.
- REAFFIRM 의 발행. 판을 만들지 않아 메시지가 없다. 필요하면 별도 이슈다.
- `context-classification.outbox-relay.*` 설정 키와 `PostgresAdvisoryRelayLease` 의 이름 변경. 이슈 본문이 남기기로 한 것이다.
- Valkey 명령 타임아웃 설정. 이 이슈가 만드는 문제가 아니라 노트 토픽 전체의 문제다. 이슈 없음.
- web 소비자 구현.

## 실패와 되돌리기

**감지.** 발행 대기 게이지 둘이 Grafana 에 오른다. 대기 수가 0 으로 안 돌아오거나 최고령이 tick 주기를 계속 넘으면 스위퍼가 멎었거나 lock 을 못 잡는 것이다. 스위퍼 실패는 지금처럼 스케줄러의 ERROR 로그로 남고, 브로커 발행 실패는 `NoteTopicEventListener` 의 WARN 이다. 통합 테스트로 "apply 뒤 tick 없이 두 메시지가 나간다", "`published_at` 이 빈 run 을 스위퍼가 보내고 표시한다", "같은 run 을 두 번 보내지 않는다", "낼 것 없는 run 도 표시된다" 를 못박는다.

**되돌릴 수 없는 것.** `context_outbox_events` 삭제다. `published_at` 은 run 에서 복원되지만 옛 격리 행의 `failure_code` 는 사라진다. 그 값을 읽는 코드가 없고 격리 경로도 없어 버린다고 SQL 주석에 적는다. 마이그레이션 뒤 코드를 되돌리려면 outbox 표를 다시 만드는 마이그레이션이 필요하다. 마이그레이션 전 되돌리기는 코드만으로 온전하다.

**받아들이는 위험.**

- run 단위 재전송이라 run 의 판 셋 중 둘만 나가고 죽으면 앞의 둘이 중복된다. 계약의 `(proposalId, revision)` dedupe 가 흡수한다.
- 표시가 커밋된 뒤 브로커 발행이 실패하면 그 메시지는 안 나간다. ADR-0018 이 이미 받아들인 것이고 지금과 같다.
- 배포 직후 옛 미발행·격리 run 이 한꺼번에 나간다. 끝난 회의는 구독자가 없어 채널에서 버려진다. 건수는 열린 질문에 둔다.
- Valkey 장애 동안 얹힌 스위퍼가 공용 `taskScheduler` 풀의 스레드를 브로커 타임아웃만큼 붙잡는다. 지금 tick 이 같은 풀에서 지는 위험과 같다.
- kick 이 검사 경계를 넘는다. 구현 중 전체 빌드에서 앞 검사의 스위퍼가 run 행을 잠근 채 판 표를 읽는 동안 다음 검사의 `TRUNCATE` 가 들어와 deadlock 이 한 번 났다. Postgres 가 어느 쪽을 죽일지 정해져 있지 않아 스위퍼가 죽으면 그 run 은 다음 tick 까지 안 나간다. 위 테스트 프로파일 절의 대기 확장이 그 자리다.
- 서비스 배포 설정이 APP-541 뒤 `100/200` 으로 바뀌면 옛 태스크와 새 태스크가 겹치는 창이 생기고, 그 창에서 옛 태스크의 apply 는 지워진 표에 쓰다 실패한다. apply 트랜잭션이 되돌려져 run 은 미완료로 남고, ai 가 같은 `runId` 로 재시도하면 새 태스크가 받는다. 이 이슈가 그 설정보다 먼저 나가면 창 자체가 없다.

## 열린 질문

- [ ] 없습니다. 프로덕션 outbox 의 미발행·격리 행 수는 배포 순서의 배포 전 확인으로 옮겼다.

## 성공 기준

- [ ] apply 커밋 뒤 `/topic/notes/{noteId}` 로 명제 메시지와 run 메시지가 스케줄러 tick 을 기다리지 않고 나간다. 통합 테스트가 tick 주기보다 훨씬 짧은 대기로 두 메시지를 받는다.
- [ ] `published_at` 이 빈 채로 남은 run 을 스위퍼가 같은 순서(변경 id 순, run 메시지 마지막)로 보내고 한 번만 표시한다. 통합 테스트가 run 을 미표시로 만들어 두고 확인한다.
- [ ] 스키마에 `context_outbox_events` 가 없고, `asyncapi.yml` 과 docs 미러의 노트 토픽 메시지에 `eventId`·`changeOrdinal` 이 없다.
- [ ] `context-classification.outbox-relay.enabled` 를 끄면 커밋 직후 발행과 tick 이 함께 멈추고 run 행이 미표시로 쌓이며, 켜면 흘러간다.
- [ ] 발행 대기 수와 최고령 게이지 둘이 `Metrics.globalRegistry` 에 등록되어 스크레이프마다 값을 낸다.
- [ ] `./gradlew spotlessCheck build`, `./gradlew clean openapi3`, `npx --yes @asyncapi/cli validate asyncapi.yml` 이 통과한다.

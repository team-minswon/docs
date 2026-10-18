# 아웃박스 SQS 전송 시한과 정체 지표 · 시험 워크스페이스 목록

> 아웃박스의 SQS 전송 한 건이 매달려 그 뒤의 모든 발행을 붙잡지 못하게 시한을 걸고, 발행이 밀리는지·같은 행을 다시 보내는지를 지표로 본다. 시험 보조 워크스페이스를 시험 목록에 넣어 사용자 SLI 에서 뺀다.

- 이슈: [APP-875](https://linear.app/minswon/issue/APP-875)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (큐에 싣는 봉투 `OutboxMessage` 와 큐 이름은 그대로)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 heymoa-server `feat/app-875/outbox-send-timeout @ 058a0aed`(PR [#342](https://github.com/team-minswon/heymoa-server/pull/342))

## 문제

**아웃박스 발행 경로.** 회의 분석·프로젝트 요약·노트 삭제·초대 메일 같은 비동기 일은 비즈니스 커밋과 같은 트랜잭션에 아웃박스 행(`outbox_events`)을 쓰고, 발행기가 그 행을 집어 내보낸다. 발행기는 둘이다 — 커밋 직후 한 번 시도하는 `OutboxCommitKick`, 놓친 것을 10초 주기로 줍는 `OutboxPublishScheduler`. 둘 다 `PublishOutboxHandler` 를 지나고, 한 트랜잭션에 한 건을 `FOR UPDATE SKIP LOCKED` 로 집은 채 디스패처를 부르고 같은 트랜잭션에서 `markPublished` 한다. 스케줄러 스레드는 하나다.

코드에서 확인한 사실:

- SQS 디스패처는 `SqsMessageProducer.send` 로 `SqsTemplate.send` 를 부르고, 템플릿은 SDK 비동기 호출의 결과를 `join()` 으로 기다린다. 이 경로에 호출 시한 설정이 없다(`application.yml` 의 `aws.sqs`, `spring.cloud.aws.sqs` 어디에도 없음). 끊기는 시점은 SDK·HTTP 클라이언트 기본값에 맡겨져 있다.
- 그래서 SQS 호출 한 건이 매달리면 그동안 DB 트랜잭션·행 잠금·커넥션 하나를 쥐고, 단일 poller 뒤의 모든 발행이 같이 밀린다. 장애가 실제로 얼마나 길어질지는 재 본 적이 없다(짐작).
- 전송 뒤 같은 트랜잭션에서 `markPublished` 하므로, 전송 직후 프로세스가 죽거나 커밋이 실패하면 행이 `PENDING` 으로 남아 다시 나간다. 클라이언트가 시한 초과를 봤는데 SQS 는 받은 경우도 같다. 분석 큐는 Standard 라 SQS 가 중복을 걸러 주지 않는다. 이 빈도를 볼 지표가 없다.
- 아웃박스에는 지표가 하나도 없다. 남는 것은 로그(`아웃박스 발행 실패`, `아웃박스 이벤트 격리 완료`, `큐 발행 완료`)뿐이다.

**시험 트래픽 분류.** `TestTraffic` 은 `app.metrics.test-workspace-ids` 목록에 든 워크스페이스만 `traffic=test` 로, 나머지는 전부 `user` 로 분류한다. 운영 값은 `application.yml` prod 프로필의 `METRICS_TEST_WORKSPACE_IDS` 기본값이고, 커밋된 ECS 태스크 정의(`deploy/ecs/taskdef.json`, 배포가 이것으로 라이브 리비전을 덮는다)에 그 환경변수가 없다. 기본값은 옛 시험 워크스페이스 하나뿐이라, 10-02 부터 쓰는 시험 보조 워크스페이스 `0RSQB39CHT4ZV` 가 `user` 로 잡힌다. 설계 검토 때의 운영 조회에서 `agentchat_relay_finished_total{traffic="user",outcome="completed"}` 14건 중 7건이 그 워크스페이스였다.

## 설계

### 전송 시한

SQS `SendMessage` 요청 하나에만 SDK 의 호출 전체 시한(`apiCallTimeout`)과 시도 시한(`apiCallAttemptTimeout`)을 건다.

- 거는 자리는 SDK `ExecutionInterceptor` 다. `SqsAsyncClientCustomizer` 로 자동 구성된 SQS 클라이언트에 인터셉터를 더하고, 인터셉터가 `SendMessageRequest` 에만 요청 단위 override 를 붙인다. SDK 는 인터셉터가 바꾼 요청의 override 로 시한을 정한다(sdk-core `BaseAsyncClientHandler.doExecute` 가 수정된 요청을 `originalRequest` 로 넘기고, 시한 단계가 그 `requestConfig()` 를 읽는다).
- 클라이언트 전체에 걸지 않는 이유: 같은 클라이언트를 `@SqsListener` 의 롱폴링 `ReceiveMessage` 가 쓴다. 클라이언트 시한을 poller 주기보다 짧게 두면 롱폴링이 시한에 잘린다.
- 값은 설정(`aws.sqs.send.call-timeout`·`attempt-timeout`, 환경변수 `AWS_SQS_SEND_CALL_TIMEOUT`·`AWS_SQS_SEND_ATTEMPT_TIMEOUT`)으로 두고, 기본값은 `SqsProperties.Send` 와 `application.yml` 이 소유한다. 기본값은 잰 값이 아니라 poller 주기보다 짧게 둔 것이다.
- 기동 검증은 `SendMessageTimeoutInterceptor` 의 생성자가 한다. 다음 중 하나면 기동을 거부한다 — 시도 시한이 0 이하(SDK 는 0 이하를 「시한 없음」으로 읽어 조용히 꺼지므로), 시도 시한이 전체 시한보다 김, 전체 시한이 발행 poller 주기(`outbox.publish.interval`) 이상. 전체 시한은 시도 시한 이상이어야 하므로 따로 0 을 검사하지 않아도 양수다.
- 시한을 넘기면 SDK 가 예외로 끝내고, `SqsMessageProducer` 가 원인 사슬에서 SDK 시한 예외(`ApiCallTimeoutException`·`ApiCallAttemptTimeoutException`)를 찾아 아웃박스 쪽 예외 `OutboxSendTimeoutException` 으로 바꿔 던진다. 이 예외는 `BaseException` 이 아니라 `RuntimeException` 이다. REST 로 나가는 업무 예외가 아니고 발행 스레드에서만 나므로 `GlobalExceptionHandler` 매핑에 넣지 않는다. 핸들러는 지금처럼 `markFailed` 로 실패를 기록(재시도 횟수 증가·백오프)하고 롤백하지 않는다. 그 행은 백오프가 지난 다음 주기에 다시 집힌다. 재시도 횟수 상한과 격리 규칙은 그대로다.
- 첫 전송 때 한 번 나가는 큐 URL 조회(`GetQueueUrl`, 템플릿이 캐시)에는 걸지 않는다. 기동 직후 큐당 한 번이고 리스너 기동과 같은 호출이다.

### 지표

아웃박스 계측을 `OutboxMetrics` 한 곳에 둔다. 레지스트리는 다른 계측과 같이 `Metrics.globalRegistry` 다. 태그는 저카디널리티만 쓴다 — `event_type` 은 디스패처가 선언한 값(지금 다섯 가지)뿐이다.

| 지표 | 종류 | 태그 | 뜻 |
|---|---|---|---|
| `outbox.send.duration` | 타이머 | `event_type` `outcome`(`published`·`failed`·`timeout`) | 디스패처 호출 하나의 소요. 진단용 |
| `outbox.send.failed` | 카운터, 0 선등록 | `event_type` `reason`(`timeout`·`error`) | 전송 실패. 시한 초과를 따로 센다 |
| `outbox.republished` | 카운터, 0 선등록 | `event_type` | 앞선 시도가 실패로 기록된 행(`retryCount > 0`)을 이번에 보냈다 |
| `outbox.pending.oldest_age_seconds` | 게이지(초) | 없음 | 아직 안 나간 `PENDING` 행 중 가장 오래된 것의 나이 |

- 게이지는 단위를 이름에 넣는다. `baseUnit` 으로 주면 OTel 내보내기가 붙이는 접미어를 확정하기 어려워, 기존 `contextclassification.publish.oldest_age_seconds` 와 같은 방식을 따랐다.
- `OutboxMetrics` 는 기동 때 같은 이름의 게이지가 레지스트리에 이미 있으면 떼고 다시 등록한다. 전역 레지스트리는 같은 이름의 첫 게이지를 남기므로, 검사에서 빈이 다시 뜨면 앞 인스턴스의 값을 읽게 된다. 운영은 빈이 하나라 동작이 같다.

- 카운터는 기동 때 알려진 `event_type` × 값마다 0 으로 낸다. 첫 사건에서 계열이 태어나면 `increase()` 가 그 사건을 못 센다(APP-755 에서 확인한 함정). 타이머는 표본이 없으면 OTel 내보내기에 계열이 안 생기므로, 실패의 수는 타이머가 아니라 카운터가 정본이다.
- 재발행 카운터는 "중복 발행 가능성"의 상한이다. 앞선 시도가 시한 초과였다면 SQS 가 그 메시지를 이미 받았을 수 있다. 전송 뒤 커밋 전에 프로세스가 죽는 경우는 재시도 횟수까지 롤백되므로 이 카운터로 못 센다.
- 최오래 나이 게이지는 발행 poller(`OutboxPublishScheduler`)가 한 주기를 마칠 때마다 — 그 주기의 발행이 예외로 끝나도(`finally`) — `PublishOutboxHandler.observeOldestPending` 으로 DB 에서 `PENDING` 행의 가장 이른 `created_at` 을 읽어 두고, 게이지는 읽는 순간의 시각에서 그 값을 뺀다. 내보내기 스레드가 DB 를 부르지 않는다. poller 가 멈추면 기준값이 갱신되지 않아 나이가 계속 커지므로 정체가 그대로 드러난다. 기동 직후 첫 주기 전에는 0 이다.

### 시험 워크스페이스 목록

운영 목록의 정본은 `application.yml` prod 문서의 `app.metrics.test-workspace-ids` 기본값(`${METRICS_TEST_WORKSPACE_IDS:…}`)이다. `deploy/ecs/taskdef.json` 에는 이 환경변수가 없고, 배포가 그 파일로 라이브 리비전을 덮으므로 콘솔에서 넣은 값도 다음 배포에 사라진다. 그래서 목록은 이 기본값을 고쳐 바꾼다 — 기본값에 `0RSQB39CHT4ZV` 를 더한다. 태스크 정의에 환경변수를 두면 그것이 기본값을 이긴다. 이 출처를 `deploy/app/README.md` 의 시험 트래픽 절에 적는다. 분류 규칙(`TestTraffic`)은 바꾸지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `SqsAsyncClientCustomizer` 로 클라이언트 전체에 `apiCallTimeout` | 리스너의 롱폴링 `ReceiveMessage` 도 같은 클라이언트라 poller 주기보다 짧은 시한에 잘린다 |
| `sqsTemplate.sendAsync(...).get(timeout)` 으로 기다림만 끊기 | 기다리는 쪽만 놓고 SDK 요청은 뒤에서 계속 돈다. 시도 시한이 없고, 뒤에서 늦게 성공하면 중복이 늘어난다 |
| 발행 전용 SQS 클라이언트와 `SqsTemplate` 을 따로 만들기 | 자동 구성의 자격 증명·리전·엔드포인트·메시지 변환·관측 설정을 손으로 되풀이해야 한다. 어긋나면 리스너와 다른 직렬화로 나간다 |
| 게이지가 읽힐 때마다 DB 조회 | 내보내기 스레드가 커넥션 풀을 기다리게 된다. 풀이 마를 때가 바로 이 지표가 필요할 때다 |
| 재발행을 받는 쪽(ai·리스너)에서 `eventId` 중복 수신으로 세기 | 받는 쪽에 중복 저장소가 필요하다. 이번 범위(발행 쪽 관측)를 넘는다 |
| 시험 판정을 워크스페이스 DB 속성·허용 목록으로 바꾸기 | 이슈가 분류 변경을 범위 밖으로 정했다. 이번에는 목록 갱신만 한다 |

## 범위 밖

- DB 트랜잭션과 SQS 전송을 분리하는 구조 변경. 시한은 매달리는 길이만 줄이고, 전송 중 트랜잭션을 쥐는 구조는 그대로다(별건).
- 알람 규칙과 대시보드.
- 사용자 코호트를 시험·개발팀·고객으로 나누는 분류 변경과, 분석 계열 지표에 `traffic` 태그를 다는 일.
- SES 등 SQS 가 아닌 디스패처의 시한. 타이머·실패 카운터는 모든 디스패처에 걸리지만 시한 초과(`timeout`)는 SQS 만 낸다.
- 로그 문구. 대시보드·알림이 읽는 문구라 바꾸지 않는다.

## 실패와 되돌리기

- **시한이 운영 SQS 지연보다 짧다**: 기본 시한은 잰 값이 아니다. 운영 `SendMessage` 지연이 시한보다 길면 정상 전송도 시한 초과로 실패한다. `outbox.send.failed{reason="timeout"}` 가 늘고 `아웃박스 발행 실패` WARN 이 `exception=OutboxSendTimeoutException` 으로 찍힌다. 행은 백오프 뒤 재시도되므로 바로 잃지는 않지만, 지연이 계속되면 재시도 상한을 넘겨 `FAILED` 로 격리되고 사람이 되돌려야 한다. 되돌리기는 환경변수(`AWS_SQS_SEND_CALL_TIMEOUT`·`AWS_SQS_SEND_ATTEMPT_TIMEOUT`) 상향이나 커밋 revert 로 끝나고 스키마 변경이 없다. 단, 전체 시한을 poller 주기 이상으로 올리면 기동이 거부되므로 주기(`outbox.publish.interval`)도 함께 봐야 한다.
- **잘못된 시한 설정**: 위 기동 검증에 걸리면 새 태스크가 뜨지 않는다. 도는 태스크는 그대로이고, 배포가 안정화되지 않는 것으로 드러난다. 설정을 고쳐 다시 배포한다.
- **시한 초과인데 SQS 는 받았다**: 다음 주기 재전송이 중복 발행이 된다. 받는 쪽은 Standard 큐 전제라 중복 수신을 견딘다. `outbox.republished` 로 빈도를 본다.
- **격리 로그의 `exception` 값**: 시한 초과로 격리되면 ERROR `아웃박스 이벤트 격리 완료` 의 `exception=` 값이 지금의 템플릿 래퍼 이름 대신 `OutboxSendTimeoutException` 이 된다. 문구는 같고 값만 달라 `exception=OutboxSendTimeoutException` 으로 묶인 알림이 새로 생긴다. 처음 보이면 새 장애가 아니라 시한 초과 격리로 읽는다.
- **최오래 나이 조회 실패**: poller 주기 끝의 조회가 실패하면 그 주기의 예외로 남고(스케줄러 로그) 게이지는 직전 기준값으로 계속 자란다. 발행 자체에는 영향이 없다.
- 롤링 배포 중 옛·새 인스턴스가 공존해도 행 형식·큐 봉투가 같아 서로의 행을 그대로 처리한다.

## 열린 질문

- [ ] 운영 SQS `SendMessage` 지연의 실제 분포. `outbox.send.duration` 이 쌓인 뒤 시한 기본값을 다시 본다.

## 성공 기준

- [ ] SQS 응답을 시한보다 늦게 주는 시험에서 전송이 시한 무렵 끊기고, 행이 `retryCount` 1·`PENDING`·다음 시도 시각이 뒤로 밀린 채 남으며, 그 시각 뒤 다시 집혀 나간다.
- [ ] 시도 시한 0 이하·시도 시한 > 전체 시한·전체 시한 ≥ poller 주기 설정에서 기동이 실패한다.
- [ ] 기동 직후 레지스트리에 `outbox.pending.oldest_age_seconds` 게이지와 `outbox.send.failed`·`outbox.republished` 카운터(값 0)가 있다.
- [ ] `0RSQB39CHT4ZV` 워크스페이스에서 난 지표가 `traffic=test` 로 분류된다.
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-875/아웃박스-sqs-전송-호출의-시한과-정체-관측-시험-워크스페이스-목록)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 분석과 프로젝트 요약 요청은 server의 아웃박스(`PublishOutboxHandler`)가 단일 poller로 DB 트랜잭션 안에서 SQS로 전송합니다. SQS 호출 한 건이 매달리면 그 뒤의 모든 분석 발행이 같이 밀리는데, 호출 시한과 정체를 보는 지표가 없습니다. 아웃박스는 전송 뒤 `markPublished`를 하므로 전송 직후 죽거나 커밋이 실패하면 같은 메시지가 다시 발행될 수 있고, 그 빈도도 알 수 없습니다.

또 하나는 관측 오염입니다. 사용자 트래픽 구분(`TestTraffic`)이 시험 워크스페이스 목록에 없는 워크스페이스를 모두 `USER`로 분류하는데, 목록 기본값이 옛 시험 워크스페이스 하나뿐입니다. 채팅 지표에서 user로 잡힌 완료 14건 중 7건이 시험 보조 워크스페이스(`0RSQB39CHT4ZV`) 사용이어서, 사용자 SLI가 시험 값으로 채워집니다.

## 하는 것

- [ ] 아웃박스 SQS 전송 호출에 호출 전체 시한과 시도 시한을 명시합니다(값은 설정으로 두고, 발행 poller 주기보다 짧게). 시한을 넘기면 그 건을 실패로 기록하고 다음 주기에 다시 시도합니다.
- [ ] 지표를 추가합니다: 전송 소요 히스토그램, 아직 발행되지 않은(PENDING) 행의 최오래 나이 게이지, 전송 실패·시한 초과 카운터(0으로 먼저 등록), 같은 행의 재발행 카운터.
- [ ] 시험 워크스페이스 목록 설정(`METRICS_TEST_WORKSPACE_IDS`의 기본값 또는 배포 설정)에 시험 보조 워크스페이스를 추가하고, 목록이 어떤 설정에서 오는지 문서화합니다.
- [ ] 단위 시험을 추가합니다.

## 안 하는 것

* DB 트랜잭션과 SQS 전송을 분리하는 구조 변경은 하지 않습니다(별건으로 검토).
* 알람 규칙과 대시보드는 범위 밖입니다.
* 사용자 코호트를 시험·개발팀·고객 세 값으로 나누는 분류 변경은 하지 않습니다. 이번에는 시험 목록 갱신만 합니다.

## 완료 기준

- [ ] SQS 호출을 일부러 지연시키는 시험에서 시한이 지나면 호출이 끊기고 실패로 기록되며 다음 주기에 재시도됩니다.
- [ ] PENDING 최오래 나이와 전송 소요 지표가 기동 직후 노출됩니다.
- [ ] 갱신한 목록의 워크스페이스는 시험으로 분류됩니다.
- [ ] `./gradlew spotlessCheck build`가 통과합니다.

---

* 선행: 없음
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 b6d1aa3d-212f-460b-ab93-d76c25b26fa4

```json
{
  "id": "b6d1aa3d-212f-460b-ab93-d76c25b26fa4",
  "attachments": [],
  "createdAt": "2026-10-05T06:26:09.595Z",
  "updatedAt": "2026-10-05T06:26:09.565Z",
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
반영: https://github.com/team-minswon/heymoa-server/pull/342 (dev squash `2c11eeb1`), docs spec은 `main`에 `d17c1b3`로 반영했습니다.

**된 것**
- 아웃박스 SQS `SendMessage`에 호출 전체 시한과 시도 시한(`aws.sqs.send.*`, 기본 5초/2초)을 걸었고, 시한 초과는 `OutboxSendTimeoutException`으로 기록되어 다음 주기에 재시도됩니다. 로컬 지연 서버로 확인했습니다.
- `outbox.send.duration`, `outbox.send.failed{reason}`, `outbox.republished`, `outbox.pending.oldest_age_seconds`를 추가했고 카운터는 기동 때 0으로 먼저 등록됩니다.
- 시험 워크스페이스 prod 기본값에 시험 보조 워크스페이스를 추가했고, 목록 출처를 `deploy/app/README.md`에 적었습니다.
- `./gradlew spotlessCheck build`가 통과했고 codex 교차 리뷰 P2 한 건(시한 0이 SDK 시한을 꺼 버리는 문제)을 고쳤습니다.

**안 된 것**
- 운영 배포와 배포 뒤 확인은 아직입니다. 배포 뒤 `outbox_send_failed_total{reason="timeout"}`이 늘지 않는지, `outbox.pending.oldest_age_seconds`가 노출되는지 확인해야 합니다(운영 SQS 지연이 시한보다 길면 정상 전송도 시한 초과로 실패해 FAILED로 격리될 수 있습니다).
- 시한 기본값(5초/2초)은 잰 값이 아니라 poller 주기보다 짧게 둔 값입니다. 최오래 나이 조회의 실행 계획은 확인하지 못했습니다.
- DB 트랜잭션과 SQS 전송을 분리하는 구조 변경은 하지 않았습니다.

**설계와 달라진 것**
- 게이지 이름을 `outbox.pending.oldest_age`에서 `outbox.pending.oldest_age_seconds`로 바꿨고, 같은 이름의 게이지가 이미 있으면 떼고 다시 등록합니다. 예외는 `RuntimeException`을 상속합니다. spec에 반영했습니다.
```

#### 댓글 a2f8ccd8-0558-4b5d-9954-4c6802fca358

```json
{
  "id": "a2f8ccd8-0558-4b5d-9954-4c6802fca358",
  "attachments": [],
  "createdAt": "2026-10-05T06:00:38.210Z",
  "updatedAt": "2026-10-05T06:00:38.183Z",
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
③ 설계 변경

- 게이지 이름을 spec 의 `outbox.pending.oldest_age` 에서 `outbox.pending.oldest_age_seconds` 로 바꿨습니다. `baseUnit` 으로 단위를 주면 OTel 내보내기에서 붙는 접미어를 확정하기 어려워, 기존 `contextclassification.publish.oldest_age_seconds` 처럼 이름에 단위를 넣었습니다.
- `OutboxMetrics` 가 기동 때 같은 이름의 게이지가 이미 있으면 떼고 다시 등록합니다. 전역 레지스트리는 같은 이름의 첫 게이지를 남겨, 검사처럼 빈이 다시 뜨면 앞 인스턴스의 값을 읽기 때문입니다. 운영은 빈 하나라 동작이 같습니다.
- `OutboxSendTimeoutException` 은 `BaseException` 이 아니라 `RuntimeException` 입니다. REST 로 나가지 않는 발행 스레드 전용 예외라 `GlobalExceptionHandler` 매핑 대상에 넣지 않았습니다.

마감 때 spec 에 반영하겠습니다.
```

#### 댓글 17d1cb35-e94b-42df-8120-2e0da6b30cb0

```json
{
  "id": "17d1cb35-e94b-42df-8120-2e0da6b30cb0",
  "attachments": [],
  "createdAt": "2026-10-05T05:50:35.616Z",
  "updatedAt": "2026-10-05T05:50:35.598Z",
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

브랜치 `feat/app-875/outbox-send-timeout` ← `dev`, plan `docs/issues/APP-875-outbox-send-timeout/plan.md` (`c069c133`).

순서는 ① `SendMessage` 요청 단위 시한(지연 서버 시험으로 확인) → ② `OutboxMetrics` 와 poller 주기 끝 최오래 나이 갱신 → ③ prod 시험 목록·README 입니다. 먼저 리스너가 같은 `SqsAsyncClient` 를 쓰는 점과 SDK 의 요청 단위 시한 적용 경로를 소스로 확인했습니다.
```

#### 댓글 ca54b1e6-ef0c-409c-9cf2-603d7d553bb2

```json
{
  "id": "ca54b1e6-ef0c-409c-9cf2-603d7d553bb2",
  "attachments": [],
  "createdAt": "2026-10-05T05:49:50.278Z",
  "updatedAt": "2026-10-05T05:49:50.260Z",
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

spec: docs `docs/app-875/outbox-send-timeout` @ `6be54de` — `projects/_미분류/APP-875/spec.md`

**정한 것**
- SQS `SendMessage` 요청에만 SDK 호출 전체 시한·시도 시한을 겁니다. 자동 구성 SQS 클라이언트에 `SqsAsyncClientCustomizer` 로 `ExecutionInterceptor` 를 더해 요청 단위 override 로 넣습니다. 값은 `aws.sqs.send.*` 설정이고, 기동 때 `전체 < outbox.publish.interval`, `시도 ≤ 전체` 를 확인합니다.
- 시한 초과는 `SqsMessageProducer` 가 `OutboxSendTimeoutException` 으로 바꿔 던지고, 핸들러는 지금처럼 `markFailed`(백오프 뒤 다음 주기 재시도)합니다.
- 지표 `OutboxMetrics`: `outbox.send.duration`(타이머), `outbox.send.failed{reason=timeout|error}`·`outbox.republished`(0 선등록 카운터), `outbox.pending.oldest_age`(게이지, poller 주기 끝에 기준값 갱신).
- prod 기본 `METRICS_TEST_WORKSPACE_IDS` 에 `0RSQB39CHT4ZV` 추가, 출처를 `deploy/app/README.md` 에 적습니다.

**일부러 안 한 것**
- 클라이언트 전체 시한(리스너 롱폴링이 같은 클라이언트라 잘립니다), 트랜잭션·전송 분리, 알람·대시보드, 분류 규칙 변경, 로그 문구 변경.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-875",
  "uuid": "82d485e1-ac2a-456b-b56d-44fd7774f54e",
  "title": "아웃박스 SQS 전송 호출의 시한과 정체 관측 · 시험 워크스페이스 목록",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-875/아웃박스-sqs-전송-호출의-시한과-정체-관측-시험-워크스페이스-목록",
  "gitBranchName": "feature/app-875-아웃박스-sqs-전송-호출의-시한과-정체-관측-시험",
  "createdAt": "2026-10-05T05:43:14.859Z",
  "updatedAt": "2026-10-05T06:25:55.993Z",
  "archivedAt": null,
  "completedAt": "2026-10-05T06:25:55.905Z",
  "startedAt": "2026-10-05T05:49:54.276Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "79e5f22c-62fd-48b7-814f-412805c6d666",
      "title": "[APP-875] 아웃박스 SQS 전송 호출의 시한과 정체 관측 · 시험 워크스페이스 목록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/342"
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
      "startedAt": "2026-10-05T05:43:14.859Z",
      "endedAt": "2026-10-05T05:49:54.293Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T05:49:54.293Z",
      "endedAt": "2026-10-05T06:25:55.981Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T06:25:55.981Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-881",
        "title": "FAILED 아웃박스 행과 DEGRADED 회의 수 게이지"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

# 노트 토픽 구간의 발행 실패·배달·재구독 관측 지표

> 노트 토픽(Valkey PUBLISH → 구독 → STOMP) 구간에서 일어나는 발행 실패, 배달 성공·실패, Valkey 구독 단절·재구독, 발신 큐 정체를 숫자로 볼 수 있게 한다. 동작은 바꾸지 않는다.

- 이슈: [APP-876](https://linear.app/minswon/issue/APP-876) — 관련 [APP-743](https://linear.app/minswon/issue/APP-743)(PR heymoa-server#288, 보류)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (REST·WebSocket 계약은 그대로, 새로 생기는 것은 Micrometer 계측뿐)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 31e804e`, 구현 `heymoa-server@08f65ffa`(origin/dev)

## 문제

코드를 읽어 확인한 사실이다.

노트 토픽은 `NoteTopicRelay.publish` 가 Valkey 채널로 PUBLISH 하고, 각 인스턴스의 `NoteTopicSubscriber` 가 패턴 구독으로 받아 `SimpMessagingTemplate` 으로 `/topic/notes/{id}` 에 보낸다. 자기가 발행한 것도 구독으로 되받는다.

| 자리 | 지금 | 근거 |
|---|---|---|
| 발행 실패 | `NoteTopicEventListener.publish` 가 예외를 `runCatching` 으로 삼키고 WARN 한 줄만 남긴다. 시간 초과(`spring.data.redis.timeout`)와 연결 오류와 직렬화 오류가 로그 문구로도 갈리지 않는다 | `NoteTopicEventListener.kt`, `application.yml` |
| 배달 실패 | `NoteTopicSubscriber.onMessage` 가 WARN 한 줄. 성공은 어디에도 안 센다 | `NoteTopicRelay.kt` |
| 구독 단절 | 구독 연결이 끊겼다 Lettuce 가 자동으로 다시 붙어도 서버 쪽에는 아무 신호가 없다. 그 사이 발행된 프레임은 조용히 사라진다(Valkey PUBLISH 는 구독자가 없으면 버려진다) | 짐작이 아니라 Pub/Sub 의미론이다. Lettuce 가 단절·재연결을 어떻게 알리는지는 구현에서 로컬 Valkey 로 확인한다(열린 질문 1) |
| 발신 큐·소켓·구독 | `noteTopicOutboundExecutor` 의 큐 깊이, 열린 STOMP 소켓 수, 허락한 노트 구독 수를 내는 지표가 없다. 스레드풀 지표는 `management.metrics.enable.executor=false` 로 꺼져 있다(계열 수 때문, APP-654) | `TranscriptionStompConfig.kt`, `application.yml` |

그래서 SLO 문서의 반영 지연과 「조용히 잃지 않는다」를 잴 수 없고, APP-743(발행을 녹음 잠금 밖으로 옮기는 고침, 보류)을 다시 열 조건인 「Valkey 시간 초과가 한 번이라도 일어남」을 감시할 수단이 없다.

## 설계

새 계측은 노트 토픽 전용 파일에만 둔다. `UtteranceWriter`·`TranscriptionStreamHandler`·agentchat·아웃박스 코드는 건드리지 않는다.

**레지스트리.** `Metrics.globalRegistry` 에 기록한다. 주입받은 `MeterRegistry` 빈은 OTel 로 안 나간다(APP-405, `TranscriptionMetrics` 의 KDoc). 카운터는 셀 수 있는 태그 조합마다 생성 시 0 을 더해 둔다(APP-716).

**클래스 둘.**

- `NoteTopicMetrics` — 카운터와 마지막 단절 시각 게이지. 의존이 없는 빈이라 `NoteTopicRelay`·`NoteTopicSubscriber`·설정이 모두 주입받아도 순환이 생기지 않는다.
- `NoteTopicGauges` — 발신 큐 깊이·STOMP 소켓 수·노트 구독 수 게이지. 세 값의 원본(`noteTopicOutboundExecutor`, `TranscriptionSocketRegistry`, `NoteTopicSubscriptionInterceptor`)을 주입받아 기동 시 한 번 등록한다. executor 지표 전체를 켜지 않고 이 값 하나만 직접 낸다.

**지표.**

| 이름(OTel) | 종류 | 태그 | 의미 |
|---|---|---|---|
| `note.topic.publish.failure` | 카운터 | `reason` = `timeout`·`connection`·`other` | `NoteTopicRelay.publish` 가 예외로 끝났다. 시간 초과는 Spring 의 쿼리 시간 초과와 Lettuce 의 명령 시간 초과(원인 사슬 포함), 연결 오류는 Spring 의 연결 실패 예외, 나머지(직렬화 포함)는 `other` |
| `note.topic.delivery` | 카운터 | `type`(메시지 `type` 값, `unknown` 포함), `result` = `success`·`failure` | 구독으로 받은 프레임을 `/topic/notes/{id}` 로 보내는 데 성공·실패했다. 역직렬화가 실패하면 `type=unknown` |
| `note.topic.subscription.disconnect` | 카운터 | 없음 | Valkey Pub/Sub 연결이 끊겼다 |
| `note.topic.subscription.resubscribe` | 카운터 | 없음 | 끊긴 뒤 Pub/Sub 연결이 다시 붙었다. 기동 때의 첫 연결은 세지 않는다 |
| `note.topic.subscription.last_disconnect_timestamp_seconds` | 게이지 | 없음 | 마지막 단절의 epoch 초. 기동 이후 단절이 없으면 0 |
| `note.topic.outbound.queue.size` | 게이지 | 없음 | `noteTopicOutboundExecutor` 의 대기열 길이 |
| `stomp.socket.active` | 게이지 | 없음 | 이 인스턴스에 열린 STOMP WebSocket 수(`TranscriptionSocketRegistry`). 소켓 하나가 전사와 노트 토픽을 같이 쓰므로 이름에 note 를 붙이지 않는다 |
| `note.topic.subscription.active` | 게이지 | 없음 | 이 인스턴스가 허락한 노트 토픽 구독 수 |

`type` 값의 집합은 `NoteTopicMessage` 의 `@JsonSubTypes` 이름을 읽어 정한다. 값을 다른 곳에 옮겨 적지 않는다. 배달 카운터는 이 집합 × `result` 와 `unknown` 실패를 0 으로 선등록한다.

**단절 감지.** Lettuce 의 `RedisConnectionStateListener` 를 `LettuceConnectionFactory` 의 네이티브 클라이언트에 달고, 연결이 `StatefulRedisPubSubConnection` 일 때만 센다. 구독 연결은 Lettuce 가 스스로 다시 붙이고 구독을 복구하므로 컨테이너(`RedisMessageListenerContainer`)에서는 이 사건이 안 보인다. 설치 자리는 `NoteTopicRelayConfig` 의 컨테이너 빈 생성부다.

**배달 시간 지표(반영 지연)는 이번에 만들지 않는다.** 이슈 범위에 없다.

```mermaid
flowchart LR
  A[NoteTopicEventListener] --> B[NoteTopicRelay.publish]
  B -- 예외 --> M1[publish.failure reason]
  B --> V[(Valkey)]
  V --> S[NoteTopicSubscriber.onMessage]
  S -- 성공/실패 --> M2[delivery type,result]
  S --> Q[noteTopicOutboundExecutor]
  Q --> W[WebSocket]
  V -. 구독 연결 단절·복구 .-> M3[subscription.disconnect / resubscribe]
  G[NoteTopicGauges] -.-> Q
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `management.metrics.enable.executor=true` 로 executor 지표 전체를 켠다 | 스레드풀 7종 × 풀 개수만큼 계열이 늘어 APP-654 의 무료 한도 80% 상황을 악화시킨다. 이슈도 필요한 값만 직접 내라고 정했다 |
| 주입받은 `MeterRegistry`(`MeterBinder`)로 등록한다 | OTel 로 안 나간다(APP-405). `globalRegistry` 가 이 레포의 규약이다 |
| `NoteTopicEventListener` 의 실패 처리에서 센다 | 호출처가 늘면 빠진다. 예외를 삼키는 자리가 아니라 PUBLISH 를 부르는 `NoteTopicRelay.publish` 안에서 센다. 호출처의 로그는 그대로 둔다 |
| `RedisMessageListenerContainer.handleSubscriptionException` 을 오버라이드해 단절을 센다 | Lettuce 의 조용한 자동 재연결에서는 불리지 않는다. 컨테이너 재시도 경로(구독 작업 자체가 실패)는 별도 사건이라 이번에 세지 않는다(범위 밖) |
| 발행 성공도 카운터로 센다 | 이슈 요구가 실패 카운터다. 비율이 필요하면 `delivery` 합과 견주거나 후속으로 더한다 |
| 마지막 단절 시각이 없을 때 NaN 을 낸다 | 알림 식 `time() - 값` 이 값이 없는 경우 조용히 비어 알림이 안 울린다. 0 이면 「한 번도 없음」이 숫자로 남는다 |

## 범위 밖

- PR heymoa-server#288(발행을 녹음 잠금 밖으로) 재개. 이 지표는 그 재개 조건을 감시하는 용도이고 재개 여부는 별건이다.
- 알람 규칙·Grafana 대시보드. 지표 이름이 정해진 뒤 별건에서 한다.
- 웹 catch-up 보강, resync 프레임.
- `published_at` 을 배달 성공 뒤로 옮기는 변경.
- 발행 성공 카운터, 반영 지연 타이머, 구독 작업 시작 실패(컨테이너 재시도)의 카운터.
- 아웃박스·`TestTraffic`·분석 요청 만료 코드(APP-874·875), 전사 SLI(APP-877), 채팅 지표(APP-879).

## 실패와 되돌리기

- 계측은 동작을 바꾸지 않는다. 계측 호출은 카운터 증가 한 줄이고, 발행은 원래 예외를 그대로 다시 던지며 배달은 기존 `runCatching` 의 성공·실패 결과를 세기만 한다. 되돌리기는 커밋 하나를 되돌리면 끝이고 데이터 변경이 없다.
- 감지하지 못할 가능성: Lettuce 리스너가 Pub/Sub 연결의 단절을 알리지 않는 경로가 있으면 `disconnect` 가 0 으로 남는다. 구현에서 `CLIENT KILL TYPE pubsub` 로 확인하고, 안 불리면 이 설계의 단절 감지를 바꾸고 이슈에 ③ 댓글을 남긴다.
- 게이지는 전역 레지스트리에 이름 하나로 한 번만 등록된다. 한 JVM 에 Spring 컨텍스트가 둘 이상 뜨는 테스트에서는 마지막 인스턴스의 값을 읽게 한다(원본 함수를 이름별로 갈아 끼운다). 운영은 컨텍스트가 하나라 영향이 없다.
- 한계(구현 뒤 추가): 재구독은 통합 시험으로 못 잡는다. 로컬 Valkey 에서 `CLIENT KILL TYPE pubsub` 으로 끊으면 Lettuce 는 매번 단절·재연결 이벤트를 내지만(시험에서 같은 클라이언트에 단 관찰용 리스너로 확인), 앱이 설치한 리스너의 카운터는 전체 시험 중 가끔 오르지 않았다. 원인을 못 찾았고 불안정한 시험은 남기지 않기로 해 통합 시험에서 뺐다. 카운터 로직은 이벤트 객체를 직접 넣는 단위 시험이 지키고, 실제 단절에서 카운터가 오르는지는 lab 에서 수동으로 확인해야 한다. 운영에서 `disconnect` 가 계속 0 으로 남으면 설치 자리(`NoteTopicRelayConfig`)를 의심한다.
- 운영에서 새 지표가 안 보이면 `deploy/app/compose.yml` 의 `OTEL_INSTRUMENTATION_MICROMETER_ENABLED` 가 꺼져 있는 것이다(APP-405). 이 이슈는 배포 설정을 바꾸지 않는다.

## 열린 질문

- [x] Lettuce 는 Pub/Sub 연결의 단절·재연결 이벤트를 낸다(로컬 확인). 다만 앱 리스너의 카운터가 가끔 안 올랐고 원인은 미확인이다 — lab 에서 확인할 것.
- [x] 로컬에서 PUBLISH 시간 초과는 `CLIENT PAUSE <ms> WRITE` 로 일으킬 수 있고 `timeout` 으로 센다.

## 성공 기준

- [ ] 로컬 Valkey 에서 응답을 멈춰 PUBLISH 가 시간 초과되면 `note.topic.publish.failure{reason=timeout}` 이 오른다(통합 시험).
- [ ] Pub/Sub 연결 상태 이벤트를 넣으면 `subscription.disconnect`·`resubscribe` 가 오르고 마지막 단절 시각이 갱신된다(단위 시험). 실제 단절에서의 동작은 통합 시험으로 못 잡아 lab 수동 확인으로 남긴다(실패와 되돌리기의 한계 참조).
- [ ] 기동 직후 배달 카운터(`type` × `result`)와 `publish.failure`(`reason` 셋)와 단절·재구독 카운터가 0 으로, 세 게이지가 현재 값으로 노출된다(단위 시험).
- [ ] 배달 성공·실패(역직렬화 실패 포함)가 `type`·`result` 별로 오른다(단위 시험).
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-server PR #344, dev `49df99e6`(2026-10-05). plan 은 server 저장소 `docs/issues/APP-876-note-topic-metrics/plan.md`. 이 지표가 감시 수단이 되는 SLO 문서의 항목은 반영 지연 T5(b)다.
- 설계와 달라진 것은 위 설계에 이미 반영했다. 소켓 수 지표 이름을 `stomp.socket.active` 로 했고(전사와 노트 토픽이 같은 소켓을 쓴다), 재구독의 통합 시험을 뺐다.
- 검증: dev 위로 rebase 한 뒤 `./gradlew spotlessCheck build` 통과. PUBLISH 시간 초과로 `publish.failure{reason=timeout}` 이 오르는 것은 로컬 Valkey `CLIENT PAUSE` 통합 시험으로 확인했다. 재구독 카운터는 연결 상태 이벤트 객체를 직접 넣는 단위 시험으로 대체했다.
- 안 한 것: `codex exec review` 는 돌리지 않았다. 알람·대시보드는 범위 밖이다.
- 미확인: 재구독 카운터가 실제 연결 단절에서 오르는지(완료 기준 2번)는 통합 시험으로 증명하지 못했다. 배포 뒤 lab 또는 운영에서 확인해야 한다. 이슈 종료(2026-10-05) 시점에는 배포 전이었고, 이후 server Deploy run 37279457443(SHA `49df99e6`, 2026-10-05)으로 운영에 나갔다(워크플로 기록). 운영 노출·재구독 확인은 이슈에 기록되지 않았다.

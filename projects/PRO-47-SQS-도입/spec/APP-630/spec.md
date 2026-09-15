# 스케줄러와 큐 리스너를 infra 에서 presentation 으로 올린다

> `presentation` 은 **바깥이 우리를 부르는 자리**고 `infra` 는 **우리가 바깥을 부르는 자리**다. 시계와 큐가 부르는 것이 `infra` 에 있었다.

- 이슈: [APP-630](https://linear.app/minswon/issue/APP-630)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md) 의 [하면서 나온 것](../../docs/issue-map.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 스키마 변경: 없음
- 선행: 없음
- 기준 브랜치: `pro-47/SQS-도입`

## 1. 옮기는 것

```
infra/AgentChatTurnWatchdogScheduler      →  agentchat/presentation/scheduler/
infra/DiarizationScheduler                →  diarization/presentation/scheduler/
infra/OutboxPublishScheduler              →  outbox/presentation/scheduler/
infra/TranscriptAnalysisPublishScheduler  →  proposal/presentation/scheduler/
infra/TranscriptionKeepaliveScheduler     →  transcription/presentation/scheduler/
infra/TranscriptionWatchdogScheduler      →  transcription/presentation/scheduler/
infra/sqs/SqsMessageListener              →  outbox/presentation/consumer/
```

여섯 스케줄러는 전부 23~66줄이고 하는 일이 **application 서비스를 부르는 것뿐**이다. Controller 와 같은 모양이다 — 부르는 것이 사람이냐 시계냐만 다르다.

`SqsMessageListener` 도 같다. `@SqsListener` · 역직렬화 · 소비자 배정이 전부고 처리는 `MessageConsumer` 가 한다. 그래서 **`InvitationEmailConsumer`(실제 처리)는 application 에 그대로 둔다** — Controller 와 Service 의 관계 그대로다.

검사 셋도 같은 자리로 따라간다. **내용은 안 고친다** — `package` 줄과 KDoc 참조뿐이다.

## 2. 같이 고치는 것 — `taskScheduler` 빈

`TranscriptionStompConfig` 가 앱 전체의 `@Scheduled` 기본 풀을 들고 있었다. **코드가 이미 자기를 고발하고 있었다.**

> 이름이 `taskScheduler` 라 Spring 기본 빈을 덮는다 — 파일 이름만 보면 WebSocket 설정이지만 도메인 전부의 주기 작업이 여기 올라탄다.

`common/infra/scheduling/SchedulingConfig` 로 옮긴다. 거기에 `@EnableScheduling` 이 이미 있다 — 풀을 찾는 사람이 실제로 보는 자리다. **빈 이름과 크기(4)는 그대로다.**

이것을 지키던 검사(`TranscriptionStompConfigTest` 의 「풀이 하나가 아니다」)도 `SchedulingConfigTest` 로 같이 옮긴다. 옮기지 않으면 **그 검사가 옛 자리를 찾다 터진다** — 실제로 터졌다.

## 3. 안 하는 것

| | 왜 |
|---|---|
| `infra/messaging/{sqs,valkey}` | SQS 는 `outbox`, Valkey 는 `agentchat` 이다. **한 디렉터리에 나란히 서는 자리가 없어서** 묶어도 아무도 못 본다. `infra/<외부명>/` 이 이미 관례다(`s3` `soniox` `pyannote` `ffmpeg` `email` `jwt`) |
| Valkey 용 포트 인터페이스 | 구현이 하나고 바꿀 후보가 없다 — [APP-628](../APP-628/spec.md) 이 라이브 프레임과 취소 키는 Valkey 에 남긴다고 이미 정했다. SQS 쪽은 `MessageProducer`·`MessageConsumer` 로 **이미 되어 있다** |
| `application → infra` 직접 import 끊기 | **60곳이 넘는다**(Properties · Metrics · LifecycleLog · ai 클라이언트 · soniox). 지금 규칙은 「persistence 와 메시징만 포트를 둔다」이고, 그걸 뒤집는 건 이 이슈보다 큰 일이다 |
| `noteTopicRevalidationScheduler` · `noteTopicOutboundExecutor` | `note` 도메인 빈이 `transcription` 설정에 있다. **진짜 누수지만** STOMP 배선이 걸려 있어 따로 본다 |
| `@EventListener` 들 | 프로세스 안 이벤트다. 바깥이 부르는 것이 아니라 application 에 둔다 |
| ArchUnit | 의존성을 하나 사서 들일 만큼 층이 복잡하지 않다. 4절이 그 자리를 대신한다 |

## 4. 안 그러면 되돌아간다

구조를 지키는 검사가 **하나도 없었다.** 스케줄러가 `infra` 로 흘러간 것도 아무도 안 봤기 때문이다.

`PackageLayoutTest` 하나를 남긴다. 소스를 걷고, **애너테이션이 곧 「누가 부르나」다.**

| | | |
|---|---|---|
| `@Scheduled` | `presentation/scheduler/` | 시계가 부른다 |
| `@SqsListener` | `presentation/consumer/` | 큐가 부른다 |
| `@RestController` | `presentation/api/` | 사람이 HTTP 로 부른다 |
| `@MessageMapping` | `presentation/ws/` | 브라우저가 소켓으로 부른다 |

줄 맨 앞의 애너테이션만 센다 — KDoc 안에서 `@Scheduled` 를 **설명하는** 줄은 `*` 로 시작해서 안 걸린다.

예외 하나 — `note/presentation/ws/NoteTopicSubscriptionInterceptor` 의 `@Scheduled` 는 인터셉터가 자기 구독 목록을 30초마다 되검증하는 내부 루프다. 드라이버가 아니라 구현 세부라 STOMP 배선 옆에 남는다.

## 5. 성공 기준

- [ ] 위 7개가 옮겨지고 검사도 같이 따라간다
- [ ] `taskScheduler` 빈이 `SchedulingConfig` 에 있다 — 이름·크기 그대로
- [ ] `PackageLayoutTest` 가 초록이고, **일부러 `infra` 에 `@Scheduled` 를 놓으면 빨갛다**
- [ ] `AGENTS.md` 의 패키지 표가 새 모양을 적는다
- [ ] `./gradlew spotlessCheck build` 초록

# APP-588 — 스케줄러 스레드 풀 분리 (heymoa-server)

저장소 `heymoa-server` · [prd](../../prd.md) · [아웃박스](../../docs/아웃박스.md)

**큐와 무관한 지금 버그다.** PRO-47 없이도 고쳐야 하고, PRO-47 을 하면 반드시 같이 해야 한다.

---

## 0. 한 줄

`taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 **일곱** 물려 있다. 지연에 민감한 것을 전용 풀로 뺀다.

## 1. 무엇이 무엇을 굶기나

```
taskScheduler (poolSize = 2)
  ├ TranscriptionKeepaliveScheduler      8초마다 돌아야 한다
  ├ DiarizationScheduler.run             조립 -- 최대 20분을 문다
  ├ DiarizationScheduler.recover
  ├ AgentChatTurnWatchdogScheduler       1초
  ├ TranscriptAnalysisPublishScheduler   5초
  ├ TranscriptionWatchdogScheduler       1분
  └ NoteTopicSubscriptionInterceptor
```

조립 둘이 스레드 둘을 물면 **keepalive 가 8초 안에 못 돈다.** Soniox 상한이 20초라 그 회의의 전사 세션이 끊긴다 — **조립을 시킨 사람이 아니라 남의 회의가 끊긴다.**

**공용 `taskScheduler` 빈이 `TranscriptionStompConfig` 안에 있다.** 그 파일만 보면 WebSocket 하트비트용으로 읽히는데 실제로는 앱 전체의 `@Scheduled` 기본 빈을 덮는다 — 「스레드 풀 이름 하나가 Spring 기본 빈을 덮어 무관한 작업과 풀을 공유하게 되는」 바로 그 자리다.

APP-587 의 아웃박스 poller 는 같은 이유로 **전용 풀로 냈다.** 여기 얹었으면 여덟이 됐다.

## 1-1. keepalive 가 실제로 하는 일

**`{"type":"keepalive"}` 21바이트를 업체 WebSocket 에 쏘는 것이 전부다.** 업체는 오디오든 keepalive 든 20초 넘게 아무것도 안 오면 소켓을 닫는데, 그 타이머만 리셋한다.

조건이 붙어 있다 — `lastAudioAtNanos` 로부터의 idle 이

| idle | 어떻게 | 왜 |
|---|---|---|
| `idle-after` 미만 | 안 보낸다 | **오디오 자체가 타이머를 리셋**한다 |
| `idle-after` ~ `max-idle` | 보낸다 | 여기가 이 작업이 사는 구간 |
| `max-idle` 초과 | 포기 | 죽은 세션을 계속 붙잡지 않는다 |

**실제 시나리오는 브라우저 망이 잠깐 끊길 때다.** 서버는 멀쩡한데 보낼 소리만 없어진다. 없으면 20초에 소켓이 닫히고 `reconnectOrFailLocked` 로 가는데, 거기서 사용자에게 `DEGRADED` 가 나가고 **`reconnectAttempts` 가 하나 탄다.** 상한이 있어서 순단이 몇 번 반복되면 회의가 끝난다.

### 주기와 임계가 설정값 하나를 같이 쓴다

```kotlin
@Scheduled(fixedDelayString = "\${transcription.soniox.keepalive.idle-after:...}")
```

「얼마나 자주 볼까」와 「얼마나 쉬면 손댈까」는 다른 질문인데 값 하나가 둘을 맡는다. 그래서 **최악 간격이 주기의 두 배**가 되고, 업체 상한까지 남는 여유가 그만큼 준다. 주기를 임계에서 떼기만 해도 여유가 늘고 **업체 쪽 동작은 하나도 안 바뀐다** — 여전히 같은 시간 쉰 세션에만 보낸다.

값은 `application.yml` 의 `transcription.soniox.keepalive` 와 `SonioxRealtimeTranscriptionConnection` 이 소유한다.

**이 여유가 좁은 것이 풀 굶주림을 치명적으로 만든다.** tick 한 번만 밀려도 넘는다. 풀을 나누는 것과 주기를 떼는 것은 같은 여유를 양쪽에서 늘리는 일이라 같이 한다.

## 2. 하는 것

- [ ] `TranscriptionKeepaliveScheduler` 를 전용 `ThreadPoolTaskScheduler` 로 옮긴다
- [ ] 아웃박스 poller 도 전용 풀 (APP-587 이 이미 그렇게 낸다)
- [ ] 남는 백스톱들의 공용 `taskScheduler` `poolSize` 를 올린다
- [ ] 풀마다 `threadNamePrefix` 를 달리 줘 로그에서 갈린다
- [ ] keepalive 의 **주기를 임계에서 뗀다** — 지금 설정값 하나가 둘을 맡아 최악 간격이 두 배다

## 3. 안 하는 것

- 조립을 별도 ECS 서비스로 빼기. 필요한 것은 **프로세스 분리가 아니라 스레드 격리**다
- 스케줄러 개수 줄이기. 문제는 개수가 아니라 **공유**다
- 주기 값 변경. 채팅 워치독 1초 → 1분은 ai 가 결과를 보내기 시작한 뒤의 일이라 이 판 밖이다

## 4. 완료 기준

- [ ] 조립이 도는 동안 keepalive 로그 간격이 **8초를 안 넘는다**
- [ ] 각 스케줄러가 자기 풀에서 도는 것이 **스레드 이름**으로 확인된다
- [ ] `./gradlew spotlessCheck build` 초록

## 5. 검사를 어떻게 쓰나

풀 이름을 되읽는 검사는 **거울**이라 두지 않는다. 지킬 것은 「스레드 풀 이름 하나가 Spring 기본 빈을 덮어 무관한 작업과 풀을 공유하게 되는」 결과 쪽이다 — 긴 작업을 하나 띄운 채 짧은 주기가 제때 도는지를 본다.

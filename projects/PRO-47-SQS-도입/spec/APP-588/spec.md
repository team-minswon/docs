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

APP-587 의 아웃박스 poller 를 얹으면 여덟이 된다.

## 2. 하는 것

- [ ] `TranscriptionKeepaliveScheduler` 를 전용 `ThreadPoolTaskScheduler` 로 옮긴다
- [ ] 아웃박스 poller 도 전용 풀 (APP-587 이 이미 그렇게 낸다)
- [ ] 남는 백스톱들의 공용 `taskScheduler` `poolSize` 를 올린다
- [ ] 풀마다 `threadNamePrefix` 를 달리 줘 로그에서 갈린다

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

# 지연에 민감한 스케줄러의 스레드 격리

> 조립이 스레드를 몇 분 무는 동안 전사 keepalive 가 못 돌아 남의 회의 녹음이 끊긴다. 지연에 민감한 것을 전용 풀로 뺀다.

- 이슈: [APP-588](https://linear.app/minswon/issue/APP-588)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 48fc2be` · heymoa-server `pro-47/SQS-도입 @ 1d6a40c7`

**큐와 무관한 지금 버그다.** PRO-47 없이도 고쳐야 하고, PRO-47 을 하면 반드시 같이 해야 한다.

## 문제

Spring 의 `@Scheduled` 는 기본적으로 **`taskScheduler` 빈 하나를 같이 쓴다.** 이 레포는 그 빈을 `TranscriptionStompConfig` 안에서 직접 덮어 `poolSize` 를 고정해 두었다. 파일 이름만 보면 WebSocket 하트비트 설정으로 읽히는데 실제로는 **앱 전체의 `@Scheduled` 기본 빈**이다. 이 버그가 오래 안 보인 이유다.

그 풀에 지금 여섯이 물려 있다.

| 물린 것 | 주기 | 한 번에 무는 시간 |
|---|---|---|
| `TranscriptionKeepaliveScheduler` | **가장 짧다** | 짧다 — **지연에 민감한 쪽** |
| `AgentChatTurnWatchdogScheduler` | 짧다 | 짧다 |
| `TranscriptAnalysisPublishScheduler.tick` | 짧다 | 브로커가 멎으면 길어진다 |
| `TranscriptionWatchdogScheduler` | 길다 | 짧다 |
| **`DiarizationScheduler.run`** | 길다 | **조립 — 몇 분** |
| **`DiarizationScheduler.recover`** | 길다 | **업체 HTTP 를 건수만큼 동기로 돈다** |

여기에 스케줄 말고도 **임시 작업이 같은 풀에 들어온다.** `TranscriptAnalysisPublishScheduler` 가 분석 apply 커밋마다 `taskScheduler.execute { … }` 로 kick 을 얹는다.

전용 풀을 이미 가진 것은 둘이다 — 노트 토픽 구독 재검증(`noteTopicRevalidationScheduler`)과 아웃박스 발행(`outboxScheduler`, APP-587).

```mermaid
flowchart TD
    subgraph before["지금 — 공용 풀 하나"]
        P1["taskScheduler<br/>poolSize 2"]
        P1 --- K1["keepalive"]
        P1 --- W1["채팅 워치독"]
        P1 --- A1["분석 발행 tick"]
        P1 --- T1["전사 워치독"]
        P1 --- R1["조립 run — 몇 분"]
        P1 --- C1["조립 recover — 동기 HTTP"]
    end
    subgraph after["뒤 — 지연에 민감한 것만 뺀다"]
        P2["전용 풀<br/>transcription-keepalive-"] --- K2["keepalive"]
        P3["공용 taskScheduler"] --- W2["나머지 넷 + kick"]
    end
```

### 두 스레드가 같이 막히는 경로

`run` 과 `recover` 는 **같은 설정값의 같은 주기**라 같이 깨어난다.

- `run` 은 조립 하나를 집어 **같은 스레드에서 동기로** 끝낸다. 조각을 받아 FLAC 으로 합치고 S3 에 올린 뒤 업체에 제출한다. `AssembleDiarizationJobService` 가 자기 주석에 「조립은 몇 분」이라 적고 있고, `lease-duration` 이 그보다 넉넉하게 잡혀 있다. **실제 소요는 미측정이다.**
- `recover` 는 결과가 안 온 잡을 배치로 읽어 **한 건씩 업체 API 를 동기로 부른다.** 건수가 배치 상한까지 늘 수 있다.

하나만 길면 남은 스레드가 받아 주지만, 둘이 같이 길면 **받을 스레드가 없다.**

### keepalive 가 굶으면 무엇이 끊기나

`TranscriptionKeepaliveScheduler` 는 소리가 안 가는 세션의 업체 연결을 붙잡는다 — `{"type":"keepalive"}` 한 줄을 보내 업체의 무음 타이머를 리셋한다. **업체는 오디오도 keepalive 도 상한 시간 넘게 안 오면 소켓을 닫는다.**

주기와 임계가 같은 설정값을 쓰는 탓에 **최악 간격이 주기의 두 배**이고, 그 두 배와 업체 상한 사이에 남는 여유가 좁다. 값은 `application.yml` 의 `transcription.soniox.keepalive` 와 `SonioxRealtimeTranscriptionConnection` 이 소유한다.

연결이 닫히면 `reconnectOrFailLocked` 로 간다. 거기서 사용자에게 `DEGRADED` 가 나가고 **재연결 횟수가 하나 탄다.** 상한을 넘기면 세션이 중단된다.

**끊기는 사람이 조립을 시킨 사람이 아니다.** A 의 회의가 끝나 조립이 도는 동안, 지금 말하고 있는 B 의 녹음이 죽는다.

## 설계

### 전용 풀로 빼는 기준

「자주 도는가」가 아니라 **「늦으면 무엇이 깨지는가」**로 가른다. 늦어서 외부 상한을 넘기면 사용자 작업이 끊기는 것만 뺀다.

| | 어디로 | 왜 |
|---|---|---|
| `TranscriptionKeepaliveScheduler` | **전용 풀** | 늦으면 업체가 연결을 닫는다. 외부 상한이 있는 유일한 자리 |
| 나머지 넷 + kick | 공용 `taskScheduler` | 늦어도 다음 주기가 줍는다. 백스톱이라 지연이 곧 손실이 아니다 |

전용 풀은 `OutboxSchedulerConfig` 와 같은 모양이다 — `@Bean` 이름을 `@Scheduled(scheduler = …)` 가 가리키고, `threadNamePrefix` 를 달리 준다.

**조립을 옮기지 않는다.** 조립이 굶는 것은 아무것도 안 깨뜨린다(lease 가 지킨다). 빼야 하는 것은 조립에게 밀리는 쪽이다.

### 공용 풀 크기

여섯에서 다섯으로 줄지만 **둘이 같이 길어지는 경로는 그대로다.** `run` 과 `recover` 가 같은 주기이기 때문이다. 남는 넷이 서로를 밀지 않도록 공용 풀을 늘린다. 값은 그 `@Bean` 이 소유한다.

### keepalive 주기를 임계에서 뗀다

지금은 설정값 하나가 「얼마나 자주 볼까」와 「얼마나 쉬면 보낼까」를 같이 맡아 **최악 간격이 두 배**가 된다. 둘을 가르면 같은 임계로도 최악 간격이 주기까지 줄고 업체 상한까지의 여유가 는다. **업체 쪽 동작은 안 바뀐다** — 여전히 같은 시간 쉰 세션에만 보낸다.

풀 격리와 이것은 **같은 여유를 양쪽에서 늘리는 일**이라 같이 한다. 격리만 하면 여유가 여전히 좁아 다른 이유로 한 번 밀리면 넘는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 공용 풀 크기만 올린다 | 조립이 셋이면 같은 일이 난다. **문제는 개수가 아니라 공유**다 |
| 조립을 별도 ECS 서비스로 뺀다 | 필요한 것은 프로세스 분리가 아니라 스레드 격리다. 배포 대상이 하나 늘고 lease·S3 경로를 다시 확인해야 한다 |
| 조립을 `@Async` executor 로 던진다 | 스케줄러 스레드는 풀리지만 조립이 동시에 여럿 돌 수 있게 된다. `fixedDelay` 가 주던 「한 번에 하나」를 잃는다 |
| `recover` 의 업체 조회를 비동기로 | 같은 문제를 다른 풀로 옮길 뿐이고, 순차 호출이 주던 업체 부하 제한을 잃는다 |
| 스케줄러 개수를 줄인다 | 각자 다른 것을 지키는 백스톱이라 합칠 것이 없다 |
| keepalive 주기만 줄인다 | 여유는 늘지만 조립이 두 스레드를 물면 여전히 안 돈다. 격리가 원인 쪽이다 |
| 풀 이름을 되읽는 검사를 둔다 | **거울이다.** 선언을 고치면 검사도 같이 고치게 돼 회귀를 못 잡는다 |

## 범위 밖

| 뺀 것 | 왜 |
|---|---|
| 주기 값 자체의 재조정 | 채팅 워치독을 1초에서 늘리는 것은 ai 가 결과를 큐로 보내기 시작한 뒤의 일이다 |
| `TranscriptAnalysisPublishScheduler` 의 kick 경로 변경 | 이 이슈는 **어느 풀에서 도는가**만 바꾼다 |
| 조립 소요 시간 실측 | 필요하지만 별개다. 이 변경은 조립이 얼마든 성립한다 |
| 스케줄러 지연 메트릭 | 배압 관측은 PRO-47 전체의 완료 기준이고 큐가 선 뒤에 붙인다 |

## 실패와 되돌리기

**되돌리기 비용이 거의 없다.** 스키마도 계약도 안 바뀌고, 되돌리면 스케줄러가 다시 공용 풀에서 돈다. 데이터가 남지 않는다.

**새로 생기는 위험은 스레드 하나가 는다는 것뿐이다.** 인스턴스가 t4g.small 급이라 유의미한 비용은 아니지만, 풀을 늘리는 값은 그 `@Bean` 이 소유하므로 한 곳에서 되돌린다.

**감지는 스레드 이름으로 한다.** 각 풀이 `threadNamePrefix` 를 달리 가지므로 로그의 스레드 이름만 보고 어느 풀에서 돌았는지 갈린다. 잘못 배선되면(이름 오타로 기본 빈에 떨어지면) **오류 없이 조용히 공용 풀로 돌아간다** — 그래서 검사가 이름이 아니라 **굶는지**를 봐야 한다.

## 열린 질문

- [ ] 공용 풀을 몇으로 올릴 것인가. 남는 넷의 동시 실행 빈도를 안 재봤다 — **미측정**. 스레드 이름별 로그 간격으로 확인한 뒤 정한다.
- [ ] keepalive 주기를 얼마로 뗄 것인가. 업체 상한과 임계는 정해져 있으므로 여유를 얼마로 둘지만 남는다.

## 성공 기준

- [ ] 조립이 도는 동안 keepalive 가 **자기 주기 안에 돈다** — 로그의 keepalive 간격으로 확인한다
- [ ] `run` 과 `recover` 가 동시에 길어져도 keepalive 가 안 밀린다 — 둘 다 오래 걸리게 만들어 놓고 본다
- [ ] 각 스케줄러가 **자기 풀에서 돈 것이 스레드 이름으로 확인된다**
- [ ] keepalive 의 주기와 임계가 **다른 설정 키**를 쓴다
- [ ] `./gradlew spotlessCheck build` 통과

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- server#205 squash `09855543`(`pro-47/SQS-도입` 브랜치, 2026-09-14). `TranscriptionKeepaliveScheduler` 를 전용 풀(`transcription-keepalive-`)로 빼고, 주기 키 `transcription.soniox.keepalive.interval` 을 임계와 뗐으며(임계는 그대로), 공용 `taskScheduler` 를 넷으로 올렸다. build 1,524건, codex 결함 0.
- 풀 빈 이름을 `transcriptionKeepaliveScheduler` 로 지었더니 `@Component class TranscriptionKeepaliveScheduler` 의 기본 빈 이름과 겹쳐 정의가 덮이고 컨텍스트가 안 떴다(675건 실패). `...TaskScheduler` 로 갈랐다.
- 설정 검사의 `corePoolSize == 2` 는 값을 되읽는 거울이라 「하나가 아니다」로 바꿨다.
- 공용 풀 넷과 keepalive `interval` 은 실측이 아니라 셈으로 잡은 값이다. 조립 소요 시간도 당시 미측정이었다.
- 빠져 있던 것: `TranscriptAnalysisPublishScheduler` 가 분석 apply 커밋마다 `taskScheduler.execute` 로 임시 작업을 같은 풀에 얹는다.
- **대체됨.** `TranscriptionKeepaliveScheduler` 는 heymoa-server dev 에 더는 없다. PRO-51 의 lease·드레인 구조가 그 자리를 대신했다.

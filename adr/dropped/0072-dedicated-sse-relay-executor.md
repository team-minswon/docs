- 날짜: 2026-07-22 (근거: APP-74 완료일 2026-07-22. `AgentChatExecutorConfig.kt` 최초 커밋 `a6d6e79`가 같은 PR)
- 상태: 유효
- 영역: server

## 요약

agent 채팅 SSE 중계에 전용 executor를 두고 `core=max=32`, `queue=0`으로 잡는다. SSE 스트림은 수명
내내 스레드를 점유하므로 공용 `applicationTaskExecutor`나 STOMP 스케줄러와 섞으면 heartbeat 같은 짧은
작업이 굶는다. 큐를 0으로 둔 것은 의도된 것이다. 큐잉이 곧 굶주림이라, 과부하를 지연이 아니라 즉시
거부로 드러낸다.

## 맥락

`POST /v1/agent-chats/{chatId}/messages`가 AI로 SSE를 passthrough하는 구조라(APP-74), 서블릿
스레드 하나가 스트림이 끝날 때까지 묶인다. 같은 서버가 전사용 STOMP heartbeat도 돌리고 있어서, 풀을
공유하면 몇 분짜리 중계가 밀리초짜리 heartbeat 앞을 막는다. 스레드가 blocking write에 묶이는 구조라
"조금 느려지는" 완화가 없다. 자리가 없으면 없는 것이다.

## 결정

`agentChatSseExecutor`를 별도 빈으로 둔다. `corePoolSize = maxPoolSize = 32`, `queueCapacity = 0`
(SynchronousQueue). 상한을 넘긴 요청은 대기하지 않고 즉시 거부된다. 유휴 스레드는
`allowCoreThreadTimeOut` + `keepAliveSeconds = 60`으로 회수한다.

## 대안

- **공용 스레드풀 공유** — 장시간 점유가 heartbeat와 섞여 굶주림이 생긴다. 이것이 분리의 이유 자체다.
- **큐를 두고 대기시키기** — 스트림은 반환되지 않으므로 큐에 들어간 요청은 앞이 끝날 때까지 무한정
  기다린다. 대기라기보다 방치다.

## 감수한 것

- 33번째 스트림은 에러다. 과부하가 지연이 아니라 눈에 보이는 실패로 나타나는 것은 의도한 값이지만,
  값을 치르는 쪽은 사용자다.
- 32는 상정값이다. 이 결정 시점에 동시 스트림 수를 잰 기록이 없다.
- 분리가 하나로 끝나지 않았다. 중계 스레드가 32까지 차도 이미 열린 스트림의 keepalive는 나가야
  해서, 나중에 heartbeat 전용 스케줄러(`32/4`)를 또 갈라야 했다. 그 비율도 고정 추정치고 코드에
  `ponytail:` 주석으로 천장이 적혀 있다.
- 풀을 나눈 대가로 요청 맥락이 끊겼다. 중계 스레드에 MDC가 안 따라가서 장시간 요청 실패 로그에
  requestId가 안 붙었고, `TaskDecorator`를 직접 써서 손으로 옮겨야 했다.

## 이후

이 파일은 두 번 더 손댔다. APP-107(도구 승인 중계)에서 승인 이벤트 경로가 얹혔고, APP-206(로그 감량과
요청 맥락)에서 MDC 전파 `TaskDecorator`와 heartbeat 전용 스케줄러가 붙었다. 전용 풀이라는 결정은
그대로 살아 있고, 늘어난 것은 그 풀에 딸린 부속이다.

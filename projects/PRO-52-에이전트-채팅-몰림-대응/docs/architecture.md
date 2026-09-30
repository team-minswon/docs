# 구조 — 자리 확인과 프레임 쓰기 경로

> 답하는 질문: 접수 전에 자리를 어떻게 확인하고, 답 프레임이 ai 에서 브라우저까지 어떻게 가나. 바뀌는 부분만 다룬다.

## 접수

```mermaid
sequenceDiagram
    participant W as web
    participant S as server
    participant A1 as ai 태스크 A
    participant A2 as ai 태스크 B
    W->>S: POST /v1/agent-chats/{id}/messages
    S->>A1: POST /internal/v1/agent-chats/{id}/messages
    A1-->>S: 429 CAPACITY + Retry-After (자리 40 참)
    S->>A2: 한 번 더
    A2-->>S: 202
    S-->>W: 202
    Note over S,A2: 둘 다 429 면 202 전에 503 AGENT_CHAT_AI_BUSY + Retry-After
```

- ai 는 접수 전에 `admit()` 으로 자리를 잡는다. 최대 0.3초(`admission_wait`) 기다려도 없으면 429 `CAPACITY`. 자리는 턴이 끝나면 돌려준다.
- server 는 429 를 받으면 다른 태스크로 **한 번** 다시 보낸다. `503 DRAINING`(내려가는 중)도 같다. 그래도 없으면 202 이전에 503.
- 「자리 없음」은 서킷브레이커에서 실패로 세지 않는다. 429 는 정상적인 거절이다(Service Connect 이상치 제거가 5xx 를 세므로 ai→server 방향은 429 로 답한다).

## 프레임 쓰기

| 단계 | 지금 | 목표 |
|---|---|---|
| 청크 | 토큰마다 XADD | 0.1초 단위로 묶어 한 프레임 |
| 왕복 | 취소 키 확인 + XADD + EXPIRE 세 번 | Lua 한 번(취소 키 확인 → XADD → EXPIRE) |
| 종결 프레임 | 실패하면 그대로 소실 | 0.5·1·2초 재시도 |
| Valkey 연결 | 풀 상한 없음 | BlockingConnectionPool 상한 50, 대기 5초 |
| Langfuse 토큰 콜백 | 워커 스레드 | 이벤트 루프 위 |

## server 스레드

- SSE 구독: `SimpleAsyncTaskExecutor` 가상 스레드, 동시 구독 상한 512(초과 시 503, 기존 동작).
- STOMP 수신: 기본 풀 대신 가상 스레드 실행기. connect·stop 에 동시성 상한(세마포어)은 걸지 않는다 — 재연결 SLO(≤3초) 경로에 잰 적 없는 상한을 두지 않는다. 필요해지면 후속으로 정한다.

## SQS 를 다시 볼 조건

태스크가 셋을 넘어 헛거절(전체에 자리가 남는데 503)이 5분 창 1% 를 넘을 때, 전체 자리가 20 을 넘어 짧은 공용 줄이 1초 안에 들어올 때, 채팅이 「맡겨 두고 나중에 받는」 일로 바뀔 때.

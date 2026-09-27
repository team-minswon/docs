# 끊김 사다리 — 시간과 상태

> 답하는 질문: 끊긴 뒤 몇 초에 브라우저·server·화면이 무엇을 하나. 값의 정본은 코드이고, 이유는 [결정](결정.md)에 있다.

## 녹음자 탭의 상태

```mermaid
stateDiagram-v2
    [*] --> recording: 시작 · connected
    recording --> reconnecting: 소켓 닫힘 · 무수신 20초 · reattach 수신
    recording --> recording_slow: 영수증 10초 없음 (붙은 채)
    recording_slow --> recording: ack
    reconnecting --> recording: connected (창 안)
    reconnecting --> stopped_by_drop: 알아챈 뒤 30초
    recording --> finishing: 사용자 [녹음 멈추기]
    reconnecting --> finishing: 사용자 [녹음 멈추기] (창 안에서 붙으면 올린 뒤 stop)
    finishing --> done: completed (최대 25초)
    finishing --> reconnecting: reattach STORE_INCOMPLETE
    stopped_by_drop --> [*]: [다시 녹음] = 새 세션
    done --> [*]
```

`reconnecting` 에서 offline 이벤트는 시계와 화면만 켜고, online 이벤트는 기다리던 재부착을 곧바로 시도한다(D-24).

## 시간 사다리

| 끊긴 뒤 | 브라우저 | 화면 | server |
|---|---|---|---|
| 0초 | close 면 곧바로 알고 0.5초 뒤 재부착. 드레인의 reattach 는 곧바로(`delayMs=0`), 저장 미완·버퍼 가득은 0~3초 뒤. 조용한 먹통은 아직 모름 | 없음 | 소켓이 닫혔으면 detach: S3 flush 와 업체 finish(3초) 병렬 |
| 0~5초 | [0.5, min(5, 0.5·2ⁿ)]초 지터로 재시도 | 없음 | 새 부착이 epoch+1 로 곧바로 이김 |
| 5초 | 계속 | 노랑 | — |
| 영수증 10초 없음 | 아직 붙은 줄 앎 | 같은 노랑 | — |
| 20초 | 무수신 → 재부착 시작(조용한 먹통을 여기서 앎) | 〃 | — |
| 30~43초 | — | — | 조용한 끊김이면 이때 앎(STOMP 읽기 한도 10초 × 3) |
| server 가 안 뒤 10~15초 | — | — | 리스가 식음 → 다른 참가자가 회의를 끝낼 수 있음 |
| **알아챈 뒤 30초** | 포기. 캡처를 끄고 메모리 소리를 버림 | 「연결이 끊겨 녹음을 멈췄어요 · [다시 녹음]」 한 번 | — |
| server 가 안 뒤 약 1:10~1:45 | — | — | 워치독이 닫음(abandon-after 60초). 회의 PAUSED, 봉인 TRUNCATED. 이때까지 다른 참가자의 새 녹음은 409 |
| 복구(창 안) | 같은 세션에 붙음. 밀린 소리를 올림(창에 묶이지 않음) | 「밀린 소리 올리는 중」 | 가장 새 3초부터 전사. 그 앞은 전사 공백 줄 |

## 원인별 한 줄

| 원인 | 누가 먼저 아나 | 결과 |
|---|---|---|
| 배포(ECS 드레인) | server(ECS 제어면 DescribeTasks, D-27) | flush 뒤 reattach. 드레인 중 조각은 옛 갈래가 듣는다(D-12) |
| SIGTERM(LB 가 먼저 안 뺌) | server(컨텍스트 종료) | 배포와 같은 경로 |
| 급사 | 브라우저(FIN) | 다른 태스크로 재부착. 쓰던 발화 하나 유실 |
| 망 전환 | 브라우저(close) | 0.5초 뒤 재부착 |
| 와이파이 먹통 | 브라우저(무수신 20초 또는 offline) | 창 안이면 이어짐, 밖이면 멈춤 |
| Soniox 먹통·다운 | server(응답 감시 15초·에러) | 녹음은 계속, 전사 공백 줄, 약 5~20초에 알림 |
| DB 페일오버 | — | 녹음 경로에 DB 없음. 발화는 줄(최대 200)에 두었다가 복구 뒤 저장 |
| 탭 닫힘 | server(detach) | 녹음 끝. 영수증 전 약 5~6초 유실. 다시 열면 새 녹음(D-16 으로 409 없음) |
| 녹음자 끊긴 채 남이 회의 종료 | — | 리스가 식은 뒤 허용. 녹음자 재부착은 거절, 「못 올린 N초」 표시 |

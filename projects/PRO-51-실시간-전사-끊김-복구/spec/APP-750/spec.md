# 배포 때 노트 토픽·채팅 스트림을 먼저 흩어 닫고 곧바로 다시 붙기

> 배포로 끊기는 노트 토픽과 채팅 SSE 가 거짓 표시(「응답이 중간에 끊겼습니다」)나 표시 없는 멈춤 없이 새 태스크로 다시 붙는다. server 는 ALB 가 끊기 전에 먼저 흩어 닫는다.

- 이슈: [APP-750](https://linear.app/minswon/issue/APP-750)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-web · heymoa-server
- 계약 변경: 없음(프레임·헤더를 더하지 않는다)
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml`(노트 토픽) · `contracts/agent-chat-flow.md`(채팅 SSE). 기준은 [slo.md](../../docs/slo.md) 노트 화면 T1·T2·A2, 채팅 N3·S2. 드레인 신호는 [D-27](../../docs/결정.md#d-27)
- 읽은 문서: docs `origin/main`, 분석 원본 「노트 토픽과 채팅 SSE」 아티팩트 v3

## 문제

ECS 롤링은 STOPPED → 11~32초 뒤 ALB draining → +60초 ALB 가 남은 연결을 끊음 → +76초 SIGTERM 순서다. 녹음 소켓은 이미 server 가 먼저 옮긴다(D-27·APP-728). 남은 둘은 ALB 가 한순간에 끊는다.

| 무엇 | 사실(코드 확인) | 깨는 기준 |
|---|---|---|
| 채팅 `use-chat-stream.ts` | `backoff` 는 `visibility`·`online` 일 때만 0 으로 돌아가고 재연결 성공에는 안 돌아간다. 시간표 6칸이라 누적 7번째 끊김에서 살아 있는 턴을 `gaveUp` 으로 포기한다. 그 뒤 reconcile 은 턴마다 한 번이라 도는 턴이 「끊겼습니다」로 남는다 | N3 |
| 채팅 재연결 | 끝 프레임 없이 깨끗하게 끝나도 첫 칸 1초를 기다린다 | (체감) |
| 노트 토픽 `note-topic-client.ts` | `beforeConnect` 가 없어 만료 토큰(30분)이면 조용히 무한 재시도. 못 붙는 동안 60초 안전 재조회도 멈춘다(`onWebSocketClose` 에서 끔) | T2 |
| 노트 토픽 재연결 | 500ms→30초 지수, 지터 없음. 재연결마다 GET 셋(노트·전사 전체·제안)을 캐시 없이 | A2(규모) |
| server | `TranscriptionDrainScheduler.leftLoadBalancer()` 가 ELB 조회 예외·실제 draining·`ALB_WAIT` 경과 셋에 모두 `true` | 「실제 확인 때만」 조건을 못 쓴다 |

운영 실측: 09-29 13:17 KST 배포 전후 15분 동안 채팅 SSE 요청 0건 — 규모 기준으로 판정한다.

## 설계

**web · 채팅**
- 한 연결에서 커서가 움직였을 때만 `backoff = 0`. 하트비트만으로는 되돌리지 않는다(하트비트 뒤 끊기는 장애에서 1초 재시도가 끝없이 돈다).
- 끝 프레임 없이 깨끗하게 끝났고(`frames()` 가 `done`, `failure === null`) phase 가 `streaming` 이며 그 연결에서 커서가 움직였으면 0~250ms 지터만 두고 곧바로 다시 붙는다. 그 밖은 기존 시간표 + 0~500ms 지터.
- 무한 반복 없음: server 가 받자마자 닫는 경우(Redis 실패 `complete()`, 끝난 턴 `closeIfSettled`)는 커서가 안 움직여 시간표로 넘어간다. 조용한 턴(토큰 없음)에서 닫히면 1초 + 한 칸을 쓴다 — 받는 한계.
- 지연·난수는 주입한다.

**web · 노트 토픽**
- `beforeConnect`: 직전 시도가 실패했을 때만 `refreshAuthOnce()`. 예외는 삼킨다(stompjs 가 await 중 던지면 재연결 루프가 멈춘다).
- 30초 넘게 못 붙으면 「다시 연결하는 중」 표시(녹음 알림 D-03 과 같은 창).
- `discardWebsocketOnCommFailure: true`.
- 재연결 직후 catch-up 과 틈 감지 재조회를 한 타이머로 묶어 0~3초 난수 뒤 한 번. 구독은 곧바로.

**server · 선제 닫기**
- `leftLoadBalancer()` 의 반환을 셋(확인됨 · 조회 실패 · 시한 넘김)으로 나눈다. 녹음 드레인은 지금처럼 셋 다에서 옮긴다. 선제 닫기는 **확인됨** 에서만.
- 노트 토픽: `NoteSubscriptionRegistry` 에 있는 세션만 각자 0~10초 균등 난수 뒤 `TranscriptionSocketRegistry.close(id)`(GOING_AWAY). 녹음 소켓은 `/topic/notes` 를 구독하지 않아 구독 목록으로 정확히 갈린다.
- 채팅: `AgentChatStreamPump` 루프 안에서 펌프 스레드 자신이 제 난수 기한(0~10초)에 `complete()` 한다(끝 프레임 없이). 다른 스레드가 닫으면 send 와 경합한다. 대비책: `ContextClosedEvent` 에서 아직 안 닫은 스트림은 0~2초 창으로 같은 일.
- 난수·시계는 주입해 시험에서 고정한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 브라우저에 맡기고 server 는 안 닫는다 | ALB 가 60초에 한순간 끊어 모두 같은 0.5초에 다시 붙는다. SLO 로 판정할 SLI 에 안 잡히는 부하 위험이라 SLO 를 근거로 빼지 않는다 |
| 전용 `reconnect` SSE 이벤트 | 옛 web 이 모르는 프레임을 처리하는지 계약을 넓혀야 한다. 깨끗한 종료 + 커서 규칙으로 같은 효과 |
| draining 전(desiredStatus)에 닫기 | 다시 붙는 연결이 같은 태스크로 튕긴다(D-27 실측) |
| 증분 API `GET /transcript/segments?afterSequence` 로 catch-up 대체 | 화자 재지정·삭제·공백·세션을 못 담는다 |

## 범위 밖

- web 비콘(A1 구독 가동률 측정)
- 채팅 조용한 턴의 곧바로 재연결

## 실패와 되돌리기

- 감지: server 「노트 구독 선제 종료」·「채팅 스트림 선제 종료」 줄(개수), web 콘솔 구조화 줄. 선제 닫기가 너무 이르면 새 태스크 대신 같은 태스크로 튕기는 재연결이 보인다.
- 되돌리기: web·server 각각 되돌리면 끝. 스키마·계약 없음.

## 열린 질문

없습니다

## 성공 기준

- [ ] web 시험(먼저 빨강): 커서가 움직인 연결 뒤 칸이 처음으로 · 하트비트만 받고 끊기면 칸이 는다 · 진행한 연결이 깨끗이 끝나면 250ms 안에 다시 붙는다 · 진행 없이 깨끗이 끝나면 1초 시간표 · 실패한 다음 시도 전에만 토큰 갱신, 갱신이 던져도 재연결 계속 · 30초 넘게 못 붙으면 표시 · 재연결 뒤 catch-up 한 번
- [ ] server 시험(먼저 빨강): draining 확인 때 노트 구독 세션만 창 안에 닫고 녹음 소켓은 안 닫는다 · 조회 실패·시한 넘김이면 안 닫는다 · draining 이면 펌프가 기한 뒤 `complete()` 하고 끝 프레임은 안 보낸다
- [ ] 운영 롤링 배포 중 채팅 턴 하나와 노트 화면 둘을 걸어 두고: 턴이 끝까지 가거나 분류된 실패로 끝남, 노트 화면 재연결 뒤 GET 셋이 한 번씩, 새 태스크로 붙음

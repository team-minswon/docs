# 배포 때 노트 토픽·채팅 스트림을 먼저 흩어 닫고 곧바로 다시 붙기

> 배포로 끊기는 노트 토픽과 채팅 SSE 가 거짓 표시(「응답이 중간에 끊겼습니다」)나 표시 없는 멈춤 없이 새 태스크로 다시 붙는다. server 는 ALB 가 끊기 전에 먼저 흩어 닫는다.

- 이슈: [APP-750](https://linear.app/minswon/issue/APP-750)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-web · heymoa-server
- 계약 변경: 없음(프레임·헤더를 더하지 않는다)
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml`(노트 토픽) · `contracts/agent-chat-flow.md`(채팅 SSE). 기준은 [slo.md](../../docs/slo.md) 노트 화면 T1·T2·A2, 채팅 N3·S2. 드레인 신호는 [D-27](../../docs/결정.md#d-27)
- 읽은 문서: docs `origin/main`, 분석 원본 「노트 토픽과 채팅 SSE」 아티팩트 v3
- 구현: heymoa-server PR #296 (머지 `1ae9697e`) · heymoa-web `9e77e9a`(main)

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

- [x] web 시험(먼저 빨강): 커서가 움직인 연결 뒤 칸이 처음으로 · 하트비트만 받고 끊기면 칸이 는다 · 진행한 연결이 깨끗이 끝나면 250ms 안에 다시 붙는다 · 진행 없이 깨끗이 끝나면 1초 시간표 · 실패한 다음 시도 전에만 토큰 갱신, 갱신이 던져도 재연결 계속 · 30초 넘게 못 붙으면 표시 · 재연결 뒤 catch-up 한 번
- [x] server 시험(먼저 빨강): draining 확인 때 노트 구독 세션만 창 안에 닫고 녹음 소켓은 안 닫는다 · 조회 실패·시한 넘김이면 안 닫는다 · draining 이면 펌프가 기한 뒤 `complete()` 하고 끝 프레임은 안 보낸다
- [x] 운영 롤링 배포 중 채팅 턴 하나와 노트 화면 둘을 걸어 두고: 턴이 끝까지 가거나 분류된 실패로 끝남, 노트 화면 재연결 뒤 GET 셋이 한 번씩, 새 태스크로 붙음 — 09-29: 노트 화면 12개 판(16:40, 선제 종료 7·8 세션, 0.6초 만에 새 태스크로 재구독, 녹음 재부착 15번 최대 2.03초 튕김 0) · 채팅 81턴 판(17:33 선제 종료된 턴이 0.10초 뒤 커서로 재구독 → done, 실패 0). GET 셋 횟수는 60초 안전 재조회와 섞여 못 가름

## 구현 기록

- 운영 반영: web `9e77e9a` main·Vercel 2026-09-29 15:50 KST → server `1ae9697e` td:58 16:31 KST.
- 1차 판(16:23, 원고 12 녹음 중 롤링): 내려간 태스크가 옛 코드라 선제 닫기가 날 수 없는 판. 녹음 재부착 9번 최대 0.80초, 튕김 0, ERROR 0.
- 2차 판(16:40, 원고 4 · 쉼 없음 4 · 세 화자 겹침 4 녹음 중 force-new-deployment): 「노트 구독 선제 종료」 옛 태스크 둘에서 7 · 8 세션. 녹음 재부착 15번 최대 2.03초, 튕김 0. server·ai ERROR·WARN 0.
- 채팅 N3: APP-711 server 배포(17:28~17:36, 옛 태스크 td:58) 중 채팅 턴 12분 연속(81턴). 「채팅 스트림 선제 종료」 17:33:08.766, 그 턴은 첫 SSE 가 끝 프레임 없이 끝난 뒤 0.10초 만에 커서로 재구독해 done. 81턴 전부 done, 실패 0.
- 못 잰 것: 재연결 뒤 GET 셋 횟수(60초 안전 재조회와 섞임), 확정 지연.
- 곁에서 본 것: 16초 넘는 채팅 턴이 배포와 무관하게 16초에 `ERR_HTTP2_PROTOCOL_ERROR` 로 끊기고 1초 안에 커서로 이어졌다(81턴 중 13) → [APP-754](../../../_미분류/APP-754/spec.md).

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-750/배포할-때-채팅-답이-끊겼습니다로-잘못-멈추고-노트-화면은-알림-없이-멈춥니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 소켓은 <issue id="39483589-1d69-4d43-bee1-eb7ad8c034e0" href="https://linear.app/minswon/issue/APP-728/드레인-이음매-end-뒤-구간을-새-갈래가-s3-에서-다시-전사한다">APP-728</issue> 두 스트림 겹치기로 배포 때 공백이 0입니다. 배포 때 아직 그냥 끊기는 연결은 둘입니다.

* 노트 토픽: STOMP `/topic/notes/{id}`. `lib/notes/note-topic-client.ts` 가 녹음과 별도 소켓을 엽니다.
* 채팅 SSE: `/v1/agent-chats/{chatId}/turns/{turnId}/events`, `lib/chat/use-chat-stream.ts`.

ECS 롤링은 STOPPED → 11\~32초 뒤 ALB draining → +60초에 ALB 가 남은 연결을 끊음 → +76초 SIGTERM 순서입니다. 둘 다 스스로 다시 붙고, 다시 붙는 한 데이터 유실은 없습니다. 다만 아래 네 가지(web 셋 + server 선제 닫기)가 기준을 깨거나 규모에서 문제가 됩니다. 기준 코드는 server `264103b0`·web `e622da2` 입니다. 정본 분석은 「노트 토픽과 채팅 SSE」 아티팩트([https://claude.ai/artifact/11JocyekVPhJGiNoLTY6S9](<https://claude.ai/artifact/11JocyekVPhJGiNoLTY6S9>))이고, 아래 ①의 원인(`backoff` 를 `woken` 일 때만 0 으로 되돌림, 시간표 6칸)은 코드로 다시 확인했습니다.

## 기준 (2026-09-29 재정정 — SLA 는 바깥 약속이 없어 두지 않습니다)

처음 판정은 목표를 지금 값(1\~2초)을 보고 정했고 잴 수 없는 SLI 가 섞여 있었으며 채팅 포기를 S1 에 잘못 달았습니다. 다시 잡은 기준입니다.

* **노트 토픽** — 불변식 T1 확정 문장·제안을 조용히 잃지 않는다(지금 지킴) · **불변식 T2 멈춘 채 표시 없는 화면이 없다, 30초 넘게 못 붙으면 알림(지금 깸)** · SLO A1 노트를 연 시간 중 구독이 살아 있는 시간 ≥ 99.9%(30일, web 비콘이 없어 지금은 잴 수 없음) · SLO A2 `GET /v1/notes/{id}/transcript` p99 ≤ 1초, 배포 창 포함(server 히스토그램으로 잴 수 있음)
* **채팅 SSE** — **불변식 N3 거짓 표시가 없다(지금 깸)**: 포기(`gaveUp`) 뒤 `use-chat-turn.ts` 의 reconcile 은 턴마다 한 번만 기록을 읽어서, 그때 턴이 아직 돌고 있으면 화면이 「응답이 중간에 끊겼습니다」로 남고 다시 읽지 않습니다. SLO S2 배포 때 턴이 끝까지 가거나 20초 안에 분류된 실패로 끝난다(지금 지킴). 포기 판정은 server 가 세는 턴 결과(S1)에 들어가지 않으므로 S1 이 아니라 N3 위반입니다.

## 하는 것

- [ ] **채팅 (N3, 우선 ①)**: `use-chat-stream.ts` 의 `backoff` 는 재연결에 성공해도 0 으로 돌아가지 않고 `visibility`·`online` 때만 0 이 됩니다. 시간표가 6칸이라 누적 7번째 끊김에서 살아 있는 턴을 「응답이 중간에 끊겼습니다」(`gaveUp`)로 포기합니다. 한 번의 연결에서 **커서가 움직였을 때만** `backoff = 0` 으로 되돌리고, 대기에 0\~500ms 지터를 더합니다. 하트비트만으로는 되돌리지 않습니다(하트비트 뒤 끊기는 장애에서 1초 재시도가 끝없이 돕니다).
  * **깨끗하게 끝났고 커서가 움직였으면 곧바로 다시 붙는다.** 조건: 끝 프레임 없이 끝났고(`failure === null` — `lib/api/sse.ts` `frames()` 는 `reader.read()` 가 `done` 이면 정상 종료, ALB 끊김·네트워크 끊김은 read 가 던져 `failure` 에 들어감) phase 가 `streaming` 이며 그 연결에서 커서가 움직였을 때. 동작: 대기를 0\~250ms 지터만 두고 다시 붙고 `backoff` 는 0. 그 밖의 경우는 지금 시간표(1초부터)에 0\~500ms 지터. 지금은 끝 프레임 없는 종료도 첫 칸 1000ms 를 기다려 사용자가 약 1.2초 멈춤을 봅니다(곧바로 붙으면 약 0.2\~0.3초). server 가 드레인으로 먼저 닫는 경우 ALB 가 빠지는 태스크로 보내지 않아 1초가 필요 없습니다. 무한 반복은 없습니다: server 가 받자마자 닫는 경우(Redis 실패 `complete()`, 끝난 턴 `closeIfSettled`)는 커서가 안 움직이므로 시간표로 넘어가고 곧바로 재연결은 연속 최대 한 번입니다. 조용한 턴(LLM 생각 중, 토큰 없음)에서 닫힌 경우는 커서가 안 움직여 1초 + 칸 하나를 쓰며 받는 한계로 둡니다(전용 reconnect 이벤트는 만들지 않습니다). 30분 에미터 상한으로 server 가 닫는 경우도 깨끗한 종료라 곧바로 이어 붙습니다. 시험(먼저 빨간 것, `use-chat-stream.test.ts`): 「진행한 연결이 깨끗하게 끝나면 250ms 안에 다시 붙는다」 · 「진행 없이 깨끗하게 끝나면 1초 시간표를 탄다」 · 「오류로 끊기면 진행이 있었어도 1초 시간표(+지터)」.
- [ ] **노트 토픽 (T2, 우선 ②)**: `note-topic-client.ts` 에 `beforeConnect` 가 없어 만료 토큰(30분)이면 조용히 무한 재시도합니다. 직전 시도가 실패했을 때만 `refreshAuthOnce()` 를 부르고 예외는 반드시 삼킵니다(stompjs 가 `beforeConnect` 를 await 하다 던지면 재연결 루프가 멈춥니다). 못 붙는 동안에는 60초 안전 재조회도 멈춰 있어서(타이머는 연결·구독 중에만 돌고 `onWebSocketClose` 에서 꺼짐, `note-topic-client.ts:96-101`) 사용자에게 알릴 수단이 없습니다. 30초 넘게 못 붙으면 「다시 연결하는 중」을 표시합니다. `discardWebsocketOnCommFailure: true` 를 켭니다(녹음 소켓은 이미 켬).
- [ ] **server 선제 닫기 (heymoa-server, 우선 ③)**: `TranscriptionDrainScheduler` 가 ALB draining 을 **실제로 확인했을 때만** 닫습니다. 40초 시한이 지났거나 ELB 조회에 실패해 `leftLoadBalancer()` 가 참이 된 경우는 닫지 않고 ALB 에 맡깁니다. 노트: `NoteSubscriptionRegistry` 에 있는 세션만 0\~10초 균등 난수 뒤 `TranscriptionSocketRegistry.close(id)`(GOING_AWAY)로 닫습니다 — 녹음 소켓은 `/topic/notes` 를 구독하지 않아 구독 목록으로 정확히 갈리고 「부착 전 녹음 소켓 오판」 경합이 없습니다. 지금 이 레지스트리는 `NoteTopicSubscriptionInterceptor` 의 private 필드라 세션 id 접근자가 필요합니다. **또** `TranscriptionDrainScheduler.leftLoadBalancer()` **는 Boolean 하나로 세 경우(ELB 조회 예외 · 실제로 빠짐 ·** `ALB_WAIT` **40초 경과)에 모두 true 를 돌려주므로(코드 확인함, 62\~71행), 「실제 확인 때만」 조건을 쓰려면 반환을 셋으로 나눠야 합니다**(예: 확인됨 / 조회 실패 / 시한 넘김, 또는 확인 여부를 따로 기록). 채팅: `AgentChatStreamPump` 루프 안에서 **펌프 스레드 자신이** 제 난수 기한에 `complete()` 합니다(끝 프레임 없이, 다른 스레드가 닫으면 send 와 경합). 대비책으로 `ContextClosedEvent` 에서 아직 안 닫았으면 0\~2초 창으로 같은 일을 합니다. 시험을 먼저 씁니다: 「draining 확인 때 노트 구독 세션만 창 안에 닫고 녹음 소켓은 안 닫는다」 · 「40초 시한·조회 실패로 참이 되면 안 닫는다」 · 「draining 이면 펌프가 기한 뒤 complete() 하고 끝 프레임은 안 보낸다」. 저장소당 PR 하나 규칙을 따릅니다.
- [ ] **노트 토픽 (규모 대비, A2)**: 재연결마다 GET 셋(노트·전사 전체·제안)을 캐시 없이 부르고 재연결 간격은 500ms 에서 30초까지 지수로 늘지만(`note-topic-client.ts:36-47`, 연결에 성공하면 500ms 로 돌아감) 지터가 없어, 배포 때 끊긴 시청자가 같은 0.5초에 함께 다시 붙습니다. 재연결 직후 catch-up 과 틈 감지 재조회(500ms)를 한 타이머로 묶어 0\~3초 난수 뒤 한 번만 부릅니다. 구독은 곧바로 합니다.

## 안 하는 것

* 증분 API `GET /transcript/segments?afterSequence` 로 전체 catch-up 을 대체하는 안: 화자 재지정·삭제·공백·세션을 못 담습니다(`GetTranscriptSegmentsAfterService` 주석).

## 완료 기준

- [ ] 시험을 먼저 쓰고 빨간 것을 확인합니다: use-chat-stream 「커서가 움직인 연결 뒤엔 칸이 처음으로」·「하트비트만 받고 끊기면 칸이 계속 는다」 / note-realtime-provider 「재연결 뒤 catch-up 이 한 번만, 지정한 지연 뒤」 / note-topic-client 「실패한 다음 시도 전에만 갱신하고 갱신이 던져도 재연결은 계속」·「30초 넘게 못 붙으면 표시」
- [ ] 시계에 고정한 시험을 쓰지 않습니다(지연·타이머는 주입)
- [ ] 배포 뒤 확인: 배포 롤링 중 채팅 턴 하나와 노트 화면을 걸어 두고 7번 이상 끊어도 턴이 살아 있는지, 재연결 직후 GET 셋이 한 번씩만 나가는지

---

* web 은 remote PR 없이 로컬 squash 로 dev·main 에 올립니다
* 운영 실측: 09-29 13:17 KST 배포 전후 15분 동안 이 라우트 요청이 0건이라 규모 기준으로 판정했습니다
* 원본 분석: 「(09/28) WS/SSE Drain」 세션 아티팩트 v3, codex 적대 검토(gpt-6-sol)
```

### Linear 댓글 원문

#### 댓글 893acd98-050b-4d96-85f5-6c97062793e4

```json
{
  "id": "893acd98-050b-4d96-85f5-6c97062793e4",
  "attachments": [],
  "createdAt": "2026-09-29T08:37:19.792Z",
  "updatedAt": "2026-09-29T08:37:19.756Z",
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
채팅 N3 운영 통과 — 판정 끝 (2026-09-29)

- 711 server 배포(17:28~17:36 KST, 옛 태스크 td:58 = 750 코드) 중 `운영검증/chatloop.mjs` 로 채팅 턴을 12분 연속(81턴)
- server 「채팅 스트림 선제 종료: chatId=0RRVPZVHBN0ZZ, turnId=0RRVS71C7CS17」 17:33:08.766
- 그 턴(chatloop #63): 첫 SSE 가 17:33:08.694 에 끝 프레임 없이 끝남 → **0.10초 뒤** `after=1790670788496-0` 로 재구독 → done(답 658자). spec 의 「진행한 연결이 깨끗이 끝나면 250ms 안에」 통과
- 81턴 전부 done, 실패 0 — 「응답이 중간에 끊겼습니다」 0
- 노트 화면(T2)은 앞 댓글의 16:40 판에서 통과. 이로써 spec 성공 기준 셋 모두 운영에서 확인
- 따로 남는 관찰: 16초 넘는 턴은 배포와 무관하게 약 16초에 `ERR_HTTP2_PROTOCOL_ERROR` 로 끊기고 1초 안에 커서로 이어진다(81턴 중 13). 이슈로 만들지는 사용자 판단
```

#### 댓글 a5ab04f2-dd7f-44d1-b36a-2ae50a950bc2

```json
{
  "id": "a5ab04f2-dd7f-44d1-b36a-2ae50a950bc2",
  "attachments": [],
  "createdAt": "2026-09-29T08:15:18.098Z",
  "updatedAt": "2026-09-29T08:15:18.068Z",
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
운영 판정 — 노트 화면 통과, 채팅은 다음 배포에서 (2026-09-29)

- web `9e77e9a` main·Vercel 15:50 KST → server `1ae9697e`(#296) td:58 16:31
- 1차(16:23, 원고 12 녹음 중 롤링): 내려간 쪽이 옛 코드라 선제 닫기가 날 수 없는 판. 녹음 재부착 9번 최대 0.80초, 튕김 0, ERROR 0
- 2차(16:40, 원고 4 · 쉼 없음 4 · 세 화자 겹침 4 녹음 중 force-new-deployment — 새 코드 태스크를 내림):
  - 「노트 구독 선제 종료」 옛 태스크 둘에서 7 · 8 세션(16:44:23 · 16:44:47, ALB draining 확인 뒤)
  - 예: c10 노트 소켓이 선제 종료 7초 뒤 닫히고 0.6초 만에 새 소켓 CONNECTED·재구독
  - 녹음 재부착 15번 최대 2.03초, 튕김 0 — 녹음 소켓은 노트 선제 닫기에 안 걸림
  - ERROR·WARN 0 (server·ai)
  - 채팅 스트림은 열린 것이 없어 count=0 → N3 는 운영에서 아직 못 봄. 711 server 배포 때 채팅 턴 반복 스크립트(`운영검증/chatloop.mjs`)를 걸어 본다
- 못 잰 것: 재연결 뒤 GET 셋이 한 번씩인지(60초 안전 재조회와 섞임), 확정 지연(노트 재사용으로 시간 축 밀림)
- 관찰(배포 무관): 16초 넘는 채팅 턴은 매번 시작 약 16초 뒤 SSE 가 `net::ERR_HTTP2_PROTOCOL_ERROR` 로 끊기고 약 1초 뒤 `after` 커서로 다시 붙어 done 으로 끝난다(chatloop 1분 판 5턴 중 3). 원인 미조사
- 기록 `실시간-전사-장애복구/운영검증/기록/20260929-APP-750-배포중12/`, `보고서/겹치기.html` §6
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-750",
  "uuid": "a5f849af-8504-4e46-a64b-c06948693021",
  "title": "배포할 때 채팅 답이 「끊겼습니다」로 잘못 멈추고, 노트 화면은 알림 없이 멈춥니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-750/배포할-때-채팅-답이-끊겼습니다로-잘못-멈추고-노트-화면은-알림-없이-멈춥니다",
  "gitBranchName": "feature/app-750-배포할-때-채팅-답이-「끊겼습니다」로-잘못-멈추고-노트",
  "createdAt": "2026-09-29T05:49:58.519Z",
  "updatedAt": "2026-10-03T08:45:10.850Z",
  "archivedAt": null,
  "completedAt": "2026-09-29T07:15:12.192Z",
  "startedAt": "2026-09-29T05:56:57.318Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement",
    "heymoa-server"
  ],
  "attachments": [
    {
      "id": "c0c162c5-77f6-4899-8445-6ba7ce75ecfb",
      "title": "[APP-750] 배포 때 노트 토픽·채팅 스트림을 먼저 흩어 닫고 곧바로 다시 붙기 spec",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/119"
    },
    {
      "id": "a1aecf91-f7e3-4cde-b022-042fa6110b76",
      "title": "[APP-750] ALB draining 확인 뒤 노트 토픽·채팅 SSE 를 먼저 흩어 닫기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/296"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-09-29T05:49:58.519Z",
      "endedAt": "2026-09-29T05:56:57.335Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-29T05:56:57.335Z",
      "endedAt": "2026-09-29T07:15:12.213Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-29T07:15:12.213Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-51] 실시간 전사 끊김 복구",
  "projectId": "d5337018-d012-43bc-b9a3-759da3562b7e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-858",
        "title": "배포로 멈춘 채팅 답에 「다시 보내 주세요」 문구 — SERVICE_RESTARTING 실패 코드 계약 · 생성 타입 · 화면 문구"
      },
      {
        "id": "APP-857",
        "title": "AI 가 알린 「서비스 재시작」 실패를 server 가 구분해 정산 — SERVICE_RESTARTING 코드 · error 코드 파싱 · 읽기 폴백"
      }
    ],
    "duplicateOf": null
  }
}
```

# 채팅 턴 관측 지표

> 채팅 턴의 첫 내용·첫 본문·종결 공백 시각, 실행 중 턴 수, 정산 코드·주체, 워치독 생존, SSE 재접속을 server 지표로 볼 수 있게 한다.

- 이슈: [APP-879](https://linear.app/minswon/issue/APP-879)
- 프로젝트: 없음 (Linear 프로젝트 미지정이라 `_미분류`에 둔다)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 (Micrometer 지표만 늘고 REST·WebSocket 계약은 그대로다)
- 근거 계약·ADR: 없음. 프레임 이름은 server 코드의 `AgentChatEventNames`가 정한다
- 읽은 문서: docs `origin/main @ 31e804e`, 설계 검토 자료 `p2-chat-metrics.md` §8, `rev2-slo-package.md` 의 채팅 S2′·S5a·S5b·S5c 행

## 문제

채팅 SLO 개정은 S5a(첫 내용 반응)·S5b(첫 본문)·S5c(마지막 내용 프레임→종결 공백)를 나누고, S2 는 숫자 목표 대신 불변식·알람으로 낮춘다. 이 값들을 읽을 지표가 server 에 없다.

- `agentchat.turn.start_delay` 는 턴 행이 선 때부터 ai 의 첫 프레임까지만 잰다. 그 뒤의 검색 연결 대기와 CPU 대기는 안 잡힌다. 시험에서 첫 프레임까지 p95 와 첫 글자까지 p95 는 크게 달랐다(검토 자료 기준, 이 spec 이 다시 재지 않았다).
- 실행 중인 턴 수 게이지가 server 에 없다. SSE 구독 수(`agentchat.stream.active`)는 턴 수가 아니다.
- `agentchat.relay.finished` 는 `outcome`·`traffic` 만 가진다. `outcome=failed` 안에 `TURN_TIMEOUT` 과 `INTERNAL_ERROR` 등이 섞이고, 펌프·워치독·중지 중 누가 굳혔는지 가르지 못한다.
- 워치독(`FailStaleAgentChatTurnsService`)의 틱이 멈춰도 알 방법이 없다. `TURN_TIMEOUT`·`stream_unread` 정산은 로그에만 있다.
- SSE 재접속과 `after=` 사용 횟수가 없다.

사실 확인(코드):

- ai 는 고정 진행 줄을 `thinking_delta` 프레임으로 낸다(`heymoa-ai` `stream/events.py` 의 `_thinking`). 그래서 server 는 프레임 이름만으로 진행 줄을 내용에서 뺄 수 있고, 문구 집합을 알 필요가 없다.
- 정산(`SettleAgentChatTurnHandler.settle`)은 스트림 전체를 한 번 읽어(`readAll`) 파싱한 이벤트 목록을 이미 갖고 있고, 각 프레임의 시각은 entry id 에서 나온다(`StreamFrame.at`). 새 Valkey 호출 없이 시각을 잴 수 있다.
- 승인 대기 턴은 같은 턴 id 의 스트림을 승인 전후로 이어 쓴다. 정산이 승인 카드에서 한 번, 재개 후 종결에서 또 한 번 돈다.

## 설계

지표는 새 클래스 `AgentChatTurnMetrics`(`agentchat/infra`)에 둔다. 기존 `AgentChatMetrics` 는 `relay.finished` 라벨 확장만 고친다. 모든 시리즈는 0 으로 먼저 등록한다(APP-755 의 `increase()` 첫 표본 손실 대책과 같다).

### 내용 프레임의 정의

- 내용 프레임: 공백이 아닌 `delta` 를 가진 `token`, 또는 `tool_call_result`.
- 본문 프레임: 공백이 아닌 `delta` 를 가진 `token`.
- `thinking_delta`·`tool_call_start`·승인 프레임·`message_start` 는 내용이 아니다.
- 순수 함수(`TurnObservation`)로 파싱된 이벤트 목록에서 첫 내용·첫 본문·마지막 내용 시각을 뽑는다. 상태가 없어 DB 없이 시험한다.

### 정산에서 기록하는 시리즈

정산 트랜잭션 커밋 뒤(`afterCommit`)에 기록한다. 롤백된 정산이 세지 않게 하는 기존 규칙을 따른다.

| 시리즈 | 종류 | 라벨 | 값 |
|---|---|---|---|
| `agentchat.turn.first_content` | Timer(히스토그램) | `outcome`, `traffic` | 턴 행 생성 → 첫 내용 프레임 |
| `agentchat.turn.first_body` | Timer(히스토그램) | `outcome`, `traffic` | 턴 행 생성 → 첫 본문 프레임 |
| `agentchat.turn.terminal_gap` | Timer(히스토그램) | `outcome`, `traffic` | 마지막 내용 프레임 → 종결 시각 |
| `agentchat.turn.content_missed` | Counter | `kind`(`first_content`·`first_body`·`terminal_gap`), `outcome`, `traffic` | 해당 프레임이 없어 못 잰 턴 수 |

- 분모: 한 `outcome` 의 턴 수 = 그 outcome 의 Timer 개수 + `content_missed` 개수. 못 낸 턴과 취소된 턴이 분모에 들어간다. `relay.finished` 의 outcome 별 개수와도 맞아야 한다(승인 있는 턴 제외, 아래).
- 종결 시각: 꼬리가 종료 프레임(`message_end`·`error`)이면 그 프레임 시각. 워치독·중지·시작 실패처럼 server 가 강제로 굳힌 턴은 정산 시각. 이 둘을 가르는 이유는 S5c 가 「마지막 내용 이후 얼마나 조용했나」를 보기 때문이고, 워치독 정산이면 그 공백이 곧 5분 창이다.
- 히스토그램 버킷은 고정 SLO 버킷(초): 1·2·5·10·20·30·60·120·300. 이유: 목표 값을 아직 정하지 않았으므로 백분위 계산을 서버에서 하지 않고(`publishPercentiles` 안 씀) Prometheus 가 `histogram_quantile` 을 하게 한다. 상한 300 은 ai 의 턴 상한(280초)과 락 hold 를 덮는다. 값은 `AgentChatTurnMetrics` 의 상수가 정본이다.
- `outcome=waiting_approval` 정산과, 승인 카드가 한 번이라도 있었던 턴의 최종 정산은 위 네 시리즈에 기록하지 않는다. 사람이 승인을 기다린 시간이 첫 본문과 공백에 섞이면 S5b·S5c 가 거짓으로 길어진다. 이 턴들은 `relay.finished` 의 `waiting_approval` 과 그 뒤 outcome 으로만 보인다.

### 실행 중 턴 수 게이지

- `agentchat.turn.active` Gauge, 라벨 `status`(`in_progress`·`waiting_approval`).
- 값은 워치독 틱이 이미 읽는 `findAllLive()` 결과를 세어 매 틱 갱신한다. 새 쿼리가 없고 스크레이프마다 DB 를 치지 않는다.
- 인스턴스마다 같은 DB 를 보므로 값이 같다. 합이 아니라 `max()` 로 읽는다. 이 점을 지표 설명에 적는다.
- `traffic` 라벨은 넣지 않는다. 턴에서 워크스페이스를 찾으려면 턴마다 대화 조회가 필요해 1초 틱 비용이 늘기 때문이다.
- 워치독이 멈추면 이 게이지도 멈춘다. 이 의존은 워치독 생존 지표가 덮는다.

### `relay.finished` 라벨

- 기존 `outcome`·`traffic` 에 `code`(`TurnFailureCode` 이름, 실패가 아니면 `none`)와 `settler` 를 더한다.
- `settler` 값은 4개다: `pump`(SSE 펌프), `watchdog`(워치독이 종료 프레임을 정산했거나 타임아웃으로 굳힘), `stop`(사용자 중지), `send`(턴 시작 실패를 접수 쪽이 굳힘). 정산 주체는 `settle` 의 호출 지점이 정하므로 `SettleAgentChatTurnHandler.settle` 에 `Settler` 인자를 필수로 받는다. 기본값을 두지 않는다. 기본값이 있으면 새 호출자가 라벨을 안 정한 채 `pump` 로 센다.
- 이름 `agentchat.relay.finished` 는 대시보드가 보고 있어 바꾸지 않는다. 라벨 추가는 `sum by (outcome)` 질의를 깨지 않는다.
- 0 초기 등록은 `outcome`·`code` 의 의미 있는 조합만 한다(실패 코드는 `failed`·`upstream_error`·`service_restarting` 에만 붙는다). 모든 곱(outcome × code × settler × traffic)을 등록하지 않는다. 저카디널리티를 지키기 위해서다.
- `relay.duration` Timer 는 라벨을 늘리지 않는다. 이슈 범위가 아니다.

### 워치독 생존·건별 카운터

- `agentchat.watchdog.last_tick_seconds` Gauge: 마지막으로 틱이 끝난 시각(epoch 초). 한 턴의 실패는 틱을 죽이지 않으므로(기존 `runCatching`) 틱 끝에서 갱신한다. `findAllLive()` 가 던지면 갱신하지 않는다. 시작 직후 값은 기동 시각이다. 0 이면 알람 식 `time() - x` 가 기동 때마다 크게 나오기 때문이다.
- `agentchat.watchdog.timed_out` Counter, 라벨 `reason`(`no_progress`·`stream_unread`): `TURN_TIMEOUT` 으로 굳힌 건마다 1. 정산이 실제로 커밋된 건만 센다(진 쪽은 안 센다). 알람 규칙은 범위 밖이다.

### SSE 재접속

- `agentchat.stream.attach` Counter, 라벨 `cursor`(`none`·`after`·`last_event_id`).
- `after` 쿼리가 있으면 `after`, 없고 `Last-Event-ID` 헤더가 있으면 `last_event_id`(브라우저 자동 재접속), 둘 다 없으면 `none`. 컨트롤러가 이미 둘의 우선순위를 정하므로 같은 자리에서 센다.
- 접속 검증을 통과하고 펌프가 실제로 제출된 연결만 센다. 구독 한도로 거절된 연결은 세지 않는다.
- 한계: 새로고침 뒤 히스토리가 준 커서로 붙는 연결도 `after` 로 센다. 「네트워크 끊김 재접속」과 「이어받기」를 이 라벨만으로 가르지 못한다. 이번에는 사용 횟수만 본다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `start_delay` 를 첫 내용 프레임까지로 바꾸기 | 대시보드가 보는 기존 의미(첫 프레임까지, 시작 실패 감지)를 깬다. 새 시리즈를 더한다 |
| ai 쪽에서 첫 본문 시각을 재서 보고 | ai 지표는 별도 이슈이고, server 가 정산 때 이미 시각을 가졌다 |
| 진행 줄을 문구 집합으로 거르기 | ai 가 문구를 바꾸면 server 가 깨진다. 프레임 이름(`thinking_delta`)이 계약이다 |
| 활성 턴 수를 스크레이프 때 DB `COUNT` | 스크레이프 × 인스턴스 수만큼 쿼리가 늘고 풀을 쓴다. 워치독이 이미 읽는 목록을 쓴다 |
| 활성 턴 수를 인스턴스 로컬 메모리로 세기 | 턴을 시작한 인스턴스와 정산한 인스턴스가 다를 수 있어 어긋난다 |
| `relay.finished` 에 모든 조합 0 등록 | 곱이 수백 개다. 의미 있는 조합만 등록한다 |
| 승인 있는 턴도 첫 본문에 포함 | 사람의 승인 대기가 섞여 S5b 가 의미를 잃는다 |
| 서버에서 백분위(`publishPercentiles`) | 집계가 안 되고 목표 값이 아직 없다. 히스토그램 버킷으로 낸다 |

## 범위 밖

- 목표 값. 심은 뒤 분포를 보고 정한다.
- 알람 규칙과 대시보드.
- ai→server 하트비트와 락 변경(APP-882·883).
- ai 쪽 지표.
- 프레임 간 최대 간격, 종료 프레임→정산 지연(검토 자료 §8 #4·#5). 이 이슈의 완료 기준에 없다.
- 노트 토픽·전사 지표(APP-876·877).

## 실패와 되돌리기

- 지표 기록이 실패해도 정산을 죽이지 않는다. 기록은 `afterCommit` 안에서 일어나 DB 는 이미 굳었다. 기록 코드가 던지면 기존 `relay.finished` 도 같은 블록이라 같이 빠지므로, 새 기록을 `relay.finished` 뒤에 둔다.
- 시리즈가 늘어 Prometheus 부담이 생기면 라벨(`outcome`)을 줄인다. 라벨 추가라 되돌려도 데이터 손실이 없다.
- `settler` 라벨이 틀리게 붙는 위험(호출 지점 누락)은 인자를 필수로 받아 컴파일에서 잡는다.
- 활성 턴 게이지는 워치독이 멈추면 낡은 값이 남는다. 워치독 생존 시각으로 감지한다. 두 지표 모두 server 프로세스가 죽으면 같이 사라진다.
- 배포 순서 제약은 없다. 지표만 추가되고 외부 계약이 없다. 롤백은 이전 이미지로 돌리면 끝난다.

## 열린 질문

- [ ] `content_missed` 와 Timer 개수 합이 outcome 별 `relay.finished` 개수(승인 있는 턴 제외)와 일치하는지는 가짜 모델 시험으로 확인한다. 운영 분포는 심은 뒤에 본다.
- [ ] 히스토그램 버킷이 실제 분포에 맞는지. 심은 뒤 첫 분포를 보고 별도 이슈로 조정한다.

## 성공 기준

- [ ] 가짜 모델로 돌린 턴에서 `first_content`·`first_body`·`terminal_gap` 히스토그램에 값이 들어간다.
- [ ] `thinking_delta` 만 있는 턴은 `first_content`·`first_body` 가 아니라 `content_missed` 로 센다.
- [ ] 워치독이 굳힌 턴과 정상 종료 턴이 `relay.finished` 의 `settler`·`code` 로 구분된다.
- [ ] 워치독이 던지는 시험에서 `last_tick_seconds` 가 갱신되지 않고, 정상 틱에서는 갱신된다.
- [ ] `TURN_TIMEOUT` 정산과 `stream_unread` 정산이 `watchdog.timed_out` 에 건별로 센다.
- [ ] `after=`·`Last-Event-ID`·무커서 접속이 `stream.attach` 의 서로 다른 `cursor` 로 센다.
- [ ] 새 시리즈는 첫 정산 전에도 0 으로 보인다.
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- PR: [heymoa-server#343](https://github.com/team-minswon/heymoa-server/pull/343), dev `5c756102`(squash 병합, 2026-10-05).
- 된 것: 첫 내용 프레임·첫 본문·종결 공백 히스토그램, 실행 중 턴 수 게이지, `relay_finished` 의 실패 코드·정산 주체(`settler`: pump·watchdog·stop·send) 라벨, 워치독 생존 지표, SSE 재접속·`after=` 사용 카운터를 추가했다.
- 설계와 달라진 것: 승인 카드가 있었던 턴은 사람의 승인 대기가 섞여 첫 내용·첫 본문·공백 히스토그램에서 뺐다. 활성 턴 게이지에는 `traffic` 라벨을 넣지 않았다(턴마다 대화 조회가 필요해 1초 틱 비용이 는다). 히스토그램 버킷은 분포를 보기 전의 보수적 값이라 조정이 필요할 수 있다.
- 검증: dev(APP-874·875 포함) 위에 합친 조합의 `./gradlew spotlessCheck build`(시험·kover 포함)를 통과했다. `codex exec review` 는 돌리지 않았고, 운영에서 지표가 실제로 채워지는지는 배포 뒤 확인이 필요하다.
- 한계: `stream.attach` 의 `after` 는 새로고침 뒤 커서 이어받기와 명시적 재접속을 가르지 못한다.
- 만든 근거: 시험에서 첫 프레임까지 p95 6.8초 대 첫 글자까지 p95 17.4초로, 기존 `agentchat_turn_start_delay_seconds` 가 `message_start` 시각까지만 재서 검색 연결 대기·CPU 대기를 놓친다는 것이 이 지표를 만든 근거였다.

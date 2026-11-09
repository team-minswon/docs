# APP-1525 채팅 턴 취소 — 프로세스당 구독기 하나와 공통 확인

PRD: `../../prd.md` · 계약: `contracts/specs/asyncapi-server-ai.yml` 「취소」, 채널 `agentChatTurnCancel`

## 결정

1. **등록부.** `TurnRunService` 가 `turn_id → asyncio.Task` 맵을 가진다. `_run` 시작에 넣고 `finally` 에서 뺀다.
   같은 턴이 겹쳐 돌지 않는다(server 의 쓰기 소유권·실행 생존 키가 막는다)는 전제이고, 뺄 때 자기 태스크일 때만 뺀다.
2. **취소 경로 하나(`_stop`).** 드레인이 이미 끊었거나(`_cut`) 이미 취소 중(`cancelling()`)이거나 이미 멈추는 중
   (`_stopping`)이면 아무것도 안 한다. 아니면 `_stopping` 에 넣고, 경로(`notify`·`sweep`)와 본 시각·키 시각을
   기록하고 `cancel()` 한다. 두 경로가 겹쳐도 한 번만 끊긴다.
3. **`CancelledError` 분기.** 임대 상실이 먼저(지금과 같음), 다음이 「`_stop` 이 기록한 사용자 중지」면 삼키고
   `stopped_notify`/`stopped_sweep` 으로 끝낸다. 나머지(드레인·종료)는 지금처럼 올린다.
4. **구독기(프로세스당 하나).** 공용 풀과 **다른 연결**을 쓴다 — 공용 풀의 `socket_timeout`(5초)이면 조용한 채널에서
   읽기가 시간 초과로 끊긴다. `get_message(timeout=…)` 반복으로 받고, 끊기면 지수 백오프(상한 있음)로 다시 구독한다.
   본문을 못 읽거나 등록부에 없는 턴이면 버린다. 실패는 관측으로 센다.
5. **공통 확인 루프(프로세스당 하나).** 주기(설정값, 기본 3초)마다 등록부가 비어 있지 않으면 키들을 `MGET` 한 번으로
   읽어 값이 있는 턴을 `_stop(sweep)`. 조회 실패는 관측으로 세고 다음 주기에 다시 본다.
6. **수명.** 두 태스크는 앱 수명 주기에서 시작하고, 드레인이 끝난 뒤 멈춘다(드레인 중에도 중지는 닿아야 한다).
7. **관측.** 끝난 이유 `stopped_watch` 를 `stopped_notify`·`stopped_sweep` 둘로 가른다. `stop_lag`(감지→멈춤)는 그대로
   두고, 감지 지연 히스토그램 `heymoa.chat.turn.cancel_detect_lag{path}`(키 시각→감지)를 더한다. 키 값이 시각이
   아니면(옛 server 의 `1`) 감지 지연은 남기지 않는다. 조회 실패 카운터는 `cancel_watch_failure` 이름을 유지한다.

## 검증

- 단위: 알림으로 끊김 / 알림 없이 주기 확인으로 끊김 / 두 경로 중복 시 한 번 / 드레인이 먼저 끊은 턴 무시 /
  다른 프로세스 턴 알림 무시 / 구독 끊김 뒤 재구독 / 감지 지연 기록.
- 계약 대조: 채널 주소가 `agentChatTurnCancel.address` 와 같다.
- 통합(Valkey): 실제 `PUBLISH` 를 구독기가 받고, `MGET` 확인이 값을 돌려준다.

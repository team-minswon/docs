# 채팅 중지의 ai 측 생성 중단 시간과 실행 중 턴 수 관측

> 채팅 SLO 의 S4 를 「ai 가 중지 키를 본 때부터 생성이 멈춘 때까지」로 잴 수 있게 하고, ai 의 동시 턴 수를 입장 상한과 함께 볼 수 있게 한다.

- 이슈: [APP-880](https://linear.app/minswon/issue/APP-880)
- 프로젝트: 없음 (미분류)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음. 지표 이름과 라벨은 ai 가 소유한다.
- 읽은 문서: docs `origin/main @ 31e804e`

## 문제

사실만 적는다.

- 사용자가 중지하면 server 가 Valkey 의 취소 키를 쓴다. ai 는 도는 턴마다 `CANCEL_WATCH_SECONDS`
  간격으로 그 키를 보고(`TurnRunService._watch`), 보이면 턴 태스크를 취소한다. 소스 제너레이터가 닫히고
  락이 풀릴 때까지가 ai 의 「생성 중단」이다. 이 구간을 재는 지표가 없다. server 는 취소 플래그를 즉시
  바꾸므로 S4 는 server 쪽에서 항상 충족으로 보인다.
- ai 가 취소 키를 못 본 채 끝나는 길이 둘 있다. (a) 감시가 못 본 사이 프레임 쓰기가 취소 키 때문에
  거절되는 경우(`TurnStream.append` 가 거짓), (b) 키가 아예 안 닿아 턴 상한(`turn_timeout_seconds`)까지
  도는 경우. 둘 다 로그 한 줄뿐이고 지표가 없다.
- 도는 턴 수(`TurnRunService.running`)와 입장 상한(`capacity`)은 코드에는 있지만 지표로 안 나간다.
- 이 레포의 지표는 OpenTelemetry 계측이다(`infrastructure/observability/loop_lag.py`,
  `live_dispatch.py`). 애플리케이션 계층은 opentelemetry 를 import 하지 않고 보고만 넘긴다.

## 설계

**1. 포트와 구현.** `application/interfaces/turn_observer.py` 에 `TurnObserver` Protocol 을 둔다.
`TurnRunService` 는 선택 인자 `observer` 를 받는다(없으면 아무것도 안 한다). 구현은
`infrastructure/observability/chat_turns.py` 의 `ChatTurnObserver` 이고 `main.py` 가 잇는다.
지표 전용 파일이라 분석 쪽 코드와 겹치지 않는다.

**2. 시리즈.** 이름은 `heymoa.chat.turn.*` 로 하고 채팅 전용이다.

| 시리즈 | 종류 | 라벨 | 뜻 |
|---|---|---|---|
| `heymoa.chat.turn.stop_lag` | 히스토그램 (ms) | 없음 | 감시가 취소 키를 본 순간부터 턴 태스크가 취소로 풀려(소스 닫힘·락 해제) 끝난 순간까지 |
| `heymoa.chat.turn.end` | 카운터 | `reason` | 턴이 끝난 이유 |
| `heymoa.chat.turn.cancel_watch_failure` | 카운터 | 없음 | 취소 키 조회가 예외로 실패한 횟수 |
| `heymoa.chat.turn.running` | 게이지 | 없음 | `TurnRunService.running` |
| `heymoa.chat.turn.capacity` | 게이지 | 없음 | `TurnRunService.capacity`. 상한이 없으면 관측하지 않는다 |

`reason` 은 닫힌 집합이다: `completed` · `stopped_watch` · `stopped_write` · `failed` · `timeout` ·
`drain_cut`. 턴 id·채팅 id 같은 값은 라벨에 넣지 않는다.

**3. 「취소 키를 못 본 채 끝난 턴」의 정의(결정).** ai 는 키를 못 본 턴이 중지 대상이었는지 알 수 없다.
그래서 관측 가능한 두 신호로 센다. `stopped_write` 는 감시보다 쓰기가 먼저 중지를 안 경우이고,
`timeout` 은 상한까지 돈 경우다. `timeout` 은 느린 턴도 포함하므로 중지 키 쓰기 실패의 증거가 아니라
상한 도달 수다. 둘을 합쳐 「중지를 감시가 못 잡은 턴」이라 부르지 않고 따로 보게 한다. 더 보수적인
정의(중지 키 쓰기 실패를 server 가 알려 줘야 확정)는 server 쪽 이슈의 몫이다.

**4. 시작점의 한계(결정).** 시작점은 ai 가 키를 본 순간이다. server 가 키를 쓴 시각은 ai 가 모른다.
따라서 이 히스토그램은 감시 주기(최대 `CANCEL_WATCH_SECONDS`)만큼의 대기를 포함하지 않는다. SLI 를
「중지 요청에서 ai 의 생성 중단까지」로 정의하려면 server 가 키를 쓴 시각이 필요하다. 이번에 안 한다.
`stopped_write` 는 시작점이 없어 히스토그램에 값을 넣지 않는다.

**5. 버킷(결정).** 표본이 없어 값을 지어내지 않고 OpenTelemetry 기본 경계를 쓴다. ms 단위의 기본 경계는
0~10초를 서브초 해상도로 덮고, 중지 후 정리가 그 안에 끝난다는 것이 현재 코드(소스 닫기와 락 해제)의
기대다. 운영에서 값이 쌓인 뒤 분포가 치우치면 경계를 다시 잡는다.

**6. 0 먼저 등록(결정).** 카운터는 시작 때 모든 `reason` 에 0 을 더하고 `cancel_watch_failure` 에도
0 을 더한다. 게이지는 콜백이라 0 일 때도 값을 낸다. 히스토그램은 0 표본을 넣으면 분포를 왜곡하므로
미리 등록하지 않는다. 대신 `end{reason=stopped_watch}` 가 히스토그램 표본 수와 같아 0 기준선이
된다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `TurnRunService` 가 opentelemetry 를 직접 import | import-linter 계약상 application 은 infrastructure 를 모른다. 기존 관측자(`LiveDispatchObserver`)와 같은 포트 방식을 쓴다 |
| 중지 대기 시간에 취소 키 생성 시각(Valkey 값)을 써서 server 쓰기부터 재기 | 취소 키 형식·쓰기는 server 와 맞물린 계약이다. 이번 이슈는 ai 만 바꾼다 |
| 감시 주기를 줄여 지연 자체를 줄이기 | 이슈의 「안 하는 것」 |
| 실행 중 턴 수를 UpDownCounter 로 | 입장·해제 쌍이 어긋나면 값이 누적해서 틀린다. 콜백 게이지는 레지스트리 크기를 직접 읽어 어긋날 수 없다 |
| `reason` 라벨 대신 이유별 카운터 6개 | 같은 뜻을 이름으로 쪼갤 뿐이다 |

## 범위 밖

- 중지 동작, 감시 주기, 락, 하트비트(APP-882), 승인 쓰기 취소 보호(APP-878).
- 목표 값, 알람, 대시보드.
- server 쪽 정산 지표.
- 분석 큐의 지표. 이 시리즈는 채팅 전용이다.

## 실패와 되돌리기

- 계측은 본 기능을 끊지 않는다. 관측자 호출 실패는 `LiveDispatchObserver` 처럼 삼키고 debug 로그만 남긴다.
- 지표가 틀렸는지는 시험으로 감지한다. 운영에서는 `end` 합계가 접수된 턴 수와 어긋나면 의심한다.
- 데이터 변경이 없어 되돌리기는 코드 되돌림 하나다.
- 수용하는 위험: 시작점이 감시 주기 뒤라 사용자가 느끼는 지연보다 작게 나온다(설계 4).

## 열린 질문

- [ ] 운영 값이 쌓인 뒤 기본 버킷이 맞는지. `stop_lag` 분포가 첫 두 구간에 몰리면 경계를 좁힌다.
- [ ] server 가 취소 키를 쓴 시각을 ai 가 알 수 있게 할지. 별도 이슈로 판단한다.

## 성공 기준

- [ ] 중지를 보내는 시험에서 `stop_lag` 에 값이 한 건 들어가고 `end{reason=stopped_watch}` 가 1 이 된다.
- [ ] 동시 턴 시험에서 `running` 이 입장한 턴 수와 일치하고, 턴이 끝나면 0 으로 돌아온다. `capacity` 가 입장 상한과 같다.
- [ ] 시작 직후 모든 `end` 시리즈와 `cancel_watch_failure` 가 0 으로 보인다.
- [ ] 상한 도달 시험에서 `end{reason=timeout}`, 쓰기 거절 시험에서 `end{reason=stopped_write}` 가 오른다.
- [ ] ai 레포 검증 게이트가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-ai PR #249, dev `9dd123d8`(2026-10-05). 포트 `TurnObserver`(`application/interfaces/turn_observer.py`), OTel 구현 `ChatTurnObserver`(`infrastructure/observability/chat_turns.py`), 시험 `tests/unit/application/chatbot/test_turn_metrics.py`. 브랜치 `feat/app-880/chat-stop-metrics`, plan 은 ai 저장소 `docs/issues/APP-880-chat-stop-metrics/plan.md`. 설계는 사용자에게 물을 수 없는 무인 실행에서 열린 결정을 코드 근거로 보수적으로 정했다.
- 이슈 본문과 달라진 것은 위 설계에 이미 반영했다. 「중지 요청이 닿은 시각」은 ai 가 취소 키를 본 순간으로 풀어 히스토그램에 감시 주기 대기가 들어가지 않는다. 「취소 키를 못 본 채 끝난 턴」은 종료 이유 `stopped_write`·`timeout` 으로 따로 센다(`timeout` 에는 느린 턴이 섞인다). 히스토그램의 0 먼저 등록은 뺐다.
- 안 된 것: server 가 취소 키를 쓴 시각부터 재는 확장은 하지 않았다. SLI 를 「중지 요청에서 ai 의 생성 중단까지」로 정의하려면 필요하고 위 열린 질문으로 남았다. 히스토그램 버킷은 표본이 없어 OTel 기본값이라 운영 값을 본 뒤 재검토한다. 사람 검토·peer review 는 하지 않았다.
- 검증: dev(APP-871 포함) 위에서 ruff·mypy·lint-imports 와 단위 3,729건 통과.
- 운영: ai Deploy run 37282244962(SHA `de02d341`, td `heymoa-ai:49`, 2026-10-05)부터 운영에 나갔다(워크플로 기록). 새 지표의 운영 노출 확인은 이슈에 기록되지 않았다.
- 이후: 종료 이유에 `lease_lost` 가 더해졌다(APP-882, `turn_observer.py`). 위 설계의 `reason` 닫힌 집합은 APP-880 시점의 것이다.

# 워치독의 Valkey 폴백

> 스트림 꼬리를 못 읽어도 워치독이 멈춘 에이전트 채팅 턴을 `TURN_TIMEOUT` 으로 굳혀, Valkey 가 안 돌아오는 동안에도 끝나지 않는 턴이 남지 않게 한다.

- 이슈: [APP-721](https://linear.app/minswon/issue/APP-721) — 부모 없음
- 프로젝트: 없음
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml` (채팅 SSE 의 `turn_failed` 종료 이벤트)
- 읽은 문서: docs `origin/main @ 1222367`

## 문제

`FailStaleAgentChatTurnsService` 는 1초마다 안 끝난 턴(`findAllLive`)을 돌며 턴마다 `AgentChatStreamReader.tail` 로 스트림 꼬리를 읽는다. `IN_PROGRESS` 턴은 꼬리 시각과 `turn.updatedAt` 중 최근 것이 `STALE_WINDOW` 보다 오래됐으면 `SettleAgentChatTurnHandler.settle` 에 `Forced.Failed(TURN_TIMEOUT)` 을 넘겨 굳힌다.

Valkey 가 죽거나 멈춰 `tail` 이 던지면 `invoke` 의 `runCatching` 이 그 턴을 건너뛴다. 정산도 `reader.readAll` 로 스트림을 먼저 읽으므로 설령 판정을 통과해도 같은 예외로 멈춘다. Valkey 가 안 돌아오는 동안 그 턴은 `IN_PROGRESS` 로 남고 화면은 끝없이 돈다. ai 도 같은 Valkey 에 프레임을 쓰므로 그 턴은 이미 진행이 멈춘 상태다.

기준은 에이전트 채팅 신뢰성 기준 D-29 의 N3 이다. 모든 턴은 진행(글·사건)이 멈춘 뒤 5분 안에 성공·사용자 중지·실패 중 하나로 끝나야 하고, 같은 기준의 고장 표는 Valkey 긴 장애를 「실패로 알린다」로 정했다. 지금 코드는 이 경우 N3 를 깬다. 운영에서 이 경로가 실제로 일어난 기록은 확인하지 않았다 — 코드 읽기로 찾은 구멍이다.

`turn.updatedAt` 은 턴 생성·승인 재개 때만 찍히고 프레임이 흐르는 동안에는 안 바뀐다. 그래서 오래 도는 정상 턴은 `updatedAt` 이 `STALE_WINDOW` 보다 오래됐어도 꼬리가 최근이라 살아 있다.

## 설계

워치독이 `tail` 예외를 받으면 그 턴이 `IN_PROGRESS` 일 때만 꼬리 없이 판정한다.

- **마지막으로 본 진행 시각.** 워치독은 꼬리를 읽을 때마다 턴별로 `max(꼬리 시각, updatedAt)` 을 메모리에 적어 둔다. 한 tick 의 `findAllLive` 에 없는 턴의 기록은 그 tick 에 지운다.
- **꼬리를 못 읽을 때의 판정.** `max(적어 둔 시각, updatedAt)` 이 `STALE_WINDOW` 보다 오래됐으면 굳힌다. 적어 둔 시각이 없으면(인스턴스가 막 떴다) `updatedAt` 만 본다. 꼬리가 정하는 판정(꼬리의 종료 상태로 정산, `turn_failed`·`turn_cancelled` 꼬리 건너뛰기)은 생략한다.
- **스트림 없이 정산.** `SettleAgentChatTurnHandler` 에 스트림을 읽지 않고 빈 프레임으로 정산하는 진입점을 둔다. 조건부 UPDATE 로 `FAILED(TURN_TIMEOUT)` 을 쓰고 행(생각·도구·부분 답)은 만들지 않는다. `turn_failed` 프레임과 취소 키도 쓰지 않는다 — 방금 꼬리를 못 읽은 Valkey 라 쓰기도 실패할 것이고, 멈춘 Valkey 는 부를 때마다 명령 타임아웃만큼 붙잡는다. 리더는 재접속으로 DB 상태를 받는다.
- **tick 안에서 한 번만 기다린다.** 한 턴의 `tail` 이 연결 실패·명령 타임아웃 계열 예외(`DataAccessResourceFailureException`·`QueryTimeoutException`)로 던지면 그 tick 의 나머지 턴은 `tail` 을 부르지 않고 못 읽은 것으로 판정한다. 턴마다 기다리면 안 끝난 턴 수에 비례해 tick 이 길어져 5분 상한을 넘긴다. 키 하나가 깨진 경우(`WRONGTYPE` 등)는 이 계열이 아니라 다른 턴은 그대로 읽는다.
- **안 굳힌 경우.** 판정이 최근이면 `tail` 예외를 그대로 올려 지금과 같이 그 턴만 건너뛰고 tick 실패 warn 에 잡힌다.

적어 둔 시각을 쓰는 이유는 Valkey 가 한두 tick 끊기는 경우다. 턴이 `STALE_WINDOW` 보다 오래 돌고 있으면 `updatedAt` 은 이미 오래됐으므로, `updatedAt` 만 보면 짧은 끊김 한 번에 글이 흐르는 정상 턴이 굳는다. 적어 둔 시각은 직전 tick 에 본 꼬리이므로 그 턴을 살린다. 여러 인스턴스가 각자 워치독을 돌려도 모두 매 tick 모든 안 끝난 턴을 보므로 각자의 기록이 최신이다. 두 인스턴스가 같은 턴을 굳히려 해도 정산의 조건부 UPDATE 가 한 번만 통과시키는 것은 그대로다.

N3 과의 관계: Valkey 가 멈추면 ai 의 진행도 멈추므로, 적어 둔 시각이 곧 진행이 멈춘 시각이다. 그로부터 `STALE_WINDOW` 뒤 첫 tick 에 굳는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 꼬리를 못 읽으면 `updatedAt` 만 본다(이슈 본문의 첫 안) | `updatedAt` 은 프레임이 흘러도 안 바뀐다. `STALE_WINDOW` 보다 오래 도는 정상 턴이 Valkey 한 tick 끊김에 `TURN_TIMEOUT` 으로 굳는다. 적어 둔 시각이 없을 때의 폴백으로만 남겼다 |
| `STALE_WINDOW` 를 줄인다 | 정상 턴도 LLM 호출 두 번 사이에 240초 넘게 조용할 수 있다. 줄이면 긴 도구 실행·생각 중인 턴을 죽인다. 값은 코드 심볼 그대로 둔다 |
| 첫 실패 시각부터 잰다(인스턴스 하나에 「Valkey 끊긴 때」 하나) | 끊기기 직전까지 조용하던 턴은 진행이 멈춘 뒤 최대 두 배를 기다린다. 또 Valkey 에 기대는 헬스체크로 태스크가 다시 뜨면 시각이 매번 새로 찍혀 영영 안 굳을 수 있다 |
| 정산 때 `readAll` 을 다시 시도하고 실패하면 빈 프레임 | 꼬리를 막 못 읽은 Valkey 를 한 번 더 부르는 왕복이고, 결과는 같은 빈 정산이다 |
| ai 박동 키·리퍼 같은 생존 신호 추가 | D-29 는 실패를 알리는 것만 요구한다. 생존 신호는 이 기준에 과한 방어라 버렸다. ai 가 죽었을 때 5분 뒤 알리는 것은 dev 와 같다 |

## 범위 밖

- `STALE_WINDOW` 값 변경. 위 표의 이유.
- 박동·리퍼 같은 생존 신호. 위 표의 이유.
- ai·web 변경. 같은 기준의 별도 이슈다. Valkey 가 죽어 있는 동안 SSE 펌프도 스트림을 못 읽으므로 브라우저가 `turn_failed` 를 받는 것은 Valkey 가 돌아온 뒤 또는 기록 재조회 때다. 이 설계는 DB 의 턴 상태를 굳히는 데까지다.
- Valkey 가 돌아온 뒤 스트림에 남은 부분 답을 행으로 되살리기. D-29 는 실패로 끝난 턴의 글 일부 유실을 받는다(N4 제외).

## 실패와 되돌리기

- **잘못 굳히는 경우.** 인스턴스가 막 떠서 기록이 없고, 그 순간 Valkey 가 끊겼고, 그 턴이 `STALE_WINDOW` 보다 오래 돌고 있으면 정상 턴이 굳는다. 세 조건이 겹쳐야 한다. 이 경우 ai 는 취소 키를 못 받아 끝까지 쓰지만 DB 는 `FAILED` 라 사용자는 실패로 보고 다시 보낸다. 받는다.
- **감지.** 스트림 없이 굳힐 때 턴 id 와 함께 warn 을 남긴다. 기존 「워치독이 턴을 굳혔습니다」 info 의 개수에도 들어간다.
- **남는 지연.** 스트림 없이 굳히는 턴마다 DB 정산 한 번이 든다. Valkey 대기는 tick 당 한 번(명령 타임아웃)으로 묶인다.
- **받은 위험.** 워치독이 `IN_PROGRESS` 로 읽은 뒤 다른 손이 같은 턴을 `WAITING_APPROVAL` 로 굳히고, 그 직후 Valkey 가 끊기면 스트림 없는 정산이 승인 대기를 `FAILED` 로 덮는다(정산 UPDATE 가 안 끝난 상태 전부를 받는다). 실패로 보이므로 N3 는 지킨다. 창이 좁아 받는다.
- **되돌리기.** 코드 되돌리기로 끝난다. 스키마·계약 변경이 없다. 이미 `FAILED(TURN_TIMEOUT)` 으로 굳은 턴은 되돌리지 않는다 — 원래 멈춘 턴이다.
- **못 되돌리는 지점.** 스트림 없이 굳힌 턴의 부분 답·생각·도구 행은 만들어지지 않는다. Valkey 가 돌아와도 다시 정산하지 않는다(조건부 UPDATE 가 막는다).

## 열린 질문

없습니다

## 성공 기준

- [ ] `tail` 이 던지고 `updatedAt` 이 `STALE_WINDOW` 보다 오래된 `IN_PROGRESS` 턴을 워치독이 한 tick 에 `FAILED(TURN_TIMEOUT)` 으로 굳힌다(적어 둔 시각 없음).
- [ ] `tail` 이 던져도 `updatedAt` 이 최근이면 굳히지 않는다.
- [ ] 직전 tick 에 꼬리가 최근이던 턴은 `updatedAt` 이 오래됐어도 다음 tick 의 `tail` 예외로 굳지 않는다.
- [ ] Valkey 가 안 닿는 tick 에는 `tail` 을 한 번만 부르고 스트림에 쓰지 않는다.
- [ ] `./gradlew spotlessCheck build` 가 통과한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- PR: heymoa-server #277 → dev `e8e6c183`. spec 은 docs `93ada93`(설계 확정)·`0805399`(codex 검토 반영), 구현 중간 커밋 `1846e51c`.
- 설계가 이슈 첫 안에서 바뀐 곳: 이슈는 「꼬리를 못 읽으면 `updated_at` 만」이었다. `updated_at` 은 프레임이 흘러도 안 바뀌어 5분 넘게 도는 정상 턴이 한 tick 끊김에 굳는다. 그래서 `max(워치독이 직전에 본 진행 시각, updated_at)` 으로 판정하고, 본 시각이 없는 막 뜬 인스턴스만 `updated_at` 을 본다. 정산도 `readAll` 을 먼저 불러 같은 예외로 멈추므로 스트림을 읽지 않는 정산 진입점을 더했다.
- codex 검토 반영: 멈춘 Valkey 는 호출마다 명령 타임아웃(2초)을 잡아 턴이 많으면 tick 이 5분 상한을 넘긴다. 한 tick 에서 연결 실패·타임아웃이 나면 나머지 턴은 꼬리를 읽지 않고, 스트림 없는 정산은 `turn_failed` 프레임과 취소 키를 쓰지 않는다.
- 시험: `FailStaleAgentChatTurnsServiceIT` 4건, 최신 dev 위 build 2,040건 실패 0. heymoa-lab 에서 APP-722·724 와 함께 채팅 QA F1~F4 통과.
- 운영: 2026-09-27 20:18 KST 운영 배포(deploy run 36315299012)에 조상으로 들어갔다. 운영에서 동작을 따로 검증하지는 않았다.
- 안 한 것: Valkey 를 실제로 끊는 시험. IT 의 목으로만 확인했다.

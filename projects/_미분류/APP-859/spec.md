# 종료 때 도는 채팅 턴 — drain 상한과 「서비스 재시작」 실패 코드

> 배포로 ai 가 종료될 때 120초 안에 못 끝나는 채팅 턴이 알림 없이 끊기던 것을, 상한을 두고 종료 프레임(`SERVICE_RESTARTING`)을 쓰고 락을 풀게 한다. server 는 이 코드를 구분해 정산하고 web 은 「다시 보내 주세요」를 보여 준다.

- 이슈: [APP-859](https://linear.app/minswon/issue/APP-859)(ai) · [APP-857](https://linear.app/minswon/issue/APP-857)(server) · [APP-858](https://linear.app/minswon/issue/APP-858)(web) — 관련 [APP-750](https://linear.app/minswon/issue/APP-750)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-ai · heymoa-server · heymoa-web
- 계약 변경: 있음 — 턴 실패 코드에 `SERVICE_RESTARTING` 추가(`contracts/specs/openapi3-server.yml` 의 `activeTurn`·`lastTurn` 의 `failureCode`, `contracts/specs/asyncapi-web-server.yml` 의 `turn_failed.code`). ai→server 의 `error` 프레임 `code` 는 문자열 그대로 전달되고 계약 enum 이 아니다
- 읽은 문서: docs `origin/main @ 9b93689`, 구현 `heymoa-ai@894c20bb`·`heymoa-server@7592da51`·`heymoa-web@574c63f`

## 문제

코드를 읽어 확인한 사실이다.

| 자리 | 지금 | 근거 |
|---|---|---|
| ai 종료 | SIGTERM 때 `drain()` 이 도는 턴을 상한 없이 기다린다. ECS `stopTimeout` 은 120초(Fargate 최대), 턴 상한은 280초 | `presentation/app.py`, `application/services/turn_runs.py`, `deploy/ecs/task-definition.json` |
| 끊긴 턴 | 종료 프레임 없이 SIGKILL. server 는 정산하지 못해 워치독이 마지막 진전 뒤 5분이 지나서야 `TURN_TIMEOUT`. 그동안 같은 대화의 새 메시지는 대화당 활성 턴 제약(409)에 막힌다 | server `FailStaleAgentChatTurnsService` |
| server 정산 | 모든 ai `error` 를 `UPSTREAM_ERROR` 로 굳힌다. 파서는 `error.code` 를 읽지 않는다 | `TurnFrames.outcomeOf`, `AgentChatEventParser` |

## 결정

1. ai 는 drain 상한(95초)과 정착 기한(5초)을 둔다. 상한을 넘긴 턴은 취소해 락을 풀고 `error(code=SERVICE_RESTARTING)` 를 쓴다(순서는 아래 구현 기록). 값 근거: `95 + 5 + 닫기 여유 10 ≤ stopTimeout 120` 이고, 분석 큐 종료(90초 타이머 + 반환 3초)는 `stop_intake()` 가 SIGTERM 직후 띄워 채팅 drain 과 병렬이다.
2. server 는 `error` 프레임의 `code` 를 형식 검증해 읽고, `SERVICE_RESTARTING` 이면 같은 이름의 실패 코드(`retryable=true`)로 정산한다. 그 밖의 `error` 는 기존대로 `UPSTREAM_ERROR`. 모르는 `failure_code` 를 읽는 경로는 `UPSTREAM_ERROR` 로 폴백한다(롤백 호환).
3. web 은 코드를 「서버가 업데이트되어 응답이 멈췄습니다. 다시 보내 주세요.」로 보여 준다. 자동 재전송은 하지 않는다 — 승인된 외부 쓰기가 두 번 나갈 수 있다.
4. 배포 순서는 server → ai → web. ai 가 새 코드를 보낸 뒤에는 server 만 구버전으로 되돌리지 않는다.

## 버린 것

| 안 | 버린 이유 |
|---|---|
| `stopTimeout` 증설 | Fargate 최대가 120초 |
| 턴 상한을 100초로 축소 | 정상적인 긴 턴이 평소에도 끊긴다 |
| `STREAM_INTERRUPTED` 재사용 | 원인(배포)이 안 드러나고 지표도 안 갈린다 |
| 체크포인트로 이어서 재개 | 외부 쓰기 멱등 점검이 크고 이득이 작다(후속) |
| ai 박동으로 사망 빠르게 감지 | 워치독·프레임 계약 변경이 크다(후속) |

## 되돌리는 조건

- 닫기 시간이 가정(10초)보다 길어 SIGKILL 이 실제로 나면 `chat_drain.seconds` 를 낮춘다.
- 쓰기 실패로 종료 프레임이 서지 못하는 일이 잦으면 server 워치독 STALE(5분) 단축을 검토한다.

## 검증과 한계

- ai: 단위 3691·통합 10(실제 Valkey) 통과. 도커 SIGTERM 로컬 실측(채팅 단독 구성, 상한 95초): 종료 프레임 +95.2초, 락 해제, 종료 코드 0, SIGTERM 뒤 약 96.0초, 닫기 약 1초.
- **미측정:** 분석 큐를 켠 단일 서비스 모드의 종료 경과, 실제 Langfuse flush, 실제 ECS.
- **미확인:** 운영 배포 뒤 종료 로그(「드레인 시작 남은 턴=N」) — 다음 배포 종료 때 읽는다.
- web: 단위 시험으로 문구 접힘을 확인했고 화면 확인은 안 했다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 이슈에 댓글은 없었고 본문(계획)만 있었다. 아래는 그 계획을 구현과 대조한 것이다.
- 구현: heymoa-ai PR #244, dev `894c20bb`(2026-10-03). 정책 `chat_drain`(`seconds` 95 · `settle_seconds` 5)은 `heymoa.yml` 과 짝 manifest `infra/policies/pair.yml` 에 두고, 절이 빠지면 기본값으로 돌지 않고 기동을 막는다. plan 과 도커 실측 원문은 ai 저장소 `docs/issues/APP-859-chat-drain-cap/{plan,measurement}.md`.
- 운영: ai Deploy run 37114282826(SHA `894c20bb`, td `heymoa-ai:46`, 2026-10-03)으로 나갔고 ECS 배포가 COMPLETED 였다(워크플로 기록).
- 종료 경과: 합이 아니라 `max(채팅 상한 + 정착 기한, 분석 큐 90 + 반환 3) + 닫기` 다. `stop_intake()` 가 SIGTERM 직후 분석 큐 90초 타이머를 띄워 채팅 drain 과 병렬로 돈다. 분석 큐가 없는 split 모드(APP-855)에는 분석 항이 없다.
- 동작: `TurnRuns.drain()` 이 상한까지만 기다리고 넘긴 턴을 취소한다. 취소가 소스 제너레이터를 닫아 락이 먼저 풀리고, 그 뒤 `_run` 이 종료 프레임 `error(code=SERVICE_RESTARTING)` 를 쓴다. 이슈 본문은 「프레임을 쓰고(shield) 취소」로 적었으나 구현은 이 순서다. 프레임 쓰기는 shield 대신 명시 태스크로 두고 5초 한도를 넘기면 취소해 거둔다. codex 교차 리뷰에서 shield 가 태스크 취소를 못 막고, 드레인 취소와 사용자 중지가 한 턴에 겹치면 락 해제가 끊기는 것을 실험으로 확인했다. 그래서 이미 한쪽이 취소한 턴은 다른 쪽이 다시 취소하지 않는다. 정착 기한 5초 뒤에도 안 끝난 턴은 WARN(turn_id)만 남기고 그대로 돌아온다. 취소를 삼키는 소스는 강제로 멈출 수 없고 결과는 SIGKILL 과 같다(락은 기한이 푼다).
- 실패 코드: `ServiceRestartingError(DomainError)` 를 `failures._CODES` 에 `SERVICE_RESTARTING` 으로 등록한다. 등록하지 않으면 `code_of` 가 `INTERNAL` 로 접힌다. `ErrorEvent.code` 설명에 이 코드를 더했다.
- 로그·지표: 「드레인을 시작합니다: 남은 턴=N」, 「드레인 상한을 넘긴 턴을 멈춥니다: 턴=[…]」, 「드레인 상한을 넘겨 턴을 끊었습니다: turn_id=…」. 이슈가 적은 `reason=drain` 중단 카운터는 이 PR 에 없고, 같은 사건을 APP-880 의 `heymoa.chat.turn.end{reason=drain_cut}` 이 센다.
- 불변식 시험: `test_manifest` 가 `상한 + 정착 기한 + 닫기 여유 10초(가정) ≤ deploy/ecs/task-definition.json 의 stopTimeout` 을 읽어 단언한다. 이 시험은 채팅 항만 본다. 분석 큐 병렬 경로(90 + 3)는 보지 않고(교차 리뷰 지적을 일부 수용), 분석 큐를 켠 종료 경과는 미측정이다.
- 위험: 프레임 쓰기가 끝내 실패하면 알림은 server 워치독 5분이 안전망이고 락만 먼저 풀린다. 이슈 본문은 server·web 이 이 코드를 모르면 `UPSTREAM_ERROR`·기본 문구로 접히므로 어느 쪽이 먼저 나가도 안전하다(선행 없음)고 적었다. 우선순위는 근거 자료가 없어 Medium 으로 뒀다.
- 안 한 것(이슈 본문): 체크포인트로 이어 재개, ai 박동·server 워치독 STALE 단축, `stopTimeout` 변경, 분석 큐 drain 변경, 자동 재전송. server 정산은 APP-857, web 문구는 APP-858 이다.

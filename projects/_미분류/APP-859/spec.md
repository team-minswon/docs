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

1. ai 는 drain 상한(95초)과 정착 기한(5초)을 둔다. 상한을 넘긴 턴은 `error(code=SERVICE_RESTARTING)` 를 쓰고 취소해 락을 푼다. 값 근거: `95 + 5 + 닫기 여유 10 ≤ stopTimeout 120` 이고, 분석 큐 종료(90초 타이머 + 반환 3초)는 `stop_intake()` 가 SIGTERM 직후 띄워 채팅 drain 과 병렬이다.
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

# 관측 — 배포·장애·연결 시험을 다시 볼 수 있게

> 답하는 질문: 한 녹음이 끊기고 이어진 과정을 운영자와 시험자가 무엇으로 되짚나. 유실 위험은 무엇으로 알림이 오나. 결정은 [D-17](결정.md#d-17).

## 형식 — 지금 쓰는 모양을 그대로 따른다

server 로그는 OTel 자바 에이전트가 Grafana Cloud Loki(`grafanacloud-heymoa-logs`)로 보낸다. 한 줄은 **한국어 사건 이름 + `: ` + `key=value` 쉼표 목록**이다. 예(2026-09-25 운영):

```text
전사 세션 생성 완료: userId=…, noteId=…, sessionId=…, readyExpiresAt=…
세션 오디오 봉인: sessionId=…, seal=COMPLETE, audioSamples=…, finalChunkSeq=886, objectsStored=3, objectsFailed=0
```

- 거르는 키는 스트림 라벨 `service_name="heymoa-server"` 와 구조화 메타데이터 `scope_name`(클래스 전체 이름), `severity_text` 다. group by 의 정답 키는 `scope_name` 이다(APP-651).
- 이름은 이 모양을 따르고, 키 이름은 코드와 계약의 이름(`sessionId`, `epoch`, `durableThroughSeq`, `clientInstanceId`, `reason`)을 그대로 쓴다. 시간은 `…Ms` 로 끝낸다.
- 레벨은 소음 예산이다. 녹음 한 번에 부착 수만큼 나는 줄은 INFO, 초마다 나는 줄은 두지 않는다. 사람이 곧바로 봐야 하는 유실 위험만 ERROR 다. ERROR 는 Grafana IRM → Slack `#alert` 로 간다(APP-651 정비).

## server 가 남기는 줄

| 사건 | 레벨 | 꼭 실을 키 | 언제 |
|---|---|---|---|
| 부착 | INFO | `noteId, sessionId, epoch, clientInstanceId, durableThroughSeq, resendFromSeq, reason, disconnectedMs, pendingChunks, taskId` | connect 가 부착을 만들 때. `reason` 이하 셋은 web 이 connect 헤더로 보낸 값(없으면 `initial`) |
| 부착 끝 | INFO | `sessionId, epoch, cause(detach·superseded·drain·buffer_full·stop), heldMs, lastAckSeq, providerFinishMs` | 부착이 끝날 때 |
| 드레인 시작·끝 | INFO | `attachments, flushMs, reattachDelayMs(최대), providerFinishMs` | DesiredStatus 가 STOPPED 로 바뀌었을 때, 끝났을 때 |
| 업체 갈래 상태 | INFO/WARN | `sessionId, epoch, from, to(LIVE·DEGRADED), cause, attempt, backoffMs` | 상태가 바뀔 때만 |
| 업체 멈춤 지속 | **ERROR** | `sessionId, degradedMs, attempts, lastCause` | DEGRADED 가 재연결을 넘어 60초를 넘을 때 에피소드당 한 번 |
| 전사 공백 기록 | INFO | `sessionId, epoch, kind(trim·not_sent·unanswered), fromMs, toMs` | 공백 행을 남기거나 늘릴 때 |
| 못 쓴 발화 | **ERROR** | `sessionId, epoch, pendingUtterances, cause` | 부착이 끝날 때 DB 줄에 발화가 남았을 때 |
| 종료 뒤 거절한 발화 | **ERROR** | `sessionId, sessionStatus, endReason, startedAtMs` | ACTIVE 가 아닌 세션에 발화가 왔을 때(D-10) |
| 회의 종료 판정 | INFO | `noteId, recording, sessionStatus, leaseHeld, leaseAgeMs` | 종료 요청이 녹음 판정을 볼 때 |
| 워치독 닫음 | WARN | `sessionId, leaseAgeMs, abandonAfterMs, seal` | abandon-after 로 닫을 때 |
| 봉인 | 기존 줄 | 기존 키 | seal 이 TRUNCATED 면 WARN 으로 올린다 |

## web 이 남기는 것

web 은 Vercel 에서 돌고 로그 수집 창구가 없다. 새 의존성은 들이지 않는다.

1. **connect 헤더**(server 부착 줄로 운영에 남는다) — `reconnectReason`, `disconnectedMs`, `pendingChunks`. 기존 헤더 `clientInstanceId`·`resendFromSeq` 와 같은 camelCase.
   - `reconnectReason`: `initial` · `socket_closed` · `no_receive` · `send_stalled` · `server_reattach` · `buffer_full` · `store_incomplete` · `online`
2. **콘솔 구조화 줄** — `console.info("[transcription]", event, fields)` 모양. 사건은 `phase`(상태 전이), `notice`(노랑·멈춤 표시와 해제), `reconnect`(시도·결과·대기), `ack`(10초 없음 시작·끝), `stop`(대기 시간·결과), `offline`/`online`. 오디오 조각 단위 줄은 남기지 않는다. lab·docker Playwright 가 콘솔을 모아 시험 보고서에 넣는다.

## 시험과 운영에서 쓰는 LogQL

한 녹음을 시간순으로:

```logql
{service_name="heymoa-server"} | scope_name=~"com.heymoa.transcription.*" |= "sessionId=<ID>"
```

끊김 이유 분포(7일):

```logql
sum by (reason) (count_over_time({service_name="heymoa-server"} |= "전사 부착" | regexp "reason=(?P<reason>[a-z_]+)" [7d]))
```

유실 위험 사건(알림과 같은 것):

```logql
{service_name="heymoa-server"} | severity_text="ERROR" | scope_name=~"com.heymoa.transcription.*"
```

사건 이름(「전사 부착」 등)의 최종 문자열은 구현 이슈에서 정하고 이 문서를 고친다.

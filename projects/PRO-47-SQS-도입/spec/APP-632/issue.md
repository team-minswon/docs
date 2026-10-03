# 도는 턴을 히스토리 GET 이 재구성해서 준다

> Linear APP-632 · Done · heymoa-server, heymoa-web, Improvement · 생성 2026-09-15 · 완료 2026-09-15
> 프로젝트: [PRO-47] SQS 도입
> 연결: [APP-632] 도는 턴을 히스토리 GET 이 재구성해서 준다 — https://github.com/team-minswon/heymoa-server/pull/226

새로고침하면 브라우저가 **그 턴이 쌓은 프레임을 한 개씩 전부 다시 받는다.** 밀린 것을 한 덩어리로 주고, 스트림은 그 뒤부터 잇는다.

## 지금

```
GET /v1/agent-chats/{chatId}/messages   →  굳은 DB 행 + cursor
SSE .../turns/{turnId}/events?after=    →  cursor 뒤 프레임을 하나씩
```

`cursor` 는 **마지막** `tool_approval_request` **의 entry id** 다 (`GetAgentChatMessagesService.cursorOf`). 승인이 없었던 턴이면 `null` 이고, 그러면 SSE 가 **처음부터 전부 재생**한다. 평범한 턴은 대부분 그렇다.

즉 지금 cursor 가 하는 일은 「이어받기」가 아니라 **승인 카드에서의 겹침 방지** 하나다 — 카드까지의 행은 정산이 이미 DB 에 넣었으니까.

## 뒤

```
GET  →  굳은 DB 행 + 도는 턴을 스트림에서 재구성한 것 + cursor = 마지막 프레임 id
SSE  →  그 뒤 진짜 새 것만
```

**Redis 왕복이 안 는다.** `cursorOf` 가 이미 `reader.readAll(turnId)` 로 스트림을 통째로 읽고 **id 하나만 꺼낸 뒤 나머지를 버린다.** 안 버리는 것이 전부다.

## 하는 것

- [ ] **쓰지 않고 접는 길** — 지금 `SettleAgentChatTurnHandler.writeRows` 는 접으면서 바로 DB 에 쓴다. 같은 규칙으로 **결과만 만드는** 경로가 필요하다
- [ ] GET 응답에 도는 턴의 **답 조각 · 생각 · 도구 행** 싣기 (`pendingApproval` 은 이미 싣고 있다)
- [ ] `cursor` 를 마지막 프레임 id 로
- [ ] web: 도는 턴을 GET 에서 그린다

## 어려운 곳은 하나다

|  | 상태 |
| -- | -- |
| `TurnFrames.segmentOf` · `partialAnswerOf` | 이미 순수 함수. 그대로 쓴다 |
| `AgentChatEventPayloads.thinkingText` | 이미 순수. 그대로 쓴다 |
| `ToolApprovalEventHandler` | **파생과 등록을 같이 한다 — 여기만 갈라야 한다** |

**접는 함수는 한 벌로 둔다.** 입력이 둘(스트림 프레임 / 나중엔 큐 메시지)이어도 규칙이 두 곳에 있으면 어긋나고, 그 어긋남은 오류를 안 낸다. LibreChat 이 같은 문제를 그렇게 푼다 — 재구성이 라이브와 **같은 집계기**를 탄다 (`RedisJobStore.getContentParts`: *"Use the same content aggregator as live streaming"*).

## 셋을 쪼갤 수 없다

「답만 먼저」가 안 된다. `cursor` 를 마지막 프레임으로 옮기는 순간 **생각·도구 프레임이 SSE 로 안 온다** → [APP-627](<https://linear.app/minswon/issue/APP-627>) 버그가 그대로 돌아온다. 한 번에 해야 한다.

## 위험한 자리

web 의 `cursor !== null` 분기는 [APP-627](https://linear.app/minswon/issue/APP-627/승인-대기-중-새로고침하면-생각도구-행이-화면에서-사라진다) 때 생겼지만 **지금은 승인 재개 때만 도는 드문 길**이다. 이 변경 뒤엔 **평시 경로**가 된다 — 실전에서 거의 안 밟혀 봤다는 뜻이다.

## 안 하는 것

|  | 왜 |
| -- | -- |
| 200ms 폴링 · `XREAD BLOCK` · Pub/Sub | 지연이 불편했다는 기록이 없다. 고치게 되면 `poll-interval` 한 줄이 먼저다 |
| 정산 위치 옮기기 | [APP-628](<https://linear.app/minswon/issue/APP-628>) |
| 스트림 TTL | 그대로 |

## 어떻게 나왔나

ChatGPT 를 브라우저에서 관측했다 — 스트리밍 중 새로고침하면 `GET /backend-api/conversations/{id}` · `GET .../stream_status` (`{"status":"IS_STREAMING"}`) · `POST /backend-api/f/conversation/resume` 순서다. LibreChat 은 `XRANGE key - +` 로 청크 로그를 통째로 읽어 **sync 이벤트 하나**로 준다. OpenAI Responses 는 `starting_after={sequence_number}`. **밀린 것을 한 덩어리로 주는 것이 공통이다.**

# APP-551 — web 이 `202` 를 받고 턴 스트림에 붙는다 (heymoa-web)

저장소 `heymoa-web` · 브랜치 `feature/app-551-turn-stream-cursor` (base `pro-44`) · [prd](../../prd.md) · [아키텍처](../../docs/아키텍처.md) · [계약](../../docs/계약.md)

**server(APP-541)와 같은 창에 나간다.** 먼저 나가면 `202` 를 기다리는데 SSE 가 오고, 늦게 나가면 SSE 를 기다리는데 `202` 가 온다.

---

## 0. 한 줄

`POST /messages` · `POST …/resolve` 가 `202 {turnId}` 를 주면 `GET /v1/agent-chats/{chatId}/turns/{turnId}/events?after=` 를
`fetch` 로 연다. 첫 연결과 재접속이 같은 길이다. 커서는 불투명한 문자열이고 마지막에 본 것이다.

## 1. 지금 구조 — 무엇이 바뀌나

```
lib/api/sse.ts                  postEventStream · getEventStream · frames        → getEventStream 만 남는다
lib/chat/stream-protocol.ts     seq: number · advanceCursor · seqOf · 13 이벤트    → cursor: string · 11 이벤트
lib/chat/use-chat-stream.ts     첫 연결 POST, 재연결 GET /events?after=            → 항상 GET …/turns/{turnId}/events
components/chat/personal-chat.tsx  stream.send(url, body) · cursor ?? 0            → POST 훅 → 202 → stream.open(turnId)
lib/mocks/sse-handler.ts        대화 버퍼 · seq 블록 · stream_resync              → 턴 스트림 · 문자열 id
lib/api/contract-consistency.test.ts  13 이벤트 대조                              → 11
openapi3.yml → pnpm orval       sendAgentChatMessage 가 SSE 라 못 쓰는 훅           → 쓴다 (JSON 202)
```

## 2. 계약 (server 병합 뒤 미러에서 온다. 그 전엔 이 표대로)

| 무엇 | 전 | 후 |
|---|---|---|
| `POST /v1/agent-chats/{chatId}/messages` | 200 SSE | `202 {success, data:{turnId}}` |
| `POST …/approvals/{approvalId}/resolve?after=` | 200 SSE | `202 {success, data:{turnId}}`, `after` 없음 |
| `GET …/events?after=` (대화 스코프) | 있음 | **삭제** |
| `GET …/turns/{turnId}/events?after=` | 없음 | SSE. `after` 는 문자열, 없으면 처음부터. `410` = 스트림 소멸 |
| `GET …/messages` `cursor` | `number`, 0 정상 | `string \| null`. 재생 시작점. `null` 이면 처음부터 |
| SSE `id:` | 숫자 | `1735689600000-0`. 크기 비교 없음 |
| 이벤트 | 13 | 11. `turn_started` · `stream_resync` 없음 |

`openapi3.yml` 은 docs `origin/main` 의 미러에서 `/internal/**` 을 뺀 사본으로 갱신하고 `pnpm orval`. server 가 먼저
병합돼야 미러가 있다. **그 전에는 로컬 사본을 위 표대로 손으로 고쳐 `pnpm orval` 을 돌리고, 미러가 오면 덮어쓴다.**
손으로 고친 사본을 커밋하지 않는다.

## 3. `lib/api/sse.ts`

- `postEventStream` 삭제. 남는 소비자가 없다.
- `getEventStream(url, {signal})` 그대로. `410` 은 `connect` 가 `SSE_STREAM_GONE` 코드의 에러로 던진다(JSON 봉투가 오면 그것).
- `SseEvent.id` 는 이미 문자열이다. 주석의 「seq」를 「entry id」로.

## 4. `lib/chat/stream-protocol.ts`

```diff
- seq: number | null
+ cursor: string | null        // 마지막에 본 id:. 크기 비교 없음
- function seqOf / advanceCursor (단조)
+ function advanceCursor(current, id) { return id === undefined ? current : id }
- if (seq !== null && state.seq !== null && seq <= state.seq) return state;   // 중복 걸러내기
+ (없음)  after 가 배타라 겹치지 않는다. 같은 id 가 두 번 오면 그건 server 버그다
- case "turn_started" / case "stream_resync"
- KNOWN_EVENTS 13 → 11
- resumedState({cursor: number, …}) → resumedState({cursor: string | null, turnId, pendingApproval})
```

- `turnId` 는 `resumedState` 와 새 `startedState({turnId})` 가 세운다. 프레임에서 오지 않는다.
- `needsResync` 는 남는다. 세우는 곳이 `stream_resync` 프레임에서 **`410`** 으로 바뀐다.
- 「0 이면 null 이 아니다」 특례, `40 → 1001` 구멍 주석 삭제.

## 5. `lib/chat/use-chat-stream.ts`

```
open(chatId, turnId, seed):   run 이 항상 getEventStream(getSubscribeAgentChatTurnEventsUrl(chatId, turnId, after))
send:                          삭제 (POST 는 컴포넌트가 생성 훅으로 친다)
resume(chatId, seed):          seed.turnId 로 open
resolveApproval:               삭제 (같은 이유)
```

- `run` 의 `post` 인자와 `isFirstConnection` 분기 삭제. **첫 POST 가 못 열린 것은 재연결 대상이 아니다** 규칙은 컴포넌트의
  mutation 실패 처리로 옮겨 간다(토스트는 자동, 승인 카드 되살리기는 컴포넌트).
- `after` 는 `stateRef.current.cursor`. `null` 이면 파라미터 생략.
- `410`: `failure` 의 코드가 `SSE_STREAM_GONE` 이면 재연결하지 않고 `needsResync: true` 로 세우고 돌아온다. 컴포넌트의
  resync 효과가 히스토리를 다시 읽는다.
- `IDLE_TIMEOUT_MS` · 백오프 · 탭 복귀 깨우기 · `stop` · `reset` 그대로.

## 6. `components/chat/personal-chat.tsx`

```
보내기:   useSendAgentChatMessage (orval) → onSuccess({data:{turnId}}) → stream.open(sessionId, turnId, startedState)
          409 AGENT_CHAT_TURN_IN_PROGRESS → 지금처럼 이어받기 신호 (activeTurnId 로 open)
          그 밖의 실패 → 자동 토스트. 컴포저 복원(echoesSent 규칙 그대로)
승인:     useResolveToolApproval (orval, after 없음) → 202 → stream.open(sessionId, turnId, {...stateRef, phase:"streaming"})
          실패 → 카드 되살리고 사유 (지금 규칙 그대로)
재진입:   history.activeTurn → resumedState({cursor: history.cursor, turnId, pendingApproval}) → stream.resume
          cursor 가 null 이어도 잇는다 (처음부터)
```

- `cursor = history?.cursor ?? 0` → `history?.cursor ?? null`.
- `message_end` 뒤 `reconcile` → 로컬 지우기 순서 그대로. server 가 정산을 먼저 하므로 `reconcile` 이 답을 본다.
- resync 효과: `needsResync` 또는 `STREAM_INTERRUPTED` 에 더해 `410` 이 세운 `needsResync` 도 같은 효과가 받는다.

## 7. 목 — `lib/mocks/sse-handler.ts` · `chat-stream.ts` · `rest-handlers.ts`

- `POST /messages` → `202 {turnId}` 를 주고 **응답과 무관한 async 루프**가 턴 스트림(`Map<turnId, MockTurnStream>`)에
  프레임을 쌓는다(지금 구조의 대화 버퍼를 턴 단위로). 대화당 도는 턴은 하나, 409 는 그대로.
- `GET /v1/agent-chats/:chatId/turns/:turnId/events?after=` 가 그 스트림에서 `after` 뒤를 재생하고 실시간을 잇는다.
  종료 프레임 뒤 닫는다. 없는 턴이면 404, 끝난 뒤 `TTL` 상수가 지나면 410 (시나리오 하나).
- id 는 `"{Date.now()}-{n}"` 꼴 문자열. `SEQ_BLOCK` · `BUFFER_LIMIT` 바닥 · `stream_resync` · `turn_started` 삭제.
- `GET /messages.cursor` 는 도는 턴에 승인 카드가 있었으면 그 카드의 id, 없으면 `null`.
- 시나리오(`chat-scenarios.ts`)의 이름은 그대로 두고 프레임 목록에서 `turn_started` 만 뺀다.

## 8. 테스트 — 먼저 쓴다

| 파일 | 케이스 | 기대 |
|---|---|---|
| `stream-protocol.test.ts` | `id: 1735689600000-0` 프레임 | `cursor` 가 그 문자열 |
| | `id:` 없는 하트비트 | `cursor` 그대로 |
| | `turn_started` 프레임 | 모르는 이벤트. 상태 안 바뀜 (KNOWN 에 없다) |
| | `message_end` | `phase: done`, `content` 가 페이로드 것 |
| `use-chat-stream.test.ts` | `open` 뒤 첫 연결 | `GET …/turns/{turnId}/events` 를 `after` 없이 |
| | 프레임 둘 받고 끊김 | 재연결 URL 의 `after` 가 둘째 id |
| | `410` | 재연결 0회, `needsResync: true` |
| | `message_end` 뒤 EOF | 재연결 0회, `phase: done` |
| `personal-chat.test.tsx` | 보내기 | POST → 202 → `GET …/turns/{turnId}/events` 순서. `turnId` 가 상태에 |
| | 재진입 `cursor: null` | `GET …/events` 를 `after` 없이 **연다** |
| | 재진입 `cursor: "…-0"` | `after` 에 그 문자열 |
| | 승인 | POST resolve (쿼리에 `after` 없음) → 202 → GET `after` = 카드의 id |
| `contract-consistency.test.ts` | `KNOWN_EVENTS` ↔ asyncapi 채널 메시지 | 11 로 같다 |
| e2e (Playwright) | 답이 흐르는 중 새로고침 | 이어서 그려지고 `message_end` 까지 |
| e2e | 중지 | `turn_cancelled` 뒤 컴포저 복원. 새로고침 후 부분 답이 히스토리에 |

게이트: `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`.

## 9. 순서

1. 계약 사본 → `pnpm orval` (생성 훅 확인: `sendAgentChatMessage` · `resolveToolApproval` · `getSubscribeAgentChatTurnEventsUrl`)
2. `stream-protocol` 테스트 → 구현
3. 목 재작성 (턴 스트림). `contract-consistency` 11
4. `use-chat-stream` 테스트 → 구현
5. `personal-chat` 테스트 → 구현. `sse.ts` 정리
6. e2e 둘
7. 게이트 → `pro-44` 로 로컬 squash merge (`[APP-551] 제목`). 원격 PR 없음

## 10. 안 하는 것

- `EventSource` 전환. `fetch` 그대로
- 인증 갱신 개선
- 「중지됨」 배지. 끊긴 문장이 그대로 남는다
- 커서 크기 비교·중복 거르기. server 가 배타 `after` 를 보장한다

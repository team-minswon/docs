# 승인 대기 중 새로고침하면 생각·도구 행이 화면에서 사라진다

> 데이터는 DB 에 있다. **server 와 web 이 서로 상대가 그릴 거라고 믿어서 둘 다 안 그린다.**

- 이슈: [APP-627](https://linear.app/minswon/issue/APP-627)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md) 의 [하면서 나온 것](../../docs/issue-map.md)
- 영향받는 서비스: **heymoa-web** (server 는 안 건드린다)
- 계약 변경: 없음
- 스키마 변경: 없음
- 선행: 없음

## 1. 증상

승인 카드를 기다리는 중에 브라우저를 새로고침하면 그 턴의 **생각·도구 줄이 통째로 없어지고 승인 카드만 남는다.** 답변 본문도 없는데 그쪽은 정상이다 — 아직 안 끝난 턴이라 `ASSISTANT` 행이 없는 것이 설계다.

## 2. 데이터는 있다 — 운영 실측

turnId `0RM8PQ4C0MMXK` 의 `agent_chat_messages`. 승인 대기 정산(`01:50:15`) 시점에 이미 넷이 서 있었다.

```
01:50:04  USER       linear로 alstn113 개발 구독 중단 이슈 등록해보자. 승인할게.
01:50:15  THINKING   이슈 생성에 필요한 팀과 설정을 확인하겠습니다.      ← 승인 대기 정산
01:50:15  TOOL       Linear 팀 목록 · 1건                linear.list_teams
01:50:15  TOOL       Linear 프로젝트·담당자·상태         linear.list_team_options
01:50:15  THINKING   승인된 설정으로 이슈를 생성하겠습니다.
01:51:04  TOOL       김민수님이 거절 → Linear 이슈 만들기 · …           ← 완료 정산
01:51:04  TOOL       사용자가 이 작업을 거절했습니다…
01:51:04  ASSISTANT  승인하신 내용과 기존 선택 프로젝트로 이슈 생성을 재시도하겠습니다.Linear 이슈…
```

서버 로그도 정산 완주를 증명한다. 그 줄은 `writeRows` 를 통과한 뒤에만 찍힌다.

```
agent 채팅 턴을 굳혔습니다: turnId=0RM8PQ4C0MMXK, status=WAITING_APPROVAL, frameCount=29
```

**네 층 중 셋은 결백하다.**

| 층 | |
|---|---|
| heymoa-ai | `thinking_delta` 를 `text` 필드로 낸다 |
| server 파싱 | `thinkingText` 가 `text` 를 읽는다 — 일치 |
| server 저장 | 구간 안 `thinking_delta` → 생각 행, `tool_call_result` → 도구 행. 검사도 있다 |
| server 조회 | 역할로 **안 거른다** |
| **web** | **여기다** |

## 3. 원인

**server** 가 이어받기 커서를 승인 카드의 entry id 로 준다.

```kotlin
// GetAgentChatMessagesService.kt:52
// 카드까지의 행은 정산이 이미 넣었다. 그 뒤부터 재생해야 THINKING·TOOL 이 두 벌로 안 그려진다.
cursor = activeTurn?.let { cursorOf(requireNotNull(it.id)) },
```

**web** 은 그 행들을 히스토리에서 접는다.

```ts
// personal-chat.tsx  visibleMessages
const turnId = stream.state.turnId;
if (!isStreaming || !turnId) return messages;
return messages.filter((m) => m.role === "USER" || m.turnId !== turnId);
```

`isStreaming` 에 `awaiting_approval` 이 들어 있다(`personal-chat.tsx:381`).

```mermaid
flowchart LR
    S["heymoa-server<br/>「카드 앞은 히스토리가 그린다」"] -->|"스트림 재생에서 뺀다"| X["카드 앞의<br/>THINKING · TOOL"]
    W["heymoa-web<br/>「도는 턴은 스트림이 그린다」"] -->|"히스토리에서 뺀다"| X
    X --> N["아무도 안 그린다"]
```

## 4. 각자는 맞다 — 교집합에서만 터진다

| 상황 | 누가 옳나 |
|---|---|
| 새로고침 **없이** 흐르는 턴 | **web** — 브라우저가 계속 붙어 있어 스트림이 다 들고 있다. 히스토리까지 그리면 두 벌 |
| **새로고침 후** 이어받기 | **server** — 카드 앞 행은 이미 DB 에 있으니 재생하면 두 벌 |

**판정 기준이 다른 것이 병이다.** 같은 질문(「카드 앞 행은 누가 그리나」)을 server 는 *커서 유무*로, web 은 *상태 이름*으로 판정한다. 그래서 어긋날 수 있는 조합이 생긴다.

시간 순서를 보면 나중 것이 먼저 것을 몰랐다.

| | | |
|---|---|---|
| 2026-07-24 | APP-113 | web — `isStreaming` 에 `awaiting_approval` 포함 |
| 2026-08-26 | APP-489 | web — `visibleMessages` 필터 |
| 2026-09-03 | APP-541 | **server — `cursor`** |

### web 안에서도 모순이다

`stream-protocol.ts` 의 `resumedState` 주석이 이렇게 적고 있다.

> 본문은 `?after=` 가 부르는 재생이 그리고, **도구·생각은 히스토리의 TOOL·THINKING 행이 그린다.**

`personal-chat.tsx` 는 그 행들을 접는다. **같은 레포 두 파일이 반대로 적혀 있다.**

## 5. 고치는 것 — 판정 기준을 커서 유무로

판정 기준을 server 와 맞춘다. **다만 어느 커서냐가 함정이다.**

### 쓰면 안 되는 커서

`ChatStreamState.cursor` 는 **재생 시작점이 아니다.** `reduceStreamEvent` 가 `id:` 가 붙은 프레임마다 앞으로 민다(`stream-protocol.ts:321,326`).

```ts
cursor: advanceCursor(state.cursor, event.id)
```

처음부터 재생하는 턴도 **첫 프레임에서 non-null 이 된다.** 이 값으로 가르면 접기가 도중에 풀려 두 벌이 그려진다.

### 쓸 커서

히스토리가 준 값이다 — `resumedState` 에 넘기는 바로 그것.

```ts
const cursor = history?.cursor ?? null;   // personal-chat.tsx:495
```

### 갈래가 둘이다

**① 이어받은 턴** — `cursor != null`. 재생이 카드 뒤부터 오므로 그 앞은 히스토리가 유일한 출처다.

**② TTL 이 지난 승인 대기** — `cursor == null` **인데도 접으면 안 된다.**

턴 스트림 키는 600초에 사라지고 **승인 대기 중에는 쓰기가 없어 수명이 안 갱신된다**(`AgentChatStreamKeys.TTL`). 10분 넘게 선 카드는 `cursorOf` 가 빈 스트림을 읽어 `cursor = null` 로 온다. 그런데 승인 대기는 **스트림을 아예 안 연다** — 접으면 또 아무도 안 그린다.

그래서 상태 이름을 빼는 게 아니라 **`streaming` 하나로 좁힌다.**

```ts
const visibleMessages = useMemo(() => {
  const turnId = stream.state.turnId;
  if (stream.state.phase !== "streaming" || !turnId || cursor !== null) {
    return messages;
  }
  return messages.filter((m) => m.role === "USER" || m.turnId !== turnId);
}, [cursor, messages, stream.state.phase, stream.state.turnId]);
```

접는 것은 **「`streaming` 이고 재생이 턴의 처음부터 오는 경우」 하나뿐**이다. 나머지는 전부 히스토리가 그린다.

`resumedState` 주석과 `personal-chat.tsx` 중 **틀린 쪽은 `personal-chat.tsx` 였다** — 「server 가 흐르는 동안 tee 한다」고 적혀 있었는데, 행을 쓰는 곳은 `SettleAgentChatTurnHandler.writeRows` 하나뿐이고 **정산 때만 돈다.**

## 6. 같이 나온 것 — 토큰 없이 중지

`stopTurn` 이 취소 뒤 로컬 사본을 안 버려서, 히스토리를 다 읽었는데도 생각 줄이 **스트림·히스토리에서 한 벌씩** 선다(실측 2벌). 히스토리가 그 턴을 다 반영했으면 사본을 버린다.

근거: `SettleAgentChatTurnHandler.kt` — `CANCELLED` 는 부분 답이 있을 때만 `ASSISTANT` 행을 쓰지만, THINKING·TOOL 행은 그와 **무관하게** 굳는다.

## 7. 그룹 채팅은 없다

`useChatStream()` 소비자는 `personal-chat.tsx` 하나이고 `visibleMessages` 도 하나다. 「범위 지정」은 같은 화면 안의 칩이다. **이 spec 이 처음에 그룹 채팅을 가정한 것이 틀렸다.**

## 8. 검사를 먼저 쓴다

**이 경로를 덮는 검사가 없어서 안 잡혔다.**

- [ ] 이어받은 턴(`cursor != null`)에서 히스토리의 `THINKING`·`TOOL` 행이 그려진다
- [ ] **TTL 만료 승인 대기**(`cursor == null`, `phase != streaming`)에서도 그려진다
- [ ] 새로 시작한 턴(`streaming` · `cursor == null`)에서는 여전히 접혀서 **두 벌이 안 된다**
- [ ] 승인 카드는 모든 경우에 한 번만 선다
- [ ] 토큰 없이 중지한 턴의 생각 줄이 한 벌이다

기존 「진행 중 턴의 도구 카드를 두 벌 안 그린다」 검사는 `cursor` 를 non-null 로 두고 겹침을 재현하는데, **server 계약상 불가능한 조합**이다. `null` 로 바로잡는다.

## 9. 안 하는 것

- **server 는 안 건드린다.** 커서 설계가 맞다 — 카드 앞 행을 두 번 보낼 이유가 없다
- **`isStreaming` 에서 `awaiting_approval` 을 빼지 않는다.** 그 값은 컴포저 잠금·전송 차단에도 쓰여서, 빼면 승인 대기 중에 다음 질문을 보낼 수 있게 된다

## 10. 성공 기준

- [ ] 승인 대기 중 새로고침하면 그 턴의 생각·도구 줄이 그대로 남는다
- [ ] 10분 넘게 선 카드에서도 같다
- [ ] 새로고침 없이 승인 카드까지 간 화면에서 같은 줄이 두 벌로 안 그려진다
- [ ] `pnpm test` · `pnpm lint` · `pnpm typecheck` 초록

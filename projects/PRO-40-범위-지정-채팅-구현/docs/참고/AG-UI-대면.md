# 참고 — AG-UI 와 대면해 본 것

> **참고자료입니다.** 우리 판정은
> [결정 · 이벤트 이름을 AG-UI 에 안 맞춘다](../원장/결정.md#-이벤트-이름을-ag-ui-에-안-맞춘다-t-15--확정),
> 지금 선 위에 무엇이 흐르는지는 [03-계약](../03-계약.md)입니다.
>
> **이 폴더에서 유일하게 「바깥 규격」입니다.** 나머지 셋은 우리 것을 들여다본 기록입니다.

## 무엇을 언제 읽었나

**2026-08-25 에 읽었습니다.** 바깥 문서는 바뀝니다 — 나중에 이 문서가 실제와
어긋나면 그 사이에 저쪽이 움직인 것입니다.

| 읽은 페이지 | 무엇을 가져왔나 |
| --- | --- |
| <https://docs.ag-ui.com/> | AG-UI 가 무엇인가 · 어떤 프레임워크가 붙어 있나 |
| <https://docs.ag-ui.com/concepts/events> | 갈래별 이벤트 목록과 각 이벤트가 싣는 필드 |
| <https://docs.ag-ui.com/sdk/js/core/events> | `EventType` enum 원문 · 인터페이스 필드 |

**아래 「AG-UI 는」으로 시작하는 것은 저 세 페이지에서 읽은 것이고,
「우리는」으로 시작하는 것은 우리 판단입니다.** 섞으면 다음 사람이 어느 쪽이
규격인지 모릅니다.

---

## AG-UI 는 — 이벤트가 26종, 갈래 이름은 페이지마다 조금 다르다

`sdk/js/core/events` 의 `EventType` enum 에 **26개**가 선언돼 있습니다(그 페이지의
enum 블록을 센 것입니다). 같은 페이지에 **Deprecated Events** 절이 따로 있고
`TEXT_MESSAGE_CHUNK` · `TOOL_CALL_CHUNK` 가 인터페이스로만 남아 enum 에는 없습니다.

```
Lifecycle        RUN_STARTED  RUN_FINISHED  RUN_ERROR  STEP_STARTED  STEP_FINISHED
Text Message     TEXT_MESSAGE_START  TEXT_MESSAGE_CONTENT  TEXT_MESSAGE_END
Tool Call        TOOL_CALL_START  TOOL_CALL_ARGS  TOOL_CALL_END  TOOL_CALL_RESULT
State            STATE_SNAPSHOT  STATE_DELTA  MESSAGES_SNAPSHOT
Activity         ACTIVITY_SNAPSHOT  ACTIVITY_DELTA
Reasoning        REASONING_START  REASONING_MESSAGE_START  REASONING_MESSAGE_CONTENT
                 REASONING_MESSAGE_END  REASONING_MESSAGE_CHUNK  REASONING_END
                 REASONING_ENCRYPTED_VALUE
Special          RAW  CUSTOM
```

**두 페이지가 갈래를 다르게 묶습니다.** `sdk/js/core/events` 의 절 제목은
Lifecycle · Text Message · Tool Call · State Management · Reasoning · Special ·
Deprecated 이고, `concepts/events` 는 Activity 를 State 에서 떼어 따로 세우고
`MetaEvent` 를 **Draft** 로 둡니다. 저쪽도 아직 움직이는 중이라는 뜻이라
**둘 다 적어 둡니다.**

---

## 대면표 — 우리 14종을 AG-UI 옆에 세우면

우리 이벤트는 선 위에 **14종**입니다. 목록은 [03-계약](../03-계약.md#늘어나는-이벤트)에
있고 여기서는 대응만 봅니다.

| 우리 | AG-UI | 갈래 | 어떻게 다른가 |
| --- | --- | --- | --- |
| `turn_started` | `RUN_STARTED` | Lifecycle | 대응 |
| `message_start` | `TEXT_MESSAGE_START` | Text Message | AG-UI 는 `role` 을 싣습니다. **우리는 안 싣습니다** — 늘 assistant 입니다 |
| `token` | `TEXT_MESSAGE_CONTENT` | Text Message | 대응. 둘 다 델타이고 누적본이 아닙니다 |
| `message_end` | `TEXT_MESSAGE_END` + `RUN_FINISHED` | Text Message · Lifecycle | **우리가 둘을 하나로 접었습니다.** 답이 끝나는 것이 곧 턴이 끝나는 것이라 → [정정 J-07](../원장/정정.md) |
| `thinking_delta` | `REASONING_MESSAGE_CONTENT` | Reasoning | 대응. **우리에게는 시작·끝 괄호가 없습니다** |
| `tool_call_start` | `TOOL_CALL_START` + `TOOL_CALL_ARGS` | Tool Call | **우리가 둘을 하나로 접었습니다** — 아래 ② |
| `tool_call_result` | `TOOL_CALL_RESULT` + `TOOL_CALL_END` | Tool Call | 우리가 둘을 하나로 접었습니다 |
| `error` | `RUN_ERROR` | Lifecycle | AG-UI 는 하나입니다. **우리는 둘로 갈랐습니다** — 아래 |
| `turn_failed` | `RUN_ERROR` | Lifecycle | 위와 같은 자리 |
| `turn_cancelled` | **없음** | — | 우리 것 |
| `tool_approval_request` | **없음** | — | 우리 것 |
| `tool_approval_resolved` | **없음** | — | 우리 것 |
| `message_snapshot` | **이름만 닮았습니다** | — | 아래 ⚠️ |
| `stream_resync` | **없음** | — | 우리 것 |

### ⚠️ `message_snapshot` 과 `MESSAGES_SNAPSHOT` 은 **다른 것입니다**

같은 말처럼 보이는데 싣는 것이 다릅니다.

|  | 무엇을 싣나 |
| --- | --- |
| AG-UI `MESSAGES_SNAPSHOT` | **메시지 목록 전부**(`messages: Message[]`). 대화를 통째로 갈아끼웁니다 |
| 우리 `message_snapshot` | **한 턴의 누적 텍스트**(`turnId` + `text`). 이어받을 때 그 턴만 메꿉니다 |

**이름을 맞추려다 이 둘을 겹쳐 부르면 제일 나쁩니다** — AG-UI 를 아는 사람이
「대화 전체가 온다」고 읽고 화면을 그렇게 짭니다.

### `error` 를 둘로 가른 이유 — 우리 판단

AG-UI 는 `RUN_ERROR` 하나입니다. 우리는 **`error`(ai 가 낸 원인)** 와
**`turn_failed`(server 가 내린 판정)** 로 갈랐습니다. ai 의 코드 공간은 프롬프트·모델·
도구가 늘 때마다 같이 늘어서 화면 분기의 근거로 못 쓰기 때문입니다 —
`TurnFailureCode` 는 닫힌 집합입니다. 자세한 것은
[05-실패와-복구](../05-실패와-복구.md).

---

## AG-UI 에 있고 우리에게 없는 것

| AG-UI | 우리에게 왜 없나 |
| --- | --- |
| `STEP_STARTED` · `STEP_FINISHED` | 그래프 노드 이름을 선에 노출하는 것이라 **ai 내부가 새어 나옵니다** |
| `STATE_SNAPSHOT` · `STATE_DELTA` | web 과 공유하는 에이전트 상태가 없습니다 |
| `ACTIVITY_SNAPSHOT` · `ACTIVITY_DELTA` | 위와 같습니다 |
| `TOOL_CALL_END` | `tool_call_result` 가 끝을 말합니다. 갈라도 화면이 안 갈립니다 |
| `REASONING_START` · `REASONING_END` | 지금은 델타 하나가 곧 한 덩어리라 괄호가 셀 것이 없습니다 |
| `REASONING_ENCRYPTED_VALUE` | 생각을 암호화해 되돌려 주는 요구가 없습니다 |
| `RAW` · `CUSTOM` | 모르는 이벤트를 통과시키는 자리가 이미 있습니다 — web 리듀서의 `default:` |
| `RUN_FINISHED.usage` | 토큰 사용량을 아직 안 잽니다 |
| `parentMessageId`(도구 호출 → 메시지) | 도구 호출을 메시지에 안 잇습니다 |

**전부 「없어도 화면이 안 빕니다」입니다.** 이번에 채우는 둘은 없으면 **화면이 비어서**
골랐습니다.

## 우리에게 있고 AG-UI 에 없는 것 — **이어받기 3계단**

> **읽는 날 주의.** 이 대면은 2026-08-25 기준이고, 그 뒤 **`message_snapshot` 이 걷혀 2계단이
> 됐습니다**(좌표 없는 본문이라 재생과 이어 붙일 수 없었습니다). 아래는 대면 시점의 기록
> 그대로 둡니다 — **판정의 근거는 그대로입니다.** 남은 둘(`seq` · `stream_resync`)도 AG-UI 에
> 대응물이 없습니다. 경위는 [이벤트 로그](../06-이벤트-로그.md).

```
모든 프레임의 seq       어디까지 받았나
message_snapshot        버퍼가 못 덮는 지점 — 그 턴의 누적 텍스트를 준다
stream_resync           그것도 없을 때 — 「히스토리부터 다시 읽어라」
```

AG-UI 는 **「연결이 끊겼다가 이어받는다」를 프로토콜에 안 둡니다.** 그 페이지들에
재개·커서·재동기화에 해당하는 이벤트가 없고, 끊김은 transport 쪽 일로 남습니다.

우리는 **탭을 닫아도 사는 것**이 이 작업 전체의 인수 조건이라
([결정 · 턴은 탭을 닫아도 산다](../원장/결정.md#-턴은-탭을-닫아도-산다))
그 셋이 계약 위에 있습니다. 그리고 **승인 2종**도 AG-UI 에 없습니다 —
사람이 도구 실행을 승인하는 자리를 AG-UI 는 이벤트로 안 두었습니다.

---

## 왜 이름은 안 바꾸나 — **셋이 각각으로 충분합니다**

판정은 [결정 · 이벤트 이름을 AG-UI 에 안 맞춘다](../원장/결정.md#-이벤트-이름을-ag-ui-에-안-맞춘다-t-15--확정)에
있습니다. 근거가 여기입니다.

**하나 · 우리 계약 위에 세 저장소가 이미 지어져 있습니다.** 이름을 갈면 ai 의 wire
모델부터 server 릴레이, web 리듀서의 분기, 목, e2e 까지 한 번에 움직입니다.
**얻는 것이 이름뿐입니다.**

**둘 · 그쪽 라이브러리를 어차피 못 씁니다.** AG-UI 의 SDK 는 TypeScript · Python 등이고
우리 릴레이는 **Kotlin** 입니다. 이름을 맞춰도 붙일 것이 없습니다 — 이름만 같고
직접 짠 코드가 그대로 남습니다.

**셋 · 이어받기 3계단이 저쪽에 없습니다.** 위에서 봤듯 `seq` · `message_snapshot` ·
`stream_resync` 에 대응하는 것이 AG-UI 에 없습니다. 이름을 다 맞춰도 **우리 계약의
절반은 여전히 우리 이름**이라, 「AG-UI 를 따른다」고 말할 수 없는 상태는 그대로입니다.
반쯤 맞춘 이름이 제일 나쁩니다 — 아는 사람이 **모르는 것까지 안다고 착각합니다.**

### 대신 한 것 — **용어를 맞춥니다**

이름은 그대로 두고 **말을 그쪽 것으로 씁니다.** AG-UI 를 아는 사람이 우리 문서를 읽고
바로 알아보게 하는 것이 목적입니다.

| 우리가 들여온 말 | 어디에 쓰나 |
| --- | --- |
| 갈래 이름 (Lifecycle · Text Message · Tool Call · State · Reasoning · Special) | 이 대면표 · [03-계약](../03-계약.md) |
| **Reasoning 은 자기 role 을 가진 메시지다** | 생각을 도구 행의 필드가 아니라 **제 행**으로 남기는 근거 — 아래 ① |
| **Tool Call 은 인자를 선에 싣는다** (`TOOL_CALL_ARGS`) | 승인 카드가 무엇을 승인하는지 보여주는 근거 — 아래 ② |

**억지로 다 갈지는 않았습니다.** 우리 쪽이 더 정확한 말이 있으면 그것을 두고 위
대면표에 대응만 적었습니다 — `thinking_delta` 를 `reasoning_*` 로 부르지 않는 것,
`turn` 을 `run` 으로 부르지 않는 것이 그것입니다.

---

## 대면해서 채운 둘

### ① 생각에 **제 자리**를 준다

**AG-UI 는** `REASONING_MESSAGE_START` 에 `role: "reasoning"` 을 싣습니다. 즉 생각이
**도구에 딸린 필드가 아니라 메시지 한 종류**입니다.

**우리는** 그 말이 맞다고 봤습니다. 지금 ai 는 생각을 **도구 호출이 확정될 때** 흘리지만
그것은 ai 의 현재 판단이지 생각의 성질이 아닙니다 — 도구 없는 턴에서도 나올 수 있습니다.
그래서 **도구 행의 필드로 안 박고 메시지 role 을 하나 더합니다.**

계약이 어떻게 바뀌는지는 [03-계약 · 생각이 히스토리에 남는다](../03-계약.md#생각이-히스토리에-남는다),
저장 자리는 [04-저장](../04-저장/README.md).

### ② 도구 인자를 선에 싣는다

**AG-UI 는** `TOOL_CALL_START` 다음에 `TOOL_CALL_ARGS` 를 **델타로** 흘립니다
(`toolCallId` + `delta`, 부분 JSON 문자열). 모델이 인자를 토큰 단위로 뱉기 때문입니다.

**우리는** 델타로 안 쪼갭니다. ai 가 `tool_call_start` 를 낼 시점에 인자를 **이미 통째로**
갖고 있어서, 쪼갰다 다시 합치는 것이 순수한 손해입니다. **`tool_call_start` 에 통째로
싣습니다.**

이것이 채우는 구멍은 **승인 카드입니다.** 지금 카드는 `{approvalId, tool, summary}`
만 받아서 「어느 프로젝트에 어떤 설명으로 만드는지」를 못 보여줍니다 —
**사용자가 무엇을 승인하는지 모르는 채 누르고 있습니다.**

계약은 [03-계약 · 도구 인자가 선을 탄다](../03-계약.md#도구-인자가-선을-탄다).

## 대면해서 나왔지만 **이번에 안 채우는 것**

위 「AG-UI 에 있고 우리에게 없는 것」 표가 그대로 그 목록입니다.
**하나도 화면을 비우지 않아서** 미뤘습니다. 미결로 세지도 않습니다 —
「다음에 정해야 답이 나오는 것」이 아니라 **필요해지면 그때 더하는 것**입니다.

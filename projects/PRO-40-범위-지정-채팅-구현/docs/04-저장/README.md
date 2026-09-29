# 04. 저장 — 무엇이 어디에

> 갱신: 2026-08-25 · 다이어그램 색: [README](../README.md#다이어그램-색)
>
> 출처: Flyway `V33`~`V36` · alembic `0001`~`0006` · [참고 · agent chat ERD](../참고/agent-chat-ERD.md)

## 어디를 볼 것인가

| 궁금한 것                   | 여기로                                                             |
| --------------------------- | ------------------------------------------------------------------ |
| 무엇이 어디에 언제 남나     | **이 문서 아래** — 먼저 이것부터                                   |
| 왜 그렇게 갈랐나            | [소유-기준.md](소유-기준.md)                                       |
| `heymoa` 가 어떤 모양인가   | [heymoa.md](heymoa.md)                                             |
| `heymoa_ai` 에 무엇이 남나  | [heymoa-ai.md](heymoa-ai.md) — 스키마는 그대로, 삭제 경로가 없다   |

|                     | DB                   | 마이그레이션 | 이 작업에서                    |
| ------------------- | -------------------- | ------------ | ------------------------------ |
| [heymoa](heymoa.md) | `heymoa` (Spring)    | Flyway       | **바뀐다** — `V33`~`V36`       |
| [heymoa-ai](heymoa-ai.md) | `heymoa_ai` (Python) | alembic  | **안 바뀐다**                  |

---

## 무엇이 어디에 언제 남나

```mermaid
flowchart TB
    E["이벤트가 하나 나온다"] --> D{"종류"}

    D -->|"토큰 · 생각 · 도구 프레임"| B[("이벤트 버퍼 + 로그<br/>프로세스 메모리")]
    D -->|"질문"| U[("agent_chat_messages<br/>role=USER")]
    D -->|"최종 답변"| M[("agent_chat_messages<br/>role=ASSISTANT")]
    D -->|"도구 결과"| T[("agent_chat_messages<br/>role=TOOL")]
    D -->|"생각 문장"| K[("agent_chat_messages<br/>role=THINKING")]
    D -->|"승인 요청·결정"| A[("agent_chat_approvals")]
    D -->|"하트비트"| X["저장 안 함<br/>seq 도 안 먹는다"]
    D -->|"그래프 상태"| C[("heymoa_ai<br/>checkpoints")]

    B -.->|"확정된 턴의 것을 5분 뒤 버린다"| GONE["사라진다"]

    classDef store fill:#f1f5f9,stroke:#94a3b8,color:#334155
    classDef python fill:#cdeee9,stroke:#009688,color:#0d4b45
    class B,U,M,T,K,A store
    class C python
```

| 무엇            | 어디                                             | 언제                          | 영속                          |
| --------------- | ------------------------------------------------ | ----------------------------- | ----------------------------- |
| **프레임 전부** | 이벤트 버퍼 + 로그 (**메모리**)                  | 발행할 때마다 · 1.5초마다 굳힘 | ❌ 확정 뒤 5분                |
| **질문**        | `agent_chat_messages` (USER) + `scope` JSONB     | 스트림 **열기 전**            | ✅                            |
| **생각**        | `agent_chat_messages` (THINKING)                 | 흘린 문장이 끝날 때           | ✅                            |
| **도구 기록**   | `agent_chat_messages` (TOOL)                     | 결과 이벤트마다               | ✅                            |
| **최종 답변**   | `agent_chat_messages` (ASSISTANT) + `refs` JSONB | `message_end` 때 한 번        | ✅                            |
| **승인**        | `agent_chat_approvals` (+ `args`)                | 요청 시 · 결정 시             | ✅ 감사 대상                  |
| **턴 상태**     | `agent_chat_turns`                               | 시작 · 1.5초마다 touch · 확정 | ✅                            |
| **하트비트**    | —                                                | —                             | ❌ `seq` 도 안 먹는다         |
| **그래프 상태** | `heymoa_ai.checkpoints`                          | 노드(super-step) 경계마다     | ✅ **지우는 경로가 없다**     |

**흐를 때 보이는 것과 끝난 뒤 보이는 것이 같은 모양입니다.** 흐르는 동안은 로그가, 끝난 뒤에는
메시지 행이 같은 화면을 그립니다 — 생각과 도구 기록이 양쪽에 남는 것은 그 요구가 만든 것입니다.

---

## 이벤트 로그 — 프로세스 메모리에 산다

**토큰 델타까지 번호 붙은 프레임으로 append-only 로그에 넣습니다.** 재접속은 「커서보다 큰 것을
재생」 하나로 끝납니다([01-턴 §6](../01-턴.md#6-커서--seq)).

**그 로그는 DB 표가 아니라 프로세스 메모리입니다.** 인터페이스 넷(`appendAll` · `readAfter` ·
`maxSeq` · `deleteSettledBefore`) 뒤에 `InMemoryAgentChatEventLog` 하나가 섭니다.

```mermaid
flowchart TB
    subgraph MEM["프로세스 메모리 — 대화 단위, ConcurrentHashMap"]
        direction TB
        RING["AgentChatEventBuffer<br/>링 512 · 팬아웃 전용<br/>살아 있는 구독자에게 즉시"]
        LOG["InMemoryAgentChatEventLog<br/>확정 턴 2,000 · 폭주 방어 20,000<br/>버린 마지막 seq = floor"]
    end
    subgraph DB["Postgres — 영구"]
        direction TB
        CHATS["agent_chats<br/>last_seq · 번호 블록"]
        TURNS["agent_chat_turns<br/>status · updated_at"]
        MSGS["agent_chat_messages<br/>USER · ASSISTANT · TOOL · THINKING"]
    end

    RING -->|"1.5초 · terminal 은 즉시"| LOG
    LOG -.->|"deleteSettledBefore · 5분"| GONE(["버린다"])
    TURNS -.->|"도는 턴이면 안 버린다"| LOG

    classDef store fill:#f1f5f9,stroke:#94a3b8,color:#334155
    classDef gone fill:#fde8e4,stroke:#c0553a,color:#5c2415
    class RING,LOG,CHATS,TURNS,MSGS store
    class GONE gone
```

### 왜 표를 안 만드나 — 근거 다섯

|                                       |                                                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **① 5분 뒤 지울 거면 버퍼다**         | 보관 기간이 `LOG_RETENTION` 5분이다. 그 자체가 「안 굳혀도 된다」는 신호다                             |
| **② 릴레이가 인프로세스다**           | 재시작하면 턴 **자체**가 죽는다. 표는 이미 죽은 턴의 반쪽을 보여줄 뿐이다                              |
| **③ 팬아웃이 여전히 인메모리다**      | 표로 해도 다른 JVM 에 붙은 재개는 굳은 데까지 재생하고 그 뒤가 안 온다 — 다중 인스턴스는 표로도 반쪽이다 |
| **④ 창이 좁다**                       | `STALE_WINDOW` 가 5분이라 「살아 있는 턴 + 5분 넘는 공백」이라는 창 자체가 좁다                        |
| **⑤ 업계에 전례가 없다**              | 토큰 단위를 굳히는 곳들은 Redis 에 넣고 DB 에는 스트림 id 하나만 둔다. **토큰 단위 Postgres insert 를 하는 곳을 못 찾았다** |

**표가 사 주는 것은 「정확성」이 아니라 「더 오래·더 넓게 재생할 수 있음」 하나**이고,
①~④ 가 그 하나를 전부 얇게 만듭니다.

> **⑤ 의 출처는 반쪽입니다.** Linear 의 공개 문서(2026-08-25 확인)는 확인했지만 — 저쪽은 활동
> 행이 굵고(`thought`·`action`·`response`) **토큰을 아예 안 흘립니다** — Vercel·Stardrift 쪽은
> **조사 메모가 이 저장소에 없습니다.** 판정 근거로 쓴 이상 적지만, 링크를 못 다는 항목이라는
> 것을 같이 적습니다. 되짚을 때는 다시 확인하십시오.
>
> Linear 원문: <https://linear.app/developers/agent-interaction> ·
> <https://linear.app/developers/agents> · <https://linear.app/developers/webhooks> ·
> <https://github.com/wzhudev/reverse-linear-sync-engine>
>
> **가져온 것은 전송이 아니라 알고리즘입니다** — append-only 활동 로그와 `lastSyncId` 커서로
> **빠진 델타만** 요청하는 재연결 핸드셰이크. 스냅숏도 폴링 폴백도 없습니다. 전송 방식은 저쪽도
> 우리와 다르고(에이전트 쪽 채널은 웹훅과 GraphQL mutation 이고, WebSocket 은 앱 전체의 sync
> engine 입니다) 그 알고리즘은 전송과 무관합니다. **커서를 전역 번호로 바꾸는 것도 안 가져
> 옵니다** — 저쪽 `lastSyncId` 가 전역인 이유는 앱 전체를 동기화하기 때문이고, 우리가 따라가면
> 관계없는 변화가 커서를 밀어 **대화 하나가 늘 뒤처져 보입니다.**

### 상한 둘 — 하나로는 안 된다

|                       | 값         | 무엇                                                                                                  |
| --------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `SETTLED_EVENTS_KEPT` | **2,000**  | 대화당 들고 있는 프레임 수. 넘으면 **확정된 턴의 것부터** 앞에서 버린다. **살아 있는 턴의 프레임은 개수로 안 버린다** |
| `SAFETY_VALVE_EVENTS` | **20,000** | 살아 있는 턴이라도 여기를 넘기면 앞에서 버린다. **보관 정책이 아니라 폭주 방어다** — 평시에 닿으면 안 된다 |

개수 하나로 앞에서 버리면 **긴 답 하나가 자기 앞부분을 스스로 버리고**, 그 상태로 옛 커서가
붙으면 중간이 빠진 목록이 나갑니다. 브라우저는 그걸 그냥 이어 붙이므로 **오류 없이 본문에
구멍이 납니다** — 이 설계가 없애려던 실패 그 자체입니다.

**링 버퍼의 512(`MAX_BUFFERED_EVENTS`)는 다른 상한입니다.** 링은 팬아웃이라 개수로 잘라도 그
앞을 로그 재생이 채우고, 로그는 「나중에 붙은 쪽이 읽는 과거」라 **도는 턴의 프레임을 개수로
못 자릅니다.**

**상한을 넘겨도 턴은 안 죽습니다.** 앞부터 버리고 그 구간의 **재생만** 포기하며, 버린 마지막
번호를 **바닥에 기록해** 재접속에 알립니다 →
[05-실패와-복구 §5](../05-실패와-복구.md#5-밀린-구독자--재생과-바닥).

### 무엇이 실측이고 무엇이 감인가

**실측은 하나뿐입니다.**

- **한글 델타 프레임 하나가 SSE 와이어로 45바이트**입니다(payload 19 + `id:`·`event:`·`data:`
  프레이밍 26). `AgentChatEventBufferTest` 가 그 값을 못박고 실제로 나가는 프레임을 렌더해 대조하며,
  그 값으로 **동시 대화 200개 × 링 512 의 와이어 총량이 16MB 아래**임을 단언합니다 — 모양이 바뀌면 그
  자리가 빨개집니다
- **와이어는 하한입니다.** 메모리에 남는 객체는 선에 안 나가는 `seq`·`turnId`·`chatId` 를 그대로
  들고 있고 문자열 헤더도 붙습니다. **힙 크기는 안 쟀습니다**
- **답 하나가 프레임을 몇 개 내는지도 안 쟀습니다.** 그래서 로그 상한 둘(2,000 · 20,000)이
  **전부 감입니다** — 512 가 「복구가 닿는 거리」였고 기준이 「살아 있는 턴의 답 하나가 통째로
  들어갈 만큼」으로 바뀌었을 뿐입니다
- **다만 재는 법은 이미 있습니다.** 릴레이가 턴마다 종료 로그에 `eventCount` 를 찍습니다
  (`RelayAgentChatMessageService`). **프레임 수 = 그 값**이므로, 그 로그만 읽으면 됩니다.
  재고 나면 근거 있는 값으로 바꿉니다

**전체 메모리는 대화 수가 아니라 동시 턴 수에 묶입니다.** 조용한 대화는 5분에 통째로 버려지고,
도는 턴은 executor 상한 32 로 이미 묶여 있습니다.

### 트리밍

확정된 턴의 프레임을 `LOG_RETENTION`(**5분**) 뒤에 버립니다. **스케줄러를 새로 안 만듭니다** —
워치독 tick(기본 1분)이 이미 버퍼의 유휴 청소를 부르므로 그 옆에 붙입니다.

**도는 턴(`IN_PROGRESS`·`WAITING_APPROVAL`)이 있으면 아무리 조용해도 안 버립니다** — 승인 카드를
띄운 채 오래 나갔다 온 사람이 답의 앞부분을 잃으면 안 됩니다. 그래서 이 청소만은 조용한지 본
**뒤에** 턴 행을 한 번 읽습니다.

> **5분은 감입니다.** 「돌아왔을 때 이어 보고 싶은 최대 공백」을 잰 적이 없습니다. 같은 자리의
> 이웃 둘(`STALE_WINDOW` · `BUFFER_RETENTION`)이 5분이라 거기 맞췄습니다. 넘겨서 붙은 재접속이
> 잃는 것은 **재생뿐**입니다 — 완성된 답과 도구·생각 기록은 `agent_chat_messages` 에 영구히
> 남습니다.

### 히스토리 테이블과 안 합친다

`agent_chat_messages` 를 로그와 합치지 **않습니다.** 로그는 토큰 프레임이 들어 있어 트리밍이
필수이고 히스토리는 영구입니다 — **수명이 다른 둘을 한 자리에 넣으면 보관 정책이 두 개가
됩니다.** 지금은 **영구한 쪽만 표에 있고, 5분짜리는 아예 디스크에 안 갑니다.**

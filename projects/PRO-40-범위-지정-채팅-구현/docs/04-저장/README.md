# 04. 저장 — 무엇이 어디에

> 출처: `V8`·`V10`·`V13`·`V14`·`V18` → **`V30__scope_chat.sql`** · **`V31__agent_chat_turns.sql`** · **`V32__agent_chat_approval_turn.sql`** · alembic `0001`~`0006`
> · [참고 · agent chat ERD](../참고/agent-chat-ERD.md)
>
> **이것도 확정이 아닙니다.** [결정](../원장/결정.md) · [미결](../원장/미결.md) 에 걸려 있습니다.

## 어디를 볼 것인가

| 궁금한 것                   | 여기로                                                           |
| --------------------------- | ---------------------------------------------------------------- |
| 무엇이 어디에 언제 남나     | **이 문서 아래** — 먼저 이것부터                                 |
| 왜 그렇게 갈랐나            | [소유-기준.md](소유-기준.md)                                     |
| `heymoa` 가 어떻게 바뀌었나 | [heymoa-바뀐-것.md](heymoa-바뀐-것.md) — **구현한 것**           |
| 다 받으면 어떤 모양인가     | [heymoa-목표-모양.md](heymoa-목표-모양.md) — **구현 안 한 것**   |
| `heymoa_ai` 에 무엇이 남나  | [heymoa-ai.md](heymoa-ai.md) — 스키마는 그대로, 삭제 경로가 없다 |

|                                     | DB                   | 마이그레이션 | PRO-40에서                           |
| ----------------------------------- | -------------------- | ------------ | ------------------------------------ |
| [heymoa-바뀐-것](heymoa-바뀐-것.md) | `heymoa` (Spring)    | Flyway       | **바뀐다** — A로 한 번, B로 또 한 번 |
| [heymoa-ai](heymoa-ai.md)           | `heymoa_ai` (Python) | alembic      | **안 바뀐다**                        |

---

## 무엇이 어디에 언제 남나

## 한 장으로

```mermaid
flowchart TB
    E["이벤트가 하나 나온다"] --> D{"종류"}

    D -->|"토큰 델타"| B[("이벤트 버퍼<br/>메모리")]
    D -->|"누적 텍스트"| F[("agent_chat_turns<br/>partial_text")]
    D -->|"최종 답변"| M[("agent_chat_messages<br/>role=ASSISTANT")]
    D -->|"도구 결과"| T[("agent_chat_messages<br/>role=TOOL")]
    D -->|"승인 요청·결정"| A[("agent_chat_approvals")]
    D -->|"하트비트"| X["저장 안 함<br/>seq 도 안 먹는다"]
    D -->|"그래프 상태"| C[("heymoa_ai<br/>checkpoints")]

    B -.->|"턴이 끝나면 비운다"| GONE["사라진다"]

    classDef store fill:#f1f5f9,stroke:#94a3b8,color:#334155
    classDef python fill:#cdeee9,stroke:#009688,color:#0d4b45
    class B,F,M,T,A store
    class C python
```

## 표로

| 무엇             | 어디                                             | 언제                          | 영속                                                    |
| ---------------- | ------------------------------------------------ | ----------------------------- | ------------------------------------------------------- |
| **토큰 델타**    | 이벤트 버퍼 (**메모리**)                         | 흐를 때마다                   | ❌ 턴이 끝나면 비운다                                   |
| **누적 텍스트**  | `agent_chat_turns.partial_text`                  | **1~2초마다 flush**           | ✅ 턴이 살아 있는 동안                                  |
| **`updated_at`** | `agent_chat_turns`                               | **누적본을 저장할 때 같이**   | ✅ 워치독의 근거. 델타마다 쓰면 [J-01](../원장/정정.md) |
| **질문**         | `agent_chat_messages` (USER) + `scope` JSONB     | 스트림 **열기 전**            | ✅                                                      |
| **도구 기록**    | `agent_chat_messages` (TOOL)                     | 결과 이벤트마다               | ✅                                                      |
| **최종 답변**    | `agent_chat_messages` (ASSISTANT) + `refs` JSONB | `message_end` 때 한 번        | ✅                                                      |
| **승인**         | `agent_chat_approvals`                           | 요청 시 · 결정 시             | ✅ 감사 대상                                            |
| **도구 실행**    | `tool_executions` (T-17)                         | 실행 직전 (멱등키)            | ✅ 감사 대상                                            |
| **하트비트**     | —                                                | —                             | ❌ `seq`도 안 먹는다                                    |
| **그래프 상태**  | `heymoa_ai.checkpoints`                          | **노드(super-step) 경계마다** | ✅ 지우는 경로 없음 (S-15)                              |

**모든 토큰을 DB 행 하나씩 저장하지 않습니다.** 답 한 번에 수백 행이 되고, 그 쓰기 증폭이
이 설계의 알려진 함정입니다.

## 델타는 세 곳 어디에도 영구히 안 남는다

```mermaid
flowchart LR
    O["OpenAI chunk"] --> P["ai · astream"]
    P -->|"TextDelta → SSE"| S["server"]
    P -->|"노드가 끝날 때 상태 병합"| CP[("heymoa_ai<br/>checkpoints")]
    S -->|"id: 줄에 seq, data 는 그대로"| W["web"]
    S -->|"publish"| BUF[("이벤트 버퍼<br/>메모리")]
    S -->|"1~2초"| PT[("partial_text")]
    S -->|"message_end 때 한 번"| MSG[("agent_chat_messages")]
    W -->|"화면용으로만 쌓음"| UI["blocks[]"]
    UI -.->|"message_end.content 로 갈아끼우고 버림"| GONE["사라진다"]

    classDef browser fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef spring fill:#e8f5d0,stroke:#6db33f,color:#33501a
    classDef python fill:#cdeee9,stroke:#009688,color:#0d4b45
    classDef external fill:#e5e7eb,stroke:#9ca3af,color:#374151
    classDef store fill:#f1f5f9,stroke:#94a3b8,color:#334155
    class W,UI browser
    class S spring
    class P python
    class O external
    class CP,BUF,PT,MSG store
```

**`message_end.content`가 토큰 합을 이깁니다.** 히스토리의 ASSISTANT 행은 `content`
하나뿐이라, web이 스트림 끝에 `content`로 갈아끼우면 **새로고침 뒤와 글자 단위로 같아집니다.**

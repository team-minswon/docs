# 공유 Agent 채팅 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

## 1. 목적과 참여자

공유 채팅은 진행 중인 note 회의에서 한 멤버가 Agent에 질문하고 다른 멤버가 히스토리와 잠금 상태를 함께 보는 기능이다. 입력자는 SSE를 직접 받고, 관전자는 `GET` polling으로만 현재 상태를 본다.

| 항목 | 값 |
|---|---|
| 히스토리·잠금 조회 | `GET /v1/notes/{noteId}/chat/messages` |
| 메시지 진입 | `POST /v1/notes/{noteId}/chat/messages` |
| Server → Agent | 개인 채팅과 같은 `POST /internal/v1/agent-chats/{chatId}/messages` |
| 쓰기 조건 | `meetingStatus == IN_PROGRESS && meetingStartedBy != null` |
| 동시성 | note별 입력자 한 명, lock TTL 300초 |
| 컨텍스트 | 항상 `scope=note` |
| 목표 profile | `chatKind=shared` |

## 2. 입력자와 관전자 전체 왕복

```mermaid
sequenceDiagram
    autonumber
    actor I as 입력자
    actor V as 관전자
    participant W as Web
    participant S as Server
    participant DB as heymoa DB
    participant A as Agent

    V->>W: 공유 채팅 열기
    W->>S: GET /v1/notes/{noteId}/chat/messages
    S-->>W: chatId + lock + pendingApproval + messages
    I->>W: 질문 입력
    W->>S: POST /v1/notes/{noteId}/chat/messages
    S->>S: 멤버십 · ACTIVE · lock 검사
    S->>DB: note 행 lock 안에서 입력 lock 획득
    S->>DB: USER 저장
    S->>A: internal message<br/>scope=note · chatKind=shared(계약)
    A->>S: GET /internal/v1/notes/{noteId}/context<br/>X-Internal-Token
    S-->>A: 최신 전사 + 요약
    A-->>S: message_start / token / ...
    S-->>W: 입력자에게 SSE passthrough
    W-->>I: 실시간 응답
    loop 관전자 polling
        V->>W: 상태 갱신
        W->>S: GET history
        S-->>W: lock + messages
        W-->>V: "OO님 입력 중"과 저장된 히스토리
    end
    A-->>S: message_end {content}
    S->>DB: ASSISTANT 저장 · lock 해제
    S-->>W: message_end
```

관전자는 다른 사용자의 token 스트림을 받지 않는다. 아직 저장되지 않은 부분 답변도 보지 못하며, `message_end` 후 히스토리 polling에서 완성 답변을 본다.

## 3. 게이트와 잠금

```mermaid
flowchart TD
    R[POST shared message] --> M{노트 멤버?}
    M -->|아니오| N404[404 · 존재를 숨김]
    M -->|예| A{IN_PROGRESS + 시작자 존재?}
    A -->|아니오| E409[409 MEETING_NOT_ACTIVE]
    A -->|예| L{다른 입력자 lock?}
    L -->|예| C409[409 CHAT_LOCKED]
    L -->|아니오| ACQ[lock 획득 · USER 저장 · Agent 호출]
    ACQ --> LIVE[입력 행마다 lock 갱신]
    LIVE --> T{terminal}
    T -->|message_end/error/timeout| REL[lock 해제]
```

- lock 획득과 ACTIVE 판정은 note 행 lock 하나의 transaction으로 직렬화한다.
- Agent HTTP 호출은 DB lock 밖에서 한다. 외부 요청 동안 note 행을 잠그지 않기 위해서다.
- 승인 대기 중 Agent keepalive가 Server에 도착하면 입력 lock이 계속 갱신된다.
- 승인 만료가 `REJECTED`와 정상 stream 종료를 만들고 lock 해제로 이어진다.

## 4. 저장 규칙

| tee | 저장 시점 | ACTIVE gate | 이유 |
|---|---|---|---|
| USER | 요청 수락 시 | 적용 | 새 회의 입력 |
| ASSISTANT | 정상 `message_end` | 적용 | 새 회의 응답 |
| TOOL 승인·실행 | `tool_approval_resolved`, `tool_call_result` | **미적용** | 이미 일어난 외부 변경의 감사 기록 |

승인 직후 회의가 끝나더라도 TOOL 기록을 막지 않는다. 외부 시스템은 바뀌었는데 히스토리에 흔적이 없는 상태를 피하기 위해서다.

## 5. 계약과 현재 구현

| 단계 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| Agent profile | Server가 `chatKind=shared`, `scope=note` 전달 | **불일치** 요청 DTO에 `chatKind` 없음 | Agent 기본값 `personal`; 공유 회의 보조 profile이 선택되지 않음(APP-172) |
| 최신 컨텍스트 | 매 턴 note 전사+요약 pull | **구현 확인** internal context API 존재 | 없음 |
| 관전자 | history의 `lock`과 `pendingApproval` polling | **계약 정의** 응답 schema 존재 | polling 주기는 계약이 정하지 않음 |
| terminal | `message_end`/`error`/timeout에 lock 해제 | **구현 확인** 경계 문서 기준 | Web 연결만 끊긴 경우 upstream 취소 전달이 중요 |
| lock 갱신 | stream이 살아 있는 동안 입력 행마다 갱신 | **구현 확인** keepalive 기반 | upstream keepalive가 끊기면 60초 read timeout이 먼저 작동 |

## 6. 두 상태 축

```mermaid
stateDiagram-v2
    state Meeting {
        [*] --> NOT_ACTIVE
        NOT_ACTIVE --> ACTIVE: IN_PROGRESS + meetingStartedBy
        ACTIVE --> ENDED: 회의 종료
    }
    state InputLock {
        [*] --> FREE
        FREE --> LOCKED: 메시지 수락
        LOCKED --> APPROVAL_WAIT: tool_approval_request
        APPROVAL_WAIT --> LOCKED: 승인/거절
        LOCKED --> FREE: terminal/timeout
        APPROVAL_WAIT --> FREE: 300초 만료 후 terminal
    }
```

회의 상태와 lock 상태는 별도지만 쓰기 승인 재개 시 Server가 현재 ACTIVE와 멤버십을 다시 검사한다. 상세는 [쓰기 도구 승인](../write-tool-approval/README.md)에 있다.

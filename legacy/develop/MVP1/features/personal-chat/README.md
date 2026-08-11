# 개인 Agent 채팅 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

## 1. 목적과 완료 조건

개인 사용자가 workspace 또는 note를 범위로 질문하면 Server가 세션 소유권과 데이터를 지키고 Agent가 여러 턴에 걸쳐 추론한다. **Agent가 비어 있지 않은 `message_end.content`를 보내고, Server가 이를 저장한 뒤 Web이 수신해야 정상 완료다.**

| 항목 | 값 |
|---|---|
| 세션 생성 | `POST /v1/agent-chats` |
| 활성 세션 조회 | `GET /v1/agent-chats/active` |
| 히스토리 | `GET /v1/agent-chats/{chatId}/messages` |
| 메시지 진입 | `POST /v1/agent-chats/{chatId}/messages` |
| Server → Agent | `POST /internal/v1/agent-chats/{chatId}/messages` |
| 응답 | 양 구간 `text/event-stream` |
| 권한 | Web→Server `accessCookie`; 본인 세션만 접근 |

필드 정본은 [Server OpenAPI](../../contracts/openapi3-server.yml), Agent 요청 정본은 [AI OpenAPI](../../contracts/openapi3-ai.yml), SSE 정본은 [Web–Server AsyncAPI](../../contracts/asyncapi-web-server.yml)다.

## 2. 전체 왕복

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant W as Web
    participant S as Server
    participant SDB as heymoa DB
    participant A as Agent
    participant ADB as Agent checkpoint

    U->>W: 개인 질문 입력
    W->>S: POST /v1/agent-chats/{chatId}/messages<br/>Cookie · {message}
    S->>S: 인증 · 세션 소유권 · message 검증
    S->>SDB: USER 메시지 저장
    S->>A: POST /internal/v1/agent-chats/{chatId}/messages<br/>{message, scope, chatKind, workspaceId/noteId,<br/>requestedBy, toolCredentials}
    A->>ADB: chatId checkpoint load
    A->>S: GET /internal/v1/... context<br/>X-Internal-Token
    S-->>A: 현재 snapshot
    A-->>S: message_start
    S-->>W: passthrough
    loop 토큰 생성
        A-->>S: token {delta}
        S-->>W: passthrough
        W-->>U: 점진 렌더
    end
    A->>ADB: 대화 state 저장
    A-->>S: message_end {messageId, content}
    S->>SDB: ASSISTANT content 저장
    S-->>W: passthrough
    W-->>U: 완료 표시
```

## 3. 단계별 계약

| 단계 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| 세션 | `scope=workspace|note`와 해당 ID로 생성, `chatId`는 13자 TSID | **구현 확인** 생성·활성 조회 API가 생성 계약에 존재 | 없음 |
| public 요청 | Cookie, 본인 세션, 비어 있지 않은 `message` | **구현 확인** `404 AGENT_CHAT_NOT_FOUND`, `401` 계약 존재 | blank message의 public 응답 상세는 생성 예제에서 제한적 |
| USER tee | Agent 호출 전에 Server DB에 저장 | **구현 확인** 경계 문서에 명시 | Agent 연결 실패 시에도 질문은 남는다 |
| internal 요청 | `(chatKind, scope)`로 profile 선택, ID와 단기 credential 전달 | **불일치** Server DTO가 `chatKind`를 보내지 않음 | 기본값 `personal`이라 개인 채팅에는 결과적으로 일치 |
| context | Agent가 매 턴 Server에서 pull | **구현 확인** note/workspace internal GET 존재 | 세부 흐름은 [컨텍스트 조회](../context-retrieval/README.md) |
| 대화 상태 | `chatId` 기준 Agent checkpoint | **구현 확인** Server는 full history를 재전송하지 않음 | 전사는 checkpoint에 저장하지 않음 |
| SSE | Agent가 만든 8종 이벤트를 Server가 변환 없이 전달 | **구현 확인** passthrough | Server는 upstream keepalive를 소비하고 Web용 heartbeat는 별도 생성 |
| 완료 | `message_end.content`가 비어 있지 않아야 ASSISTANT 저장 | **구현 확인** 빈 값과 종료 이벤트 누락은 upstream 계약 위반 | Web 구간은 종료 이벤트 없는 연결 종료도 처리해야 함 |

## 4. scope별 분기

```mermaid
flowchart TD
    Q[개인 질문] --> S{scope}
    S -->|note| N[GET /internal/v1/notes/{noteId}/context]
    N --> NP[전사 + 요약을 현재 턴에 주입]
    S -->|workspace| W[GET /internal/v1/workspaces/{workspaceId}/notes]
    W --> WP[노트 목록을 인덱스로 agentic 검색]
    NP --> L[Agent 추론]
    WP --> L
```

`scope=note` 개인 채팅과 공유 채팅은 둘 다 note 컨텍스트를 쓰므로 `scope`만으로 Agent profile을 구분할 수 없다.

## 5. 상태와 저장

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: public 요청 수락
    REQUESTED --> STREAMING: USER 저장 + Agent 연결
    REQUESTED --> FAILED: 검증/연결 실패
    STREAMING --> COMPLETED: message_end(content 있음)
    STREAMING --> FAILED: error/무행 60초/비정상 종료
    STREAMING --> CANCELLED: 브라우저 연결 취소
    COMPLETED --> [*]
    FAILED --> [*]
    CANCELLED --> [*]
```

| 위치 | 남는 것 | 남기지 않는 것 |
|---|---|---|
| Server DB | 세션, USER, 정상 완료 ASSISTANT, TOOL 표시용 사본 | 부분 생성 ASSISTANT |
| Agent DB | `chatId` 기준 메시지/graph checkpoint | 전사·요약 원문, `toolCredentials` |
| Web | 스트리밍 중 화면 상태 | 영속 원본 |

## 6. 종료와 timeout

- Agent → Server는 입력 행이 **60초간 없으면** Server가 실패 처리한다.
- Agent는 `message_end` 또는 `error`로 반드시 끝내야 한다.
- `message_end.content`가 빈 문자열이면 저장 생략이 아니라 스트림 실패다.
- Server → Web heartbeat는 upstream 행과 독립적으로 현재 10초 주기로 발행된다.
- 브라우저 취소 시 Server가 upstream을 끊고 Agent는 진행 run을 취소한다.

공통 종료 규칙은 [common-conventions.md](../../interfaces/common-conventions.md), 경계 상세는 [server-ai.md](../../interfaces/server-ai.md)와 [server-web.md](../../interfaces/server-web.md)를 따른다.

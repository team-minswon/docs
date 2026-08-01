# 조회 도구 실행 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

## 1. 목적과 승인 경계

Agent가 Linear·GitHub 등 외부 시스템을 **조회**할 필요가 있다고 판단하면 사용자 승인 없이 실행한다. 외부 상태를 변경하지 않기 때문이다. 쓰기 작업은 반드시 [쓰기 도구 승인](../write-tool-approval/README.md)으로 간다.

## 2. 전체 왕복

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant W as Web
    participant S as Server
    participant A as Agent
    participant X as Linear/GitHub

    U->>W: "관련 이슈 찾아줘"
    W->>S: public chat message
    S->>S: workspace integration refresh token 조회<br/>필요 시 단기 access token 갱신
    S->>A: internal message + toolCredentials
    A->>A: credential을 runtime context에만 보관
    A-->>S: tool_call_start {toolCallId, tool}
    S-->>W: passthrough
    W-->>U: 조회 중 표시
    A->>X: read API + access token
    X-->>A: 결과
    A-->>S: tool_call_result {toolCallId, status, url/summary}
    S->>S: TOOL 표시용 기록 tee
    S-->>W: passthrough
    A-->>S: 후속 token ... message_end
    S-->>W: passthrough
```

## 3. credential 수명

```mermaid
flowchart LR
    DB[(Server DB<br/>workspace 장기 credential)] --> S[Server<br/>단기 access token 발급]
    S -->|요청 payload| R[Agent runtime context]
    R --> X[외부 read API]
    R -.->|금지| CP[(checkpoint)]
    R -.->|마스킹| LOG[log]
```

- 장기 refresh token은 Server만 소유한다.
- Agent는 단기 access token을 graph `context=`에 넣어 현재 요청에서만 사용한다.
- graph state뿐 아니라 `configurable`도 금지한다. checkpoint metadata로 복사될 수 있기 때문이다.
- 양쪽 서비스가 `toolCredentials`를 로그에서 마스킹한다.

## 4. 이벤트와 상태

| 단계 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| 실행 판단 | read tool은 자동 실행 | **계약 정의** | read/write 분류표의 실제 tool별 목록은 Agent 구현 정본 필요 |
| 시작 이벤트 | `tool_call_start`에 `toolCallId`와 tool | **구현 확인** SSE 8종에 포함 | Web은 진행 상태 표시 |
| 결과 이벤트 | 같은 `toolCallId`의 `tool_call_result` | **구현 확인** | ID 불일치 시 도구 이름이 `unknown`으로 저장될 수 있음 |
| 도구 오류 | result `status=error`, Agent 응답 계속 | **계약 정의** | 외부 provider별 error mapping은 **확인 불가** |
| 기록 | Server가 TOOL 메시지로 tee | **구현 확인** | 개인/공유 히스토리 표시용 사본 |
| 최종 완료 | 도구 결과를 반영한 `message_end` | **구현 확인** | 도구 성공만으로 채팅 완료가 아님 |

## 5. 정상·실패 분기

```mermaid
flowchart TD
    D[Agent가 read tool 선택] --> C{credential 있음?}
    C -->|없음| R1[tool_call_result error<br/>연동 필요 안내]
    C -->|있음| API[외부 API 호출]
    API -->|2xx| R2[tool_call_result success]
    API -->|401/403/429/5xx| R3[tool_call_result error]
    R1 --> L[Agent가 실패를 반영해 답변 계속]
    R2 --> L
    R3 --> L
    L --> END[message_end]
```

도구 오류는 치명적인 stream 오류와 다르다. Agent는 조회 실패 자체를 설명하고 가능한 답변을 계속 생성한다.

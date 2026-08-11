# 쓰기 도구 승인 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

## 1. 핵심 구조

쓰기 도구는 기존 채팅 SSE를 **열어 둔 채** Agent가 LangGraph interrupt로 멈춘다. 사용자의 승인·거절은 별도 REST로 들어오고, 실제 확정·도구 결과는 다시 원래 SSE로 흐른다.

| 경계 | 계약 |
|---|---|
| 승인 요청 | SSE `tool_approval_request` |
| Web → Server | `POST /v1/agent-chats/{chatId}/approvals/{approvalId}` |
| Server → Agent | `POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}` |
| 승인 확정 | SSE `tool_approval_resolved` |
| 도구 결과 | SSE `tool_call_result` |
| 대기 상한 | 300초, 만료 시 `REJECTED` |
| 승인자 | 해당 메시지 입력자 본인 |

## 2. 승인 정상 흐름

```mermaid
sequenceDiagram
    autonumber
    actor U as 입력자
    actor V as 관전자
    participant W as Web
    participant S as Server
    participant DB as Server DB
    participant A as Agent
    participant X as 외부 API

    A-->>S: tool_approval_request<br/>{approvalId, tool, summary}
    S->>DB: pending approval 등록
    S-->>W: SSE passthrough
    W-->>U: 승인/거절 카드
    V->>S: 공유 history polling
    S-->>V: pendingApproval 상태만 표시
    U->>W: APPROVED
    W->>S: POST public approval
    S->>S: 입력자 · 현재 멤버십 재검증
    opt 공유 채팅
        S->>DB: ACTIVE 확인 + approval claim<br/>note row lock transaction
    end
    S->>A: POST internal approval
    A-->>S: 204 즉시 반환
    S-->>W: public 204
    A-->>S: tool_approval_resolved {APPROVED}
    S->>DB: TOOL 승인 기록 tee
    S-->>W: 원래 SSE로 전달
    A->>X: 쓰기 도구 실행
    X-->>A: 결과
    A-->>S: tool_call_result
    S->>DB: TOOL 실행 기록 tee
    S-->>W: 원래 SSE로 전달
    A-->>S: 후속 token · message_end
```

public `204`는 실행 완료가 아니다. 확정의 단일 출처는 원래 SSE의 `tool_approval_resolved`, 외부 변경 결과는 `tool_call_result`다.

## 3. 거절·만료·단절

```mermaid
stateDiagram-v2
    [*] --> PENDING: tool_approval_request
    PENDING --> APPROVED: 입력자 승인 + Server 재검증
    PENDING --> REJECTED: 입력자 거절
    PENDING --> EXPIRED: 300초
    PENDING --> CANCELLED: SSE 단절/run 취소
    APPROVED --> EXECUTING: interrupt 재개
    EXECUTING --> SUCCEEDED: tool_call_result success
    EXECUTING --> FAILED: tool_call_result error
    REJECTED --> RESUMED: 도구 없이 Agent 계속
    EXPIRED --> RESUMED: REJECTED로 처리
    SUCCEEDED --> [*]
    FAILED --> [*]
    RESUMED --> [*]
    CANCELLED --> [*]
```

- 거절은 도구를 실행하지 않고 Agent가 거절을 반영해 답변을 이어간다.
- 만료는 `REJECTED`로 해석되어 stream이 정상 종료된다.
- SSE가 끊기면 Agent는 run과 대기 interrupt를 폐기한다. 이후 재개 요청은 `404`이며 도구가 실행되지 않는다.

## 4. Server 재검증과 race

```mermaid
flowchart TD
    P[public 승인 요청] --> O{입력자 본인?}
    O -->|아니오| E403[403 NOT_APPROVAL_OWNER]
    O -->|예| M{현재 멤버?}
    M -->|아니오| DENY[승인 거절]
    M -->|예| K{공유 채팅?}
    K -->|아니오| C[approval claim]
    K -->|예| A{회의 ACTIVE?}
    A -->|아니오| E409[409 MEETING_NOT_ACTIVE]
    A -->|예| C
    C --> H[DB lock 밖에서 Agent HTTP]
    H --> R[원래 SSE로 확정/결과]
```

claim 성공 뒤 Agent 호출 전에 회의가 끝나는 작은 창은 남는다. 이미 실행된 외부 변경을 잃지 않도록 TOOL tee에는 ACTIVE gate를 적용하지 않는다.

## 5. 계약·구현·차이

| 항목 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| approval ID | Agent가 발급한 13자 TSID | **계약 정의** 양 public/internal path 검증 | 잘못된 ID면 카드가 떠도 public `404`가 되어 조용히 깨짐 |
| 승인 권한 | 메시지 입력자 본인, 재개 직전 멤버십 확인 | **구현 확인** Server 책임 | Agent는 권한을 다시 검사하지 않음 |
| internal 응답 | Agent는 실행 완료를 기다리지 않고 즉시 `204` | **계약 정의** Server read timeout 10초 | public `204`를 완료 UI로 쓰면 안 됨 |
| 중복 호출 | 확정된 ID는 새 실행을 만들지 않고 `404` | **계약 정의** | public은 `APPROVAL_NOT_FOUND`로 표현 |
| 상태 mapping | internal 2xx 성공, 404 없음, 나머지는 public 500으로 변환 | **구현 확인** 경계 문서 | internal `400` 상세가 사용자에게 보존되지 않음 |
| 감사 기록 | resolved/result를 TOOL tee | **구현 확인** | 공유 회의 ACTIVE gate 미적용 |

필드 정본은 [Server OpenAPI](../../contracts/openapi3-server.yml), [AI OpenAPI](../../contracts/openapi3-ai.yml), 이벤트 정본은 [AsyncAPI](../../contracts/asyncapi-web-server.yml)다.

# 쓰기 도구 승인 오류와 복구

> 갱신일: 2026-08-01

| 실패 | public 결과 | Agent/외부 상태 | 감사 기록 | 복구 |
|---|---|---|---|---|
| 관전자 승인 | `403 NOT_APPROVAL_OWNER` | interrupt 대기 유지 | 없음 | 입력자가 결정 |
| 잘못된 decision | `400 BAD_REQUEST` | 대기 유지 | 없음 | `APPROVED|REJECTED`로 수정 |
| approval 없음·만료·중복 | `404 APPROVAL_NOT_FOUND` | 실행 없음 또는 이미 확정 | 기존 기록만 | 새 메시지로 다시 요청 |
| 공유 회의 비ACTIVE | `409 MEETING_NOT_ACTIVE` | 실행 없음 | 없음 | 기능상 새 공유 입력 불가 |
| 현재 멤버십 상실 | Server에서 거절 | 실행 없음 | 없음 | 권한 회복 필요 |
| internal Agent 404 | public `404` | run/interrupt 없음 | 없음 | 새 요청 |
| internal 기타 오류 | public `500` | 실행 여부 확인 필요 | result 없으면 미확정 | run 상태 조사 후 재요청 |
| SSE 단절 후 늦은 승인 | `404` | run 취소, 도구 미실행 | 없음 | 새 요청 |
| 외부 쓰기 실패 | public 승인 `204` 후 SSE result error | 외부 변경 없음 또는 provider 상태 의존 | TOOL error | 결과 확인 후 재시도 |

## 잘못된 승인자

```http
POST /v1/agent-chats/0K9GVJT2C4Q2A/approvals/0K9GVJT2C4Q7F HTTP/1.1
Content-Type: application/json
Cookie: observer_access_token=<redacted>

{"decision":"APPROVED"}
```

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "NOT_APPROVAL_OWNER",
    "message": "승인 권한이 없습니다.",
    "details": null
  }
}
```

## 단절 안전성

```mermaid
sequenceDiagram
    participant S as Server
    participant A as Agent
    participant W as Web
    A-->>S: tool_approval_request
    S-->>W: 승인 카드
    W-xS: SSE 연결 단절
    S-xA: upstream 취소
    A->>A: run·interrupt 폐기
    W->>S: 늦은 승인 POST
    S->>A: resume 시도
    A-->>S: 404
    S-->>W: 404 APPROVAL_NOT_FOUND
```

이 규칙이 “화면과 히스토리는 끝났는데 외부 도구만 뒤늦게 실행되는” 창을 막는다.

## 승인 `204` 후 확인

Web은 public `204`만 보고 성공 toast를 띄우지 않는다. 같은 SSE에서 `tool_approval_resolved`를 받은 뒤 승인 상태를 확정하고, `tool_call_result`로 실제 외부 변경 성공·실패를 표시한다.

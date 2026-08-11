# 개인 Agent 채팅 오류와 복구

> 갱신일: 2026-08-01
> status와 payload는 계약에 정의된 값만 확정적으로 적는다.

## 오류 지도

```mermaid
flowchart TD
    R[메시지 요청] --> A{Cookie 유효?}
    A -->|아니오| E401[401 · Web refresh 후 1회 재시도]
    A -->|예| C{본인 chat 존재?}
    C -->|아니오| E404[404 AGENT_CHAT_NOT_FOUND]
    C -->|예| U[USER 저장]
    U --> X{Agent 연결/스트림}
    X -->|연결 실패| F1[실패 · USER만 남음]
    X -->|SSE error| F2[error 표시 · ASSISTANT 미저장]
    X -->|60초 무행/비정상 종료| F3[연결 실패 · ASSISTANT 미저장]
    X -->|message_end content 없음| F4[계약 위반 · ASSISTANT 미저장]
    X -->|정상 message_end| OK[ASSISTANT 저장]
```

| 실패 | 최초 감지 | 표면 결과 | Server DB | Agent checkpoint | 재시도 |
|---|---|---|---|---|---|
| Cookie 없음·만료 | Server | `401`; Web은 refresh 후 1회 | 없음 | 없음 | Web 1회 |
| 존재하지 않거나 소유하지 않은 chat | Server | `404 AGENT_CHAT_NOT_FOUND` | 없음 | 없음 | 새 세션 확인 후 사용자 |
| Agent payload 검증 실패 | Agent | internal `400`; public 변환 상세는 **확인 불가** | USER가 먼저 저장됐을 수 있음 | 없음 | 원인 수정 후 사용자 |
| Agent 연결 실패 | Server client | SSE 시작 전/중 실패 | USER만 남음 | run 생성 여부에 따라 다름 | 사용자; 자동 재시도 계약 없음 |
| `error` 이벤트 | Agent | Web error UI | USER만, 부분 ASSISTANT 미저장 | 오류 전 checkpoint 여부는 구현 경로 의존 | 사용자 |
| 60초간 upstream 행 없음 | Server | stream 실패 | USER만 | Agent run 취소 대상 | 사용자 |
| `message_end` 없이 종료 | Server | upstream 계약 위반 | USER만 | 마지막 checkpoint 상태 가능 | 사용자 |
| 빈 `message_end.content` | Server | stream 실패 | USER만 | Agent는 종료 상태일 수 있음 | Agent 결함 수정 |
| 브라우저 취소 | Web/Server | 화면 스트림 종료 | USER만; 완료 전 ASSISTANT 없음 | Agent run 취소 | 사용자가 새 요청 |

## 잘못된 세션 요청

```http
POST /v1/agent-chats/0K9GVJT2C4QZZ/messages HTTP/1.1
Content-Type: application/json
Cookie: access_token=<redacted>

{"message":"안녕"}
```

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "AGENT_CHAT_NOT_FOUND",
    "message": "채팅 세션을 찾을 수 없습니다.",
    "details": null
  }
}
```

## 부분 토큰 뒤 치명 오류

```text
event: message_start
data: {"chatId":"0K9GVJT2C4Q2A","messageId":"0K9GVJT2C4Q3B"}

event: token
data: {"delta":"확인한 결과"}

event: error
data: {"code":"MODEL_ERROR","message":"응답 생성에 실패했습니다."}

```

Web에 부분 문자열이 잠시 보일 수 있지만 `message_end`가 없으므로 Server는 이를 ASSISTANT 히스토리로 저장하지 않는다. `MODEL_ERROR` 예시 값 자체는 AsyncAPI 정본과 대조해 사용할 때만 확정한다.

## 복구 원칙

- 인증 실패만 Web이 refresh 후 **한 번** 자동 재시도한다.
- 동일 사용자 메시지의 자동 재전송은 중복 USER 저장 위험 때문에 계약에 없다.
- Agent 오류 뒤 새 요청은 같은 `chatId`를 쓸 수 있지만, 실패 run이 checkpoint에 남긴 상태는 Agent 구현 확인이 필요하다.
- 운영 장애 조사 시 Server의 public request, internal stream, terminal event 존재 여부를 같은 `chatId`로 연결한다.

# 조회 도구 오류와 복구

> 갱신일: 2026-08-01

| 실패 | Agent event | 채팅 수명 | Server 기록 | 복구 주체 |
|---|---|---|---|---|
| workspace 연동 없음 | `tool_call_result(error)` | 계속 | TOOL error 표시용 사본 | 사용자 연결 |
| refresh 실패 | `tool_call_result(error)` 또는 호출 전 실패; 세부 mapping **확인 불가** | 가능한 경우 계속 | USER는 남음 | Server 연동 갱신 |
| 외부 `401` | `tool_call_result(error)` | 계속 | TOOL error | 다음 메시지에서 새 token 또는 재연동 |
| 외부 `403` | `tool_call_result(error)` | 계속 | TOOL error | provider 권한 수정 |
| 외부 `429` | `tool_call_result(error)` | 계속 | TOOL error | provider 제한 후 재시도; 자동 backoff **확인 불가** |
| 외부 `5xx` | `tool_call_result(error)` | 계속 | TOOL error | 사용자 재요청 |
| `toolCallId` 불일치 | 결과는 오지만 시작과 연결 실패 | 계속 가능 | tool 이름 `unknown` 가능 | Agent event producer 수정 |
| credential 로그·checkpoint 노출 | 보안 사고 | 별개 | 비밀 유출 | 즉시 token 폐기·마스킹 수정 |

## 도구 실패와 치명 오류 구분

```mermaid
flowchart TD
    X[외부 API 실패] --> T[tool_call_result status=error]
    T --> A[Agent가 실패 이유를 답변에 반영]
    A --> M[message_end 정상 종료]
    L[LLM/graph 자체 실패] --> E[SSE error]
    E --> S[ASSISTANT 미저장 · stream 종료]
```

외부 도구 실패를 SSE `error`로 바꾸면 사용자는 실패 설명을 받지 못하고 전체 답변도 저장되지 않는다. 가능한 도구 실패는 result event로 한정한다.

## credential 관련 금지

- request body 전체 로깅
- LangGraph state 저장
- `configurable`을 통한 전달
- exception message에 token 포함
- TOOL 히스토리에 provider 원문 credential 포함

위 항목이 발견되면 기능 오류가 아니라 비밀정보 사고로 다룬다.

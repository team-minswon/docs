# 쓰기 도구 승인 예제

> 갱신일: 2026-08-01
> 예제 식별자와 cookie는 가짜 값이다.

## 1. 승인 요청

```text
event: tool_approval_request
data: {"approvalId":"0K9GVJT2C4Q7F","tool":"linear.create_issue","summary":"배포 후속 이슈 생성"}

```

## 2. public 승인

```http
POST /v1/agent-chats/0K9GVJT2C4Q2A/approvals/0K9GVJT2C4Q7F HTTP/1.1
Content-Type: application/json
Cookie: access_token=<redacted>

{"decision":"APPROVED"}
```

```http
HTTP/1.1 204 No Content
```

이 시점은 재개 요청이 수락됐다는 뜻이며 도구 성공을 뜻하지 않는다.

## 3. 원래 SSE의 확정과 결과

```text
event: tool_approval_resolved
data: {"approvalId":"0K9GVJT2C4Q7F","decision":"APPROVED"}

event: tool_call_result
data: {"toolCallId":"call_01","status":"success","summary":"Linear APP-123 생성","url":"https://linear.app/heymoa/issue/APP-123"}

event: message_end
data: {"messageId":"0K9GVJT2C4Q8G","content":"승인하신 후속 이슈 APP-123을 생성했습니다."}

```

## 4. 거절

```http
POST /v1/agent-chats/0K9GVJT2C4Q2A/approvals/0K9GVJT2C4Q7F HTTP/1.1
Content-Type: application/json
Cookie: access_token=<redacted>

{"decision":"REJECTED"}
```

```text
event: tool_approval_resolved
data: {"approvalId":"0K9GVJT2C4Q7F","decision":"REJECTED"}

event: message_end
data: {"messageId":"0K9GVJT2C4Q8G","content":"요청이 거절되어 이슈를 생성하지 않았습니다."}

```

## 5. 관전자

공유 채팅 관전자는 history polling의 다음 값만 본다.

```json
{
  "locked": true,
  "lockedBy": "홍길동",
  "pendingApproval": {
    "approvalId": "0K9GVJT2C4Q7F",
    "tool": "linear.create_issue",
    "summary": "배포 후속 이슈 생성"
  }
}
```

관전자가 같은 approval API를 호출하면 `403 NOT_APPROVAL_OWNER`다.

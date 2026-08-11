# 공유 Agent 채팅 예제

> 갱신일: 2026-08-01
> 예제 식별자와 cookie는 가짜 값이다.

## 1. 관전자의 히스토리·잠금 조회

```http
GET /v1/notes/0HZX2K7M9Q4AF/chat/messages HTTP/1.1
Cookie: access_token=<redacted>
```

```json
{
  "success": true,
  "data": {
    "chatId": "0K9GVJT2C4Q2A",
    "lock": {
      "locked": true,
      "lockedBy": "홍길동",
      "pendingApproval": null
    },
    "messages": [
      {
        "messageId": "0K9GVJT2C4Q3B",
        "role": "USER",
        "authorName": "홍길동",
        "content": "방금 논의한 배포 이슈 요약해줘",
        "toolEvent": null,
        "createdAt": "2026-07-22T10:15:00Z"
      }
    ]
  },
  "error": null
}
```

공유 chat이 아직 없으면 조회 시점에 생성되므로 성공 응답에는 `chatId`가 항상 존재한다.

## 2. 입력자의 메시지와 SSE

```http
POST /v1/notes/0HZX2K7M9Q4AF/chat/messages HTTP/1.1
Content-Type: application/json
Accept: text/event-stream
Cookie: access_token=<redacted>

{"message":"방금 논의한 배포 이슈 요약해줘"}
```

```text
event: message_start
data: {"chatId":"0K9GVJT2C4Q2A","messageId":"0K9GVJT2C4Q4C"}

event: token
data: {"delta":"배포 이슈는"}

event: token
data: {"delta":" 롤백 기준과 담당자 미정입니다."}

event: message_end
data: {"messageId":"0K9GVJT2C4Q4C","content":"배포 이슈는 롤백 기준과 담당자 미정입니다."}

```

입력자는 이 스트림을 받고, 관전자는 다음 polling에서 저장된 완성 답변을 본다.

## 3. 계약상 Agent 요청

```json
{
  "message": "방금 논의한 배포 이슈 요약해줘",
  "scope": "note",
  "chatKind": "shared",
  "workspaceId": "0HZX2K7M9Q4AD",
  "noteId": "0HZX2K7M9Q4AF",
  "requestedBy": "홍길동",
  "toolCredentials": {}
}
```

**현재 구현:** `chatKind`가 빠져 Agent는 기본값 `personal`을 받는다. 나머지 note context 흐름이 같아 응답 자체는 나올 수 있지만 공유 회의 보조용 profile은 선택되지 않는다.

## 4. 승인 대기 중 관전자 응답

```json
{
  "lock": {
    "locked": true,
    "lockedBy": "홍길동",
    "pendingApproval": {
      "approvalId": "0K9GVJT2C4Q7F",
      "tool": "linear.create_issue",
      "summary": "Linear 이슈 생성"
    }
  }
}
```

관전자는 승인 버튼을 받지 않고 “홍길동님이 승인 대기 중” 상태만 표시한다.

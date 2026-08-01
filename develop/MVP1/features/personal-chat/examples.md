# 개인 Agent 채팅 예제

> 갱신일: 2026-08-01
> 예제의 cookie와 식별자는 설명용 가짜 값이다.

## 1. note 세션 생성

```http
POST /v1/agent-chats HTTP/1.1
Content-Type: application/json
Cookie: access_token=<redacted>

{
  "scope": "note",
  "noteId": "0HZX2K7M9Q4AF",
  "title": "회의 후속"
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "success": true,
  "data": {
    "chatId": "0K9GVJT2C4Q2A",
    "scope": "note",
    "workspaceId": null,
    "noteId": "0HZX2K7M9Q4AF",
    "title": "회의 후속",
    "createdAt": "2026-07-22T00:00:00Z"
  },
  "error": null
}
```

## 2. 메시지와 정상 SSE

```http
POST /v1/agent-chats/0K9GVJT2C4Q2A/messages HTTP/1.1
Content-Type: application/json
Accept: text/event-stream
Cookie: access_token=<redacted>

{"message":"결정된 배포 일정을 정리해줘"}
```

```text
event: message_start
data: {"chatId":"0K9GVJT2C4Q2A","messageId":"0K9GVJT2C4Q3B"}

event: token
data: {"delta":"배포"}

event: token
data: {"delta":" 일정은 금요일입니다."}

event: message_end
data: {"messageId":"0K9GVJT2C4Q3B","content":"배포 일정은 금요일입니다."}

```

Web은 token을 점진 렌더하지만 Server는 마지막 `message_end.content`를 ASSISTANT 전문으로 저장한다.

## 3. Agent 내부 요청

다음은 계약상 전달 형태다. `toolCredentials`는 로그·DB·checkpoint에 남기면 안 된다.

```http
POST /internal/v1/agent-chats/0K9GVJT2C4Q2A/messages HTTP/1.1
Content-Type: application/json
Accept: text/event-stream

{
  "message": "결정된 배포 일정을 정리해줘",
  "scope": "note",
  "chatKind": "personal",
  "workspaceId": "0HZX2K7M9Q4AD",
  "noteId": "0HZX2K7M9Q4AF",
  "requestedBy": "홍길동",
  "toolCredentials": {}
}
```

**현재 구현 차이:** Server는 `chatKind`를 보내지 않는다. Agent의 기본값이 `personal`이라 개인 채팅 결과는 같지만 공유 채팅에서는 결함이 된다.

## 4. 히스토리 조회

```http
GET /v1/agent-chats/0K9GVJT2C4Q2A/messages HTTP/1.1
Cookie: access_token=<redacted>
```

```json
{
  "success": true,
  "data": {
    "messages": [
      {"role":"USER","content":"결정된 배포 일정을 정리해줘","toolEvent":null,"createdAt":"2026-07-22T00:00:00Z"},
      {"role":"ASSISTANT","content":"배포 일정은 금요일입니다.","toolEvent":null,"createdAt":"2026-07-22T00:00:01Z"}
    ]
  },
  "error": null
}
```

## 5. 다음 턴

다음 요청에는 이전 히스토리를 다시 싣지 않는다.

```json
{"message":"그 일정의 담당자는 누구야?"}
```

Agent가 같은 `chatId` checkpoint를 로드하고 Server에서 note 컨텍스트를 다시 pull한다.

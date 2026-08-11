# 회의 분석 예제

> 갱신일: 2026-08-01
> 식별자, URL, token은 설명용 가짜 값이다.

## 1. 최초 접수

```http
POST /internal/v1/analyses HTTP/1.1
Content-Type: application/json

{
  "analysisId": "0K9GVJT2C4Q1Z",
  "noteId": "0HZX2K7M9Q4AF",
  "callbackUrl": "https://server.internal/internal/v1/callbacks/analyses/0K9GVJT2C4Q1Z",
  "language": "ko",
  "participants": ["홍길동", "김영희"],
  "segments": [
    {"text":"배포는 금요일에 진행합니다.","startMs":0,"endMs":2500,"speaker":"홍길동"}
  ]
}
```

```http
HTTP/1.1 202 Accepted
Content-Type: application/json

{"analysisId":"0K9GVJT2C4Q1Z","status":"ACCEPTED"}
```

## 2. 성공 callback

```http
POST /internal/v1/callbacks/analyses/0K9GVJT2C4Q1Z HTTP/1.1
Content-Type: application/json
X-Internal-Token: <redacted>

{
  "analysisId": "0K9GVJT2C4Q1Z",
  "status": "SUCCEEDED",
  "overview": "# 개요\n금요일 배포를 결정했습니다.",
  "actionItems": "- 배포 담당자 확정",
  "insights": "- 롤백 기준 보완 필요"
}
```

```http
HTTP/1.1 204 No Content
```

## 3. 실패 callback

```json
{
  "analysisId": "0K9GVJT2C4Q1Z",
  "status": "FAILED",
  "error": {
    "code": "TIMEOUT",
    "message": "시간 초과"
  }
}
```

Server는 결과 markdown 대신 error code/message와 `FAILED` 상태를 저장한다.

## 4. 같은 ID 재요청

최초 요청과 완전히 같은 `analysisId`를 다시 보낸다.

```text
진행 중 cache hit → 202, 새 queue item/LLM 실행 없음
완료 cache hit   → 202, 저장된 결과 callback 재발송
```

새 분석을 원하면 Server가 새 `analysisId`를 발급해야 한다.

## 5. Web 최신 분석 조회

```http
GET /v1/notes/0HZX2K7M9Q4AF/analyses/latest HTTP/1.1
Cookie: access_token=<redacted>
```

```json
{
  "success": true,
  "data": {
    "analysisId": "0K9GVJT2C4Q1Z",
    "noteId": "0HZX2K7M9Q4AF",
    "status": "SUCCEEDED",
    "overview": "# 개요\n금요일 배포를 결정했습니다.",
    "actionItems": "- 배포 담당자 확정",
    "insights": "- 롤백 기준 보완 필요",
    "errorCode": null,
    "errorMessage": null
  },
  "error": null
}
```

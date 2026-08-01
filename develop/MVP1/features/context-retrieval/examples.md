# Agent 컨텍스트 조회 예제

> 갱신일: 2026-08-01
> 내부 token과 식별자는 가짜 값이다.

## 1. note 컨텍스트

```http
GET /internal/v1/notes/0HZX2K7M9Q4AF/context HTTP/1.1
X-Internal-Token: <redacted>
```

응답의 정확한 필드는 [Server OpenAPI](../../contracts/openapi3-server.yml)의 internal note context schema가 정본이다. 흐름상 Agent가 사용하는 핵심은 note 식별 정보, 확정 전사, 저장된 요약이다.

```json
{
  "success": true,
  "data": {
    "noteId": "0HZX2K7M9Q4AF",
    "title": "7월 3주차 스프린트 회의",
    "transcript": "홍길동: 배포는 금요일에 진행합니다.",
    "summaries": {
      "summary": "금요일 배포 결정",
      "actionItems": "- 배포 담당자 확정",
      "insights": ""
    }
  },
  "error": null
}
```

위 payload는 읽기 예시다. 실제 field 이름과 nullable 여부는 계약 schema를 우선한다.

## 2. workspace 노트 목록

```http
GET /internal/v1/workspaces/0HZX2K7M9Q4AD/notes HTTP/1.1
X-Internal-Token: <redacted>
```

```json
{
  "success": true,
  "data": {
    "notes": [
      {
        "noteId": "0HZX2K7M9Q4AF",
        "title": "7월 3주차 스프린트 회의",
        "meetingStatus": "ENDED",
        "createdAt": "2026-07-22T00:00:00Z",
        "hasAnalysis": true
      }
    ]
  },
  "error": null
}
```

Agent는 이 목록을 workspace 검색의 시작점으로 사용한다. 목록 자체를 최종 답으로 간주하지 않는다.

## 3. 다음 턴의 최신 snapshot

```text
10:00 첫 질문 → transcript="결정 전"을 pull
10:02 회의 final 전사 추가 → Server DB 원본 변경
10:03 다음 질문 → transcript="금요일 배포 결정"을 다시 pull
```

첫 턴의 전사는 checkpoint에 쌓이지 않는다. 두 번째 턴은 같은 `chatId`의 메시지 state와 새 Server snapshot을 결합한다.

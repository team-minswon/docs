# 공유 Agent 채팅 오류와 복구

> 갱신일: 2026-08-01
> 오류는 최초 감지 위치와 lock·히스토리 결과를 함께 본다.

## 오류 표

| 실패 | 응답/신호 | USER 저장 | lock | 관전자 | 복구 |
|---|---|---|---|---|---|
| 인증 없음 | `401` | 없음 | 없음 | 로그인 필요 | Web refresh 1회 |
| 접근할 수 없는 note | `404` | 없음 | 없음 | note 없음으로 표시 | 권한 확인 |
| 회의 비ACTIVE | `409 MEETING_NOT_ACTIVE` | 없음 | 없음 | 기존 히스토리만 조회 가능 | 녹음 시작 후 재요청 |
| 다른 입력자 사용 중 | `409 CHAT_LOCKED` | 없음 | 기존 lock 유지 | `lockedBy` 표시 | terminal 후 재요청 |
| blank message | `400 BAD_REQUEST` | 없음 | 획득 전 거절 | 변화 없음 | 입력 수정 |
| Agent SSE `error` | SSE `error` | 남음 | 해제 | 부분 ASSISTANT는 안 보임 | 새 요청 |
| upstream 60초 무행 | Server stream 실패 | 남음 | 해제 | 다음 polling에서 lock 해제 | 새 요청 |
| 승인 대기 300초 만료 | `tool_approval_resolved(REJECTED)` 후 정상 종료 | 남음 | terminal에서 해제 | 거절 기록 표시 | 필요하면 새 요청 |
| `chatKind` 미전송 | HTTP 오류 없음 | 남음 | 정상 수명 | 답변은 보임 | APP-172 수정 필요 |

## 비ACTIVE 요청

```http
POST /v1/notes/0HZX2K7M9Q4AF/chat/messages HTTP/1.1
Content-Type: application/json
Cookie: access_token=<redacted>

{"message":"현재 회의 결론을 알려줘"}
```

```http
HTTP/1.1 409 Conflict
```

계약상 error code는 `MEETING_NOT_ACTIVE`다. USER 저장과 Agent 호출 전에 동기 검증하므로 질문·lock·checkpoint가 생기지 않는다.

## 동시 입력 충돌

```mermaid
sequenceDiagram
    participant A as 사용자 A
    participant S as Server
    participant B as 사용자 B
    A->>S: POST shared message
    S->>S: lock=A
    B->>S: POST shared message
    S-->>B: 409 CHAT_LOCKED
    S-->>A: SSE 계속
    S->>S: terminal 후 lock 해제
    B->>S: 다시 POST
```

두 번째 사용자의 요청은 USER 히스토리에 남지 않는다.

## 회의 종료와 승인 race

Server는 승인 재개 직전에 현재 멤버십과 ACTIVE를 다시 검사한다. ACTIVE 검사와 approval claim은 note 행 lock transaction으로 묶지만 Agent HTTP 호출은 락 밖에서 한다. claim 직후 회의가 종료되는 작은 창은 남는다.

이 창에서 외부 변경이 발생하더라도 TOOL tee는 ACTIVE gate를 적용하지 않아 감사 기록을 남긴다. 외부 변경 전 run이 끊기면 Agent가 run과 interrupt를 폐기하고 늦은 승인 재개는 `404`가 되어 도구가 실행되지 않는다.

## 조용한 기능 불일치

`chatKind`가 없으면 Agent OpenAPI 기본값 `personal`이 적용된다. status code와 SSE는 정상이라 모니터링만으로 발견하기 어렵다. 영향은 공유 회의 보조 prompt/profile 대신 개인 note 조사 profile이 선택되는 것이다. 원장은 [open-issues.md](../../../../pm/2-product/open-issues.md)의 APP-172 항목이다.

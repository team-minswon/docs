# Agent 컨텍스트 조회 오류와 복구

> 갱신일: 2026-08-01

## 실패 흐름

```mermaid
flowchart TD
    A[Agent internal GET] --> T{X-Internal-Token 유효?}
    T -->|아니오| E401[401 · context 없음]
    T -->|예| R{resource 조회}
    R -->|없음/접근 불가| E[계약 오류 응답]
    R -->|성공| D{데이터 상태}
    D -->|전사·요약 비어 있음| P[빈 상태를 포함한 snapshot]
    D -->|정상| C[Agent 추론]
    E401 --> F[채팅 턴 실패 또는 Agent 오류 처리]
    E --> F
```

| 실패 | 최초 감지 | 확정 결과 | 저장 영향 | 복구 |
|---|---|---|---|---|
| token 없음·불일치 | Server internal filter | `401` | context와 checkpoint에 원본 없음 | Agent 설정의 공유 시크릿 일치 확인 |
| note/workspace 없음 | Server | schema의 오류 응답 | USER는 이미 저장됐을 수 있음 | 잘못된 ID·권한 확인 |
| scope와 ID 불일치 | Agent request validation | internal `400` 가능 | 원본 미저장 | Server payload 수정 |
| Server timeout/연결 실패 | Agent HTTP client | Agent 턴 실패 | 부분 ASSISTANT 미저장 | 사용자가 새 턴 재시도 |
| 전사 없음 | Server는 정상 snapshot 반환 가능 | Agent가 가용 데이터로 답변 | checkpoint에는 메시지만 | Web에 데이터 부족을 설명 |
| 분석 미완료 | 요약 필드가 비어 있을 수 있음 | 오류가 아닌 현재 상태 | 없음 | 전사로 답하거나 분석 후 재질문 |
| 과대 전사 | **확인 불가** | 절단·거절 정책 확인 불가 | 잠재적 latency/token 증가 | 측정 후 상한 계약 필요 |

## 인증 오류 예제

```http
GET /internal/v1/notes/0HZX2K7M9Q4AF/context HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
```

이 오류는 브라우저의 cookie refresh 대상이 아니다. 내부 서비스 설정 오류이므로 Agent가 사용자에게 인증 재시도를 요구해서는 안 된다.

## 부분 데이터 원칙

전사 또는 요약이 비어 있다는 사실과 resource 조회 실패를 구분한다. `404`를 “내용 없음”으로 삼지 않고, 존재하는 note의 미완료 분석은 정상 payload의 빈 상태로 다룬다. 정확한 nullable 규칙은 [Server OpenAPI](../../contracts/openapi3-server.yml)가 정본이다.

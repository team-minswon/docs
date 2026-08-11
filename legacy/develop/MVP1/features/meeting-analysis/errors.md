# 회의 분석 오류와 복구

> 갱신일: 2026-08-01

| 실패 | 최초 감지 | 상태·응답 | Server DB | 복구 |
|---|---|---|---|---|
| 빈 `segments` | Server 사전 차단 또는 Agent validation | Agent `400` | job을 실패 처리해야 함; 정확한 전이 **확인 불가** | 전사 존재 확인 후 새 ID |
| callback origin 불일치 | Agent | dispatch `400` | PENDING/FAILED 전이 구현 확인 필요 | 두 base URL 설정 일치 |
| Agent dispatch 연결 실패 | Server | `202` 없음 | PENDING 후 재시도 대상 | watchdog/dispatch 재시도 |
| Agent crash 후 202 접수분 유실 | Server watchdog | 10분 뒤 재탐지 | RUNNING | 같은 ID 재요청 |
| LLM 실패 | Agent | FAILED callback | FAILED + error | 새 분석 ID 또는 정책 재시도 |
| callback token 없음·불일치 | Server | `401`, 결과 미저장 | RUNNING 지속 가능 | token 설정 수정 후 callback 재발송 |
| 중복 callback | Server | `204`, 완료 잡 무시 | 기존 완료 결과 유지 | 불필요 |
| 늦은 callback | Server | 완료 여부에 따라 무시 | 완료 상태 보호 | 로그로 원인 추적 |
| 운영 callback URL 불일치 | Agent/Server | `400` 또는 callback 연결 실패 | 결과 미저장 | 배포 주입값 확인 |

## callback 인증 실패

```http
POST /internal/v1/callbacks/analyses/0K9GVJT2C4Q1Z HTTP/1.1
Content-Type: application/json

{"analysisId":"0K9GVJT2C4Q1Z","status":"FAILED","error":{"code":"TIMEOUT","message":"시간 초과"}}
```

```http
HTTP/1.1 401 Unauthorized
```

Agent는 같은 callback을 올바른 `X-Internal-Token`으로 재발송해야 한다. Server는 인증 실패 payload를 결과로 저장하지 않는다.

## watchdog 복구

```mermaid
sequenceDiagram
    participant S as Server
    participant DB as analysis_job
    participant A as Agent
    S->>A: 분석 dispatch
    A-->>S: 202
    A-xA: 프로세스 종료 · queue 유실
    loop 1분 주기
        S->>DB: RUNNING age 검사
    end
    DB-->>S: 10분 초과
    S->>A: 같은 analysisId 재요청
    A-->>S: 202
    A->>S: callback
    S->>DB: 최종 상태 저장
```

## Web의 `404`

`GET /v1/notes/{noteId}/analyses/latest`의 `404 ANALYSIS_JOB_NOT_FOUND`는 “분석 잡이 아직 없음”을 뜻할 수 있다. Web은 서버 장애 toast보다 분석 전 빈 상태로 표시해야 한다. 이미 생성된 job이 사라진 경우와의 구분 정보는 계약에 없다.

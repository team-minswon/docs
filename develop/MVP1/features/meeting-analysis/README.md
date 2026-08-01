# 회의 분석 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `web@87e0834` · `server@bf192cc` · `ai@60ee59a`

## 1. 핵심 구조

회의 분석은 채팅 stream이 아니라 **Server가 잡을 만들고 Agent가 `202 Accepted`로 접수한 뒤 callback으로 완료하는 비동기 배치**다. 브로커 대신 Server DB row와 HTTP callback을 사용한다.

| 경계 | 계약 |
|---|---|
| Server → Agent | `POST /internal/v1/analyses` |
| 즉시 응답 | `202 Accepted` + `analysisId`, `status=ACCEPTED` |
| Agent → Server | `POST /internal/v1/callbacks/analyses/{analysisId}` |
| callback 인증 | `X-Internal-Token` |
| 멱등성 키 | Server가 발급한 13자 `analysisId` |
| Web 조회 | `GET /v1/notes/{noteId}/analyses/latest` polling |

## 2. 전체 왕복

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant W as Web
    participant S as Server
    participant DB as heymoa DB
    participant A as Agent

    U->>W: 회의 종료
    W->>S: 회의 종료 API
    S->>DB: analysis_job INSERT PENDING<br/>analysisId 발급
    S->>A: POST /internal/v1/analyses<br/>{analysisId,noteId,callbackUrl,segments...}
    A->>A: payload와 callback origin 검증
    A-->>S: 202 ACCEPTED
    S->>DB: RUNNING
    A->>A: 인메모리 queue · 멱등 cache · LLM 분석
    A->>S: POST callback<br/>X-Internal-Token<br/>SUCCEEDED 또는 FAILED
    S->>DB: 완료 잡 중복이면 무시<br/>아니면 결과·상태 저장
    S-->>A: 204
    loop Web polling
        W->>S: GET latest analysis
        S-->>W: PENDING/RUNNING/SUCCEEDED/FAILED
    end
    W-->>U: markdown 결과 또는 실패 표시
```

## 3. 상태 수명주기

```mermaid
stateDiagram-v2
    [*] --> PENDING: Server job row 생성
    PENDING --> RUNNING: Agent 202 접수
    PENDING --> FAILED: dispatch 거부/최종 실패
    RUNNING --> SUCCEEDED: 성공 callback
    RUNNING --> FAILED: 실패 callback
    RUNNING --> RETRY: watchdog 10분 timeout
    RETRY --> RUNNING: 같은 analysisId 재요청
    RETRY --> FAILED: 재시도 정책 소진
    SUCCEEDED --> SUCCEEDED: 중복 callback 무시
    FAILED --> FAILED: 완료 상태 callback 멱등 처리
```

watchdog은 1분 주기로 10분 넘은 작업을 찾는다. 구체적인 최대 재시도 횟수는 현재 문서에서 **확인 불가**다.

## 4. push와 callback

- 분석은 한 번 끝나는 배치이므로 Server가 전사 `segments[]` 전체를 payload로 push한다.
- `segments`가 비면 Server가 사전 차단하고 Agent도 `400`으로 거절한다.
- Agent는 `callbackUrl` origin이 설정된 `HEYMOA_SERVER_BASE_URL`과 다르면 `400`으로 거절한다.
- 성공 결과의 `overview`, `actionItems`, `insights`는 markdown 문자열이다. Server는 파싱하지 않고 저장하며 Web이 렌더한다.
- `actionItems` 또는 `insights`가 없으면 빈 문자열이다.

## 5. 멱등과 복구

```mermaid
flowchart TD
    R[POST analysisId] --> C{Agent cache 상태}
    C -->|처음| Q[queue에 한 번 등록 · 202]
    C -->|진행 중| A[새 작업 없이 202]
    C -->|완료| B[LLM 재실행 없이 callback 재발송 · 202]
    Q --> CB[callback]
    A --> CB
    B --> CB
    CB --> S{Server job 완료 상태?}
    S -->|아니오| SAVE[결과 저장]
    S -->|예| IGNORE[중복 callback 무시]
```

Agent queue가 인메모리라 프로세스 종료 시 접수분이 사라질 수 있다. Server watchdog이 같은 `analysisId`로 다시 dispatch하고 Agent cache가 남아 있으면 중복 LLM 실행을 막는다.

## 6. 계약·구현·차이

| 항목 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| `202` 의미 | 접수, 완료 아님 | **구현 확인** | Web은 latest API polling 필요 |
| 멱등 | 양쪽이 같은 `analysisId` 사용 | **구현 확인** | Agent cache 영속성은 인메모리 한계 |
| 재시도 | Server 단독 소유 | **구현 확인** watchdog 1분/10분 | 최대 횟수 **확인 불가** |
| callback 인증 | Agent가 `X-Internal-Token` 전송 | **구현 확인** Server 기본 차단 | Server→Agent dispatch는 인증 없음 |
| base URL | dispatch와 callback origin이 일치 | **확인 불가** 운영 주입값 미확인 | 불일치 시 결과 저장 불가 |
| 동시성 | `ANALYSIS_WORKERS` 기반 | **구현 확인** LLM 동시 호출은 worker의 최대 3배 가능 | provider rate limit 대비 미측정 |

스키마 정본은 [AI OpenAPI](../../contracts/openapi3-ai.yml)와 [Server OpenAPI](../../contracts/openapi3-server.yml), 경계 규칙은 [server-ai.md](../../interfaces/server-ai.md)다.

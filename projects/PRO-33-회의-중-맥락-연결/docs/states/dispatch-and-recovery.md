# AI dispatch와 복구 상태

갱신: 2026-08-28

AI는 server의 저장 상태와 별도로 노트별 처리 진행을 소유한다.

```mermaid
stateDiagram-v2
    [*] --> RETRYABLE_FAILURE: payload 전 일시 실패
    RETRYABLE_FAILURE --> RETRYABLE_FAILURE: 같은 runKey·범위 재실행
    RETRYABLE_FAILURE --> PREPARED: canonical payload 저장
    RETRYABLE_FAILURE --> ABANDONED: 3회 실패
    [*] --> PREPARED: 첫 payload 저장
    PREPARED --> PROCESSED: APPLIED 또는 PARTIAL_RECORDED
    PREPARED --> ABANDONED: REJECTED_OUTPUT
    PREPARED --> STALE: REJECTED_STALE
    PREPARED --> UNKNOWN_APPLY_RESULT: PUT 결과 불명
    UNKNOWN_APPLY_RESULT --> PROCESSED: recovery GET/PUT 성공
    UNKNOWN_APPLY_RESULT --> ABANDONED: recovery 소진
    UNKNOWN_APPLY_RESULT --> STALE: recovery stale
```

## 배치 마감

- 누적 token이 기준에 처음 닿는 발화 prefix
- 첫 미처리 segment 이후 시간 경과
- 회의 종료와 마지막 sequence 도달
- 종료 backlog를 평시 크기로 나누는 page

발화 내부를 자르지 않으며 sequence가 연속인지와 종료 경계를 넘지 않는지 확인한다.

## 복구 원칙

- payload를 저장한 뒤 응답이 불명확하면 모델을 다시 부르지 않는다.
- run GET이 없다고 답할 때만 저장해 둔 같은 bytes를 다시 PUT한다.
- 인증·계약 오류는 lane을 막고 watermark를 유지한다.
- transient 실패는 제한된 재시도 뒤 포기 상태를 남긴다. 포기 뒤 watermark를 전진시키는 현재 구현은 종료 분석이 놓친 범위를 회수한다는 전제를 필요로 한다.
- AI의 durable watermark만으로 web 진행률을 만들지 않는다. web은 server의 successful applied range를 본다.

## 활성화 경계

`LIVE_CONTEXT_ENABLED`는 기본 `false`다. AI 테스트는 docs `origin/main`의 server 계약을 fetch해 호출 경로·method·parameter를 대조한다. 이 검사는 배포된 server revision의 가동 확인이나 실제 모델 품질 gate를 대신하지 않는다.

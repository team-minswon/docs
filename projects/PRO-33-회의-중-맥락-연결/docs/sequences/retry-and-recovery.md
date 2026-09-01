# 케이스 3 — 결과 불명·stale·계약 실패 복구

갱신: 2026-08-28

## 결과가 불명확한 경우

```mermaid
sequenceDiagram
    participant A as heymoa-ai
    participant S as heymoa-server
    A->>S: PUT runKey, payloadHash
    Note over A,S: 연결이 끊겨 응답을 모름
    A->>S: GET 같은 runKey
    alt terminal run 존재
        S-->>A: 최초 terminal 응답
    else IN_PROGRESS
        A->>S: 같은 bytes 재PUT
        S-->>A: 이어서 적용한 terminal 응답
    else run 없음
        A->>S: 저장한 같은 bytes 재PUT
        S-->>A: terminal 응답
    end
```

## stale과 invalid

- stale은 새 snapshot, 새 payload hash, 새 runKey로 다시 시도한다.
- invalid는 같은 payload를 반복하지 않는다. 계약이나 변환 코드를 고쳐야 한다.
- 같은 runKey에 다른 payload를 넣는 것은 복구가 아니라 멱등키 충돌이다.
- 내부 인증 실패와 strict schema 불일치는 lane을 막고 watermark를 유지한다.

현재 AI 구현은 transient 실패를 제한 횟수 재시도한 뒤 `ABANDONED`로 기록하고 watermark를 전진시킨다. 종료 후 회수 계약이 확정되기 전에는 이 동작이 사용자에게 영구 누락으로 보이지 않는지 별도 검증해야 한다.

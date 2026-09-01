# 케이스 2 — 실시간 분류와 멱등 적용

갱신: 2026-08-28

```mermaid
sequenceDiagram
    participant A as heymoa-ai
    participant S as heymoa-server
    participant M as model
    A->>S: snapshot 조회(batch·이전 문맥 범위)
    S-->>A: segments, 열린 후보 head, snapshotKey
    A->>A: 문맥 렌더·shortlist 구성
    A->>M: strict 분류 요청
    M-->>A: candidate operations
    A->>A: 항목별 검증·drop 격리·payload hash
    A->>S: runKey로 apply
    S->>S: run 등록 후 Note→run 순서로 잠금
    S->>S: 후보·revision·근거·outbox 원자 저장
    S-->>A: terminal 상태와 적용·drop 수
```

유효 항목과 잘못된 항목이 섞이면 유효 항목만 저장하고 `PARTIAL_RECORDED`를 돌려준다. 모두 잘못됐으면 후보를 바꾸지 않고 `REJECTED_OUTPUT`으로 끝낸다. snapshot 뒤 후보 상태가 바뀌면 전체 apply를 `REJECTED_STALE`로 거절한다.

# 케이스 1 — 확정 전사 발견과 회수

갱신: 2026-08-28

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant A as heymoa-ai
    A->>S: 변경된 노트 조회
    S-->>A: noteId, maxSequence, meetingEnded, boundarySequence
    loop 미처리 segment가 있는 동안
        A->>S: note별 segment 조회(after, limit)
        S-->>A: 연속 final segments와 종료 경계
        A->>A: 노트별 cursor와 batch 후보 갱신
    end
```

discovery의 `maxSequence`는 힌트다. segment 응답이 더 최신 sequence를 돌려줘도 오류가 아니다. 소비자가 최근 종료 discovery 창보다 오래 멈췄다면 자신의 미완 노트 목록을 기준으로 note별 조회를 다시 시작해야 한다.

빈 회의는 종료 경계가 `0`일 수 있다. 이 경우 모델과 apply를 호출하지 않고 완료 처리한다.

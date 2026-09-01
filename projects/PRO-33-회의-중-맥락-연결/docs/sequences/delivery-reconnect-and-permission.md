# 케이스 4 — Viewer 전달·재연결·권한

갱신: 2026-08-28

```mermaid
sequenceDiagram
    participant W as heymoa-web
    participant S as heymoa-server
    W->>S: 현재 후보 snapshot 조회
    S->>S: Note membership 확인
    S-->>W: candidate heads와 applied ranges
    W->>S: Note topic 구독
    S-->>W: candidate.changed 또는 batch.applied
    W->>W: revision·eventId 중복 제거
    alt revision gap 또는 재연결
        W->>S: 현재 후보 snapshot 재조회
        S-->>W: 복구 정본
    else 권한 상실
        S--xW: 조회·구독 거절
        W->>W: 후보 내용을 더 표시하지 않음
    end
```

STOMP 전송은 best-effort다. outbox row가 발행 처리된 뒤 실제 전송이 실패하면 같은 message를 다시 보내지 않는다. web은 reconnect와 revision gap에서 REST snapshot을 한 번 다시 읽어 회복한다.

malformed outbox 한 건은 실패 상태로 격리하고 뒤의 row를 계속 보낸다. payload 원문과 전사 내용은 실패 로그에 남기지 않는다.

2026-08-25 web worktree에서는 gap·부분 적용·포화 복구를 확인했지만, 이번 server·AI 동기화에서는
현재 web 상태를 다시 확인하지 않았다. 연결 단절·분석 지연 구분과 `aria-live` 안내 여부는 미확인이다.

# 유저 플로우

갱신: 2026-07-29 · 화면 참조: [README.md 인벤토리](README.md)

## Flow A — 온보딩·첫 회의까지

```mermaid
flowchart TD
    A[방문] --> B[S1 Google 로그인]
    B --> C{워크스페이스 있음?}
    C -->|없음| D[워크스페이스 생성]
    C -->|있음| E[S2 셸 진입]
    D --> E
    E --> F[프로젝트 생성/선택]
    F --> G[노트 생성]
    G --> H[전체 노트 열기: 시작 전]
    H --> I[회의 시작 → Flow B]
```

## Flow B — 회의 라이프사이클 (시작자)

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED: 노트 생성
    NOT_STARTED --> IN_PROGRESS: 전사 세션 시작
    IN_PROGRESS --> IN_PROGRESS: 발화 → partial/final 전사
    IN_PROGRESS --> PAUSED: 전사 세션 종료(중지 또는 회의 종료 선행)
    PAUSED --> IN_PROGRESS: 전사 세션 재개
    PAUSED --> ENDED: 회의 종료
```

- IN_PROGRESS: 공유 챗봇 쓰기 가능, final 즉시 저장. PAUSED: 전사·챗 기록은 읽지만 새 질문은 못 쓴다. ENDED: 아카이브 + 개인 챗봇(노트 스코프)이 주인공.
- 시작·중지·재개는 전사 세션 start/stop 하나다. 목록·full·side는 다른 탭·기기의 조작도 REST 재조회로 같은 서버 상태에 수렴하며, 기록 시간은 ACTIVE 구간만 누적한다.

회의 상태가 ENDED가 된 뒤의 분석은 별도 작업이다. 분석 성공·실패·재시도는 회의 상태를 바꾸지 않는다.

```mermaid
flowchart LR
    E[ENDED 회의] --> P[요약 잡 디스패치]
    P --> R[분석 중]
    R --> C[overview·actionItems·insights 렌더]
    R --> F[구조화 오류]
    F -->|재분석| P
```

## Flow C — 멤버(뷰어)의 회의 참여

```mermaid
flowchart TD
    A[진행 중 노트 진입] --> B[실시간 전사 열람]
    B --> C{스크롤 위치}
    C -->|하단 근접| D[자동 follow]
    C -->|과거 열람| E[위치 보존 + 최신 기록 보기]
    B --> F{질문 성격}
    F -->|팀이 봐야 할 질문| G[S7 공유 챗봇 — Flow D]
    F -->|개인적 질문| H[S8 개인 챗봇 — Flow E]
```

## Flow D — 공유 챗봇 + 쓰기 도구 승인

```mermaid
sequenceDiagram
    actor A as 입력자 A
    actor B as 관전자 B
    participant W as web
    participant S as server
    participant AI as agent
    participant EXT as Linear/GitHub

    A->>W: 질문 입력
    W->>S: POST /v1/notes/{noteId}/chat/messages (SSE)
    S->>S: ACTIVE 게이트 + 입력 잠금
    Note over B: "A님이 입력 중" (폴링)
    S->>AI: SSE 중계 + 워크스페이스 toolCredentials
    AI-->>A: token 스트리밍 (입력자만)
    alt 조회 도구
        AI->>EXT: 자동 실행
    else 쓰기 도구
        AI-->>A: tool_approval_request → S9 승인 카드
        Note over B: "A님이 승인 대기 중"
        A->>S: 승인
        S->>AI: 승인 전달
        AI->>EXT: 실행 (연동 계정 명의)
    end
    AI-->>W: tool_call_result + message_end
    S->>S: tee 저장(TOOL 메시지) + 잠금 해제
```

## Flow E — 개인 챗봇 스코프

```mermaid
flowchart TD
    A{어디서 열었나} -->|워크스페이스 화면| B[스코프 = workspace]
    A -->|노트 안| C[스코프 = note]
    B & C --> D[활성 세션 복원 or 생성]
    D --> E[질문]
    E --> F{스코프}
    F -->|note| G[노트 전사+요약 통째 컨텍스트]
    F -->|workspace| H[agentic 검색: 노트 목록 인덱스 → 컨텍스트 도구 조회]
    G & H --> I[SSE 답변]
    D -.새로운 대화 시작.-> J[현재 스코프 세션만 교체]
```

## Flow F — 연동·초대 (ADMIN)

```mermaid
flowchart TD
    subgraph 연동
        A[S10 설정→연동] --> B{역할}
        B -->|ADMIN| C[OAuth 연결<br/>고정 콜백+서명 state]
        B -->|MEMBER| D[상태 열람만]
        C --> E[토큰 = 워크스페이스 자산]
    end
    subgraph 초대
        F[S11 멤버 탭] --> G[초대 발송]
        G --> H[S12 알림 벨 인라인 수락/거절]
        G -.MVP 2.-> I[이메일 → S13 /invite 토큰 자동 수락]
    end
```

## Flow G — 프로젝트 기억 📋 (MVP 3~4 목표)

```mermaid
flowchart TD
    A[회의 종료 분석] --> B[결정·변경·Action Item 추출<br/>= 제안 상태 + 원문 근거]
    B --> C[S14 확정 UI: 수정·승인]
    C --> D[(프로젝트 이력<br/>결정·업무·사람·일정 관계)]
    D --> E[S16 이력 질의<br/>왜·누가 + 영향 업무]
    D --> F[S15 회의 중 충돌 감지 배너]
    F -->|변경 승인| G[영향 업무 Action Item 후보]
    G --> H[S9 승인 → 외부 도구 반영]
    H --> D
```

실행 결과(생성 ID·상태·실패)가 다시 이력으로 저장되는 **환류 구조**가 핵심.

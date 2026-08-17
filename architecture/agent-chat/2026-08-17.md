# 에이전트 채팅 — 워크스페이스

> **회의 밖에서 도는 채팅이 어떤 순서로 도는가?**

범위 지정 · 맥락 조회 · 도구 승인 · 인스턴스가 갈리는 경우를 그린다.

**[회의 중 채팅](../in-meeting-agent/)과 무엇이 다른가** — 여기는 **회의가 안 돌고 있어도 된다.** 맥락이 실시간 전사가 아니라 **이미 확정된 회의록들**이고, 그래서 **회의록을 만들고 고치는 도구**를 쓸 수 있다.

---

## 1. 범위가 먼저다

**채팅은 범위 없이 시작하지 않는다.** 범위가 워크스페이스인지 회의록인지에 따라 **읽는 맥락과 활성 채팅의 유일성**이 갈린다.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> 범위선택
    범위선택 --> 워크스페이스범위 : 범위 = 워크스페이스
    범위선택 --> 회의록범위 : 범위 = 회의록

    워크스페이스범위 --> 활성채팅 : 사용자·워크스페이스당 하나
    회의록범위 --> 활성채팅 : 사용자·회의록당 하나

    활성채팅 --> 질의
    질의 --> 응답스트림
    응답스트림 --> 도구승인대기 : 쓰기 도구를 부르려 한다
    응답스트림 --> 질의 : 그냥 답하고 끝
    도구승인대기 --> 실행 : 승인
    도구승인대기 --> 거절 : 거절
    도구승인대기 --> 만료 : 300초 초과
    실행 --> 응답스트림
    거절 --> 응답스트림
    만료 --> 응답스트림
```

⚠️ **사용자·범위마다 활성 채팅이 하나뿐이다.** 스키마가 강제한다. **새 채팅을 열면 이전 것이 비활성이 된다.**

---

## 2. 정상 흐름 — 질의와 응답

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant API as api
    participant RT as realtime
    participant DB as RDS
    participant AI as heymoa-ai
    participant AIDB as RDS heymoa_ai

    B->>API: 채팅 생성 · 범위 지정
    API->>DB: 채팅 1행 (범위 · 활성)
    B->>API: 티켓 요청
    API-->>B: ticket
    B->>RT: 메시지 전송 (SSE 응답)
    RT->>DB: 사용자 메시지 저장
    RT->>AI: relay

    AI->>API: 회의 맥락 조회 (내부 토큰)
    API->>DB: 회의록 · 요약 · 결정 · 액션
    API-->>AI: 맥락
    AI->>AIDB: 벡터 검색 · 체크포인트

    loop 토큰 스트림
        AI-->>RT: token
        RT-->>B: 변환 없이 통과
    end
    AI-->>RT: message_end
    RT->>DB: 어시스턴트 메시지 저장
```

| 규칙 | 내용 |
|---|---|
| **relay 는 변환하지 않는다** | realtime 이 토큰을 그대로 통과시킨다 |
| **맥락 조회는 ai → api** | `agentcontext` 모듈이 그 표면이다. **화면이 없는 유일한 모듈** |
| **벡터 검색은 ai 가 자기 DB 에서** | 업무 데이터베이스와 조인하지 않는다 |

⚠️ **동시 스트림이 좁게 묶여 있다** — relay 가 블로킹 I/O 라 스트림 하나가 스레드 하나를 응답 끝까지 문다. 도구 왕복이 있는 턴은 분 단위로 늘어난다. 스트림별 자원 분리 · AI 오토스케일 · 큐를 프로세스 밖으로를 **한 묶음으로** 풀어야 한다.

---

## 3. 도구 승인 — 인스턴스가 갈리는 자리

**이게 이 흐름에서 가장 깨지기 쉬운 곳이다.** 승인 버튼을 누른 요청이 **스트림을 들고 있지 않은 인스턴스**로 갈 수 있다.

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant RT1 as realtime ① — 스트림 소유
    participant RT2 as realtime ②
    participant API as api
    participant DB as RDS
    participant R as Redis
    participant AI as heymoa-ai
    participant X as Linear · GitHub

    AI-->>RT1: 도구 승인 요청
    RT1-->>B: 승인 카드
    Note over AI: 여기서 최대 300초 기다린다

    B->>API: 승인 (REST — 어느 인스턴스로 갈지 모른다)
    API->>DB: 승인 상태 기록
    Note over API,DB: DB 가 정본이다
    API->>R: 알림 발행
    R-->>RT1: 스트림 소유 인스턴스가 줍는다
    Note over RT2: ② 도 받지만 자기 스트림이 아니라 버린다

    alt 알림을 놓쳤다
        RT1->>DB: 짧은 폴링이 줍는다
    end

    RT1->>AI: 재개
    AI->>X: 쓰기 실행
    AI-->>RT1: 결과
    RT1-->>B: 완료
```

| 규칙 | 내용 |
|---|---|
| **DB 가 정본, Pub/Sub 은 알림** | Pub/Sub 은 내구성이 없다. 발행 순간 장애면 **버튼을 눌렀는데 아무 일도 안 일어난다** |
| **폴링이 보험이다** | 알림을 놓쳐도 짧은 폴링이 줍는다 |
| **승인 id 는 ai 가 발급** | 승인을 만든 쪽이 식별자를 갖는다 |
| **승인 대기 상한 300초** | 넘으면 만료 |
| **팬아웃 수단** | Redis Pub/Sub 인가 별도 브로커인가 — **아직 안 정했다** |

⚠️ **승인 요청이 뜬 채로 브라우저를 닫으면** 어떻게 되는지 **안 정했다.** 300초 뒤 만료되지만, 그 사이에 다른 기기에서 열면 카드가 보이나가 정해진 적이 없다.

---

## 4. 채팅이 회의록을 만들고 고칠 때

**이 범위의 채팅만 쓰기 도구를 갖는다.**

```mermaid
flowchart LR
    U["질의<br/>다음 주 킥오프 회의록 만들어 줘"] --> AI["heymoa-ai"]
    AI --> T{"쓰기 도구"}
    T -->|"승인 필요"| AP["승인 카드"]
    AP --> API["api"]
    API --> DB[("회의록 · 참가자")]
    T -->|"외부 도구"| X["Linear · GitHub"]
    AP2["승인 카드"] --> X

    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    class AI ai
    class API,T srv
    class DB,X db
```

| 무엇 | 상태 |
|---|---|
| 회의록 생성·수정 도구를 **승인 뒤에** 실행한다 | 그렇게 하기로 했다 |
| 외부 도구(Linear · GitHub) 실행 | 확정 |
| **어떤 도구가 승인을 요구하나** — 읽기는 그냥, 쓰기는 승인? | **미정** — 목록이 정해진 적이 없다 |

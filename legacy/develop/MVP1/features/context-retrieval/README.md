# Agent 컨텍스트 조회 전체 왕복

> 갱신일: 2026-08-01
> 근거 기준: `server@bf192cc` · `ai@60ee59a`

## 1. 왜 별도 API로 당기는가

채팅 요청에는 전사·요약을 싣지 않는다. Agent가 **매 턴** Server의 원본 데이터를 pull해 질문 시점의 snapshot을 사용한다. 이로써 진행 중 회의의 최신 전사를 반영하고, 긴 전사를 대화 checkpoint에 반복 저장하지 않는다.

| scope | API | 결과 | 사용 방식 |
|---|---|---|---|
| `note` | `GET /internal/v1/notes/{noteId}/context` | 노트 메타데이터·전사·요약 | 현재 턴 prompt에 통째로 주입 |
| `workspace` | `GET /internal/v1/workspaces/{workspaceId}/notes` | 접근 가능한 노트 목록 | Agent 검색 도구의 인덱스 |

두 API 모두 Agent → Server 방향이며 `X-Internal-Token`이 필수다. schema 정본은 [Server OpenAPI](../../contracts/openapi3-server.yml)다.

## 2. 한 턴의 데이터 흐름

```mermaid
sequenceDiagram
    autonumber
    participant W as Web
    participant S as Server
    participant DB as heymoa DB
    participant A as Agent
    participant CP as Agent checkpoint

    W->>S: 사용자 메시지
    S->>A: internal message<br/>scope + noteId/workspaceId
    A->>CP: 이전 메시지 state load
    alt scope=note
        A->>S: GET /internal/v1/notes/{noteId}/context<br/>X-Internal-Token
        S->>DB: 현재 note·전사·요약 조회
        DB-->>S: snapshot
        S-->>A: context
    else scope=workspace
        A->>S: GET /internal/v1/workspaces/{workspaceId}/notes<br/>X-Internal-Token
        S->>DB: 접근 가능한 note 목록 조회
        DB-->>S: notes
        S-->>A: 검색 인덱스
    end
    A->>A: runtime context로 이번 턴 추론
    A->>CP: 메시지 state만 저장
    A-->>S: SSE 답변
```

## 3. scope 분기

```mermaid
flowchart TD
    R[AgentChatMessageRequest] --> V{scope와 ID 조합 유효?}
    V -->|note + noteId| N[note context GET]
    V -->|workspace + workspaceId| W[workspace notes GET]
    V -->|불일치| B[400 payload 검증]
    N --> NS[전사·요약 snapshot]
    W --> WI[노트 목록 index]
    NS --> P[이번 턴 prompt]
    WI --> T[Agentic search tool]
    T --> P
    P --> C[checkpoint에는 메시지만 저장]
```

## 4. 계약·구현·차이

| 항목 | 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|---|
| 호출 시점 | 메시지마다 다시 pull | **구현 확인** server-ai 경계 문서와 internal API 존재 | 없음 |
| 인증 | 모든 `/internal/**`에 `X-Internal-Token` 기본 차단 | **구현 확인** 두 API security 선언 | Server→Agent는 인증이 없어 방향별 비대칭 |
| note 데이터 | 전사+요약 전체를 현재 턴에 사용 | **계약 정의** | 매우 큰 전사의 상한·절단 정책은 **확인 불가** |
| workspace 데이터 | 노트 목록을 index로 사용 | **계약 정의** | 이후 개별 노트 본문 검색 도구의 상세 호출은 Agent 구현 문서 기준 |
| 최신성 | 요청 시점 snapshot | **계약 정의** | DB transaction isolation에 따른 정확한 snapshot 경계는 **확인 불가** |
| 영속화 | checkpoint에는 메시지만 | **구현 확인** | 전사·요약·credential을 state/configurable에 넣으면 안 됨 |

## 5. 소유권

```mermaid
flowchart LR
    SDB[(Server DB<br/>노트·전사·요약 원본)] -->|HTTP snapshot| R[Agent runtime context]
    R --> L[LLM 추론]
    L --> CP[(Agent DB<br/>메시지 checkpoint)]
    R -.->|저장 금지| CP
    SDB x--x CP
```

- Server DB가 삭제되면 Agent DB만으로 원본을 복원할 수 없다.
- Agent DB는 지워져도 Server 원본으로 파생 데이터 재구성이 가능해야 한다.
- Agent가 Server DB를 직접 조회하거나 두 DB를 join하지 않는다.

공통 원칙은 [data-architecture.md](../../architecture/data-architecture.md), 내부 인증은 [common-conventions.md](../../interfaces/common-conventions.md)를 따른다.
